-- Salla stores (Online businesses).
--
-- A business connects its Salla store by signing in with Salla. From then on, when an order is
-- delivered or completed, Salla tells Satis (a signed webhook), and Satis sends the customer a
-- WhatsApp rating request a set number of days later.
--
-- Privacy: Satis never stores the customer's number. The waiting list keeps only Salla's order id;
-- at send time the server asks Salla for the order, sends, and keeps the usual hash and last 4
-- digits in whatsapp_requests. Salla's access keys are encrypted by the app before they're stored
-- and live in a private table only the server can read.

create table public.salla_connections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations (id) on delete cascade,
  -- Salla's store ("merchant") id. One store belongs to one Satis business.
  merchant_id bigint not null unique,
  store_name text not null check (char_length(store_name) between 1 and 200),
  -- Which survey (and its location) the message links to. Null until the team picks one.
  link_id uuid,
  -- Days after delivery before the message goes out (0 = the same day).
  delay_days smallint not null default 1 check (delay_days between 0 and 14),
  locale public.app_locale not null default 'ar',
  -- Off until a manager turns it on and confirms customers agreed to order messages.
  auto_send boolean not null default false,
  consent_confirmed_by uuid references auth.users (id) on delete set null,
  consent_confirmed_at timestamptz,
  last_event_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (link_id, organization_id) references public.survey_links (id, organization_id) on delete set null (link_id),
  check (not auto_send or (link_id is not null and consent_confirmed_at is not null))
);

create trigger salla_connections_set_updated_at before update on public.salla_connections
for each row execute function private.set_updated_at();

alter table public.salla_connections enable row level security;
revoke all on public.salla_connections from anon, authenticated;
create policy "Members can read their Salla connection" on public.salla_connections
for select to authenticated using ((select private.is_member(organization_id)));
create policy "Managers can change Salla settings" on public.salla_connections
for update to authenticated
using ((select private.has_role(organization_id, 'manager')))
with check ((select private.has_role(organization_id, 'manager')));
create policy "Managers can disconnect Salla" on public.salla_connections
for delete to authenticated using ((select private.has_role(organization_id, 'manager')));
grant select, delete on public.salla_connections to authenticated;
grant update (link_id, delay_days, locale, auto_send) on public.salla_connections to authenticated;
-- Connections are created by the server after Salla confirms the sign-in.
grant select, insert, update, delete on public.salla_connections to service_role;

-- Whoever turns automatic sending on is recorded as confirming consent.
create function private.salla_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.auto_send and not coalesce(old.auto_send, false) then
    new.consent_confirmed_by := coalesce(auth.uid(), new.consent_confirmed_by);
    new.consent_confirmed_at := now();
  end if;
  return new;
end;
$$;
create trigger salla_connections_consent before update on public.salla_connections
for each row execute function private.salla_consent();

-- Salla access keys, encrypted by the app (SALLA_TOKEN_KEY). Server only.
create table private.salla_tokens (
  merchant_id bigint primary key,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);
revoke all on private.salla_tokens from public, anon, authenticated;

-- The private schema isn't reachable through the API: the server uses these.
create function public.salla_save_tokens(p_merchant_id bigint, p_access_token text, p_refresh_token text, p_expires_at timestamptz)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.salla_tokens (merchant_id, access_token, refresh_token, expires_at, updated_at)
  values (p_merchant_id, p_access_token, p_refresh_token, p_expires_at, now())
  on conflict (merchant_id) do update
    set access_token = excluded.access_token, refresh_token = excluded.refresh_token,
        expires_at = excluded.expires_at, updated_at = now();
$$;

create function public.salla_tokens_for(p_merchant_id bigint)
returns table (access_token text, refresh_token text, expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select t.access_token, t.refresh_token, t.expires_at from private.salla_tokens t where t.merchant_id = p_merchant_id;
$$;

create function public.salla_delete_tokens(p_merchant_id bigint)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.salla_tokens where merchant_id = p_merchant_id;
$$;

revoke execute on function
  public.salla_save_tokens(bigint, text, text, timestamptz),
  public.salla_tokens_for(bigint),
  public.salla_delete_tokens(bigint)
from public, anon, authenticated;
grant execute on function
  public.salla_save_tokens(bigint, text, text, timestamptz),
  public.salla_tokens_for(bigint),
  public.salla_delete_tokens(bigint)
to service_role;

-- Delivered orders waiting for their rating request.
create type public.salla_order_status as enum ('waiting', 'sent', 'skipped', 'failed');

create table public.salla_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  salla_order_id bigint not null,
  -- The order number customers and the team see.
  reference text check (char_length(reference) <= 60),
  status public.salla_order_status not null default 'waiting',
  send_after timestamptz not null,
  -- Why it wasn't sent: no_phone, opted_out, recent, not_found, off, not_configured.
  skip_reason text check (char_length(skip_reason) <= 40),
  request_id uuid references public.whatsapp_requests (id) on delete set null,
  attempts smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Salla can report the same order as delivered and then completed: one request per order.
  unique (organization_id, salla_order_id)
);
create index salla_orders_due_idx on public.salla_orders (send_after) where status = 'waiting';
create index salla_orders_organization_idx on public.salla_orders (organization_id, created_at desc);

create trigger salla_orders_set_updated_at before update on public.salla_orders
for each row execute function private.set_updated_at();

alter table public.salla_orders enable row level security;
revoke all on public.salla_orders from anon, authenticated;
create policy "Members can read Salla orders" on public.salla_orders
for select to authenticated using ((select private.is_member(organization_id)));
grant select on public.salla_orders to authenticated;
grant select, insert, update on public.salla_orders to service_role;
