-- GameBase · Update 9: Puzzle-Duell und Live-Stand der anderen
alter table public.duels drop constraint if exists duels_game_check;
alter table public.duels add constraint duels_game_check check (game in ('wordless','clueless','werbinich','schiffe','mensch','schwimmen','puzzle'));

create table if not exists public.puzzle_duel_runs (
  duel_id uuid not null references public.duels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  active_ms bigint not null default 0,
  last_beat timestamptz,
  placed int not null default 0,
  state jsonb,
  primary key (duel_id, user_id)
);
alter table public.puzzle_duel_runs enable row level security;
-- keine Policies: Zugriff nur über die Funktionen unten
revoke all on public.puzzle_duel_runs from anon, authenticated;

create or replace function public._pzd_tick(p_duel uuid, p_pause boolean) returns bigint
language plpgsql security definer set search_path = public as $$
declare ms bigint;
begin
  if not exists(select 1 from duel_players p join duels d on d.id = p.duel_id
      where d.id = p_duel and d.game = 'puzzle' and d.status = 'open' and p.user_id = auth.uid() and p.status = 'playing') then
    raise exception 'Kein laufendes Puzzle';
  end if;
  insert into puzzle_duel_runs as r (duel_id, user_id, last_beat) values (p_duel, auth.uid(), case when p_pause then null else now() end)
  on conflict (duel_id, user_id) do update set
    active_ms = r.active_ms + case when r.last_beat is null or now() - r.last_beat > interval '25 seconds' then 0
      else (extract(epoch from now() - r.last_beat) * 1000)::bigint end,
    last_beat = case when p_pause then null else now() end
  returning active_ms into ms;
  return ms;
end $$;

create or replace function public.pzd_start(p_duel uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform _pzd_tick(p_duel, false);
  return (select jsonb_build_object('ms', active_ms, 'state', state) from puzzle_duel_runs where duel_id = p_duel and user_id = auth.uid());
end $$;

create or replace function public.pzd_beat(p_duel uuid, p_state jsonb, p_placed int, p_pause boolean) returns bigint
language plpgsql security definer set search_path = public as $$
declare ms bigint; pl int := least(greatest(coalesce(p_placed, 0), 0), _pz_total());
begin
  if length(p_state::text) > 20000 then raise exception 'Spielstand zu groß'; end if;
  ms := _pzd_tick(p_duel, p_pause);
  update puzzle_duel_runs set state = coalesce(p_state, state), placed = pl where duel_id = p_duel and user_id = auth.uid();
  -- attempts = Sekunden, best_rank = Prozent (für Duell-Karten und Live-Stand)
  update duel_players set attempts = (ms / 1000)::int, best_rank = pl * 100 / _pz_total() where duel_id = p_duel and user_id = auth.uid();
  return ms;
end $$;

create or replace function public.pzd_finish(p_duel uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare ms bigint;
begin
  ms := _pzd_tick(p_duel, true);
  if ms < 120000 or (select placed from puzzle_duel_runs where duel_id = p_duel and user_id = auth.uid()) < _pz_total() then
    raise exception 'Das Puzzle ist noch nicht fertig';
  end if;
  update puzzle_duel_runs set state = null where duel_id = p_duel and user_id = auth.uid();
  update duel_players set status = 'solved', attempts = (ms / 1000)::int, best_rank = 100, finished_at = now() where duel_id = p_duel and user_id = auth.uid();
  perform _check_finish(p_duel);
  return ms;
end $$;

-- Live-Stand aller Mitspieler: ohne Duell das heutige (bzw. angegebene) Daily Puzzle
create or replace function public.puzzle_live(p_duel uuid, p_day date) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('u', u, 'placed', placed, 'done', done, 'live', live and not done,
      'ms', ms + case when live and not done then (extract(epoch from now() - lb) * 1000)::bigint else 0 end) order by done desc, case when done then ms else -placed end), '[]')
  from (
    select user_id u, placed, finished_at is not null done, active_ms ms, last_beat lb, coalesce(now() - last_beat < interval '25 seconds', false) live
      from puzzle_runs where p_duel is null and day = p_day and is_player()
    union all
    select p.user_id, coalesce(r.placed, 0), p.status = 'solved', coalesce(r.active_ms, 0), r.last_beat, coalesce(now() - r.last_beat < interval '25 seconds', false)
      from duel_players p left join puzzle_duel_runs r on r.duel_id = p.duel_id and r.user_id = p.user_id
      where p.duel_id = p_duel and p.status in ('playing','solved') and is_participant(p_duel)
  ) x
$$;

