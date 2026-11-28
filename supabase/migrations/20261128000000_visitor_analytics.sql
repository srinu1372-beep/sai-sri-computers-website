create table if not exists public.analytics_visitors (
  visitor_id uuid primary key,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  visit_count integer not null default 1 check (visit_count > 0),
  browser text,
  operating_system text,
  device text,
  country text,
  state text,
  city text
);

create table if not exists public.analytics_sessions (
  session_id uuid primary key,
  visitor_id uuid not null references public.analytics_visitors(visitor_id) on delete cascade,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  ended_at timestamptz,
  referrer text,
  entry_path text not null
);

create table if not exists public.analytics_page_views (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.analytics_sessions(session_id) on delete cascade,
  visitor_id uuid not null references public.analytics_visitors(visitor_id) on delete cascade,
  path text not null,
  viewed_at timestamptz not null default now(),
  duration_seconds integer not null default 0 check (duration_seconds between 0 and 86400)
);

create index if not exists analytics_sessions_started_at_idx
  on public.analytics_sessions (started_at desc);
create index if not exists analytics_sessions_live_idx
  on public.analytics_sessions (last_seen_at desc)
  where ended_at is null;
create index if not exists analytics_page_views_viewed_at_idx
  on public.analytics_page_views (viewed_at desc);
create index if not exists analytics_page_views_path_idx
  on public.analytics_page_views (path);

alter table public.analytics_visitors enable row level security;
alter table public.analytics_sessions enable row level security;
alter table public.analytics_page_views enable row level security;

drop policy if exists "Analytics admins can read visitors" on public.analytics_visitors;
create policy "Analytics admins can read visitors"
  on public.analytics_visitors for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'analytics_role') = 'admin');

drop policy if exists "Analytics admins can read sessions" on public.analytics_sessions;
create policy "Analytics admins can read sessions"
  on public.analytics_sessions for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'analytics_role') = 'admin');

drop policy if exists "Analytics admins can read page views" on public.analytics_page_views;
create policy "Analytics admins can read page views"
  on public.analytics_page_views for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'analytics_role') = 'admin');

revoke all on public.analytics_visitors, public.analytics_sessions, public.analytics_page_views
  from anon, authenticated;
grant select on public.analytics_visitors, public.analytics_sessions, public.analytics_page_views
  to authenticated;

create or replace function public.record_analytics_event(p_event jsonb)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_visitor_id uuid;
  v_session_id uuid;
  v_event_type text;
  v_path text;
  v_page_view_id bigint;
  v_referrer text;
  v_is_new_session boolean;
  v_affected_rows integer;
