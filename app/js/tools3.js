// Security tools: Redact (true removal) and Sign (visual signature). All local:
// pdf.js renders and reads text, pdf-lib writes the output. Nothing leaves the browser.
import {
  pdfjsLib, PDFLib, el, baseName, download, bytesOf, loadPdfLib, openToEdit, loadPdfjs,
  renderPageToCanvas, canvasBytes, pageThumbnail, filePicker, field, selectBox, textInput,
  progressPanel, resultsPanel,
} from './core.js';
import { t, lang, registerStrings } from './i18n.js';
import { copyPages } from './copy-pages.js';
import { save, tell, deliver, readyToEncrypt } from './hidden-data.js';

const { PDFDocument, degrees, rgb, StandardFonts } = PDFLib;
// Where a legally binding (certified) signature can be made, by region.
const SIGNING_SITES = {
  br: 'https://www.gov.br/governodigital/pt-br/identidade/assinatura-eletronica',
  pt: 'https://www.autenticacao.gov.pt/cmd-assinatura',
  eu: 'https://eidas.ec.europa.eu/efda/trust-services/browse/eidas/tls',
  other: '',
};
const EU_COUNTRIES = 'at be bg hr cy cz dk ee fi fr de gr hu ie it lv lt lu mt nl pl ro sk si es se'.split(' ');
const EU_LANGUAGES = 'de fr it nl pl sv da fi el cs hu ro bg hr sk sl lt lv et ga mt'.split(' ');
function initialRegion() {
  const [lang, country = ''] = (navigator.language || 'pt-BR').toLowerCase().split('-');
  if (lang === 'pt') return country === 'pt' ? 'pt' : 'br';
  if (EU_COUNTRIES.includes(country) || EU_LANGUAGES.includes(lang)) return 'eu';
  return 'other';
}
function validityGuide() {
  const region = selectBox([['br', t('sign.r_br')], ['pt', t('sign.r_pt')], ['eu', t('sign.r_eu')], ['other', t('sign.r_other')]], initialRegion());
  const text = el('p', { class: 'guide-text' });
  const show = () => { text.innerHTML = t('sign.g_' + region.value, { url: SIGNING_SITES[region.value] }); };
  region.addEventListener('change', show); show();
  return el('div', { class: 'legal-notice' }, [
    el('p', { html: t('sign.legal_intro') }),
    el('label', { class: 'guide-row' }, [el('b', { text: t('sign.where') }), region]),
    text,
  ]);
}

function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
function num(n) { return el('span', { class: 'num', text: n }); }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const capturePointer = (target, e) => { try { target.setPointerCapture(e.pointerId); } catch { /* some pens/browsers refuse; dragging still works */ } };
// Affine helpers (same convention as pdf.js Util.transform / applyTransform).
const applyMatrix = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// -----------------------------------------------------------------------
// Page viewer: one page at a time, with an overlay layer for marks/signatures.
// Coordinates on the layer are normalized (0..1) in the rendered (rotated) page.
// -----------------------------------------------------------------------
export function pageViewer(doc, onPaint) {
  const total = doc.numPages;
  let current = 0, token = 0;
  const cache = new Map(); // page index -> { url, vp }
  const img = el('img', { class: 'vp-img', alt: '', draggable: 'false' });
  const layer = el('div', { class: 'vp-layer' });
  const stage = el('div', { class: 'vp-stage' }, [img, layer]);
  const rotation = el('span', { class: 'vp-label' });
  const prev = el('button', { type: 'button', class: 'btn ghost', html: '‹', title: t('viewer.previous'), 'aria-label': t('viewer.previous'), onclick: () => goTo(current - 1) });
  const next = el('button', { type: 'button', class: 'btn ghost', html: '›', title: t('viewer.next'), 'aria-label': t('viewer.next'), onclick: () => goTo(current + 1) });

  async function info(i) {
    if (!cache.has(i)) {
      const pg = await doc.getPage(i + 1);
      const vp = pg.getViewport({ scale: 1 });
      const m = await pageThumbnail(pg, 1100);
      pg.cleanup();
      if (cache.size >= 8) cache.delete(cache.keys().next().value);
      cache.set(i, { url: m.url, vp });
    }
    return cache.get(i);
  }
  async function viewport(i) {
    if (cache.has(i)) return cache.get(i).vp;
    const pg = await doc.getPage(i + 1);
    return pg.getViewport({ scale: 1 });
  }
  async function goTo(i) {
    if (i < 0 || i >= total) return;
    current = i; const mine = ++token;
    rotation.textContent = t('viewer.page', { n: i + 1, t: total });
    prev.disabled = i === 0; next.disabled = i === total - 1;
    const inf = await info(i);
    if (mine !== token) return;
    img.src = inf.url;
    onPaint(i, layer, inf.vp);
  }
  const bar = el('div', { class: 'vp-bar' }, [prev, rotation, next]);
  return { element: el('div', { class: 'vp' }, [bar, stage]), bar, layer, goTo, viewport, total, get current() { return current; }, repaint: () => goTo(current) };
}

export function openPdfOrWarn(area, bytes, name) {
  return openToEdit(bytes, name).catch((e) => { area.append(el('p', { class: 'empty', text: e.message })); return null; });
}

// =======================================================================
// Redact: paint areas black on a rasterized copy of the page, so the text
// underneath is really gone. Pages without marks are copied untouched.
// =======================================================================
const PATTERNS = {
  cpf: () => /\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g,
  cnpj: () => /\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g,
  email: () => /[\w.+-]+@[\w-]+(\.[\w-]+)+/g,
};

