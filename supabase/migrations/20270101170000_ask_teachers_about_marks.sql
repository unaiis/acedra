-- Several subject teachers can enter the marks of one test, so a follow-up about a test may have no single owner.
-- The app then shows the owner written on the test, such as "Subject teachers".
alter table public.follow_ups alter column owner_id drop not null;
alter table public.follow_ups add constraint a_student_follow_up_has_an_owner check (owner_id is not null or test_id is not null);

alter policy "Mentors add follow-ups" on public.follow_ups with check (
  created_by = (select private.my_person_id())
  and status = 'open'
  and (owner_id in (select p.id from public.people p) or (owner_id is null and test_id is not null))
  and (
    student_id in (select private.my_student_ids())
    or test_id in (select t.id from public.tests t where t.batch_id in (select private.my_batch_ids()))
  )
);

-- One open request about the marks of a test is enough.
create unique index one_open_request_per_test on public.follow_ups (test_id, created_by) where status = 'open' and type = 'results';

-- The next follow-up can now also be about a test.
create or replace function public.close_follow_up(
  follow_up uuid, outcome text, note text, contact_relation text default null, next_step jsonb default null
) returns jsonb language plpgsql security invoker set search_path to '' as $$
declare
  today date := (select sample_today from public.app_info);
  me uuid := private.my_person_id();
  student uuid;
  test uuid;
  contact_id uuid;
  next_id uuid;
begin
  update public.follow_ups f
    set status = case when close_follow_up.outcome = 'no_longer_needed' then 'cancelled' else 'completed' end,
        close_outcome = close_follow_up.outcome, close_note = close_follow_up.note, closed_on = today
    where f.id = close_follow_up.follow_up and f.status = 'open'
    returning f.student_id, f.test_id into student, test;
  if not found then raise exception 'not_open' using errcode = 'P0002'; end if;

  if contact_relation is not null then
    insert into public.parent_contacts (student_id, relation, channel, outcome, note, contacted_on, recorded_by)
    values (student, contact_relation, 'phone', 'spoke', close_follow_up.note, today, me) returning id into contact_id;
  end if;

  if next_step is not null then
    insert into public.follow_ups (student_id, test_id, title, type, origin, owner_id, created_by, due_on, note)
    values (student, test, next_step->>'title', next_step->>'type', next_step->>'origin', (next_step->>'owner_id')::uuid, me,
      (next_step->>'due_on')::date, next_step->>'note') returning id into next_id;
  end if;
  return jsonb_build_object('contact', contact_id, 'next', next_id);
end $$;
