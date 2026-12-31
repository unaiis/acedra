-- The form has a note, and the due date is optional.
alter table public.follow_ups add column note text check (length(note) <= 2000);
alter table public.follow_ups alter column due_on drop not null;

-- The Academic Head can own a follow-up. Shown by job title in every workspace.
insert into public.people (full_name, role, demo_id)
select 'Academic Head', 'admin', demo_id from public.people where role = 'mentor' and full_name = 'Sheron';

-- The app may fill only these columns; id, time and status come from the database.
revoke insert on public.follow_ups from authenticated;
grant insert (student_id, test_id, title, type, origin, owner_id, created_by, due_on, note) on public.follow_ups to authenticated;

-- The owner must be a person in the same workspace.
alter policy "Mentors add follow-ups" on public.follow_ups with check (
  created_by = (select private.my_person_id())
  and status = 'open'
  and owner_id in (select p.id from public.people p)
  and (
    student_id in (select private.my_student_ids())
    or test_id in (select t.id from public.tests t where t.batch_id in (select private.my_batch_ids()))
  )
);

-- Undo: only your own, still open, and just made.
grant delete on public.follow_ups to authenticated;
create policy "Mentors undo a new follow-up" on public.follow_ups for delete to authenticated using (
  created_by = (select private.my_person_id())
  and status = 'open'
  and created_at > now() - interval '15 minutes'
);

-- A student can now have several follow-ups: the queue always shows the one due first.
create or replace view public.work_queue with (security_invoker = true) as
with items as (
  select student_id, null::uuid as test_id, 'review'::text as kind, 1 as kind_order, reason as title, due_on, source_date as opened_on
  from public.review_items where decision is null
  union all
  select student_id, null::uuid, 'follow_up', 2, title, due_on, (created_at at time zone 'Asia/Kolkata')::date
  from public.follow_ups where status = 'open' and student_id is not null
  union all
  select student_id, null::uuid, 'parent_update', 3, 'Parent update due', due_on, last_contact_on
  from public.parent_updates where status <> 'later'
  union all
  select null::uuid, id, 'assessment', 4,
    case when entered_count = 0 then 'Results not entered yet' else 'Results partially entered' end, results_due_on, held_on
  from public.tests where entered_count < expected_count
), one_per_student_or_test as (
  select distinct on (coalesce(items.student_id, items.test_id)) items.*, i.sample_today
  from items cross join public.app_info i
  order by coalesce(items.student_id, items.test_id), coalesce(items.due_on < i.sample_today, false) desc,
    items.kind_order, items.due_on, items.title
)
select student_id, test_id, kind, title, due_on, opened_on,
  case when due_on is null then 'this_week' when due_on < sample_today then 'overdue'
    when due_on = sample_today then 'today' else 'upcoming' end as timing,
  sample_today - due_on as days_overdue,
  row_number() over (order by due_on, (test_id is not null), opened_on, title) as "position"
from one_per_student_or_test;