const redact = {
  id: 'redact', group: 'security',
  icon: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="6" y="9" width="8" height="2.5" fill="currentColor" stroke="none"/><path d="M6 15h12"/>'),
  mount() {
    const cont = el('div', { class: 'tool-layout' });
    const picker = filePicker({ multiple: false, title: t('redact.sel_t'), sub: t('picker.click_short') });
    // About the flaw fixed in 0.17.1. It can go once those files are old news.
    const redoNotice = el('p', { class: 'legal-notice redo', text: t('redact.redo') });
    const area = el('div');
    cont.append(el('section', { class: 'card' }, [el('h2', {}, [num(1), t('redact.choose')]), picker.element, redoNotice]), area);
    picker.onChange = (files) => { if (files.length) open(files[0]); else area.innerHTML = ''; };

    async function open(file) {
      area.innerHTML = '';
      const bytes = await bytesOf(file);
      const doc = await openPdfOrWarn(area, bytes, file.name);
      if (!doc) return;

      const marks = new Map(); // page index -> [{x,y,w,h}] normalized
      const history = [];     // [{ page, mark }] for undo
      let lastSearch = null;   // { re, term } to double-check the output
      const counter = el('span', { class: 'hint' });
      const markCount = () => [...marks.values()].reduce((s, a) => s + a.length, 0);
      const updateCounter = () => { counter.textContent = t('redact.total', { n: markCount() }); };
      const add = (page, mark) => {
        if (!marks.has(page)) marks.set(page, []);
        marks.get(page).push(mark); history.push({ page, mark });
      };

      const viewer = pageViewer(doc, (i, layer) => {
        layer.innerHTML = '';
        for (const m of marks.get(i) || []) layer.appendChild(box(i, m));
        updateCounter();
      });
      function box(i, m) {
        const d = el('div', { class: 'redact-box', style: { left: m.x * 100 + '%', top: m.y * 100 + '%', width: m.w * 100 + '%', height: m.h * 100 + '%' } }, [
          el('button', { type: 'button', class: 'redact-remove', title: t('redact.remove'), 'aria-label': t('redact.remove'), html: '×', onclick: () => {
            const arr = marks.get(i); arr.splice(arr.indexOf(m), 1);
            const h = history.findIndex((x) => x.mark === m); if (h > -1) history.splice(h, 1);
            viewer.repaint();
          } }),
        ]);
        return d;
      }

      // Draw marks with mouse / finger.
      const layer = viewer.layer;
      let begin = null, temp = null;
      const pos = (e) => { const r = layer.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
      layer.addEventListener('pointerdown', (e) => {
        if (e.target !== layer) return;
        e.preventDefault(); capturePointer(layer, e);
        begin = pos(e); temp = el('div', { class: 'redact-box temp' }); layer.appendChild(temp);
      });
      layer.addEventListener('pointermove', (e) => {
        if (!begin) return;
        const [x, y] = pos(e);
        Object.assign(temp.style, { left: Math.min(x, begin[0]) * 100 + '%', top: Math.min(y, begin[1]) * 100 + '%', width: Math.abs(x - begin[0]) * 100 + '%', height: Math.abs(y - begin[1]) * 100 + '%' });
      });
      const release = (e) => {
        if (!begin) return;
        const [x, y] = pos(e);
        const m = { x: Math.min(x, begin[0]), y: Math.min(y, begin[1]), w: Math.abs(x - begin[0]), h: Math.abs(y - begin[1]) };
        begin = null; temp?.remove(); temp = null;
        if (m.w > 0.004 && m.h > 0.004) add(viewer.current, m);
        viewer.repaint();
      };
      layer.addEventListener('pointerup', release);
      layer.addEventListener('pointercancel', release);

      // Search & mark.
      const type = selectBox([['text', t('redact.type_text')], ['cpf', 'CPF'], ['cnpj', 'CNPJ'], ['email', t('redact.type_email')]], 'text');
      const term = textInput({ placeholder: t('redact.term_ph') });
      const termField = field(t('redact.term'), term);
      type.addEventListener('change', () => { termField.style.display = type.value === 'text' ? '' : 'none'; });
      const searchInfo = el('p', { class: 'hint', 'aria-live': 'polite' });
      const searchBtn = el('button', { type: 'button', class: 'btn ghost', text: t('redact.mark_button') });
      searchBtn.onclick = async () => {
        let re;
        if (type.value === 'text') {
          const s = term.value.trim(); if (!s) { term.focus(); return; }
          re = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          lastSearch = { re: () => new RegExp(re.source, 'gi'), term: s };
        } else {
          re = PATTERNS[type.value]();
          lastSearch = { re: PATTERNS[type.value], term: type.options[type.selectedIndex].text };
        }
        searchBtn.disabled = true; searchInfo.textContent = '…';
        let n = 0; const pages = new Set();
        for (let i = 0; i < doc.numPages; i++) {
          const pg = await doc.getPage(i + 1);
          const vp = pg.getViewport({ scale: 1 });
          const tc = await pg.getTextContent();
          for (const it of tc.items) {
            if (!it.str) continue;
            const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
            let mm;
            while ((mm = r.exec(it.str))) {
              if (!mm[0].length) { r.lastIndex++; continue; }
              add(i, textBox(it, mm.index, mm[0].length, vp, tc.styles[it.fontName]?.fontFamily)); n++; pages.add(i);
            }
          }
          pg.cleanup();
        }
        searchBtn.disabled = false;
        searchInfo.textContent = n ? t('redact.found', { n, p: pages.size }) : t('redact.nothing');
        if (n && !pages.has(viewer.current)) viewer.goTo([...pages][0]); else viewer.repaint();
      };

      const undoBtn = el('button', { type: 'button', class: 'btn ghost', text: t('redact.undo'), onclick: () => {
        const u = history.pop(); if (!u) return;
        const arr = marks.get(u.page); arr.splice(arr.indexOf(u.mark), 1);
        if (u.page !== viewer.current) viewer.goTo(u.page); else viewer.repaint();
      } });
      const clearBtn = el('button', { type: 'button', class: 'btn ghost', text: t('redact.clear'), onclick: () => { marks.clear(); history.length = 0; viewer.repaint(); } });
      viewer.bar.append(undoBtn, clearBtn, counter);

      // Apply.
      const dpi = selectBox([['150', t('redact.q150')], ['200', t('redact.q200')], ['300', t('redact.q300')]], '200');
      const prog = progressPanel();
      const res = resultsPanel();
      const btn = el('button', { class: 'btn primary large', text: t('redact.apply') });
      btn.onclick = async () => {
        res.clear();
        if (!markCount()) { res.error(t('redact.no_marks')); return; }
        btn.disabled = true;
        try {
          const src = await loadPdfLib(bytes, file.name);
          const out = await PDFDocument.create();
          const d = parseInt(dpi.value, 10);
          const redacted = [...marks].filter(([, ms]) => ms.length).map(([i]) => i);
          const untouched = Array.from({ length: doc.numPages }, (_, i) => i).filter((i) => !redacted.includes(i));
          const copies = new Map((await copyPages(out, src, untouched)).map((p, k) => [untouched[k], p]));
          for (let i = 0; i < doc.numPages; i++) {
            prog.set(i / doc.numPages, t('redact.progress', { n: i + 1, t: doc.numPages }));
            const ms = marks.get(i);
            if (copies.has(i)) { out.addPage(copies.get(i)); continue; }
            const pg = await doc.getPage(i + 1);
            const vp = pg.getViewport({ scale: 1 });
            const canvas = await renderPageToCanvas(pg, d);
            pg.cleanup();
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#000';
            for (const m of ms) {
              const x = Math.floor(m.x * canvas.width), y = Math.floor(m.y * canvas.height);
              ctx.fillRect(x, y, Math.ceil(m.w * canvas.width) + 1, Math.ceil(m.h * canvas.height) + 1);
            }
            const img = await out.embedJpg(await canvasBytes(canvas, 'image/jpeg', 0.92));
            canvas.width = canvas.height = 0;
            out.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
          }
          out.setProducer('PrivaDocPDF'); out.setCreator('PrivaDocPDF');
          const output = await save(out);

          // Double-check the result: redacted pages must carry no text, and
          // the last searched term should not remain anywhere.
          prog.set(0.98, t('redact.checking'));
          const task = loadPdfjs(output.slice());
          const check = await task.promise;
          let textInRedacted = 0, remaining = 0;
          for (let i = 0; i < check.numPages; i++) {
            const pg = await check.getPage(i + 1);
            const txt = (await pg.getTextContent()).items.map((it) => it.str).join(' ');
            if (redacted.includes(i) && txt.trim()) textInRedacted++;
            if (lastSearch && lastSearch.re().test(txt)) remaining++;
            pg.cleanup();
          }
          task.destroy();
          prog.set(1, t('progress.done'));
          const name = `${baseName(file.name)}_${t('suffix.redacted')}.pdf`;
          const url = download(output, name);
          res.success(name, url);
          tell(res, [out], { name, url, write: ([pdf]) => save(pdf) });
          if (!textInRedacted) res.info('✔ ' + t('redact.ok', { n: redacted.length }));
          if (remaining) res.error(t('redact.remaining', { term: lastSearch.term, n: remaining }));
        } catch (e) {
          console.error(e); res.error(e.message || String(e)); prog.set(1, t('form.failed'));
        }
        btn.disabled = false;
      };

      area.append(
        el('section', { class: 'card' }, [
          el('h2', {}, [num(2), t('redact.mark')]),
          el('p', { class: 'hint', text: t('redact.hint') }),
          el('div', { class: 'grid' }, [field(t('redact.type'), type), termField]),
          el('div', { class: 'redact-bar' }, [searchBtn]), searchInfo,
          viewer.element,
        ]),
        el('section', { class: 'card' }, [
          el('h2', {}, [num(3), t('redact.save')]),
          el('p', { class: 'legal-notice', text: t('redact.warning') }),
          el('div', { class: 'grid' }, [field(t('redact.quality'), dpi)]),
          btn, prog.element, res.element,
        ]),
      );
      viewer.goTo(0);
    }
    return cont;
  },
};

// Bounding box (normalized, in the rotated page) of chars [begin, begin+len) of a text item.
// Glyph offsets are measured with a canvas font close to the PDF one (proportional,
// not by char count), then padded generously: in redaction, covering a little too
// much is fine, leaving a sliver uncovered is not.
const measurer = document.createElement('canvas').getContext('2d');
function textBox(it, begin, len, vp, family) {
  const tr = it.transform;
  const picker = Math.hypot(tr[0], tr[1]) || 1;
  const ux = tr[0] / picker, uy = tr[1] / picker;   // baseline direction (user space)
  const vx = tr[2], vy = tr[3];                 // "up" vector, length = font size
  const fs = Math.hypot(vx, vy) || picker;
  measurer.font = `100px ${family || 'sans-serif'}`;
  const total = measurer.measureText(it.str).width || 1;
  const width = it.width || fs * it.str.length * 0.55;
  const a = width * measurer.measureText(it.str.slice(0, begin)).width / total;
  const b = width * measurer.measureText(it.str.slice(0, begin + len)).width / total;
  const padX = fs * 0.3;
  const base = [tr[4], tr[5]];
  const corners = [];
  for (const s of [a - padX, b + padX]) {
    for (const k of [-0.3, 1.05]) corners.push(applyMatrix(vp.transform, base[0] + ux * s + vx * k, base[1] + uy * s + vy * k));
  }
  const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x: clamp(x0 / vp.width, 0, 1), y: clamp(y0 / vp.height, 0, 1), w: clamp((x1 - x0) / vp.width, 0, 1), h: clamp((y1 - y0) / vp.height, 0, 1) };
}

