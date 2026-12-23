import { getSupabaseClient } from './supabase';
import type { CharmData, CharmShape } from '../types/charm';

// These limits are enforced by the database too: keep them in step with
// supabase/migrations/20261223000000_make_charms_safe_to_share.sql
export const MAX_CHARMS = 60;
export const MAX_NAME_LENGTH = 24;
export const MAX_MESSAGE_LENGTH = 140;
export const MAX_IMAGE_DATA_LENGTH = 400_022;

const CHARM_COLUMNS =
  'id, author_name, message, shape, rim_color, image_data, slot_index, created_at';
const UNIQUE_VIOLATION = '23505';

export interface NewCharmInput {
  author_name: string;
  message?: string;
  shape: CharmShape;
  rim_color: string;
  image_data: string;
}

/** A problem whose message is written for visitors to read. */
export class CharmError extends Error {}

export class TreeFullError extends CharmError {
  constructor() {
    super('The tree is full, so there is no spot left for this charm.');
    this.name = 'TreeFullError';
  }
}

/**
 * Bring a list of charms up to date with the database. Only charms missing from
 * `known` are downloaded in full, because each one carries its drawing.
 * Charms are listed oldest first.
 */
export async function syncCharms(known: CharmData[]): Promise<CharmData[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return known;
  }

  if (known.length === 0) {
    const { data, error } = await supabase
      .from('charms')
      .select(CHARM_COLUMNS)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return data as CharmData[];
  }

  const { data: rows, error } = await supabase.from('charms').select('id');
  if (error) throw new Error(error.message);

  const currentIds = new Set(rows.map((row) => row.id as string));
  const kept = known.filter((charm) => currentIds.has(charm.id));
  const knownIds = new Set(kept.map((charm) => charm.id));
  const missingIds = [...currentIds].filter((id) => !knownIds.has(id));
  if (missingIds.length === 0) {
    return kept;
  }

  const { data: added, error: addedError } = await supabase
    .from('charms')
    .select(CHARM_COLUMNS)
    .in('id', missingIds)
    .order('created_at', { ascending: true });
  if (addedError) throw new Error(addedError.message);

  return [...kept, ...(added as CharmData[])];
}

interface CharmListeners {
  onAdded: (charm: CharmData) => void;
  onRemoved: (id: string) => void;
  /** Called on every (re)connect, when earlier changes may have been missed. */
  onConnected: () => void;
}

/** Listen for charms added or removed by anyone. Returns a function that stops listening. */
export function subscribeToCharms({ onAdded, onRemoved, onConnected }: CharmListeners): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return () => {};
  }

  const channel = supabase
    .channel('charms')
    .on<CharmData>(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'charms' },
      (change) => onAdded(change.new)
    )
    .on<CharmData>(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'charms' },
      (change) => {
        if (change.old.id) onRemoved(change.old.id);
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') onConnected();
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}

/**
 * Hang a charm on the first free spot. If someone else takes that spot first,
 * the database refuses the charm and the next free spot is tried.
 */
export async function createCharm(input: NewCharmInput): Promise<CharmData> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured. Check your VITE_SUPABASE_* environment variables.');
  }
  if (input.image_data.length > MAX_IMAGE_DATA_LENGTH) {
    throw new CharmError('This drawing is too detailed to save. Undo a few strokes and try again.');
  }

  for (let attempt = 0; attempt < MAX_CHARMS; attempt++) {
    const { data: rows, error: slotsError } = await supabase.from('charms').select('slot_index');
    if (slotsError) throw new Error(slotsError.message);

    const slotIndex = getNextOpenSlotIndex(rows.map((row) => row.slot_index as number));
    if (slotIndex === null) throw new TreeFullError();

    const { data, error } = await supabase
      .from('charms')
      .insert({
        author_name: input.author_name.trim() || 'Friend',
        message: input.message?.trim() || null,
        shape: input.shape,
        rim_color: input.rim_color,
        image_data: input.image_data,
        slot_index: slotIndex,
      })
      .select(CHARM_COLUMNS)
      .single();

    if (!error) return data as CharmData;
    if (error.code !== UNIQUE_VIOLATION) throw new Error(error.message);
  }

  throw new CharmError('Lots of people are adding charms right now. Please try again.');
}

function getNextOpenSlotIndex(usedSlots: number[]): number | null {
  if (usedSlots.length >= MAX_CHARMS) return null;
  const used = new Set(usedSlots);
  for (let slot = 0; slot < MAX_CHARMS; slot++) {
    if (!used.has(slot)) return slot;
  }
  return null;
}
