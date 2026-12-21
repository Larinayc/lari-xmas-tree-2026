export type CharmShape = 'circle' | 'star' | 'heart' | 'scalloped';

export interface CharmData {
  id: string;
  author_name: string;
  message?: string | null;
  shape: CharmShape;
  rim_color: string;
  image_data: string;
  slot_index: number;
  created_at?: string;
}
