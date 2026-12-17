// Shared core: utilities, PDF loading and UI components.
// Everything runs in the browser; none of these functions makes an external request.
import * as pdfjsLib from '../lib/pdfjs/pdf.min.mjs';
import { t } from './i18n.js';
import { fileGrid } from './cards.js';

const BASE = new URL('../', import.meta.url); // the app/ folder
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('lib/pdfjs/pdf.worker.min.mjs', BASE).href;

export { pdfjsLib };
export const PDFLib = window.PDFLib;
export const appUrl = (p) => new URL(p, BASE).href;

// ---------- DOM ----------
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function el(tag, props = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  for (const k of [].concat(kids)) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}

// ---------- Text / format ----------
export function formatSize(b) {
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(0) + ' KB';
  return (b / 1024 / 1024).toFixed(1) + ' MB';
}
export const baseName = (n) => n.replace(/\.[^.]+$/, '');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** "3-5, 8, 10-" -> [2,3,4,7,9,...] (0-based). Empty = all. */
export function parsePages(text, total) {
  const txt = (text || '').trim().toLowerCase();
  if (!txt || txt === 'todas' || txt === 'all') return [...Array(total).keys()];
  const res = new Set();
  for (const part of txt.split(/[,;\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const a = m[1] ? parseInt(m[1], 10) : 1;
      const b = m[2] ? parseInt(m[2], 10) : total;
      if (a < 1 || b < a) throw new Error(t('err.range', { p: part }));
      for (let i = a; i <= Math.min(b, total); i++) res.add(i - 1);
    } else if (/^\d+$/.test(part)) {
      const n = parseInt(part, 10);
      if (n < 1 || n > total) throw new Error(t('err.page', { n, total }));
      res.add(n - 1);
    } else throw new Error(t('err.not_understood', { p: part }));
  }
  if (!res.size) throw new Error(t('err.no_page'));
  return [...res].sort((x, y) => x - y);
}

export function pagesLabel(idx) {
  const parts = [];
  for (let i = 0; i < idx.length; i++) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
    parts.push(i === j ? `${idx[i] + 1}` : `${idx[i] + 1}-${idx[j] + 1}`);
    i = j;
  }
  const s = parts.join('_');
  return s.length > 40 ? 'selecao' : s;
}

// ---------- Download ----------
// Installed on an iPhone or iPad, the site has no browser around it to keep downloads: the
// file goes through the Share menu, which needs a tap.
const sharesFiles = (file) => navigator.standalone === true && !!navigator.canShare?.({ files: [file] });
export function download(bytes, name, type = 'application/pdf') {
  const file = new File([bytes], name, { type });
  const url = URL.createObjectURL(file);
  outputs.set(url, file);
  if (sharesFiles(file)) return url;
  const a = el('a', { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  return url;
}

// Saved files stay available ("download again", "continue with this file") until
// the result is cleared or the user leaves the tool.
const outputs = new Map(); // url → File
export const fileOf = (url) => outputs.get(url);
export function releaseOutputs(urls = [...outputs.keys()]) {
  for (const url of urls) {
    outputs.delete(url);
    setTimeout(() => URL.revokeObjectURL(url), 60000); // a download may still be starting
  }
}

// ---------- PDF ----------
export async function bytesOf(file) { return new Uint8Array(await file.arrayBuffer()); }

/**
 * Opens a PDF to change it. A protected one is refused: its content is encrypted, and
 * pdf-lib would save it with blank pages. `name` is shown in the message.
 */
export async function loadPdfLib(bytes, name) {
  let doc;
  try {
    doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    doc.getPageCount(); // a damaged file may only fail here
  } catch { throw new Error(`${name}: ${t('err.open')}`); }
  if (!doc.isEncrypted) return doc;
  await openToEdit(bytes, name); // refuses, saying which protection it is
  throw new Error(t('err.restricted', { name }));
}
/** Opens a PDF with pdf.js, to read it. */
export async function openPdf(bytes, name, options) {
  const task = loadPdfjs(bytes.slice(), options); // pdf.js neuters the array it receives
  try { return await task.promise; } catch (e) {
    task.destroy();
    throw new Error(e?.name === 'PasswordException' ? t('err.locked', { name }) : `${name}: ${t('err.open')}`);
  }
}
/** The same, for the tools that show the pages before changing them. */
export async function openToEdit(bytes, name) {
  const doc = await openPdf(bytes, name);
  if (!(await doc.getMetadata()).info.EncryptFilterName) return doc;
  doc.loadingTask.destroy();
  throw new Error(t('err.restricted', { name })); // opens without a password, but may not be changed
}
/** For several files: one that cannot be opened is reported, and the others go on. */
export async function openOrReport(file, res, open = loadPdfLib) {
  try { return await open(await bytesOf(file), file.name); } catch (e) { res.error(e.message); return null; }
}
export function loadPdfjs(bytes, options = {}) {
  return pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, ...options });
}

