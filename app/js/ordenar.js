// Reordering a grid by dragging. The item stays glued to the pointer from where it was
// grabbed, the others make room as it passes, and the release keeps the speed of the hand.
// A finger has to hold first, so that swiping still scrolls the page.

const MENOS_MOVIMENTO = matchMedia('(prefers-reduced-motion: reduce)');
const MOLA = 'cubic-bezier(.22, 1, .36, 1)';
const RESPOSTA = 0.34; // seconds the released item takes to settle, roughly
const LIMIAR = 6; // px before a press counts as a drag
const SEGURAR = 230; // ms a finger holds before picking the item up
const BORDA = 90; // px from the top/bottom of the window where the page scrolls by itself

/** Runs `mexer` (which changes the grid) and slides every item from where it was seen. */
export function deslizar(grade, mexer, exceto) {
  const antes = new Map([...grade.children].map((e) => [e, e.getBoundingClientRect()]));
  mexer();
  if (MENOS_MOVIMENTO.matches) return;
  for (const e of grade.children) {
    const a = antes.get(e);
    if (!a || e === exceto) continue;
    e.desliza?.cancel(); // interrupted halfway: goes on from the position on screen
    const d = e.getBoundingClientRect();
    const x = a.left - d.left, y = a.top - d.top;
    if (x || y) e.desliza = e.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 380, easing: MOLA });
  }
}

/** Puts `item` at index `j` by moving the others: the item keeps the focus and the finger. */
export function levarPara(grade, item, j) {
  const itens = [...grade.children], i = itens.indexOf(item);
  if (j > i) itens.slice(i + 1, j + 1).forEach((e) => grade.insertBefore(e, item));
  else itens.slice(j, i).reverse().forEach((e) => item.after(e));
}

/**
 * Makes the children of `grade` draggable (the grid needs `position: relative`).
 * Buttons inside an item do not start a drag, unless marked with `data-arrasta`.
 * `aoMudar(elementos)` gets the new order, once, when the item is dropped.
 */
