import type { ButtonHTMLAttributes, ReactNode } from 'react';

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

/** The main action, drawn as a gift tag on a loop of thread. */
export function GiftTagButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      {...props}
      className={`gift-tag paper-shadow inline-flex min-h-13 items-center justify-center py-3 pr-6 pl-10 font-marker text-xl leading-none max-[400px]:pr-4 max-[400px]:pl-9 max-[400px]:text-lg max-[350px]:text-[0.95rem] transition-transform enabled:active:scale-95 motion-safe:enabled:hover:-rotate-1 ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 34 34"
        className="pointer-events-none absolute top-1/2 -left-3 h-8.5 w-8.5 -translate-y-full"
        fill="none"
        stroke="#f2b85c"
        strokeWidth="1.6"
        strokeLinecap="round"
      >
        <path d="M33 33C24 27 9 20 6 10 4 3 12 1 16 8c4 7 9 17 17 25" />
      </svg>
      {children}
    </button>
  );
}