export async function renderPageToCanvas(page, dpi) {
  const vp = page.getViewport({ scale: dpi / 72 });
  const canvas = el('canvas');
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
  return canvas;
}
export function canvasBytes(canvas, type = 'image/jpeg', q = 0.85) {
  return new Promise((ok, fail) => canvas.toBlob(async (b) => b ? ok(new Uint8Array(await b.arrayBuffer())) : fail(new Error(t('err.image'))), type, q));
}

// The page fitted in `maxSide` pixels. `extraRotation`: extra rotation, in degrees.
export async function drawPage(page, maxSide, extraRotation = 0) {
  const rotation = (page.rotate + extraRotation) % 360;
  const vp1 = page.getViewport({ scale: 1, rotation });
  const vp = page.getViewport({ scale: maxSide / Math.max(vp1.width, vp1.height), rotation });
  const canvas = el('canvas');
  canvas.width = Math.max(1, Math.ceil(vp.width));
  canvas.height = Math.max(1, Math.ceil(vp.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
  return canvas;
}
export async function pageThumbnail(page, maxSide = 240) {
  const canvas = await drawPage(page, maxSide);
  return { url: canvas.toDataURL('image/png'), w: canvas.width, h: canvas.height };
}

// ---------- Component: file picker ----------
// Main pointer is a finger: the pickers say "tap" instead of "drag"/"click".
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)');

function accepts(accept, file) {
  if (!accept || accept === '*') return true;
  const name = file.name.toLowerCase(), type = (file.type || '').toLowerCase();
  return accept.split(',').map((s) => s.trim().toLowerCase()).some((rule) => {
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    if (rule.startsWith('.')) return name.endsWith(rule);
    return type === rule;
  });
}

// The picker on screen, so the page can hand files to it (drop anywhere, files
// chosen on the home page, the result of another tool).
let currentPicker = null;
export const activePicker = () => currentPicker;
export function forgetPicker() { currentPicker = null; }

/**
 * Drag-and-drop file picker. Several files appear as cards with the first page (see
 * cards.js), which can be removed and, optionally, reordered and rotated.
 * With `multiple: false`, a new file replaces the previous one and appears on one line:
 * those tools already show the page right below.
 * With `onFiles`, the new files are handed over instead of listed here; `sync(files)`
 * tells the picker which ones the tool kept.
 * Returns { element, files, onChange, clear, add, sync }.
 */
export function filePicker({
  accept = 'application/pdf,.pdf', multiple = true, reorder = false, rotate = false,
  title = t('picker.drag'), sub = t('picker.click'), touchTitle, touchSub,
  onChange, onFiles,
} = {}) {
  if (IS_TOUCH) {
    title = touchTitle || t(accept.startsWith('image/') ? 'picker.tap_images' : multiple ? 'picker.tap_pdfs' : 'picker.tap_pdf');
    sub = touchSub || t(reorder ? 'picker.tap_order' : 'picker.tap_sub');
  }
  const files = [];
  const input = el('input', { type: 'file', accept, multiple, hidden: true, onchange: (e) => { add(e.target.files); e.target.value = ''; } });
  const zoneTitle = el('span', { class: 'zone-title', text: title });
  const zone = el('label', { class: 'zone', tabindex: '0', role: 'button' }, [
    input,
    el('span', { class: 'zone-icon', 'aria-hidden': 'true', html: DROP_ICON }),
    zoneTitle,
    el('span', { class: 'zone-sub', text: sub }),
  ]);
  zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragenter', 'dragover'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('dragging'); }));
  ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('dragging'); }));
  zone.addEventListener('drop', (e) => add(e.dataTransfer.files));

  const list = el('ul', { class: 'file-list' });
  const grid = multiple && !onFiles ? fileGrid({ reorder, rotate, onChange: (added) => { files.splice(0, files.length, ...added); render(); } }) : null;
  const notice = el('p', { class: 'mini-notice', role: 'status', hidden: true });
  const picker = { element: el('div', { class: 'picker' }, [grid ? grid.element : onFiles ? null : list, notice, zone]), files, onChange, clear, add, sync };
  currentPicker = picker;

  function add(fl) {
    let ignored = 0;
    const accepted = [];
    for (const f of fl) { if (accepts(accept, f)) accepted.push(f); else ignored++; }
    if (onFiles) { render(ignored, false); if (accepted.length) onFiles(accepted); return; }
    if (grid) { files.push(...accepted); grid.add(accepted); }
    else if (accepted.length) files.splice(0, files.length, accepted[0]);
    render(ignored, accepted.length > 0);
  }
  function clear() { files.length = 0; grid?.clear(); render(); }
  function sync(kept) { files.splice(0, files.length, ...kept); render(0, false); }

  function render(ignored = 0, changed = true) {
    // With a file chosen, the drop area shrinks to a line and gives room to the next step.
    zone.classList.toggle('compact', files.length > 0);
    zoneTitle.textContent = files.length ? t(multiple ? 'picker.more' : 'picker.change') : title;
    if (!grid && !onFiles) {
      list.replaceChildren(...files.map((f) => el('li', {}, [
        el('span', { class: 'li-icon', 'aria-hidden': 'true', html: FILE_ICON }),
        el('span', { class: 'name', title: f.name, text: f.name }),
        el('span', { class: 'info', text: formatSize(f.size) }),
        el('button', { class: 'remove', title: t('picker.remove'), 'aria-label': t('picker.remove') + ' ' + f.name, onclick: clear, html: '×' }),
      ])));
    }
    notice.hidden = !ignored;
    if (ignored) notice.textContent = t('picker.ignored', { n: ignored });
    if (changed) picker.onChange?.(files); // only ignored files: keep the work in progress
  }

  return picker;
}

