-- Product reviews for Salla stores (Online businesses).
--
-- When Satis sends a WhatsApp rating request for a delivered Salla order, it keeps the order's
-- products (Salla's product id, name and picture, nothing about the customer). After the customer
-- rates their experience, the thank-you screen asks them to rate each product, with an optional
-- comment, and whether to show it on the store under a first name they type.
--
-- Honest by design: every rating counts in a product's average, and teams can't hide or edit
-- reviews. A comment is public only with the customer's consent. Only the Satis team can hide one
-- (public_hidden_at, no grant), for abuse or personal details.
--
-- The store shows them on its product pages (public/salla.js) once a manager turns it on, and can
-- add pop-ups with recent reviews and a Satis seal on its homepage.

alter table public.whatsapp_requests add constraint whatsapp_requests_id_organization_key unique (id, organization_id);

alter table public.salla_connections add column show_product_reviews boolean not null default false;
-- Pop-ups with recent reviews on the store's pages.
alter table public.salla_connections add column show_review_popups boolean not null default false;
-- Where the Satis seal goes on the store's homepage: nowhere, in the hero, or as the second section.
alter table public.salla_connections add column store_seal text not null default 'off' check (store_seal in ('off', 'hero', 'section'));
grant update (show_product_reviews, show_review_popups, store_seal) on public.salla_connections to authenticated;

-- ───────── The products in each order that was asked for a rating ─────────

create table public.order_products (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  request_id uuid not null,
  -- Salla's product id.
  product_ref text not null check (product_ref ~ '^[0-9]{1,20}$'),
  name text not null check (char_length(name) between 1 and 200),
  image_url text check (char_length(image_url) <= 500 and image_url ~ '^https://'),
  position smallint not null default 0 check (position between 0 and 49),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, product_ref),
  foreign key (request_id, organization_id) references public.whatsapp_requests (id, organization_id) on delete cascade
);
create index order_products_organization_idx on public.order_products (organization_id, product_ref);

create trigger order_products_set_updated_at before update on public.order_products
for each row execute function private.set_updated_at();

alter table public.order_products enable row level security;
revoke all on public.order_products from anon, authenticated;
create policy "Members can read order products" on public.order_products
for select to authenticated using ((select private.is_member(organization_id)));
grant select on public.order_products to authenticated;
-- Saved by the server when the rating request goes out.
grant select, insert on public.order_products to service_role;

-- ───────── Product reviews ─────────

create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  request_id uuid not null,
  product_ref text not null check (product_ref ~ '^[0-9]{1,20}$'),
  -- Copied from the order, so the review keeps its product if the store renames it.
  product_name text not null check (char_length(product_name) between 1 and 200),
  product_image text check (char_length(product_image) <= 500 and product_image ~ '^https://'),
  rating smallint not null check (rating between 1 and 5),
  comment text check (char_length(comment) between 1 and 1000),
  -- A first name the customer typed, or none.
  reviewer_name text check (char_length(reviewer_name) between 1 and 40),
  publish_consent boolean not null default false,
  public_hidden_at timestamptz,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One review per product per order.
  unique (request_id, product_ref),
  foreign key (request_id, organization_id) references public.whatsapp_requests (id, organization_id) on delete cascade
);
create index product_reviews_organization_idx on public.product_reviews (organization_id, submitted_at desc);
create index product_reviews_product_idx on public.product_reviews (organization_id, product_ref, submitted_at desc);

create trigger product_reviews_set_updated_at before update on public.product_reviews
for each row execute function private.set_updated_at();

alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from anon, authenticated;
create policy "Members can read product reviews" on public.product_reviews
for select to authenticated using ((select private.is_member(organization_id)));
grant select on public.product_reviews to authenticated;
-- Written only through submit_product_reviews. Hiding is a Satis team action (no grant).
grant select on public.product_reviews to service_role;

-- ───────── AI summary of a product's reviews ─────────

-- Written by the daily AI job from published comments only (the customer agreed to show them),
-- shown on the store's product page. Regenerated when the number of published comments changes.
create table public.product_review_summaries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  product_ref text not null check (product_ref ~ '^[0-9]{1,20}$'),
  -- {"summary": "...", "pros": ["..."], "cons": ["..."]} in each language.
  text_ar jsonb not null check (jsonb_typeof(text_ar) = 'object' and char_length(text_ar::text) <= 2000),
  text_en jsonb not null check (jsonb_typeof(text_en) = 'object' and char_length(text_en::text) <= 2000),
  -- How many published comments it was written from.
  based_on integer not null check (based_on >= 3),
  model text not null check (char_length(model) between 1 and 100),
  prompt_version text not null check (char_length(prompt_version) between 1 and 40),
  generated_at timestamptz not null default now(),
  unique (organization_id, product_ref)
);

