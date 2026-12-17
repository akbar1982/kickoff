-- Kickoff: a cancelled game's chat is deleted. Run once in the Supabase SQL editor, after 013_activities.sql.
--
-- Deleting a group already removes its chat, its games and their chats (on delete cascade, 003_groups.sql).
-- Games are never deleted, only cancelled, so their chat stayed behind; this removes it when the game is cancelled.
-- Reports keep their own copy of a reported message (006_safety.sql), so moderation loses nothing.

create or replace function public.clear_cancelled_game_chat() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.chat_messages where match_id = new.id;
  delete from public.push_log where room = new.id;   -- the 2-minute chat notification throttle
  return new;
end $$;

create trigger matches_clear_chat after update of status on public.matches
  for each row when (new.status = 'cancelled' and old.status <> 'cancelled')
  execute function public.clear_cancelled_game_chat();

-- Games cancelled before this file ran
delete from public.chat_messages
 where match_id in (select id from public.matches where status = 'cancelled');
