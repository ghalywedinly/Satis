begin;
select plan(17);

insert into auth.users (id, email) values
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'owner@example.com'),
  ('bbbbbbbb-0000-0000-0000-00000000000c', 'outsider@example.com');

create function pg_temp.act_as(user_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.act_as(uuid) to authenticated;

set local role authenticated;
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select public.create_organization('Ledgerly', 'other', 'en', 'Inside the app', null, 'software');
select public.create_organization('Corner Café', 'cafe', 'ar', 'Olaya');
reset role;

select matches((select widget_key from public.organizations where name = 'Ledgerly'), '^[a-z0-9]{20}$', 'every business gets an install code');
select isnt(
  (select widget_key from public.organizations where name = 'Ledgerly'),
  (select widget_key from public.organizations where name = 'Corner Café'),
  'install codes are different for each business'
);

insert into public.surveys (organization_id, name, locales, default_locale, questions)
select id, 'Product NPS', '{en}', 'en', '[{"id": "11111111-1111-1111-1111-111111111111", "type": "nps", "required": true, "title": {"en": "Recommend us?"}}]'::jsonb
from public.organizations where name = 'Ledgerly';
set local role authenticated;
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select public.publish_survey(id) from public.surveys where name = 'Product NPS';
reset role;
insert into public.survey_links (organization_id, survey_id, location_id, public_code)
select s.organization_id, s.id, l.id, 'LedgRule01'
from public.surveys s join public.locations l on l.organization_id = s.organization_id
where s.name = 'Product NPS';

-- ───── Teams set rules ─────
set local role authenticated;
select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000b');
select lives_ok(
  $$update public.survey_links set widget_trigger = 'event', widget_event = 'exported_report',
      widget_audience = '[{"key": "plan", "op": "is", "value": "pro"}]', widget_page = '/reports',
      widget_repeat_days = 60, widget_sample = 50
    where public_code = 'LedgRule01'$$,
  'a manager can set when, for whom and how often a survey appears'
);
select throws_ok(
  $$update public.survey_links set widget_trigger = 'event', widget_event = null where public_code = 'LedgRule01'$$,
  '23514', null, 'an action rule needs the action''s name'
);
select throws_ok(
  $$update public.survey_links set widget_audience = '[{"key": "email", "op": "is", "value": "a@b.co"}]' where public_code = 'LedgRule01'$$,
  '23514', null, 'rules cannot target emails, names or phone numbers'
);
select throws_ok(
  $$update public.survey_links set widget_audience = '[{"key": "plan", "op": "contains", "value": "pro"}]' where public_code = 'LedgRule01'$$,
  '23514', null, 'only "is" and "is not" conditions'
);
select throws_ok(
  $$update public.survey_links set widget_audience = '[{"key":"a","op":"is","value":"1"},{"key":"b","op":"is","value":"1"},{"key":"c","op":"is","value":"1"},{"key":"d","op":"is","value":"1"}]' where public_code = 'LedgRule01'$$,
  '23514', null, 'at most three conditions'
);
select throws_ok(
  $$update public.survey_links set widget_sample = 0 where public_code = 'LedgRule01'$$,
  '23514', null, 'the share of customers is between 1% and 100%'
);
select lives_ok(
  $$update public.organizations set widget_cap_days = 30 where name = 'Ledgerly'$$,
  'an admin can change the business-wide limit'
);
select throws_ok(
  $$update public.organizations set widget_key = 'abcdefabcdefabcdef12' where name = 'Ledgerly'$$,
  '42501', null, 'the install code cannot be edited by teams'
);
select throws_ok(
  $$update public.organizations set widget_seen_at = now() where name = 'Ledgerly'$$,
  '42501', null, 'the connected status is written only by the widget'
);

select pg_temp.act_as('bbbbbbbb-0000-0000-0000-00000000000c');
update public.survey_links set widget_sample = 10 where public_code = 'LedgRule01';
reset role;
select is((select widget_sample::int from public.survey_links where public_code = 'LedgRule01'), 50, 'people outside the business cannot change its rules');

-- ───── What the widget reads ─────
create temp table k as select name, widget_key from public.organizations;
grant select on k to anon;
set local role anon;
select is(
  public.get_widget_config((select widget_key from k where name = 'Ledgerly')),
  '{"capDays": 30, "rules": [{"code": "LedgRule01", "page": "/reports", "delay": 30, "event": "exported_report", "sample": 50, "trigger": "event", "audience": [{"key": "plan", "op": "is", "value": "pro"}], "repeatDays": 60}]}'::jsonb,
  'the install code returns the rules of active touchpoints'
);
select is(
  public.get_widget_config((select widget_key from k where name = 'Corner Café')),
  null, 'Stores businesses have no in-app rules'
);
reset role;

update public.survey_links set is_active = false where public_code = 'LedgRule01';
set local role anon;
select is(
  public.get_widget_config((select widget_key from k where name = 'Ledgerly')) -> 'rules',
  '[]'::jsonb, 'switched-off touchpoints are left out'
);

-- ───── Connected check ─────
select public.record_widget_seen(
  (select widget_key from k where name = 'Ledgerly'), 'App.Ledgerly.io',
  '{exported_report, invited_teammate, "Bad Event"}', '{plan, version, email, full_name}'
);
reset role;
select is(
  (select array[widget_seen_host] || widget_seen_events || widget_seen_details from public.organizations where name = 'Ledgerly'),
  '{app.ledgerly.io, exported_report, invited_teammate, plan, version}'::text[],
  'the widget reports its site and the names of actions and details, without personal fields'
);

set local role anon;
select public.record_widget_seen((select widget_key from k where name = 'Ledgerly'), 'app.ledgerly.io', '{exported_report, opened_billing}', '{}');
reset role;
select is(
  (select widget_seen_events from public.organizations where name = 'Ledgerly'),
  '{exported_report, invited_teammate, opened_billing}'::text[],
  'new action names are added to the ones already seen'
);

select * from finish();
rollback;
