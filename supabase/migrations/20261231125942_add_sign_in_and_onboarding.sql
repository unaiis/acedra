-- Sign-in links an account to a person, onboarding shows once, and the work queue comes from real records.
alter table public.people add column email text unique, add column onboarded_at timestamptz;
update public.people set email = 'sheron@institute.example' where full_name = 'Sheron';
update public.people set email = 'asha@institute.example' where full_name = 'Asha';

-- Colleagues can see names and roles, not email addresses.
revoke select on public.people from authenticated;
grant select (id, auth_user_id, full_name, role, subject, onboarded_at) on public.people to authenticated;
grant update (onboarded_at) on public.people to authenticated;
create policy "Mentors finish their own onboarding" on public.people for update to authenticated
  using (auth_user_id = (select auth.uid())) with check (auth_user_id = (select auth.uid()));

-- When the admin creates an account and its email is confirmed, connect it to the person with that email.
create function private.link_account_to_person() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null then
    update public.people set auth_user_id = new.id
    where lower(email) = lower(new.email) and auth_user_id is null;
  end if;
  return new;
end $$;
revoke all on function private.link_account_to_person() from public;
create trigger link_account_to_person after insert or update of email_confirmed_at on auth.users
  for each row execute function private.link_account_to_person();

alter table public.students add column photo_path text;
update public.students set photo_path = '/students/' || lower(code) || '.jpg' where code in ('ST1031', 'ST1042', 'ST1077');

-- An empty due date means "this week".
alter table public.review_items add column due_on date;
update public.review_items set due_on = '2025-12-15' where reason = '3 absences in the last 7 days';
alter table public.tests add column results_due_on date;
update public.tests set results_due_on = '2025-12-15' where name = 'Physics Unit Test 03';
update public.follow_ups f set created_at = v.day::timestamptz
from (values ('Call parent about Mock Test 02', '2025-12-10 10:00+05:30'), ('Talk about absences', '2025-12-15 09:15+05:30'),
  ('Doubt session: Physics, Electrostatics', '2025-12-12 16:00+05:30'), ('Make-up test: Chemistry', '2025-12-13 17:00+05:30')) v (title, day)
where f.title = v.title;

-- Both views follow the access rules of the person who reads them.
create view public.parent_updates with (security_invoker = true) as
select s.id as student_id, c.contacted_on as last_contact_on, c.channel as last_channel,
  c.contacted_on + i.parent_update_weeks * 7 as due_on,
  case when c.contacted_on is null then 'never_contacted'
    when c.contacted_on + i.parent_update_weeks * 7 < i.sample_today then 'overdue'
    when c.contacted_on + i.parent_update_weeks * 7 <= date_trunc('week', i.sample_today)::date + 6 then 'due_this_week'
    else 'later' end as status
from public.students s
cross join public.app_info i
left join lateral (
  select contacted_on, channel from public.parent_contacts p
  where p.student_id = s.id and p.outcome <> 'not_reached'
  order by contacted_on desc, created_at desc limit 1
) c on true;

create view public.work_queue with (security_invoker = true) as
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
  order by coalesce(items.student_id, items.test_id), (items.due_on < i.sample_today) desc nulls last, items.kind_order
)
select student_id, test_id, kind, title, due_on, opened_on,
  case when due_on is null then 'this_week' when due_on < sample_today then 'overdue'
    when due_on = sample_today then 'today' else 'upcoming' end as timing,
  sample_today - due_on as days_overdue,
  row_number() over (order by due_on nulls last, (test_id is not null), opened_on, title) as position
from one_per_student_or_test;

revoke all on public.parent_updates, public.work_queue from anon, authenticated;
grant select on public.parent_updates, public.work_queue to authenticated;
