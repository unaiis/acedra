-- Made-up people and numbers that match the Figma screens. No real student or parent data.
insert into public.app_info (institute_name, sample_today, data_updated_at)
values ('Sample Institute', '2025-12-15', '2025-12-15 09:10+05:30');

insert into public.people (full_name, role, subject) values
  ('Sheron', 'mentor', null), ('Asha', 'mentor', null),
  ('Anil', 'teacher', 'Physics'), ('Ravi', 'teacher', 'Chemistry');

insert into public.batches (name, exam) values ('NEET A', 'NEET'), ('NEET B', 'NEET'), ('JEE A', 'JEE');

-- code number, name, batch, latest weekly score (null = missed), mentor, last contact, channel, absent dates
create temporary table seed (n int, name text, batch text, score int, mentor text, contacted date, channel text, absent date[]);
insert into seed values
  (1117,'Amal K','NEET A',468,'Sheron','2025-12-04','phone','{}'),
  (1077,'Arjun P','NEET A',388,'Sheron','2025-12-10','phone','{2025-12-05,2025-12-09}'),
  (1118,'Bhavya M','NEET A',391,'Sheron','2025-12-06','whatsapp','{2025-12-09}'),
  (1119,'Deepa R','NEET A',502,'Sheron','2025-12-03','phone','{}'),
  (1120,'Faris S','NEET A',436,'Sheron','2025-12-08','phone','{}'),
  (1121,'Gokul P','NEET A',377,'Sheron','2025-12-09','whatsapp','{2025-12-05}'),
  (1122,'Hiba N','NEET A',489,'Sheron','2025-12-02','phone','{}'),
  (1123,'Irfan M','NEET A',423,'Sheron','2025-12-05','phone','{2025-12-12}'),
  (1124,'Jithin V','NEET A',405,'Sheron','2025-12-11','whatsapp','{}'),
  (1125,'Kavya P','NEET A',511,'Sheron','2025-12-01','phone','{}'),
  (1126,'Leena T','NEET A',448,'Sheron','2025-12-07','phone','{}'),
  (1127,'Manu A','NEET A',396,'Sheron','2025-12-09','phone','{2025-12-06}'),
  (1082,'Nihal S','NEET A',372,'Sheron','2025-12-03','phone','{2025-12-08}'),
  (1090,'Nived R','NEET A',401,'Sheron','2025-11-28','phone','{2025-12-06,2025-12-11}'),
  (1042,'Safran Ali','NEET A',412,'Sheron','2025-12-02','phone','{2025-12-10,2025-12-11,2025-12-12}'),
  (1031,'Sona N','NEET A',455,'Sheron','2025-11-23','whatsapp','{2025-12-05}'),
  (1109,'Anu S','NEET B',442,'Sheron','2025-12-04','phone','{}'),
  (1110,'Bibin N','NEET B',397,'Sheron','2025-12-06','phone','{2025-12-09}'),
  (1111,'Chitra P','NEET B',476,'Sheron','2025-12-02','whatsapp','{}'),
  (1095,'Diya M','NEET B',468,'Sheron',null,null,'{}'),
  (1048,'Fathima K','NEET B',436,'Sheron','2025-11-29','whatsapp','{}'),
  (1112,'Hari S','NEET B',419,'Sheron','2025-12-08','phone','{}'),
  (1113,'Jasna R','NEET B',488,'Sheron','2025-12-05','phone','{}'),
  (1114,'Kiran T','NEET B',384,'Sheron','2025-12-10','phone','{2025-12-05}'),
  (1056,'Meera K','NEET B',null,'Sheron','2025-11-29','phone','{2025-12-13}'),
  (1115,'Priya V','NEET B',459,'Sheron','2025-12-03','whatsapp','{}'),
  (1101,'Abin B','JEE A',162,'Sheron','2025-12-04','phone','{}'),
  (1063,'Aditya R','JEE A',148,'Sheron','2025-11-27','phone','{2025-12-06,2025-12-11}'),
  (1102,'Dev N','JEE A',171,'Sheron','2025-12-07','phone','{}'),
  (1103,'Ebin M','JEE A',155,'Sheron','2025-12-09','whatsapp','{2025-12-12}'),
  (1104,'Haris K','JEE A',198,'Sheron','2025-12-02','phone','{}'),
  (1105,'Neha V','JEE A',187,'Sheron','2025-12-05','phone','{}'),
  (1019,'Rahul M','JEE A',176,'Sheron','2025-12-05','whatsapp','{2025-12-09}'),
  (1106,'Riya S','JEE A',181,'Sheron','2025-12-06','phone','{}'),
  (1107,'Sanju J','JEE A',139,'Sheron','2025-12-10','phone','{2025-12-05}'),
  (1108,'Varun T','JEE A',166,'Sheron','2025-12-03','phone','{}'),
  -- These three belong to the second mentor. They exist to prove that Sheron cannot see them.
  (1201,'Tara J','NEET A',430,'Asha','2025-12-05','phone','{}'),
  (1202,'Vivek D','NEET A',415,'Asha','2025-12-06','phone','{}'),
  (1203,'Zoya H','NEET A',462,'Asha','2025-12-04','whatsapp','{}');

