// Seeing a file before using it: the thumbnail of the first page and the enlarged view.
// Everything is drawn on the device, from the file the person chose.
import * as pdfjsLib from '../lib/pdfjs/pdf.min.mjs';
import { el, desenharPagina } from './core.js';
import { t, registrar } from './i18n.js';

const LADO = 360; // px of the longest side of a thumbnail (sharp on high-density screens)
const ehPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

// Reads only the pieces of the file that the page needs, so a huge PDF is not
// loaded into memory just to show its first page.
let motor = null; // one pdf.js worker for all the previews
function abrirPdf(file) {
  motor ??= new pdfjsLib.PDFWorker();
  const fonte = new pdfjsLib.PDFDataRangeTransport(file.size, null);
  const tarefa = pdfjsLib.getDocument({ range: fonte, worker: motor, disableAutoFetch: true, disableStream: true, isEvalSupported: false });
  fonte.requestDataRange = async (ini, fim) => {
    try { fonte.onDataRange(ini, new Uint8Array(await file.slice(ini, fim).arrayBuffer())); }
    catch { tarefa.destroy(); } // the file was moved or deleted meanwhile
  };
  return tarefa;
}

async function previaPdf(file) {
  const tarefa = abrirPdf(file);
  try {
    const doc = await tarefa.promise;
    const canvas = await desenharPagina(await doc.getPage(1), LADO);
    return { url: canvas.toDataURL('image/png'), paginas: doc.numPages };
  } catch (e) {
    return { falha: t(e?.name === 'PasswordException' ? 'pv.senha' : 'pv.sem'), senha: e?.name === 'PasswordException' };
  } finally { tarefa.destroy(); }
}
async function previaImagem(file) {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, LADO / Math.max(bmp.width, bmp.height));
    const canvas = el('canvas', { width: Math.max(1, Math.round(bmp.width * s)), height: Math.max(1, Math.round(bmp.height * s)) });
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return { url: canvas.toDataURL('image/png') };
  } catch { return { falha: t('pv.sem') }; }
}

// One at a time, and kept while the file is in use: going to another tool does not redo them.
const prontas = new WeakMap(); // File → Promise<{ url, paginas } | { falha, senha }>
let fila = Promise.resolve();
/** `aindaQuer()` is asked when its turn comes: a file already removed is skipped. */
export function previaDe(file, aindaQuer = () => true) {
  if (!prontas.has(file)) {
    const vez = fila.then(() => {
      if (!aindaQuer()) { prontas.delete(file); return { falha: '' }; }
      return ehPdf(file) ? previaPdf(file) : previaImagem(file);
    });
    prontas.set(file, vez);
    fila = vez.catch(() => {});
  }
  return prontas.get(file);
}

/** The file in a large view, opening out of `origem`. PDFs can be leafed through. */
export function ampliar(file, { origem, giro = 0, pagina = 1 } = {}) {
  const folha = el('div', { class: 'visor-folha' });
  const conta = el('span', { class: 'visor-conta', 'aria-live': 'polite' });
  const seta = (d, html, nome) => el('button', { type: 'button', class: 'visor-btn', 'aria-label': nome, title: nome, html, onclick: () => ir(d), hidden: true });
  const antes = seta(-1, '◀', t('pv.anterior')), depois = seta(1, '▶', t('pv.proxima'));
  const caixa = el('dialog', { class: 'visor', 'aria-label': file.name }, [
    el('div', { class: 'visor-topo' }, [
      el('b', { title: file.name, text: file.name }), antes, conta, depois,
      el('button', { type: 'button', class: 'visor-btn', 'aria-label': t('pv.fechar'), title: t('pv.fechar'), html: '✕', onclick: () => caixa.close() }),
    ]),
    folha,
  ]);
  let tarefa = null, doc = null, url = null, atual = pagina, pedido = 0;

  async function mostrar() {
    const meu = ++pedido;
    antes.hidden = depois.hidden = doc.numPages < 2;
    antes.disabled = atual <= 1; depois.disabled = atual >= doc.numPages;
    conta.textContent = t('pv.conta', { n: atual, total: doc.numPages });
    const lado = Math.min(2400, Math.max(innerWidth, innerHeight) * (devicePixelRatio || 1));
    const canvas = await desenharPagina(await doc.getPage(atual), lado, giro);
    if (meu === pedido) folha.replaceChildren(canvas); // leafing fast: only the last page counts
  }
  const falhou = () => { if (caixa.open) folha.replaceChildren(el('p', { text: t('pv.sem') })); };
  function ir(d) {
    const nova = atual + d;
    if (!doc || nova < 1 || nova > doc.numPages) return;
    atual = nova; mostrar().catch(falhou);
  }

  const fechar = () => caixa.close();
  caixa.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') ir(-1); else if (e.key === 'ArrowRight') ir(1); });
  caixa.addEventListener('click', (e) => { if (e.target === caixa || e.target === folha) fechar(); });
  caixa.addEventListener('close', () => {
    window.removeEventListener('sair-da-ferramenta', fechar);
    tarefa?.destroy();
    if (url) URL.revokeObjectURL(url);
    caixa.remove();
  });
  window.addEventListener('sair-da-ferramenta', fechar);
  document.body.append(caixa);
  caixa.showModal();
  if (origem) {
    const o = origem.getBoundingClientRect(), c = caixa.getBoundingClientRect();
    caixa.style.transformOrigin = `${o.left + o.width / 2 - c.left}px ${o.top + o.height / 2 - c.top}px`;
  }

  if (ehPdf(file)) {
    tarefa = abrirPdf(file);
    tarefa.promise.then((d) => { doc = d; return mostrar(); }).catch(falhou);
  } else {
    url = URL.createObjectURL(file);
    folha.append(el('img', { src: url, alt: file.name, onerror: falhou }));
  }
}

registrar({
  pt: {
    'pv.ver': 'Ampliar {nome}', 'pv.sem': 'Sem prévia', 'pv.senha': 'Protegido por senha', 'pv.fechar': 'Fechar',
    'pv.anterior': 'Página anterior', 'pv.proxima': 'Próxima página', 'pv.conta': '{n} de {total}',
  },
  en: {
    'pv.ver': 'Enlarge {nome}', 'pv.sem': 'No preview', 'pv.senha': 'Password protected', 'pv.fechar': 'Close',
    'pv.anterior': 'Previous page', 'pv.proxima': 'Next page', 'pv.conta': '{n} of {total}',
  },
  es: {
    'pv.ver': 'Ampliar {nome}', 'pv.sem': 'Sin vista previa', 'pv.senha': 'Protegido con contraseña', 'pv.fechar': 'Cerrar',
    'pv.anterior': 'Página anterior', 'pv.proxima': 'Página siguiente', 'pv.conta': '{n} de {total}',
  },
});
