create or replace function public.close_follow_up(
  follow_up uuid, outcome text, note text, contact_relation text default null, next_step jsonb default null
) returns jsonb language plpgsql security invoker set search_path to '' as $$
declare
  today date := (select sample_today from public.app_info);
  me uuid := private.my_person_id();
  student uuid;
  contact_id uuid;
  next_id uuid;
begin
  update public.follow_ups f
    set status = case when close_follow_up.outcome = 'no_longer_needed' then 'cancelled' else 'completed' end,
        close_outcome = close_follow_up.outcome, close_note = close_follow_up.note, closed_on = today
    where f.id = close_follow_up.follow_up and f.status = 'open'
    returning f.student_id into student;
  if not found then raise exception 'not_open' using errcode = 'P0002'; end if;

  if contact_relation is not null then
    insert into public.parent_contacts (student_id, relation, channel, outcome, note, contacted_on, recorded_by)
    values (student, contact_relation, 'phone', 'spoke', close_follow_up.note, today, me) returning id into contact_id;
  end if;

  if next_step is not null then
    insert into public.follow_ups (student_id, title, type, origin, owner_id, created_by, due_on, note)
    values (student, next_step->>'title', next_step->>'type', next_step->>'origin', (next_step->>'owner_id')::uuid, me,
      (next_step->>'due_on')::date, next_step->>'note') returning id into next_id;
  end if;
  return jsonb_build_object('contact', contact_id, 'next', next_id);
end $$;