alter table public.product_review_summaries enable row level security;
revoke all on public.product_review_summaries from anon, authenticated;
create policy "Members can read product review summaries" on public.product_review_summaries
for select to authenticated using ((select private.is_member(organization_id)));
grant select on public.product_review_summaries to authenticated;
grant select, insert, update, delete on public.product_review_summaries to service_role;

-- Products whose summary is missing or out of date: 3 or more published comments, and a different
-- number than the summary was written from. Also summaries left with fewer than 3 published
-- comments (a review was hidden), which the job deletes. Oldest change first.
create function public.product_summaries_due(p_limit integer default 20)
returns table (organization_id uuid, product_ref text, product_name text, comments integer)
language sql
stable
security definer
set search_path = ''
as $$
  with published as (
    select r.organization_id, r.product_ref, count(*)::integer as comments, max(r.submitted_at) as latest,
      (array_agg(r.product_name order by r.submitted_at desc))[1] as product_name
    from public.product_reviews r
    where r.publish_consent and r.comment is not null and r.public_hidden_at is null
    group by r.organization_id, r.product_ref
  )
  select coalesce(p.organization_id, s.organization_id), coalesce(p.product_ref, s.product_ref), p.product_name, coalesce(p.comments, 0)
  from published p
  full join public.product_review_summaries s on s.organization_id = p.organization_id and s.product_ref = p.product_ref
  where (coalesce(p.comments, 0) >= 3 and (s.id is null or s.based_on <> p.comments))
     or (s.id is not null and coalesce(p.comments, 0) < 3)
  order by p.latest nulls first
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;

-- ───────── Customer: rate the products of the order ─────────

-- The products still waiting for a rating, for the WhatsApp request behind this token.
-- Empty when the token is unknown, older than 30 days, or every product is rated.
create function public.get_review_products(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('product', p.product_ref, 'name', p.name, 'image', p.image_url) order by p.position, p.name), '[]')
  from public.whatsapp_requests w
  join public.order_products p on p.request_id = w.id
  where w.token = p_token
    and w.created_at > now() - interval '30 days'
    and not exists (select 1 from public.product_reviews r where r.request_id = w.id and r.product_ref = p.product_ref);
$$;

-- Saves the customer's product ratings: [{product, rating, comment?}]. Products already rated, or
-- not in the order, are ignored. Returns how many were saved.
create function public.submit_product_reviews(p_token text, p_reviews jsonb, p_name text, p_publish boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.whatsapp_requests;
  v_name text := nullif(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), '');
  v_item jsonb;
  v_rating int;
  v_comment text;
  v_saved int := 0;
  v_count int;
begin
  select * into v_request from public.whatsapp_requests
  where token = p_token and created_at > now() - interval '30 days';
  if v_request.id is null then
    raise exception 'unavailable' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_reviews) <> 'array' or jsonb_array_length(p_reviews) not between 1 and 50 then
    raise exception 'invalid_review' using errcode = 'P0001';
  end if;
  if char_length(v_name) > 40 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;

  for v_item in select * from jsonb_array_elements(p_reviews) loop
    if jsonb_typeof(v_item) <> 'object'
      or jsonb_typeof(v_item -> 'rating') <> 'number'
      or jsonb_typeof(v_item -> 'product') <> 'string' then
      raise exception 'invalid_review' using errcode = 'P0001';
    end if;
    v_rating := (v_item ->> 'rating')::numeric;
    if v_rating not between 1 and 5 or (v_item ->> 'rating')::numeric <> v_rating then
      raise exception 'invalid_review' using errcode = 'P0001';
    end if;
    v_comment := nullif(btrim(coalesce(v_item ->> 'comment', '')), '');
    if char_length(v_comment) > 1000 then
      raise exception 'invalid_review' using errcode = 'P0001';
    end if;

    insert into public.product_reviews (
      organization_id, request_id, product_ref, product_name, product_image, rating, comment, reviewer_name, publish_consent
    )
    select v_request.organization_id, v_request.id, p.product_ref, p.name, p.image_url, v_rating, v_comment, v_name,
      coalesce(p_publish, false) and v_comment is not null
    from public.order_products p
    where p.request_id = v_request.id and p.product_ref = v_item ->> 'product'
    on conflict (request_id, product_ref) do nothing;
    get diagnostics v_count = row_count;
    v_saved := v_saved + v_count;
  end loop;
  return v_saved;
