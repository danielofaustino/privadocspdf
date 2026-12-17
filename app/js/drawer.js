// The tool menu on small screens: a panel that follows the finger. A spring moves
// it, so it can be grabbed, reversed or closed at any instant, from where it is and
// at the speed it has. Position: 0 closed, 1 open.

const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)');
const RESPONSE = 0.34; // seconds to reach the target, roughly
const THRESHOLD = 10; // px before a touch counts as a drag

// Where a flick would stop if it slowed down like a scroll (px/s → px).
const project = (v, d = 0.998) => (v / 1000) * d / (1 - d);
// Past the end the panel follows less and less, instead of stopping dead.
const rubberBand = (beyond, dim, c = 0.55) => (beyond * dim * c) / (dim + c * beyond);

export function createDrawer({ panel, backdrop, onChange }) {
  let x = 0, v = 0, target = 0, damping = 1, frame = 0, before = 0;

  function paint() {
    panel.style.setProperty('--drawer', x);
    backdrop.style.setProperty('--drawer', Math.min(Math.max(x, 0), 1));
    panel.classList.toggle('visible', x > 0 || target > 0);
  }
  function step(now) {
    const w = 2 * Math.PI / RESPONSE;
    let dt = Math.min((now - before) / 1000, 0.05);
    before = now;
    for (; dt > 0; dt -= 0.002) { // small steps keep the spring stable on slow frames
      const h = Math.min(dt, 0.002);
      v += (w * w * (target - x) - 2 * damping * w * v) * h;
      x += v * h;
    }
    const settled = Math.abs(target - x) < 0.001 && Math.abs(v) < 0.02;
    if (settled) { x = target; v = 0; }
    frame = settled ? 0 : requestAnimationFrame(step);
    paint();
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  function springTo(next, { velocity = v, bounce = false } = {}) {
    const changed = next !== target;
    target = next; v = velocity; damping = bounce ? 0.8 : 1;
    panel.classList.toggle('aberta', target === 1);
    backdrop.classList.toggle('active', target === 1);
    if (REDUCED_MOTION.matches) { stop(); x = target; v = 0; paint(); }
    else if (!frame && (x !== target || v)) { before = performance.now(); frame = requestAnimationFrame(step); paint(); }
    if (changed) onChange(target === 1);
  }

  // Dragging, by touch or pen. A mouse has the button, the backdrop and Esc.
  let touch = null;
  function onPress(e) {
    if (e.pointerType === 'mouse' || !e.isPrimary || !panel.classList.contains('visible')) return;
    touch = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dragging: false, points: [] };
  }
  function onMove(e) {
    if (!touch || e.pointerId !== touch.id) return;
    const dx = e.clientX - touch.x0, dy = e.clientY - touch.y0;
    if (!touch.dragging) {
      if (Math.abs(dy) > THRESHOLD && Math.abs(dy) > Math.abs(dx)) { touch = null; return; } // scrolling the list
      if (Math.abs(dx) < THRESHOLD) return;
      stop();
      Object.assign(touch, { dragging: true, width: panel.offsetWidth + 16, start: x, x0: e.clientX }); // no jump: starts where it is
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const free = touch.start + (e.clientX - touch.x0) / touch.width;
    x = free > 1 ? 1 + rubberBand((free - 1) * touch.width, touch.width) / touch.width : Math.max(free, 0);
    touch.points.push([e.timeStamp, e.clientX]);
    while (touch.points.length > 2 && e.timeStamp - touch.points[0][0] > 100) touch.points.shift();
    paint();
  }
  function onRelease(e) {
    if (!touch || e.pointerId !== touch.id) return;
    const { dragging, points, width } = touch;
    touch = null;
    if (!dragging) return;
    if (e.type === 'pointercancel') { springTo(target, { velocity: 0 }); return; }
    const [t0, p0] = points[0], [t1, p1] = points[points.length - 1];
    const still = e.timeStamp - t1 > 80; // held still before letting go
    const speed = still || t1 === t0 ? 0 : (p1 - p0) / (t1 - t0) * 1000;
    springTo(x + project(speed) / width > 0.5 ? 1 : 0, { velocity: speed / width, bounce: speed !== 0 });
  }
  for (const surface of [panel, backdrop]) {
    surface.addEventListener('pointerdown', onPress);
    surface.addEventListener('pointermove', onMove);
    surface.addEventListener('pointerup', onRelease);
    surface.addEventListener('pointercancel', onRelease);
  }

  return { get isOpen() { return target === 1; }, open: () => springTo(1), close: () => springTo(0) };
}
