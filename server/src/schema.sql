-- Kuhu's tables. The rules that must never be broken are written here, so that
-- even a mistake in our code cannot break them.

create table if not exists offices (
  id    serial primary key,
  name  text not null unique
);

create table if not exists people (
  id         serial primary key,
  login      text not null unique,
  name       text not null,
  role       text not null,
  office_id  int references offices (id),
  password   text not null
);

-- Written apart from the table, so that a database from before we had teachers learns them too.
alter table people drop constraint if exists people_role_check;
alter table people add constraint people_role_check check (role in ('student', 'teacher', 'writer', 'approver', 'admin'));
alter table people drop constraint if exists people_check;
alter table people add constraint people_check check (role in ('student', 'teacher', 'admin') or office_id is not null);

-- We keep only a scrambled copy of each sign-in token, never the token itself.
create table if not exists sessions (
  token_hash  text primary key,
  person_id   int not null references people (id) on delete cascade,
  expires_at  timestamptz not null
);

create table if not exists notices (
  id               serial primary key,
  code             text not null unique,
  tones            text not null,
  office_id        int not null references offices (id),
  -- Sent by the form. Pressing Send twice carries the same id, so it makes one notice.
  request_id       uuid not null unique,
  -- Empty until the first version is approved. Students cannot see it before that.
  live_version     int,
  withdrawn_at     timestamptz,
  withdrawn_by     int references people (id),
  withdraw_reason  text,
  created_at       timestamptz not null default now(),
  check ((withdrawn_at is null) = (withdraw_reason is null)),
  check ((withdrawn_at is null) = (withdrawn_by is null))
);

-- Every version is kept, so students can see what changed.
create table if not exists versions (
  notice_id   int not null references notices (id) on delete cascade,
  number      int not null,
  text        jsonb not null,
  state       text not null default 'waiting' check (state in ('waiting', 'approved', 'sent_back')),
  written_by  int not null references people (id),
  decided_by  int references people (id),
  decided_at  timestamptz,
  note        text,
  created_at  timestamptz not null default now(),
  primary key (notice_id, number),
  -- Nobody can approve their own words. One stolen account is not enough to publish.
  check (decided_by <> written_by),
  check ((state = 'waiting') = (decided_by is null)),
  check ((decided_by is null) = (decided_at is null))
);

-- Only one version can wait at a time, even if two people press Send together.
create unique index if not exists one_waiting_version on versions (notice_id) where state = 'waiting';

-- Messages that no office has posted, and that students asked about.
create table if not exists questions (
  id           serial primary key,
  office_id    int not null references offices (id),
  message      text not null,
  -- Made from the words without greetings. The same message from many people is one question.
  fingerprint  text not null unique,
  -- An office can say no by itself (denied), or close a joke (dismissed). There is no "yes" here on
  -- purpose: for that it has to post a notice, and a notice needs two people.
  decision     text check (decision in ('denied', 'dismissed')),
  decided_by   int references people (id),
  decided_at   timestamptz,
  passed_by    int references people (id),
  notice_id    int references notices (id),
  created_at   timestamptz not null default now(),
  check ((decision is null) = (decided_by is null)),
  check ((decision is null) = (decided_at is null))
);

-- Who asked. We know phones only by a scrambled random number, never by name.
create table if not exists question_phones (
  question_id  int not null references questions (id) on delete cascade,
  phone        text not null,
  asked_at     timestamptz not null default now(),
  primary key (question_id, phone)
);
-- What this phone pasted. Only this phone sees it again, because people write their names into messages.
alter table question_phones add column if not exists message text;
create index if not exists questions_of_a_phone on question_phones (phone, asked_at);

-- The live version has to be a version that exists.
do $$ begin
  alter table notices add constraint live_version_exists
    foreign key (id, live_version) references versions (notice_id, number);
exception when duplicate_object then null;
end $$;

-- Who did what, and when.
create table if not exists log (
  id         serial primary key,
  notice_id  int not null references notices (id) on delete cascade,
  person_id  int not null references people (id),
  action     text not null,
  detail     text,
  at         timestamptz not null default now()
);

create index if not exists log_by_notice on log (notice_id, id);
create index if not exists notices_by_office on notices (office_id, id desc);

-- ---------- Attendance: who was in the room ----------

create table if not exists classes (
  id          serial primary key,
  name        text not null unique,
  teacher_id  int not null references people (id)
);

