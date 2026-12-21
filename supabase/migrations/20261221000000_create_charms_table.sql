-- Create the charms table for the paper-craft & plush felt Christmas tree
create table if not exists public.charms (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  shape text not null check (shape in ('circle', 'star', 'heart', 'scalloped')),
  rim_color text not null,
  image_data text not null,
  slot_index int not null,
  created_at timestamptz not null default now()
);

-- Grant table-level access to Supabase API roles (required alongside RLS)
grant usage on schema public to anon, authenticated;
grant select, insert on table public.charms to anon, authenticated;

-- Enable Row Level Security
alter table public.charms enable row level security;

-- Allow anyone (no login required) to view charms on the tree
create policy "Allow public read access on charms"
  on public.charms
  for select
  to anon, authenticated
  using (true);

-- Allow anyone (no login required) to hang a new charm on the tree
create policy "Allow public insert access on charms"
  on public.charms
  for insert
  to anon, authenticated
  with check (true);
