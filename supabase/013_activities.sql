-- Kickoff: games become events of any kind (soccer, basketball, pickleball, a party, a picnic…).
-- Run once in the Supabase SQL editor, after 012_app_releases.sql.
--
-- Every existing game, and every game posted from app versions before 1.0.5, is 'soccer'.
-- The list of activities lives in lib/activities.ts; keep this check in step with it.

alter table public.matches add column activity text not null default 'soccer'
  check (activity in ('soccer', 'basketball', 'volleyball', 'tennis', 'pickleball', 'padel', 'badminton',
                      'cricket', 'running', 'cycling', 'racing', 'hiking', 'fitness', 'party', 'picnic', 'other'));
create index matches_activity_idx on public.matches (activity);

-- match_overview lists m.* as it was when the view was made, so remake it to pick up the new column.
-- Same definition as in 005_payment_options.sql.
drop view public.match_overview;
create view public.match_overview with (security_invoker = true) as
select
  m.*,
  p.display_name as host_name,
  g.name as group_name,
  coalesce(c.going, 0)    as going_count,
  coalesce(c.held, 0)     as held_count,
  coalesce(c.waiting, 0)  as waitlist_count,
  greatest(m.max_players - coalesce(c.going,0) - coalesce(c.held,0), 0) as spots_left,
  coalesce(c.going,0) >= m.min_players as is_confirmed,
  greatest(m.min_players - coalesce(c.going,0), 0) as players_needed
from public.matches m
join public.profiles p on p.id = m.host_id
left join public.groups g on g.id = m.group_id
left join lateral (
  select
    count(*) filter (where r.status = 'going') as going,
    count(*) filter (where r.status = 'pending_payment' and r.hold_expires_at > now()) as held,
    count(*) filter (where r.status = 'waitlist') as waiting
  from public.rsvps r where r.match_id = m.id
) c on true;
