import { Chapter, Device, Para, Peek, ProductPage, type Ctx, type DemoStep, type Driver } from '../ProductPage';

const PROTOTYPES = '/prototypes/service-atlas';
const BOARDS = '/products/service-atlas';

// Every flow is a desktop tool drawn at 1280 x 1024. In a window that size it sits at 1:1.
const FRAME = { w: 1280, h: 1024 };

// Hides the hotspot hints and the presenter bar, and stops the flow's scrollers
// answering a person.
const css = (scrollers: string) => `
.proto-hints, .proto-toolbar { display: none !important; }
${scrollers} {
  overflow: hidden !important;
  overscroll-behavior: none !important;
  touch-action: none !important;
}`;

// Each flow has its own app.js, and shared/proto.js gives them all window.Proto:
// Proto.reset() puts a flow back where it starts, at once. Made once, outside render,
// so a demo isn't restarted.

// 01, Portfolio Tool for Sales Engineers (window.App). Its dropdowns open on mousedown.
const SALES_TOOL: Driver = {
  ready: (win) => !!win.Proto?.stage && !!win.App,
  css: css('.scroller, .dp__scroll'),
  reset: ({ win }) => win.Proto.reset(),
  scroller: (el) => el.closest('.scroller, .dp__scroll') as HTMLElement | null,
  pointer: true,
};

// 02, Portfolio Tool for Service Product Managers.
const SERVICE_TOOL: Driver = {
  ready: (win) => !!win.Proto?.stage && !!win.__p02,
  css: css('.scroller, .rail'),
  reset: ({ win }) => win.Proto.reset(),
  scroller: (el) => el.closest('.scroller') as HTMLElement | null,
};

// 03, Portfolio Visualizer in the customer meeting. Nothing on it scrolls.
const SALES_VIEW: Driver = {
  ready: (win) => !!win.Proto?.stage && !!win.PV,
  css: css('.sc-scroll'),
  reset: ({ win }) => win.Proto.reset(),
  scroller: () => null,
};

// 04, Portfolio Visualizer, My service (#flow-5). Nothing on it scrolls.
const SERVICE_VIEW: Driver = {
  ready: (win) => !!win.Proto?.stage && !!win.PV?.F5?.s,
  css: css('.dd__scroll, .scard__scroll'),
  reset: ({ win }) => win.Proto.reset(),
  scroller: () => null,
};

// Drags a value's slider from none to full, with the dot under the pointer all the
// way. The slider follows pointerdown and pointermove, so it gets those.
async function slide(ctx: Ctx, key: string) {
  const el = ctx.doc.querySelector(`.vs[data-k="${key}"]`);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const y = r.top + r.height / 2;
  // None and full, where the slider's own maths puts them (73 and 148 px in).
  const x0 = r.left + 13;
  const x1 = r.left + 88;
  const dot = ctx.doc.createElement('span');
  dot.className = 'demo-tap is-fixed';
  dot.style.cssText = `left:${x0}px;top:${y}px;animation:none;transition:opacity 300ms ease`;
  ctx.doc.body.appendChild(dot);
  ctx.fire(el, 'pointerdown', { x: x0, y });
  let x = x0;
  for (let i = 1; i <= 18 && ctx.alive(); i++) {
    await ctx.sleep(40);
    x = x0 + ((x1 - x0) * i) / 18;
    dot.style.left = `${x}px`;
    ctx.fire(el, 'pointermove', { x, y });
  }
  ctx.fire(el, 'pointerup', { x, y });
  dot.style.opacity = '0';
  window.setTimeout(() => dot.remove(), 320);
}

function Screen({ page, drive, demo, side, label }: { page: string; drive: Driver; demo: DemoStep[]; side: 'left' | 'right'; label: string }) {
  return (
    <Device
      src={`${PROTOTYPES}/${page}`}
      driver={drive}
      demo={demo}
      look="window"
      frame={FRAME}
      side={side}
      label={label}
    />
  );
}

// What each screen shows while its chapter is on screen. Selectors are the flows' own
// (app.js, index.html).
const VALUES_DD = '.dd[data-dd="values"]';

const EXPLORE: DemoStep[] = [
  // The update slides in 2 s after the start.
  { wait: 2700 },
  { tap: '#notif' },
  { wait: 2600 },
  { scrollBy: 420, in: '.dp__scroll' },
  { wait: 1800 },
  { tap: '.dp__close' },
  { wait: 900 },
  { tap: `${VALUES_DD} .dd__input` },
  { wait: 700 },
  { tap: `${VALUES_DD} .dd__opt[data-v="Reliability"]` },
  { wait: 1500 },
  { tap: `${VALUES_DD} .dd__input` },
  { wait: 700 },
  { tap: `${VALUES_DD} .dd__opt[data-v="Cost-effective"]` },
  { wait: 2600 },
  { tap: '.card[data-id="prev"] [data-act="compare"]' },
  { wait: 1300 },
  { tap: '.card[data-id="recon"] [data-act="select"]' },
  { wait: 3400 },
  { tap: '.dp__close' },
  { wait: 800 },
  { tap: '#menuBtn' },
  { wait: 2200 },
  { tap: '.axis[data-axis="x"] .axis__btn' },
  { wait: 700 },
  { tap: '.axis[data-axis="x"] .axis__opt[data-v="Availability"]' },
  { wait: 2200 },
  { tap: '#menuBtn' },
  { wait: 900 },
  { tap: '#resetFilters' },
  { wait: 1200 },
];

