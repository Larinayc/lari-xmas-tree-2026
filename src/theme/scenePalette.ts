/** Colours for the snowy evening scene. Change these to re-light the whole tree. */
export const SCENE_PALETTE = {
  backdrop: { glow: '#6b7aa8', mid: '#3d4a72', edge: '#232d4c' },
  light: {
    sky: '#eef1ff',
    ground: '#8f97bd',
    key: '#ffe2bd',
    rim: '#8fa8e0',
    fairy: '#ffae5c',
    star: '#ffa94d',
  },
  bulb: '#fff0cc',
  snow: '#eef4ff',
  treeSnow: '#f6f8ff',
  snowField: { lit: '#f1f3fc', shaded: '#cfd7f0', far: '#7383b5' },
  pawShade: '#7884ad',
  cottonWarm: '#ffe3bd',
  clearing: '#a08474',
} as const;
