import { useCallback, useEffect, useRef, useState } from 'react';
import { Circle, Flower2, Heart, RotateCcw, Sparkles, Star, Trash2, X } from 'lucide-react';
import { MAX_MESSAGE_LENGTH, MAX_NAME_LENGTH } from '../lib/charmsApi';
import type { CharmShape } from '../types/charm';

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

const SHAPE_OPTIONS: { value: CharmShape; label: string; icon: typeof Circle }[] = [
  { value: 'circle', label: 'Circle', icon: Circle },
  { value: 'star', label: 'Star', icon: Star },
  { value: 'heart', label: 'Heart', icon: Heart },
  { value: 'scalloped', label: 'Scallop', icon: Flower2 },
];

const CANVAS_SIZE = 512;

export function DoodleModal({
  isOpen,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: DoodleModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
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
  }, []);

  useEffect(() => {
    if (isOpen) {
      strokesRef.current = [];
      activeStrokeRef.current = null;
      setMessage('');
      setHasStrokes(false);
      setLocalError(null);
      redrawCanvas();
    }
  }, [isOpen, redrawCanvas]);

  if (!isOpen) return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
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
    if (!hasStrokes) {
      setLocalError('Draw a quick doodle on the felt first!');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const imageData = canvas.toDataURL('image/png');

    await onSubmit({
      author_name: authorName.trim() || 'Friend',
      message: message.trim() || undefined,
      shape,
      rim_color: feltColor,
      image_data: imageData,
    });
  };

  const activeError = localError || errorMessage;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doodle-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-stone-300/80 bg-[#fbf5e6] p-5 text-stone-800 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 id="doodle-modal-title" className="text-lg font-semibold tracking-tight">
              Stitch a Felt Charm
            </h2>
            <p className="text-xs text-stone-600">
              Doodle your ornament and hang it on the tree
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-full p-1.5 text-stone-500 transition hover:bg-stone-200/70 hover:text-stone-800"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Square 2D Drawing Canvas */}
          <div className="relative mx-auto aspect-square w-full max-w-[260px]">
            <div
              className="h-full w-full overflow-hidden rounded-2xl border-4 border-dashed border-amber-100/80 shadow-inner transition-colors"
              style={{ backgroundColor: feltColor }}
            >
              <canvas
                ref={canvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                className="h-full w-full cursor-crosshair touch-none"
              />
            </div>

            {!hasStrokes && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="rounded-full bg-stone-900/35 px-3 py-1 text-xs font-medium text-amber-50">
                  Draw here
                </span>
              </div>
            )}
          </div>

          {/* Thread Color + Undo/Clear */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-stone-600">Thread:</span>
              {THREAD_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setThreadColor(c.hex)}
                  title={c.name}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    threadColor === c.hex
                      ? 'scale-110 border-stone-900 ring-2 ring-stone-800/30'
                      : 'border-stone-400/60 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  aria-label={`Thread color ${c.name}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!hasStrokes || isSubmitting}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/70 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-white disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={!hasStrokes || isSubmitting}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/70 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-white disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>

          {/* Felt Shape & Felt Color */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-stone-600">Felt Shape</span>
              <div className="grid grid-cols-4 gap-1">
                {SHAPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = shape === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setShape(opt.value)}
                      title={opt.label}
                      className={`flex items-center justify-center rounded-lg border py-1.5 transition ${
                        active
                          ? 'border-stone-800 bg-stone-800 text-amber-50'
                          : 'border-stone-300 bg-white/70 text-stone-700 hover:bg-white'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-stone-600">Felt Color</span>
              <div className="flex items-center gap-1.5 pt-0.5">
                {FELT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setFeltColor(c.hex)}
                    title={c.name}
                    className={`h-6 w-6 rounded-full border transition-transform ${
                      feltColor === c.hex
                        ? 'scale-110 border-stone-900 ring-2 ring-stone-800/30'
                        : 'border-stone-400/50 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={`Felt color ${c.name}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Author Name */}
          <div>
            <label htmlFor="charm-author" className="mb-1 block text-xs font-medium text-stone-600">
              Your Name
            </label>
            <input
              id="charm-author"
              type="text"
              maxLength={MAX_NAME_LENGTH}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g. Lari"
              className="w-full rounded-xl border border-stone-300 bg-white/85 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-stone-600 focus:outline-none"
            />
          </div>

          {/* Optional Holiday Message */}
          <div>
            <label htmlFor="charm-message" className="mb-1 block text-xs font-medium text-stone-600">
              Message <span className="font-normal text-stone-400">(optional)</span>
            </label>
            <textarea
              id="charm-message"
              rows={2}
              maxLength={MAX_MESSAGE_LENGTH}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Leave a little holiday note..."
              className="w-full resize-none rounded-xl border border-stone-300 bg-white/85 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-stone-600 focus:outline-none"
            />
          </div>

          {activeError && (
            <p className="rounded-xl bg-red-100/80 px-3 py-2 text-xs font-medium text-red-800">
              {activeError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-stone-800 px-5 py-2.5 text-sm font-medium text-amber-50 shadow-md transition hover:bg-stone-700 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {isSubmitting ? 'Hanging on tree...' : 'Hang on the Tree'}
          </button>
        </form>
      </div>
    </div>
  );
}
