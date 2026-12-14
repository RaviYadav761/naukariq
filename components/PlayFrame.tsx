'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  src: string;
  title: string;
  poster?: string;
  orientation?: 'landscape' | 'portrait';
};

/**
 * The game frame. Nothing loads until the visitor presses Play, because an 8 MB
 * game is not something to download for someone who only wanted to read the page.
 *
 * On Play: ask the browser for fullscreen and a landscape lock. Both can refuse
 * (iOS Safari has no orientation lock, and some in-app browsers ignore
 * fullscreen), so every call is guarded and the game still starts without them.
 * The hint under the button is the fallback instruction for that case.
 */
export default function PlayFrame({ src, title, poster, orientation = 'landscape' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [started, setStarted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [hint, setHint] = useState('');

  useEffect(() => {
    const onFsChange = () => {
      // Leaving fullscreen should not reload the game, so nothing to do but reset the hint.
      if (!document.fullscreenElement) setHint('');
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const start = async () => {
    setStarted(true);
    setHint('');
    let full = false;
    try {
      if (box.current?.requestFullscreen) {
        await box.current.requestFullscreen({ navigationUI: 'hide' });
        full = true;
      }
    } catch {
      full = false;
    }
    // Orientation lock only works while the document is fullscreen, and only on
    // browsers that implement it. Failure is expected on iOS, so it is silent.
    try {
      const lock = (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock;
      if (lock) await lock.call(screen.orientation, orientation);
    } catch {
      setHint(
        orientation === 'landscape'
          ? 'Turn your phone sideways for the full view.'
          : 'This game is best in portrait.',
      );
    }
    if (!full) {
      setHint((h) =>
        h ||
        'Your browser would not go fullscreen here. Tap the fullscreen button in the game, or turn your phone sideways.',
      );
    }
  };

  return (
    <div
      ref={box}
      className="relative overflow-hidden rounded-[18px] border border-line bg-[#05070c]"
      style={{ aspectRatio: started ? 'auto' : '16 / 9' }}
    >
      {started ? (
        <>
          <iframe
            ref={frame}
            src={src}
            title={title}
            onLoad={() => setLoaded(true)}
            allow="fullscreen; autoplay; gamepad; accelerometer; gyroscope; clipboard-write"
            allowFullScreen
            className="h-[70vh] w-full border-0 bg-[#05070c] sm:h-[78vh]"
          />
          {!loaded ? (
            <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[#05070c]">
              <div className="text-center">
                <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                <p className="mt-3 text-[12.5px] text-white/70">Loading {title}…</p>
                <p className="mt-1 text-[11px] text-white/40">First load pulls the whole game, so give it a moment.</p>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <button
          type="button"
          onClick={start}
          className="group relative grid h-full w-full place-items-center"
          aria-label={`Play ${title}`}
        >
          {poster ? (
            <img
              src={poster}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-70 transition-opacity group-hover:opacity-85"
            />
          ) : null}
          <span className="relative flex items-center gap-3 rounded-full bg-white px-7 py-4 text-[15px] font-semibold text-[#05070c] shadow-lg transition-transform group-hover:-translate-y-px">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden>
              <path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14Z" />
            </svg>
            Play {title}
          </span>
          <span className="absolute bottom-4 rounded-full bg-black/60 px-3 py-1 text-[11.5px] font-medium text-white/90 backdrop-blur-sm">Plays full screen, sideways on a phone</span>
        </button>
      )}
      {hint ? (
        <p className="absolute inset-x-0 bottom-0 bg-black/70 px-3 py-2 text-center text-[11.5px] text-white/80">{hint}</p>
      ) : null}
    </div>
  );
}
