-- A follow-up can be about a correction request. "Class teacher" is not one named person,
-- so the app then shows who decides the request as the owner.
-- Deferred, because a demo copy adds the follow-ups before the requests.
alter table public.follow_ups add column request_id uuid references public.correction_requests (id) deferrable initially deferred;
grant insert (request_id) on public.follow_ups to authenticated;
alter table public.follow_ups drop constraint a_student_follow_up_has_an_owner;
alter table public.follow_ups add constraint a_student_follow_up_has_an_owner
  check (owner_id is not null or test_id is not null or request_id is not null);
alter table public.follow_ups add constraint a_request_is_about_a_student check (request_id is null or student_id is not null);

alter policy "Mentors add follow-ups" on public.follow_ups with check (
  created_by = (select private.my_person_id())
  and status = 'open'
  and (owner_id in (select p.id from public.people p) or (owner_id is null and (test_id is not null or request_id is not null)))
  and (
    student_id in (select private.my_student_ids())
    or test_id in (select t.id from public.tests t where t.batch_id in (select private.my_batch_ids()))
  )
  and (request_id is null or exists (
    select 1 from public.correction_requests r where r.id = follow_ups.request_id and r.student_id = follow_ups.student_id
  ))
);

-- One open follow-up per request is enough. The index also serves the link to the request.
create unique index one_open_follow_up_per_request on public.follow_ups (request_id) where status = 'open';
create index on public.follow_ups (request_id);

-- The next follow-up stays with the same request.
create or replace function public.close_follow_up(
  follow_up uuid, outcome text, note text, contact_relation text default null, next_step jsonb default null
) returns jsonb language plpgsql security invoker set search_path to '' as $$
declare
  today date := (select sample_today from public.app_info);
  me uuid := private.my_person_id();
  student uuid;
  test uuid;
  request uuid;
  contact_id uuid;
  next_id uuid;
begin
  update public.follow_ups f
    set status = case when close_follow_up.outcome = 'no_longer_needed' then 'cancelled' else 'completed' end,
        close_outcome = close_follow_up.outcome, close_note = close_follow_up.note, closed_on = today
    where f.id = close_follow_up.follow_up and f.status = 'open'
    returning f.student_id, f.test_id, f.request_id into student, test, request;
  if not found then raise exception 'not_open' using errcode = 'P0002'; end if;

  if contact_relation is not null then
    insert into public.parent_contacts (student_id, relation, channel, outcome, note, contacted_on, recorded_by)
    values (student, contact_relation, 'phone', 'spoke', close_follow_up.note, today, me) returning id into contact_id;
  end if;

  if next_step is not null then
    insert into public.follow_ups (student_id, test_id, request_id, title, type, origin, owner_id, created_by, due_on, note)
    values (student, test, request, next_step->>'title', next_step->>'type', next_step->>'origin', (next_step->>'owner_id')::uuid, me,
      (next_step->>'due_on')::date, next_step->>'note') returning id into next_id;
  end if;
  return jsonb_build_object('contact', contact_id, 'next', next_id);
end $$;

-- A demo copy links its follow-ups to its own requests.
do $$
declare
  old text := pg_get_functiondef('private.copy_workspace'::regproc);
  new text := replace(old, $q$'test_id', private.copy_id(target, f.test_id), $q$,
    $q$'test_id', private.copy_id(target, f.test_id), 'request_id', private.copy_id(target, f.request_id), $q$);
begin
  if new = old then raise exception 'copy_workspace was not changed'; end if;
  execute new;
end $$;
