-- In-app widget rules for Software businesses.
--
-- One install code per business (organizations.widget_key) loads every touchpoint's rule:
-- when its survey appears (from the feedback button, after some time on a page, or after an
-- action in the app), who sees it (details the app sent, such as plan), on which pages, how
-- often, and to what share of customers. A business-wide cap keeps any customer from seeing
-- more than one survey every few days.
--
-- The install code is public by design (it sits in the business's web app, like any analytics
-- key): it reads rules, never answers. Rules hold no personal data.

create type public.widget_trigger as enum ('button', 'time', 'event');

alter table public.organizations
  add column widget_key text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 20)
    check (widget_key ~ '^[a-z0-9]{12,32}$'),
  -- At most one survey per customer every this many days, across all touchpoints (0 = no cap).
  add column widget_cap_days smallint not null default 14 check (widget_cap_days between 0 and 90),
  -- What the installed widget last reported, for the "Connected" check: names only, never values.
  add column widget_seen_at timestamptz,
  add column widget_seen_host text check (char_length(widget_seen_host) <= 253),
  add column widget_seen_events text[] not null default '{}' check (cardinality(widget_seen_events) <= 40),
  add column widget_seen_details text[] not null default '{}' check (cardinality(widget_seen_details) <= 20);

grant update (widget_cap_days) on public.organizations to authenticated;

-- An audience is up to three conditions on details the app sent: [{ key, op, value }].
create function private.valid_audience(p jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p) = 'array'
    and jsonb_array_length(p) <= 3
    and not exists (
      select 1
      from jsonb_array_elements(p) c
      where jsonb_typeof(c) <> 'object'
        or (select count(*) from jsonb_object_keys(c)) <> 3
        or coalesce(c ->> 'key', '') !~ '^[a-z][a-z0-9_]{0,31}$'
        or coalesce(c ->> 'op', '') not in ('is', 'is_not')
        or jsonb_typeof(c -> 'value') <> 'string'
        or char_length(c ->> 'value') not between 1 and 120
        -- Same rule as customer details: no names, emails or phone numbers.
        or (c ->> 'key') ~ '(^|_)(email|e_mail|mail|name|phone|mobile|tel)(_|$)'
    );
$$;

alter table public.survey_links
  add column widget_trigger public.widget_trigger not null default 'button',
  add column widget_delay smallint not null default 30 check (widget_delay between 0 and 3600),
  add column widget_event text check (widget_event ~ '^[a-z][a-z0-9_]{0,39}$'),
  add column widget_audience jsonb not null default '[]' check (private.valid_audience(widget_audience)),
  add column widget_page text check (char_length(widget_page) between 1 and 100),
  add column widget_repeat_days smallint not null default 90 check (widget_repeat_days between 1 and 365),
  add column widget_sample smallint not null default 100 check (widget_sample between 1 and 100),
  add constraint survey_links_event_trigger_has_event check (widget_trigger <> 'event' or widget_event is not null);

grant update (widget_trigger, widget_delay, widget_event, widget_audience, widget_page, widget_repeat_days, widget_sample)
on public.survey_links to authenticated;

-- ───────── Read by widget.js ─────────

/** Rules for a business's install code: every active touchpoint of every published survey. */
create function public.get_widget_config(p_key text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'capDays', o.widget_cap_days,
    'rules', coalesce((
      select jsonb_agg(jsonb_build_object(
        'code', l.public_code,
        'trigger', l.widget_trigger,
        'delay', l.widget_delay,
        'event', l.widget_event,
        'audience', l.widget_audience,
        'page', l.widget_page,
        'repeatDays', l.widget_repeat_days,
        'sample', l.widget_sample
      ) order by l.created_at)
      from public.survey_links l
      join public.surveys s on s.id = l.survey_id
      join public.locations loc on loc.id = l.location_id
      where l.organization_id = o.id
        and l.is_active
        and s.status = 'published'
        and s.current_version_id is not null
        and loc.archived_at is null
    ), '[]'::jsonb)
  )
  from public.organizations o
  where o.widget_key = p_key and o.product_line = 'software';
$$;

/**
 * The widget reports that it runs, on which site, and the names of the actions and details it
 * received (never their values), so the team sees "Connected" and can pick them in rules.
 * Writes at most once a minute per business unless there is a new name.
 */
create function public.record_widget_seen(p_key text, p_host text, p_events text[], p_details text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_events text[];
  v_details text[];
begin
  select coalesce(array_agg(distinct e), '{}') into v_events
  from unnest(coalesce(p_events, '{}')) e
  where e ~ '^[a-z][a-z0-9_]{0,39}$';

  select coalesce(array_agg(distinct d), '{}') into v_details
  from unnest(coalesce(p_details, '{}')) d
  where d ~ '^[a-z][a-z0-9_]{0,31}$' and d !~ '(^|_)(email|e_mail|mail|name|phone|mobile|tel)(_|$)';

  update public.organizations o
  set widget_seen_at = now(),
      widget_seen_host = nullif(left(lower(coalesce(p_host, '')), 253), ''),
      -- Keep what was there, add new names, and stop at the column limits.
      widget_seen_events = (select coalesce(array_agg(x), '{}') from (select x from unnest(o.widget_seen_events || (v_events[1:40])) with ordinality u (x, n) group by x order by min(n) limit 40) t),
      widget_seen_details = (select coalesce(array_agg(x), '{}') from (select x from unnest(o.widget_seen_details || (v_details[1:20])) with ordinality u (x, n) group by x order by min(n) limit 20) t)
  where o.widget_key = p_key
    and o.product_line = 'software'
    and (o.widget_seen_at is null
      or o.widget_seen_at < now() - interval '1 minute'
      or not (v_events <@ o.widget_seen_events)
      or not (v_details <@ o.widget_seen_details));
end;
$$;

revoke all on function public.get_widget_config(text) from public;
revoke all on function public.record_widget_seen(text, text, text[], text[]) from public;
grant execute on function public.get_widget_config(text) to anon, authenticated;
grant execute on function public.record_widget_seen(text, text, text[], text[]) to anon, authenticated;
