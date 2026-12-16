import { Chapter, Device, Para, Peek, ProductPage, type Ctx, type DemoStep, type Driver } from '../ProductPage';

const PROTOTYPE = '/prototypes/safety-gate/index.html';
const BOARDS = '/products/safety-gate';

// The prototype draws a silver iPhone with Safari around the page, its screen 393 x 852
// at 24, 20 in a 441 x 892 body, centered in this window. Here it wears EnergyLM's
// iPhone 16 instead (IPHONE below): a black 427 x 886 body around the same screen,
// so the phones on both pages are the same phone.
const FRAME = { w: 480, h: 1000 };
const BODY = { w: 427, h: 886, x: 26.5, y: 57 };

// EnergyLM's iPhone 16, Black (its css/base.css): 17px of black glass and a 4.5px
// aluminium band around the screen, the screen's corners at 55px, the Dynamic Island,
// the antenna lines and the buttons. The prototype's own body, island and shadow go.
const IPHONE = `
.device-body, .device-island, .device-shadow { display: none !important; }
.device {
  left: 7px !important; top: 3px !important; width: 427px !important; height: 886px !important;
  border-radius: 72px; background: #000;
}
.screen {
  left: 17px !important; top: 17px !important; border-radius: 55px !important;
  -webkit-mask-image: -webkit-radial-gradient(white, black);
}
.pp-band {
  position: absolute; inset: 0; z-index: 52; pointer-events: none; border-radius: inherit; padding: 4.5px;
  background:
    linear-gradient(90deg, #6c6d71 0, #3b3c40 1.1px, #232427 2.6px, #2c2d31 4.5px, transparent 4.5px,
      transparent calc(100% - 4.5px), #2c2d31 calc(100% - 4.5px), #232427 calc(100% - 2.6px), #3b3c40 calc(100% - 1.1px), #6c6d71 100%),
    linear-gradient(180deg, #727377 0, #3d3e42 1.1px, #242528 2.6px, #2d2e32 4.5px, transparent 4.5px,
      transparent calc(100% - 4.5px), #2d2e32 calc(100% - 4.5px), #242528 calc(100% - 2.6px), #3d3e42 calc(100% - 1.1px), #66676b 100%),
    #26272a;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
}
.pp-rim { position: absolute; inset: 0; z-index: 53; pointer-events: none; border-radius: inherit; box-shadow: inset 0 0 0 0.6px rgba(255, 255, 255, 0.32); }
.pp-seam {
  position: absolute; z-index: 53; inset: 4.5px; border-radius: 67.5px; pointer-events: none;
  box-shadow: 0 0 0 0.75px rgba(0, 0, 0, 0.95), inset 0 0 0 1px rgba(255, 255, 255, 0.045);
}
.pp-antenna { position: absolute; z-index: 54; width: 4.5px; height: 3px; background: #45464a; pointer-events: none; }
.pp-antenna.l { left: 0; } .pp-antenna.r { right: 0; }
.pp-antenna.t { top: 92px; } .pp-antenna.b { bottom: 92px; }
.pp-hw { position: absolute; z-index: 0; width: 4px; border-radius: 2px; pointer-events: none; }
.pp-hw.l { left: -2.6px; background: linear-gradient(90deg, #5d5e62 0, #3a3b3f 35%, #222326 70%, #2b2c30 100%); }
.pp-hw.r { right: -2.6px; background: linear-gradient(270deg, #5d5e62 0, #3a3b3f 35%, #222326 70%, #2b2c30 100%); }
.pp-action { top: 178px; height: 34px; } .pp-vol-up { top: 247px; height: 63px; }
.pp-vol-down { top: 327px; height: 63px; } .pp-side { top: 275px; height: 100px; }
.pp-island {
  position: absolute; z-index: 300; top: 11px; left: 50%; width: 126px; height: 37.33px; margin-left: -63px;
  border-radius: 18.67px; background: #000; pointer-events: none;
}
.pp-lens {
  position: absolute; top: 50%; right: 13.5px; width: 12px; height: 12px; margin-top: -6px; border-radius: 50%;
  background: radial-gradient(circle at 36% 34%, #343c5e 0%, #1a1f35 24%, #0b0d17 54%, #050506 80%, #0a0a0d 100%);
  box-shadow: 0 0 0 1px #0a0a0c, 0 0 0 1.6px rgba(255, 255, 255, 0.025);
}`;