end;
$$;

-- ───────── Public: what a store's product page shows ─────────

-- A product's average from every rating, its star breakdown, and the newest published comments.
-- Null when the store hasn't turned product reviews on.
create function public.get_product_reviews(p_merchant_id bigint, p_product text, p_limit integer default 10)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with store as (
    select organization_id from public.salla_connections
    where merchant_id = p_merchant_id and show_product_reviews
  ),
  rated as (
    select r.* from public.product_reviews r
    join store s on s.organization_id = r.organization_id
    where r.product_ref = p_product and r.public_hidden_at is null
  )
  select case when exists (select 1 from store) then jsonb_build_object(
    'ratings', (select count(*) from rated),
    'score', (select round(avg(rating), 1) from rated),
    'distribution', jsonb_build_array(
      (select count(*) from rated where rating = 1), (select count(*) from rated where rating = 2),
      (select count(*) from rated where rating = 3), (select count(*) from rated where rating = 4),
      (select count(*) from rated where rating = 5)
    ),
    'summary', (
      select jsonb_build_object('ar', s.text_ar, 'en', s.text_en, 'based_on', s.based_on)
      from public.product_review_summaries s join store on store.organization_id = s.organization_id
      where s.product_ref = p_product
    ),
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object('rating', rating, 'name', reviewer_name, 'comment', comment, 'at', submitted_at) order by submitted_at desc, id), '[]')
      from (
        select * from rated where publish_consent and comment is not null
        order by submitted_at desc, id
        limit least(greatest(coalesce(p_limit, 10), 1), 30)
      ) page
    )
  ) end;
$$;

-- What the store shows on every page: the seal (homepage) and recent reviews (pop-ups).
-- Null unless the store turned one of them on. Satisfied customers are orders whose products were
-- rated 4 or 5 on average. Pop-ups use only reviews the customer agreed to publish, from the last
-- 60 days.
create function public.get_store_reviews(p_merchant_id bigint)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with store as (
    select organization_id, store_seal, show_review_popups from public.salla_connections
    where merchant_id = p_merchant_id and (store_seal <> 'off' or show_review_popups)
  ),
  rated as (
    select r.* from public.product_reviews r
    join store s on s.organization_id = r.organization_id
    where r.public_hidden_at is null
  ),
  orders as (
    select request_id, avg(rating) as score from rated group by request_id
  )
  select case when exists (select 1 from store) then jsonb_build_object(
    'seal', (select store_seal from store),
    'popups', (select show_review_popups from store),
    'ratings', (select count(*) from rated),
    'score', (select round(avg(rating), 1) from rated),
    'orders', (select count(*) from orders),
    'satisfied', (select count(*) from orders where score >= 4),
    'recent', case when (select show_review_popups from store) then (
      select coalesce(jsonb_agg(jsonb_build_object('product', product_name, 'image', product_image, 'rating', rating, 'name', reviewer_name, 'comment', comment, 'at', submitted_at) order by submitted_at desc), '[]')
      from (
        select * from rated
        where publish_consent and comment is not null and rating >= 4 and submitted_at > now() - interval '60 days'
        order by submitted_at desc, id
        limit 10
      ) page
    ) else '[]'::jsonb end
  ) end;
$$;

revoke all on function
  public.get_review_products(text),
  public.submit_product_reviews(text, jsonb, text, boolean),
  public.get_product_reviews(bigint, text, integer),
  public.get_store_reviews(bigint)
from public, anon, authenticated;
grant execute on function public.get_review_products(text), public.submit_product_reviews(text, jsonb, text, boolean) to service_role;
revoke all on function public.product_summaries_due(integer) from public, anon, authenticated;
grant execute on function public.product_summaries_due(integer) to service_role;
grant execute on function public.get_product_reviews(bigint, text, integer), public.get_store_reviews(bigint) to anon, authenticated, service_role;