create table if not exists class_students (
  class_id   int not null references classes (id) on delete cascade,
  person_id  int not null references people (id) on delete cascade,
  roll       text not null,
  primary key (class_id, person_id),
  unique (class_id, roll)
);

-- One round of attendance: a class, on one day.
create table if not exists rounds (
  id          serial primary key,
  class_id    int not null references classes (id) on delete cascade,
  started_by  int not null references people (id),
  started_at  timestamptz not null default now(),
  -- Chirps can be played until this moment.
  open_until  timestamptz not null,
  -- How many people the teacher counted in the room.
  heads       int check (heads between 0 and 2000)
);
create index if not exists rounds_by_class on rounds (class_id, id desc);

-- Every chirp has its own code. Its age decides if it still counts.
create table if not exists round_chirps (
  round_id   int not null references rounds (id) on delete cascade,
  number     int not null,
  code       text not null unique,
  played_at  timestamptz not null default now(),
  primary key (round_id, number)
);

-- The student that a phone counts for. One phone cannot count for two students in a round.
-- We keep only a scrambled copy of the phone's own number.
create table if not exists round_phones (
  round_id   int not null references rounds (id) on delete cascade,
  phone      text not null,
  person_id  int not null references people (id),
  primary key (round_id, phone)
);
create index if not exists round_phones_by_person on round_phones (person_id, round_id);

-- Which student heard which chirp. Hearing the same chirp twice still counts once.
create table if not exists round_heard (
  round_id   int not null,
  number     int not null,
  person_id  int not null references people (id),
  heard_at   timestamptz not null default now(),
  primary key (round_id, number, person_id),
  foreign key (round_id, number) references round_chirps (round_id, number) on delete cascade
);

-- Students whose phone is listening. The teacher sees who is trying, also when a phone hears nothing.
create table if not exists round_listeners (
  round_id   int not null references rounds (id) on delete cascade,
  person_id  int not null references people (id),
  last_seen  timestamptz not null default now(),
  primary key (round_id, person_id)
);

-- What the teacher decided by hand. The newest line counts, and the older ones are kept.
create table if not exists round_fixes (
  id         serial primary key,
  round_id   int not null references rounds (id) on delete cascade,
  person_id  int not null references people (id),
  present    boolean not null,
  fixed_by   int not null references people (id),
  fixed_at   timestamptz not null default now()
);
create index if not exists round_fixes_by_round on round_fixes (round_id, person_id, id desc);

-- ---------- Quizzes that only open in airplane mode ----------

create table if not exists quizzes (
  id          serial primary key,
  class_id    int not null references classes (id) on delete cascade,
  title       text not null,
  minutes     int not null check (minutes between 1 and 60),
  -- With the right answers. They stay here until the quiz is closed.
  questions   jsonb not null,
  -- The same questions without the right answers, locked with the code. Phones get this before the quiz.
  locked      jsonb not null,
  -- The chirp plays it. Nobody gets it before opened_at, not even the teacher.
  code        text not null,
  made_by     int not null references people (id),
  -- Sent by the form. Pressing Save twice carries the same id, so it makes one quiz.
  request_id  uuid not null unique,
  made_at     timestamptz not null default now(),
  opened_at   timestamptz,
  closed_at   timestamptz check (closed_at >= opened_at)
);
create index if not exists quizzes_by_class on quizzes (class_id, id desc);

-- One student's quiz on one phone. A teacher can drop a sheet, so that the student can start again. We keep it.
create table if not exists quiz_sheets (
  id              serial primary key,
  quiz_id         int not null references quizzes (id) on delete cascade,
  person_id       int not null references people (id),
  -- Only a scrambled copy of the phone's own number, and of the ticket that proves whose answers these are.
  phone           text not null,
  ticket          text not null unique,
  got_at          timestamptz not null default now(),
  got_again_at    timestamptz,
  last_seen       timestamptz not null default now(),
  -- When the phone reached us although its questions were open.
  caught_at       timestamptz,
  answers         jsonb,
  typed           boolean not null default false,
  online_seconds  int not null default 0,
  away_seconds    int not null default 0,
  handed_in_at    timestamptz,
  dropped_at      timestamptz,
  dropped_by      int references people (id)
);
-- One sheet for a student, and one for a phone. So nobody opens the questions on two phones, or for two people.
create unique index if not exists quiz_sheets_one_per_person on quiz_sheets (quiz_id, person_id) where dropped_at is null;
create unique index if not exists quiz_sheets_one_per_phone on quiz_sheets (quiz_id, phone) where dropped_at is null;