// The parts of that iPhone, added to the prototype's device once it has loaded.
function dress({ doc }: Ctx) {
  const device = doc.getElementById('device');
  const screen = doc.getElementById('screen');
  if (!device || !screen || device.querySelector('.pp-band')) return;
  device.insertAdjacentHTML(
    'beforeend',
    '<span class="pp-hw l pp-action"></span><span class="pp-hw l pp-vol-up"></span>' +
      '<span class="pp-hw l pp-vol-down"></span><span class="pp-hw r pp-side"></span>' +
      '<span class="pp-band"></span><span class="pp-rim"></span><span class="pp-seam"></span>' +
      '<span class="pp-antenna l t"></span><span class="pp-antenna r t"></span>' +
      '<span class="pp-antenna l b"></span><span class="pp-antenna r b"></span>',
  );
  screen.insertAdjacentHTML('beforeend', '<span class="pp-island"><span class="pp-lens"></span></span>');
}

// Hides the build bar and the splash, and stops the prototype's scrollers answering a
// person.
const CSS = `
.stage-bar, .splash { display: none !important; }
.scroller, .chips {
  overflow: hidden !important;
  overscroll-behavior: none !important;
  touch-action: none !important;
}
${IPHONE}`;

// The demos here play a little slower than on the other pages: there's more to read
// on each screen.
const PACE = 1.35;

// The prototype's own API inside the portfolio (window.SafetyGate, app.js): restart
// goes home, scrolled to the top, with the Safari bar out. Each phone starts on home or
// on the alert, scrolled so the element at (a selector) sits y px from the top of the
// screen. It's set that way as soon as it loads, so it shows its start before it plays.
function driver(page: 'home' | 'alert', at?: string, y = 0): Driver {
  const start = ({ win, doc }: Ctx) => {
    const app = win.SafetyGate;
    app.restart();
    if (page === 'alert') app.openDetail({ instant: true });
    const el = at ? doc.querySelector(at) : null;
    const scroller = el?.closest('.scroller');
    if (el && scroller) scroller.scrollTop += el.getBoundingClientRect().top - scroller.getBoundingClientRect().top - y;
  };
  return {
    ready: (win) => !!win.SafetyGate,
    css: CSS,
    setup: (ctx) => {
      dress(ctx);
      start(ctx);
    },
    reset: start,
    scroller: (el) => el.closest('.scroller') as HTMLElement | null,
    dotHost: (doc) => doc.getElementById('screen'),
    // Its buttons press in on pointerdown.
    pointer: true,
    pace: PACE,
  };
}

const AT_HOME = driver('home');
const AT_ALERT = driver('alert');
const AT_DETAILS = driver('alert', '.why', 96);
const AT_HOW = driver('home', '.how', 120);

// Scrolls the category chips sideways.
const chips = (left: number) => ({ doc, glide }: Ctx) => {
  const row = doc.querySelector('.chips');
  return row ? glide(row, { left }) : undefined;
};

