// The tool menu on small screens: a panel that follows the finger. A spring moves
// it, so it can be grabbed, reversed or closed at any instant, from where it is and
// at the speed it has. Position: 0 closed, 1 open.

const MENOS_MOVIMENTO = matchMedia('(prefers-reduced-motion: reduce)');
const RESPOSTA = 0.34; // seconds to reach the target, roughly
const LIMIAR = 10; // px before a touch counts as a drag

// Where a flick would stop if it slowed down like a scroll (px/s → px).
const projetar = (v, d = 0.998) => (v / 1000) * d / (1 - d);
// Past the end the panel follows less and less, instead of stopping dead.
const elastico = (alem, dim, c = 0.55) => (alem * dim * c) / (dim + c * alem);

export function criarGaveta({ painel, fundo, aoMudar }) {
  let x = 0, v = 0, alvo = 0, amortece = 1, quadro = 0, antes = 0;

  function pintar() {
    painel.style.setProperty('--gaveta', x);
    fundo.style.setProperty('--gaveta', Math.min(Math.max(x, 0), 1));
    painel.classList.toggle('visivel', x > 0 || alvo > 0);
  }
  function passo(agora) {
    const w = 2 * Math.PI / RESPOSTA;
    let dt = Math.min((agora - antes) / 1000, 0.05);
    antes = agora;
    for (; dt > 0; dt -= 0.002) { // small steps keep the spring stable on slow frames
      const h = Math.min(dt, 0.002);
      v += (w * w * (alvo - x) - 2 * amortece * w * v) * h;
      x += v * h;
    }
    const parou = Math.abs(alvo - x) < 0.001 && Math.abs(v) < 0.02;
    if (parou) { x = alvo; v = 0; }
    quadro = parou ? 0 : requestAnimationFrame(passo);
    pintar();
  }
  function parar() { cancelAnimationFrame(quadro); quadro = 0; }
  function irPara(novo, { velocidade = v, ressalto = false } = {}) {
    const mudou = novo !== alvo;
    alvo = novo; v = velocidade; amortece = ressalto ? 0.8 : 1;
    painel.classList.toggle('aberta', alvo === 1);
    fundo.classList.toggle('ativo', alvo === 1);
    if (MENOS_MOVIMENTO.matches) { parar(); x = alvo; v = 0; pintar(); }
    else if (!quadro && (x !== alvo || v)) { antes = performance.now(); quadro = requestAnimationFrame(passo); pintar(); }
    if (mudou) aoMudar(alvo === 1);
  }

  // Dragging, by touch or pen. A mouse has the button, the backdrop and Esc.
  let toque = null;
  function apertou(e) {
    if (e.pointerType === 'mouse' || !e.isPrimary || !painel.classList.contains('visivel')) return;
    toque = { id: e.pointerId, x0: e.clientX, y0: e.clientY, arrastando: false, pontos: [] };
  }
  function moveu(e) {
    if (!toque || e.pointerId !== toque.id) return;
    const dx = e.clientX - toque.x0, dy = e.clientY - toque.y0;
    if (!toque.arrastando) {
      if (Math.abs(dy) > LIMIAR && Math.abs(dy) > Math.abs(dx)) { toque = null; return; } // scrolling the list
      if (Math.abs(dx) < LIMIAR) return;
      parar();
      Object.assign(toque, { arrastando: true, largura: painel.offsetWidth + 16, inicio: x, x0: e.clientX }); // no jump: starts where it is
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const livre = toque.inicio + (e.clientX - toque.x0) / toque.largura;
    x = livre > 1 ? 1 + elastico((livre - 1) * toque.largura, toque.largura) / toque.largura : Math.max(livre, 0);
    toque.pontos.push([e.timeStamp, e.clientX]);
    while (toque.pontos.length > 2 && e.timeStamp - toque.pontos[0][0] > 100) toque.pontos.shift();
    pintar();
  }
  function soltou(e) {
    if (!toque || e.pointerId !== toque.id) return;
    const { arrastando, pontos, largura } = toque;
    toque = null;
    if (!arrastando) return;
    if (e.type === 'pointercancel') { irPara(alvo, { velocidade: 0 }); return; }
    const [t0, p0] = pontos[0], [t1, p1] = pontos[pontos.length - 1];
    const parado = e.timeStamp - t1 > 80; // held still before letting go
    const vel = parado || t1 === t0 ? 0 : (p1 - p0) / (t1 - t0) * 1000;
    irPara(x + projetar(vel) / largura > 0.5 ? 1 : 0, { velocidade: vel / largura, ressalto: vel !== 0 });
  }
  for (const alvoToque of [painel, fundo]) {
    alvoToque.addEventListener('pointerdown', apertou);
    alvoToque.addEventListener('pointermove', moveu);
    alvoToque.addEventListener('pointerup', soltou);
    alvoToque.addEventListener('pointercancel', soltou);
  }

  return { get aberta() { return alvo === 1; }, abrir: () => irPara(1), fechar: () => irPara(0) };
}
