-- Add optional holiday message column to charms
alter table public.charms
  add column if not exists message text;