const CV_DD = '[data-dd="cv"]';
const param = (key: string, value: string): DemoStep[] => [
  { tap: `#params [data-dd="${key}"] .dd-field` },
  { wait: 450 },
  { tap: `#params [data-dd="${key}"] .dd-item[data-opt="${value}"]` },
  { wait: 400 },
];

const CONNECT: DemoStep[] = [
  { wait: 700 },
  { tap: '.tab[data-tab="filters"]' },
  { wait: 1500 },
  { hover: '.node[data-id="rc"] .hit' },
  { wait: 2600 },
  { leave: '.node[data-id="rc"] .hit' },
  { wait: 500 },
  { tap: `${CV_DD} .dd-field` },
  { wait: 600 },
  { tap: `${CV_DD} .dd-item[data-opt="Increased Reliability"]` },
  { wait: 2500 },
  { tap: `${CV_DD} .dd-field` },
  { wait: 600 },
  { tap: `${CV_DD} .dd-item[data-opt="Cost-effectiveness"]` },
  { wait: 2800 },
  { tap: '.tab[data-tab="views"]' },
  { wait: 1400 },
  ...param('x', 'Cost-effectiveness'),
  ...param('y', 'Increased Reliability'),
  { wait: 1800 },
  { tap: '.radio[data-graph="radar"]' },
  { wait: 1100 },
  ...param('c', 'Increased Reliability'),
  ...param('d', 'Quality'),
  ...param('e', 'Safety'),
  { wait: 2400 },
  // Back to the map, and the values cleared, before the demo starts over.
  { tap: '.tab[data-tab="filters"]' },
  { wait: 1300 },
  { tap: `${CV_DD} .dd-field` },
  { wait: 500 },
  { tap: `${CV_DD} [data-clear]` },
  { wait: 1300 },
];

const SELL_DOT = '#mapLayer > button.dot';

const MEASURE: DemoStep[] = [
  { wait: 4500 },
  { tap: SELL_DOT },
  { wait: 2800 },
  { tap: SELL_DOT },
  { wait: 1300 },
  { tap: '.tab--graph' },
  { wait: 2600 },
  { tap: '.tab--map' },
  { wait: 1000 },
  { scrollBy: 880, in: '.scroller' },
  { wait: 2200 },
  { tap: '#cvEdit' },
  { wait: 1400 },
  { tap: '#cvTile' },
  { wait: 1100 },
  { tap: '#cvGhost' },
  { wait: 1600 },
  { tap: '#cvSave' },
  { wait: 2000 },
  { scrollBy: -1100, in: '.scroller' },
  { wait: 600 },
];

const REFINE: DemoStep[] = [
  { wait: 1800 },
  { hover: '.hs[data-hotspot="PM"]' },
  { wait: 2400 },
  { tap: '.hs[data-hotspot="PM"]' },
  { wait: 1800 },
  { tap: '.hs[data-hotspot="VAL"]' },
  { wait: 3800 },
  { tap: '#editTrack' },
  { wait: 1500 },
  { run: (ctx) => slide(ctx, 'CE') },
  { wait: 2600 },
  { tap: '#editTrack' },
  { wait: 1600 },
];