insert into public.students (code, full_name, roll_no, batch_id, joined_on)
select 'ST' || s.n, s.name, s.n - 1000, b.id, case when s.n = 1095 then date '2025-12-01' else date '2025-06-02' end
from seed s join public.batches b on b.name = s.batch;

insert into public.mentor_assignments
select p.id, st.id from seed s
join public.people p on p.full_name = s.mentor and p.role = 'mentor'
join public.students st on st.code = 'ST' || s.n;

insert into public.guardians (student_id, full_name, relation, phone_masked, verified)
select st.id, coalesce(g.name, 'Mother of ' || s.name), coalesce(g.relation, 'Mother'),
  coalesce(g.phone, '+91 9' || (s.n % 9) || '••• ••' || (100 + (s.n * 7) % 900)), true
from seed s join public.students st on st.code = 'ST' || s.n
left join (values
  (1042,'Ali K','Father','+91 98••• ••210'), (1031,'Nisha N','Mother','+91 97••• ••482'),
  (1095,'Salim M','Father',null), (1063,'Reena R','Mother',null), (1090,'Ravi R','Father',null),
  (1056,'Latha K','Mother',null), (1048,'Rasiya K','Mother',null), (1077,'Father of Arjun P','Father',null)
) g (n, name, relation, phone) on g.n = s.n;

-- 18 classes from 1 to 15 December: no Sunday classes, two classes on five days.
insert into public.attendance (student_id, class_date, class_no, status, updated_at)
select st.id, d::date, c, case when d::date = any (s.absent) then 'absent' else 'present' end,
  case when d::date = '2025-12-15' then timestamptz '2025-12-15 09:10+05:30'
       else (d::date + time '17:05') at time zone 'Asia/Kolkata' end
from seed s join public.students st on st.code = 'ST' || s.n
cross join generate_series(timestamp '2025-12-01', timestamp '2025-12-15', interval '1 day') d
cross join generate_series(1, 2) c
where extract(isodow from d) <> 7
  and (c = 1 or d::date in ('2025-12-01', '2025-12-02', '2025-12-03', '2025-12-04', '2025-12-15'));

insert into public.tests (name, type, batch_id, held_on, max_score, entered_count, expected_count, absent_count, owner_label, owner_id, updated_on)
select t.name, t.type, b.id, t.held_on::date, t.max_score, t.entered, t.expected, t.absent, t.owner,
  (select id from public.people where full_name = t.person), t.updated::date
