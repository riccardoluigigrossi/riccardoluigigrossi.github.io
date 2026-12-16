import { useEffect } from 'react';
import { CELL, styleCell } from './grid';

const TICK_MS = 60;
const SNAKE_CHAR = '#';
const EXIT_PAD_CELLS = 4;
// With roamWhenDone, once the page is eaten it eases down to this pace over
// SLOWDOWN_TICKS steps and wanders, keeping its targets this far from the edges.
const ROAM_TICK_MS = 160;
const SLOWDOWN_TICKS = 24;
const ROAM_MARGIN_CELLS = 2;

type Dir = 'up' | 'down' | 'left' | 'right';
type Cell = { r: number; c: number };
type WordTarget = {
  el: HTMLSpanElement;
  cells: Cell[];
  center: Cell;
};

const DELTA: Record<Dir, [number, number]> = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
};

const OPP: Record<Dir, Dir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

function wrap(n: number, mod: number) {
  return ((n % mod) + mod) % mod;
}

export default function SnakeDestroy({
  targetSelector = '[data-snake-text-box]',
  epicenter,
  initialBody,
  fromSide = false,
  roamWhenDone = false,
}: {
  targetSelector?: string;
  epicenter?: { x: number; y: number } | null;
  initialBody?: Cell[] | null;
  // Crawl in from the left or right edge instead of starting on the page.
  fromSide?: boolean;
  // After the last word, stay and wander the empty screen until unmounted,
  // instead of leaving by the nearest edge.
  roamWhenDone?: boolean;
}) {
  useEffect(() => {
    const root = document.querySelector(targetSelector) as HTMLElement | null;
    if (!root) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cols = Math.max(8, Math.floor(vw / CELL));
    const rows = Math.max(8, Math.floor(vh / CELL));
    const ex = epicenter?.x ?? vw / 2;
    const ey = epicenter?.y ?? vh / 2;

    const createdWordEls: HTMLSpanElement[] = [];
    const words: WordTarget[] = [];

    const effectiveOpacity = (el: Element): number => {
      let op = 1;
      let cur: Element | null = el;
      const stop = root.parentElement;
      while (cur && cur !== stop) {
        const v = parseFloat(window.getComputedStyle(cur).opacity);
        if (!Number.isNaN(v)) op *= v;
        cur = cur.parentElement;
      }
      return op;
    };

    const processedNodes = new WeakSet<Text>();

    const addBlock = (
      el: HTMLSpanElement,
      rect: { left: number; top: number; right: number; bottom: number; width: number; height: number },
    ) => {
      const cMin = Math.max(0, Math.floor(rect.left / CELL));
      const cMax = Math.min(cols - 1, Math.floor((rect.right - 1) / CELL));
      const rMin = Math.max(0, Math.floor(rect.top / CELL));
      const rMax = Math.min(rows - 1, Math.floor((rect.bottom - 1) / CELL));
      if (cMax < cMin || rMax < rMin) return;
      const cells: Cell[] = [];
      for (let rr = rMin; rr <= rMax; rr++) {
        for (let cc = cMin; cc <= cMax; cc++) {
          cells.push({ r: rr, c: cc });
        }
      }
      const center: Cell = {
        r: Math.max(0, Math.min(rows - 1, Math.floor((rect.top + rect.height / 2) / CELL))),
        c: Math.max(0, Math.min(cols - 1, Math.floor((rect.left + rect.width / 2) / CELL))),
      };
      words.push({ el, cells, center });
    };

    const styleFromTemplate = (
      span: HTMLSpanElement,
      style: CSSStyleDeclaration,
      rect: { left: number; top: number },
      isUnderlined: boolean,
      ancestorOpacity: number,
    ) => {
      const s = span.style;
      s.position = 'fixed';
      s.left = `${rect.left}px`;
      s.top = `${rect.top}px`;
      s.pointerEvents = 'none';
      s.whiteSpace = 'nowrap';
      s.fontFamily = style.fontFamily;
      s.fontSize = style.fontSize;
      s.fontWeight = style.fontWeight;
      s.fontStyle = style.fontStyle;
      s.lineHeight = style.lineHeight;
      s.letterSpacing = style.letterSpacing;
      s.color = style.color;
      if (ancestorOpacity < 1) s.opacity = String(ancestorOpacity);
      s.zIndex = '50';
      s.transition = 'opacity 160ms ease-out';
      if (isUnderlined) {
        s.textDecorationLine = 'underline';
        s.textDecorationColor = style.textDecorationColor;
      }
    };

    const links = Array.from(root.querySelectorAll('a')) as HTMLAnchorElement[];
    for (const link of links) {
      if (link.closest('[data-snake-skip]')) continue;
      const range = document.createRange();
      range.selectNodeContents(link);
      const rects = Array.from(range.getClientRects()).filter(
        (r) => r.width > 0 && r.height > 0,
      );
      if (rects.length !== 1) continue;
      const text = (link.textContent ?? '').trim();
      if (!text) continue;

      const lw = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
      let inner: Node | null;
      while ((inner = lw.nextNode())) processedNodes.add(inner as Text);

      const style = window.getComputedStyle(link);
      const isUnderlined = style.textDecorationLine.includes('underline');
      const span = document.createElement('span');
      span.textContent = text;
      styleFromTemplate(span, style, rects[0], isUnderlined, effectiveOpacity(link));
      document.body.appendChild(span);
      createdWordEls.push(span);
      addBlock(span, rects[0]);
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      if (processedNodes.has(node as Text)) continue;
      const text = node.nodeValue ?? '';
      if (!text.trim()) continue;
      const parent = (node as Text).parentElement;
      if (!parent) continue;
      if (parent.closest('[data-snake-skip]')) continue;
      const parentRect = parent.getBoundingClientRect();
      if (parentRect.width === 0 || parentRect.height === 0) continue;
      const style = window.getComputedStyle(parent);
      const isUnderlined = style.textDecorationLine.includes('underline');

      const ancestorOpacity = effectiveOpacity(parent);
      const wordRegex = /\S+/g;
      let match: RegExpExecArray | null;
      while ((match = wordRegex.exec(text)) !== null) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const rects = range.getClientRects();
        for (let i = 0; i < rects.length; i++) {
          const r = rects[i];
          if (r.width === 0 || r.height === 0) continue;
          const span = document.createElement('span');
          span.textContent = match[0];
          styleFromTemplate(span, style, r, isUnderlined, ancestorOpacity);
          document.body.appendChild(span);
          createdWordEls.push(span);
          addBlock(span, r);
        }
      }
    }

    for (let i = words.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [words[i], words[j]] = [words[j], words[i]];
    }

    const prevVisibility = root.style.visibility;
    root.style.visibility = 'hidden';
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const epCell: Cell = {
      r: Math.max(0, Math.min(rows - 1, Math.floor(ey / CELL))),
      c: Math.max(0, Math.min(cols - 1, Math.floor(ex / CELL))),
    };
    let dir: Dir = 'right';
    const clamp = (cell: Cell): Cell => ({
      r: Math.max(0, Math.min(rows - 1, cell.r)),
      c: Math.max(0, Math.min(cols - 1, cell.c)),
    });
    let snake: Cell[];
    if (fromSide) {
      // Head just inside the edge, the rest of the body still off screen.
      const r = Math.floor(rows / 3 + Math.random() * (rows / 3));
      const fromLeft = Math.random() < 0.5;
      dir = fromLeft ? 'right' : 'left';
      snake = (fromLeft ? [0, -1, -2] : [cols - 1, cols, cols + 1]).map((c) => ({ r, c }));
    } else {
      snake =
        initialBody && initialBody.length > 0
          ? initialBody.map(clamp)
          : [
              { r: epCell.r, c: epCell.c },
              { r: epCell.r, c: wrap(epCell.c - 1, cols) },
              { r: epCell.r, c: wrap(epCell.c - 2, cols) },
            ];
    }

    const snakeEls: HTMLSpanElement[] = [];
    const bodyColor = getComputedStyle(document.body).color;

    const makeSegment = (): HTMLSpanElement => {
      const el = document.createElement('span');
      styleCell(el, bodyColor);
      el.style.position = 'fixed';
      el.style.zIndex = '200';
      el.textContent = SNAKE_CHAR;
      document.body.appendChild(el);
      return el;
    };

    const positionSegment = (el: HTMLSpanElement, cell: Cell) => {
      el.style.left = `${cell.c * CELL}px`;
      el.style.top = `${cell.r * CELL}px`;
    };

    for (const seg of snake) {
      const el = makeSegment();
      positionSegment(el, seg);
      snakeEls.push(el);
    }

    let nextWordIdx = 0;
    let exiting = false;
    let exitDir: Dir = 'right';

    const pickDirToward = (target: Cell, current: Dir, head: Cell): Dir => {
      const dc = target.c - head.c;
      const dr = target.r - head.r;
      const horizFirst = Math.abs(dc) >= Math.abs(dr);
      const horizDir: Dir | null = dc > 0 ? 'right' : dc < 0 ? 'left' : null;
      const vertDir: Dir | null = dr > 0 ? 'down' : dr < 0 ? 'up' : null;
      const order: (Dir | null)[] = horizFirst
        ? [horizDir, vertDir]
        : [vertDir, horizDir];
      for (const d of order) {
        if (d && OPP[d] !== current) return d;
      }
      return current;
    };

    const pickExitDir = (head: Cell, current: Dir): Dir => {
      const candidates: { d: Dir; dist: number }[] = [
        { d: 'right', dist: cols - 1 - head.c },
        { d: 'left', dist: head.c },
        { d: 'down', dist: rows - 1 - head.r },
        { d: 'up', dist: head.r },
      ];
      candidates.sort((a, b) => a.dist - b.dist);
      for (const c of candidates) {
        if (OPP[c.d] !== current) return c.d;
      }
      return current;
    };

    const allOffscreen = (): boolean =>
      snake.every(
        (c) =>
          c.r < -EXIT_PAD_CELLS ||
          c.r > rows + EXIT_PAD_CELLS ||
          c.c < -EXIT_PAD_CELLS ||
          c.c > cols + EXIT_PAD_CELLS,
      );

    // Roaming: heading for one random spot after another, at an easy pace.
    let roaming = false;
    let roamTicks = 0;
    let roamTarget: Cell = { r: 0, c: 0 };
    let roamBudget = 0;

    const pickRoamTarget = (head: Cell) => {
      const m = ROAM_MARGIN_CELLS;
      let t: Cell = head;
      // Off its current row and column, so the way there always has a turn in it.
      for (let i = 0; i < 8; i++) {
        t = {
          r: m + Math.floor(Math.random() * (rows - 2 * m)),
          c: m + Math.floor(Math.random() * (cols - 2 * m)),
        };
        if (t.r !== head.r && t.c !== head.c) break;
      }
      roamTarget = t;
      // Enough steps to get there the long way round, but it never circles for ever.
      roamBudget = 2 * (rows + cols);
    };

    const pickRoamDir = (head: Cell): Dir => {
      roamBudget--;
      if ((head.r === roamTarget.r && head.c === roamTarget.c) || roamBudget <= 0) {
        pickRoamTarget(head);
      }
      // The tail moves on this tick, so its cell is free.
      const body = new Set(snake.slice(0, -1).map((cl) => `${cl.r}:${cl.c}`));
      let best = dir;
      let bestScore = Infinity;
      for (const d of ['up', 'down', 'left', 'right'] as Dir[]) {
        if (d === OPP[dir]) continue;
        const r = head.r + DELTA[d][0];
        const c = head.c + DELTA[d][1];
        let score = Math.abs(roamTarget.r - r) + Math.abs(roamTarget.c - c);
        // Long straight runs read as calm, so it only turns when going on stops helping.
        if (d !== dir) score += 0.8;
        if (r < 0 || r >= rows || c < 0 || c >= cols) score += 1000;
        else if (body.has(`${r}:${c}`)) score += 100;
        score += Math.random() * 0.3;
        if (score < bestScore) {
          bestScore = score;
          best = d;
        }
      }
      return best;
    };

    const nextDelay = () =>
      roaming
        ? TICK_MS + (ROAM_TICK_MS - TICK_MS) * Math.min(1, roamTicks / SLOWDOWN_TICKS)
        : TICK_MS;

    let timerId = 0;
    // Moves one step; false once it has left the screen for good.
    const tick = (): boolean => {
      if (!exiting && !roaming && nextWordIdx >= words.length) {
        if (roamWhenDone) {
          roaming = true;
          pickRoamTarget(snake[0]);
        } else {
          exiting = true;
          exitDir = pickExitDir(snake[0], dir);
        }
      }

      let nextDir: Dir;
      if (roaming) {
        roamTicks++;
        nextDir = pickRoamDir(snake[0]);
      } else if (exiting) {
        nextDir = exitDir;
      } else {
        nextDir = pickDirToward(words[nextWordIdx].center, dir, snake[0]);
      }
      dir = nextDir;

      const [dr, dc] = DELTA[dir];
      const head = snake[0];
      const rawR = head.r + dr;
      const rawC = head.c + dc;
      const newHead: Cell = exiting
        ? { r: rawR, c: rawC }
        : { r: wrap(rawR, rows), c: wrap(rawC, cols) };

      let grew = false;
      if (!exiting && nextWordIdx < words.length) {
        const target = words[nextWordIdx];
        if (
          target.cells.some((cl) => cl.r === newHead.r && cl.c === newHead.c)
        ) {
          target.el.style.opacity = '0';
          const dying = target.el;
          window.setTimeout(() => dying.remove(), 200);
          nextWordIdx++;
          grew = true;
        }
      }

      snake.unshift(newHead);
      if (!grew) snake.pop();

      while (snakeEls.length < snake.length) snakeEls.push(makeSegment());
      while (snakeEls.length > snake.length) {
        const el = snakeEls.pop();
        el?.remove();
      }
      for (let i = 0; i < snake.length; i++) {
        positionSegment(snakeEls[i], snake[i]);
      }

      if (exiting && allOffscreen()) {
        for (const el of snakeEls) el.remove();
        snakeEls.length = 0;
        return false;
      }
      return true;
    };

    const loop = () => {
      if (tick()) timerId = window.setTimeout(loop, nextDelay());
    };
    timerId = window.setTimeout(loop, TICK_MS);

    return () => {
      window.clearTimeout(timerId);
      for (const el of createdWordEls) el.remove();
      for (const el of snakeEls) el.remove();
      root.style.visibility = prevVisibility;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [targetSelector]);

  return null;
}
