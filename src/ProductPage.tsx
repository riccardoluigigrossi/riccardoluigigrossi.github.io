import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { closeRoute } from './closeRoute';

// A project's own page: the homepage carried on. Same column, same type, the same
// bracket headings; the work itself sits beside the column, in the margins.

// The homepage's colours and type, so the page reads as the same site.
const PAGE =
  "product-page bg-white dark:bg-black text-black dark:text-white px-8 py-16 font-['Inter:Medium',sans-serif] font-medium text-[19px] tracking-[-0.311px] leading-[24.883px]";

const LOADER_DELAY_MS = 400;

type ProductPageProps = {
  name: string;
  // One line under the name, where the homepage has the job title. A locked project
  // has none: its facts come straight after the name.
  line?: string;
  // The facts, quietly, under that line.
  meta?: string;
  // Files in /videos: the full video and its opening frame.
  film: string;
  poster: string;
  // The project's slides, to download at the end of the page: the file in /pdfs and
  // the name it's saved as.
  pdf?: { href: string; name: string };
  // A locked project's blurred cut: it loops, has no sound to turn on, and wears a
  // label in the middle while it plays.
  loop?: boolean;
  silent?: boolean;
  label?: string;
  children: React.ReactNode;
};

export function ProductPage({
  name,
  line,
  meta,
  film,
  poster,
  pdf,
  loop,
  silent,
  label,
  children,
}: ProductPageProps) {
  // The homepage stays where it was underneath, ready for Close.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRoute();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className={PAGE}>
      <a
        href="#"
        aria-label="Close"
        className="project-overlay-chrome product-close"
        onClick={(e) => {
          e.preventDefault();
          closeRoute();
        }}
      >
        [Close]
      </a>
      <PageFilm film={film} poster={poster} name={name} loop={loop} silent={silent} label={label} />
      <main className="max-w-2xl w-full product-main">
        <h1 className="mb-0">{name}</h1>
        {line && <h2 className={meta ? 'mb-0' : 'mb-[24.883px]'}>{line}</h2>}
        {meta && <p className="section-count mb-[24.883px]">{meta}</p>}
        {children}
        {pdf && (
          <p className="mb-0 product-end">
            <a href={pdf.href} download={pdf.name}>
              [Download in PDF]
            </a>
          </p>
        )}
      </main>
    </div>
  );
}

// The video at the top: it starts by itself, muted, and rests while it's scrolled away.
function PageFilm({
  film,
  poster,
  name,
  loop,
  silent,
  label,
}: {
  film: string;
  poster: string;
  name: string;
  loop?: boolean;
  silent?: boolean;
  label?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pausedByVisitor = useRef(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [showLoader, setShowLoader] = useState(false);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    el.play().catch(() => {
      pausedByVisitor.current = true;
      setPaused(true);
      setBuffering(false);
    });
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const el = videoRef.current;
        if (!el || el.ended || pausedByVisitor.current) return;
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(frame);
    return () => io.disconnect();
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
    if (!el || ended) return;
    if (el.paused) {
      pausedByVisitor.current = false;
      setPaused(false);
      el.play().catch(() => {});
    } else {
      pausedByVisitor.current = true;
      setPaused(true);
      el.pause();
    }
  };

  const replay = () => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    pausedByVisitor.current = false;
    setEnded(false);
    setPaused(false);
    el.play().catch(() => {});
  };

  return (
    <div ref={frameRef} className="product-film video-overlay-frame">
      <video
        ref={videoRef}
        src={`/videos/${film}`}
        poster={`/videos/${poster}`}
        playsInline
        loop={loop}
        preload="auto"
        aria-label={`${name}, video`}
        onClick={toggle}
        onPlaying={() => setBuffering(false)}
        onWaiting={() => setBuffering(true)}
        onEnded={() => setEnded(true)}
      />
      {showLoader && !paused && !ended && (
        <div className="video-overlay-center" aria-live="polite">
          <span className="video-overlay-chip snake-blink">[Loading]</span>
        </div>
      )}
      {label && !paused && !ended && !showLoader && (
        <div className="video-overlay-center locked-label" aria-hidden="true">
          <span>{label}</span>
        </div>
      )}
      {paused && !ended && (
        <div className="video-overlay-center">
          <button type="button" className="video-overlay-chip product-chip" onClick={toggle}>
            [Play]
          </button>
        </div>
      )}
      {ended && (
        <div className="video-overlay-center">
          <button type="button" className="video-overlay-chip product-chip" onClick={replay}>
            [Replay]
          </button>
        </div>
      )}
      {!ended && !silent && (
        <button
          type="button"
          className="video-overlay-chip product-chip product-film-sound"
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? '[Unmute]' : '[Mute]'}
        </button>
      )}
    </div>
  );
}

