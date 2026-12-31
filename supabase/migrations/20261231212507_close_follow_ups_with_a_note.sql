-- Contacts: the app may fill only these columns, and can take back a contact it just added.
revoke insert on public.parent_contacts from authenticated;
grant insert (student_id, relation, channel, outcome, note, contacted_on, recorded_by) on public.parent_contacts to authenticated;
grant delete on public.parent_contacts to authenticated;
create policy "Mentors undo a new parent contact" on public.parent_contacts for delete to authenticated using (
  recorded_by = (select private.my_person_id())
  and created_at > now() - interval '15 minutes'
);

-- Closing, the contact log and the next follow-up are saved together or not at all.
-- Runs with the mentor's own rights, so every row rule still applies.
create function public.close_follow_up(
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
    set status = case when outcome = 'no_longer_needed' then 'cancelled' else 'completed' end,
        close_outcome = outcome, close_note = note, closed_on = today
    where f.id = follow_up and f.status = 'open'
    returning f.student_id into student;
  if not found then raise exception 'not_open' using errcode = 'P0002'; end if;

  if contact_relation is not null then
    insert into public.parent_contacts (student_id, relation, channel, outcome, note, contacted_on, recorded_by)
    values (student, contact_relation, 'phone', 'spoke', note, today, me) returning id into contact_id;
  end if;

  if next_step is not null then
    insert into public.follow_ups (student_id, title, type, origin, owner_id, created_by, due_on, note)
    values (student, next_step->>'title', next_step->>'type', next_step->>'origin', (next_step->>'owner_id')::uuid, me,
      (next_step->>'due_on')::date, next_step->>'note') returning id into next_id;
  end if;
  return jsonb_build_object('contact', contact_id, 'next', next_id);
end $$;

create function public.reopen_follow_up(follow_up uuid, contact uuid default null, next_step uuid default null)
returns void language plpgsql security invoker set search_path to '' as $$
begin
  if contact is not null then
    delete from public.parent_contacts where id = contact;
    if not found then raise exception 'too_late'; end if;
  end if;
  if next_step is not null then
    delete from public.follow_ups where id = next_step;
    if not found then raise exception 'too_late'; end if;
  end if;
  update public.follow_ups
    set status = 'open', close_outcome = null, close_note = null, closed_on = null
    where id = follow_up and status <> 'open';
  if not found then raise exception 'not_closed'; end if;
end $$;

revoke execute on function public.close_follow_up(uuid, text, text, text, jsonb) from public, anon;
revoke execute on function public.reopen_follow_up(uuid, uuid, uuid) from public, anon;
grant execute on function public.close_follow_up(uuid, text, text, text, jsonb) to authenticated;
grant execute on function public.reopen_follow_up(uuid, uuid, uuid) to authenticated;
