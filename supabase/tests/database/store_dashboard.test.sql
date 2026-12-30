begin;
select plan(16);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'owner@example.com'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'outsider@example.com');

create function pg_temp.act_as(user_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.act_as(uuid) to authenticated;

set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select public.create_organization('Nora Café', 'cafe', 'ar', 'Tahlia');
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select public.create_organization('Other Gym', 'gym', 'en', 'Riyadh');
reset role;

insert into public.locations (organization_id, name)
select id, 'Corniche' from public.organizations where name = 'Nora Café';

insert into public.surveys (organization_id, name, locales, default_locale, questions)
select id, 'Post-visit', '{ar}', 'ar', '[
  {"id": "11111111-1111-1111-1111-111111111111", "type": "rating", "required": false, "role": "csat", "title": {"ar": "التقييم"}},
  {"id": "22222222-2222-2222-2222-222222222222", "type": "nps", "required": false, "title": {"ar": "التوصية"}},
  {"id": "33333333-3333-3333-3333-333333333333", "type": "multiple_choice", "required": false, "title": {"ar": "ما الذي أعجبك؟"},
   "options": [{"id": "44444444-4444-4444-4444-444444444444", "label": {"ar": "الخدمة"}}, {"id": "55555555-5555-5555-5555-555555555555", "label": {"ar": "السعر"}}]}
]'::jsonb from public.organizations where name = 'Nora Café';
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select public.publish_survey((select id from public.surveys where name = 'Post-visit'));
reset role;
insert into public.survey_links (organization_id, survey_id, location_id, public_code)
select s.organization_id, s.id, l.id, case l.name when 'Tahlia' then 'TahliaCode' else 'CornicheCd' end
from public.surveys s join public.locations l on l.organization_id = s.organization_id;

create temp table ids as select
  (select id from public.organizations where name = 'Nora Café') as org,
  (select id from public.surveys where name = 'Post-visit') as survey,
  (select id from public.locations where name = 'Tahlia') as tahlia,
  (select current_version_id from public.surveys where name = 'Post-visit') as version;
grant select on ids to authenticated, service_role;

-- Five responses: four this week (Saudi days 1–3 March), one the week before.
set local role service_role;
select public.submit_survey_response('TahliaCode', (select version from ids), '99999999-0000-0000-0000-000000000001', 'ar',
  '{"11111111-1111-1111-1111-111111111111": {"number": 5}, "22222222-2222-2222-2222-222222222222": {"number": 10},
    "33333333-3333-3333-3333-333333333333": {"options": ["44444444-4444-4444-4444-444444444444", "55555555-5555-5555-5555-555555555555"]}}', 'mobile');
select public.submit_survey_response('TahliaCode', (select version from ids), '99999999-0000-0000-0000-000000000002', 'ar',
  '{"11111111-1111-1111-1111-111111111111": {"number": 4}, "22222222-2222-2222-2222-222222222222": {"number": 8},
    "33333333-3333-3333-3333-333333333333": {"options": ["44444444-4444-4444-4444-444444444444"]}}', 'mobile');
select public.submit_survey_response('CornicheCd', (select version from ids), '99999999-0000-0000-0000-000000000003', 'ar',
  '{"11111111-1111-1111-1111-111111111111": {"number": 2}, "22222222-2222-2222-2222-222222222222": {"number": 3}}', 'mobile');
select public.submit_survey_response('CornicheCd', (select version from ids), '99999999-0000-0000-0000-000000000004', 'ar',
  '{"22222222-2222-2222-2222-222222222222": {"number": 9}}', 'mobile');
select public.submit_survey_response('TahliaCode', (select version from ids), '99999999-0000-0000-0000-000000000005', 'ar',
  '{"11111111-1111-1111-1111-111111111111": {"number": 1}}', 'mobile');
reset role;

