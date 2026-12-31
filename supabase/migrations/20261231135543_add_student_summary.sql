-- The facts shown for one student: attendance this month, latest weekly test and the parent to contact.
create view public.student_summary with (security_invoker = true) as
select s.id as student_id, a.present, a.held,
  w.name as test_name, w.held_on as test_held_on, w.status as test_status, w.score, w.max_score, w.owner_label as test_owner,
  g.full_name as guardian_name, g.relation as guardian_relation, g.verified as guardian_verified
from public.students s
cross join public.app_info i
left join lateral (
  select count(*) filter (where d.status = 'present') as present, count(*) as held
  from public.attendance d
  where d.student_id = s.id and d.class_date between date_trunc('month', i.sample_today)::date and i.sample_today
) a on true
left join lateral (
  select t.name, t.held_on, r.status, r.score, t.max_score, t.owner_label
  from public.results r join public.tests t on t.id = r.test_id
  where r.student_id = s.id and t.type = 'weekly'
  order by t.held_on desc limit 1
) w on true
left join lateral (
  select p.full_name, p.relation, p.verified from public.guardians p
  where p.student_id = s.id order by p.verified desc, p.full_name limit 1
) g on true;
revoke all on public.student_summary from anon, authenticated;
grant select on public.student_summary to authenticated;

-- Free Unsplash photos for made-up students.
update public.students set photo_path = '/students/' || lower(code) || '.jpg'
where code in ('ST1118', 'ST1121', 'ST1122', 'ST1125', 'ST1111', 'ST1114', 'ST1102', 'ST1104', 'ST1106');
