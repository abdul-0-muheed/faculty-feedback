-- Enable UUID extension
create extension if not exists "pgcrypto";

--------------------------------------------------
-- 1. CLASSES
--------------------------------------------------
create table classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamp default now()
);

--------------------------------------------------
-- 2. FACULTIES (NO DEPARTMENT)
--------------------------------------------------
create table faculties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamp default now()
);

--------------------------------------------------
-- 3. FACULTY_CLASSES (RELATION TABLE)
--------------------------------------------------
create table faculty_classes (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid references faculties(id) on delete cascade,
  class_id uuid references classes(id) on delete cascade,
  created_at timestamp default now(),
  unique (faculty_id, class_id)
);

--------------------------------------------------
-- 4. QUESTIONS (MCQ + TEXT SUPPORT)
--------------------------------------------------
create table questions (
  id uuid primary key default gen_random_uuid(),
  question_text text not null,
  type text check (type in ('mcq', 'text')) not null default 'mcq',
  active boolean default true,
  created_at timestamp default now()
);

--------------------------------------------------
-- 5. QUESTION OPTIONS (ONLY FOR MCQ)
--------------------------------------------------
create table question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid references questions(id) on delete cascade,
  option_text text not null,
  created_at timestamp default now()
);

--------------------------------------------------
-- 6. FEEDBACK SESSIONS (CORE CONTROL)
--------------------------------------------------
create table feedback_sessions (
  id uuid primary key default gen_random_uuid(),
  student_session_id text not null,
  class_id uuid references classes(id),
  faculty_id uuid references faculties(id),
  created_at timestamp default now(),

  -- Prevent duplicate submission per faculty
  unique (student_session_id, faculty_id)
);

--------------------------------------------------
-- 7. ANSWERS (MCQ + TEXT SUPPORT)
--------------------------------------------------
create table answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references feedback_sessions(id) on delete cascade,
  question_id uuid references questions(id),
  option_id uuid references question_options(id), -- for MCQ
  text_answer text, -- for TEXT questions
  created_at timestamp default now()
);

--------------------------------------------------
-- INDEXES (PERFORMANCE)
--------------------------------------------------
create index idx_sessions_student 
on feedback_sessions(student_session_id);

create index idx_sessions_faculty 
on feedback_sessions(faculty_id);

create index idx_answers_question 
on answers(question_id);

create index idx_answers_option 
on answers(option_id);

--------------------------------------------------
-- RLS (ROW LEVEL SECURITY)
--------------------------------------------------

-- Enable RLS
alter table feedback_sessions enable row level security;
alter table answers enable row level security;

--------------------------------------------------
-- STUDENT (ANON) PERMISSIONS
--------------------------------------------------

-- Allow insert into sessions
create policy "طلاب insert sessions"
on feedback_sessions
for insert
to anon
with check (true);

-- Allow insert into answers
create policy "طلاب insert answers"
on answers
for insert
to anon
with check (true);

--------------------------------------------------
-- ADMIN (AUTHENTICATED) FULL ACCESS
--------------------------------------------------

-- Enable RLS for all admin-managed tables
alter table classes enable row level security;
alter table faculties enable row level security;
alter table faculty_classes enable row level security;
alter table questions enable row level security;
alter table question_options enable row level security;

-- Admin policies
create policy "admin full access classes"
on classes for all to authenticated using (true) with check (true);

create policy "admin full access faculties"
on faculties for all to authenticated using (true) with check (true);

create policy "admin full access faculty_classes"
on faculty_classes for all to authenticated using (true) with check (true);

create policy "admin full access questions"
on questions for all to authenticated using (true) with check (true);

create policy "admin full access question_options"
on question_options for all to authenticated using (true) with check (true);

create policy "admin full access sessions"
on feedback_sessions for all to authenticated using (true) with check (true);

create policy "admin full access answers"
on answers for all to authenticated using (true) with check (true);

--------------------------------------------------
-- PUBLIC ONBOARDING ANON POLICIES
--------------------------------------------------
create policy "anon insert faculties" on faculties for insert to anon with check (true);
create policy "anon select classes" on classes for select to anon using (true);
create policy "anon insert faculty_classes" on faculty_classes for insert to anon with check (true);


--set again next -----

--------------------------------------------------
-- PUBLIC ONBOARDING ANON POLICIES
--------------------------------------------------
create policy "anon insert faculties" on faculties for insert to anon with check (true);
create policy "anon select classes" on classes for select to anon using (true);
create policy "anon insert faculty_classes" on faculty_classes for insert to anon with check (true);

----next update ------

ALTER TABLE classes ADD COLUMN IF NOT EXISTS year text DEFAULT '1st Year';
