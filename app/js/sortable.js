// Reordering a grid by dragging. The item stays glued to the pointer from where it was
// grabbed, the others make room as it passes, and the release keeps the speed of the hand.
// A finger has to hold first, so that swiping still scrolls the page.

const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)');
const SPRING_EASE = 'cubic-bezier(.22, 1, .36, 1)';
const RESPONSE = 0.34; // seconds the released item takes to settle, roughly
const THRESHOLD = 6; // px before a press counts as a drag
const HOLD_MS = 230; // ms a finger holds before picking the item up
const EDGE = 90; // px from the top/bottom of the window where the page scrolls by itself

/** Runs `change` (which changes the grid) and slides every item from where it was seen. */
export function slide(grid, change, except) {
  const before = new Map([...grid.children].map((e) => [e, e.getBoundingClientRect()]));
  change();
  if (REDUCED_MOTION.matches) return;
  for (const e of grid.children) {
    const a = before.get(e);
    if (!a || e === except) continue;
    e.slideAnimation?.cancel(); // interrupted halfway: goes on from the position on screen
    const d = e.getBoundingClientRect();
    const x = a.left - d.left, y = a.top - d.top;
    if (x || y) e.slideAnimation = e.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 380, easing: SPRING_EASE });
  }
}

/** Puts `item` at index `j` by moving the others: the item keeps the focus and the finger. */
export function moveTo(grid, item, j) {
  const items = [...grid.children], i = items.indexOf(item);
  if (j > i) items.slice(i + 1, j + 1).forEach((e) => grid.insertBefore(e, item));
  else items.slice(j, i).reverse().forEach((e) => item.after(e));
}

/**
 * Makes the children of `grid` draggable (the grid needs `position: relative`).
 * Buttons inside an item do not start a drag, unless marked with `data-drag`.
 * `onChange(elements)` gets the new order, once, when the item is dropped.
 */
export function sortable(grid, onChange) {
  grid.classList.add('sortable');
  let g = null; // the gesture in progress
  let dragged = false; // the click that ends a drag is not a click on the item

  grid.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (g || e.button || !e.isPrimary || e.target.closest('button:not([data-drag])')) return;
    const item = [...grid.children].find((c) => c.contains(e.target));
    if (!item) return;
    g = { item, id: e.pointerId, touch: e.pointerType !== 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, trail: [], active: false };
    if (g.touch) g.holdTimer = setTimeout(pickUp, HOLD_MS);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', onKey, true);
  });
  // Once the item is in the hand, the finger moves it and not the page.
  grid.addEventListener('touchmove', (e) => { if (g?.active) e.preventDefault(); }, { passive: false });
  grid.addEventListener('contextmenu', (e) => { if (g?.touch) e.preventDefault(); });
  grid.addEventListener('dragstart', (e) => e.preventDefault()); // the browser's own image drag
  grid.addEventListener('click', (e) => { if (dragged && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true);

  function pickUp() {
    g.item.slideAnimation?.cancel();
    const r = g.item.getBoundingClientRect();
    g.grabX = g.x0 - r.left; g.grabY = g.y0 - r.top;
    g.order = [...grid.children];
    g.active = dragged = true;
    g.item.classList.add('held');
    grid.classList.add('dragging');
    if (g.touch) navigator.vibrate?.(8);
    g.frame = requestAnimationFrame(autoScroll);
    paint();
  }
  function move(e) {
    if (e.pointerId !== g.id) return;
    g.x = e.clientX; g.y = e.clientY;
    g.trail.push([e.timeStamp, g.x, g.y]);
    while (e.timeStamp - g.trail[0][0] > 80) g.trail.shift();
    if (!g.active) {
      if (Math.hypot(g.x - g.x0, g.y - g.y0) < THRESHOLD) return;
      if (g.touch) return finish(); // it was a swipe: leave it to the page
      pickUp();
    }
    makeRoom();
    paint();
  }
  // Where the item is now in relation to its place in the grid.
  function displacement() {
    const r = grid.getBoundingClientRect();
    return [g.x - g.grabX - r.left - grid.clientLeft - g.item.offsetLeft, g.y - g.grabY - r.top - grid.clientTop - g.item.offsetTop];
  }
  function paint() {
    const [x, y] = displacement();
    g.item.style.transform = `translate(${x}px, ${y}px) scale(1.04)`;
  }
  // The item takes the place closest to the pointer. offset* ignore the animations.
  function makeRoom() {
    const r = grid.getBoundingClientRect(), items = [...grid.children];
    const dist = (c) => Math.hypot(g.x - r.left - c.offsetLeft - c.offsetWidth / 2, g.y - r.top - c.offsetTop - c.offsetHeight / 2);
    const nearest = items.reduce((a, c) => (dist(c) < dist(a) ? c : a), g.item);
    if (nearest !== g.item) slide(grid, () => moveTo(grid, g.item, items.indexOf(nearest)), g.item);
  }
  function autoScroll() {
    if (!g?.active) return;
    const force = g.y < EDGE ? g.y - EDGE : Math.max(0, g.y - (innerHeight - EDGE));
    if (force) {
      const before = window.scrollY;
      window.scrollBy({ top: Math.max(-18, Math.min(18, force / 5)), behavior: 'instant' });
      if (window.scrollY !== before) { makeRoom(); paint(); }
    }
    g.frame = requestAnimationFrame(autoScroll);
  }

  function release(e) {
    if (e.pointerId !== g.id) return;
    if (g.active) {
      const { order } = g, still = e.timeStamp - (g.trail.at(-1)?.[0] ?? 0) > 60;
      settle(still ? [0, 0] : velocity());
      finish();
      const next = [...grid.children];
      if (next.some((c, i) => c !== order[i])) onChange(next);
    } else finish();
  }
  function cancel(e) {
    if (e && e.pointerId !== g.id) return;
    if (g.active) {
      const { order, item } = g;
      slide(grid, () => moveTo(grid, item, order.indexOf(item)), item);
      settle([0, 0]);
    }
    finish();
  }
  function onKey(e) { if (e.key === 'Escape' && g.active) { e.stopPropagation(); cancel(); } }
  function velocity() {
    const a = g.trail[0], b = g.trail.at(-1), dt = (b[0] - a[0]) / 1000;
    const v = (k) => (dt ? Math.max(-2500, Math.min(2500, (b[k] - a[k]) / dt)) : 0);
    return [v(1), v(2)];
  }
  // A critically damped spring from the hand to the place, starting at the hand's speed.
  function settle([vx, vy]) {
    const { item } = g, [x, y] = displacement(), w = 2 * Math.PI / RESPONSE;
    item.style.transform = '';
    item.classList.remove('held');
    if (REDUCED_MOTION.matches) return;
    const at = (d, v, t) => (d + (v + w * d) * t) * Math.exp(-w * t);
    const frames = Array.from({ length: 31 }, (_, k) => {
      const s = k / 60;
      return { transform: `translate(${at(x, vx, s)}px, ${at(y, vy, s)}px) scale(${1 + at(0.04, 0, s)})`, zIndex: 3 };
    });
    item.slideAnimation = item.animate([...frames, { transform: 'none', zIndex: 3 }], { duration: 520 });
  }
  function finish() {
    clearTimeout(g.holdTimer); cancelAnimationFrame(g.frame);
    grid.classList.remove('dragging');
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', onKey, true);
    g = null;
  }
}
