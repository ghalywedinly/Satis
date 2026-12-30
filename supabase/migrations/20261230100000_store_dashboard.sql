-- Store dashboard: a Satis Score goal per business, when each response was first followed up,
-- and one read that gathers what the store dashboard shows (today so far, customers waiting,
-- time to follow up, weekly scores, branches side by side and the shifts that need a look).

-- ───────── Goal ─────────

-- The Satis Score (1 to 5) the business aims for. Branches are compared against it.
alter table public.organizations
  add column score_goal numeric(2, 1) not null default 4.2 check (score_goal between 1 and 5);

grant update (score_goal) on public.organizations to authenticated;

-- ───────── Follow-up time ─────────

-- When a team member first moved the response out of "new". Set by the database only.
alter table public.survey_responses add column handled_at timestamptz;

create function private.stamp_handled_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'new' and new.status <> 'new' and old.handled_at is null then
    new.handled_at := now();
  else
    new.handled_at := old.handled_at;
  end if;
  return new;
end;
$$;

create trigger survey_responses_stamp_handled_at before update on public.survey_responses
for each row execute function private.stamp_handled_at();

-- ───────── Store dashboard ─────────

-- Runs as the caller (security invoker), so row level security limits it to the caller's
-- businesses. Counts and sums only; the app computes averages. Saudi time throughout.
-- Today and the weekly series follow the branch and survey filters but not the period; the rest
-- follows the period too. Branches ignore the branch filter so they can be compared.
create function public.get_store_dashboard(
  p_organization_id uuid,
  p_from timestamptz,
  p_to timestamptz,
  p_location_id uuid default null,
  p_survey_id uuid default null,
  p_now timestamptz default now()
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select (p_now at time zone 'Asia/Riyadh')::date as today,
           (p_now at time zone 'Asia/Riyadh')::time as now_time,
           ((p_to - interval '1 microsecond') at time zone 'Asia/Riyadh')::date as last_day
  ),
  base as (
    select r.id, r.location_id, r.csat_score, r.rating_sentiment, r.status, r.submitted_at, r.handled_at,
           (r.submitted_at at time zone 'Asia/Riyadh') as local_at
    from public.survey_responses r
    where r.organization_id = p_organization_id
      and (p_survey_id is null or r.survey_id = p_survey_id)
      and r.submitted_at >= least(p_from - (p_to - p_from), p_to - interval '84 days', p_now - interval '29 days')
      and r.submitted_at < greatest(p_to, p_now)
  ),
  filtered as (select * from base where p_location_id is null or location_id = p_location_id),
  period as (select * from filtered where submitted_at >= p_from and submitted_at < p_to),
  branch_period as (select * from base where submitted_at >= p_from and submitted_at < p_to),
  branch_previous as (select * from base where submitted_at >= p_from - (p_to - p_from) and submitted_at < p_from),
  -- Twelve seven-day weeks, the last one ending on the period's last day. idx 11 is the latest.
  weekly as (
    select b.location_id, 11 - ((select last_day from params) - b.local_at::date) / 7 as idx, b.csat_score
    from base b
    where b.local_at::date > (select last_day from params) - 84
      and b.local_at::date <= (select last_day from params)
  ),
  complaints as (
    select p.id, p.location_id, p.local_at, unnest(a.complaint_themes) as theme
    from branch_period p
    join public.response_analyses a on a.response_id = p.id
  ),
  top_complaint as (
    select distinct on (location_id) location_id, theme
    from (select location_id, theme, count(*) as n from complaints group by 1, 2) c
    order by location_id, n desc, theme
  ),
  shift_rows as (
    select p.location_id,
           extract(dow from p.local_at)::int as dow,
           (extract(hour from p.local_at)::int / 3) * 3 as start_hour,
           count(*) as negative
    from period p
    where p.rating_sentiment = 'negative' and p.location_id is not null
    group by 1, 2, 3
    having count(*) >= 2
    order by negative desc, 2, 3
    limit 3
  )
  select jsonb_build_object(
    'today', (
      select jsonb_build_object(
        'responses', count(*) filter (where f.local_at::date = p.today),
        'csatSum', coalesce(sum(f.csat_score) filter (where f.local_at::date = p.today), 0),
        'csatCount', count(f.csat_score) filter (where f.local_at::date = p.today),
        -- Over the 28 days before today: responses by this time of day, and the score.
        'usualByNow', count(*) filter (where f.local_at::date between p.today - 28 and p.today - 1 and f.local_at::time <= p.now_time),
        'usualCsatSum', coalesce(sum(f.csat_score) filter (where f.local_at::date between p.today - 28 and p.today - 1), 0),
        'usualCsatCount', count(f.csat_score) filter (where f.local_at::date between p.today - 28 and p.today - 1)
      )
      from params p left join filtered f on true
    ),
    'waiting', (
      select jsonb_build_object('count', count(*), 'oldest', min(submitted_at))
      from period
      where rating_sentiment = 'negative' and status = 'new'
    ),
    'followUp', (
      select jsonb_build_object(
        'count', count(*),
        'seconds', coalesce(round(avg(extract(epoch from handled_at - submitted_at))), 0)
      )
      from period
      where handled_at is not null
    ),
    'weeks', (
      select jsonb_agg(jsonb_build_object(
        'start', (select last_day from params) - 83 + i * 7,
        'responses', (select count(*) from weekly w where w.idx = i and (p_location_id is null or w.location_id = p_location_id)),
        'csatSum', (select coalesce(sum(w.csat_score), 0) from weekly w where w.idx = i and (p_location_id is null or w.location_id = p_location_id)),
        'csatCount', (select count(w.csat_score) from weekly w where w.idx = i and (p_location_id is null or w.location_id = p_location_id))
      ) order by i)
      from generate_series(0, 11) i
    ),
    'branches', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', l.id,
        'name', l.name,
        'responses', (select count(*) from branch_period b where b.location_id = l.id),
        'csatSum', (select coalesce(sum(b.csat_score), 0) from branch_period b where b.location_id = l.id),
        'csatCount', (select count(b.csat_score) from branch_period b where b.location_id = l.id),
        'previousCsatSum', (select coalesce(sum(b.csat_score), 0) from branch_previous b where b.location_id = l.id),
        'previousCsatCount', (select count(b.csat_score) from branch_previous b where b.location_id = l.id),
        'waiting', (select count(*) from branch_period b where b.location_id = l.id and b.rating_sentiment = 'negative' and b.status = 'new'),
        'followUpCount', (select count(*) from branch_period b where b.location_id = l.id and b.handled_at is not null),
        'followUpSeconds', (
          select coalesce(round(avg(extract(epoch from b.handled_at - b.submitted_at))), 0)
          from branch_period b where b.location_id = l.id and b.handled_at is not null
        ),
        -- The last eight weeks: [rating sum, ratings] for each.
        'weeks', (
          select jsonb_agg(jsonb_build_array(
            (select coalesce(sum(w.csat_score), 0) from weekly w where w.location_id = l.id and w.idx = i),
            (select count(w.csat_score) from weekly w where w.location_id = l.id and w.idx = i)
          ) order by i)
          from generate_series(4, 11) i
        ),
        'topComplaint', (select t.theme from top_complaint t where t.location_id = l.id)
      ) order by l.name), '[]'::jsonb)
      from public.locations l
      where l.organization_id = p_organization_id and l.archived_at is null
    ),
    -- dow: 0 = Sunday … 6 = Saturday. Three-hour blocks with at least two low ratings.
    'shifts', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'locationId', s.location_id,
        'locationName', (select l.name from public.locations l where l.id = s.location_id),
        'dow', s.dow,
        'startHour', s.start_hour,
        'negative', s.negative,
        'topComplaint', (
          select c.theme from complaints c
          join period p on p.id = c.id and p.rating_sentiment = 'negative'
          where c.location_id = s.location_id
            and extract(dow from c.local_at)::int = s.dow
            and (extract(hour from c.local_at)::int / 3) * 3 = s.start_hour
          group by c.theme order by count(*) desc, c.theme limit 1
        )
      ) order by s.negative desc, s.dow, s.start_hour), '[]'::jsonb)
      from shift_rows s
    )
  );
$$;

revoke execute on function public.get_store_dashboard(uuid, timestamptz, timestamptz, uuid, uuid, timestamptz) from public, anon;
grant execute on function public.get_store_dashboard(uuid, timestamptz, timestamptz, uuid, uuid, timestamptz) to authenticated;
