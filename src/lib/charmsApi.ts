import { getSupabaseClient } from './supabase';
import type { CharmData, CharmShape } from '../types/charm';

export interface NewCharmInput {
  author_name: string;
  message?: string;
  shape: CharmShape;
  rim_color: string;
  image_data: string;
  slot_index: number;
}

export async function fetchCharms(): Promise<CharmData[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('charms')
    .select('id, author_name, message, shape, rim_color, image_data, slot_index, created_at')
    .order('slot_index', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as CharmData[];
}

export async function createCharm(input: NewCharmInput): Promise<CharmData> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured. Check your VITE_SUPABASE_* environment variables.');
  }

  const { data, error } = await supabase
    .from('charms')
    .insert({
      author_name: input.author_name.trim() || 'Friend',
      message: input.message?.trim() || null,
      shape: input.shape,
      rim_color: input.rim_color,
      image_data: input.image_data,
      slot_index: input.slot_index,
    })
    .select('id, author_name, message, shape, rim_color, image_data, slot_index, created_at')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as CharmData;
}

export function getNextOpenSlotIndex(charms: CharmData[]): number {
  if (charms.length === 0) return 0;
  const used = new Set(charms.map((c) => c.slot_index));
  let idx = 0;
  while (used.has(idx)) {
    idx++;
  }
  return idx;
}
