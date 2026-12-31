-- Acedra mentor workspace: tables, rules and access. Sample data only.
create schema if not exists private;

create table public.app_info (
  id int primary key default 1 check (id = 1),
  institute_name text not null,
  sample_today date not null,
  data_updated_at timestamptz not null,
  parent_update_weeks int not null default 3 check (parent_update_weeks between 2 and 4)
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null,
  role text not null check (role in ('mentor', 'teacher', 'admin')),
  subject text
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  exam text not null check (exam in ('NEET', 'JEE'))
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  full_name text not null,
  roll_no int not null,
  batch_id uuid not null references public.batches (id),
  joined_on date
);
create index on public.students (batch_id);

create table public.mentor_assignments (
  mentor_id uuid not null references public.people (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  primary key (mentor_id, student_id)
);
create index on public.mentor_assignments (student_id);

create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  full_name text not null,
  relation text not null,
  phone_masked text not null,
  verified boolean not null default false
);
create index on public.guardians (student_id);

-- One row per class held. Entered by class teachers.
create table public.attendance (
  student_id uuid not null references public.students (id) on delete cascade,
  class_date date not null,
  class_no int not null default 1,
  status text not null check (status in ('present', 'absent', 'leave')),
  entered_by text not null default 'Class teacher',
  updated_at timestamptz not null,
  primary key (student_id, class_date, class_no)
);

create table public.tests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('weekly', 'unit', 'mock', 'dpp')),
  batch_id uuid not null references public.batches (id),
  held_on date not null,
  max_score int not null check (max_score > 0),
  entered_count int not null check (entered_count >= 0),
  expected_count int not null check (expected_count >= entered_count),
  absent_count int not null default 0,
  owner_label text not null,
  owner_id uuid references public.people (id),
  updated_on date,
  unique (name, batch_id)
);
create index on public.tests (batch_id);
create index on public.tests (owner_id);

-- A pending or missed result has no number, so it can never be shown as 0.
create table public.results (
  test_id uuid not null references public.tests (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  status text not null check (status in ('entered', 'pending', 'missed')),
  score int check (score >= 0),
  subject_scores jsonb,
  accuracy int check (accuracy between 0 and 100),
  entered_by text,
  updated_on date,
  primary key (test_id, student_id),
  constraint only_entered_results_have_a_score check ((status = 'entered') = (score is not null))
);
create index on public.results (student_id);

create table public.observations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  author_id uuid not null references public.people (id),
  category text not null check (category in ('academic', 'behaviour', 'well_being')),
  note text not null check (length(trim(note)) > 0),
  noted_on date not null,
  created_at timestamptz not null default now()
);
create index on public.observations (student_id);
create index on public.observations (author_id);

create table public.review_items (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  reason text not null,
  source text not null,
  source_date date not null,
  decision text check (decision in ('attention_needed', 'no_action_now', 'more_info_needed')),
  decided_on date,
  constraint a_decision_has_a_date check ((decision is null) = (decided_on is null))
);
create index on public.review_items (student_id);

-- A follow-up is about one student or one test.
create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students (id) on delete cascade,
  test_id uuid references public.tests (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  type text not null check (type in ('review', 'support', 'parent_concern', 'results', 'other')),
  origin text,
  owner_id uuid not null references public.people (id),
  created_by uuid not null references public.people (id),
  due_on date not null,
  status text not null default 'open' check (status in ('open', 'completed', 'cancelled')),
  close_outcome text check (close_outcome in ('resolved', 'partly_resolved', 'not_resolved', 'no_longer_needed')),
  close_note text,
  closed_on date,
  created_at timestamptz not null default now(),
  constraint about_a_student_or_a_test check (num_nonnulls(student_id, test_id) = 1),
  constraint closing_needs_a_note check (
    (status = 'open' and closed_on is null and close_note is null and close_outcome is null)
    or (status <> 'open' and closed_on is not null and close_outcome is not null
        and length(trim(coalesce(close_note, ''))) > 0)
  )
);
create index on public.follow_ups (student_id);
create index on public.follow_ups (test_id);
create index on public.follow_ups (owner_id);
create index on public.follow_ups (created_by);

create table public.parent_contacts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  relation text not null,
  channel text not null check (channel in ('phone', 'whatsapp', 'meeting')),
  outcome text not null check (outcome in ('spoke', 'not_reached', 'concern_raised')),
  note text not null check (length(trim(note)) > 0),
  contacted_on date not null,
  recorded_by uuid not null references public.people (id),
  created_at timestamptz not null default now()
);
create index on public.parent_contacts (student_id, contacted_on desc);
create index on public.parent_contacts (recorded_by);

