import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { Circle, Heart, RotateCcw, Star, Trash2, X } from 'lucide-react';
import { MAX_MESSAGE_LENGTH, MAX_NAME_LENGTH } from '../lib/charmsApi';
import type { CharmShape } from '../types/charm';
import { DRAWING_SIZE, getCharmFace } from '../utils/charmShape';
import { markAsShaped } from '../utils/feltTextures';
import { CharmFelt } from './CharmFelt';
import { StitchedButton, WashiTape } from './Scrapbook';

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  color: string;
  width: number;
  points: Point[];
}

export interface DoodleSubmitPayload {
  author_name: string;
  message?: string;
  shape: CharmShape;
  rim_color: string;
  image_data: string;
}

interface DoodleModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (payload: DoodleSubmitPayload) => Promise<void>;
}

const THREAD_COLORS = [
  { name: 'Cream', hex: '#fff7e6' },
  { name: 'Gold', hex: '#ffd470' },
  { name: 'Coral', hex: '#f26b5b' },
  { name: 'Mint', hex: '#8ad1a0' },
  { name: 'Espresso', hex: '#3b2820' },
];

const FELT_COLORS = [
  { name: 'Cranberry', hex: '#b94138' },
  { name: 'Ochre', hex: '#d99a3c' },
  { name: 'Sage', hex: '#467058' },
  { name: 'Slate', hex: '#3c5e73' },
  { name: 'Plum', hex: '#9e5063' },
];

/** A round badge with a scalloped edge, in the same line style as the lucide icons */
function ScallopIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8.82 4.33A3.35 3.35 0 0 1 15.18 4.33A3.35 3.35 0 0 1 19.67 8.82A3.35 3.35 0 0 1 19.67 15.18A3.35 3.35 0 0 1 15.18 19.67A3.35 3.35 0 0 1 8.82 19.67A3.35 3.35 0 0 1 4.33 15.18A3.35 3.35 0 0 1 4.33 8.82A3.35 3.35 0 0 1 8.82 4.33Z" />
    </svg>
  );
}

const SHAPE_OPTIONS: {
  value: CharmShape;
  label: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { value: 'circle', label: 'Circle', icon: Circle },
  { value: 'star', label: 'Star', icon: Star },
  { value: 'heart', label: 'Heart', icon: Heart },
  { value: 'scalloped', label: 'Scallop', icon: ScallopIcon },
];

const CAPTION_CLASS = 'mb-1.5 block text-sm text-ink-soft';
const SMALL_BUTTON_CLASS =
  'paper-button inline-flex h-8 items-center gap-1 rounded-md px-2 text-sm disabled:opacity-45';
const FIELD_CLASS =
  'w-full border-b-2 border-dashed border-ink-soft/60 bg-paper/70 px-3 py-2 text-base text-ink placeholder:text-ink-soft/80 focus:border-solid focus:border-berry focus:outline-none';