// A part of the story, set like the homepage's sections: [Title], then the text.
// Clicking the title opens or closes it. Its device (a phone or a window), if it has
// one, sits in the margin beside the text, the two centred on each other, and the
// chapter is at least as tall as it, so each device stays beside its own part of the
// story. Without a margin, the device sits under the title, above the text.
export function Chapter({
  title,
  device,
  children,
}: {
  title: string;
  device?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const cls = ['mb-[24.883px]', 'product-chapter', device && open ? 'has-device' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <section className={cls}>
      <h2
        className={open ? 'mb-[24.883px]' : 'mb-0'}
        style={{ cursor: 'pointer', userSelect: 'none' }}
        onClick={() => setOpen((o) => !o)}
      >
        [{title}]
      </h2>
      {open && (
        <>
          {device}
          <div style={{ paddingLeft: 20 }}>{children}</div>
        </>
      )}
    </section>
  );
}

export function Para({ children }: { children: React.ReactNode }) {
  return <p className="mb-[24.883px] product-para">{children}</p>;
}

const PEEK_W = 480;
const PEEK_PAD = 8;
const PEEK_OFFSET = 16;

// An underlined word that shows its picture beside the cursor, the way the homepage's
// names show their videos. On a touch screen a tap shows it and the next one hides it.
// A wide picture can ask for more width, so it doesn't shrink to a strip.
export function Peek({
  src,
  ratio,
  width = PEEK_W,
  children,
}: {
  src: string;
  ratio: number;
  width?: number;
  children: React.ReactNode;
}) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const h = Math.round(width / ratio);

  useEffect(() => {
    if (!at) return;
    const hide = () => setAt(null);
    document.addEventListener('scroll', hide, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', hide, { capture: true });
  }, [at]);

  const place = (x: number, y: number) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(width, vw - PEEK_PAD * 2);
    const hh = Math.round(w / ratio);
    let left = x + PEEK_OFFSET;
    let top = y - hh - PEEK_OFFSET;
    if (left + w > vw - PEEK_PAD) left = x - w - PEEK_OFFSET;
    if (left < PEEK_PAD) left = PEEK_PAD;
    if (top < PEEK_PAD) top = y + PEEK_OFFSET;
    if (top + hh > vh - PEEK_PAD) top = vh - hh - PEEK_PAD;
    return { left, top, width: w, height: hh };
  };

  const box = at ? place(at.x, at.y) : null;
  const hoverable = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

  return (
    <>
      <span
        className="underline product-peek"
        onMouseEnter={hoverable ? (e) => setAt({ x: e.clientX, y: e.clientY }) : undefined}
        onMouseMove={hoverable ? (e) => setAt({ x: e.clientX, y: e.clientY }) : undefined}
        onMouseLeave={hoverable ? () => setAt(null) : undefined}
        onClick={
          hoverable
            ? undefined
            : (e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setAt((prev) => (prev ? null : { x: r.left, y: r.top }));
              }
        }
      >
        {children}
      </span>
      {/* Always in the page, so the first hover isn't a blank. */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="product-peek-img no-print"
        style={
          box
            ? { left: box.left, top: box.top, width: box.width, height: box.height, opacity: 1 }
            : { left: -99999, top: -99999, width, height: h, opacity: 0 }
        }
      />
    </>
  );
}

// The live prototype ------------------------------------------------------------

// A device is the real prototype in an iframe, scaled to fit. Each project says how
// its prototype is driven (its Driver) and how big it is:
//  - frame: the window the prototype needs to draw itself at full size.
//  - device: the part of that window a visitor should see (an iPhone the prototype
//    draws itself, say), at x, y inside it. Without it, the whole frame.
//  - look: phone (an iPhone, drawn by the prototype) or window (a Mac window, drawn
//    here around the prototype). Both sit in a margin, beside their chapter's text.

export type Box = { w: number; h: number; x?: number; y?: number };
export type Look = 'phone' | 'window';

// What a demo can reach inside the prototype.
export type Ctx = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  win: any;
  doc: Document;
  // False once the demo has stopped (scrolled away, or started over).
  alive: () => boolean;
  sleep: (ms: number) => Promise<void>;
  // A soft dot where the demo touches, so a visitor can follow it.
  dot: (el: Element) => void;
  // Fires a pointer or mouse event at the middle of an element (or at x, y).
  fire: (el: Element, type: string, at?: { x: number; y: number }) => void;
  // The driver's pace (1 unless it plays slower), and a scroll at that pace.
  pace: number;
  glide: (el: Element, to: { top?: number; left?: number }) => Promise<void>;
};

