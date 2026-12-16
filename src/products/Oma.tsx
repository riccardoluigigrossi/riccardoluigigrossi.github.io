import { Chapter, Device, Para, Peek, ProductPage, type DemoStep, type Driver } from '../ProductPage';

const PROTOTYPE = '/prototypes/oma/prototype.html';
const BOARDS = '/products/oma';

// The prototype's 1440px desktop layout at full size, in a 4:3 window.
const FRAME = { w: 1440, h: 1080 };

// Hides the build helpers, and stops the privacy notice's scroller answering a person.
const CSS = `
.proto-menu { display: none !important; }
.hint-hotspots :is([data-go], [data-action], button, a, input, .hotspot) { animation: none !important; }
.oma-modal-layer {
  overflow: hidden !important;
  overscroll-behavior: none !important;
  touch-action: none !important;
}`;

// The prototype's own API (window.Oma, js/app.js): a screen router with a little shared
// state. Each window starts on a screen, with params if given. Made once per window, outside
// render, so a demo isn't restarted.
function driver(start: string, params?: Record<string, string>): Driver {
  return {
    ready: (win) => !!win.Oma,
    css: CSS,
    reset: async ({ win, doc, sleep }) => {
      const O = win.Oma;
      // A screen still fading in would make Oma queue the next one.
      for (let i = 0; i < 20 && doc.querySelector('#stage .screen.is-entering'); i++) await sleep(50);
      // Nothing booked, so a nurse's confirmation from the last round can't arrive.
      O.set({ visit: 'review', booked: false, confirmationScheduled: false });
      doc.querySelectorAll('.oma-toast, .oma-modal-layer').forEach((n) => n.remove());
      await O.go(start, { force: true, transition: 'instant', params });
    },
    // The header, the privacy notice and the notification stay put: only the page scrolls.
    scroller: (el) =>
      el.closest('.oma-nav, .oma-modal-layer, .oma-toast') ? null : (el.ownerDocument.scrollingElement as HTMLElement | null),
  };
}

const AT_SIGN_IN = driver('eid');
const AT_HOME = driver('home');
const AT_CHAT = driver('chat', { from: 'listening' });
const AT_BOOKING = driver('options');
const AT_HEALTH = driver('health');

// Each window opens on its demo's first screen (the chat already finished, until it
// plays).
function Window({ hash, drive, demo, side, label }: { hash: string; drive: Driver; demo: DemoStep[]; side: 'left' | 'right'; label: string }) {
  return <Device src={`${PROTOTYPE}#/${hash}`} driver={drive} demo={demo} look="window" frame={FRAME} side={side} label={label} />;
}

// What each window shows while its chapter is on screen. Selectors are the
// prototype's own (js/screens/*.js).
const SIGN_IN: DemoStep[] = [
  { wait: 2400 },
  { tap: '.eid-tile[data-method="nordea"]' },
  { wait: 3800 },
  { tap: '.prof__continue' },
  { wait: 4800 },
  { tap: '.onb-privacy__accept' },
  { wait: 700 },
  { wait: 2000 },
  { tap: '[data-review="0"]' },
  { wait: 3600 },
  { scrollTo: '.hist__logo--mehilainen', offset: 130 },
  { wait: 500 },
  { tap: '[data-review="3"]' },
  { wait: 3600 },
];

// Home stays at the top: the mic is tapped, and what the patient says goes straight to Oma's
// listening screen, then the chat.
const HOME: DemoStep[] = [
  { wait: 4200 },
  { tap: '.ask .mic' },
  { wait: 5500 },
];

// The conversation plays on its own timer, three exchanges, then the booking button.
const CHAT: DemoStep[] = [
  { wait: 3000 },
  { wait: 3300 },
  { wait: 6200 },
  { tap: '.chat__book' },
  { wait: 2000 },
];

const BOOKING: DemoStep[] = [
  { wait: 2400 },
  { scrollBy: 700 },
  { wait: 2800 },
  { scrollBy: -700 },
  { wait: 800 },
  { tap: '.book-card[data-option="previous"] .book-pill' },
  { wait: 1600 },
  { tap: '.book-card[data-option="previous"] .slot[data-slot="0"]' },
  { wait: 1700 },
  // The nurse's confirmation arrives seven seconds after the request.
  { wait: 7600 },
  { tap: '.oma-toast' },
  { wait: 3800 },
];

const HEALTH: DemoStep[] = [
  { wait: 4200 },
  { scrollTo: '.health__cell--meas', offset: 110 },
  { wait: 2200 },
  { tap: '.bp-card__details' },
  { wait: 3000 },
  { tap: '.oma-nav__tab[data-tab="visits"]' },
  { wait: 2400 },
  { tap: '.manage__btn' },
  { wait: 2000 },
  { tap: '.manage__btn' },
  { wait: 500 },
  { tap: '.visits__confirmed-card .visit-row-card__link' },
  { wait: 2600 },
  { scrollBy: 640 },
  { wait: 3000 },
];

