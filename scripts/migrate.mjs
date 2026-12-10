// Creates the tables if they don't exist. Runs on every build; safe to run again. Skips when there's no database.
import { neon } from '@neondatabase/serverless'

const url = process.env.DATABASE_URL
if (!url) { console.log('migrate: no DATABASE_URL, skipping'); process.exit(0) }
const sql = neon(url)
await sql`create table if not exists shares (
  code text primary key,
  setup jsonb not null,
  created_at timestamptz not null default now(),
  views int not null default 0,
  installs int not null default 0
)`
await sql`create table if not exists counts (
  kind text not null,
  item text not null,
  day date not null default current_date,
  n int not null default 0,
  primary key (kind, item, day)
)`
await sql`create table if not exists submissions (
  id bigserial primary key,
  kind text not null check (kind in ('theme', 'makeover')),
  slug text not null unique,
  name text not null,
  description text not null default '',
  author text not null,
  data jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_by text,
  reviewed_at timestamptz
)`
await sql`create index if not exists submissions_status on submissions (status, created_at desc)`
console.log('migrate: ok')
