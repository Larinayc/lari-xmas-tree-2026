import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Share2 } from 'lucide-react';
import { CharmDetailModal } from './components/CharmDetailModal';
import { DoodleModal, type DoodleSubmitPayload } from './components/DoodleModal';
import { TreeScene } from './components/TreeScene';
import {
  createCharm,
  MAX_CHARMS,
  subscribeToCharms,
  syncCharms,
  TreeFullError,
} from './lib/charmsApi';
import { getMyCharmIds, MAX_CHARMS_PER_VISITOR, saveMyCharmIds } from './lib/visitorCharms';
import type { CharmData } from './types/charm';

function addCharm(charms: CharmData[], charm: CharmData): CharmData[] {
  return charms.some((c) => c.id === charm.id) ? charms : [...charms, charm];
}

export function App() {
  const [charms, setCharms] = useState<CharmData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedCharm, setSelectedCharm] = useState<CharmData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [myCharmIds, setMyCharmIds] = useState(getMyCharmIds);

  // The latest charms, readable from the live-update callbacks below
  const charmsRef = useRef<CharmData[]>([]);
  const updateCharms = (next: CharmData[]) => {
    charmsRef.current = next;
    setCharms(next);
  };

  useEffect(() => {
    let cancelled = false;
    let syncing = false;
    let syncAgain = false;

    const refresh = async () => {
      if (syncing) {
        syncAgain = true;
        return;
      }
      syncing = true;
      try {
        do {
          syncAgain = false;
          const before = charmsRef.current;
          const synced = await syncCharms(before);
          if (cancelled) return;
          if (charmsRef.current === before) {
            updateCharms(synced);
          } else {
            // A live change arrived meanwhile: keep it, and check once more
            updateCharms(synced.reduce(addCharm, charmsRef.current));
            syncAgain = true;
          }
          setLoadError(null);
        } while (syncAgain);
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Could not load charms');
        }
      } finally {
        syncing = false;
        if (!cancelled) setIsLoading(false);
      }
    };

    // Phones drop the live connection in the background, so catch up on return
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refresh();
    };

    void refresh();
    const unsubscribe = subscribeToCharms({
      onAdded: (charm) => updateCharms(addCharm(charmsRef.current, charm)),
      onRemoved: (id) => {
        updateCharms(charmsRef.current.filter((c) => c.id !== id));
        setSelectedCharm((selected) => (selected?.id === id ? null : selected));
      },
      onConnected: () => void refresh(),
    });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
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
      const created = await createCharm(payload);
      // Read the saved ids again in case another tab hung a charm too, and save
      // before the tree updates so it already knows this charm is the visitor's
      const nextIds = [...new Set([...getMyCharmIds(), ...myCharmIds, created.id])];
      saveMyCharmIds(nextIds);
      setMyCharmIds(nextIds);
      // Always a new list, even if the live update delivered this charm first, so
      // the tree looks up the visitor's charms again
      updateCharms([...addCharm(charmsRef.current, created)]);
      setIsModalOpen(false);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save charm');
      if (err instanceof TreeFullError) {
        syncCharms(charmsRef.current).then(updateCharms).catch(() => {});
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isTreeFull = charms.length >= MAX_CHARMS;
  const isVisitorDone = myCharmIds.length >= MAX_CHARMS_PER_VISITOR;
  const addButtonLabel = isTreeFull
    ? 'The tree is full'
    : isVisitorDone
      ? `You've hung all ${MAX_CHARMS_PER_VISITOR} of your charms`
      : 'Add your charm';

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
          'radial-gradient(circle at 50% 38%, #dcdcd8 0%, #b0b2ae 58%, #777a78 100%)',
      }}
    >
      {/* Header */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-5">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-stone-800">
            Paper-Craft Charm Tree
          </h1>
          <p className="text-xs text-stone-700">{subtitle}</p>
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
          disabled={isTreeFull || isVisitorDone}
          onClick={() => {
            setSubmitError(null);
            setIsModalOpen(true);
          }}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-stone-800 px-5 py-3 text-sm font-medium text-amber-50 shadow-lg transition hover:bg-stone-700 active:scale-95 disabled:pointer-events-none disabled:opacity-70"
        >
          {!isTreeFull && !isVisitorDone && <Plus className="h-4 w-4" />}
          {addButtonLabel}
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