export type Driver = {
  // The prototype has started (its own API is there).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ready?: (win: any) => boolean;
  // When the UI lives in a frame inside the prototype's page.
  inner?: (doc: Document) => HTMLIFrameElement | null;
  // Added to the prototype's page: hide its own build controls, and stop every
  // scroller from answering a person (the demo still scrolls them from code).
  css?: string;
  // Runs once, when the prototype is ready.
  setup?: (ctx: Ctx) => void;
  // Back to where the demo starts, without animation where possible.
  reset: (ctx: Ctx) => Promise<void> | void;
  back?: (ctx: Ctx) => Promise<void> | void;
  close?: (ctx: Ctx) => Promise<void> | void;
  // The element a target scrolls inside. Default: its nearest scrolling ancestor,
  // or the page.
  scroller?: (el: Element) => HTMLElement | null;
  // Where the tap dot is drawn, in that element's own coordinates. Default: the
  // whole window.
  dotHost?: (doc: Document) => HTMLElement | null;
  // Taps send pointerdown, mousedown, pointerup and mouseup before the click, for
  // prototypes that listen for those.
  pointer?: boolean;
  // How many times slower than usual the demo plays: its waits, scrolls, presses and
  // typing. Default 1.
  pace?: number;
};

export type DemoStep =
  | { wait: number }
  // A tap, held for hold ms (a short press by default).
  | { tap: string; hold?: number }
  // The pointer rests on an element, then leaves it.
  | { hover: string }
  | { leave: string }
  // Types into a field, a letter at a time.
  | { type: string; text: string }
  // Brings an element into view inside its scroller (a third of the way down, or
  // at offset px from the top).
  | { scrollTo: string; offset?: number }
  // Scrolls by px: the element sel, or the page.
  | { scrollBy: number; in?: string }
  | { back: true }
  | { close: true }
  // Anything else the prototype needs, with its own API.
  | { run: (ctx: Ctx) => unknown };

// Every prototype: no page behind it, nothing a person can scroll, and the tap dot.
// Only the root stops scrolling. A body with any overflow of its own would then be a
// scroller of its own, and sticky headers would stop sticking.
const BASE_CSS = `
html, body { background: transparent !important; }
html { overflow: hidden !important; overscroll-behavior: none !important; touch-action: none !important; }
body { overflow: visible !important; }
.demo-tap {
  position: absolute; z-index: 2147483647; width: 46px; height: 46px; margin: -23px 0 0 -23px;
  border-radius: 50%; background: rgba(0, 0, 0, 0.18); pointer-events: none;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.5);
  animation: demo-tap 700ms ease-out forwards;
}
.demo-tap.is-fixed { position: fixed; }
@keyframes demo-tap {
  0% { transform: scale(0.6); opacity: 0; }
  25% { transform: scale(1); opacity: 1; }
  100% { transform: scale(1.3); opacity: 0; }
}`;

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

