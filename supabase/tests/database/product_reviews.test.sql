begin;
select plan(31);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'owner@example.com'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'outsider@example.com'),
  ('cccccccc-0000-0000-0000-00000000000c', 'staff@example.com');

create function pg_temp.act_as(user_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.act_as(uuid) to authenticated;

set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select public.create_organization('Reviews Shop', 'retail', 'ar', 'Online store', null, 'online');
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select public.create_organization('Other Shop', 'retail', 'ar', 'Online store', null, 'online');
reset role;
insert into public.organization_members (organization_id, user_id, role)
select id, 'cccccccc-0000-0000-0000-00000000000c', 'staff' from public.organizations where name = 'Reviews Shop';

insert into public.surveys (organization_id, name, locales, default_locale, questions)
select id, 'After order', '{ar}', 'ar', '[{"id": "11111111-1111-1111-1111-111111111111", "type": "rating", "required": true, "role": "csat", "title": {"ar": "التقييم"}}]'::jsonb
from public.organizations where name = 'Reviews Shop';
insert into public.survey_links (organization_id, survey_id, location_id, public_code)
select s.organization_id, s.id, l.id, 'ReviewLnk1'
from public.surveys s join public.locations l on l.organization_id = s.organization_id;

insert into public.salla_connections (organization_id, merchant_id, store_name)
select id, 2002, 'متجر المراجعات' from public.organizations where name = 'Reviews Shop';

insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale, source)
select organization_id, id, 'ReviewToken00000000001', repeat('a', 64), '1234', 'ar', 'salla' from public.survey_links where public_code = 'ReviewLnk1';
insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale, source, created_at)
select organization_id, id, 'ReviewToken00000000002', repeat('b', 64), '5678', 'ar', 'salla', now() - interval '40 days' from public.survey_links where public_code = 'ReviewLnk1';

create temp table ids as select
  (select id from public.organizations where name = 'Reviews Shop') as org,
  (select id from public.whatsapp_requests where token = 'ReviewToken00000000001') as request,
  (select id from public.whatsapp_requests where token = 'ReviewToken00000000002') as old_request;
grant select on ids to authenticated, service_role, anon;

-- ───── The server keeps the order's products ─────
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok(
  $$insert into public.order_products (organization_id, request_id, product_ref, name) select org, request, '501', 'فستان' from ids$$,
  '42501', null, 'teams can''t add order products themselves'
);
reset role;
set local role service_role;
select lives_ok(
  $$insert into public.order_products (organization_id, request_id, product_ref, name, image_url, position)
    select org, request, '501', 'فستان سهرة', 'https://cdn.salla.sa/dress.jpg', 0 from ids
    union all select org, request, '502', 'عطر ورد', null, 1 from ids
    union all select org, old_request, '501', 'فستان سهرة', null, 0 from ids$$,
  'the server saves the products of each asked order'
);
select throws_ok(
  $$insert into public.order_products (organization_id, request_id, product_ref, name, image_url) select org, request, '503', 'شنطة', 'http://cdn.salla.sa/x.jpg' from ids$$,
  '23514', null, 'product pictures must be https'
);
reset role;

set local role authenticated;
select pg_temp.act_as('cccccccc-0000-0000-0000-00000000000c');
select is((select count(*) from public.order_products)::int, 3, 'members read their order products');
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select is((select count(*) from public.order_products)::int, 0, 'other businesses see none');
reset role;

-- ───── The customer rates the products ─────
set local role anon;
select throws_ok(
  $$select public.submit_product_reviews('ReviewToken00000000001', '[{"product": "501", "rating": 5}]', null, true)$$,
  '42501', null, 'customers rate through the server only'
);
reset role;

set local role service_role;
select is(
  (select jsonb_array_length(public.get_review_products('ReviewToken00000000001'))),
  2, 'the thank-you screen gets the order''s two products'
);
select is(public.get_review_products('ReviewToken00000000002'), '[]'::jsonb, 'requests older than 30 days offer no products');
select throws_ok(
  $$select public.submit_product_reviews('ReviewToken00000000001', '[{"product": "501", "rating": 6}]', null, true)$$,
  'P0001', 'invalid_review', 'ratings are 1 to 5 stars'
);
select throws_ok(
  $$select public.submit_product_reviews('ReviewToken00000000009', '[{"product": "501", "rating": 5}]', null, true)$$,
  'P0001', 'unavailable', 'an unknown link can''t rate'
);
select is(
  public.submit_product_reviews('ReviewToken00000000001',
    '[{"product": "501", "rating": 5, "comment": "  قماشه ممتاز  "}, {"product": "502", "rating": 2}, {"product": "999", "rating": 1}]',
    '  Reem  ', true),
  2, 'both products are saved; a product not in the order is ignored'
);
select is(
  public.submit_product_reviews('ReviewToken00000000001', '[{"product": "501", "rating": 1}]', null, false),
  0, 'a product can''t be rated twice for the same order'
);
select is(public.get_review_products('ReviewToken00000000001'), '[]'::jsonb, 'nothing is left to rate');
select results_eq(
  $$select product_ref, comment, reviewer_name, publish_consent from public.product_reviews order by product_ref$$,
  $$values ('501', 'قماشه ممتاز', 'Reem', true), ('502', null::text, 'Reem', false)$$,
  'comments are trimmed, and only a review with a comment is published'
);
reset role;