create or replace function public.create_duel(p_game text, p_len int, p_invitees uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare d uuid; s text; u uuid; n int := coalesce(array_length(p_invitees,1),0);
begin
  if not is_player() then raise exception 'Kein Zugriff'; end if;
  if p_invitees is not null then
    foreach u in array p_invitees loop
      if not are_friends(auth.uid(), u) then raise exception 'Du kannst nur Freunde einladen'; end if;
    end loop;
  end if;
  if p_game = 'wordless' then
    if p_len not between 3 and 8 then raise exception 'Wortlänge 3–8'; end if;
    select word into s from wl_answers where len = p_len order by random() limit 1;
  elsif p_game = 'clueless' then
    select word into s from cl_secrets order by random() limit 1;
  elsif p_game = 'werbinich' then
    if n < 1 then raise exception 'Wer bin ich? braucht mindestens 2 Spieler'; end if; s := '-';
  elsif p_game = 'schiffe' then
    if n <> 1 then raise exception 'Schiffe versenken spielt man zu zweit – lade genau eine Person ein'; end if; s := '-';
  elsif p_game = 'mensch' then
    if n < 1 or n > 3 then raise exception 'Mensch ärgere dich nicht: 2 bis 4 Spieler'; end if; s := '-';
  elsif p_game = 'schwimmen' then
    if n < 1 or n > 8 then raise exception 'Hosn obe: 2 bis 9 Spieler'; end if; s := '-';
  elsif p_game = 'puzzle' then
    if n > 8 then raise exception 'Puzzle-Duell: höchstens 9 Spieler'; end if; s := '-';
  else raise exception 'Unbekanntes Spiel'; end if;
  if s is null then raise exception 'Wortdaten fehlen – Admin muss sie zuerst laden'; end if;
  insert into duels(game, word_length, max_attempts, created_by, state)
    values (p_game, case when p_game='wordless' then p_len end, case when p_game='wordless' then 6 end, auth.uid(),
      case when p_game in ('werbinich','mensch','schwimmen') then '{"phase":"lobby"}'::jsonb when p_game = 'schiffe' then '{"phase":"place","ready":[]}'::jsonb
        when p_game = 'puzzle' then jsonb_build_object('img', 1 + floor(random() * 100000)::int) else '{}'::jsonb end)
    returning id into d;
  insert into duel_secrets values (d, s);
  insert into duel_players(duel_id, user_id, status, joined_at) values (d, auth.uid(), 'playing', now());
  if p_invitees is not null then
    foreach u in array p_invitees loop
      if u <> auth.uid() then insert into duel_players(duel_id, user_id) values (d, u) on conflict do nothing; end if;
    end loop;
  end if;
  return d;
end $$;

-- Rangliste mit Puzzle-Siegen
drop function if exists public.leaderboard();
create or replace function public.leaderboard() returns table(user_id uuid, display_name text, username text, points bigint, wins bigint, played bigint,
  wins_wordless bigint, wins_clueless bigint, wins_werbinich bigint, wins_schiffe bigint, wins_mensch bigint, wins_schwimmen bigint, wins_puzzle bigint)
language sql stable security definer set search_path = public as $$
  with real_duels as (
    select d.*, (select count(*) from duel_players x where x.duel_id = d.id and x.status in ('solved','failed','gave_up')) as n
    from duels d where d.status = 'finished'
  ), r as (select * from real_duels where n >= 2)
  select p.id, p.display_name, p.username,
    coalesce(sum(case when r.id is null then 0 else 2 + case when r.winner_id = p.id then 20 + 5 * (r.n - 2) else 0 end end), 0)::bigint,
    count(distinct r.id) filter (where r.winner_id = p.id),
    count(distinct r.id),
    count(distinct r.id) filter (where r.winner_id = p.id and r.game = 'wordless'),
    count(distinct r.id) filter (where r.winner_id = p.id and r.game = 'clueless'),
    count(distinct r.id) filter (where r.winner_id = p.id and r.game = 'werbinich'),
    count(distinct r.id) filter (where r.winner_id = p.id and r.game = 'schiffe'),
    count(distinct r.id) filter (where r.winner_id = p.id and r.game = 'mensch'),
    count(distinct r.id) filter (where r.winner_id = p.id and r.game = 'schwimmen'),
    count(distinct r.id) filter (where r.winner_id = p.id and r.game = 'puzzle')
  from profiles p
  left join duel_players dp on dp.user_id = p.id and dp.status in ('solved','failed','gave_up')
  left join r on r.id = dp.duel_id
  where is_player()
  group by p.id order by 4 desc, 5 desc, 2 asc
$$;

revoke all on function public._pzd_tick(uuid,boolean) from public, anon, authenticated;
revoke all on function public.pzd_start(uuid), public.pzd_beat(uuid,jsonb,int,boolean), public.pzd_finish(uuid), public.puzzle_live(uuid,date), public.leaderboard() from public, anon;
grant execute on function public.pzd_start(uuid), public.pzd_beat(uuid,jsonb,int,boolean), public.pzd_finish(uuid), public.puzzle_live(uuid,date), public.leaderboard() to authenticated;