-- Saudi days: 1 = 1 March 09:00 (Tahlia, 5), 2 = 1 March 12:00 (Tahlia, 4), 3 and 4 = 3 March 12:00
-- and 13:00 at Corniche (2, then NPS only), 5 = 25 February (Tahlia, 1).
update public.survey_responses set submitted_at = case right(submission_id::text, 1)
  when '1' then '2026-03-01 06:00:00+00'
  when '2' then '2026-03-01 09:00:00+00'
  when '3' then '2026-03-03 09:00:00+00'
  when '4' then '2026-03-03 10:00:00+00'
  else '2026-02-25 09:00:00+00' end::timestamptz;
-- A second low rating at Corniche in the same three hours, so it shows as a shift to watch.
update public.survey_responses set csat_score = 1 where submission_id = '99999999-0000-0000-0000-000000000004';

create temp table win as select '2026-02-28 21:00:00+00'::timestamptz as f, '2026-03-07 21:00:00+00'::timestamptz as t;
grant select on win to authenticated;

-- ───── Goal ─────
select is((select score_goal from public.organizations where name = 'Nora Café'), 4.2::numeric, 'every business starts with a goal of 4.2');

set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select lives_ok($$update public.organizations set score_goal = 4.5 where name = 'Nora Café'$$, 'the owner can set the goal');
select throws_ok($$update public.organizations set score_goal = 5.5 where name = 'Nora Café'$$, '23514', null, 'a goal stays between 1 and 5');
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
update public.organizations set score_goal = 1 where name = 'Nora Café';
reset role;
select is((select score_goal from public.organizations where name = 'Nora Café'), 4.5::numeric, 'another business cannot change the goal');

-- ───── Follow-up time ─────
select is((select count(*)::int from public.survey_responses where handled_at is not null), 0, 'new responses have not been followed up');

set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
update public.survey_responses set status = 'in_progress' where submission_id = '99999999-0000-0000-0000-000000000003';
reset role;
select isnt((select handled_at from public.survey_responses where submission_id = '99999999-0000-0000-0000-000000000003'), null, 'moving a response out of "new" stamps when it was followed up');

update public.survey_responses set handled_at = '2026-03-03 10:00:00+00' where submission_id = '99999999-0000-0000-0000-000000000003';
select isnt(
  (select handled_at from public.survey_responses where submission_id = '99999999-0000-0000-0000-000000000003'),
  '2026-03-03 10:00:00+00'::timestamptz,
  'the follow-up time cannot be rewritten'
);

set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok(
  $$update public.survey_responses set handled_at = now() where submission_id = '99999999-0000-0000-0000-000000000001'$$,
  '42501', null, 'teams cannot set the follow-up time themselves'
);
reset role;

-- ───── Store dashboard ─────
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
create temp table dash as select public.get_store_dashboard((select org from ids), (select f from win), (select t from win), null, null, '2026-03-03 11:00:00+00') as d;
reset role;

select is((select (d->'today'->>'responses')::int from dash), 2, 'today counts the responses of the current Saudi day');
select is((select (d->'waiting'->>'count')::int from dash), 1, 'customers waiting: low ratings still new in the period');
select is((select (d->'followUp'->>'count')::int from dash), 1, 'follow-up time counts responses that were followed up');
select is((select jsonb_array_length(d->'weeks') from dash), 12, 'twelve weeks for the weekly score');
select is(
  (select (b->>'csatCount')::int from dash, jsonb_array_elements(d->'branches') b where b->>'name' = 'Tahlia'),
  2,
  'each branch has its own ratings for the period'
);
select is(
  (select (s->>'negative')::int from dash, jsonb_array_elements(d->'shifts') s where s->>'locationName' = 'Corniche' and (s->>'dow')::int = 2 and (s->>'startHour')::int = 12),
  2,
  'two low ratings in the same three hours make a shift to watch'
);

set local role authenticated;
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select is(
  (select jsonb_array_length(public.get_store_dashboard((select org from ids), (select f from win), (select t from win))->'branches')),
  0,
  'another business sees nothing'
);
reset role;

set local role anon;
select throws_ok(
  $$select public.get_store_dashboard('00000000-0000-0000-0000-000000000000', now() - interval '7 days', now())$$,
  '42501', null, 'visitors cannot read the store dashboard'
);
reset role;

select * from finish();
rollback;
