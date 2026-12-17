// Tool: make a searchable PDF (OCR), with optional review.
import {
  pdfjsLib, PDFLib, appUrl, el, esc, baseName, parsePages, pagesLabel,
  download, openOrReport, openPdf, toolLayout, field, selectBox, textInput,
} from './core.js';
import { t, lang as siteLang } from './i18n.js';

const {
  PDFDocument, StandardFonts, TextRenderingMode,
  pushGraphicsState, popGraphicsState, beginText, endText,
  setFontAndSize, setTextRenderingMode, setCharacterSqueeze, setTextMatrix, showText,
} = PDFLib;

// ---------- OCR engine ----------
let scheduler = null, schedulerLang = '';
async function getScheduler(lang, onProgress) {
  if (scheduler && schedulerLang === lang) return scheduler;
  if (scheduler) { await scheduler.terminate(); scheduler = null; }
  const n = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 2)));
  const sch = Tesseract.createScheduler();
  for (let i = 0; i < n; i++) {
    onProgress?.(t('ocr.prepare', { i: i + 1, n }));
    const w = await Tesseract.createWorker(lang.split('+'), 1, {
      workerPath: appUrl('lib/tesseract/worker.min.js'),
      corePath: appUrl('lib/tesseract-core/'),
      langPath: appUrl('lib/lang'),
      cacheMethod: 'none', gzip: true,
    });
    sch.addWorker(w);
  }
  scheduler = sch; schedulerLang = lang;
  return sch;
}

async function rasterize(page, dpi, gray) {
  const vp1 = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: dpi / 72 });
  const canvas = el('canvas');
  canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
  if (gray) {
    const im = ctx.getImageData(0, 0, canvas.width, canvas.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; d[i] = d[i + 1] = d[i + 2] = y; }
    ctx.putImageData(im, 0, 0);
  }
  return { canvas, widthPt: vp1.width, heightPt: vp1.height };
}

function thickenStrokes(origin) {
  const w = origin.width, h = origin.height;
  const src = origin.getContext('2d').getImageData(0, 0, w, h);
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (src.data[i] * 299 + src.data[i + 1] * 587 + src.data[i + 2] * 114) / 1000;
  const tmp = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) { let m = g[o + x]; if (x > 0 && g[o + x - 1] < m) m = g[o + x - 1]; if (x < w - 1 && g[o + x + 1] < m) m = g[o + x + 1]; tmp[o + x] = m; } }
  const out = new ImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; let m = tmp[k]; if (y > 0 && tmp[k - w] < m) m = tmp[k - w]; if (y < h - 1 && tmp[k + w] < m) m = tmp[k + w]; const p = k * 4; out.data[p] = out.data[p + 1] = out.data[p + 2] = m; out.data[p + 3] = 255; }
  const c = el('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(out, 0, 0);
  return c;
}

function canvasToJpeg(canvas, q = 0.85) {
  return new Promise((ok, fail) => canvas.toBlob(async (b) => b ? ok(new Uint8Array(await b.arrayBuffer())) : fail(new Error(t('err.image'))), 'image/jpeg', q));
}

function baseY(b, x) { return b.x1 === b.x0 ? b.y0 : b.y0 + (b.y1 - b.y0) * ((x - b.x0) / (b.x1 - b.x0)); }
function extractWords(data) {
  const words = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
    const lh = l.bbox.y1 - l.bbox.y0;
    for (const w of l.words || []) {
      const t = (w.text || '').trim(); if (!t) continue;
      words.push({ text: t, original: t, conf: Math.round(w.confidence ?? 0), edited: false, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1, lineHeight: lh, lineBase: l.baseline ? baseY(l.baseline, (w.bbox.x0 + w.bbox.x1) / 2) : null });
    }
  }
  return words;
}