export default function OmaPage() {
  return (
    <ProductPage
      name="Oma"
      line="From how you feel to a confirmed visit"
      meta="Service Design Challenge, team project, 6 months"
      film="oma-full.mp4"
      poster="oma-poster.webp"
      pdf={{ href: '/pdfs/oma.pdf', name: 'Riccardo-Grossi-Oma.pdf' }}
    >
      <Chapter title="Abstract">
        <Para>
          Oma is a service concept that makes Finland's public primary healthcare easier to
          reach. In one place, people can say how they feel, be guided to the right care, book a
          visit and keep their health history together. It isn't a new parallel system but a
          layer on top of the services Finland already has, where AI helps with coordination and
          people make the decisions. The concept was developed as part of the international
          Service Design Challenge.
        </Para>
      </Chapter>

      <Chapter title="Challenge">
        <Para>
          Finland is often seen as having one of the most advanced healthcare systems in Europe.
          Behind that, its public primary healthcare is deeply fragmented. Structural reforms,
          regional digital platforms, staff shortages and the split between public, private and
          occupational healthcare make it hard to access, most of all for people with no
          alternative.
        </Para>
        <Para>
          About 4% of the population has unmet medical needs, among the highest shares in Europe,
          and long waits, uncertainty and scattered digital services weigh most on vulnerable
          groups. So we asked how digital services could make public primary healthcare more
          accessible, more continuous and easier to trust.
        </Para>
      </Chapter>

      <Chapter title="Research">
        <Para>
          We mapped the system from desk research on policies, reforms, access flows and digital
          infrastructure. The{' '}
          <Peek src={`${BOARDS}/system-map.webp`} ratio={1100 / 701}>
            system map
          </Peek>{' '}
          showed where people fall through the cracks, most of all when occupational healthcare
          ends and they come to depend on public services with little continuity.
        </Para>
        <Para>
          Then we listened. We interviewed medical staff about the constraints behind their
          decisions, and patients about finding their way through the system, and ran a workshop
          mapping care journeys outside occupational healthcare. The{' '}
          <Peek src={`${BOARDS}/thematic-analysis.webp`} ratio={1000 / 641}>
            thematic analysis
          </Peek>{' '}
          kept returning to the same issues: fragmented access, long waits, no continuity and a
          lot of uncertainty.
        </Para>
        <Para>
          That shaped Oma as one guided, continuous experience instead of a sequence of separate
          steps. It brings together the services that already exist, Suomi.fi, Omaolo and the
          healthcare providers, and makes clear what happens next, when, and who is responsible.
        </Para>
      </Chapter>

      <Chapter
        title="Signing in"
        device={<Window hash="eid" drive={AT_SIGN_IN} demo={SIGN_IN} side="right" label="Oma prototype, sign in" />}
      >
        <Para>
          Oma starts with Suomi.fi e-Identification, the sign-in that Finland's public e-services
          share. Before fetching anything, it asks the patient's consent to bring in records from
          private healthcare providers, a consent they can decline, or withdraw at any time.
        </Para>
        <Para>
          Then it shows what it found, visit by visit, from providers like Terveystalo and
          Mehiläinen, so the patient can check that the history is right. From here on, it's all
          in one place.
        </Para>
      </Chapter>

      <Chapter
        title="Asking for help"
        device={<Window hash="home" drive={AT_HOME} demo={HOME} side="left" label="Oma prototype, Home" />}
      >
        <Para>
          Home opens with a question rather than a menu: how are you? It's one way in, whatever
          the problem. Patients can type, speak, or tap a common symptom like flu or fever, and
          Oma takes it from there.
        </Para>
        <Para>
          Below are the upcoming visits and where each one stands, and an inbox with what's new,
          like a prescription, so nothing arrives by surprise.
        </Para>
      </Chapter>

      <Chapter
        title="Talking it through"
        device={<Window hash="chat?final=1" drive={AT_CHAT} demo={CHAT} side="right" label="Oma prototype, chat" />}
      >
        <Para>
          The patient describes how they feel in their own words. Oma asks follow-up questions
          to understand the situation and, when the symptoms call for it, explains why it's time
          to see a doctor.
        </Para>
        <Para>
          A language model assists the conversation and healthcare professionals review every
          case, so it's people who decide where the patient goes next. Oma is meant to answer at any
          hour, in several languages, online or by phone.
        </Para>
      </Chapter>

      <Chapter
        title="Choosing care"
        device={<Window hash="options" drive={AT_BOOKING} demo={BOOKING} side="left" label="Oma prototype, booking" />}
      >
        <Para>
          When it's time to book, the patient chooses how: with the doctor seen before, at the
          nearest health station, or at whichever is free first. Each option names the doctor, the place
          and the first available time.
        </Para>
        <Para>
          Once a time is picked, the request goes to a nurse, who confirms it within about half an
          hour. A notification arrives, and on Home the visit turns from under review to
          confirmed, with the address and the doctor.
        </Para>
      </Chapter>

      <Chapter
        title="After the visit"
        device={<Window hash="health" drive={AT_HEALTH} demo={HEALTH} side="right" label="Oma prototype, Your Health" />}
      >
        <Para>
          Care doesn't end with the visit. Your Health keeps what came out of it together: a new
          diagnosis explained in plain words, prescriptions and their status, measurements over
          time, and medical reports with their date and doctor.
        </Para>
        <Para>
          Your Visits puts every appointment on one timeline, past, ongoing and upcoming, with
          what to bring and a way to ask for follow-up care. So whoever the patient sees next can
          pick up where the last visit left off.
        </Para>
        <Para>
          A{' '}
          <Peek src={`${BOARDS}/service-blueprint.webp`} ratio={1920 / 663} width={960}>
            service blueprint
          </Peek>{' '}
          brought the concept together, showing how what people see and what
          happens behind it could line up across the whole journey, within the institutions that
          exist today.
        </Para>
      </Chapter>
    </ProductPage>
  );
}