begin
  if jsonb_typeof(p_event) <> 'object' then
    raise exception 'Invalid analytics event';
  end if;

  v_event_type := p_event ->> 'event_type';
  if v_event_type not in ('page_view', 'heartbeat', 'page_leave') then
    raise exception 'Unsupported analytics event type';
  end if;

  v_visitor_id := (p_event ->> 'visitor_id')::uuid;
  v_session_id := (p_event ->> 'session_id')::uuid;

  if v_event_type = 'page_view' then
    v_path := left(coalesce(p_event ->> 'path', '/'), 240);
    if v_path !~ '^/[a-zA-Z0-9/_#.-]*$' then
      raise exception 'Invalid analytics page path';
    end if;

    v_referrer := left(coalesce(p_event ->> 'referrer', ''), 253);
    if v_referrer !~ '^[a-zA-Z0-9.-]*$' then
      v_referrer := null;
    end if;

    select not exists (
      select 1 from public.analytics_sessions s where s.session_id = v_session_id
    ) into v_is_new_session;

    insert into public.analytics_visitors (
      visitor_id, visit_count, browser, operating_system, device
    ) values (
      v_visitor_id,
      1,
      left(nullif(p_event ->> 'browser', ''), 40),
      left(nullif(p_event ->> 'operating_system', ''), 40),
      left(nullif(p_event ->> 'device', ''), 20)
    )
    on conflict (visitor_id) do update set
      last_seen = now(),
      visit_count = public.analytics_visitors.visit_count + case when v_is_new_session then 1 else 0 end,
      browser = coalesce(left(nullif(excluded.browser, ''), 40), public.analytics_visitors.browser),
      operating_system = coalesce(left(nullif(excluded.operating_system, ''), 40), public.analytics_visitors.operating_system),
      device = coalesce(left(nullif(excluded.device, ''), 20), public.analytics_visitors.device);

    insert into public.analytics_sessions (
      session_id, visitor_id, referrer, entry_path
    ) values (
      v_session_id, v_visitor_id, nullif(v_referrer, ''), v_path
    )
    on conflict (session_id) do update set
      last_seen_at = now(),
      ended_at = null
    where public.analytics_sessions.visitor_id = excluded.visitor_id;

    if not found then
      raise exception 'Invalid analytics session';
    end if;

    insert into public.analytics_page_views (session_id, visitor_id, path)
    values (v_session_id, v_visitor_id, v_path)
    returning id into v_page_view_id;

    return v_page_view_id;
  end if;

  if v_event_type = 'heartbeat' then
    update public.analytics_sessions
    set last_seen_at = now()
    where session_id = v_session_id and visitor_id = v_visitor_id;

    get diagnostics v_affected_rows = row_count;
    if v_affected_rows = 0 then
      raise exception 'Invalid analytics session';
    end if;

    update public.analytics_visitors set last_seen = now()
    where visitor_id = v_visitor_id;
    return null;
  end if;

  update public.analytics_sessions
  set last_seen_at = now(), ended_at = now()
  where session_id = v_session_id and visitor_id = v_visitor_id;

  get diagnostics v_affected_rows = row_count;
  if v_affected_rows = 0 then
    raise exception 'Invalid analytics session';
  end if;

  if (p_event ->> 'page_view_id') ~ '^[0-9]+$' then
    update public.analytics_page_views
    set duration_seconds = least(
      greatest(coalesce((p_event ->> 'duration_seconds')::integer, 0), 0),
      86400
    )
    where id = (p_event ->> 'page_view_id')::bigint
      and session_id = v_session_id
      and visitor_id = v_visitor_id;
  end if;

  return null;
end;
$$;

revoke all on function public.record_analytics_event(jsonb) from public;
grant execute on function public.record_analytics_event(jsonb) to anon, authenticated;