from (values
  ('Weekly Test 05','weekly','NEET A','2025-12-13',720,42,42,0,'Subject teachers',null,'2025-12-13'),
  ('Weekly Test 05','weekly','NEET B','2025-12-13',720,39,39,1,'Subject teachers',null,'2025-12-13'),
  ('Weekly Test 05','weekly','JEE A','2025-12-13',300,42,42,0,'Subject teachers',null,'2025-12-13'),
  ('Physics Unit Test 03','unit','JEE A','2025-12-12',100,18,42,0,'Physics teacher','Anil','2025-12-12'),
  ('Physics Unit Test 02','unit','JEE A','2025-11-21',100,42,42,0,'Physics teacher','Anil','2025-11-21'),
  ('Physics Unit Test 01','unit','JEE A','2025-10-31',100,42,42,0,'Physics teacher','Anil','2025-10-31'),
  ('Mock Test 02','mock','NEET B','2025-12-10',720,0,40,0,'Subject teachers',null,null),
  ('DPP 14','dpp','NEET B','2025-12-09',50,40,40,0,'Subject teachers',null,'2025-12-09'),
  ('Weekly Test 04','weekly','NEET A','2025-12-06',720,42,42,0,'Subject teachers',null,'2025-12-06'),
  ('Weekly Test 03','weekly','NEET A','2025-11-29',720,42,42,0,'Subject teachers',null,'2025-11-29'),
  ('Weekly Test 02','weekly','NEET A','2025-11-22',720,42,42,0,'Subject teachers',null,'2025-11-22')
) t (name, type, batch, held_on, max_score, entered, expected, absent, owner, person, updated)
join public.batches b on b.name = t.batch;

insert into public.results (test_id, student_id, status, score, entered_by, updated_on)
select t.id, st.id,
  case when v.score is not null then 'entered' when t.name = 'Weekly Test 05' then 'missed' else 'pending' end,
  v.score, case when v.score is not null then coalesce(p.full_name, 'Subject teachers') end,
  case when v.score is not null then t.updated_on end
from public.tests t
join public.batches b on b.id = t.batch_id
join seed s on s.batch = b.name
join public.students st on st.code = 'ST' || s.n
left join public.people p on p.id = t.owner_id
cross join lateral (select case
  when t.name = 'Weekly Test 05' then s.score
  when t.name = 'Mock Test 02' then null
  when t.name = 'DPP 14' then 28 + (s.n * 5) % 19
  when t.name = 'Physics Unit Test 03' then
    (case s.n when 1063 then 62 when 1102 then 58 when 1104 then 71 when 1105 then 66 when 1107 then 49 end)
  when t.name = 'Physics Unit Test 02' then case s.n when 1063 then 68 else 50 + (s.n * 7) % 27 end
  when t.name = 'Physics Unit Test 01' then case s.n when 1063 then 74 else 50 + (s.n * 11) % 27 end
  when s.n = 1042 then case t.name when 'Weekly Test 04' then 409 when 'Weekly Test 03' then 418 else 405 end
  when s.n = 1031 then case t.name when 'Weekly Test 04' then 446 when 'Weekly Test 03' then 433 else 421 end
  else s.score + (s.n * 7 + extract(day from t.held_on)::int * 5) % 23 - 11
end as score) v;

update public.results r
set subject_scores = jsonb_build_object('Physics', v.p, 'Chemistry', v.c, 'Biology', v.b), accuracy = v.a
from (values
  (1042,'Weekly Test 05',92,108,212,68), (1042,'Weekly Test 04',96,101,212,67),
  (1042,'Weekly Test 03',90,112,216,70), (1042,'Weekly Test 02',94,104,207,66),
  (1031,'Weekly Test 05',110,121,224,74), (1031,'Weekly Test 04',108,118,220,72),
  (1031,'Weekly Test 03',106,114,213,70), (1031,'Weekly Test 02',104,110,207,69)
) v (n, test, p, c, b, a), public.tests t, public.students st
where t.name = v.test and st.code = 'ST' || v.n and r.test_id = t.id and r.student_id = st.id;

insert into public.observations (student_id, author_id, category, note, noted_on)
select st.id, (select id from public.people where full_name = 'Sheron'), v.category, v.note, v.day::date
from (values
  (1042,'well_being','Looked tired in morning classes. Says he studies late at night.','2025-12-10'),
  (1042,'academic','Asked for extra practice in Organic Chemistry.','2025-11-28'),
  (1042,'behaviour','Took part actively in the Physics doubt session.','2025-11-14'),
  (1031,'academic','Asked for extra practice in Organic Chemistry.','2025-12-08'),
  (1031,'academic','Explained a Biology topic clearly to the group.','2025-11-20'),
  (1031,'behaviour','On time and prepared all week.','2025-11-10'),
  (1095,'behaviour','Quieter in class this week.','2025-12-11')
) v (n, category, note, day) join public.students st on st.code = 'ST' || v.n;

