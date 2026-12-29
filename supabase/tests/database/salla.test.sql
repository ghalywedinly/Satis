begin;
select plan(16);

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
select public.create_organization('Salla Shop', 'retail', 'ar', 'Online store', null, 'online');
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select public.create_organization('Other Shop', 'retail', 'ar', 'Online store', null, 'online');
reset role;
insert into public.organization_members (organization_id, user_id, role)
select id, 'cccccccc-0000-0000-0000-00000000000c', 'staff' from public.organizations where name = 'Salla Shop';

insert into public.surveys (organization_id, name, locales, default_locale, questions)
select id, 'After order', '{ar}', 'ar', '[{"id": "11111111-1111-1111-1111-111111111111", "type": "rating", "required": true, "role": "csat", "title": {"ar": "التقييم"}}]'::jsonb
from public.organizations where name in ('Salla Shop', 'Other Shop');
insert into public.survey_links (organization_id, survey_id, location_id, public_code)
select s.organization_id, s.id, l.id, case o.name when 'Salla Shop' then 'SallaLink1' else 'OtherLink1' end
from public.surveys s join public.locations l on l.organization_id = s.organization_id join public.organizations o on o.id = s.organization_id
where o.name in ('Salla Shop', 'Other Shop');

create temp table ids as select
  (select id from public.organizations where name = 'Salla Shop') as org,
  (select id from public.organizations where name = 'Other Shop') as other_org,
  (select id from public.survey_links where public_code = 'SallaLink1') as link,
  (select id from public.survey_links where public_code = 'OtherLink1') as other_link;
grant select on ids to authenticated, service_role;

-- ───── The server connects a store ─────
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok(
  $$insert into public.salla_connections (organization_id, merchant_id, store_name) select org, 1001, 'متجر' from ids$$,
  '42501', null, 'teams can''t connect a store themselves: only after signing in with Salla'
);
reset role;
set local role service_role;
select lives_ok(
  $$insert into public.salla_connections (organization_id, merchant_id, store_name) select org, 1001, 'متجر سلة' from ids$$,
  'the server records the connected store'
);
select throws_ok(
  $$insert into public.salla_connections (organization_id, merchant_id, store_name) select other_org, 1001, 'متجر سلة' from ids$$,
  '23505', null, 'a Salla store belongs to one business'
);
select lives_ok(
  $$select public.salla_save_tokens(1001, 'v1.encrypted', null, null)$$,
  'the server keeps the encrypted keys'
);
reset role;

-- ───── Teams set it up ─────
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select is((select store_name from public.salla_connections), 'متجر سلة', 'the team sees its connected store');
select throws_ok($$select * from public.salla_tokens_for(1001)$$, '42501', null, 'nobody in the app can read Salla keys');
select throws_ok(
  $$update public.salla_connections set auto_send = true$$,
  '23514', null, 'automatic sending needs a survey first'
);
select lives_ok(
  $$update public.salla_connections set link_id = (select link from ids), delay_days = 2, auto_send = true$$,
  'a manager picks the survey, the delay, and turns it on'
);
select is(
  (select consent_confirmed_by::text || ':' || (consent_confirmed_at is not null)::text from public.salla_connections),
  'aaaaaaaa-0000-0000-0000-00000000000a:true', 'turning it on records who confirmed customers agreed'
);
select throws_ok(
  $$update public.salla_connections set link_id = (select other_link from ids)$$,
  '23503', null, 'the survey must be the business''s own'
);
select throws_ok(
  $$update public.salla_connections set merchant_id = 2002$$,
  '42501', null, 'the connected store can''t be swapped'
);

select pg_temp.act_as('cccccccc-0000-0000-0000-00000000000c');
update public.salla_connections set delay_days = 9;
select is((select delay_days from public.salla_connections)::int, 2, 'staff can see the settings but not change them');

select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.salla_connections), 0, 'other businesses don''t see the store');
reset role;

-- ───── Delivered orders wait for their message ─────
set local role service_role;
insert into public.salla_orders (organization_id, salla_order_id, reference, send_after) select org, 555, '10234', now() from ids;
select throws_ok(
  $$insert into public.salla_orders (organization_id, salla_order_id, send_after) select org, 555, now() from ids$$,
  '23505', null, 'one request per order, even if Salla reports it twice'
);
reset role;
set local role authenticated;
select pg_temp.act_as('cccccccc-0000-0000-0000-00000000000c');
select is((select reference from public.salla_orders), '10234', 'the team sees orders waiting for their message');
select throws_ok($$update public.salla_orders set status = 'sent'$$, '42501', null, 'only the server moves orders along');

select * from finish();
rollback;
