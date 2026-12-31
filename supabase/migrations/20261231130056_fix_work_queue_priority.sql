-- One row per student: overdue work first, then review, follow-up, parent update.
-- An item without an exact date must not lose its place, so an empty date counts as "not overdue".
create or replace view public.work_queue with (security_invoker = true) as
with items as (
  select student_id, null::uuid as test_id, 'review' as kind, 1 as kind_order, reason as title, due_on, source_date as opened_on
  from public.review_items where decision is null
  union all
  select student_id, null, 'follow_up', 2, title, due_on, (created_at at time zone 'Asia/Kolkata')::date
  from public.follow_ups where status = 'open' and student_id is not null
  union all
  select student_id, null, 'parent_update', 3, 'Parent update due', due_on, last_contact_on
  from public.parent_updates where status <> 'later'
  union all
  select null, id, 'assessment', 4, case when entered_count = 0 then 'Results not entered yet' else 'Results partially entered' end,
    results_due_on, held_on
  from public.tests where entered_count < expected_count
),
one_per_student_or_test as (
  select distinct on (coalesce(items.student_id, items.test_id)) items.*, i.sample_today
  from items cross join public.app_info i
  order by coalesce(items.student_id, items.test_id), coalesce(items.due_on < i.sample_today, false) desc, items.kind_order
)
select student_id, test_id, kind, title, due_on, opened_on,
  case when due_on is null then 'this_week' when due_on < sample_today then 'overdue'
    when due_on = sample_today then 'today' else 'upcoming' end as timing,
  sample_today - due_on as days_overdue,
  row_number() over (order by due_on nulls last, (test_id is not null), opened_on, title) as position
from one_per_student_or_test;
