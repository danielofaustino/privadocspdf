// Seeing a file before using it: the thumbnail of the first page and the enlarged view.
// Everything is drawn on the device, from the file the person chose.
import * as pdfjsLib from '../lib/pdfjs/pdf.min.mjs';
import { el, drawPage } from './core.js';
import { t, registerStrings } from './i18n.js';

const THUMB_SIDE = 360; // px of the longest side of a thumbnail (sharp on high-density screens)
const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

// Reads only the pieces of the file that the page needs, so a huge PDF is not
// loaded into memory just to show its first page.
let worker = null; // one pdf.js worker for all the previews
function openPdf(file) {
  worker ??= new pdfjsLib.PDFWorker();
  const source = new pdfjsLib.PDFDataRangeTransport(file.size, null);
  const task = pdfjsLib.getDocument({ range: source, worker, disableAutoFetch: true, disableStream: true, isEvalSupported: false });
  source.requestDataRange = async (begin, end) => {
    try { source.onDataRange(begin, new Uint8Array(await file.slice(begin, end).arrayBuffer())); }
    catch { task.destroy(); } // the file was moved or deleted meanwhile
  };
  return task;
}

async function pdfPreview(file) {
  const task = openPdf(file);
  try {
    const doc = await task.promise;
    const canvas = await drawPage(await doc.getPage(1), THUMB_SIDE);
    return { url: canvas.toDataURL('image/png'), pages: doc.numPages };
  } catch (e) {
    return { fail: t(e?.name === 'PasswordException' ? 'preview.password' : 'preview.none'), password: e?.name === 'PasswordException' };
  } finally { task.destroy(); }
}
async function imagePreview(file) {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, THUMB_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = el('canvas', { width: Math.max(1, Math.round(bmp.width * s)), height: Math.max(1, Math.round(bmp.height * s)) });
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return { url: canvas.toDataURL('image/png') };
  } catch { return { fail: t('preview.none') }; }
}

// One at a time, and kept while the file is in use: going to another tool does not redo them.
const previews = new WeakMap(); // File → Promise<{ url, pages } | { fail, password }>
let queue = Promise.resolve();
/** `stillWanted()` is asked when its turn comes: a file already removed is skipped. */
export function previewOf(file, stillWanted = () => true) {
  if (!previews.has(file)) {
    const turn = queue.then(() => {
      if (!stillWanted()) { previews.delete(file); return { fail: '' }; }
      return isPdf(file) ? pdfPreview(file) : imagePreview(file);
    });
    previews.set(file, turn);
    queue = turn.catch(() => {});
  }
  return previews.get(file);
}

/** The file in a large view, opening out of `origin`. PDFs can be leafed through. */
export function enlarge(file, { origin, rotation = 0, page = 1 } = {}) {
  const sheet = el('div', { class: 'lightbox-sheet' });
  const counter = el('span', { class: 'lightbox-count', 'aria-live': 'polite' });
  const arrow = (d, html, name) => el('button', { type: 'button', class: 'lightbox-btn', 'aria-label': name, title: name, html, onclick: () => goTo(d), hidden: true });
  const before = arrow(-1, '◀', t('preview.previous')), after = arrow(1, '▶', t('preview.next'));
  const dialog = el('dialog', { class: 'lightbox', 'aria-label': file.name }, [
    el('div', { class: 'lightbox-header' }, [
      el('b', { title: file.name, text: file.name }), before, counter, after,
      el('button', { type: 'button', class: 'lightbox-btn', 'aria-label': t('preview.close'), title: t('preview.close'), html: '✕', onclick: () => dialog.close() }),
    ]),
    sheet,
  ]);
  let task = null, doc = null, url = null, current = page, request = 0;

  async function show() {
    const mine = ++request;
    before.hidden = after.hidden = doc.numPages < 2;
    before.disabled = current <= 1; after.disabled = current >= doc.numPages;
    counter.textContent = t('preview.count', { n: current, total: doc.numPages });
    const side = Math.min(2400, Math.max(innerWidth, innerHeight) * (devicePixelRatio || 1));
    const canvas = await drawPage(await doc.getPage(current), side, rotation);
    if (mine === request) sheet.replaceChildren(canvas); // leafing fast: only the last page counts
  }
  const onFail = () => { if (dialog.open) sheet.replaceChildren(el('p', { text: t('preview.none') })); };
  function goTo(d) {
    const next = current + d;
    if (!doc || next < 1 || next > doc.numPages) return;
    current = next; show().catch(onFail);
  }

  const close = () => dialog.close();
  dialog.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') goTo(-1); else if (e.key === 'ArrowRight') goTo(1); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target === sheet) close(); });
  dialog.addEventListener('close', () => {
    window.removeEventListener('leave-tool', close);
    task?.destroy();
    if (url) URL.revokeObjectURL(url);
    dialog.remove();
  });
  window.addEventListener('leave-tool', close);
  document.body.append(dialog);
  dialog.showModal();
  if (origin) {
    const o = origin.getBoundingClientRect(), c = dialog.getBoundingClientRect();
    dialog.style.transformOrigin = `${o.left + o.width / 2 - c.left}px ${o.top + o.height / 2 - c.top}px`;
  }

  if (isPdf(file)) {
    task = openPdf(file);
    task.promise.then((d) => { doc = d; return show(); }).catch(onFail);
  } else {
    url = URL.createObjectURL(file);
    sheet.append(el('img', { src: url, alt: file.name, onerror: onFail }));
  }
}

registerStrings({
  pt: {
    'preview.enlarge': 'Ampliar {name}', 'preview.none': 'Sem prévia', 'preview.password': 'Protegido por senha', 'preview.close': 'Fechar',
    'preview.previous': 'Página anterior', 'preview.next': 'Próxima página', 'preview.count': '{n} de {total}',
  },
  en: {
    'preview.enlarge': 'Enlarge {name}', 'preview.none': 'No preview', 'preview.password': 'Password protected', 'preview.close': 'Close',
    'preview.previous': 'Previous page', 'preview.next': 'Next page', 'preview.count': '{n} of {total}',
  },
  es: {
    'preview.enlarge': 'Ampliar {name}', 'preview.none': 'Sin vista previa', 'preview.password': 'Protegido con contraseña', 'preview.close': 'Cerrar',
    'preview.previous': 'Página anterior', 'preview.next': 'Página siguiente', 'preview.count': '{n} de {total}',
  },
});
