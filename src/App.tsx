import { useEffect, useState } from 'react';
import { Check, Plus, Share2 } from 'lucide-react';
import { CharmDetailModal } from './components/CharmDetailModal';
import { DoodleModal, type DoodleSubmitPayload } from './components/DoodleModal';
import { TreeScene } from './components/TreeScene';
import { createCharm, fetchCharms, getNextOpenSlotIndex } from './lib/charmsApi';
import type { CharmData } from './types/charm';

export function App() {
  const [charms, setCharms] = useState<CharmData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedCharm, setSelectedCharm] = useState<CharmData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchCharms()
      .then((rows) => {
        if (!cancelled) {
          setCharms(rows);
          setLoadError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Could not load charms');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission is blocked
    }
  };

  const handleCreateCharm = async (payload: DoodleSubmitPayload) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const nextSlot = getNextOpenSlotIndex(charms);
      const created = await createCharm({
        ...payload,
        slot_index: nextSlot,
      });
      setCharms((prev) => [...prev, created]);
      setIsModalOpen(false);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save charm');
    } finally {
      setIsSubmitting(false);
    }
  };

  const subtitle = isLoading
    ? 'Loading charms...'
    : loadError
      ? 'Could not reach Supabase'
      : charms.length === 0
        ? 'Be the first to hang a felt charm!'
        : `${charms.length} felt ${charms.length === 1 ? 'charm' : 'charms'} hung on the tree`;

  return (
    <div
      className="relative h-screen w-screen overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #d7bc8e 0%, #ab814e 55%, #6b4b2e 100%)',
      }}
    >
      {/* Header */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-5">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-amber-50 drop-shadow-xs">
            Paper-Craft Charm Tree
          </h1>
          <p className="text-xs text-amber-100/85">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-stone-400/40 bg-amber-50/85 px-3.5 py-2 text-xs font-medium text-stone-700 shadow-sm backdrop-blur-xs transition hover:bg-amber-50"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700" />
              Copied!
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" />
              Copy Link
            </>
          )}
        </button>
      </header>

      {/* 3D Canvas */}
      <main className="h-full w-full">
        <TreeScene charms={charms} onSelectCharm={setSelectedCharm} />
      </main>

      {/* Bottom CTA */}
      <div className="pointer-events-none absolute inset-x-0 bottom-7 z-10 flex justify-center">
        <button
          type="button"
          onClick={() => {
            setSubmitError(null);
            setIsModalOpen(true);
          }}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-stone-800 px-5 py-3 text-sm font-medium text-amber-50 shadow-lg transition hover:bg-stone-700 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add your charm
        </button>
      </div>

      {/* Friend Doodle Modal */}
      <DoodleModal
        isOpen={isModalOpen}
        isSubmitting={isSubmitting}
        errorMessage={submitError}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateCharm}
      />

      {/* Charm Detail Modal (enlarged spinning 3D charm + 2D doodle + metadata) */}
      <CharmDetailModal
        charm={selectedCharm}
        onClose={() => setSelectedCharm(null)}
      />
    </div>
  );
}

export default App;
