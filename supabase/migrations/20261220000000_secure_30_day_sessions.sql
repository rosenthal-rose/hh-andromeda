-- Enforce a fixed 30-day session lifetime, refreshed only by /login.
update public.sessions
set expires_at = logged_in_at + interval '30 days'
where expires_at is null;

update public.sessions
set is_active = false
where is_active = true
  and expires_at <= now();

create or replace function public.login_telegram_user(
  p_telegram_user_id bigint,
  p_username text,
  p_first_name text,
  p_last_name text,
  p_telegram_chat_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user public.users%rowtype;
  v_session public.sessions%rowtype;
  v_already_active boolean := false;
  v_now timestamptz := now();
begin
  insert into public.users (
    telegram_user_id, username, first_name, last_name
  ) values (
    p_telegram_user_id, p_username, p_first_name, p_last_name
  )
  on conflict (telegram_user_id) do update
    set username = excluded.username,
        first_name = excluded.first_name,
        last_name = excluded.last_name
  returning * into v_user;

  -- Serialize logins for one user before inspecting or changing the active session.
  perform pg_advisory_xact_lock(hashtextextended(v_user.id::text, 0));

  select * into v_session
  from public.sessions
  where user_id = v_user.id and is_active = true
  for update;

  if found and v_session.expires_at > v_now then
    update public.sessions
    set telegram_chat_id = p_telegram_chat_id,
        logged_in_at = v_now,
        last_seen_at = v_now,
        expires_at = v_now + interval '30 days'
    where id = v_session.id
    returning * into v_session;
    v_already_active := true;
  else
    if found then
      update public.sessions set is_active = false where id = v_session.id;
    end if;

    insert into public.sessions (
      user_id, telegram_chat_id, is_active, logged_in_at, last_seen_at, expires_at
    ) values (
      v_user.id, p_telegram_chat_id, true, v_now, v_now, v_now + interval '30 days'
    )
    returning * into v_session;
  end if;

  return jsonb_build_object(
    'session', to_jsonb(v_session),
    'already_active', v_already_active
  );
end;
$$;

alter table public.users enable row level security;
alter table public.sessions enable row level security;

revoke all on table public.users, public.sessions from anon, authenticated;
grant select, insert, update, delete on table public.users, public.sessions to service_role;

revoke all on function public.login_telegram_user(bigint, text, text, text, bigint) from public, anon, authenticated;
grant execute on function public.login_telegram_user(bigint, text, text, text, bigint) to service_role;
