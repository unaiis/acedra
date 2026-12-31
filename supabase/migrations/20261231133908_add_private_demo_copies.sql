-- Demo visitors sign in without an email. Each one gets a private copy of the sample data, deleted after 7 days.
create table private.demos (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  is_master boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index only_one_master on private.demos (is_master) where is_master;
alter table private.demos enable row level security;

-- An empty demo_id means the institute's own data. Tests belong to a demo through their batch.
alter table public.people add column demo_id uuid references private.demos (id);
alter table public.batches add column demo_id uuid references private.demos (id);
alter table public.students add column demo_id uuid references private.demos (id);
create index on public.people (demo_id);
create index on public.batches (demo_id);
create index on public.students (demo_id);

alter table public.batches drop constraint batches_name_key,
  add constraint batches_name_key unique nulls not distinct (name, demo_id);
alter table public.students drop constraint students_code_key,
  add constraint students_code_key unique nulls not distinct (code, demo_id);

-- Staff see the names of their own workspace only.
create function private.my_demo_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select demo_id from public.people where auth_user_id = (select auth.uid())
$$;
revoke all on function private.my_demo_id() from public;
grant execute on function private.my_demo_id() to authenticated;
drop policy "Staff can read staff names" on public.people;
create policy "Staff can read staff names" on public.people for select to authenticated
  using ((select private.my_person_id()) is not null
    and demo_id is not distinct from (select private.my_demo_id()));

-- Visitors can type notes, so keep them short enough for a small database.
alter table public.observations add constraint note_is_short check (length(note) <= 2000);
alter table public.parent_contacts add constraint note_is_short check (length(note) <= 2000);
alter table public.follow_ups add constraint texts_are_short
  check (length(title) <= 200 and length(origin) <= 200 and length(close_note) <= 2000);
alter table public.correction_requests add constraint texts_are_short
  check (length(record) <= 200 and length(problem) <= 2000 and length(decides) <= 200);

-- The same row always gets the same new id inside one demo, so links between rows stay correct.
create function private.copy_id(demo uuid, old_id uuid) returns uuid
language sql immutable strict set search_path = '' as $$
  select extensions.uuid_generate_v5(demo, old_id::text)
$$;

create function private.copy_workspace(source uuid, target uuid, visitor uuid) returns void
language plpgsql set search_path = '' as $$
declare
  mentor uuid := (select id from public.people
    where demo_id is not distinct from source and role = 'mentor' and full_name = 'Sheron');
begin
  if mentor is null then raise exception 'The sample mentor was not found'; end if;

  insert into public.people
  select (jsonb_populate_record(null::public.people, to_jsonb(p) || jsonb_build_object(
    'id', private.copy_id(target, p.id), 'demo_id', target, 'email', null, 'onboarded_at', null,
    'auth_user_id', case when p.id = mentor then visitor end))).*
  from public.people p where p.demo_id is not distinct from source;

  insert into public.batches
  select (jsonb_populate_record(null::public.batches, to_jsonb(b) || jsonb_build_object(
    'id', private.copy_id(target, b.id), 'demo_id', target))).*
  from public.batches b where b.demo_id is not distinct from source;

  insert into public.students
  select (jsonb_populate_record(null::public.students, to_jsonb(s) || jsonb_build_object(
    'id', private.copy_id(target, s.id), 'demo_id', target, 'batch_id', private.copy_id(target, s.batch_id)))).*
  from public.students s join public.mentor_assignments a on a.student_id = s.id and a.mentor_id = mentor;

  insert into public.mentor_assignments (mentor_id, student_id)
  select private.copy_id(target, a.mentor_id), private.copy_id(target, a.student_id)
  from public.mentor_assignments a where a.mentor_id = mentor;

  insert into public.tests
  select (jsonb_populate_record(null::public.tests, to_jsonb(t) || jsonb_build_object(
    'id', private.copy_id(target, t.id), 'batch_id', private.copy_id(target, t.batch_id),
    'owner_id', private.copy_id(target, t.owner_id)))).*
  from public.tests t join public.batches b on b.id = t.batch_id
  where b.demo_id is not distinct from source;

  insert into public.guardians
  select (jsonb_populate_record(null::public.guardians, to_jsonb(g) || jsonb_build_object(
    'id', private.copy_id(target, g.id), 'student_id', private.copy_id(target, g.student_id)))).*
  from public.guardians g join public.mentor_assignments a on a.student_id = g.student_id and a.mentor_id = mentor;

  insert into public.attendance
  select (jsonb_populate_record(null::public.attendance, to_jsonb(d) || jsonb_build_object(
    'student_id', private.copy_id(target, d.student_id)))).*
  from public.attendance d join public.mentor_assignments a on a.student_id = d.student_id and a.mentor_id = mentor;

  insert into public.results
  select (jsonb_populate_record(null::public.results, to_jsonb(r) || jsonb_build_object(
    'test_id', private.copy_id(target, r.test_id), 'student_id', private.copy_id(target, r.student_id)))).*
  from public.results r join public.mentor_assignments a on a.student_id = r.student_id and a.mentor_id = mentor;

  insert into public.observations
  select (jsonb_populate_record(null::public.observations, to_jsonb(o) || jsonb_build_object(
    'id', private.copy_id(target, o.id), 'student_id', private.copy_id(target, o.student_id),
    'author_id', private.copy_id(target, o.author_id)))).*
  from public.observations o join public.mentor_assignments a on a.student_id = o.student_id and a.mentor_id = mentor;

  insert into public.review_items
  select (jsonb_populate_record(null::public.review_items, to_jsonb(r) || jsonb_build_object(
    'id', private.copy_id(target, r.id), 'student_id', private.copy_id(target, r.student_id)))).*
  from public.review_items r join public.mentor_assignments a on a.student_id = r.student_id and a.mentor_id = mentor;

  insert into public.follow_ups
  select (jsonb_populate_record(null::public.follow_ups, to_jsonb(f) || jsonb_build_object(
    'id', private.copy_id(target, f.id), 'student_id', private.copy_id(target, f.student_id),
    'test_id', private.copy_id(target, f.test_id), 'owner_id', private.copy_id(target, f.owner_id),
    'created_by', private.copy_id(target, f.created_by)))).*
  from public.follow_ups f
  where f.student_id in (select student_id from public.mentor_assignments where mentor_id = mentor)
    or (f.test_id is not null and f.created_by = mentor);

  insert into public.parent_contacts
  select (jsonb_populate_record(null::public.parent_contacts, to_jsonb(c) || jsonb_build_object(
    'id', private.copy_id(target, c.id), 'student_id', private.copy_id(target, c.student_id),
    'recorded_by', private.copy_id(target, c.recorded_by)))).*
  from public.parent_contacts c join public.mentor_assignments a on a.student_id = c.student_id and a.mentor_id = mentor;

  insert into public.correction_requests
  select (jsonb_populate_record(null::public.correction_requests, to_jsonb(q) || jsonb_build_object(
    'id', private.copy_id(target, q.id), 'student_id', private.copy_id(target, q.student_id),
    'requested_by', private.copy_id(target, q.requested_by)))).*
  from public.correction_requests q join public.mentor_assignments a on a.student_id = q.student_id and a.mentor_id = mentor;
end $$;

-- Only visitors without an email get a copy, and only one each.
create function private.start_demo() returns void
language plpgsql security definer set search_path = '' as $$
declare
  visitor uuid := (select auth.uid());
  target uuid;
begin
  if not exists (select 1 from auth.users where id = visitor and is_anonymous) then
    raise exception 'Only demo visitors can start a demo' using errcode = '42501';
  end if;
  if exists (select 1 from private.demos where auth_user_id = visitor) then return; end if;
  if (select count(*) from private.demos) >= 500 then
    raise exception 'demo_full' using errcode = '53400';
  end if;
  insert into private.demos (auth_user_id) values (visitor)
    on conflict (auth_user_id) do nothing returning id into target;
  if target is null then return; end if;
  perform private.copy_workspace((select id from private.demos where is_master), target, visitor);
end $$;

create function public.start_demo() returns void
language sql security invoker set search_path = '' as $$ select private.start_demo() $$;

create function private.delete_old_demos() returns int
language plpgsql security definer set search_path = '' as $$
declare
  old uuid[] := array(select id from private.demos
    where not is_master and (auth_user_id is null or created_at < now() - interval '7 days'));
begin
  delete from public.follow_ups where test_id in (
    select t.id from public.tests t join public.batches b on b.id = t.batch_id where b.demo_id = any (old));
  delete from public.students where demo_id = any (old);
  delete from public.tests where batch_id in (select id from public.batches where demo_id = any (old));
  delete from public.batches where demo_id = any (old);
  delete from public.people where demo_id = any (old);
  delete from auth.users where is_anonymous and (created_at < now() - interval '7 days'
    or id in (select auth_user_id from private.demos where id = any (old)));
  delete from private.demos where id = any (old);
  return coalesce(cardinality(old), 0);
end $$;

revoke all on function private.copy_id(uuid, uuid), private.copy_workspace(uuid, uuid, uuid),
  private.start_demo(), private.delete_old_demos(), public.start_demo() from public, anon, authenticated;
grant execute on function private.start_demo(), public.start_demo() to authenticated;

-- A clean master copy, so changes in the institute's own data never reach the demos.
with master as (insert into private.demos (is_master) values (true) returning id)
select id from master;
select private.copy_workspace(null, (select id from private.demos where is_master), null);

create extension if not exists pg_cron;
select cron.schedule('delete-old-demos', '30 20 * * *', 'select private.delete_old_demos()');
