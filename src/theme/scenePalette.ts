/** Colours for the snowy evening scene. Change these to re-light the whole tree. */
export const SCENE_PALETTE = {
  backdrop: { glow: '#53618a', mid: '#2a3553', edge: '#121a2e' },
  light: {
    sky: '#c9d6f5',
    ground: '#3f4763',
    key: '#ffe2bd',
    rim: '#8fa8e0',
    fairy: '#ffae5c',
    star: '#ffa94d',
  },
  bulb: '#fff0cc',
  snow: '#eef4ff',
  snowField: { lit: '#f4f5fb', shaded: '#b3bfe2', far: '#5f6fa3' },
  cottonWarm: '#ffe3bd',
  clearing: '#6b5142',
} as const;
