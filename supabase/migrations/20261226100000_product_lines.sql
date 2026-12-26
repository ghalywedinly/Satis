-- Satis is three products: Stores (physical places), Online (e-commerce and service websites)
-- and Software (SaaS and apps). Each business belongs to one, and the app shows only that
-- product's features. Software answers can also carry details the app passes in (plan, version...).

create type public.product_line as enum ('stores', 'online', 'software');

-- Existing businesses are all physical places. Members can't change the product themselves:
-- it is part of the subscription, so it is not in the column grant for authenticated.
alter table public.organizations add column product_line public.product_line not null default 'stores';

-- Details about the customer that the software company's app sends with the answer, for example
-- {"plan": "pro", "version": "4.2.0", "platform": "web", "user": "u_1842"}. Text values only,
-- small and flat, so it can never become a dump of personal data.
alter table public.survey_responses
  add column context jsonb check (context is null or (jsonb_typeof(context) = 'object' and pg_column_size(context) <= 2048));

create index survey_responses_context_plan_idx on public.survey_responses (organization_id, (context ->> 'plan')) where context is not null;

-- Keeps only up to 10 keys made of lowercase letters, digits and underscores (max 32), with short
-- text, number or true/false values (stored as text, max 120 characters). Anything else is dropped.
create function private.clean_response_context(p_context jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case when p_context is null or jsonb_typeof(p_context) <> 'object' then null else (
    select nullif(coalesce(jsonb_object_agg(key, left(value #>> '{}', 120)), '{}'::jsonb), '{}'::jsonb)
    from (
      select key, value
      from jsonb_each(p_context)
      where key ~ '^[a-z][a-z0-9_]{0,31}$'
        and jsonb_typeof(value) in ('string', 'number', 'boolean')
        and btrim(value #>> '{}') <> ''
        -- Customer details are IDs and attributes, never personal data: drop names, emails and phones.
        and key !~ '(^|_)(email|e_mail|mail|name|phone|mobile|tel)(_|$)'
        and (value #>> '{}') !~ '[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+'
      order by key
      limit 10
    ) kept
  ) end
$$;

-- Creates a business in one of the three products, with the caller as owner and its first location.
-- For Software businesses the first "location" is a touchpoint, such as "Inside the app".
drop function public.create_organization(text, public.business_type, public.app_locale, text, text);

create function public.create_organization(
  p_name text,
  p_business_type public.business_type,
  p_default_locale public.app_locale,
  p_location_name text,
  p_location_city text default null,
  p_product_line public.product_line default 'stores'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  org_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if (select count(*) from public.organizations where created_by = uid) >= 20 then
    raise exception 'limit_reached' using errcode = 'P0001';
  end if;

  insert into public.organizations (name, business_type, default_locale, created_by, product_line)
  values (btrim(p_name), p_business_type, p_default_locale, uid, coalesce(p_product_line, 'stores'))
  returning id into org_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (org_id, uid, 'owner');

  insert into public.locations (organization_id, name, city)
  values (org_id, btrim(p_location_name), nullif(btrim(p_location_city), ''));

  return org_id;
end;
$$;

revoke execute on function public.create_organization(text, public.business_type, public.app_locale, text, text, public.product_line) from public, anon;
grant execute on function public.create_organization(text, public.business_type, public.app_locale, text, text, public.product_line) to authenticated;

-- Same as before, plus the details the customer's app passed in (cleaned, see above).
drop function public.submit_survey_response(text, uuid, uuid, public.app_locale, jsonb, text, text);

create function public.submit_survey_response(
  p_code text,
  p_version_id uuid,
  p_submission_id uuid,
  p_locale public.app_locale,
  p_answers jsonb,
  p_device_type text,
  p_participant_code text default null,
  p_context jsonb default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  link public.survey_links;
  survey public.surveys;
  study public.studies;
  definition jsonb;
  question jsonb;
  answer jsonb;
  question_ids text[] := '{}';
  option_ids text[];
  chosen text[];
  number_value integer;
  text_value text;
  csat smallint;
  nps smallint;
  comment boolean := false;
  participant text;
  response_id uuid;
begin
  select id into response_id from public.survey_responses where submission_id = p_submission_id;
  if found then return response_id; end if;

  select * into link from public.survey_links where public_code = p_code and is_active;
  if not found then raise exception 'survey_unavailable' using errcode = 'P0001'; end if;
  select * into survey from public.surveys where id = link.survey_id;
  if survey.status <> 'published'
     or exists (select 1 from public.locations where id = link.location_id and archived_at is not null) then
    raise exception 'survey_unavailable' using errcode = 'P0001';
  end if;
  if survey.study_id is not null then
    select * into study from public.studies where id = survey.study_id;
    if study.archived_at is not null then raise exception 'survey_unavailable' using errcode = 'P0001'; end if;
    if study.match_participants then
      participant := upper(btrim(coalesce(p_participant_code, '')));
      if participant !~ '^[A-Z0-9_-]{1,40}$' then raise exception 'invalid_participant' using errcode = 'P0001'; end if;
      if exists (select 1 from public.survey_responses where survey_id = survey.id and participant_code = participant) then
        raise exception 'already_answered' using errcode = 'P0001';
      end if;
    end if;
  end if;
  -- The survey was republished while the customer was answering.
  if survey.current_version_id <> p_version_id then
    raise exception 'survey_changed' using errcode = 'P0001';
  end if;
  select v.definition into definition from public.survey_versions v where v.id = survey.current_version_id;
  if not (p_locale::text in (select jsonb_array_elements_text(definition -> 'locales'))) then
    raise exception 'invalid_answer' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_answers) <> 'object' then raise exception 'invalid_answer' using errcode = 'P0001'; end if;

  begin
    insert into public.survey_responses (organization_id, survey_id, survey_version_id, location_id, link_id, submission_id, locale, device_type, participant_code, context)
    values (link.organization_id, link.survey_id, survey.current_version_id, link.location_id, link.id, p_submission_id, p_locale,
            case when p_device_type in ('mobile', 'tablet', 'desktop') then p_device_type end, participant, private.clean_response_context(p_context))
    returning id into response_id;
  exception when unique_violation then
    -- Two submissions with the same code at the same moment.
    if participant is not null then raise exception 'already_answered' using errcode = 'P0001'; end if;
    raise;
  end;

  for question in select * from jsonb_array_elements(definition -> 'questions') loop
    question_ids := question_ids || (question ->> 'id');
    answer := p_answers -> (question ->> 'id');
    if answer is null or answer = 'null'::jsonb then
      if (question ->> 'required')::boolean then raise exception 'missing_answer' using errcode = 'P0001'; end if;
      continue;
    end if;

    case question ->> 'type'
      when 'rating', 'nps' then
        if jsonb_typeof(answer -> 'number') <> 'number' then raise exception 'invalid_answer' using errcode = 'P0001'; end if;
        number_value := (answer ->> 'number')::numeric;
        if number_value::numeric <> (answer ->> 'number')::numeric
           or (question ->> 'type' = 'rating' and number_value not between 1 and 5)
           or (question ->> 'type' = 'nps' and number_value not between 0 and 10) then
          raise exception 'invalid_answer' using errcode = 'P0001';
        end if;
        insert into public.survey_answers (organization_id, response_id, question_id, value_number)
        values (link.organization_id, response_id, (question ->> 'id')::uuid, number_value);
        if question ->> 'type' = 'rating' and csat is null and coalesce(question ->> 'role', '') = 'csat' then csat := number_value; end if;
        if question ->> 'type' = 'nps' and nps is null then nps := number_value; end if;

      when 'single_choice', 'multiple_choice' then
        if jsonb_typeof(answer -> 'options') <> 'array' then raise exception 'invalid_answer' using errcode = 'P0001'; end if;
        select array_agg(o ->> 'id') into option_ids from jsonb_array_elements(question -> 'options') o;
        select array_agg(distinct c) into chosen from jsonb_array_elements_text(answer -> 'options') c;
        if chosen is null
           or not (chosen <@ option_ids)
           or cardinality(chosen) <> jsonb_array_length(answer -> 'options')
           or (question ->> 'type' = 'single_choice' and cardinality(chosen) <> 1) then
          raise exception 'invalid_answer' using errcode = 'P0001';
        end if;
        insert into public.survey_answers (organization_id, response_id, question_id, value_option_ids)
        values (link.organization_id, response_id, (question ->> 'id')::uuid, chosen::uuid[]);

      when 'text' then
        text_value := btrim(answer ->> 'text');
        if text_value is null or text_value = '' then
          if (question ->> 'required')::boolean then raise exception 'missing_answer' using errcode = 'P0001'; end if;
          continue;
        end if;
        if char_length(text_value) > 1000 then raise exception 'invalid_answer' using errcode = 'P0001'; end if;
        insert into public.survey_answers (organization_id, response_id, question_id, value_text)
        values (link.organization_id, response_id, (question ->> 'id')::uuid, text_value);
        comment := true;

      else
        raise exception 'invalid_answer' using errcode = 'P0001';
    end case;
  end loop;

  -- Answers to questions that aren't in this version are rejected.
  if exists (select 1 from jsonb_object_keys(p_answers) k where not (k = any (question_ids))) then
    raise exception 'invalid_answer' using errcode = 'P0001';
  end if;

  update public.survey_responses set csat_score = csat, nps_score = nps, has_comment = comment where id = response_id;
  return response_id;
end;
$$;

revoke execute on function public.submit_survey_response(text, uuid, uuid, public.app_locale, jsonb, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_survey_response(text, uuid, uuid, public.app_locale, jsonb, text, text, jsonb) to service_role;

-- ───────── Features that belong to other products ─────────
-- The app hides these for Software businesses; the database refuses them too.

-- Thank-you coupons are for Stores and Online only.
create policy "Coupons are for Stores and Online" on public.coupon_offers
as restrictive for insert to authenticated
with check (exists (select 1 from public.organizations o where o.id = organization_id and o.product_line <> 'software'));

create policy "Coupons are for Stores and Online (edits)" on public.coupon_offers
as restrictive for update to authenticated
using (true)
with check (exists (select 1 from public.organizations o where o.id = organization_id and o.product_line <> 'software'));

-- The public Satis Score page is for Stores and Online only.
create policy "Public page is for Stores and Online" on public.organizations
as restrictive for update to authenticated
using (true)
with check (not public_enabled or product_line <> 'software');
