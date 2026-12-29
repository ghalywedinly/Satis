begin;
select plan(22);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'owner@example.com'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'outsider@example.com'),
  ('cccccccc-0000-0000-0000-00000000000c', 'viewer@example.com');

create function pg_temp.act_as(user_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.act_as(uuid) to authenticated;

set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select public.create_organization('Whats Café', 'cafe', 'ar', 'Tahlia');
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select public.create_organization('Whats Gym', 'gym', 'en', 'Riyadh');
select public.create_organization('Whats Ledger', 'other', 'en', 'Inside the app', null, 'software');
reset role;

insert into public.organization_members (organization_id, user_id, role)
select id, 'cccccccc-0000-0000-0000-00000000000c', 'viewer' from public.organizations where name = 'Whats Café';

insert into public.surveys (organization_id, name, locales, default_locale, questions)
select id, 'Post-visit', '{ar}', 'ar', '[{"id": "11111111-1111-1111-1111-111111111111", "type": "rating", "required": true, "role": "csat", "title": {"ar": "التقييم"}}]'::jsonb
from public.organizations where name in ('Whats Café', 'Whats Ledger');
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select public.publish_survey(s.id) from public.surveys s join public.organizations o on o.id = s.organization_id where o.name = 'Whats Café';
reset role;
-- Publishing creates links with random codes; use known ones instead.
delete from public.survey_links where organization_id in (select id from public.organizations where name in ('Whats Café', 'Whats Ledger'));
insert into public.survey_links (organization_id, survey_id, location_id, public_code)
select s.organization_id, s.id, l.id, case o.name when 'Whats Café' then 'NoraWhats1' else 'LedgWhats1' end
from public.surveys s join public.locations l on l.organization_id = s.organization_id join public.organizations o on o.id = s.organization_id
where o.name in ('Whats Café', 'Whats Ledger');
-- A second link of the same business, for a different location.
insert into public.locations (organization_id, name) select id, 'Olaya' from public.organizations where name = 'Whats Café';
insert into public.survey_links (organization_id, survey_id, location_id, public_code)
select s.organization_id, s.id, l.id, 'NoraWhats2'
from public.surveys s join public.locations l on l.organization_id = s.organization_id and l.name = 'Olaya'
where s.organization_id = (select id from public.organizations where name = 'Whats Café');

create temp table ids as select
  (select id from public.organizations where name = 'Whats Café') as org,
  (select id from public.organizations where name = 'Whats Gym') as other_org,
  (select id from public.organizations where name = 'Whats Ledger') as software_org,
  (select id from public.survey_links where public_code = 'NoraWhats1') as link,
  (select id from public.survey_links where public_code = 'NoraWhats2') as other_link,
  (select id from public.survey_links where public_code = 'LedgWhats1') as software_link,
  (select current_version_id from public.surveys s join public.organizations o on o.id = s.organization_id where o.name = 'Whats Café') as version,
  repeat('a', 64) as phone;
grant select on ids to authenticated, service_role;

-- ───── Team members record what they sent ─────
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select lives_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale, order_ref, source, provider_message_id)
    select org, link, 'Token00000000000000001', phone, '4567', 'ar', 'B-1042', 'manual', 'wamid.1' from ids$$,
  'a team member records a WhatsApp request they sent'
);
select is((select created_by from public.whatsapp_requests where token = 'Token00000000000000001'), 'aaaaaaaa-0000-0000-0000-00000000000a'::uuid, 'the sender is recorded');
select throws_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale, status)
    select org, link, 'Token00000000000000002', phone, '4567', 'ar', 'answered' from ids$$,
  '42501', null, 'a request can''t be recorded as already answered'
);
select throws_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale)
    select org, link, 'Token00000000000000003', '+966501234567', '4567', 'ar' from ids$$,
  '23514', null, 'phone numbers themselves are never stored, only their hash'
);
select throws_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale, source)
    select org, link, 'Token00000000000000009', phone, '4567', 'ar', 'salla' from ids$$,
  '42501', null, 'automatic (Salla) requests are recorded only by the server'
);
select throws_ok(
  $$update public.whatsapp_requests set status = 'answered' where token = 'Token00000000000000001'$$,
  '42501', null, 'team members can''t change a request''s status'
);
select throws_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale)
    select org, link, 'Token00000000000000001', phone, '4567', 'ar' from ids$$,
  '23505', null, 'each token is used for one message only'
);