// The prototype's own edge swipe: a finger from the left edge across the screen, with
// a dot that follows it. The alert slides out and home slides back in.
async function swipeBack({ doc, fire, alive, sleep, pace }: Ctx) {
  const screen = doc.getElementById('screen');
  if (!screen) return;
  const r = screen.getBoundingClientRect();
  const y = r.top + r.height * 0.45;
  const x0 = r.left + 10;
  const target = doc.elementFromPoint(x0, y);
  if (!target) return;
  const dot = doc.createElement('span');
  dot.className = 'demo-tap';
  dot.style.cssText = `animation: none; opacity: 1; transition: opacity 300ms; left: 10px; top: ${y - r.top}px;`;
  screen.appendChild(dot);
  fire(target, 'pointerdown', { x: x0, y });
  let x = x0;
  const frames = Math.round(24 * pace);
  for (let i = 1; i <= frames && alive(); i++) {
    await sleep(16);
    x = x0 + (i / frames) * r.width * 0.7;
    fire(target, 'pointermove', { x, y });
    dot.style.left = `${x - r.left}px`;
  }
  if (alive()) fire(target, 'pointerup', { x, y });
  dot.style.opacity = '0';
  window.setTimeout(() => dot.remove(), 400);
}

function Phone({ alert, drive, demo, side, label }: { alert?: boolean; drive: Driver; demo: DemoStep[]; side: 'left' | 'right'; label: string }) {
  return (
    <Device
      src={`${PROTOTYPE}${alert ? '#alert/charmast-portable-charger' : ''}`}
      driver={drive}
      demo={demo}
      look="phone"
      frame={FRAME}
      device={BODY}
      side={side}
      label={label}
    />
  );
}

// What each phone shows while its chapter is on screen. Selectors are the
// prototype's own (index.html).
const HOME: DemoStep[] = [
  { wait: 2400 },
  { run: chips(140) },
  { wait: 1600 },
  { run: chips(0) },
  { wait: 800 },
  { scrollBy: 270, in: '#scrollHome' },
  { wait: 3800 },
  { tap: '#cardCharger' },
  { wait: 2800 },
  { run: swipeBack },
  { wait: 1500 },
  { scrollBy: -1000, in: '#scrollHome' },
  { wait: 900 },
];

const ALERT: DemoStep[] = [
  { wait: 4300 },
  { scrollTo: '.todo', offset: 190 },
  { wait: 1600 },
  { tap: '.todo .btn-outline-light' },
  { wait: 2200 },
  { scrollTo: '.id-panel', offset: 150 },
  { wait: 4800 },
  { scrollBy: -2000, in: '#scrollDetail' },
  { wait: 900 },
];

const DETAILS: DemoStep[] = [
  { wait: 4200 },
  { tap: '.tech-toggle' },
  { wait: 4200 },
  { scrollTo: '.measures', offset: 200 },
  { wait: 4200 },
  { scrollTo: '.why', offset: 96 },
  { wait: 500 },
  { tap: '.tech-toggle' },
  { wait: 900 },
];

// Stays on How Safety Gate works and Take Action, and presses Report product.
const REPORT: DemoStep[] = [
  { wait: 3200 },
  { tap: '.btn-orange', hold: 650 },
  { wait: 3200 },
];

