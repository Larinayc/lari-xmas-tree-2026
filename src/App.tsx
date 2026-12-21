import { Plus, Share2 } from 'lucide-react';
import { TreeScene } from './components/TreeScene';

export function App() {
  return (
    <div
      className="relative h-screen w-screen overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #fbf5e6 0%, #f3e2be 58%, #e4c693 100%)',
      }}
    >
      {/* Subtle header */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-5">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-stone-800">
            Paper-Craft Charm Tree
          </h1>
          <p className="text-xs text-stone-600">
            Pass 1 · Spinning cardstock tree &amp; 8 spiral anchor slots
          </p>
        </div>

        <button
          type="button"
          disabled
          title="Coming in Pass 3"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-stone-400/40 bg-amber-50/80 px-3.5 py-2 text-xs font-medium text-stone-700 shadow-sm backdrop-blur-xs opacity-75 cursor-not-allowed"
        >
          <Share2 className="h-3.5 w-3.5" />
          Copy Link
        </button>
      </header>

      {/* 3D Canvas */}
      <main className="h-full w-full">
        <TreeScene />
      </main>

      {/* Bottom CTA placeholder for Pass 3 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-7 z-10 flex justify-center">
        <button
          type="button"
          disabled
          title="Doodle modal coming in Pass 3"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-stone-800/85 px-5 py-3 text-sm font-medium text-amber-50 shadow-md opacity-80 cursor-not-allowed"
        >
          <Plus className="h-4 w-4" />
          Add your charm
        </button>
      </div>
    </div>
  );
}

export default App;