select pg_temp.act_as('cccccccc-0000-0000-0000-00000000000c');
select throws_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale)
    select org, link, 'Token00000000000000005', phone, '4567', 'ar' from ids$$,
  '42501', null, 'viewers can''t send WhatsApp requests'
);
select is((select count(*)::int from public.whatsapp_requests), 1, 'viewers see their business''s requests');

select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.whatsapp_requests), 0, 'other businesses see none of them');
select throws_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale)
    select org, link, 'Token00000000000000006', phone, '4567', 'ar' from ids$$,
  '42501', null, 'nobody records requests for a business they don''t belong to'
);
select throws_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale)
    select other_org, link, 'Token00000000000000007', phone, '4567', 'ar' from ids$$,
  '23503', null, 'a request can''t point at another business''s survey link'
);
select throws_ok(
  $$insert into public.whatsapp_requests (organization_id, link_id, token, phone_hash, phone_last4, locale)
    select software_org, software_link, 'Token00000000000000008', phone, '4567', 'en' from ids$$,
  '42501', null, 'software businesses don''t send WhatsApp requests'
);

-- ───── Opt-outs ─────
select is(public.whatsapp_opted_out((select phone from ids)), false, 'members can check whether a customer opted out');
select throws_ok($$select public.whatsapp_opt_out(repeat('a', 64))$$, '42501', null, 'only the server records opt-outs');
select throws_ok($$select * from private.whatsapp_opt_outs$$, '42501', null, 'the opt-out list itself is private');
reset role;
set local role service_role;
select public.whatsapp_opt_out((select phone from ids));
reset role;
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select is(public.whatsapp_opted_out((select phone from ids)), true, 'a customer who replied STOP is opted out');

-- ───── Delivery status, from WhatsApp's webhook ─────
select throws_ok($$select public.update_whatsapp_status('wamid.1', 'read')$$, '42501', null, 'only the server updates delivery status');
reset role;
set local role service_role;
select public.update_whatsapp_status('wamid.1', 'read');
select public.update_whatsapp_status('wamid.1', 'delivered');
select public.update_whatsapp_status('wamid.1', 'failed', 'too late');
select is((select status::text from public.whatsapp_requests where token = 'Token00000000000000001'), 'read', 'status only moves forward');

-- ───── The answer comes back ─────
select public.submit_survey_response('NoraWhats2', (select version from ids), '99999999-0000-0000-0000-000000000001', 'ar',
  '{"11111111-1111-1111-1111-111111111111": {"number": 5}}', 'mobile');
select is(
  public.link_whatsapp_answer('Token00000000000000001', (select id from public.survey_responses where submission_id = '99999999-0000-0000-0000-000000000001')),
  false, 'an answer from another location''s link doesn''t count'
);
select public.submit_survey_response('NoraWhats1', (select version from ids), '99999999-0000-0000-0000-000000000002', 'ar',
  '{"11111111-1111-1111-1111-111111111111": {"number": 4}}', 'mobile');
select is(
  public.link_whatsapp_answer('Token00000000000000001', (select id from public.survey_responses where submission_id = '99999999-0000-0000-0000-000000000002')),
  true, 'the answer from the WhatsApp link marks the request answered'
);
select is(
  (select status::text || ':' || (response_id is not null)::text from public.whatsapp_requests where token = 'Token00000000000000001'),
  'answered:true', 'the request points at its answer'
);

select * from finish();
rollback;
