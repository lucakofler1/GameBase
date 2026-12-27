-- GameBase · Update 8: Daily Puzzle
create table if not exists public.puzzle_runs (
  day date not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  active_ms bigint not null default 0,
  last_beat timestamptz,
  placed int not null default 0,
  state jsonb,
  finished_at timestamptz,
  primary key (day, user_id)
);
alter table public.puzzle_runs enable row level security;
-- keine Policies: Zugriff nur über die Funktionen unten
revoke all on public.puzzle_runs from anon, authenticated;

create or replace function public._pz_today() returns date language sql stable set search_path = public as
$$ select (now() at time zone 'Europe/Vienna')::date $$;
create or replace function public._pz_total() returns int language sql immutable set search_path = public as $$ select 140 $$;

-- Spielzeit weiterzählen: Lücken über 25 s (Tab zu, offline) zählen als Pause
create or replace function public._pz_tick(p_day date, p_pause boolean) returns bigint
language plpgsql security definer set search_path = public as $$
declare ms bigint;
begin
  update puzzle_runs set
    active_ms = active_ms + case when last_beat is null or now() - last_beat > interval '25 seconds' then 0
      else (extract(epoch from now() - last_beat) * 1000)::bigint end,
    last_beat = case when p_pause then null else now() end
  where day = p_day and user_id = auth.uid() and finished_at is null
  returning active_ms into ms;
  if ms is null then raise exception 'Kein laufendes Puzzle'; end if;
  return ms;
end $$;

-- Starten oder fortsetzen (heute; ein über Mitternacht laufendes darf fertig gespielt werden)
create or replace function public.puzzle_start(p_day date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r puzzle_runs;
begin
  if not is_player() then raise exception 'Kein Zugriff'; end if;
  if p_day = _pz_today() then
    insert into puzzle_runs(day, user_id) values (p_day, auth.uid()) on conflict do nothing;
  end if;
  select * into r from puzzle_runs where day = p_day and user_id = auth.uid();
  if r.day is null then raise exception 'Dieses Puzzle ist nicht mehr verfügbar'; end if;
  if r.finished_at is not null then raise exception 'Dieses Puzzle hast du schon gelöst'; end if;
  perform _pz_tick(p_day, false);
  return (select jsonb_build_object('ms', active_ms, 'state', state) from puzzle_runs where day = p_day and user_id = auth.uid());
end $$;

create or replace function public.puzzle_beat(p_day date, p_state jsonb, p_placed int, p_pause boolean) returns bigint
language plpgsql security definer set search_path = public as $$
declare ms bigint;
begin
  if length(p_state::text) > 20000 then raise exception 'Spielstand zu groß'; end if;
  ms := _pz_tick(p_day, p_pause);
  update puzzle_runs set state = coalesce(p_state, state), placed = least(greatest(coalesce(p_placed, 0), 0), _pz_total())
    where day = p_day and user_id = auth.uid();
  return ms;
end $$;

create or replace function public.puzzle_finish(p_day date) returns bigint
language plpgsql security definer set search_path = public as $$
declare ms bigint;
begin
  ms := _pz_tick(p_day, false);
  if ms < 120000 or (select placed from puzzle_runs where day = p_day and user_id = auth.uid()) < _pz_total() then
    raise exception 'Das Puzzle ist noch nicht fertig';
  end if;
  update puzzle_runs set finished_at = now(), last_beat = null, state = null where day = p_day and user_id = auth.uid();
  return ms;
end $$;

-- Alles für die Puzzle-Seite: heutige Zeiten, letzte Tage, Bestenliste
create or replace function public.puzzle_info() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not is_player() then null else jsonb_build_object(
    'day', _pz_today(),
    'n', _pz_today() - date '2026-12-27' + 1,
    'today', coalesce((select jsonb_agg(jsonb_build_object('u', user_id, 'done', finished_at is not null, 'placed', placed,
        'live', last_beat is not null and now() - last_beat < interval '25 seconds',
        'ms', active_ms) order by (finished_at is null), case when finished_at is null then -placed else active_ms end)
      from puzzle_runs where day = _pz_today()), '[]'),
    'past', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'n', day - date '2026-12-27' + 1, 'times', t) order by day desc) from (
        select day, jsonb_agg(jsonb_build_object('u', user_id, 'ms', active_ms) order by active_ms) t
        from puzzle_runs where finished_at is not null and day < _pz_today() and day >= _pz_today() - 7 group by day) x), '[]'),
    'stats', coalesce((select jsonb_agg(jsonb_build_object('u', user_id, 'solved', solved, 'wins', wins, 'best', best, 'avg', av) order by wins desc, solved desc, best) from (
        select user_id, count(*) solved, count(*) filter (where rk = 1 and day < _pz_today()) wins, min(active_ms) best, avg(active_ms)::bigint av
        from (select *, rank() over (partition by day order by active_ms) rk from puzzle_runs where finished_at is not null) y group by user_id) z), '[]')
  ) end
$$;

revoke all on function public._pz_today(), public._pz_total(), public._pz_tick(date,boolean) from public, anon, authenticated;
revoke all on function public.puzzle_start(date), public.puzzle_beat(date,jsonb,int,boolean), public.puzzle_finish(date), public.puzzle_info() from public, anon;
grant execute on function public.puzzle_start(date), public.puzzle_beat(date,jsonb,int,boolean), public.puzzle_finish(date), public.puzzle_info() to authenticated;
