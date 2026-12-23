import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Music, Share2, VolumeX } from 'lucide-react';
import { CharmDetailModal } from './components/CharmDetailModal';
import { DoodleModal, type DoodleSubmitPayload } from './components/DoodleModal';
import { MusicPlayer } from './components/MusicPlayer';
import { SnowyBunny, StitchedButton, WashiTape } from './components/Scrapbook';
import { StuffieGiftModal } from './components/StuffieGiftModal';
import { TreeScene } from './components/TreeScene';
import {
  createCharm,
  MAX_CHARMS,
  subscribeToCharms,
  syncCharms,
  TreeFullError,
} from './lib/charmsApi';
import { getInitialMusicOn, saveMusicOn } from './lib/musicPreference';
import { getMyCharmIds, MAX_CHARMS_PER_VISITOR, saveMyCharmIds } from './lib/visitorCharms';
import { getGiftedStuffies } from './utils/giftedStuffies';
import { SCENE_PALETTE } from './theme/scenePalette';
import type { CharmData } from './types/charm';

/** What happens after a visitor hangs a charm: it floats on, they get a stuffie, the stuffie lands. */
interface ThankYou {
  charm: CharmData;
  stage: 'hanging' | 'gift' | 'placing';
}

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
  const [isMusicOn, setIsMusicOn] = useState(getInitialMusicOn);
  const [thankYou, setThankYou] = useState<ThankYou | null>(null);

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

  const handleToggleMusic = () => {
    saveMusicOn(!isMusicOn);
    setIsMusicOn(!isMusicOn);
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
      setSelectedCharm(null);
      setThankYou({ charm: created, stage: 'hanging' });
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

  // Skip the thank-you if the charm is taken off the tree while it is being hung
  const stage =
    thankYou && charms.some((c) => c.id === thankYou.charm.id) ? thankYou.stage : null;
  const isBeingThanked = stage === 'hanging' || stage === 'gift';

  const handleCharmArrived = useCallback(
    () => setThankYou((current) => current && { ...current, stage: 'gift' }),
    []
  );
  const handleGiftClosed = useCallback(
    () => setThankYou((current) => current && { ...current, stage: 'placing' }),
    []
  );

  const stuffies = useMemo(() => getGiftedStuffies(myCharmIds), [myCharmIds]);
  const newStuffie = stuffies.find((s) => s.charmId === thankYou?.charm.id) ?? null;
  // The new one stays out of the scene until its pop-up is closed
  const placedStuffies = isBeingThanked ? stuffies.filter((s) => s !== newStuffie) : stuffies;

  const isTreeFull = charms.length >= MAX_CHARMS;
  const showsFindMyCharm = charms.some((charm) => myCharmIds.includes(charm.id));
  const isVisitorDone = myCharmIds.length >= MAX_CHARMS_PER_VISITOR;
  const addButtonLabel = isTreeFull
    ? 'The tree is full'
    : isVisitorDone
      ? `You've hung ${MAX_CHARMS_PER_VISITOR} charms`
      : 'Hang your charm';

  const description =
    isTreeFull || isVisitorDone
      ? "Thank you for being part of my year, and now my tree! Merry Christmas and happy holidays <3"
      : "Hi friend ~ I loved sharing this year with you, and I'd love to have something from you on my Christmas tree! Doodle a charm and hang it up for me\u00a0:) Merry Christmas and happy holidays\u00a0<3";

  const charmCount = isLoading
    ? 'Unpacking the charms...'
    : loadError
      ? "The charms couldn't load. Please refresh the page."
      : charms.length === 0
        ? 'Be the first to hang one!'
        : charms.length === 1
          ? '1 charm so far. Tap it to read its note!'
          : `${charms.length} charms so far. Tap one to read its note!`;

  return (
    // dvh, not vh: on phones 100vh reaches behind the browser's toolbar and hides the main button
    <div
      className="relative flex h-dvh w-full flex-col overflow-hidden select-none"
      style={{ background: SCENE_PALETTE.backdrop.edge }}
    >
      <div className="relative min-h-0 w-full flex-1">
        {/* Stitching around the edge of the page */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 z-10 rounded-xl border-2 border-dashed border-paper/25 sm:inset-3"
        />

        {/* Title, on a torn piece of paper taped to the page */}
        <header className="paper-shadow pointer-events-none absolute top-4 left-4 z-10 max-w-[calc(100%-2rem)] -rotate-1 sm:top-8 sm:left-8 sm:max-w-72 lg:max-w-80 short:top-5 short:left-6 short:max-w-68">
          <div className="torn-edge paper-grain bg-paper px-4 pt-3 pb-4 text-ink sm:px-6 sm:pt-7 sm:pb-7 short:px-4 short:pt-3 short:pb-4">
            <h1 className="font-marker text-[clamp(1.2rem,6.6vw,2.4rem)] leading-tight sm:text-[2.4rem] sm:leading-[1.05] short:text-[1.35rem]">
              Lari&rsquo;s 2026 <span className="whitespace-nowrap">Christmas Tree</span>
            </h1>
            <p className="mt-1 text-sm leading-snug max-[350px]:text-[0.8rem] sm:mt-3 sm:text-base short:mt-1 short:text-xs short:leading-snug">
              {description}{' '}
              <span className="font-marker text-[1.1em] leading-none whitespace-nowrap sm:mt-1 sm:block sm:leading-snug short:mt-0 short:inline">
                Love, Lari
              </span>
            </p>
            <p className="mt-1 text-sm leading-snug max-[350px]:text-[0.8rem] text-berry sm:mt-2 short:mt-1 short:text-xs short:leading-snug">{charmCount}</p>
          </div>
          <WashiTape className="-top-3 left-1/2 w-24 -translate-x-1/2 rotate-2 sm:w-28" />
        </header>

        <button
          type="button"
          onClick={handleCopyLink}
          aria-label={copied ? 'Link copied' : 'Copy link'}
          className="paper-button absolute bottom-7 left-4 z-10 inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full text-sm active:scale-95 sm:top-8 sm:right-6 sm:bottom-auto sm:left-auto sm:px-4"
        >
          {copied ? <Check className="h-4 w-4 text-pine" /> : <Share2 className="h-4 w-4" />}
          <span className="hidden sm:inline">{copied ? 'Copied!' : 'Copy link'}</span>
        </button>

        {/* On phones it sits above "Copy link", and above "Find my charm" once that shows */}
        <button
          type="button"
          onClick={handleToggleMusic}
          aria-label={isMusicOn ? 'Turn music off' : 'Play music'}
          title={isMusicOn ? 'Turn music off' : 'Play music'}
          className={`paper-button absolute left-4 z-10 inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full text-sm active:scale-95 sm:top-20 sm:right-6 sm:bottom-auto sm:left-auto sm:px-4 max-sm:short:bottom-7 max-sm:short:left-16 ${showsFindMyCharm ? 'bottom-36' : 'bottom-20'}`}
        >
          {isMusicOn ? <VolumeX className="h-4 w-4" /> : <Music className="h-4 w-4" />}
          <span className="hidden sm:inline">{isMusicOn ? 'Turn music off' : 'Play music'}</span>
        </button>

        {/* 3D Canvas */}
        <main className="h-full w-full">
          <TreeScene
            charms={charms}
            onSelectCharm={isBeingThanked ? undefined : setSelectedCharm}
            arrivingCharm={stage === 'hanging' ? thankYou?.charm : null}
            onCharmArrived={handleCharmArrived}
            stuffies={placedStuffies}
            landingStuffie={stage === 'placing' ? newStuffie : null}
          />
        </main>

        {/* Bottom CTA */}
        <div className="pointer-events-none absolute inset-x-0 bottom-7 z-10 flex justify-center">
          <StitchedButton
            type="button"
            disabled={isTreeFull || isVisitorDone || isBeingThanked}
            onClick={() => {
              setSubmitError(null);
              setIsModalOpen(true);
            }}
            className="pointer-events-auto"
          >
            {addButtonLabel}
            <SnowyBunny />
          </StitchedButton>
        </div>

        {/* Friend Doodle Modal */}
        <DoodleModal
          isOpen={isModalOpen}
          isSubmitting={isSubmitting}
          errorMessage={submitError}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleCreateCharm}
        />

        {/* Thank-you pop-up with the stuffie they got */}
        <StuffieGiftModal
          design={stage === 'gift' && newStuffie ? newStuffie.design : null}
          friendName={thankYou?.charm.author_name ?? ''}
          onClose={handleGiftClosed}
        />

        {/* Charm Detail Modal (enlarged spinning 3D charm + 2D doodle + metadata) */}
        <CharmDetailModal
          charm={selectedCharm}
          onClose={() => setSelectedCharm(null)}
        />
      </div>

      {/* A strip under the scene on upright phones, so it covers nothing; a corner card elsewhere */}
      {isMusicOn && (
        <MusicPlayer
          onUnavailable={() => setIsMusicOn(false)}
          className="z-10 mx-2 mb-2 shrink-0 sm:absolute sm:top-32 sm:right-6 sm:m-0 sm:w-75 short:absolute short:top-32 short:right-18 short:m-0"
        />
      )}
    </div>
  );
}

export default App;