// Scrolls an element smoothly to top and/or left. At the usual pace the browser does
// it; slower, it's eased here, over a longer time.
async function glide(el: Element, to: { top?: number; left?: number }, pace: number) {
  if (pace === 1) {
    el.scrollTo({ ...to, behavior: 'smooth' });
    await sleep(700);
    return;
  }
  const h = el as HTMLElement;
  const from = { top: h.scrollTop, left: h.scrollLeft };
  const ms = 600 * pace;
  const prev = h.style.scrollBehavior;
  h.style.scrollBehavior = 'auto';
  const t0 = performance.now();
  await new Promise<void>((done) => {
    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      if (to.top !== undefined) h.scrollTop = from.top + (to.top - from.top) * e;
      if (to.left !== undefined) h.scrollLeft = from.left + (to.left - from.left) * e;
      if (p < 1) window.requestAnimationFrame(frame);
      else done();
    };
    window.requestAnimationFrame(frame);
  });
  h.style.scrollBehavior = prev;
  await sleep(100 * pace);
}

// The Mac window's title bar and corners, as parts of the window's width: a little
// larger than a real window's, so they still read at the size of a margin.
const WINDOW_BAR = 0.05;
const WINDOW_RADIUS = 0.025;

// A prototype is for watching only: it can't take the page's keyboard focus (Escape
// would stop closing the page) or add its screens to the browser's Back button, and
// its animations run on the clock. A frame the browser held back while it was off
// screen can pass requestAnimationFrame timestamps seconds behind performance.now(),
// and tweens timed on both would wait that long.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function watchOnly(win: any) {
  if (win.__watchOnly) return;
  win.__watchOnly = true;
  win.HTMLElement.prototype.focus = () => {};
  win.history.pushState = win.history.replaceState.bind(win.history);
  const raf = win.requestAnimationFrame.bind(win);
  win.requestAnimationFrame = (cb: FrameRequestCallback) => raf(() => cb(win.performance.now()));
}

function scrollerOf(el: Element): HTMLElement | null {
  const doc = el.ownerDocument;
  const view = doc.defaultView;
  for (let p = el.parentElement; p && p !== doc.body && p !== doc.documentElement; p = p.parentElement) {
    const oy = view?.getComputedStyle(p).overflowY;
    if (oy && oy !== 'visible' && oy !== 'clip' && p.scrollHeight > p.clientHeight + 1) return p;
  }
  const root = doc.scrollingElement as HTMLElement | null;
  return root && root.scrollHeight > root.clientHeight + 1 ? root : null;
}

