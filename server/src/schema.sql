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
  role       text not null check (role in ('student', 'writer', 'approver', 'admin')),
  office_id  int references offices (id),
  password   text not null,
  check (role in ('student', 'admin') or office_id is not null)
);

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
