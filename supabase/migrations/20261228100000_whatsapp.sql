-- WhatsApp feedback requests (Stores and Online).
--
-- A team member sends a customer a WhatsApp message from Satis's WhatsApp Business number,
-- with a button that opens the survey of one location. Each message carries a random token in
-- its link, so the answer that comes back is matched to the request ("answered").
--
-- Privacy: the customer's phone number is never stored. Each request keeps a salted hash of it
-- (to stop repeat messages and honour opt-outs) and its last 4 digits (so the team can tell
-- requests apart). A customer who replies STOP is opted out of every Satis message.
--
-- Rows are created by team members (staff and up) after the message is sent; delivery status,
-- opt-outs and answers are written only by the server (webhook, survey submission).

alter table public.survey_links add constraint survey_links_id_organization_key unique (id, organization_id);

create type public.whatsapp_status as enum ('sent', 'delivered', 'read', 'answered', 'failed');

create table public.whatsapp_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  link_id uuid not null,
  -- Random, in the survey link (?w=...): ties the answer to this request.
  token text not null unique check (token ~ '^[A-Za-z0-9]{22}$'),
  phone_hash text not null check (phone_hash ~ '^[a-f0-9]{64}$'),
  phone_last4 text not null check (phone_last4 ~ '^[0-9]{4}$'),
  locale public.app_locale not null,
  -- The bill or order number, if the team adds one, to find the visit later.
  order_ref text check (char_length(order_ref) between 1 and 60),
  status public.whatsapp_status not null default 'sent',
  -- Typed in by a team member, or sent automatically for an online store's order (Salla).
  source text not null default 'manual' check (source in ('manual', 'salla')),
  provider_message_id text unique check (char_length(provider_message_id) <= 200),
  failure text check (char_length(failure) <= 200),
  response_id uuid unique,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  answered_at timestamptz,
  foreign key (link_id, organization_id) references public.survey_links (id, organization_id) on delete cascade,
  foreign key (response_id, organization_id) references public.survey_responses (id, organization_id) on delete set null (response_id)
);

create index whatsapp_requests_organization_created_idx on public.whatsapp_requests (organization_id, created_at desc);
create index whatsapp_requests_phone_idx on public.whatsapp_requests (organization_id, phone_hash, created_at desc);

create trigger whatsapp_requests_set_updated_at before update on public.whatsapp_requests
for each row execute function private.set_updated_at();

alter table public.whatsapp_requests enable row level security;
revoke all on public.whatsapp_requests from anon, authenticated;

create policy "Members can read WhatsApp requests" on public.whatsapp_requests
for select to authenticated using ((select private.is_member(organization_id)));
-- Staff record the message they just sent; only the server moves it on from there.
create policy "Staff can record sent WhatsApp requests" on public.whatsapp_requests
for insert to authenticated
with check (
  (select private.has_role(organization_id, 'staff'))
  and created_by = (select auth.uid())
  and status in ('sent', 'failed')
  and source = 'manual'
  and response_id is null
  and answered_at is null
  -- Software businesses collect inside their app, not on WhatsApp.
  and exists (select 1 from public.organizations o where o.id = organization_id and o.product_line <> 'software')
);
grant select on public.whatsapp_requests to authenticated;
grant insert (organization_id, link_id, token, phone_hash, phone_last4, locale, order_ref, status, source, provider_message_id, failure)
  on public.whatsapp_requests to authenticated;
-- Automatic sends (online store orders) are recorded by the server.
grant select, insert on public.whatsapp_requests to service_role;

-- Customers who replied STOP. Global: they're opted out of the Satis number, for every business.
create table private.whatsapp_opt_outs (
  phone_hash text primary key check (phone_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);
revoke all on private.whatsapp_opt_outs from public, anon, authenticated;

-- ───────── Functions ─────────

-- Members, before sending: has this customer opted out? Answers only yes or no.
create function public.whatsapp_opted_out(p_phone_hash text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.whatsapp_opt_outs where phone_hash = p_phone_hash);
$$;

-- Server (webhook): the customer replied STOP.
create function public.whatsapp_opt_out(p_phone_hash text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.whatsapp_opt_outs (phone_hash) values (p_phone_hash) on conflict do nothing;
$$;

-- Server (webhook): WhatsApp reported a message as delivered, read or failed. Status only moves
-- forward (sent → delivered → read → answered); a failure can't undo a delivery or an answer.
create function public.update_whatsapp_status(p_message_id text, p_status public.whatsapp_status, p_failure text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.whatsapp_requests
  set status = p_status,
      failure = case when p_status = 'failed' then left(p_failure, 200) else failure end
  where provider_message_id = p_message_id
    and p_status in ('delivered', 'read', 'failed')
    and (
      (p_status = 'failed' and status = 'sent')
      or (p_status = 'delivered' and status = 'sent')
      or (p_status = 'read' and status in ('sent', 'delivered'))
    );
$$;

-- Server (survey submission): the customer answered from the WhatsApp link. Only for the same
-- survey link, once, and within 30 days of the message.
create function public.link_whatsapp_answer(p_token text, p_response_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated int;
begin
  update public.whatsapp_requests w
  set status = 'answered', response_id = r.id, answered_at = now()
  from public.survey_responses r
  where w.token = p_token
    and r.id = p_response_id
    and r.link_id = w.link_id
    and r.organization_id = w.organization_id
    and w.response_id is null
    and w.created_at > now() - interval '30 days';
  get diagnostics updated = row_count;
  return updated > 0;
end;
$$;

revoke execute on function
  public.whatsapp_opted_out(text),
  public.whatsapp_opt_out(text),
  public.update_whatsapp_status(text, public.whatsapp_status, text),
  public.link_whatsapp_answer(text, uuid)
from public, anon, authenticated;
grant execute on function public.whatsapp_opted_out(text) to authenticated, service_role;
grant execute on function
  public.whatsapp_opt_out(text),
  public.update_whatsapp_status(text, public.whatsapp_status, text),
  public.link_whatsapp_answer(text, uuid)
to service_role;