// The real prototype, opened where its demo starts. While it's in view it plays a short
// demo of the features its part of the story is about, over and over. It's for watching
// only: a cover over it takes every click, tap, wheel and swipe for the page, so nobody
// can press or scroll it (Safari scrolls frames even through pointer-events: none).
export function Device({
  src,
  driver,
  demo,
  look,
  frame,
  device,
  side = 'right',
  label,
}: {
  // The prototype's page, with whatever hash or query opens the right screen.
  src: string;
  driver: Driver;
  demo: DemoStep[];
  look: Look;
  frame: Box;
  device?: Box;
  // Which margin.
  side?: 'left' | 'right';
  label: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // The box the visitor sees, in the prototype's own pixels, and where the frame
  // sits inside it.
  const view = device ?? frame;
  const vx = view.x ?? (frame.w - view.w) / 2;
  const vy = view.y ?? (frame.h - view.h) / 2;

  const [w, setW] = useState(280);
  const s = w / view.w;
  const bar = look === 'window' ? Math.max(14, Math.round(w * WINDOW_BAR)) : 0;
  const height = Math.round(bar + view.h * s);

  // The chapter is at least as tall as its device, so each device stays beside its
  // own text.
  useLayoutEffect(() => {
    wrapRef.current?.parentElement?.style.setProperty('--device-h', `${height}px`);
  }, [height]);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => setW(wrap.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const outer = frameRef.current;
    const wrap = wrapRef.current;
    if (!outer || !wrap) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let run = 0;
    let ready = false;
    let inView = false;
    let poll = 0;

    const target = () => {
      const od = outer.contentDocument;
      if (!od) return null;
      const inner = driver.inner?.(od);
      const win = inner ? inner.contentWindow : outer.contentWindow;
      const doc = inner ? inner.contentDocument : od;
      return win && doc ? { win, doc } : null;
    };

    const pace = driver.pace ?? 1;

    const ctxFor = (alive: () => boolean): Ctx | null => {
      const t = target();
      if (!t) return null;
      const { doc } = t;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const win = t.win as any;
      const center = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      };
      return {
        win,
        doc,
        alive,
        sleep,
        dot: (el) => {
          const host = driver.dotHost?.(doc) ?? null;
          const c = center(el);
          const dot = doc.createElement('span');
          dot.className = 'demo-tap';
          if (host) {
            const hr = host.getBoundingClientRect();
            dot.style.left = `${c.x - hr.left}px`;
            dot.style.top = `${c.y - hr.top}px`;
            host.appendChild(dot);
          } else {
            dot.classList.add('is-fixed');
            dot.style.left = `${c.x}px`;
            dot.style.top = `${c.y}px`;
            doc.body.appendChild(dot);
          }
          window.setTimeout(() => dot.remove(), 800);
        },
        fire: (el, type, at) => {
          const { x, y } = at ?? center(el);
          const init = { bubbles: !/enter|leave/.test(type), cancelable: true, composed: true, clientX: x, clientY: y, view: win, button: 0, buttons: /down|move/.test(type) ? 1 : 0 };
          const Ev = type.startsWith('pointer') ? win.PointerEvent ?? win.MouseEvent : win.MouseEvent;
          el.dispatchEvent(new Ev(type, type.startsWith('pointer') ? { ...init, pointerId: 1, pointerType: 'mouse', isPrimary: true } : init));
        },
        pace,
        glide: (el, to) => glide(el, to, pace),
      };
    };

    // Brings an element into its scroller's view, never the page's.
    const reveal = async (ctx: Ctx, el: Element, offset?: number) => {
      const scroller = driver.scroller ? driver.scroller(el) : scrollerOf(el);
      if (!scroller) return;
      const r = el.getBoundingClientRect();
      const isRoot = scroller === ctx.doc.scrollingElement;
      const sr = isRoot ? { top: 0, bottom: ctx.win.innerHeight, height: ctx.win.innerHeight } : scroller.getBoundingClientRect();
      if (offset === undefined && r.top >= sr.top + 60 && r.bottom <= sr.bottom - 60) return;
      const by = r.top - sr.top - (offset ?? sr.height / 3);
      const top = Math.max(0, Math.min(scroller.scrollHeight - scroller.clientHeight, scroller.scrollTop + by));
      if (Math.abs(top - scroller.scrollTop) < 2) return;
      await ctx.glide(scroller, { top });
    };

    const find = (ctx: Ctx, sel: string) => ctx.doc.querySelector(sel);

    const tap = async (ctx: Ctx, sel: string, hold?: number) => {
      const el = find(ctx, sel);
      if (!el) return;
      await reveal(ctx, el);
      if (!ctx.alive()) return;
      ctx.dot(el);
      if (driver.pointer) {
        ctx.fire(el, 'pointerdown');
        ctx.fire(el, 'mousedown');
      }
      await sleep(hold ?? 170 * pace);
      if (!ctx.alive()) return;
      if (driver.pointer) {
        ctx.fire(el, 'pointerup');
        ctx.fire(el, 'mouseup');
        ctx.fire(el, 'click');
      } else {
        (el as HTMLElement).click();
      }
    };

    const hover = (ctx: Ctx, sel: string, on: boolean) => {
      const el = find(ctx, sel);
      if (!el) return;
      const types = on
        ? ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointermove', 'mousemove']
        : ['pointerout', 'pointerleave', 'mouseout', 'mouseleave'];
      types.forEach((t) => ctx.fire(el, t));
    };

    // Types like a person would, so the field's own counter and buttons follow along.
    const type = async (ctx: Ctx, sel: string, text: string) => {
      const field = find(ctx, sel) as HTMLTextAreaElement | HTMLInputElement | null;
      if (!field) return;
      for (let i = 1; i <= text.length && ctx.alive(); i++) {
        field.value = text.slice(0, i);
        field.dispatchEvent(new (ctx.win.Event as typeof Event)('input', { bubbles: true }));
        await sleep(55 * pace);
      }
    };

    const stop = () => {
      run++;
    };

    const play = async () => {
      if (still || !ready) return;
      const mine = ++run;
      const alive = () => mine === run;
      const ctx = ctxFor(alive);
      if (!ctx) return;
      await driver.reset(ctx);
      while (alive()) {
        for (const step of demo) {
          if (!alive()) return;
          if ('wait' in step) await sleep(step.wait * pace);
          else if ('tap' in step) await tap(ctx, step.tap, step.hold);
          else if ('hover' in step) hover(ctx, step.hover, true);
          else if ('leave' in step) hover(ctx, step.leave, false);
          else if ('type' in step) await type(ctx, step.type, step.text);
          else if ('scrollTo' in step) {
            const el = find(ctx, step.scrollTo);
            if (el) await reveal(ctx, el, step.offset ?? 0);
          } else if ('scrollBy' in step) {
            const el = step.in ? (find(ctx, step.in) as HTMLElement | null) : (ctx.doc.scrollingElement as HTMLElement | null);
            if (el) {
              const top = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, el.scrollTop + step.scrollBy));
              await ctx.glide(el, { top });
            }
          } else if ('back' in step) await driver.back?.(ctx);
          else if ('close' in step) await driver.close?.(ctx);
          else if ('run' in step) await step.run(ctx);
        }
        if (alive()) await driver.reset(ctx);
      }
    };

    const inject = (doc: Document, css: string) => {
      if (doc.getElementById('product-demo-css')) return;
      const style = doc.createElement('style');
      style.id = 'product-demo-css';
      style.textContent = css;
      (doc.head ?? doc.documentElement).appendChild(style);
    };

    // Waits for the prototype to start, then dresses it for the page.
    const prepare = () => {
      window.clearInterval(poll);
      poll = window.setInterval(() => {
        const t = target();
        const od = outer.contentDocument;
        if (!t || !od || t.doc.readyState === 'loading') return;
        if (driver.ready && !driver.ready(t.win)) return;
        window.clearInterval(poll);
        inject(od, BASE_CSS + (driver.css ?? ''));
        if (t.doc !== od) inject(t.doc, BASE_CSS + (driver.css ?? ''));
        watchOnly(t.win);
        const ctx = ctxFor(() => true);
        if (ctx) driver.setup?.(ctx);
        ready = true;
        if (inView) play();
      }, 100);
    };
    const onLoad = () => {
      ready = false;
      prepare();
    };
    outer.addEventListener('load', onLoad);
    if (outer.contentDocument?.readyState === 'complete' && outer.contentWindow?.location.href !== 'about:blank') prepare();

    // It keeps playing while the story beside or under it is read.
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) play();
        else stop();
      },
      { threshold: 0.3 },
    );
    io.observe(wrap);
    return () => {
      stop();
      io.disconnect();
      window.clearInterval(poll);
      outer.removeEventListener('load', onLoad);
    };
  }, [driver, demo]);

  const iframe = (
    <iframe
      ref={frameRef}
      src={src}
      title={label}
      aria-hidden="true"
      tabIndex={-1}
      scrolling="no"
      loading="lazy"
      style={{
        width: frame.w,
        height: frame.h,
        left: -vx * s,
        top: -vy * s,
        transform: `scale(${s})`,
      }}
    />
  );

  return (
    <div
      ref={wrapRef}
      className={`product-device is-${look} is-${side}`}
      style={
        {
          height,
          '--bar': `${bar}px`,
          '--radius': `${Math.max(6, Math.round(w * WINDOW_RADIUS))}px`,
        } as React.CSSProperties
      }
    >
      {look === 'window' ? (
        <>
          <div className="product-window-bar" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="product-window-glass">{iframe}</div>
        </>
      ) : (
        iframe
      )}
      <div className="product-device-cover" aria-hidden="true" />
    </div>
  );
}