insert into public.review_items (student_id, reason, source, source_date)
select st.id, v.reason, v.source, v.day::date from (values
  (1042,'3 absences in the last 7 days','Attendance','2025-12-15'),
  (1063,'Physics down in last 3 Unit Tests','Results','2025-12-13'),
  (1048,'Raised a concern about Chemistry','Told to you','2025-12-12'),
  (1082,'Good in practice, low in Weekly Tests','Results','2025-12-13'),
  (1095,'Quieter in class this week','Your observation','2025-12-11')
) v (n, reason, source, day) join public.students st on st.code = 'ST' || v.n;

insert into public.follow_ups (student_id, title, type, origin, owner_id, created_by, due_on, status, close_outcome, close_note, closed_on)
select st.id, v.title, v.type, v.origin, o.id, m.id, v.due::date, v.status, v.outcome, v.note, v.closed::date
from (values
  (1077,'Call parent about Mock Test 02','parent_concern','Concern raised by parent, 10 Dec','Sheron','2025-12-14','open',null,null,null),
  (1042,'Talk about absences','review','From review list, 15 Dec','Sheron','2025-12-17','open',null,null,null),
  (1019,'Doubt session: Physics, Electrostatics','support','Agreed in person, 12 Dec','Anil','2025-12-18','open',null,null,null),
  (1056,'Make-up test: Chemistry','support','Missed Weekly Test 05','Ravi','2025-12-19','open',null,null,null),
  (1042,'Ask about Physics practice plan','support',null,'Anil','2025-11-28','completed','resolved','Plan agreed with Anil.','2025-11-28'),
  (1031,'Explain Weekly Test 02 marks','parent_concern',null,'Sheron','2025-11-23','completed','resolved','Mother confirmed.','2025-11-23')
) v (n, title, type, origin, owner, due, status, outcome, note, closed)
join public.students st on st.code = 'ST' || v.n
join public.people o on o.full_name = v.owner
join public.people m on m.full_name = 'Sheron';

insert into public.parent_contacts (student_id, relation, channel, outcome, note, contacted_on, recorded_by)
select st.id, g.relation, s.channel, case when s.n = 1077 then 'concern_raised' else 'spoke' end,
  case s.n when 1042 then 'Shared November attendance. Father asked about Physics practice.'
    when 1031 then 'Shared November attendance. Mother asked about Chemistry practice.'
    when 1077 then 'Father asked why the Mock Test 02 marks are not out yet.'
    else 'Shared November attendance and test results.' end,
  s.contacted, p.id
from seed s join public.students st on st.code = 'ST' || s.n
join public.guardians g on g.student_id = st.id
join public.people p on p.full_name = s.mentor
where s.contacted is not null
union all
select st.id, v.relation, v.channel, v.outcome, v.note, v.day::date, (select id from public.people where full_name = 'Sheron')
from (values
  (1042,'Father','whatsapp','spoke','Sent the Weekly Test 01 summary. Father confirmed receipt.','2025-11-11'),
  (1042,'Father','phone','not_reached','No answer. Follow-up set for 23 Oct.','2025-10-21'),
  (1031,'Mother','phone','spoke','Discussed Weekly Test results.','2025-11-02')
) v (n, relation, channel, outcome, note, day) join public.students st on st.code = 'ST' || v.n;

insert into public.correction_requests (student_id, record, problem, decides, requested_by, requested_on, status, decision_note)
select st.id, v.record, v.problem, v.decides, (select id from public.people where full_name = 'Sheron'), v.day::date, v.status, v.note
from (values
  (1048,'Weekly Test 05 · Chemistry','Says 112, shows 102','Ravi (Chemistry)','2025-12-13','waiting',null),
  (1082,'Attendance · 08 Dec','Says present, shows absent','Class teacher','2025-12-10','waiting',null),
  (1077,'Weekly Test 04 · Physics','Re-check requested','Anil (Physics)','2025-12-07','rejected','Matches answer sheet'),
  (1031,'Attendance · 02 Dec','Marked absent in error','Class teacher','2025-12-02','accepted','Corrected')
) v (n, record, problem, decides, day, status, note) join public.students st on st.code = 'ST' || v.n;

drop table seed;
