-- Kickoff: "Update available" pop-up. Run once in the Supabase SQL editor, after 011_waitlist_push.sql.
--
-- The app (lib/updates.tsx) reads this table when it opens and when it comes back to the foreground.
-- If a release here is newer than the installed version, it shows a pop-up with the release notes and
-- an "Update now" button that opens the App Store or Google Play.
--
-- After a version is live in a store, add a row for it (see the example at the bottom):
--   ios / android : set to true only once that store actually offers the version
--   required      : true = no "Not now" button; everyone below this version must update first
--   notes         : release notes per language, {"en": "...", "es": "..."}; missing languages fall back to English
-- "Not now" hides the pop-up until the next release that's newer still. Required releases always show.

create table public.app_releases (
  version text primary key check (version ~ '^\d+\.\d+\.\d+$'),
  notes jsonb not null default '{}'::jsonb,
  ios boolean not null default false,
  android boolean not null default false,
  required boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.app_releases enable row level security;
-- anyone may read, even signed out, so the pop-up also reaches people on the sign-in screen;
-- only you add rows, from the SQL editor
create policy "releases are public" on public.app_releases for select to anon, authenticated using (true);

-- Example, once 1.0.5 is live in both stores:
-- insert into public.app_releases (version, ios, android, notes) values ('1.0.5', true, true, '{
--   "en": "• Sign in with Facebook\n• Get notified when a spot opens up on a waitlist\n• Bug fixes",
--   "es": "• Inicia sesión con Facebook\n• Recibe un aviso cuando se libere un lugar en la lista de espera\n• Correcciones"
-- }');
