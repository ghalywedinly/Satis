begin;
select plan(16);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'founder@example.com');

create function pg_temp.act_as(user_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.act_as(uuid) to authenticated;

-- ───── Product line ─────
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select public.create_organization('Corner Café', 'cafe', 'ar', 'Olaya');
select public.create_organization('Ledgerly', 'other', 'en', 'Inside the app', null, 'software');
reset role;

select is((select product_line::text from public.organizations where name = 'Corner Café'), 'stores', 'businesses are Stores unless chosen otherwise');
select is((select product_line::text from public.organizations where name = 'Ledgerly'), 'software', 'a business can be created in the Software product');
select is(
  (select name from public.locations where organization_id = (select id from public.organizations where name = 'Ledgerly')),
  'Inside the app', 'a Software business starts with its first touchpoint'
);

set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok(
  $$update public.organizations set product_line = 'stores' where name = 'Ledgerly'$$,
  '42501', null, 'owners cannot switch product themselves (it is part of the subscription)'
);
reset role;

-- ───── Features from other products ─────
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok(
  $$update public.organizations set public_enabled = true, public_slug = 'ledgerly' where name = 'Ledgerly'$$,
  '42501', null, 'Software businesses cannot switch on the public Satis Score page'
);
select lives_ok(
  $$update public.organizations set public_enabled = true, public_slug = 'corner-cafe' where name = 'Corner Café'$$,
  'Stores businesses still can'
);
reset role;

-- ───── Customer details from the app ─────
select is(
  private.clean_response_context('{"plan": "pro", "version": "4.2.0", "seats": 12, "trial": false}'),
  '{"plan": "pro", "seats": "12", "trial": "false", "version": "4.2.0"}'::jsonb,
  'text, numbers and true/false are kept as text'
);
select is(
  private.clean_response_context('{"Plan": "pro", "bad key": "x", "nested": {"a": 1}, "list": [1], "empty": "  ", "ok": "yes"}'),
  '{"ok": "yes"}'::jsonb,
  'odd keys, nested values, lists and empty values are dropped'
);
select is(
  private.clean_response_context('{"user": "u_9031", "email": "a@b.co", "full_name": "Rana", "phone": "0500", "ref": "rana@example.com", "username_hash": "x1"}'),
  '{"user": "u_9031", "username_hash": "x1"}'::jsonb,
  'names, emails and phone numbers are never stored'
);
select is(private.clean_response_context('"just text"'), null, 'anything other than an object is dropped');
select is(private.clean_response_context('{"bad key": "x"}'), null, 'nothing left means no details');
select is(length(private.clean_response_context(jsonb_build_object('note', repeat('a', 500))) ->> 'note'), 120, 'long values are cut to 120 characters');
select is(
  (select count(*)::int from jsonb_object_keys(private.clean_response_context(
    (select jsonb_object_agg('k' || g, 'v') from generate_series(1, 15) g)
  ))),
  10, 'at most 10 details are kept'
);

-- Answering a Software survey with details, as the server does.
insert into public.surveys (organization_id, name, locales, default_locale, questions)
select id, 'Recommendation', '{en}', 'en', '[{"id": "11111111-1111-1111-1111-111111111111", "type": "nps", "required": true, "title": {"en": "Recommend us?"}}]'::jsonb
from public.organizations where name = 'Ledgerly';
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
set local role authenticated;
select public.publish_survey(id) from public.surveys where name = 'Recommendation';
reset role;
insert into public.survey_links (organization_id, survey_id, location_id, public_code)
select s.organization_id, s.id, l.id, 'LedgerApp1'
from public.surveys s join public.locations l on l.organization_id = s.organization_id
where s.name = 'Recommendation';

set local role service_role;
select lives_ok(
  format(
    'select public.submit_survey_response(%L, %L, %L, %L, %L, %L, null, %L)',
    'LedgerApp1', (select current_version_id from public.surveys where name = 'Recommendation'), gen_random_uuid(), 'en',
    '{"11111111-1111-1111-1111-111111111111": {"number": 9}}', 'desktop', '{"plan": "pro", "version": "4.2.0", "bad key": 1}'
  ),
  'the server can submit an answer with customer details'
);
reset role;
select is(
  (select context from public.survey_responses where nps_score = 9),
  '{"plan": "pro", "version": "4.2.0"}'::jsonb,
  'the answer keeps the cleaned details'
);

-- A Software business cannot create a coupon offer for its survey.
set local role authenticated;
select pg_temp.act_as('aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok(
  $$insert into public.coupon_offers (organization_id, survey_id, discount_type, discount_value)
    select organization_id, id, 'percent', 10 from public.surveys where name = 'Recommendation'$$,
  '42501', null, 'Software businesses cannot create coupon offers'
);
reset role;

select * from finish();
rollback;