// =======================================================================
// Sign: draw / type / upload a signature and stamp it on the pages.
// This is a visual (simple electronic) signature, not a certified one.
// =======================================================================
const SIGNATURE_FONTS = {
  f1: 'italic 120px "Segoe Script", "Brush Script MT", "Lucida Handwriting", "URW Chancery L", cursive',
  f2: 'italic 120px Georgia, "Times New Roman", serif',
  f3: '600 110px system-ui, "Segoe UI", sans-serif',
};
const COLORS = { black: '#111827', blue: '#1d3fa8' };

function tint(canvas, hex) {
  const ctx = canvas.getContext('2d');
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3]) { d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; }
  ctx.putImageData(d, 0, 0);
}
// Crop a canvas to its non-transparent pixels (with a small margin). null if empty.
function trimCanvas(canvas) {
  const { width: w, height: h } = canvas;
  const d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  const m = 6;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
  const c = el('canvas', { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  c.getContext('2d').drawImage(canvas, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  return c;
}

const sign = {
  id: 'sign', group: 'security',
  icon: ic('<path d="M3 17c3-1 4-6 6-6s1 5 3 5 3-3 4-3 1 2 2 2h3"/><path d="M3 21h18"/>'),
  mount() {
    const cont = el('div', { class: 'tool-layout' });
    const picker = filePicker({ multiple: false, title: t('sign.sel_t'), sub: t('picker.click_short') });
    const area = el('div');
    cont.append(
      validityGuide(),
      el('section', { class: 'card' }, [el('h2', {}, [num(1), t('sign.choose')]), picker.element]),
      area,
    );
    picker.onChange = (files) => { if (files.length) open(files[0]); else area.innerHTML = ''; };

    async function open(file) {
      area.innerHTML = '';
      const bytes = await bytesOf(file);
      const doc = await openPdfOrWarn(area, bytes, file.name);
      if (!doc) return;

      let signature = null;          // { url, bytes, aspect }
      let mode = 'draw';
      const placed = [];      // { page, x, y, w } normalized; h derives from aspect
      let defaultWidth = 0.28;

      // ---- 2. create the signature ----
      const color = selectBox([['black', t('sign.black')], ['blue', t('sign.blue')]], 'blue');
      const hexColor = () => COLORS[color.value];
      const pad = el('canvas', { class: 'sign-pad', width: 900, height: 300 });
      const pctx = pad.getContext('2d');
      let hasStroke = false, drawing = false, last = null;
      const point = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault(); capturePointer(pad, e);
        drawing = true; last = point(e);
        pctx.fillStyle = hexColor(); pctx.beginPath(); pctx.arc(last[0], last[1], 2.6, 0, Math.PI * 2); pctx.fill();
        hasStroke = true;
      });
      pad.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const p = point(e);
        Object.assign(pctx, { strokeStyle: hexColor(), lineWidth: 5.2, lineCap: 'round', lineJoin: 'round' });
        pctx.beginPath(); pctx.moveTo(last[0], last[1]); pctx.lineTo(p[0], p[1]); pctx.stroke();
        last = p;
      });
      const endStroke = () => { if (drawing) { drawing = false; update(); } };
      pad.addEventListener('pointerup', endStroke); pad.addEventListener('pointercancel', endStroke);
      const clearPadBtn = el('button', { type: 'button', class: 'btn ghost', text: t('sign.clear'), onclick: () => { pctx.clearRect(0, 0, pad.width, pad.height); hasStroke = false; update(); } });

      const name = textInput({ placeholder: t('sign.name_ph'), oninput: () => update() });
      const style = selectBox([['f1', t('sign.f1')], ['f2', t('sign.f2')], ['f3', t('sign.f3')]], 'f1');
      style.addEventListener('change', () => update());

      let bitmap = null;
      const backdrop = el('input', { type: 'checkbox', checked: true, onchange: () => update() });
      const imageInput = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, onchange: async (e) => {
        const f = e.target.files[0]; e.target.value = '';
        if (!f) return;
        try { bitmap = await createImageBitmap(f); } catch { bitmap = null; }
        update();
      } });
      const imageBtn = el('button', { type: 'button', class: 'btn ghost', text: t('sign.image_button'), onclick: () => imageInput.click() });

      color.addEventListener('change', () => { if (hasStroke) tint(pad, hexColor()); update(); });

      function textSource() {
        const s = name.value.trim(); if (!s) return null;
        const c = el('canvas', { width: 10, height: 10 });
        const ctx = c.getContext('2d');
        ctx.font = SIGNATURE_FONTS[style.value];
        const w = Math.ceil(ctx.measureText(s).width) + 60;
        c.width = Math.min(4000, w); c.height = 220;
        ctx.font = SIGNATURE_FONTS[style.value]; ctx.fillStyle = hexColor(); ctx.textBaseline = 'middle';
        ctx.fillText(s, 30, 115);
        return c;
      }
      function imageSource() {
        if (!bitmap) return null;
        const s = Math.min(1, 1200 / bitmap.width);
        const c = el('canvas', { width: Math.round(bitmap.width * s), height: Math.round(bitmap.height * s) });
        const ctx = c.getContext('2d');
        ctx.drawImage(bitmap, 0, 0, c.width, c.height);
        if (backdrop.checked) {
          const d = ctx.getImageData(0, 0, c.width, c.height);
          for (let i = 0; i < d.data.length; i += 4) {
            const lum = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2];
            if (lum > 200) d.data[i + 3] = 0;
            else if (lum > 150) d.data[i + 3] = Math.round(d.data[i + 3] * (200 - lum) / 50);
          }
          ctx.putImageData(d, 0, 0);
        }
        return c;
      }
      const preview = el('img', { class: 'sign-preview', alt: t('sign.preview'), hidden: true });
      const signatureStatus = el('p', { class: 'hint', 'aria-live': 'polite' });
      let generation = 0;
      async function update() {
        const mine = ++generation;
        const src = mode === 'draw' ? (hasStroke ? pad : null) : mode === 'type' ? textSource() : imageSource();
        const c = src && trimCanvas(src);
        if (!c) { signature = null; } else {
          const b = await canvasBytes(c, 'image/png');
          if (mine !== generation) return;
          signature = { url: c.toDataURL('image/png'), bytes: b, aspect: c.width / c.height };
        }
        preview.hidden = !signature; if (signature) preview.src = signature.url;
        signatureStatus.textContent = signature ? t('sign.ready') : t('sign.empty');
        viewer.repaint();
      }

      const panel = {
        draw: el('div', { class: 'sign-panel' }, [el('p', { class: 'hint', text: t('sign.draw_hint') }), pad, el('div', { class: 'redact-bar' }, [clearPadBtn])]),
        type: el('div', { class: 'sign-panel', hidden: true }, [el('div', { class: 'grid' }, [field(t('sign.name'), name), field(t('sign.style'), style)])]),
        image: el('div', { class: 'sign-panel', hidden: true }, [
          el('div', { class: 'redact-bar' }, [imageBtn, imageInput]),
          el('label', { class: 'check wide' }, [backdrop, el('span', {}, [el('b', { text: t('sign.background') })])]),
        ]),
      };
      const tabs = el('div', { class: 'tabs', role: 'group' }, ['draw', 'type', 'image'].map((m) => el('button', {
        type: 'button', class: 'tab', 'aria-pressed': String(m === mode), text: t('sign.' + m),
        onclick: (e) => {
          mode = m;
          for (const b of tabs.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
          for (const [k, p] of Object.entries(panel)) p.hidden = k !== m;
          update();
        },
      })));

      // ---- 3. place on the pages ----
      const withDate = el('input', { type: 'checkbox', onchange: () => viewer.repaint() });
      const today = () => new Date().toLocaleDateString({ en: 'en-US', es: 'es-ES' }[lang()] || 'pt-BR');
      const counter = el('span', { class: 'hint' });

      const viewer = pageViewer(doc, (i, layer, vp) => {
        layer.innerHTML = '';
        counter.textContent = t('sign.total', { n: placed.length });
        if (!signature) return;
        for (const pl of placed.filter((p) => p.page === i)) layer.appendChild(placedElement(pl, vp));
      });
      function normHeight(pl, vp) { return (pl.w * vp.width / signature.aspect) / vp.height; }
      function placedElement(pl, vp) {
        const box = el('div', { class: 'sign-placed' }, [
          el('img', { src: signature.url, alt: '' }),
          withDate.checked ? el('span', { class: 'sign-date', text: today() }) : null,
          el('span', { class: 'sign-handle', title: t('sign.resize') }),
          el('button', { type: 'button', class: 'mark-remove', html: '×', title: t('sign.remove'), 'aria-label': t('sign.remove'), onclick: () => { placed.splice(placed.indexOf(pl), 1); viewer.repaint(); } }),
        ]);
        const place = () => Object.assign(box.style, { left: pl.x * 100 + '%', top: pl.y * 100 + '%', width: pl.w * 100 + '%', height: normHeight(pl, vp) * 100 + '%' });
        place();
        let arr = null;
        box.addEventListener('pointerdown', (e) => {
          if (e.target.classList.contains('mark-remove')) return;
          e.preventDefault(); e.stopPropagation(); capturePointer(box, e);
          const r = viewer.layer.getBoundingClientRect();
          arr = { resizing: e.target.classList.contains('sign-handle'), x: e.clientX, y: e.clientY, px: pl.x, py: pl.y, pw: pl.w, rw: r.width, rh: r.height };
        });
        box.addEventListener('pointermove', (e) => {
          if (!arr) return;
          const dx = (e.clientX - arr.x) / arr.rw, dy = (e.clientY - arr.y) / arr.rh;
          if (arr.resizing) { pl.w = clamp(arr.pw + dx, 0.04, 1 - pl.x); defaultWidth = pl.w; }
          else { pl.x = clamp(arr.px + dx, 0, 1 - pl.w); pl.y = clamp(arr.py + dy, 0, Math.max(0, 1 - normHeight(pl, vp))); }
          place();
        });
        const end = () => { arr = null; };
        box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
        return box;
      }
      viewer.layer.addEventListener('pointerdown', async (e) => {
        if (e.target !== viewer.layer) return;
        if (!signature) { signatureStatus.textContent = t('sign.empty'); return; }
        const r = viewer.layer.getBoundingClientRect();
        const vp = await viewer.viewport(viewer.current);
        const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
        const pl = { page: viewer.current, w: defaultWidth, x: 0, y: 0 };
        const h = normHeight(pl, vp);
        pl.x = clamp(fx - pl.w / 2, 0, 1 - pl.w); pl.y = clamp(fy - h / 2, 0, Math.max(0, 1 - h));
        placed.push(pl); viewer.repaint();
      });
      const repeatBtn = el('button', { type: 'button', class: 'btn ghost', text: t('sign.repeat'), onclick: () => {
        const base = [...placed].reverse().find((p) => p.page === viewer.current) || placed[placed.length - 1];
        if (!base) { signatureStatus.textContent = t('sign.none_placed'); return; }
        for (let i = 0; i < doc.numPages; i++) {
          if (!placed.some((p) => p.page === i && Math.abs(p.x - base.x) < 0.01 && Math.abs(p.y - base.y) < 0.01)) placed.push({ ...base, page: i });
        }
        viewer.repaint();
      } });
      viewer.bar.append(repeatBtn, counter);

      // ---- 4. save ----
      const res = resultsPanel();
      const btn = el('button', { class: 'btn primary large', text: t('sign.apply') });
      btn.onclick = async () => {
        res.clear();
        if (!signature) { res.error(t('sign.empty')); return; }
        if (!placed.length) { res.error(t('sign.none_placed')); return; }
        btn.disabled = true;
        try {
          const out = await loadPdfLib(bytes, file.name);
          const png = await out.embedPng(signature.bytes);
          const font = withDate.checked ? await out.embedFont(StandardFonts.Helvetica) : null;
          const data = today();
          for (const pl of placed) {
            const page = out.getPage(pl.page);
            const vp = await viewer.viewport(pl.page);
            // Work in the rotated (displayed) page, then map back to PDF user space:
            // the image's displayed bottom-left becomes the anchor, and rotating by the
            // page's /Rotate keeps the signature upright on screen.
            const vw = pl.w * vp.width, vh = vw / signature.aspect;
            const vx = pl.x * vp.width, vy = pl.y * vp.height;
            const [px, py] = vp.convertToPdfPoint(vx, vy + vh);
            const rotation = degrees(((vp.rotation % 360) + 360) % 360);
            page.drawImage(png, { x: px, y: py, width: vw, height: vh, rotate: rotation });
            if (font) {
              const size = clamp(vh * 0.22, 7, 14);
              const [tx, ty] = vp.convertToPdfPoint(vx, vy + vh + size * 1.15);
              page.drawText(data, { x: tx, y: ty, size, font, color: rgb(0.1, 0.1, 0.12), rotate: rotation });
            }
          }
          const fileName = `${baseName(file.name)}_${t('suffix.signed')}.pdf`;
          await deliver(res, out, fileName);
        } catch (e) { console.error(e); res.error(e.message || String(e)); }
        btn.disabled = false;
      };

      area.append(
        el('section', { class: 'card' }, [
          el('h2', {}, [num(2), t('sign.create')]),
          tabs, panel.draw, panel.type, panel.image,
          el('div', { class: 'grid' }, [field(t('sign.color'), color)]),
          el('div', { class: 'redact-bar' }, [preview, signatureStatus]),
        ]),
        el('section', { class: 'card' }, [
          el('h2', {}, [num(3), t('sign.place')]),
          el('p', { class: 'hint', text: t('sign.place_hint') }),
          el('label', { class: 'check wide' }, [withDate, el('span', {}, [el('b', { text: t('sign.date') })])]),
          viewer.element,
        ]),
        el('section', { class: 'card' }, [el('h2', {}, [num(4), t('sign.save')]), btn, res.element]),
      );
      signatureStatus.textContent = t('sign.empty');
      viewer.goTo(0);
    }
    return cont;
  },
};

