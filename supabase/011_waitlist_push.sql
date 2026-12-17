-- Kickoff: tell players when they come off a game's waitlist. Run once in the Supabase SQL editor,
-- after 010_push_membership.sql.
--
-- When someone leaves a full game or is removed, remove_player() (005_payment_options.sql) moves the
-- longest-waiting player into the spot:
--   free game, or paid outside the app → 'going':           "A spot opened up: you're in {game}"
--   paid in the app (Stripe)           → 'pending_payment': "A spot opened up in {game}. Pay within 15 minutes to keep it"
-- Tapping the notification opens the game, where a held spot shows "Complete payment".
-- Sent whatever the player's notification settings: it's about a game they asked to join.
-- Uses push_to() from 009_push.sql; like the other triggers, a failure never blocks the change itself.

create or replace function public.notify_waitlist_promotion() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  g text;
begin
  select title into g from public.matches where id = new.match_id;

  if new.status = 'going' then
    perform public.push_to(array[new.user_id],
      jsonb_build_object(
        'en', 'A spot opened up: you''re in ' || g,
        'es', 'Se liberó un lugar: ya estás en ' || g,
        'ru', 'Освободилось место: вы в игре «' || g || '»',
        'uz', 'Joy boʻshadi: siz «' || g || '» oʻyinidasiz',
        'ko', '자리가 났어요: ' || g || ' 참가 확정',
        'zh', '有空位了：你已加入 ' || g),
      '', jsonb_build_object('url', '/match/' || new.match_id));
  else
    perform public.push_to(array[new.user_id],
      jsonb_build_object(
        'en', 'A spot opened up in ' || g || '. Pay within 15 minutes to keep it',
        'es', 'Se liberó un lugar en ' || g || '. Paga en 15 minutos para conservarlo',
        'ru', 'Освободилось место в игре «' || g || '». Оплатите в течение 15 минут, чтобы его сохранить',
        'uz', '«' || g || '» oʻyinida joy boʻshadi. Uni saqlab qolish uchun 15 daqiqa ichida toʻlang',
        'ko', g || '에 자리가 났어요. 15분 안에 결제해야 자리가 유지돼요',
        'zh', g || ' 有空位了。请在 15 分钟内付款以保留名额'),
      '', jsonb_build_object('url', '/match/' || new.match_id));
  end if;
  return new;
exception when others then
  raise warning 'notify_waitlist_promotion failed: %', sqlerrm;
  return new;
end $$;

create trigger rsvps_notify_promotion after update of status on public.rsvps
  for each row when (old.status = 'waitlist' and new.status in ('going', 'pending_payment'))
  execute function public.notify_waitlist_promotion();
