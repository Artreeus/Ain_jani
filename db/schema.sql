-- ব্যবহারকারীর লেখা ঘটনা বা উত্তর এখানে রাখার কোনো টেবিল নেই, ইচ্ছা করেই।

create table if not exists reviewers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists content_items (
  id text primary key,
  kind text not null check (kind in ('section', 'topic', 'fact', 'card')),
  position int not null,
  data jsonb not null,
  content_hash text not null,
  status text not null default 'draft' check (status in ('draft', 'approved', 'rejected')),
  reviewed_by uuid references reviewers (id),
  reviewed_at timestamptz,
  review_note text,
  updated_at timestamptz not null default now()
);

-- আগের ভার্সনের ডাটাবেজে শুধু দুই ধরনের লেখা রাখা যেত।
alter table content_items drop constraint if exists content_items_kind_check;
alter table content_items add constraint content_items_kind_check check (kind in ('section', 'topic', 'fact', 'card'));

-- কে কখন কোন ভার্সন অনুমোদন বা বাতিল করেছেন তার স্থায়ী তালিকা।
create table if not exists review_events (
  id bigint generated always as identity primary key,
  item_id text not null,
  content_hash text not null,
  reviewer_id uuid not null references reviewers (id),
  status text not null,
  note text,
  created_at timestamptz not null default now()
);