export default function SafetyGatePage() {
  return (
    <ProductPage
      name="Safety Gate"
      line="Shows which products are dangerous, why, and what to do"
      meta="European Product Safety Week, team project, 3 months"
      film="safety-gate-full.mp4"
      poster="safety-gate-poster.webp"
      pdf={{ href: '/pdfs/safety-gate.pdf', name: 'Riccardo-Grossi-Safety-Gate.pdf' }}
    >
      <Chapter title="Abstract">
        <Para>
          A redesign of Safety Gate, the EU's rapid alert system for dangerous non-food products,
          for the people it's meant to protect. It rebuilds alerts for the phone, where they're
          mostly read, around what the risk is, who is affected and what to do, and gives people
          one place to report an unsafe product.
        </Para>
      </Chapter>

      <Chapter title="Context">
        <Para>
          Safety Gate lets national authorities across the EU share alerts about dangerous
          products quickly, and makes those alerts public. In 2025 it published 4,671 of them, the
          most since it began in 2003. Since the General Product Safety Regulation came into force
          in December 2024, its role has grown: consumers have new ways to report, businesses have
          stricter obligations, and online marketplaces take part in enforcement.
        </Para>
        <Para>
          The regulation wants consumers informed and able to act quickly. In practice, many find
          Safety Gate unclear and hard to engage with, or have never heard of it. Our brief was to
          look at it as a public digital platform, and find where design could bring the policy's
          intent and people's needs closer together.
        </Para>
      </Chapter>

      <Chapter title="Research">
        <Para>
          Desk research on EU policy, Safety Gate's documentation and public reports explained
          what the system is for and the rules it works within, but not how people actually use
          it. Field research at European Product Safety Week in Brussels did. Several people who
          work with the system suggested improvements of their own, and a{' '}
          <Peek src={`${BOARDS}/stakeholder-map.webp`} ratio={1100 / 631}>
            stakeholder map
          </Peek>{' '}
          set out what each role expects from it.
        </Para>
        <Para>
          A{' '}
          <Peek src={`${BOARDS}/heuristic-evaluation.webp`} ratio={1100 / 626}>
            heuristic evaluation
          </Peek>{' '}
          of the current site confirmed what we heard: products that are hard to identify, risks
          that don't stand out, expert language, a flat hierarchy and no clear next step. So we
          rebuilt it around a few principles: made for the phone, risks that are clear at once,
          alerts that lead to an action, and room for people to take part.
        </Para>
      </Chapter>

      <Chapter
        title="On the phone"
        device={<Phone drive={AT_HOME} demo={HOME} side="right" label="Safety Gate prototype, home" />}
      >
        <Para>
          Most people come across an alert on their phone, in passing, so the redesign starts
          there. Home starts from a single search, for a product, a brand or an alert, with
          categories to narrow it down.
        </Para>
        <Para>
          Recent alerts come as cards that can be read at a glance: what the product is, what
          measure was taken, and the risk in a few words.
        </Para>
        <Para>
          Each card leads straight to its full alert, so a person can go from noticing a product
          to knowing what to do in a couple of taps.
        </Para>
      </Chapter>

      <Chapter
        title="Risk, then action"
        device={<Phone alert drive={AT_ALERT} demo={ALERT} side="left" label="Safety Gate prototype, alert" />}
      >
        <Para>
          Each alert follows the order a person needs. It starts with the product and the risk,
          stated in one clear line that stands out from the rest.
        </Para>
        <Para>
          Straight after, before any detail, comes what to do about it, with a direct way to act,
          for example to follow a recall.
        </Para>
        <Para>
          Then, how to tell if it's yours: the details to check on the product at home. Where
          information is missing, the alert says so clearly.
        </Para>
      </Chapter>

      <Chapter
        title="Details when needed"
        device={<Phone alert drive={AT_DETAILS} demo={DETAILS} side="right" label="Safety Gate prototype, alert details" />}
      >
        <Para>
          Further down, the danger is explained in everyday words, along with who is most at
          risk, so anyone can understand it without knowing the rules behind it.
        </Para>
        <Para>
          Regulatory and technical details fold away into a section of their own. They're there
          for whoever needs them, while the rest of the alert stays simple.
        </Para>
        <Para>
          Last come the measures already taken, each with its date, so people can see what has
          been done about the product.
        </Para>
      </Chapter>

      <Chapter
        title="Taking part"
        device={<Phone drive={AT_HOW} demo={REPORT} side="left" label="Safety Gate prototype, report" />}
      >
        <Para>
          Beyond alerts, the redesign treats Safety Gate as a place for prevention. Home also
          explains, in a few simple steps, how the system works, from the moment a product is found
          to be unsafe to the moment people are told.
        </Para>
        <Para>
          Under it is one place to report a dangerous product, and every alert ends with a link
          back to it. Today, reports go to different national and regional authorities, each in
          its own way, so a single entry point would also mean redesigning the service behind it,
          to agree who handles what.
        </Para>
        <Para>
          With educational content and safety campaigns alongside, the aim is a Safety Gate that
          people know before they need it.
        </Para>
      </Chapter>
    </ProductPage>
  );
}