// =======================================================================
// Password protect / Unlock — @cantoo/pdf-lib (vendored, pinned, audited),
// loaded on demand only by these two tools. AES-256 by default.
// =======================================================================
let cryptoLib = null;
const loadCrypto = () => (cryptoLib ||= import('../lib/cantoo-pdf-lib/pdf-lib.esm.min.js').then(keepBackslashes));
// The library decrypts a text and then reads it as if it were still written in the file, so
// its backslashes would be lost. In hexadecimal there is nothing to misread.
function keepBackslashes(lib) {
  const parser = lib.PDFObjectParser.prototype, { parseString } = parser;
  parser.parseString = function (ref) {
    const text = parseString.call(this, ref);
    return this.cryptoFactory && ref ? lib.PDFHexString.of([...text.value].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')) : text;
  };
  return lib;
}
const randomPassword = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');

function passwordField(label, help) {
  const input = el('input', { type: 'password', autocomplete: 'new-password', spellcheck: 'false' });
  const check = el('button', { type: 'button', class: 'btn ghost password-toggle', text: t('password.show'), onclick: () => {
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password'; check.textContent = isHidden ? t('password.hide') : t('password.show');
  } });
  return { input, element: field(label, el('div', { class: 'password-row' }, [input, check]), help) };
}
const simpleCheck = (label) => {
  const input = el('input', { type: 'checkbox' });
  return { input, element: el('label', { class: 'check wide' }, [input, el('span', {}, [el('b', { text: label })])]) };
};

const protect = {
  id: 'protect', group: 'security',
  icon: ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/>'),
  mount() {
    const picker = filePicker({ title: t('picker.drag_pdfs'), sub: t('picker.click_short') });
    const s1 = passwordField(t('password.password'), t('password.strength_hint'));
    const s2 = passwordField(t('password.confirm'));
    const printing = simpleCheck(t('password.r_print'));
    const copying = simpleCheck(t('password.r_copy'));
    const editing = simpleCheck(t('password.r_edit'));
    const owner = passwordField(t('password.owner'), t('password.owner_help'));
    const prog = progressPanel();
    const res = resultsPanel();
    const btn = el('button', { class: 'btn primary large', text: t('password.action') });
    btn.onclick = async () => {
      res.clear();
      const password = s1.input.value;
      if (!picker.files.length) { res.error(t('password.no_file')); return; }
      if (password.length < 4) { res.error(t('password.short')); s1.input.focus(); return; }
      if (password !== s2.input.value) { res.error(t('password.mismatch')); s2.input.focus(); return; }
      btn.disabled = true;
      try {
        const { PDFDocument: Doc } = await loadCrypto();
        const files = [...picker.files];
        for (let a = 0; a < files.length; a++) {
          prog.set(a / files.length, `${files[a].name}…`);
          try {
            const doc = await PDFDocument.load(await bytesOf(files[a]), { ignoreEncryption: true, updateMetadata: false });
            if (doc.isEncrypted) { res.error(t('password.already_protected', { name: files[a].name })); continue; }
            const { signed, archive } = readyToEncrypt(doc);
            const options = {
              userPassword: password,
              ownerPassword: owner.input.value || randomPassword(),
              permissions: {
                printing: printing.input.checked ? false : 'highResolution',
                copying: !copying.input.checked,
                contentAccessibility: true,
                modifying: !editing.input.checked,
                annotating: !editing.input.checked,
                fillingForms: !editing.input.checked,
                documentAssembly: !editing.input.checked,
              },
            };
            const name = `${baseName(files[a].name)}_${t('suffix.protected')}.pdf`;
            await deliver(res, doc, name, async (bytes) => {
              const locked = await Doc.load(bytes, { updateMetadata: false });
              locked.encrypt(options);
              return locked.save({ useObjectStreams: true }); // readyToEncrypt() counts on it
            });
            if (signed) res.info(t('password.signature'));
            if (archive) res.info(t('password.archive'));
          } catch (e) { console.error(e); res.error(`${files[a].name}: ${t('err.open')}`); }
        }
        prog.set(1, t('progress.done'));
      } catch (e) { console.error(e); res.error(e.message || String(e)); prog.set(1, t('form.failed')); }
      btn.disabled = false;
    };
    const after = el('section', { class: 'card', hidden: true }, [
        el('h2', {}, [num(2), t('password.set')]),
        el('div', { class: 'grid' }, [s1.element, s2.element]),
        el('p', { class: 'legal-notice', text: t('password.keep_warning') }),
        el('p', { class: 'legal-notice redo', text: t('password.redo') }),
        el('details', { class: 'pw-advanced' }, [
          el('summary', { text: t('password.restrictions') }),
          el('p', { class: 'hint', text: t('password.restrictions_hint') }),
          printing.element, copying.element, editing.element,
          el('div', { class: 'grid' }, [owner.element]),
        ]),
        el('div', { class: 'action' }, [btn, prog.element, res.element]),
    ]);
    picker.onChange = (files) => { if (btn.disabled) return; after.hidden = !files.length; res.clear(); prog.hide(); };
    return el('div', { class: 'tool-layout' }, [
      el('section', { class: 'card' }, [el('h2', {}, [num(1), t('form.files')]), picker.element]),
      after,
    ]);
  },
};

const unlock = {
  id: 'unlock', group: 'security',
  icon: ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017.6-1.7"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/>'),
  mount() {
    const picker = filePicker({ title: t('picker.drag_pdfs'), sub: t('picker.click_short') });
    const s = passwordField(t('password.current'));
    s.input.autocomplete = 'current-password';
    const prog = progressPanel();
    const res = resultsPanel();
    const btn = el('button', { class: 'btn primary large', text: t('unlock.action') });
    btn.onclick = async () => {
      res.clear();
      if (!picker.files.length) { res.error(t('password.no_file')); return; }
      if (!s.input.value) { res.error(t('unlock.no_password')); s.input.focus(); return; }
      btn.disabled = true;
      try {
        const { PDFDocument: Doc, PDFName } = await loadCrypto();
        const files = [...picker.files];
        for (let a = 0; a < files.length; a++) {
          prog.set(a / files.length, `${files[a].name}…`);
          const bytes = await bytesOf(files[a]);
          let probe;
          try { probe = await Doc.load(bytes, { ignoreEncryption: true, updateMetadata: false }); } catch { res.error(`${files[a].name}: ${t('err.open')}`); continue; }
          if (!probe.isEncrypted) { res.info(t('unlock.no_protection', { name: files[a].name })); continue; }
          // No open password (only usage restrictions): we do not bypass restrictions.
          let opensWithoutPassword = false;
          try { await Doc.load(bytes, { password: '', updateMetadata: false }); opensWithoutPassword = true; } catch { /* needs a password */ }
          if (opensWithoutPassword) { res.info(t('unlock.only_restrictions', { name: files[a].name })); continue; }
          let doc;
          try { doc = await Doc.load(bytes, { password: s.input.value, updateMetadata: false }); } catch { res.error(t('unlock.wrong_password', { name: files[a].name })); continue; }
          // Saved again without the password, with its form, attachments and bookmarks.
          doc.context.trailerInfo.Info ??= probe.context.trailerInfo.Info; // author and title: lost when the index of the file is a stream
          const out = await PDFDocument.load(await doc.save(), { updateMetadata: false });
          // This record may be the one part that was never encrypted: decrypted, it is noise.
          if (String(probe.context.lookup(probe.context.trailerInfo.Encrypt)?.get(PDFName.of('EncryptMetadata'))) === 'false') out.catalog.delete(PDFLib.PDFName.of('Metadata'));
          const name = `${baseName(files[a].name)}_${t('suffix.unlocked')}.pdf`;
          await deliver(res, out, name);
        }
        prog.set(1, t('progress.done'));
      } catch (e) { console.error(e); res.error(e.message || String(e)); prog.set(1, t('form.failed')); }
      btn.disabled = false;
    };
    const after = el('section', { class: 'card', hidden: true }, [
        el('h2', {}, [num(2), t('unlock.enter')]),
        el('div', { class: 'grid' }, [s.element]),
        el('p', { class: 'hint', text: t('unlock.hint') }),
        el('div', { class: 'action' }, [btn, prog.element, res.element]),
    ]);
    picker.onChange = (files) => { if (btn.disabled) return; after.hidden = !files.length; res.clear(); prog.hide(); };
    return el('div', { class: 'tool-layout' }, [
      el('section', { class: 'card' }, [el('h2', {}, [num(1), t('form.files')]), picker.element]),
      after,
    ]);
  },
};

registerStrings({
  pt: {
    'tool.protect.name': 'Proteger com senha', 'tool.protect.summary': 'Criptografa o PDF (AES-256): só abre com a senha.',
    'tool.unlock.name': 'Desbloquear PDF', 'tool.unlock.summary': 'Remove a senha de abertura de um PDF cuja senha você sabe.',
    'password.password': 'Senha para abrir', 'password.confirm': 'Confirme a senha', 'password.show': 'Mostrar', 'password.hide': 'Ocultar',
    'password.strength_hint': 'Use 8+ caracteres, misturando letras, números e símbolos.',
    'password.set': 'Defina a senha',
    'password.keep_warning': 'Guarde bem a senha: sem ela não há como abrir o arquivo — nem nós conseguimos recuperá-la. A senha nunca sai do seu navegador.',
    'password.restrictions': 'Restrições opcionais (impressão, cópia, edição)',
    'password.restrictions_hint': 'Leitores de PDF respeitam essas restrições, mas elas são uma proteção fraca. A proteção forte é a senha de abertura.',
    'password.r_print': 'Impedir impressão', 'password.r_copy': 'Impedir cópia de texto e imagens', 'password.r_edit': 'Impedir edição (alterar, comentar, montar páginas)',
    'password.owner': 'Senha de permissões (opcional)', 'password.owner_help': 'Permite tirar as restrições depois. Se ficar vazia, criamos uma aleatória.',
    'password.action': 'Proteger e salvar', 'password.no_file': 'Escolha pelo menos um PDF.',
    'password.short': 'A senha precisa ter pelo menos 4 caracteres (recomendado: 8 ou mais).', 'password.mismatch': 'As senhas não conferem.',
    'password.already_protected': '{name} já está protegido. Desbloqueie antes de definir uma nova senha.',
    'password.current': 'Senha atual do PDF', 'unlock.enter': 'Informe a senha', 'unlock.action': 'Desbloquear e salvar',
    'unlock.no_password': 'Digite a senha do PDF.', 'unlock.wrong_password': '{name}: senha incorreta.',
    'unlock.no_protection': '{name} não tem senha — nada a fazer.',
    'unlock.only_restrictions': '{name} não tem senha de abertura, só restrições de uso. Esta ferramenta remove apenas senhas que você conhece.',
    'unlock.hint': 'Funciona só com a senha correta: não quebramos senhas. O arquivo sai sem criptografia, com formulário, anexos e favoritos.',
    'password.redo': 'Protegeu um PDF aqui até 17/12/2026? Se ele tinha links, comentários ou formulário, proteja de novo a partir do original: o endereço dos links e esses textos podiam ser lidos sem a senha. O texto das páginas estava protegido. Isso já foi corrigido.',
    'password.archive': 'O original era PDF/A, o padrão para arquivamento, que não permite senha: este arquivo deixa de ser PDF/A. Guarde o original.',
    'password.signature': 'A assinatura digital do original foi retirada: ela deixa de valer em um arquivo com senha e mostraria quem assinou.',
    'suffix.protected': 'protegido', 'suffix.unlocked': 'desbloqueado',
  },
  en: {
    'tool.protect.name': 'Protect with password', 'tool.protect.summary': 'Encrypts the PDF (AES-256): it only opens with the password.',
    'tool.unlock.name': 'Unlock PDF', 'tool.unlock.summary': 'Removes the open password of a PDF whose password you know.',
    'password.password': 'Password to open', 'password.confirm': 'Confirm password', 'password.show': 'Show', 'password.hide': 'Hide',
    'password.strength_hint': 'Use 8+ characters, mixing letters, numbers and symbols.',
    'password.set': 'Set the password',
    'password.keep_warning': 'Keep the password safe: without it the file cannot be opened — not even we can recover it. The password never leaves your browser.',
    'password.restrictions': 'Optional restrictions (printing, copying, editing)',
    'password.restrictions_hint': 'PDF readers honor these restrictions, but they are weak protection. The strong protection is the open password.',
    'password.r_print': 'Prevent printing', 'password.r_copy': 'Prevent copying text and images', 'password.r_edit': 'Prevent editing (changes, comments, page assembly)',
    'password.owner': 'Permissions password (optional)', 'password.owner_help': 'Lets you lift the restrictions later. If empty, we create a random one.',
    'password.action': 'Protect and save', 'password.no_file': 'Choose at least one PDF.',
    'password.short': 'The password must have at least 4 characters (recommended: 8 or more).', 'password.mismatch': 'The passwords do not match.',
    'password.already_protected': '{name} is already protected. Unlock it before setting a new password.',
    'password.current': 'Current PDF password', 'unlock.enter': 'Enter the password', 'unlock.action': 'Unlock and save',
    'unlock.no_password': 'Type the PDF password.', 'unlock.wrong_password': '{name}: wrong password.',
    'unlock.no_protection': '{name} has no password — nothing to do.',
    'unlock.only_restrictions': '{name} has no open password, only usage restrictions. This tool only removes passwords you know.',
    'unlock.hint': 'Works only with the correct password: we do not crack passwords. The file is saved unencrypted, with its form, attachments and bookmarks.',
    'password.redo': 'Protected a PDF here up to December 17, 2026? If it had links, comments or a form, protect it again from the original: the link addresses and those texts could be read without the password. The text of the pages was protected. This is now fixed.',
    'password.archive': 'The original was PDF/A, the archiving standard, which does not allow passwords: this file is no longer PDF/A. Keep the original.',
    'password.signature': 'The digital signature of the original was taken out: it is not valid in a file with a password and would show who signed.',
    'suffix.protected': 'protected', 'suffix.unlocked': 'unlocked',
  },
  es: {
    'tool.protect.name': 'Proteger con contraseña', 'tool.protect.summary': 'Cifra el PDF (AES-256): solo se abre con la contraseña.',
    'tool.unlock.name': 'Desbloquear PDF', 'tool.unlock.summary': 'Quita la contraseña de apertura de un PDF cuya contraseña conoces.',
    'password.password': 'Contraseña para abrir', 'password.confirm': 'Confirma la contraseña', 'password.show': 'Mostrar', 'password.hide': 'Ocultar',
    'password.strength_hint': 'Usa 8+ caracteres, mezclando letras, números y símbolos.',
    'password.set': 'Define la contraseña',
    'password.keep_warning': 'Guarda bien la contraseña: sin ella no hay forma de abrir el archivo — ni nosotros podemos recuperarla. La contraseña nunca sale de tu navegador.',
    'password.restrictions': 'Restricciones opcionales (impresión, copia, edición)',
    'password.restrictions_hint': 'Los lectores de PDF respetan estas restricciones, pero son una protección débil. La protección fuerte es la contraseña de apertura.',
    'password.r_print': 'Impedir impresión', 'password.r_copy': 'Impedir copiar texto e imágenes', 'password.r_edit': 'Impedir edición (cambios, comentarios, montaje de páginas)',
    'password.owner': 'Contraseña de permisos (opcional)', 'password.owner_help': 'Permite quitar las restricciones después. Si queda vacía, creamos una aleatoria.',
    'password.action': 'Proteger y guardar', 'password.no_file': 'Elige al menos un PDF.',
    'password.short': 'La contraseña debe tener al menos 4 caracteres (recomendado: 8 o más).', 'password.mismatch': 'Las contraseñas no coinciden.',
    'password.already_protected': '{name} ya está protegido. Desbloquéalo antes de definir una nueva contraseña.',
    'password.current': 'Contraseña actual del PDF', 'unlock.enter': 'Escribe la contraseña', 'unlock.action': 'Desbloquear y guardar',
    'unlock.no_password': 'Escribe la contraseña del PDF.', 'unlock.wrong_password': '{name}: contraseña incorrecta.',
    'unlock.no_protection': '{name} no tiene contraseña: no hay nada que hacer.',
    'unlock.only_restrictions': '{name} no tiene contraseña de apertura, solo restricciones de uso. Esta herramienta solo quita contraseñas que conoces.',
    'unlock.hint': 'Solo funciona con la contraseña correcta: no rompemos contraseñas. El archivo se guarda sin cifrado, con formulario, adjuntos y marcadores.',
    'password.redo': '¿Protegiste un PDF aquí hasta el 17/12/2026? Si tenía enlaces, comentarios o formulario, protégelo de nuevo desde el original: las direcciones de los enlaces y esos textos se podían leer sin la contraseña. El texto de las páginas estaba protegido. Ya está corregido.',
    'password.archive': 'El original era PDF/A, el estándar de archivo, que no permite contraseña: este archivo deja de ser PDF/A. Guarda el original.',
    'password.signature': 'La firma digital del original se quitó: deja de valer en un archivo con contraseña y mostraría quién firmó.',
    'suffix.protected': 'protegido', 'suffix.unlocked': 'desbloqueado',
  },
});

// -----------------------------------------------------------------------
// Strings (pt / en / es)
// -----------------------------------------------------------------------
registerStrings({
  pt: {
    'group.security': 'Segurança',
    'tool.redact.name': 'Ocultar dados (redação)', 'tool.redact.summary': 'Apaga de verdade textos e imagens sensíveis (CPF, nomes, valores) — não só cobre.',
    'tool.sign.name': 'Assinar PDF', 'tool.sign.summary': 'Desenhe, digite ou envie sua assinatura e posicione nas páginas.',
    'viewer.page': 'Página {n} de {t}', 'viewer.previous': 'Página anterior', 'viewer.next': 'Próxima página',
    'redact.choose': 'Escolha o PDF', 'redact.sel_t': 'Arraste o PDF com dados a ocultar',
    'redact.mark': 'Marque o que deve sumir',
    'redact.hint': 'Arraste sobre a página para cobrir uma área; o × remove a marca. Ou busque um texto/padrão para marcar automaticamente.',
    'redact.type': 'Buscar', 'redact.type_text': 'Texto exato', 'redact.type_email': 'E-mail',
    'redact.term': 'Texto', 'redact.term_ph': 'Ex.: João da Silva', 'redact.mark_button': 'Marcar ocorrências',
    'redact.found': '{n} ocorrência(s) marcada(s) em {p} página(s). Confira visualmente antes de salvar.',
    'redact.nothing': 'Nada encontrado. Em PDFs escaneados (imagem) não há texto para buscar: rode o OCR antes ou marque à mão.',
    'redact.undo': 'Desfazer', 'redact.clear': 'Limpar tudo', 'redact.total': '{n} área(s) marcada(s)', 'redact.remove': 'Remover marca',
    'redact.save': 'Aplicar e salvar', 'redact.quality': 'Qualidade das páginas ocultadas',
    'redact.q150': '150 DPI (arquivo menor)', 'redact.q200': '200 DPI (recomendado)', 'redact.q300': '300 DPI (máxima)',
    'redact.apply': 'Ocultar e salvar',
    'redact.redo': 'Ocultou dados aqui até 17/12/2026 em um PDF com links entre as páginas, como um sumário clicável? Refaça a partir do original: o texto podia continuar escondido no arquivo. Isso já foi corrigido.',
    'redact.warning': 'Como funciona: cada página com marca vira uma imagem com as áreas pintadas de preto — o conteúdo por baixo é apagado de verdade (não dá para copiar nem recuperar). Páginas sem marca ficam intactas. Os metadados do arquivo original não são copiados.',
    'redact.no_marks': 'Marque pelo menos uma área antes de salvar.',
    'redact.progress': 'Processando página {n} de {t}…', 'redact.checking': 'Conferindo o resultado…',
    'redact.ok': 'Conferido: as {n} página(s) ocultadas não contêm mais texto.',
    'redact.remaining': 'Atenção: "{term}" ainda aparece em {n} página(s). Marque essas ocorrências também.',
    'sign.legal_intro': '<b>Assinatura visual</b> (eletrônica simples): serve para acordos informais. Para validade jurídica plena, use uma assinatura digital certificada — e faça todas as edições <b>antes</b>, pois alterar o PDF depois invalida a assinatura certificada.',
    'sign.where': 'Onde a assinatura precisa valer?', 'sign.r_br': 'Brasil', 'sign.r_pt': 'Portugal', 'sign.r_eu': 'União Europeia (outros países)', 'sign.r_other': 'Outro país',
    'sign.g_br': 'Use a <a href="{url}" target="_blank" rel="noopener noreferrer">assinatura gov.br</a> (gratuita, precisa de conta gov.br prata ou ouro) ou um certificado ICP-Brasil (e-CPF). Para conferir, use validar.iti.gov.br.',
    'sign.g_pt': 'Use a <a href="{url}" target="_blank" rel="noopener noreferrer">assinatura digital com Chave Móvel Digital</a> ou o Cartão de Cidadão (autenticacao.gov.pt): tem a mesma validade de uma assinatura à mão.',
    'sign.g_eu': 'Use uma assinatura eletrônica qualificada (eIDAS), de um prestador da <a href="{url}" target="_blank" rel="noopener noreferrer">lista de confiança da UE</a>. Em muitos países, o documento de identidade nacional já permite assinar.',
    'sign.g_other': 'Procure um serviço de assinatura digital certificada reconhecido no seu país (autoridade certificadora local). Em muitos países — por exemplo, nos EUA (lei ESIGN) — assinaturas eletrônicas simples como esta já valem para a maioria dos contratos privados.',
    'sign.choose': 'Escolha o PDF', 'sign.sel_t': 'Arraste o PDF a assinar',
    'sign.create': 'Crie sua assinatura', 'sign.draw': 'Desenhar', 'sign.type': 'Digitar', 'sign.image': 'Imagem',
    'sign.draw_hint': 'Desenhe com o mouse ou o dedo no quadro abaixo.', 'sign.clear': 'Limpar',
    'sign.color': 'Cor', 'sign.black': 'Preto', 'sign.blue': 'Azul (caneta)',
    'sign.name': 'Seu nome', 'sign.name_ph': 'Ex.: Maria Souza', 'sign.style': 'Estilo',
    'sign.f1': 'Manuscrita', 'sign.f2': 'Clássica', 'sign.f3': 'Simples',
    'sign.image_button': 'Escolher imagem da assinatura', 'sign.background': 'Remover fundo branco',
    'sign.preview': 'Prévia da assinatura', 'sign.ready': 'Assinatura pronta. Agora clique na página para posicioná-la.',
    'sign.empty': 'Crie a assinatura primeiro (passo 2).',
    'sign.place': 'Posicione nas páginas',
    'sign.place_hint': 'Clique na página para colocar a assinatura. Arraste para mover, use o canto azul para redimensionar e o × para remover.',
    'sign.date': 'Adicionar a data abaixo da assinatura', 'sign.repeat': 'Repetir em todas as páginas',
    'sign.total': '{n} assinatura(s) posicionada(s)', 'sign.resize': 'Arraste para redimensionar', 'sign.remove': 'Remover',
    'sign.none_placed': 'Coloque a assinatura em pelo menos uma página.',
    'sign.save': 'Salvar', 'sign.apply': 'Assinar e salvar',
    'suffix.redacted': 'ocultado', 'suffix.signed': 'assinado',
  },
  en: {
    'group.security': 'Security',
    'tool.redact.name': 'Redact PDF', 'tool.redact.summary': 'Truly removes sensitive text and images (IDs, names, amounts) — not just covers them.',
    'tool.sign.name': 'Sign PDF', 'tool.sign.summary': 'Draw, type or upload your signature and place it on the pages.',
    'viewer.page': 'Page {n} of {t}', 'viewer.previous': 'Previous page', 'viewer.next': 'Next page',
    'redact.choose': 'Choose the PDF', 'redact.sel_t': 'Drag the PDF with data to redact',
    'redact.mark': 'Mark what must disappear',
    'redact.hint': 'Drag over the page to cover an area; × removes a mark. Or search a text/pattern to mark it automatically.',
    'redact.type': 'Search', 'redact.type_text': 'Exact text', 'redact.type_email': 'Email',
    'redact.term': 'Text', 'redact.term_ph': 'e.g. John Smith', 'redact.mark_button': 'Mark matches',
    'redact.found': '{n} match(es) marked on {p} page(s). Check them visually before saving.',
    'redact.nothing': 'Nothing found. Scanned PDFs (images) have no text to search: run OCR first or mark by hand.',
    'redact.undo': 'Undo', 'redact.clear': 'Clear all', 'redact.total': '{n} area(s) marked', 'redact.remove': 'Remove mark',
    'redact.save': 'Apply and save', 'redact.quality': 'Quality of redacted pages',
    'redact.q150': '150 DPI (smaller file)', 'redact.q200': '200 DPI (recommended)', 'redact.q300': '300 DPI (maximum)',
    'redact.apply': 'Redact and save',
    'redact.redo': 'Redacted a PDF here up to December 17, 2026, with links between its pages, such as a clickable table of contents? Redo it from the original: the text could stay hidden in the file. This is now fixed.',
    'redact.warning': 'How it works: each marked page becomes an image with the areas painted black — the content underneath is really erased (it cannot be copied or recovered). Unmarked pages stay intact. The original file metadata is not copied.',
    'redact.no_marks': 'Mark at least one area before saving.',
    'redact.progress': 'Processing page {n} of {t}…', 'redact.checking': 'Checking the result…',
    'redact.ok': 'Checked: the {n} redacted page(s) no longer contain text.',
    'redact.remaining': 'Warning: "{term}" still appears on {n} page(s). Mark those matches too.',
    'sign.legal_intro': '<b>Visual signature</b> (simple electronic signature): fine for informal agreements. For full legal validity, use a certified digital signature — and make all edits <b>first</b>: changing the PDF afterwards invalidates a certified signature.',
    'sign.where': 'Where must the signature be valid?', 'sign.r_br': 'Brazil', 'sign.r_pt': 'Portugal', 'sign.r_eu': 'European Union (other countries)', 'sign.r_other': 'Another country',
    'sign.g_br': 'Use the <a href="{url}" target="_blank" rel="noopener noreferrer">gov.br signature</a> (free, needs a silver or gold gov.br account) or an ICP-Brasil certificate (e-CPF). To check it, use validar.iti.gov.br.',
    'sign.g_pt': 'Use the <a href="{url}" target="_blank" rel="noopener noreferrer">Chave Móvel Digital digital signature</a> or the Citizen Card (autenticacao.gov.pt): it has the same validity as a handwritten signature.',
    'sign.g_eu': 'Use a qualified electronic signature (eIDAS) from a provider on the <a href="{url}" target="_blank" rel="noopener noreferrer">EU trusted lists</a>. In many countries your national ID card can already sign.',
    'sign.g_other': 'Look for a certified digital signature service recognized in your country (local certificate authority). In many countries — e.g. the US (ESIGN Act) — simple electronic signatures like this one are already valid for most private contracts.',
    'sign.choose': 'Choose the PDF', 'sign.sel_t': 'Drag the PDF to sign',
    'sign.create': 'Create your signature', 'sign.draw': 'Draw', 'sign.type': 'Type', 'sign.image': 'Image',
    'sign.draw_hint': 'Draw with the mouse or your finger in the box below.', 'sign.clear': 'Clear',
    'sign.color': 'Color', 'sign.black': 'Black', 'sign.blue': 'Blue (pen)',
    'sign.name': 'Your name', 'sign.name_ph': 'e.g. Mary Smith', 'sign.style': 'Style',
    'sign.f1': 'Handwritten', 'sign.f2': 'Classic', 'sign.f3': 'Plain',
    'sign.image_button': 'Choose signature image', 'sign.background': 'Remove white background',
    'sign.preview': 'Signature preview', 'sign.ready': 'Signature ready. Now click the page to place it.',
    'sign.empty': 'Create the signature first (step 2).',
    'sign.place': 'Place it on the pages',
    'sign.place_hint': 'Click the page to place the signature. Drag to move, use the blue corner to resize and × to remove.',
    'sign.date': 'Add the date below the signature', 'sign.repeat': 'Repeat on every page',
    'sign.total': '{n} signature(s) placed', 'sign.resize': 'Drag to resize', 'sign.remove': 'Remove',
    'sign.none_placed': 'Place the signature on at least one page.',
    'sign.save': 'Save', 'sign.apply': 'Sign and save',
    'suffix.redacted': 'redacted', 'suffix.signed': 'signed',
  },
  es: {
    'group.security': 'Seguridad',
    'tool.redact.name': 'Ocultar datos (redacción)', 'tool.redact.summary': 'Elimina de verdad textos e imágenes sensibles (documentos, nombres, importes): no solo los tapa.',
    'tool.sign.name': 'Firmar PDF', 'tool.sign.summary': 'Dibuja, escribe o sube tu firma y colócala en las páginas.',
    'viewer.page': 'Página {n} de {t}', 'viewer.previous': 'Página anterior', 'viewer.next': 'Página siguiente',
    'redact.choose': 'Elige el PDF', 'redact.sel_t': 'Arrastra el PDF con datos a ocultar',
    'redact.mark': 'Marca lo que debe desaparecer',
    'redact.hint': 'Arrastra sobre la página para cubrir un área; la × quita la marca. O busca un texto/patrón para marcarlo automáticamente.',
    'redact.type': 'Buscar', 'redact.type_text': 'Texto exacto', 'redact.type_email': 'Correo',
    'redact.term': 'Texto', 'redact.term_ph': 'Ej.: Juan Pérez', 'redact.mark_button': 'Marcar coincidencias',
    'redact.found': '{n} coincidencia(s) marcada(s) en {p} página(s). Revísalas antes de guardar.',
    'redact.nothing': 'No se encontró nada. Los PDF escaneados (imagen) no tienen texto: aplica OCR antes o marca a mano.',
    'redact.undo': 'Deshacer', 'redact.clear': 'Borrar todo', 'redact.total': '{n} área(s) marcada(s)', 'redact.remove': 'Quitar marca',
    'redact.save': 'Aplicar y guardar', 'redact.quality': 'Calidad de las páginas ocultadas',
    'redact.q150': '150 DPI (archivo menor)', 'redact.q200': '200 DPI (recomendado)', 'redact.q300': '300 DPI (máxima)',
    'redact.apply': 'Ocultar y guardar',
    'redact.redo': '¿Ocultaste datos aquí hasta el 17/12/2026 en un PDF con enlaces entre sus páginas, como un índice interactivo? Hazlo de nuevo desde el original: el texto podía seguir oculto en el archivo. Ya está corregido.',
    'redact.warning': 'Cómo funciona: cada página marcada se convierte en una imagen con las áreas pintadas de negro: el contenido de debajo se borra de verdad (no se puede copiar ni recuperar). Las páginas sin marcas quedan intactas. Los metadatos del archivo original no se copian.',
    'redact.no_marks': 'Marca al menos un área antes de guardar.',
    'redact.progress': 'Procesando página {n} de {t}…', 'redact.checking': 'Comprobando el resultado…',
    'redact.ok': 'Comprobado: las {n} página(s) ocultadas ya no contienen texto.',
    'redact.remaining': 'Atención: "{term}" todavía aparece en {n} página(s). Márcalas también.',
    'sign.legal_intro': '<b>Firma visual</b> (firma electrónica simple): sirve para acuerdos informales. Para plena validez legal, usa una firma digital certificada — y haz todas las ediciones <b>antes</b>: cambiar el PDF después invalida la firma certificada.',
    'sign.where': '¿Dónde debe tener validez la firma?', 'sign.r_br': 'Brasil', 'sign.r_pt': 'Portugal', 'sign.r_eu': 'Unión Europea (otros países)', 'sign.r_other': 'Otro país',
    'sign.g_br': 'Usa la <a href="{url}" target="_blank" rel="noopener noreferrer">firma gov.br</a> (gratuita, requiere cuenta gov.br plata u oro) o un certificado ICP-Brasil (e-CPF). Para verificarla, usa validar.iti.gov.br.',
    'sign.g_pt': 'Usa la <a href="{url}" target="_blank" rel="noopener noreferrer">firma digital con Chave Móvel Digital</a> o la Tarjeta de Ciudadano (autenticacao.gov.pt): tiene la misma validez que una firma manuscrita.',
    'sign.g_eu': 'Usa una firma electrónica cualificada (eIDAS) de un prestador de las <a href="{url}" target="_blank" rel="noopener noreferrer">listas de confianza de la UE</a>. En muchos países el DNI electrónico ya permite firmar (en España, por ejemplo, el DNIe).',
    'sign.g_other': 'Busca un servicio de firma digital certificada reconocido en tu país (autoridad de certificación local). En muchos países — por ejemplo, en EE. UU. (ley ESIGN) — las firmas electrónicas simples como esta ya valen para la mayoría de los contratos privados.',
    'sign.choose': 'Elige el PDF', 'sign.sel_t': 'Arrastra el PDF a firmar',
    'sign.create': 'Crea tu firma', 'sign.draw': 'Dibujar', 'sign.type': 'Escribir', 'sign.image': 'Imagen',
    'sign.draw_hint': 'Dibuja con el ratón o el dedo en el recuadro de abajo.', 'sign.clear': 'Borrar',
    'sign.color': 'Color', 'sign.black': 'Negro', 'sign.blue': 'Azul (bolígrafo)',
    'sign.name': 'Tu nombre', 'sign.name_ph': 'Ej.: María Gómez', 'sign.style': 'Estilo',
    'sign.f1': 'Manuscrita', 'sign.f2': 'Clásica', 'sign.f3': 'Sencilla',
    'sign.image_button': 'Elegir imagen de la firma', 'sign.background': 'Quitar fondo blanco',
    'sign.preview': 'Vista previa de la firma', 'sign.ready': 'Firma lista. Ahora haz clic en la página para colocarla.',
    'sign.empty': 'Crea la firma primero (paso 2).',
    'sign.place': 'Colócala en las páginas',
    'sign.place_hint': 'Haz clic en la página para colocar la firma. Arrastra para mover, usa la esquina azul para cambiar el tamaño y la × para quitarla.',
    'sign.date': 'Añadir la fecha debajo de la firma', 'sign.repeat': 'Repetir en todas las páginas',
    'sign.total': '{n} firma(s) colocada(s)', 'sign.resize': 'Arrastra para cambiar el tamaño', 'sign.remove': 'Quitar',
    'sign.none_placed': 'Coloca la firma en al menos una página.',
    'sign.save': 'Guardar', 'sign.apply': 'Firmar y guardar',
    'suffix.redacted': 'ocultado', 'suffix.signed': 'firmado',
  },
});

export const securityTools = [redact, sign, protect, unlock];
