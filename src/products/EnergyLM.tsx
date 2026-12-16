import { Chapter, Device, Para, Peek, ProductPage, type DemoStep, type Driver } from '../ProductPage';

const PROTOTYPE = '/prototypes/energylm/index.html';
const BOARDS = '/products/energylm';

// The prototype's iPhone 16 body, and the window it needs to show that body at full
// size (it drops the frame under 500px wide).
const FRAME = { w: 520, h: 926 };
const BODY = { w: 427, h: 886 };

// Hides the build hints, and stops the prototype's scrollers answering a person.
const CSS = `
.stage { background: transparent !important; }
.hint, .devmenu { display: none !important; }
.view-scroll, .sh-chat, .sh-note-body, .sh-share-body, textarea {
  overflow: hidden !important;
  overscroll-behavior: none !important;
  touch-action: none !important;
}`;

// The prototype's own API (window.App, js/app.js): tabs with a stack of pages each,
// and sheets (overlays) over them. Each phone starts on a tab, with a sheet open if
// overlay is given. Made once per phone, outside render, so a demo isn't restarted.
function driver(tab: string, overlay?: string): Driver {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const top = (A: any) => A.state.stacks[A.state.tab]?.slice(-1)[0]?.el.querySelector('.view-scroll') as HTMLElement | null;
  return {
    ready: (win) => !!win.App,
    css: CSS,
    reset: async ({ win, sleep }) => {
      const A = win.App;
      while (A.state.overlays.length) await A.closeOverlay();
      while (A.state.stacks[A.state.tab].length > 1) await A.back();
      if (A.state.tab !== tab) A.showTab(tab, { instant: true });
      top(A)?.scrollTo({ top: 0 });
      if (overlay) {
        A.openOverlay(overlay, {});
        await sleep(600);
      }
    },
    back: ({ win }) => win.App.back(),
    close: ({ win }) => win.App.closeOverlay(),
    scroller: (el) => el.closest('.view-scroll') as HTMLElement | null,
    dotHost: (doc) => doc.getElementById('screen'),
  };
}

const AT_TODAY = driver('today');
const AT_ASK = driver('today', 'ask-ai');
const AT_ACTIVITIES = driver('activities');
const AT_PATTERNS = driver('patterns');
const AT_YOU = driver('you');