create table public.correction_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  record text not null,
  problem text not null check (length(trim(problem)) > 0),
  decides text not null,
  requested_by uuid not null references public.people (id),
  requested_on date not null,
  status text not null default 'waiting' check (status in ('waiting', 'accepted', 'rejected')),
  decision_note text
);
create index on public.correction_requests (student_id);
create index on public.correction_requests (requested_by);

-- Who is signed in, and which students are theirs.
create function private.my_person_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.people where auth_user_id = (select auth.uid())
$$;

create function private.my_student_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select a.student_id
  from public.mentor_assignments a
  join public.people p on p.id = a.mentor_id
  where p.auth_user_id = (select auth.uid()) and p.role = 'mentor'
$$;

create function private.my_batch_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct s.batch_id from public.students s
  where s.id in (select private.my_student_ids())
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

-- Nothing is open by default.
revoke all on all tables in schema public from anon, authenticated;
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

grant select on public.app_info to anon, authenticated;
grant select on public.people, public.batches, public.students, public.mentor_assignments,
  public.guardians, public.attendance, public.tests, public.results, public.observations,
  public.review_items, public.follow_ups, public.parent_contacts, public.correction_requests to authenticated;
grant insert on public.observations, public.follow_ups, public.parent_contacts, public.correction_requests to authenticated;
grant update (status, close_outcome, close_note, closed_on, due_on) on public.follow_ups to authenticated;
grant update (decision, decided_on) on public.review_items to authenticated;

create policy "Anyone can read the sample day" on public.app_info for select to anon, authenticated using (true);
create policy "Staff can read staff names" on public.people for select to authenticated
  using ((select private.my_person_id()) is not null);
create policy "Mentors read their batches" on public.batches for select to authenticated
  using (id in (select private.my_batch_ids()));
create policy "Mentors read their students" on public.students for select to authenticated
  using (id in (select private.my_student_ids()));
create policy "Mentors read their assignments" on public.mentor_assignments for select to authenticated
  using (mentor_id = (select private.my_person_id()));
create policy "Mentors read their guardians" on public.guardians for select to authenticated
  using (student_id in (select private.my_student_ids()));
create policy "Mentors read their attendance" on public.attendance for select to authenticated
  using (student_id in (select private.my_student_ids()));
create policy "Mentors read tests of their batches" on public.tests for select to authenticated
  using (batch_id in (select private.my_batch_ids()));
create policy "Mentors read their results" on public.results for select to authenticated
  using (student_id in (select private.my_student_ids()));

create policy "Mentors read observations" on public.observations for select to authenticated
  using (student_id in (select private.my_student_ids()));
create policy "Mentors add their own observations" on public.observations for insert to authenticated
  with check (student_id in (select private.my_student_ids()) and author_id = (select private.my_person_id()));

create policy "Mentors read review items" on public.review_items for select to authenticated
  using (student_id in (select private.my_student_ids()));
create policy "Mentors save a review decision" on public.review_items for update to authenticated
  using (student_id in (select private.my_student_ids()))
  with check (student_id in (select private.my_student_ids()));

create policy "Mentors read follow-ups" on public.follow_ups for select to authenticated
  using (student_id in (select private.my_student_ids())
    or (test_id is not null and created_by = (select private.my_person_id())));
create policy "Mentors add follow-ups" on public.follow_ups for insert to authenticated
  with check (created_by = (select private.my_person_id()) and status = 'open'
    and (student_id in (select private.my_student_ids())
      or test_id in (select t.id from public.tests t where t.batch_id in (select private.my_batch_ids()))));
create policy "Mentors update follow-ups" on public.follow_ups for update to authenticated
  using (student_id in (select private.my_student_ids())
    or (test_id is not null and created_by = (select private.my_person_id())))
  with check (student_id in (select private.my_student_ids())
    or (test_id is not null and created_by = (select private.my_person_id())));

create policy "Mentors read parent contacts" on public.parent_contacts for select to authenticated
  using (student_id in (select private.my_student_ids()));
create policy "Mentors log parent contacts" on public.parent_contacts for insert to authenticated
  with check (student_id in (select private.my_student_ids()) and recorded_by = (select private.my_person_id()));

create policy "Mentors read correction requests" on public.correction_requests for select to authenticated
  using (student_id in (select private.my_student_ids()));
create policy "Mentors ask for a correction" on public.correction_requests for insert to authenticated
  with check (student_id in (select private.my_student_ids())
    and requested_by = (select private.my_person_id()) and status = 'waiting' and decision_note is null);
