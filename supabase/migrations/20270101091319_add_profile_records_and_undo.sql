-- Saving from the app: only the fields the form fills in, and Undo for 15 minutes.
alter table public.correction_requests add column created_at timestamptz;
update public.correction_requests set created_at = requested_on;
alter table public.correction_requests alter column created_at set default now(), alter column created_at set not null;

revoke insert on public.observations, public.correction_requests from authenticated;
grant insert (student_id, author_id, category, note, noted_on) on public.observations to authenticated;
grant insert (student_id, record, problem, decides, requested_by, requested_on) on public.correction_requests to authenticated;
grant delete on public.observations, public.correction_requests to authenticated;
create policy "Mentors undo a new observation" on public.observations for delete to authenticated using (
  author_id = (select private.my_person_id()) and created_at > now() - interval '15 minutes'
);
create policy "Mentors undo a new correction request" on public.correction_requests for delete to authenticated using (
  requested_by = (select private.my_person_id()) and status = 'waiting' and created_at > now() - interval '15 minutes'
);

-- Classes are stored one by one for the last 30 days. Earlier classes of this term are kept as totals,
-- so hundreds of demo copies still fit in a free database. "absent" includes the classes with leave applied.
alter table public.students add column term_before jsonb;

-- Made-up sample data that matches the Figma screens, for the institute's own data and every demo copy.
update public.students s set term_before = jsonb_build_object('held', 66, 'absent', v.absent, 'leave', v.leave)
from (select id, n, case n when 1042 then 3 when 1031 then 1 else n % 5 end as absent,
        case n when 1042 then 2 when 1031 then 0 else least(n % 3, n % 5) end as leave
      from (select id, substr(code, 3)::int as n from public.students) x) v
where v.id = s.id and s.joined_on < '2025-11-16';

-- 12 classes from 17 to 29 November. With December this makes 30 classes.
insert into public.attendance (student_id, class_date, class_no, status, updated_at)
select s.id, d::date, 1,
  case
    when n = 1042 then case when d::date = '2025-11-24' then 'absent' else 'present' end
    when n = 1031 then case when d::date = '2025-11-19' then 'absent' else 'present' end
    when (n * 7 + extract(day from d)::int * 3) % 29 = 0 then 'absent'
    when (n * 7 + extract(day from d)::int * 3) % 29 = 1 and n % 2 = 0 then 'leave'
    else 'present' end,
  (d::date + case when n = 1042 then time '17:03' when n = 1031 then time '17:01' else time '17:05' end) at time zone 'Asia/Kolkata'
from (select id, joined_on, substr(code, 3)::int as n from public.students) s
cross join generate_series(timestamp '2025-11-17', timestamp '2025-11-29', interval '1 day') d
where extract(isodow from d) <> 7 and s.joined_on <= d::date;

update public.attendance a set updated_at = v.at
from (values
  ('ST1042', date '2025-12-11', timestamptz '2025-12-11 17:10+05:30'),
  ('ST1042', date '2025-12-10', timestamptz '2025-12-10 17:02+05:30'),
  ('ST1031', date '2025-12-05', timestamptz '2025-12-05 17:04+05:30')
) v (code, day, at), public.students s
where s.code = v.code and a.student_id = s.id and a.class_date = v.day;

-- Two Unit Tests and one Mock Test for NEET A.
insert into public.tests (name, type, batch_id, held_on, max_score, entered_count, expected_count, absent_count, owner_label, owner_id, updated_on)
select t.name, t.type, b.id, t.day, t.max, 42, 42, 0, t.owner,
  (select p.id from public.people p where p.full_name = t.person and p.demo_id is not distinct from b.demo_id), t.day
from (values
  ('Chemistry Unit Test 02', 'unit', date '2025-11-28', 100, 'Chemistry teacher', 'Ravi'),
  ('Physics Unit Test 02', 'unit', date '2025-11-21', 100, 'Physics teacher', 'Anil'),
  ('Mock Test 01', 'mock', date '2025-11-30', 720, 'Subject teachers', null)
) t (name, type, day, max, owner, person)
cross join public.batches b where b.name = 'NEET A';

insert into public.results (test_id, student_id, status, score, entered_by, updated_on)
select t.id, s.id, 'entered',
  case
    when n = 1042 then case t.name when 'Mock Test 01' then 398 when 'Physics Unit Test 02' then 55 else 64 end
    when n = 1031 then case t.name when 'Mock Test 01' then 440 when 'Physics Unit Test 02' then 68 else 74 end
    when t.type = 'mock' then w.score - 4 - n % 13
    else round(w.score / 7.2) + (n * 3 + extract(day from t.held_on)::int) % 11 - 4 end,
  coalesce(p.full_name, 'Subject teachers'), t.held_on
from public.tests t
join public.batches b on b.id = t.batch_id and b.name = 'NEET A'
join (select id, batch_id, substr(code, 3)::int as n from public.students) s on s.batch_id = b.id
join public.tests five on five.batch_id = b.id and five.name = 'Weekly Test 05'
join public.results w on w.test_id = five.id and w.student_id = s.id
left join public.people p on p.id = t.owner_id
where t.name in ('Chemistry Unit Test 02', 'Physics Unit Test 02', 'Mock Test 01');

-- Marks by subject and accuracy for every entered result that had none. Subjects always add up to the total.
update public.results r
set accuracy = coalesce(r.accuracy, case
      when t.type = 'mock' and n = 1042 then 65 when t.type = 'mock' and n = 1031 then 72
      when t.type = 'unit' then least(r.score + case n when 1031 then 0 else 2 end, 98)
      when t.type = 'dpp' then r.score * 2
      else round(100.0 * r.score / t.max_score) + 11 end),
    subject_scores = coalesce(r.subject_scores, case
      when t.type = 'mock' and n = 1042 then '{"Physics": 88, "Chemistry": 102, "Biology": 208}'::jsonb
      when t.type = 'mock' and n = 1031 then '{"Physics": 105, "Chemistry": 118, "Biology": 217}'::jsonb
      when t.type = 'unit' then jsonb_build_object(split_part(t.name, ' ', 1), r.score)
      when t.type = 'dpp' then null
      when b.exam = 'JEE' then jsonb_build_object('Physics', v.p, 'Chemistry', v.c, 'Maths', r.score - v.p - v.c)
      else jsonb_build_object('Physics', v.p, 'Chemistry', v.c, 'Biology', r.score - v.p - v.c) end)
from public.tests t
join public.batches b on b.id = t.batch_id
join (select id, batch_id, substr(code, 3)::int as n from public.students) s on s.batch_id = b.id
cross join lateral (select (s.n * 3 + extract(day from t.held_on)::int) % 13 - 6 as shift) k
join public.results own on own.test_id = t.id and own.student_id = s.id
cross join lateral (select
  case when b.exam = 'JEE' then round(own.score / 3.0) else round(own.score * 0.23) end::int + k.shift as p,
  case when s.n = 1048 then 102 when b.exam = 'JEE' then round(own.score / 3.0)::int - k.shift / 2
    else round(own.score * 0.255)::int - k.shift / 2 end as c) v
where r.test_id = t.id and r.student_id = s.id and r.status = 'entered';