export function DoodleModal({
  isOpen,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: DoodleModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);

  const [threadColor, setThreadColor] = useState(THREAD_COLORS[0].hex);
  const [feltColor, setFeltColor] = useState(FELT_COLORS[0].hex);
  const [shape, setShape] = useState<CharmShape>('circle');
  const [authorName, setAuthorName] = useState('');
  const [message, setMessage] = useState('');
  const [hasStrokes, setHasStrokes] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, DRAWING_SIZE, DRAWING_SIZE);
    ctx.save();
    ctx.clip(new Path2D(getCharmFace(shape).inkArea));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawStroke = (stroke: Stroke) => {
      if (stroke.points.length === 0) return;
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.width;

      if (stroke.points.length === 1) {
        ctx.beginPath();
        ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.width / 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    };

    for (const stroke of strokesRef.current) {
      drawStroke(stroke);
    }
    if (activeStrokeRef.current) {
      drawStroke(activeStrokeRef.current);
    }
    ctx.restore();
  }, [shape]);

  useEffect(() => {
    if (isOpen) {
      strokesRef.current = [];
      activeStrokeRef.current = null;
      setMessage('');
      setHasStrokes(false);
      setLocalError(null);
    }
  }, [isOpen]);

  // Runs after the reset above, and again when a new shape trims the drawing differently
  useEffect(() => {
    if (isOpen) redrawCanvas();
  }, [isOpen, redrawCanvas]);

  if (!isOpen) return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * DRAWING_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * DRAWING_SIZE,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    activeStrokeRef.current = {
      color: threadColor,
      width: 18,
      points: [pt],
    };
    setLocalError(null);
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    const pt = getCanvasPoint(e);
    activeStrokeRef.current.points.push(pt);
    redrawCanvas();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    strokesRef.current.push(activeStrokeRef.current);
    activeStrokeRef.current = null;
    setHasStrokes(strokesRef.current.length > 0);
    redrawCanvas();
  };

  const handleUndo = () => {
    strokesRef.current.pop();
    setHasStrokes(strokesRef.current.length > 0);
    redrawCanvas();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setHasStrokes(false);
    redrawCanvas();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    // Strokes beside the charm are trimmed away, so they don't count as a doodle
    const hasInk = ctx.getImageData(0, 0, DRAWING_SIZE, DRAWING_SIZE).data.some((v) => v > 0);
    if (!hasInk) {
      setLocalError('Draw a quick doodle on the felt first!');
      canvas.scrollIntoView({ block: 'center' });
      return;
    }

    const name = authorName.trim();
    if (!name) {
      setLocalError("Please add your name, so I know who it's from!");
      nameRef.current?.focus({ preventScroll: true });
      nameRef.current?.scrollIntoView({ block: 'center' });
      return;
    }

    const imageData = markAsShaped(canvas.toDataURL('image/png'));

    await onSubmit({
      author_name: name,
      message: message.trim() || undefined,
      shape,
      rim_color: feltColor,
      image_data: imageData,
    });
  };

  const activeError = localError || errorMessage;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121a2e]/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doodle-modal-title"
    >
      <div className="relative flex max-h-full w-full max-w-md flex-col">
        <WashiTape className="-top-3 left-1/2 z-10 w-28 -translate-x-1/2 -rotate-2" />

        <form
          onSubmit={handleSubmit}
          noValidate
          className="paper-grain flex min-h-0 flex-col rounded-sm bg-page text-ink shadow-2xl"
        >
          <div className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pt-6 pb-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 id="doodle-modal-title" className="font-marker text-2xl leading-tight">
                  Make your charm
                </h2>
                <p className="text-sm text-ink-soft">Doodle on the felt, then sign your name</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="paper-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Drawing pad in the charm's own shape, mounted like a photo print */}
              <div className="photo-print relative mx-auto w-full max-w-[min(292px,38dvh)] short:max-w-[44dvh] -rotate-1 p-1.5">
                <CharmFelt shape={shape} color={feltColor}>
                  <canvas
                    ref={canvasRef}
                    width={DRAWING_SIZE}
                    height={DRAWING_SIZE}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={finishStroke}
                    onPointerCancel={finishStroke}
                    className="h-full w-full cursor-crosshair touch-none"
                  />
                </CharmFelt>

                {!hasStrokes && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="font-marker text-2xl text-paper">Draw here</span>
                  </div>
                )}
              </div>

              {/* Thread Color + Undo/Clear */}
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <span className={CAPTION_CLASS}>Thread</span>
                  <div className="flex items-center gap-1.5">
                    {THREAD_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setThreadColor(c.hex)}
                        title={c.name}
                        className={`sewing-button h-7 w-7 rounded-full transition-transform ${
                          threadColor === c.hex
                            ? 'ring-2 ring-berry ring-offset-2 ring-offset-page'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        aria-label={`Thread color ${c.name}`}
                        aria-pressed={threadColor === c.hex}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={!hasStrokes || isSubmitting}
                    className={SMALL_BUTTON_CLASS}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={!hasStrokes || isSubmitting}
                    className={SMALL_BUTTON_CLASS}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
              </div>

              {/* Felt Color & Felt Shape */}
              <div className="flex flex-wrap justify-between gap-x-2 gap-y-3">
                <div>
                  <span className={CAPTION_CLASS}>Felt</span>
                  <div className="flex h-8 items-center gap-1.5">
                    {FELT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setFeltColor(c.hex)}
                        title={c.name}
                        className={`h-7 w-7 rounded-md shadow-sm outline-1 -outline-offset-4 outline-paper/60 outline-dashed transition-transform focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-honey focus-visible:outline-solid ${
                          feltColor === c.hex
                            ? 'ring-2 ring-berry ring-offset-2 ring-offset-page'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        aria-label={`Felt color ${c.name}`}
                        aria-pressed={feltColor === c.hex}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className={CAPTION_CLASS}>Shape</span>
                  <div className="flex gap-1">
                    {SHAPE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = shape === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setShape(opt.value)}
                          title={opt.label}
                          aria-label={opt.label}
                          aria-pressed={active}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${
                            active ? 'bg-berry text-paper shadow-sm' : 'paper-button'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Author Name */}
              <div>
                <label htmlFor="charm-author" className={CAPTION_CLASS}>
                  Your name
                </label>
                <input
                  ref={nameRef}
                  id="charm-author"
                  required
                  type="text"
                  maxLength={MAX_NAME_LENGTH}
                  value={authorName}
                  onChange={(e) => {
                    setAuthorName(e.target.value);
                    setLocalError(null);
                  }}
                  placeholder="e.g. Lari"
                  className={FIELD_CLASS}
                />
              </div>

              {/* Optional Holiday Message */}
              <div>
                <label htmlFor="charm-message" className={CAPTION_CLASS}>
                  A note (optional)
                </label>
                <p id="charm-message-hint" className="-mt-1 mb-1.5 text-sm leading-snug text-ink">
                  Everyone who visits can read it, and it can&rsquo;t be changed later.
                </p>
                <textarea
                  id="charm-message"
                  aria-describedby="charm-message-hint"
                  rows={2}
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Leave a little holiday note..."
                  className={`${FIELD_CLASS} block resize-none`}
                />
              </div>
            </div>
          </div>

          {/* Stays in view while the rest of the form scrolls */}
          <div className="shrink-0 px-5 shadow-[0_-6px_12px_-6px_rgb(67_41_42/0.3)] pt-3 pb-4 short:pt-2 short:pb-2.5">
            {activeError && (
              <p role="alert" className="mb-3 bg-berry px-3 py-2 text-sm text-paper">
                {activeError}
              </p>
            )}

            <div className="flex justify-center">
              <StitchedButton type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Hanging it up...' : 'Hang your charm'}
              </StitchedButton>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
