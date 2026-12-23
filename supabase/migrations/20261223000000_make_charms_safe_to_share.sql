-- Make the tree safe to share with anyone who has the link:
--   * at most 60 charms, one per spot (slot_index 0 to 59)
--   * size and format limits on everything a visitor can send
--   * visitors can only read and add charms, never edit or delete them
--   * new and removed charms are broadcast live to everyone looking at the tree
--
-- No charm is deleted. Charms that share a spot (or sit outside 0 to 59) are
-- moved to a free one, and the oldest charm on a shared spot stays put.
-- If anything here fails, the whole migration is undone.

begin;

-- Nobody can add a charm while spots are being sorted out
lock table public.charms in share row exclusive mode;

do $$
declare
  charm_count int;
begin
  select count(*) into charm_count from public.charms;
  if charm_count > 60 then
    raise exception 'The tree has % charms but only 60 spots. Delete % of them, then run this again.',
      charm_count, charm_count - 60;
  end if;
end $$;

with ranked as (
  select
    id,
    slot_index,
    created_at,
    row_number() over (partition by slot_index order by created_at, id) as place_in_spot
  from public.charms
),
to_move as (
  select id, row_number() over (order by created_at, id) as n
  from ranked
  where place_in_spot > 1 or slot_index not between 0 and 59
),
free_spots as (
  select spot, row_number() over (order by spot) as n
  from generate_series(0, 59) as spot
  where not exists (select 1 from public.charms c where c.slot_index = spot)
)
update public.charms c
set slot_index = free_spots.spot
from to_move
join free_spots using (n)
where c.id = to_move.id;

alter table public.charms
  add constraint charms_slot_index_range check (slot_index between 0 and 59),
  add constraint charms_slot_index_unique unique (slot_index),
  add constraint charms_author_name_length check (char_length(author_name) between 1 and 24),
  add constraint charms_message_length check (char_length(message) <= 140),
  add constraint charms_rim_color_format check (rim_color ~ '^#[0-9a-fA-F]{6}$'),
  -- About 300 KB of PNG, which base64 turns into 400,000 characters
  add constraint charms_image_data_size check (octet_length(image_data) <= 400022),
  -- The fixed prefix is the start of every 512x512 PNG, the size the app draws.
  -- Checking it stops a small file that unpacks into an enormous picture.
  add constraint charms_image_data_format check (
    starts_with(image_data, 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAgAAAAIA')
    and substr(image_data, 23) ~ '^[A-Za-z0-9+/]+={0,2}$'
  );

-- Supabase gives these roles every privilege on new tables by default.
-- Keep only reading, and adding the columns the app fills in.
revoke all on table public.charms from anon, authenticated;
grant select on table public.charms to anon, authenticated;
grant insert (author_name, message, shape, rim_color, image_data, slot_index)
  on table public.charms to anon, authenticated;

-- Broadcast changes so charms appear without a refresh
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'charms'
    )
  then
    alter publication supabase_realtime add table public.charms;
  end if;
end $$;

commit;
