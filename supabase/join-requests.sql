-- ============================================================================
--  Theatre Inventory: requests to join (the "Scan to join" QR code)
--
--  Run after schema.sql, the same way (Supabase → SQL Editor → paste → Run).
--  Already done for the shared database. Safe to run again.
--
--  Anyone can send a request with a culver.edu address; only administrators
--  can read or answer them. Approving one creates an ordinary invitation.
-- ============================================================================

create table if not exists public.join_requests (
  id              uuid        primary key default gen_random_uuid(),
  email           text        not null,
  first_name      text        not null,
  last_name       text,
  year_in_school  text,
  note            text,
  status          text        not null default 'pending'
                              check (status in ('pending', 'approved', 'denied')),
  created_at      timestamptz not null default now(),
  decided_at      timestamptz,
  decided_by      text,
  decision_note   text,
  invitation_id   text
);
create index if not exists join_requests_status_idx on public.join_requests (status, created_at desc);
create index if not exists join_requests_email_idx on public.join_requests (lower(email));

alter table public.join_requests enable row level security;
revoke all on public.join_requests from anon, authenticated;
grant select, update, delete on public.join_requests to authenticated;

drop policy if exists "join_requests_admin_select" on public.join_requests;
create policy "join_requests_admin_select" on public.join_requests
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "join_requests_admin_update" on public.join_requests;
create policy "join_requests_admin_update" on public.join_requests
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "join_requests_admin_delete" on public.join_requests;
create policy "join_requests_admin_delete" on public.join_requests
  for delete to authenticated using ((select public.is_admin()));

create or replace function public.submit_join_request(
  p_email text,
  p_first_name text,
  p_last_name text default null,
  p_year text default null,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email   text := lower(trim(coalesce(p_email, '')));
  v_first   text := left(trim(coalesce(p_first_name, '')), 60);
  v_last    text := nullif(left(trim(coalesce(p_last_name, '')), 60), '');
  v_year    text := nullif(trim(coalesce(p_year, '')), '');
  v_note    text := nullif(left(trim(coalesce(p_note, '')), 500), '');
  v_open    text;
  v_id      uuid;
  v_admin   record;
  v_name    text;
begin
  if v_email !~ '^[a-z0-9._%+''-]+@culver\.edu$' then
    raise exception 'Please use your culver.edu email address.' using errcode = '22023';
  end if;
  if v_first = '' then
    raise exception 'Please enter your first name.' using errcode = '22023';
  end if;
  -- The same values as src/lib/years.js.
  if v_year is not null and v_year not in
     ('freshman','sophomore','junior','senior','fifth_year','graduate','alumni','faculty_staff','guest') then
    v_year := null;
  end if;

  select r.data ->> 'joinRequestsEnabled' into v_open
    from public.records r where r.entity = 'AppSettings' order by r.created_date limit 1;
  if v_open = 'false' then
    return 'closed';
  end if;

  if exists (select 1 from public.profiles where lower(email) = v_email) then
    return 'already_member';
  end if;
  if exists (
    select 1 from public.records r
     where r.entity = 'UserInvitation'
       and lower(r.data ->> 'email') = v_email
       and coalesce(r.data ->> 'status', 'pending') = 'pending'
       and (r.data ->> 'expires_at' is null
            or coalesce(public.try_timestamptz(r.data ->> 'expires_at'), now() + interval '1 day') > now())
  ) then
    return 'already_invited';
  end if;

  -- Asking twice updates the first request.
  select id into v_id from public.join_requests
   where lower(email) = v_email and status = 'pending' limit 1;
  if found then
    update public.join_requests
       set first_name = v_first, last_name = v_last, year_in_school = v_year, note = v_note
     where id = v_id;
    return 'updated';
  end if;

  -- Keeps a prank from filling the database.
  if (select count(*) from public.join_requests where status = 'pending') >= 200
     or (select count(*) from public.join_requests where created_at > now() - interval '1 hour') >= 60 then
    return 'busy';
  end if;

  insert into public.join_requests (email, first_name, last_name, year_in_school, note)
  values (v_email, v_first, v_last, v_year, v_note)
  returning id into v_id;

  v_name := trim(v_first || ' ' || coalesce(v_last, ''));
  for v_admin in
    select id from public.profiles where role = 'admin' and account_status = 'active'
  loop
    insert into public.records (entity, id, data, created_by)
    values ('UserNotification', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object(
      'user_id', v_admin.id::text,
      'title', 'New request to join',
      'message', v_name || ' (' || v_email || ') asked for an account. Approve or deny it in Administration → Users.',
      'type', 'info',
      'priority', 'high',
      'action_url', '#/Administration?tab=join',
      'is_read', false
    ), 'system');
  end loop;

  return 'sent';
end;
$$;
revoke all on function public.submit_join_request(text, text, text, text, text) from public;
grant execute on function public.submit_join_request(text, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