const FILE_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>';
const OK_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M7.8 12.3l2.8 2.8 5.6-5.8"/></svg>';
const DROP_ICON = '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 0l-4 4m4-4l4 4"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>';

// ---------- Component: progress bar + results ----------
export function progressPanel() {
  const bar = el('div', { class: 'bar-fill' });
  const status = el('p', { class: 'status', 'aria-live': 'polite' });
  const wrap = el('div', { class: 'progress', hidden: true }, [el('div', { class: 'bar' }, [bar]), status]);
  return {
    element: wrap,
    set(frac, text) { wrap.hidden = false; bar.style.width = Math.round(frac * 100) + '%'; bar.parentElement.hidden = frac >= 1; if (text != null) status.textContent = text; },
    hide() { wrap.hidden = true; },
  };
}

// Optional element shown below the saved files (set by app.js). Gets the saved files.
let createFooter = null;
export function setSuccessFooter(fn) { createFooter = fn; }

export function resultsPanel() {
  const box = el('div', { class: 'results' });
  const rows = new Map(); // url → its line on the screen
  let footer = null, urls = [];
  const include = (e) => box.insertBefore(e, footer); // the footer stays last
  return {
    element: box,
    clear() { box.innerHTML = ''; footer = null; releaseOutputs(urls); urls = []; },
    success(name, url) {
      urls.push(url);
      const file = fileOf(url), share = !!file && sharesFiles(file);
      const row = el('div', { class: 'result' }, [
        el('span', { class: 'result-icon', 'aria-hidden': 'true', html: OK_ICON }),
        el('span', { class: 'result-text' }, [el('b', { text: name }), el('small', { text: (file ? formatSize(file.size) + ' · ' : '') + t(share ? 'result.ready' : 'result.saved') })]),
        share ? el('button', { type: 'button', class: 'btn primary', text: t('result.share'), onclick: () => navigator.share({ files: [file] }).catch(() => {}) }) // closing the menu is not an error
          : el('a', { class: 'btn ghost', href: url, download: name, text: t('result.download') }),
      ]);
      rows.set(url, row); box.appendChild(row);
      footer?.remove();
      footer = createFooter?.(urls.map(fileOf).filter(Boolean)) || null;
      if (footer) box.appendChild(footer); // rebuilt, so it stays last and knows every file
      if (urls.length === 1) requestAnimationFrame(() => box.scrollIntoView({ block: 'nearest', behavior: REDUCED_MOTION.matches ? 'auto' : 'smooth' }));
    },
    /** Takes back a saved file, when a better one replaces it. */
    remove(url) { urls = urls.filter((u) => u !== url); releaseOutputs([url]); rows.get(url)?.remove(); },
    info(text, action) { const row = el('div', { class: 'result' }, action ? [el('span', { class: 'result-text', text }), action] : [el('span', { text })]); include(row); return row; },
    error(text) { include(el('div', { class: 'result failed' }, [el('span', { text: '✖ ' + text })])); },
  };
}