export function ordenavel(grade, aoMudar) {
  grade.classList.add('ordenavel');
  let g = null; // the gesture in progress
  let arrastou = false; // the click that ends a drag is not a click on the item

  grade.addEventListener('pointerdown', (e) => {
    arrastou = false;
    if (g || e.button || !e.isPrimary || e.target.closest('button:not([data-arrasta])')) return;
    const item = [...grade.children].find((c) => c.contains(e.target));
    if (!item) return;
    g = { item, id: e.pointerId, toque: e.pointerType !== 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, rastro: [], ativo: false };
    if (g.toque) g.espera = setTimeout(pegar, SEGURAR);
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', cancelar);
    window.addEventListener('keydown', tecla, true);
  });
  // Once the item is in the hand, the finger moves it and not the page.
  grade.addEventListener('touchmove', (e) => { if (g?.ativo) e.preventDefault(); }, { passive: false });
  grade.addEventListener('contextmenu', (e) => { if (g?.toque) e.preventDefault(); });
  grade.addEventListener('dragstart', (e) => e.preventDefault()); // the browser's own image drag
  grade.addEventListener('click', (e) => { if (arrastou && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true);

  function pegar() {
    g.item.desliza?.cancel();
    const r = g.item.getBoundingClientRect();
    g.pegaX = g.x0 - r.left; g.pegaY = g.y0 - r.top;
    g.ordem = [...grade.children];
    g.ativo = arrastou = true;
    g.item.classList.add('arrasta');
    grade.classList.add('arrastando');
    if (g.toque) navigator.vibrate?.(8);
    g.quadro = requestAnimationFrame(rolar);
    pintar();
  }
  function mover(e) {
    if (e.pointerId !== g.id) return;
    g.x = e.clientX; g.y = e.clientY;
    g.rastro.push([e.timeStamp, g.x, g.y]);
    while (e.timeStamp - g.rastro[0][0] > 80) g.rastro.shift();
    if (!g.ativo) {
      if (Math.hypot(g.x - g.x0, g.y - g.y0) < LIMIAR) return;
      if (g.toque) return terminar(); // it was a swipe: leave it to the page
      pegar();
    }
    abrirEspaco();
    pintar();
  }
  // Where the item is now in relation to its place in the grid.
  function desvio() {
    const r = grade.getBoundingClientRect();
    return [g.x - g.pegaX - r.left - grade.clientLeft - g.item.offsetLeft, g.y - g.pegaY - r.top - grade.clientTop - g.item.offsetTop];
  }
  function pintar() {
    const [x, y] = desvio();
    g.item.style.transform = `translate(${x}px, ${y}px) scale(1.04)`;
  }
  // The item takes the place closest to the pointer. offset* ignore the animations.
  function abrirEspaco() {
    const r = grade.getBoundingClientRect(), itens = [...grade.children];
    const dist = (c) => Math.hypot(g.x - r.left - c.offsetLeft - c.offsetWidth / 2, g.y - r.top - c.offsetTop - c.offsetHeight / 2);
    const perto = itens.reduce((a, c) => (dist(c) < dist(a) ? c : a), g.item);
    if (perto !== g.item) deslizar(grade, () => levarPara(grade, g.item, itens.indexOf(perto)), g.item);
  }
  function rolar() {
    if (!g?.ativo) return;
    const forca = g.y < BORDA ? g.y - BORDA : Math.max(0, g.y - (innerHeight - BORDA));
    if (forca) {
      const antes = window.scrollY;
      window.scrollBy({ top: Math.max(-18, Math.min(18, forca / 5)), behavior: 'instant' });
      if (window.scrollY !== antes) { abrirEspaco(); pintar(); }
    }
    g.quadro = requestAnimationFrame(rolar);
  }

  function soltar(e) {
    if (e.pointerId !== g.id) return;
    if (g.ativo) {
      const { ordem } = g, parado = e.timeStamp - (g.rastro.at(-1)?.[0] ?? 0) > 60;
      assentar(parado ? [0, 0] : velocidade());
      terminar();
      const nova = [...grade.children];
      if (nova.some((c, i) => c !== ordem[i])) aoMudar(nova);
    } else terminar();
  }
  function cancelar(e) {
    if (e && e.pointerId !== g.id) return;
    if (g.ativo) {
      const { ordem, item } = g;
      deslizar(grade, () => levarPara(grade, item, ordem.indexOf(item)), item);
      assentar([0, 0]);
    }
    terminar();
  }
  function tecla(e) { if (e.key === 'Escape' && g.ativo) { e.stopPropagation(); cancelar(); } }
  function velocidade() {
    const a = g.rastro[0], b = g.rastro.at(-1), dt = (b[0] - a[0]) / 1000;
    const v = (k) => (dt ? Math.max(-2500, Math.min(2500, (b[k] - a[k]) / dt)) : 0);
    return [v(1), v(2)];
  }
  // A critically damped spring from the hand to the place, starting at the hand's speed.
  function assentar([vx, vy]) {
    const { item } = g, [x, y] = desvio(), w = 2 * Math.PI / RESPOSTA;
    item.style.transform = '';
    item.classList.remove('arrasta');
    if (MENOS_MOVIMENTO.matches) return;
    const em = (d, v, t) => (d + (v + w * d) * t) * Math.exp(-w * t);
    const quadros = Array.from({ length: 31 }, (_, k) => {
      const s = k / 60;
      return { transform: `translate(${em(x, vx, s)}px, ${em(y, vy, s)}px) scale(${1 + em(0.04, 0, s)})`, zIndex: 3 };
    });
    item.desliza = item.animate([...quadros, { transform: 'none', zIndex: 3 }], { duration: 520 });
  }
  function terminar() {
    clearTimeout(g.espera); cancelAnimationFrame(g.quadro);
    grade.classList.remove('arrastando');
    window.removeEventListener('pointermove', mover);
    window.removeEventListener('pointerup', soltar);
    window.removeEventListener('pointercancel', cancelar);
    window.removeEventListener('keydown', tecla, true);
    g = null;
  }
}