-- ───── Teams can read but never change reviews ─────
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok($$update public.product_reviews set rating = 5$$, '42501', null, 'teams can''t change a rating');
select throws_ok($$delete from public.product_reviews$$, '42501', null, 'teams can''t delete a review');

-- ───── The store's product pages ─────
set local role anon;
select is(public.get_product_reviews(2002, '501'), null, 'nothing is shown until the store turns product reviews on');
reset role;

set local role authenticated;
select pg_temp.act_as('cccccccc-0000-0000-0000-00000000000c');
update public.salla_connections set show_product_reviews = true;
reset role;
select is((select show_product_reviews from public.salla_connections where merchant_id = 2002), false, 'staff can''t turn it on');
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
update public.salla_connections set show_product_reviews = true;
reset role;

set local role anon;
select is(
  (select jsonb_build_object('ratings', r -> 'ratings', 'score', r -> 'score', 'items', jsonb_array_length(r -> 'items'), 'name', r -> 'items' -> 0 -> 'name')
   from public.get_product_reviews(2002, '501') r),
  '{"ratings": 1, "score": 5.0, "items": 1, "name": "Reem"}'::jsonb,
  'a managed-on store shows the product''s score and its published comment'
);
reset role;

-- ───── AI summary of published comments ─────
insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale, source)
select organization_id, id, 'ReviewToken0000000000' || n, repeat(n::text, 64), '000' || n, 'ar', 'salla'
from public.survey_links, generate_series(3, 5) n where public_code = 'ReviewLnk1';

set local role service_role;
select is((select count(*)::int from public.product_summaries_due()), 0, 'one published comment is too few to summarise');
reset role;

insert into public.product_reviews (organization_id, request_id, product_ref, product_name, rating, comment, publish_consent)
select w.organization_id, w.id, '501', 'فستان سهرة', 4, 'مقاسه مضبوط', n <> 5
from public.whatsapp_requests w, generate_series(3, 5) n where w.token = 'ReviewToken0000000000' || n;

set local role service_role;
select is(
  (select jsonb_agg(jsonb_build_object('product', product_ref, 'comments', comments)) from public.product_summaries_due()),
  '[{"product": "501", "comments": 3}]'::jsonb,
  'three published comments make the product due (private ones don''t count)'
);
reset role;

set local role anon;
select throws_ok($$select * from public.product_summaries_due()$$, '42501', null, 'the public can''t list products to summarise');
reset role;
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok(
  $$insert into public.product_review_summaries (organization_id, product_ref, text_ar, text_en, based_on, model, prompt_version)
    select org, '501', '{}', '{}', 3, 'x', 'x' from ids$$,
  '42501', null, 'teams can''t write the summary'
);
reset role;

set local role service_role;
insert into public.product_review_summaries (organization_id, product_ref, text_ar, text_en, based_on, model, prompt_version)
select org, '501', '{"summary": "المقاس مضبوط", "pros": ["المقاس"], "cons": []}', '{"summary": "True to size", "pros": ["Fit"], "cons": []}', 3, 'fake', 'v1' from ids;
select is((select count(*)::int from public.product_summaries_due()), 0, 'an up-to-date summary isn''t due');
reset role;

set local role anon;
select is(
  (select r -> 'summary' -> 'ar' ->> 'summary' from public.get_product_reviews(2002, '501') r),
  'المقاس مضبوط', 'the store shows the summary'
);
reset role;

-- ───── Store-wide: seal and pop-ups ─────
set local role anon;
select is(public.get_store_reviews(2002), null, 'nothing store-wide until the store turns it on');
reset role;
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
update public.salla_connections set store_seal = 'section', show_review_popups = true;
reset role;
select is((select store_seal from public.salla_connections where merchant_id = 2002), 'section', 'a manager chooses where the seal goes');
set local role anon;
select is(
  (select jsonb_build_object('seal', r -> 'seal', 'ratings', r -> 'ratings', 'orders', r -> 'orders', 'satisfied', r -> 'satisfied', 'recent', jsonb_array_length(r -> 'recent'))
   from public.get_store_reviews(2002) r),
  '{"seal": "section", "ratings": 5, "orders": 4, "satisfied": 3, "recent": 3}'::jsonb,
  'the store shows its satisfied customers and recent published reviews'
);
reset role;
select throws_ok(
  $$update public.salla_connections set store_seal = 'footer'$$,
  '23514', null, 'the seal goes only in the hero or as a section'
);

update public.product_reviews set public_hidden_at = now() where product_ref = '501' and comment = 'مقاسه مضبوط';
set local role service_role;
select is(
  (select jsonb_agg(jsonb_build_object('product', product_ref, 'comments', comments)) from public.product_summaries_due()),
  '[{"product": "501", "comments": 1}]'::jsonb,
  'a summary left with too few published comments is due, to be removed'
);
reset role;

update public.product_reviews set public_hidden_at = now() where product_ref = '501';
set local role anon;
select is(
  (select r -> 'ratings' from public.get_product_reviews(2002, '501') r),
  '0'::jsonb, 'a review the Satis team hid is left out'
);
reset role;

select * from finish();
rollback;