function Phone({ tab, overlay, drive, demo, side, label }: { tab: string; overlay?: string; drive: Driver; demo: DemoStep[]; side: 'left' | 'right'; label: string }) {
  return (
    <Device
      src={`${PROTOTYPE}#screen=${tab}${overlay ? `&overlay=${overlay}` : ''}`}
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
// prototype's own (js/screens/*.js).
const TODAY: DemoStep[] = [
  { wait: 3400 },
  { tap: '[data-expand="obs-heating"]' },
  { wait: 3800 },
  { back: true },
  { wait: 900 },
  { tap: '.td-more' },
  { wait: 9500 },
  { close: true },
  { wait: 900 },
];

const ASK_AI: DemoStep[] = [
  { wait: 2800 },
  { tap: '.sh-chip' },
  { wait: 7500 },
  { close: true },
  { wait: 900 },
  { tap: '.td-note' },
  { wait: 1200 },
  { type: '.sh-note-input', text: 'Had friends over for dinner' },
  { wait: 500 },
  { tap: '.sh-tag:nth-child(2)' },
  { wait: 2400 },
  { close: true },
  { wait: 900 },
];

const ACTIVITIES: DemoStep[] = [
  { wait: 3200 },
  { tap: '[data-expand="activity-heating"]' },
  { wait: 4400 },
  { back: true },
  { wait: 900 },
  { tap: '[data-expand="activity-cooking"]' },
  { wait: 3600 },
  { back: true },
  { wait: 700 },
  { tap: '[data-expand="activity-lighting"]' },
  { wait: 3600 },
  { back: true },
  { wait: 900 },
];

const PATTERNS: DemoStep[] = [
  { wait: 2000 },
  { tap: '.pt-seg-btn[data-period="year"]' },
  { wait: 2400 },
  { tap: '.pt-seg-btn[data-period="all"]' },
  { wait: 2200 },
  { tap: '.pt-seg-btn[data-period="month"]' },
  { wait: 1400 },
  { tap: '[data-expand="pattern-heating"]' },
  { wait: 4800 },
  { tap: '.pt-save' },
  { wait: 2200 },
  { back: true },
  { wait: 900 },
];

const YOU: DemoStep[] = [
  { wait: 1400 },
  { tap: '[data-push="saved-insights"]' },
  { wait: 3600 },
  { back: true },
  { wait: 800 },
  { tap: '[data-push="your-notes"]' },
  { wait: 3600 },
  { back: true },
  { wait: 800 },
  { tap: '[data-push="data-sources"]' },
  { wait: 4600 },
  { back: true },
  { wait: 900 },
];

export default function EnergyLMPage() {
  return (
    <ProductPage
      name="EnergyLM"
      line="Explains what your home uses, when and why"
      meta="Aalto University, team project, 4 months"
      film="energylm-full.mp4"
      poster="energylm-poster.webp"
      pdf={{ href: '/pdfs/energylm.pdf', name: 'Riccardo-Grossi-EnergyLM.pdf' }}
    >
      <Chapter title="Abstract">
        <Para>
          EnergyLM is an AI-mediated energy awareness app that helps people make sense of their
          home's energy use. Instead of charts and totals, it tells the story of a home's energy in plain words,
          recognizes everyday activities like heating and cooking in the meter data, and lets
          people ask questions and add context of their own. The project explores how AI can
          support energy awareness through explanation and reflection, while every decision stays
          with the people at home.
        </Para>
      </Chapter>

      <Chapter title="Brief">
        <Para>
          Most home energy apps rely on monitoring: charts, totals and history. They show plenty
          of data, but it rarely helps people understand what they're looking at, or keeps them
          engaged over time.
        </Para>
        <Para>
          The course, Advanced Topics in Human-Computer Interaction at Aalto University, asked us
          to design a new energy app and to explore ways of bringing AI into it. Rather than decide
          on a role for AI from the start, we kept it an open question: how might AI fit into an
          energy app in a way that is useful, and that feels natural in everyday life at home?
        </Para>
      </Chapter>

      <Chapter title="Research">
        <Para>
          We interviewed people in very different households across Finland, from students in
          shared flats to families with children and working couples. Their lives were different,
          but their motivations and habits overlapped a lot, and we gathered them in a{' '}
          <Peek src={`${BOARDS}/thematic-map.webp`} ratio={857 / 721}>
            thematic map
          </Peek>{' '}
          and{' '}
          <Peek src={`${BOARDS}/persona.webp`} ratio={1036 / 790}>
            user personas
          </Peek>
          .
        </Para>
        <Para>
          Three things stood out. Energy apps felt like passive dashboards, full of data with no
          context. People weren't sure how their everyday actions affected what they used, so they
          relied on habits and assumptions. And they drew a clear line for AI: welcome as a guide
          that explains, intrusive as soon as it takes control. That became the idea behind
          EnergyLM, an app that speaks the language of people rather than the language of the
          meter.
        </Para>
      </Chapter>

      <Chapter
        title="Words first"
        device={<Phone tab="today" drive={AT_TODAY} demo={TODAY} side="right" label="EnergyLM prototype, Today" />}
      >
        <Para>
          So EnergyLM explains first and measures second. It opens with a sentence about what's
          happening at home right now, in the words a person would use. The numbers come after,
          compared with what's usual for that home.
        </Para>
        <Para>
          Under them, short observations look back over the last hours, days and weeks, and each one
          opens into a page that explains it.
        </Para>
        <Para>
          When that isn't enough, Tell me more hands the day to the AI. Its answer walks through
          where the energy went, in the order things happened.
        </Para>
      </Chapter>

      <Chapter
        title="Asking why"
        device={<Phone tab="today" overlay="ask-ai" drive={AT_ASK} demo={ASK_AI} side="left" label="EnergyLM prototype, Ask AI" />}
      >
        <Para>
          People wanted to understand cause and effect on their own terms, so they can simply ask.
          Ask AI is a conversation about their own home, with suggested questions to help people
          start.
        </Para>
        <Para>
          The answers come only from the home's own data and explain it in everyday terms, for
          example linking a rise in use to a colder week. The AI explains and suggests, and any
          change is up to the people at home.
        </Para>
        <Para>
          The meter can't know what's going on in people's lives, so they can tell it. A note
          is a sentence and a few tags, and the AI reads the patterns together with these notes.
          That way, its explanations reflect what actually happened at home.
        </Para>
      </Chapter>

      <Chapter
        title="Everyday activities"
        device={<Phone tab="activities" drive={AT_ACTIVITIES} demo={ACTIVITIES} side="right" label="EnergyLM prototype, Activities" />}
      >
        <Para>
          People think about their home in what they do, so the week's energy is split into
          everyday activities, like heating or cooking, each with its share. Machine learning
          recognizes these activities in the meter data, so nobody has to label anything.
        </Para>
        <Para>
          Each activity opens into its own week, day by day and hour by hour, with a short
          explanation of what's behind it, for example if heating rises on colder mornings. Every
          activity is read the same way, so they're easy to compare.
        </Para>
      </Chapter>

      <Chapter
        title="Over time"
        device={<Phone tab="patterns" drive={AT_PATTERNS} demo={PATTERNS} side="left" label="EnergyLM prototype, Patterns" />}
      >
        <Para>
          Awareness grows over weeks. Patterns shows the month as a calendar, every day lower,
          typical or higher than usual, under a summary of its rhythm. Switching to the year, or to
          all time, zooms the story out.
        </Para>
        <Para>
          Each pattern comes with the numbers that explain it. For example, if heating ramps up
          during a cold spell, it shows how cold it was, how much more energy went into heating,
          and how those weeks compare with milder ones.
        </Para>
        <Para>
          The aim is reflection: seeing causes clearly enough to make a conscious choice. A pattern
          worth remembering can be saved, or shared as an image.
        </Para>
      </Chapter>

      <Chapter
        title="In your hands"
        device={<Phone tab="you" drive={AT_YOU} demo={YOU} side="right" label="EnergyLM prototype, You" />}
      >
        <Para>
          An AI that explains a home has to be open about what it knows. You gathers what people
          keep: the insights they saved, and their notes, which together read like a small diary
          of the moments behind their energy use.
        </Para>
        <Para>
          Data sources says exactly what the app uses, from the meter readings to the local weather
          and the notes, which stay on the device. People choose what the AI can see, and can
          change or remove any of it.
        </Para>
        <Para>
          That's EnergyLM as a whole: an AI that helps people understand their home, while every
          decision stays theirs.
        </Para>
      </Chapter>
    </ProductPage>
  );
}
