import { useEffect, useRef, useState } from 'react';
import { closeRoute } from './closeRoute';
import { TYPOGRAPHY } from './ProjectOverlay';

type VideoOverlayProps = {
  slug: string;
  name: string;
  // Files in /videos: the full video with its music, and its opening frame.
  film: string;
  poster: string;
};

// The way from the video to the deck: in the corner while it plays, and in the
// middle of the frame, beside Replay, once it has ended.
const DETAILS = '[Read the case study]';

// A video that starts quickly never shows the loading label at all.
const LOADER_DELAY_MS = 400;

// A phone turned sideways: the video fills the screen, and its buttons step aside
// while it plays. The same query is in index.css.
const FILL_QUERY = '(orientation: landscape) and (max-height: 500px) and (hover: none)';
const CHROME_IDLE_MS = 2500;

function useMatchMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

const CHROME: React.CSSProperties = {
  position: 'fixed',
  padding: '16px 24px',
  userSelect: 'none',
  zIndex: 1,
  color: 'inherit',
  textDecoration: 'none',
};

// A project with a video opens on it, in the deck's frame. The deck is one click away.
export default function VideoOverlay({ slug, name, film, poster }: VideoOverlayProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [showLoader, setShowLoader] = useState(false);
  const [muted, setMuted] = useState(false);
  const over = ended || failed;

  // Filling the screen, the buttons fade a moment after it starts playing and come
  // back with a tap. A tap while they're gone only brings them back.
  const fill = useMatchMedia(FILL_QUERY);
  const playing = !paused && !over && !buffering;
  const [idle, setIdle] = useState(false);
  const [wakes, setWakes] = useState(0);
  const wake = () => setWakes((n) => n + 1);
  const hidden = fill && idle;
  useEffect(() => {
    setIdle(false);
    if (!fill || !playing) return;
    const t = window.setTimeout(() => setIdle(true), CHROME_IDLE_MS);
    return () => window.clearTimeout(t);
  }, [fill, playing, wakes]);

  // The page behind stays put, as it does under the deck.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  // It starts by itself, with its music where the browser allows sound on its own.
  // Where it doesn't (Safari, phones) it plays muted, and Unmute is in the corner.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.play().catch((err: DOMException) => {
      if (err.name !== 'NotAllowedError') return;
      el.muted = true;
      setMuted(true);
      el.play().catch(() => {
        setPaused(true);
        setBuffering(false);
      });
    });
  }, []);

  useEffect(() => {
    if (!buffering) {
      setShowLoader(false);
      return;
    }
    const t = window.setTimeout(() => setShowLoader(true), LOADER_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [buffering]);

  const toggle = () => {
    const el = videoRef.current;
    if (!el || over) return;
    if (el.paused) {
      setPaused(false);
      el.play().catch(() => setPaused(true));
    } else el.pause();
  };

  const replay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (failed) el.load();
    else el.currentTime = 0;
    setEnded(false);
    setFailed(false);
    setPaused(false);
    setBuffering(true);
    el.play().catch(() => {});
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRoute();
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) toggle();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className={`video-overlay${hidden ? ' is-idle' : ''}`}
      onClick={wake}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...TYPOGRAPHY,
      }}
    >
      <div className="project-overlay-slide video-overlay-frame">
        <video
          ref={videoRef}
          src={`/videos/${film}`}
          poster={`/videos/${poster}`}
          playsInline
          preload="auto"
          aria-label={`${name}, video`}
          className={over ? 'is-gone' : undefined}
          onClick={(e) => {
            if (hidden) {
              e.stopPropagation();
              wake();
              return;
            }
            toggle();
          }}
          onPlaying={() => {
            setBuffering(false);
            setPaused(false);
          }}
          onWaiting={() => setBuffering(true)}
          onPause={() => setPaused(true)}
          onEnded={() => {
            setEnded(true);
            setBuffering(false);
          }}
          onError={() => {
            setFailed(true);
            setBuffering(false);
          }}
        />

        {/* Only while it keeps someone waiting, in the middle of the frame and so of the screen. */}
        {showLoader && !paused && !over && (
          <div className="video-overlay-center" aria-live="polite">
            <span className="video-overlay-chip snake-blink">[Loading]</span>
          </div>
        )}

        {paused && !over && (
          <div className="video-overlay-center">
            <button type="button" className="video-overlay-chip" onClick={toggle}>
              [Play]
            </button>
          </div>
        )}

        {/* Once it has ended, the frame offers it again or the deck, which then leaves the corner. */}
        {over && (
          <div className="video-overlay-center">
            <div className="video-overlay-actions">
              <button type="button" onClick={replay}>
                {failed ? '[Try again]' : '[Replay]'}
              </button>
              <a href={`#/pdf/${slug}`}>{DETAILS}</a>
            </div>
          </div>
        )}
      </div>

      {!over && (
        <a
          href={`#/pdf/${slug}`}
          className="project-overlay-chrome"
          style={{ ...CHROME, top: 0, left: 0 }}
        >
          {DETAILS}
        </a>
      )}

      <a
        href="#"
        aria-label="Close"
        className="project-overlay-close project-overlay-chrome"
        style={{ ...CHROME, top: 0, right: 0 }}
        onClick={(e) => {
          e.preventDefault();
          closeRoute();
        }}
      >
        [Close]
      </a>

      {!over && (
        <button
          type="button"
          className="project-overlay-chrome"
          style={{ ...CHROME, bottom: 0, left: 0 }}
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? '[Unmute]' : '[Mute]'}
        </button>
      )}
    </div>
  );
}