async function processOcr(file, doc, op, label, hasMore, prog) {
  prog.set(0.02, t('ocr.opening', { r: label }));
  const idx = parsePages(op.pages, doc.numPages);
  const sch = await getScheduler(op.lang, (t) => prog.set(0.03, t));

  const pages = new Array(idx.length);
  let done = 0;
  const running = new Set();
  const limit = Math.max(2, sch.getNumWorkers() + 1);

  for (let k = 0; k < idx.length; k++) {
    const n = idx[k] + 1;
    prog.set(done / idx.length, t('ocr.prepare_page', { r: label, n, k: k + 1, total: idx.length }));
    const pg = await doc.getPage(n);
    const { canvas, widthPt, heightPt } = await rasterize(pg, op.dpi, op.gray);
    pg.cleanup();
    const jpeg = await canvasToJpeg(canvas);
    const target = op.thicken ? thickenStrokes(canvas) : canvas;
    const pos = k;
    const task = sch.addJob('recognize', target, {}, { blocks: true }).then((r) => {
      pages[pos] = { number: n, widthPt, heightPt, jpeg, widthPx: canvas.width, heightPx: canvas.height, words: extractWords(r.data) };
      done++;
      prog.set(done / idx.length, t('ocr.read', { r: label, c: done, total: idx.length }));
    });
    running.add(task); task.finally(() => running.delete(task));
    if (running.size >= limit) await Promise.race(running);
  }
  await Promise.all(running);
  await doc.loadingTask.destroy();

  const output = `${baseName(file.name)}${op.pages.trim() ? '_paginas_' + pagesLabel(idx) : ''}_OCR.pdf`;
  if (op.review) { if (await review(file.name, pages, hasMore) === 'skip') return null; }
  prog.set(0.98, t('ocr.building', { r: label }));
  const url = download(await buildPdf(pages, baseName(file.name)), output);
  return { output, url };
}

// ---------- Assembly: image + invisible text ----------
const CHAR_MAP = { '’': "'", '‘': "'", '“': '"', '”': '"', '—': '-', '–': '-', '…': '...', 'ﬁ': 'fi', 'ﬂ': 'fl' };
function createSanitizer(font) {
  const cache = new Map();
  return (t) => { let s = ''; for (const c0 of t) { const c = CHAR_MAP[c0] ?? c0; if (!cache.has(c)) { let ok = true; try { font.encodeText(c); font.widthOfTextAtSize(c, 10); } catch { ok = false; } cache.set(c, ok); } s += cache.get(c) ? c : '?'; } return s; };
}
async function buildPdf(pages, title) {
  const out = await PDFDocument.create();
  out.setTitle(title); out.setCreator('PrivaDocPDF'); out.setProducer('PrivaDocPDF (Tesseract + pdf-lib)');
  const font = await out.embedFont(StandardFonts.Helvetica);
  const clear = createSanitizer(font);
  for (const p of pages) {
    const page = out.addPage([p.widthPt, p.heightPt]);
    page.drawImage(await out.embedJpg(p.jpeg), { x: 0, y: 0, width: p.widthPt, height: p.heightPt });
    const pxToPt = p.widthPt / p.widthPx;
    const key = page.node.newFontDictionary(font.name, font.ref);
    const ops = [pushGraphicsState(), beginText(), setTextRenderingMode(TextRenderingMode.Invisible)];
    for (const w of p.words) {
      const text = clear(w.text); if (!text) continue;
      const widthPt = (w.x1 - w.x0) * pxToPt;
      const fontSize = Math.max(2, Math.min(200, (w.lineHeight || (w.y1 - w.y0)) * pxToPt * 0.8));
      const natural = font.widthOfTextAtSize(text, fontSize);
      const squeeze = natural > 0 ? Math.max(5, Math.min(1000, (widthPt / natural) * 100)) : 100;
      const baseline = w.lineBase ?? w.y1;
      ops.push(setFontAndSize(key, fontSize), setCharacterSqueeze(squeeze), setTextMatrix(1, 0, 0, 1, w.x0 * pxToPt, p.heightPt - baseline * pxToPt), showText(font.encodeText(text + ' ')));
    }
    ops.push(endText(), popGraphicsState());
    page.pushOperators(...ops);
  }
  return out.save();
}

// ---------- Review (overlay) ----------
const wordClass = (w) => w.edited ? 'edited' : w.conf < 60 ? 'low' : (w.conf < 85 || (/\d/.test(w.text) && w.conf < 92)) ? 'medium' : '';
const isDoubtful = (w) => w.conf < 85 || (/\d/.test(w.text) && w.conf < 92) || w.edited;

