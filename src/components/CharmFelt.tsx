import type { ReactNode } from 'react';
import type { CharmShape } from '../types/charm';
import { DRAWING_SIZE, getCharmFace } from '../utils/charmShape';

interface CharmFeltProps {
  shape: CharmShape;
  color: string;
  /** The drawing, laid over the felt */
  children: ReactNode;
}

/** A flat felt charm in its real outline, with its drawing on top. */
export function CharmFelt({ shape, color, children }: CharmFeltProps) {
  const face = getCharmFace(shape);

  return (
    <div className="relative aspect-square w-full">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${DRAWING_SIZE} ${DRAWING_SIZE}`}
        className="absolute inset-0 h-full w-full drop-shadow-[0_2px_3px_rgb(18_26_46/0.35)]"
      >
        <path
          d={face.outline}
          fill={color}
          stroke={color}
          strokeWidth={face.edgeWidth}
          strokeMiterlimit={10}
          className="transition-colors"
        />
        <path
          d={face.stitches}
          fill="none"
          stroke="#faf2e0"
          strokeOpacity={0.85}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray="12 14"
        />
      </svg>
      <div className="absolute inset-0">{children}</div>
    </div>
  );
}