create or replace function public.get_analytics_dashboard()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if coalesce((auth.jwt() -> 'app_metadata' ->> 'analytics_role') = 'admin', false) is not true then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'overview', jsonb_build_object(
      'total_visits', (select count(*) from public.analytics_sessions),
      'unique_visitors', (select count(*) from public.analytics_visitors),
      'today_visits', (
        select count(*) from public.analytics_sessions
        where started_at >= current_date
      ),
      'this_week_visits', (
        select count(*) from public.analytics_sessions
        where started_at >= date_trunc('week', now())
      ),
      'this_month_visits', (
        select count(*) from public.analytics_sessions
        where started_at >= date_trunc('month', now())
      ),
      'this_year_visits', (
        select count(*) from public.analytics_sessions
        where started_at >= date_trunc('year', now())
      ),
      'new_visitors', (
        select count(*) from public.analytics_visitors
        where first_seen >= now() - interval '30 days'
      ),
      'returning_visitors', (
        select count(*) from public.analytics_visitors where visit_count > 1
      ),
      'active_visitors', (
        select count(distinct visitor_id) from public.analytics_sessions
        where ended_at is null and last_seen_at >= now() - interval '2 minutes'
      ),
      'page_views', (select count(*) from public.analytics_page_views)
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object(
        'label', to_char(day, 'Dy'),
        'date', to_char(day, 'YYYY-MM-DD'),
        'visits', visits,
        'new_visitors', new_visitors,
        'returning_visitors', returning_visitors
      ) order by day)
      from (
        select days.day::date as day,
          count(s.session_id)::integer as visits,
          count(distinct s.visitor_id) filter (
            where v.first_seen >= days.day and v.first_seen < days.day + interval '1 day'
          )::integer as new_visitors,
          count(distinct s.visitor_id) filter (
            where v.first_seen < days.day
          )::integer as returning_visitors
        from generate_series(
          (current_date - 6)::timestamp,
          current_date::timestamp,
          interval '1 day'
        ) as days(day)
        left join public.analytics_sessions s
          on s.started_at >= days.day and s.started_at < days.day + interval '1 day'
        left join public.analytics_visitors v on v.visitor_id = s.visitor_id
        group by days.day
      ) daily_stats
    ), '[]'::jsonb),
    'monthly', coalesce((
      select jsonb_agg(jsonb_build_object(
        'label', to_char(month, 'Mon'),
        'month', to_char(month, 'YYYY-MM'),
        'visits', visits,
        'visitors', visitors
      ) order by month)
      from (
        select months.month,
          count(s.session_id)::integer as visits,
          count(distinct s.visitor_id)::integer as visitors
        from generate_series(
          date_trunc('month', current_date::timestamp) - interval '11 months',
          date_trunc('month', current_date::timestamp),
          interval '1 month'
        ) as months(month)
        left join public.analytics_sessions s
          on s.started_at >= months.month
          and s.started_at < months.month + interval '1 month'
        group by months.month
      ) monthly_stats
    ), '[]'::jsonb),
    'yearly', coalesce((
      select jsonb_agg(jsonb_build_object(
        'label', to_char(year, 'YYYY'),
        'year', to_char(year, 'YYYY'),
        'visits', visits,
        'visitors', visitors
      ) order by year)
      from (
        select years.year,
          count(s.session_id)::integer as visits,
          count(distinct s.visitor_id)::integer as visitors
        from generate_series(
          date_trunc('year', current_date::timestamp) - interval '4 years',
          date_trunc('year', current_date::timestamp),
          interval '1 year'
        ) as years(year)
        left join public.analytics_sessions s
          on s.started_at >= years.year
          and s.started_at < years.year + interval '1 year'
        group by years.year
      ) yearly_stats
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object('label', country, 'visitors', visitors) order by visitors desc)
      from (
        select coalesce(country, 'Unavailable') as country, count(*)::integer as visitors
        from public.analytics_visitors
        group by coalesce(country, 'Unavailable')
        order by count(*) desc
        limit 8
      ) country_stats
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(jsonb_build_object('label', device, 'visitors', visitors) order by visitors desc)
      from (
        select coalesce(v.device, 'Other') as device, count(distinct s.visitor_id)::integer as visitors
        from public.analytics_sessions s
        join public.analytics_visitors v on v.visitor_id = s.visitor_id
        group by coalesce(v.device, 'Other')
        order by count(distinct s.visitor_id) desc
      ) device_stats
    ), '[]'::jsonb),
    'top_pages', coalesce((
      select jsonb_agg(jsonb_build_object('path', path, 'views', views) order by views desc)
      from (
        select path, count(*)::integer as views
        from public.analytics_page_views
        group by path
        order by count(*) desc
        limit 8
      ) page_stats
    ), '[]'::jsonb),
    'recent_activity', coalesce((
      select jsonb_agg(jsonb_build_object(
        'visitor_id', left(s.visitor_id::text, 8),
        'visited_at', s.started_at,
        'last_seen_at', s.last_seen_at,
        'device', coalesce(v.device, 'Other'),
        'browser', coalesce(v.browser, 'Other'),
        'operating_system', coalesce(v.operating_system, 'Other'),
        'country', coalesce(v.country, 'Unavailable'),
        'state', v.state,
        'city', v.city,
        'path', coalesce(p.path, s.entry_path),
        'referrer', coalesce(s.referrer, 'Direct'),
        'duration_seconds', coalesce((
          select sum(pv.duration_seconds)::integer
          from public.analytics_page_views pv
          where pv.session_id = s.session_id
        ), 0)
      ) order by s.started_at desc)
      from (
        select * from public.analytics_sessions
        order by started_at desc
        limit 20
      ) s
      join public.analytics_visitors v on v.visitor_id = s.visitor_id
      left join lateral (
        select pv.path from public.analytics_page_views pv
        where pv.session_id = s.session_id
        order by pv.viewed_at desc
        limit 1
      ) p on true
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_analytics_dashboard() from public;
grant execute on function public.get_analytics_dashboard() to authenticated;