function review(fileName, pages, hasMore) {
  return new Promise((resolve) => {
    const urls = pages.map((p) => URL.createObjectURL(new Blob([p.jpeg], { type: 'image/jpeg' })));
    let current = 0, found = new Set(), showText = false;

    const sheet = el('div', { class: 'sheet' });
    const viewer = el('div', { class: 'review-viewer' }, [sheet]);
    const tabs = el('div', { class: 'review-pages' });
    const doubts = el('div', { class: 'doubts' });
    const searchResults = el('div', { class: 'search-results' });
    const search = el('input', { type: 'search', placeholder: t('review.search') });
    const showTextCheck = el('input', { type: 'checkbox' });
    const sidePanel = el('aside', { class: 'review-side' }, [
      el('div', { class: 'search' }, [search, searchResults]),
      el('h3', { text: t('review.pages') }), tabs,
      el('h3', { text: t('review.doubtful') }), doubts,
    ]);
    const saveBtn = el('button', { class: 'btn primary', text: t('review.save') });
    const skipBtn = el('button', { class: 'btn ghost', text: t('review.skip'), hidden: !hasMore });
    const overlay = el('div', { class: 'review' }, [
      el('div', { class: 'review-bar' }, [
        el('div', {}, [el('h2', { text: t('review.title', { name: fileName }) }), el('p', { class: 'sub', html: t('review.help') })]),
        el('div', { class: 'review-actions' }, [el('label', { class: 'check inline' }, [showTextCheck, ' ' + t('review.show')]), saveBtn, skipBtn]),
      ]),
      el('div', { class: 'review-body' }, [sidePanel, viewer]),
    ]);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    const end = (d) => { urls.forEach(URL.revokeObjectURL); overlay.remove(); document.body.style.overflow = ''; window.removeEventListener('resize', onResize); resolve(d); };
    saveBtn.onclick = () => end('save');
    skipBtn.onclick = () => end('skip');
    showTextCheck.onchange = () => { showText = showTextCheck.checked; sheet.classList.toggle('show-text', showText); };

    function drawTabs() {
      tabs.innerHTML = '';
      pages.forEach((p, i) => {
        const b = el('button', { class: i === current ? 'active' : '', title: t('review.page', { n: p.number }), text: p.number, onclick: () => { current = i; show(); } });
        if (p.words.some((w) => wordClass(w) === 'low')) b.appendChild(el('span', { class: 'dot' }));
        tabs.appendChild(b);
      });
    }
    function edit(w, boxEl) {
      overlay.querySelector('.editor')?.remove();
      const inp = el('input', { type: 'text', value: w.text });
      const ed = el('div', { class: 'editor', style: { left: boxEl.style.left, top: `calc(${boxEl.style.top} + ${boxEl.style.height} + 4px)` } }, [
        inp,
        el('button', { text: t('review.ok'), onclick: save }),
        el('button', { class: 'x', text: t('review.undo'), onclick: () => { w.text = w.original; w.edited = false; ed.remove(); show(false); } }),
      ]);
      function save() { const v = inp.value.trim(); if (v) { w.text = v; w.edited = v !== w.original; } ed.remove(); show(false); }
      inp.onkeydown = (e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') ed.remove(); };
      sheet.appendChild(ed); inp.focus(); inp.select();
    }
    function show(scrollToTop = true) {
      drawTabs();
      const p = pages[current];
      const width = Math.min(viewer.clientWidth - 40, 1100);
      sheet.style.width = width + 'px';
      const f = width / p.widthPx;
      sheet.innerHTML = '';
      sheet.appendChild(el('img', { src: urls[current], alt: t('review.page', { n: p.number }) }));
      p.words.forEach((w) => {
        const d = el('div', { class: 'word ' + wordClass(w) + (found.has(w) ? ' match' : ''), title: t('review.read', { t: w.text, c: w.conf }), style: { left: w.x0 * f + 'px', top: w.y0 * f + 'px', width: Math.max(4, (w.x1 - w.x0) * f) + 'px', height: Math.max(6, (w.y1 - w.y0) * f) + 'px' }, onclick: () => edit(w, d) }, [el('span', { class: 'reading', text: w.text, style: { fontSize: Math.max(7, (w.y1 - w.y0) * f * 0.85) + 'px' } })]);
        sheet.appendChild(d);
      });
      if (scrollToTop) viewer.scrollTop = 0;
      doubts.innerHTML = '';
      const list = p.words.filter(isDoubtful).sort((a, b) => a.conf - b.conf);
      if (!list.length) { doubts.appendChild(el('p', { class: 'empty', text: t('review.no_doubts') })); return; }
      for (const w of list.slice(0, 150)) {
        const pad = 6, boxWidth = w.x1 - w.x0 + pad * 2, rowHeight = w.y1 - w.y0 + pad * 2, es = Math.min(280 / boxWidth, 40 / rowHeight, 1.5);
        const inp = el('input', { type: 'text', value: w.text, 'aria-label': t('review.correction') });
        inp.onchange = () => { const v = inp.value.trim(); if (!v) { inp.value = w.text; return; } w.text = v; w.edited = v !== w.original; show(false); };
        const crop = el('div', { class: 'snippet', style: { width: boxWidth * es + 'px', height: rowHeight * es + 'px', backgroundImage: `url(${urls[current]})`, backgroundSize: `${p.widthPx * es}px ${p.heightPx * es}px`, backgroundPosition: `-${(w.x0 - pad) * es}px -${(w.y0 - pad) * es}px` }, onclick: () => { const target = [...sheet.querySelectorAll('.word')][p.words.indexOf(w)]; target?.scrollIntoView({ block: 'center', behavior: 'smooth' }); target?.click(); } });
        doubts.appendChild(el('div', { class: 'doubt' + (w.edited ? ' done' : '') }, [crop, inp, el('span', { class: 'conf', html: w.edited ? t('review.conf_orig', { c: w.conf, o: esc(w.original) }) : t('review.conf', { c: w.conf }) })]));
      }
    }
    search.oninput = () => {
      const q = search.value.trim().toLowerCase(); found = new Set(); searchResults.innerHTML = '';
      if (q.length < 2) { show(false); return; }
      const byPage = [];
      pages.forEach((p, i) => { const hits = p.words.filter((w) => w.text.toLowerCase().includes(q)); hits.forEach((w) => found.add(w)); if (hits.length) byPage.push([i, hits]); });
      if (!byPage.length) searchResults.appendChild(el('span', { class: 'empty', text: t('review.not_found') }));
      for (const [i, hits] of byPage) searchResults.appendChild(el('button', { text: t('review.occurrences', { n: pages[i].number, c: hits.length, ex: hits[0].text }), onclick: () => { current = i; show(); setTimeout(() => sheet.querySelector('.match')?.scrollIntoView({ block: 'center' }), 50); } }));
      show(false);
    };
    const onResize = () => show(false);
    window.addEventListener('resize', onResize);
    show();
  });
}

// ---------- Tool setup ----------
export const ocrTool = {
  id: 'ocr', group: 'convert',
  icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h10l6 6v10a0 0 0 01 0 0H4z"/><path d="M14 4v6h6"/><path d="M8 14h6M8 17h4"/></svg>',
  mount() {
    const pages = textInput({ placeholder: t('ocr.ph_pages') });
    const lang = selectBox([['eng', t('ocr.lang_eng')], ['por', t('ocr.lang_por')], ['eng+por', t('ocr.lang_engpor')]], siteLang() === 'pt' ? 'por' : 'eng'); // most people read documents in their own language
    const dpi = selectBox([['200', t('ocr.dpi200')], ['300', t('ocr.dpi300')], ['400', t('ocr.dpi400')]], '300');
    const color = selectBox([['gray', t('ocr.color_gray')], ['color', t('ocr.color_color')]], 'gray');
    const thicken = el('input', { type: 'checkbox' });
    const review = el('input', { type: 'checkbox', checked: true });
    const picker = ocrPicker();

    const op = () => ({ pages: pages.value, lang: lang.value, dpi: parseInt(dpi.value, 10), gray: color.value === 'gray', thicken: thicken.checked, review: review.checked });

    return toolLayout({
      picker,
      options: [
        field(t('field.pages'), pages, t('field.pages_empty')),
        field(t('ocr.language'), lang),
        field(t('field.resolution'), dpi),
        field(t('field.colors'), color),
        checkRow(thicken, t('ocr.thicken_t'), t('ocr.thicken_s')),
        checkRow(review, t('ocr.review_t'), t('ocr.review_s')),
      ],
      actionLabel: t('ocr.action'),
      async onRun({ files, prog, res }) {
        const o = op();
        let failures = 0;
        for (let i = 0; i < files.length; i++) {
          const f = files[i], label = files.length > 1 ? `[${i + 1}/${files.length}] ${f.name}` : f.name;
          const doc = await openOrReport(f, res, openPdf);
          if (!doc) { failures++; continue; }
          try {
            const r = await processOcr(f, doc, o, label, i < files.length - 1, prog);
            if (r) res.success(r.output, r.url); else res.info(t('ocr.skipped', { name: f.name }));
          } catch (e) { console.error(e); failures++; res.error(`${f.name}: ${e.message || e}`); }
        }
        prog.set(1, failures ? t('ocr.warnings') : t('ocr.ok'));
      },
    });
  },
};

// The picker of this tool (the generic one from core.js)
import { filePicker } from './core.js';
function ocrPicker() { return filePicker({ accept: 'application/pdf,.pdf', title: t('ocr.sel_t'), sub: t('picker.click_short') }); }
function checkRow(input, title, sub) {
  return el('label', { class: 'check wide' }, [input, el('span', {}, [el('b', { text: title }), el('small', { text: sub })])]);
}
