import type { ButtonHTMLAttributes, ReactNode } from 'react';
import bunnyUrl from '../assets/button-bunny.webp';

/** A strip of patterned tape. Position, width and tilt come from className. */
export function WashiTape({ className = '', color }: { className?: string; color?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`washi-tape pointer-events-none absolute ${className}`}
      style={color ? ({ '--tape': color } as React.CSSProperties) : undefined}
    />
  );
}

/** The main action, drawn as a stitched felt button. */
export function StitchedButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      {...props}
      className={`stitched-button relative inline-flex min-h-13 items-center justify-center px-7 py-3 font-marker text-xl leading-none max-[400px]:px-5 max-[400px]:text-lg max-[350px]:px-4 max-[350px]:text-[0.95rem] ${className}`}
    >
      {children}
    </button>
  );
}

/** Snow piled on a button's top right corner, with a plush bunny sitting in it. */
export function SnowyBunny() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-10.5 -right-2 h-15 w-27 drop-shadow-[0_1px_1.5px_rgb(18_26_46/0.35)]"
    >
      <img src={bunnyUrl} alt="" className="absolute right-3.5 bottom-3 h-12 w-auto max-w-none" />
      <svg viewBox="0 0 108 60" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="button-snow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.35" stopColor="#ffffff" />
            <stop offset="1" stopColor="#cfd9f0" />
          </linearGradient>
        </defs>
        <path
          fill="url(#button-snow)"
          d="M2 44C8 43 12 39 20 39c8 0 10-3 18-3 7 0 9 4 15 5 6 2 10 5 17 5s12-1 17-4c5-3 7-5 11-4 6 1 9 6 9 12 0 7-2 10-5 10-4 0-4-6-8-6-5 0-4 3-9 3-5 0-6-6-11-6s-5 7-11 7c-5 0-6-8-12-8-5 0-6 4-11 4s-6-6-12-6c-5 0-7 2-13 1-5-1-9-4-13-5Z"
        />
      </svg>
    </span>
  );
}