export default function ServiceAtlasPage() {
  return (
    <ProductPage
      name="Service Atlas"
      line="Turns ABB's services for drives into one shared map"
      meta="ABB Motion, team project, 5 months"
      film="service-atlas-full.mp4"
      poster="service-atlas-poster.webp"
      pdf={{ href: '/pdfs/service-atlas.pdf', name: 'Riccardo-Grossi-Service-Atlas.pdf' }}
    >
      <Chapter title="Abstract">
        <Para>
          Service Atlas helps ABB's Sales Engineers and Service Product Managers understand,
          manage and explain a complex portfolio of services for frequency converters, or drives.
          It brings drives, services, customer values and scenarios together in a single set of
          data, with two views: one for the conversation with a customer, and one for managing the portfolio
          behind it.
        </Para>
      </Chapter>

      <Chapter title="Brief">
        <Para>
          ABB Motion offers a wide range of services for drives, across drive types, stages of
          their life, customer segments and regions. Service Product Managers define, update and
          evaluate these services. Sales Engineers turn them into clear, value-based
          recommendations when they meet a customer.
        </Para>
        <Para>
          As the brief set out, what both roles needed was scattered across spreadsheets,
          documents and internal systems. That made it hard to judge a service's potential, compare offers, or
          explain their value the same way twice. The challenge was one shared tool that lets both
          roles define, see and use the portfolio.
        </Para>
      </Chapter>

      <Chapter title="Research">
        <Para>
          We started with ABB's own material, its service matrices, customer value frameworks and
          drive lifecycle data, to learn how the portfolio is built and the language used to talk
          about it. A{' '}
          <Peek src={`${BOARDS}/system-map.webp`} ratio={1040 / 764}>
            system map
          </Peek>{' '}
          turned it into relations between three domains: drives, services and customers.
        </Para>
        <Para>
          Interviews with both roles showed a tension. Sales Engineers need speed and clarity in
          front of a customer, Service Product Managers need depth and control over the whole
          portfolio, and a single interface would fail both. So Service Atlas became one set of
          data with two perspectives, followed here from the sales side first, then from the
          portfolio side.
        </Para>
      </Chapter>

      <Chapter
        title="Preparing the offer"
        device={<Screen page="01-portfolio-tool-sales/index.html?clean" drive={SALES_TOOL} demo={EXPLORE} side="right" label="Service Atlas prototype, Portfolio Tool for Sales Engineers" />}
      >
        <Para>
          A Sales Engineer's work often starts with an update: a service has changed, and the
          tool says so in a rail beside the services. Opening it shows the service card, with the
          drives it fits, the values it delivers and what's new.
        </Para>
        <Para>
          To prepare a meeting, filters follow the customer's situation: what they value, their
          scenario, their drive. Choose reliability, then cost-effectiveness, and the list narrows
          to the services that deliver both, best match first. Any two can be compared side by
          side, or placed on a graph.
        </Para>
      </Chapter>

      <Chapter
        title="With the customer"
        device={<Screen page="03-portfolio-visualizer-sales/index.html?clean" drive={SALES_VIEW} demo={CONNECT} side="left" label="Service Atlas prototype, Portfolio Visualizer for customer meetings" />}
      >
        <Para>
          In front of the customer, the Sales Engineer moves to the Portfolio Visualizer, the side
          made for the customer to see. Every service is a dot, grouped as repair, modernization
          or maintenance, and hovering one brings up what it does.
        </Para>
        <Para>
          Choosing what the customer values rearranges the map around it: the services that
          deliver it link to it, the rest fade, and the best fits grow. The same services can turn
          into graphs, between two values or across five, so the recommendation is something both
          sides can see.
        </Para>
      </Chapter>

      <Chapter
        title="Behind the portfolio"
        device={<Screen page="02-portfolio-tool-service/index.html?clean" drive={SERVICE_TOOL} demo={MEASURE} side="right" label="Service Atlas prototype, Portfolio Tool for Service Product Managers" />}
      >
        <Para>
          On the other side, Service Product Managers start from how each service performs: on-time
          delivery, service performance and growth forecast, by period, region, drive and frame
          size.
        </Para>
        <Para>
          Below are the segments, scenarios and customer values a service covers. When a value
          changes, say cost-effectiveness goes from medium to high, the change is saved, approved,
          and reaches Sales Engineers as an update, like the one their work started from.
        </Para>
      </Chapter>

      <Chapter
        title="Shaping a service"
        device={<Screen page="04-portfolio-visualizer-service/index.html?clean#flow-5" drive={SERVICE_VIEW} demo={REFINE} side="left" label="Service Atlas prototype, Portfolio Visualizer for Service Product Managers" />}
      >
        <Para>
          The Visualizer has a side for Service Product Managers too. My service places a service
          among three clusters: its values, drive types and scenarios. Opening its values spreads
          them into a network. The ones it covers fully sit large on solid links, the ones it
          covers in part hang on dashed links, and the rest wait at the edge.
        </Para>
        <Para>
          With editing on, each value gets a slider in three steps. Dragging cost-effectiveness to
          full pulls it in toward the service and turns its link solid, so a change of strategy is
          something you can see.
        </Para>
      </Chapter>

      <Chapter title="Testing">
        <Para>
          We tested Service Atlas with experienced Sales Engineers and Service Product Managers at
          ABB, through realistic tasks like proposing services in a pre-sales meeting, or
          reviewing and updating an offer. Testing showed where the views could be clearer and
          quicker to read, and fed straight into the next iterations.
        </Para>
        <Para>
          Alongside it, we tried both familiar and more experimental ways of drawing services,
          values and insights, to learn which help people explore and decide. To respect
          confidentiality, drive and service names in the prototypes are anonymized.
        </Para>
      </Chapter>
    </ProductPage>
  );
}