// ---------- Tool layout: the standard screen of a tool ----------
export function toolLayout({ picker, options = [], actionLabel, onRun, hint }) {
  const prog = progressPanel();
  const res = resultsPanel();
  const btn = el('button', { class: 'btn primary large', disabled: true, text: actionLabel });

  const optionsGrid = options.length ? el('div', { class: 'grid' }, options) : null;

  // One thing at a time: the options and the button appear once there is a file.
  const after = el('section', { class: 'card', hidden: true }, [
    optionsGrid ? el('h2', {}, [step(2), t('form.options')]) : null,
    optionsGrid, hint ? el('p', { class: 'hint', html: hint }) : null,
    el('div', { class: 'action' }, [btn, prog.element, res.element]),
  ]);

  picker.onChange = (files) => {
    btn.disabled = !files.length || btn.dataset.busy === '1';
    if (btn.dataset.busy === '1') return;
    after.hidden = !files.length;
    // The result on screen belongs to the previous files.
    res.clear(); prog.hide();
  };

  btn.onclick = async () => {
    if (!picker.files.length || btn.dataset.busy === '1') return;
    btn.dataset.busy = '1'; btn.disabled = true;
    const txt = btn.textContent; btn.textContent = t('form.running');
    res.clear();
    try {
      await onRun({ files: [...picker.files], prog, res });
    } catch (e) {
      console.error(e);
      res.error(e.message || String(e));
      prog.set(1, t('form.failed'));
    }
    btn.dataset.busy = '0'; btn.textContent = txt; btn.disabled = !picker.files.length;
  };

  return el('div', { class: 'tool-layout' }, [
    el('section', { class: 'card' }, [el('h2', {}, [step(1), t('form.files')]), picker.element]),
    after,
  ]);
}

function step(n) { return el('span', { class: 'num', text: n }); }

// Labelled field (select or input) for the options grid.
export function field(label, control, help) {
  return el('label', { class: 'field' }, [el('span', { text: label }), control, help ? el('small', { text: help }) : null]);
}
export function selectBox(options, initialValue) {
  const s = el('select', {}, options.map(([v, t]) => el('option', { value: v, selected: v === initialValue }, [t])));
  return s;
}
export function textInput(props = {}) { return el('input', { type: 'text', autocomplete: 'off', ...props }); }
