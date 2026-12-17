// Office PDF tools — all run in the browser only.
import {
  PDFLib, el, baseName,
  download, bytesOf, loadPdfLib, loadPdfjs, pageThumbnail,
  filePicker, toolLayout, field, selectBox, textInput, progressPanel, resultsPanel,
} from './core.js';
import { t } from './i18n.js';
import { buildZip } from './zip.js';
import { rotationOf } from './cards.js';
import { copyPages } from './copy-pages.js';
import { enlarge } from './preview.js';
import { sortable, moveTo, slide } from './sortable.js';

const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;

// ---------- helpers ----------
function encodableText(font, txt) { let s = ''; for (const c of txt) { try { font.encodeText(c); s += c; } catch { s += '?'; } } return s; }
async function renderPage(page, dpi) {
  const vp = page.getViewport({ scale: dpi / 72 });
  const canvas = el('canvas'); canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
  return canvas;
}
function canvasToBytes(canvas, type, q) {
  return new Promise((ok, fail) => canvas.toBlob(async (b) => b ? ok(new Uint8Array(await b.arrayBuffer())) : fail(new Error(t('err.image'))), type, q));
}
const A4 = { w: 595.28, h: 841.89 };
const mm = (v) => v * 72 / 25.4;
const pdfPicker = () => filePicker({ title: t('picker.drag_pdfs'), sub: t('picker.click_short') });

// =======================================================================
// Merge PDFs
// =======================================================================
const merge = {
  id: 'merge', group: 'organize',
  icon: ic('<path d="M7 3h7l4 4v4"/><path d="M14 3v4h4"/><rect x="3" y="11" width="12" height="10" rx="1.5"/>'),
  mount() {
    const picker = filePicker({ reorder: true, rotate: true, title: t('merge.sel_t'), sub: t('merge.sel_s') });
    return toolLayout({
      picker, actionLabel: t('merge.action'), hint: t('merge.hint'),
      async onRun({ files, prog, res }) {
        if (files.length < 2) throw new Error(t('merge.minimum'));
        const out = await PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
          prog.set(i / files.length, t('merge.merging', { name: files[i].name }));
          const src = await loadPdfLib(await bytesOf(files[i]));
          if (src.isEncrypted) throw new Error(t('compress.protected', { name: files[i].name })); // its pages would come out blank
          const ps = await out.copyPages(src, src.getPageIndices());
          const rotation = rotationOf(files[i]); // turned on its card
          ps.forEach((p) => { if (rotation) p.setRotation(degrees((p.getRotation().angle + rotation) % 360)); out.addPage(p); });
        }
        prog.set(0.97, t('progress.saving'));
        const name = t('filename.merged');
        res.success(name, download(await out.save(), name));
        prog.set(1, t('merge.pages', { n: out.getPageCount() }));
      },
    });
  },
};

// =======================================================================
// Organize pages (reorder, rotate, delete) + split/extract
// =======================================================================
const organize = {
  id: 'organize', group: 'organize',
  icon: ic('<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/>'),
  mount() {
    const cont = el('div', { class: 'tool-layout' });
    const picker = filePicker({ multiple: false, title: t('organize.sel_t'), sub: t('picker.click_short') });
    const area = el('div');
    cont.append(el('section', { class: 'card' }, [el('h2', {}, [num(1), t('organize.choose')]), picker.element]), area);
    picker.onChange = (files) => { if (files.length) open(files[0]); else area.innerHTML = ''; };

    async function open(file) {
      area.innerHTML = '';
      const prog = progressPanel(); area.append(prog.element); prog.set(0.05, t('organize.opening'));
      const bytes = await bytesOf(file);
      let doc;
      // pdf.js neuters the array it receives; we pass a copy and keep 'bytes' for pdf-lib on save.
      try { doc = await loadPdfjs(bytes.slice()).promise; } catch { prog.set(1, t('organize.failed')); return; }
      const N = doc.numPages;
      const items = Array.from({ length: N }, (_, i) => ({ orig: i, rotation: 0, removed: false }));
      const grid = el('div', { class: 'org-grid' });
      const res = resultsPanel();
      const saveBtn = el('button', { class: 'btn primary', text: t('organize.save_organized') });
      const extractBtn = el('button', { class: 'btn ghost', text: t('organize.extract') });

      area.innerHTML = '';
      area.append(
        el('section', { class: 'card' }, [
          el('h2', {}, [num(2), t('organize.organize')]),
          el('p', { class: 'hint', text: t('organize.hint') }),
          grid,
        ]),
        el('section', { class: 'card' }, [el('h2', {}, [num(3), t('organize.save')]), el('div', { class: 'button-row' }, [saveBtn, extractBtn]), res.element]),
      );

      const thumbs = new Array(N);
      for (let i = 0; i < N; i++) {
        prog.set((i + 1) / N, t('organize.thumbnails', { i: i + 1, n: N }));
        const pg = await doc.getPage(i + 1);
        thumbs[i] = await pageThumbnail(pg, 200);
        pg.cleanup();
      }
      prog.hide();

      const visible = () => items.filter((x) => !x.removed);
      const card = new Map(); // item → its card, in `grid` in the same order as `visible()`
      // Moves a page one place (d: -1 or 1) and keeps the focus on the same button,
      // so it can be pressed repeatedly.
      function move(it, d) {
        const list = visible(), j = list.indexOf(it) + d;
        if (!list[j]) return;
        slide(grid, () => moveTo(grid, card.get(it), j));
        applyOrder();
        const [before, after] = card.get(it).querySelectorAll('.org-move button');
        const target = d < 0 ? before : after;
        (target.disabled ? (d < 0 ? after : before) : target).focus();
      }
      function applyOrder() {
        const place = new Map([...grid.children].map((c, i) => [c, i]));
        items.sort((a, b) => (place.get(card.get(a)) ?? Infinity) - (place.get(card.get(b)) ?? Infinity) || 0);
        updateEnds();
      }
      function updateEnds() {
        const list = visible();
        list.forEach((it, i) => {
          const [before, after] = card.get(it).querySelectorAll('.org-move button');
          before.disabled = i === 0; after.disabled = i === list.length - 1;
        });
      }
      function createCard(it) {
        const n = it.orig + 1, pag = t('organize.page', { n });
        const img = el('img', { src: thumbs[it.orig].url, alt: '', draggable: 'false' });
        const rotatePage = (d) => { it.rotation += d; img.style.transform = `rotate(${it.rotation}deg)`; };
        const sheet = el('button', { type: 'button', class: 'org-thumb', 'data-drag': true, 'aria-label': t('preview.enlarge', { name: pag }), onclick: () => enlarge(file, { origin: sheet, page: n, rotation: (it.rotation % 360 + 360) % 360 }) }, [img]);
        const star = el('button', { title: t('organize.mark'), 'aria-label': t('organize.mark') + ' · ' + pag, 'aria-pressed': 'false', html: '★', onclick: () => { it.marked = !it.marked; star.classList.toggle('marked', it.marked); star.ariaPressed = String(it.marked); } });
        return el('div', { class: 'org-card' }, [
          sheet,
          el('div', { class: 'org-move' }, [
            el('button', { title: t('organize.before'), 'aria-label': t('organize.before') + ' · ' + pag, html: '◀', onclick: () => move(it, -1) }),
            el('button', { title: t('organize.after'), 'aria-label': t('organize.after') + ' · ' + pag, html: '▶', onclick: () => move(it, 1) }),
          ]),
          el('div', { class: 'org-rotate' }, [
            el('button', { title: t('organize.rotate_left'), 'aria-label': t('organize.rotate_left') + ' · ' + pag, html: '⟲', onclick: () => rotatePage(-90) }),
            star,
            el('button', { title: t('organize.rotate_right'), 'aria-label': t('organize.rotate_right') + ' · ' + pag, html: '⟳', onclick: () => rotatePage(90) }),
          ]),
          el('div', { class: 'org-footer' }, [el('span', { text: pag }), el('button', { class: 'delete', title: t('organize.delete'), 'aria-label': t('organize.delete') + ' · ' + pag, html: '✕', onclick: () => remove(it) })]),
        ]);
      }
      function remove(it) {
        it.removed = true;
        slide(grid, () => card.get(it).remove());
        updateEnds();
        if (!visible().length) grid.before(el('p', { class: 'empty', text: t('organize.all_deleted') }));
      }
      for (const it of items) { card.set(it, createCard(it)); grid.append(card.get(it)); }
      updateEnds();
      sortable(grid, applyOrder);

      async function save(onlyMarked) {
        res.clear();
        const src = await loadPdfLib(bytes);
        const out = await PDFDocument.create();
        let order = items.filter((it) => !it.removed);
        if (onlyMarked) order = order.filter((it) => it.marked);
        if (!order.length) { res.error(onlyMarked ? t('organize.mark_one') : t('organize.no_page')); return; }
        const copies = await copyPages(out, src, order.map((it) => it.orig));
        copies.forEach((pg, i) => { pg.setRotation(degrees(((pg.getRotation().angle + order[i].rotation) % 360 + 360) % 360)); out.addPage(pg); });
        const name = `${baseName(file.name)}_${onlyMarked ? t('suffix.extracted') : t('suffix.organized')}.pdf`;
        res.success(name, download(await out.save(), name));
      }
      saveBtn.onclick = () => save(false);
      extractBtn.onclick = () => save(true);
    }
    return cont;
  },
};

// =======================================================================
// Images -> PDF
// =======================================================================
const imagesToPdf = {
  id: 'images-to-pdf', group: 'convert',
  icon: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5L5 20"/>'),
  mount() {
    const picker = filePicker({ accept: 'image/*,.jpg,.jpeg,.png,.webp,.bmp,.gif', reorder: true, title: t('to_pdf.sel_t'), sub: t('to_pdf.sel_s') });
    const pag = selectBox([['fit', t('to_pdf.size_fit')], ['a4', t('to_pdf.size_a4')], ['a4p', t('to_pdf.size_a4p')]], 'fit');
    const margin = selectBox([['0', t('to_pdf.m0')], ['10', t('to_pdf.m10')], ['20', t('to_pdf.m20')]], '0');
    return toolLayout({
      picker, options: [field(t('field.page_size'), pag), field(t('to_pdf.margin'), margin)], actionLabel: t('to_pdf.action'),
      async onRun({ files, prog, res }) {
        const out = await PDFDocument.create();
        const m = mm(parseInt(margin.value, 10));
        for (let i = 0; i < files.length; i++) {
          prog.set(i / files.length, t('to_pdf.add', { name: files[i].name }));
          let img;
          try { img = await embedImage(out, files[i]); } catch { res.error(t('to_pdf.not_supported', { name: files[i].name })); continue; }
          if (pag.value === 'fit') {
            const w = img.width * 0.75, h = img.height * 0.75;
            out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
          } else {
            const pw = pag.value === 'a4' ? A4.w : A4.h, ph = pag.value === 'a4' ? A4.h : A4.w;
            const page = out.addPage([pw, ph]);
            const cw = pw - 2 * m, ch = ph - 2 * m, s = Math.min(cw / img.width, ch / img.height);
            const w = img.width * s, h = img.height * s;
            page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
          }
        }
        if (!out.getPageCount()) throw new Error(t('to_pdf.none'));
        prog.set(0.97, t('progress.saving'));
        const name = t('filename.images');
        res.success(name, download(await out.save(), name));
        prog.set(1, t('to_pdf.pages', { n: out.getPageCount() }));
      },
    });
  },
};
async function embedImage(out, file) {
  const bytes = await bytesOf(file), name = file.name.toLowerCase(), type = (file.type || '').toLowerCase();
  const jpg = type === 'image/jpeg' || /\.jpe?g$/.test(name);
  // The PDF would carry the notes of the photo: the place, the date, the phone.
  const clean = jpg && jpegOrientation(bytes) === 1 && withoutPhotoData(bytes);
  if (clean) return out.embedJpg(clean);
  if (type === 'image/png' || name.endsWith('.png')) return out.embedPng(bytes);
  const bmp = await createImageBitmap(new Blob([bytes]));
  const c = el('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
  return jpg ? out.embedJpg(await canvasToBytes(c, 'image/jpeg', 0.92)) : out.embedPng(await canvasToBytes(c, 'image/png'));
}
/**
 * The same JPEG, pixel by pixel, without what is not image: notes (EXIF with the place,
 * XMP, comments) and whatever comes after its end, where phones keep a short video.
 * Null when the file cannot be followed: then it is redrawn.
 */
export function withoutPhotoData(b) {
  const parts = [b.subarray(0, 2)];
  let p = 2;
  while (p + 3 < b.length && b[p] === 0xFF) {
    const kind = b[p + 1];
    if (kind === 0xFF) { p++; continue; } // padding
    if (kind === 0xD9) { parts.push(b.subarray(p, p + 2)); return joined(parts); }
    let end = p + 2 + (b[p + 2] << 8 | b[p + 3]);
    const needed = kind < 0xE0 || kind === 0xE0 || kind === 0xEE; // 0xEE: how the colors are stored
    if (kind === 0xDA) while (end < b.length && !(b[end] === 0xFF && b[end + 1] !== 0 && (b[end + 1] < 0xD0 || b[end + 1] > 0xD7))) end++;
    if (needed) parts.push(b.subarray(p, Math.min(end, b.length)));
    p = end;
  }
  const ended = b[p] === 0xFF && b[p + 1] === 0xD9;
  if ((p < b.length && !ended) || parts.length < 3) return null;
  return joined([...parts, new Uint8Array([0xFF, 0xD9])]); // closed even when the file was cut short
}
function joined(parts) {
  const all = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let at = 0;
  for (const x of parts) { all.set(x, at); at += x.length; }
  return all;
}
// Phones store the photo as the sensor saw it plus a note on how to turn it (EXIF tag
// 0x0112). A PDF ignores the note, so those photos are redrawn upright. 1 = nothing to do.
function jpegOrientation(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    for (let p = 2; v.getUint8(p) === 0xFF && v.getUint8(p + 1) !== 0xDA; p += 2 + v.getUint16(p + 2)) {
      if (v.getUint8(p + 1) !== 0xE1 || v.getUint32(p + 4) !== 0x45786966) continue; // APP1 "Exif"
      const tiff = p + 10, le = v.getUint16(tiff) === 0x4949, ifd = tiff + v.getUint32(tiff + 4, le);
      for (let i = 0, n = v.getUint16(ifd, le); i < n; i++) {
        const e = ifd + 2 + i * 12;
        if (v.getUint16(e, le) === 0x0112) return v.getUint16(e + 8, le) || 1;
      }
    }
  } catch { /* cut short: treat it as a photo without the note */ }
  return 1;
}

// =======================================================================
// PDF -> Images (ZIP)
// =======================================================================
const pdfToImages = {
  id: 'pdf-to-images', group: 'convert',
  icon: ic('<path d="M7 3h7l4 4v14H7z" opacity=".55"/><rect x="3" y="8" width="13" height="11" rx="1.5"/><circle cx="7" cy="12" r="1.2"/><path d="M16 17l-4-4-5 6"/>'),
  mount() {
    const dpi = selectBox([['100', t('to_images.dpi100')], ['150', t('to_images.dpi150')], ['200', t('to_images.dpi200')]], '150');
    const fmt = selectBox([['png', t('to_images.png')], ['jpeg', t('to_images.jpg')]], 'png');
    const picker = pdfPicker();
    return toolLayout({
      picker, options: [field(t('field.resolution'), dpi), field(t('field.format'), fmt)], actionLabel: t('to_images.action'),
      async onRun({ files, prog, res }) {
        const ext = fmt.value === 'png' ? 'png' : 'jpg', type = fmt.value === 'png' ? 'image/png' : 'image/jpeg';
        const images = [];
        let totalPages = 0;
        const docs = [];
        for (const f of files) { const tk = loadPdfjs(await bytesOf(f)); const d = await tk.promise; docs.push([f, d, tk]); totalPages += d.numPages; }
        let done = 0;
        for (const [f, d, tk] of docs) {
          for (let i = 1; i <= d.numPages; i++) {
            prog.set(done / totalPages, t('to_images.page', { name: f.name, i, total: d.numPages }));
            const pg = await d.getPage(i);
            const canvas = await renderPage(pg, parseInt(dpi.value, 10)); pg.cleanup();
            images.push({ name: `${baseName(f.name)}_p${String(i).padStart(2, '0')}.${ext}`, data: await canvasToBytes(canvas, type, 0.9) });
            done++;
          }
          await tk.destroy();
        }
        prog.set(0.98, t('to_images.zip'));
        if (images.length === 1) { res.success(images[0].name, download(images[0].data, images[0].name, type)); }
        else { const name = t('filename.images_zip'); res.success(name, download(buildZip(images), name, 'application/zip')); }
        prog.set(1, t('to_images.done', { n: images.length }));
      },
    });
  },
};

// =======================================================================
// Watermark / stamp
// =======================================================================
const watermark = {
  id: 'watermark', group: 'edit',
  icon: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6 15l5-6 4 5 3-3"/>'),
  mount() {
    const text = textInput({ placeholder: t('watermark.ph'), value: t('watermark.ph') });
    const style = selectBox([['diagonal', t('watermark.pos_diagonal')], ['bottom', t('watermark.pos_bottom')], ['top', t('watermark.pos_top')]], 'diagonal');
    const opacity = selectBox([['0.12', t('watermark.light')], ['0.25', t('watermark.medium')], ['0.45', t('watermark.strong')]], '0.25');
    const color = selectBox([['gray', t('watermark.gray')], ['red', t('watermark.red')], ['blue', t('watermark.blue')]], 'gray');
    const picker = pdfPicker();
    const COLORS = { gray: rgb(0.5, 0.5, 0.5), red: rgb(0.8, 0.1, 0.1), blue: rgb(0.1, 0.25, 0.7) };
    return toolLayout({
      picker, options: [field(t('watermark.text'), text), field(t('field.position'), style), field(t('watermark.strength'), opacity), field(t('field.color'), color)], actionLabel: t('watermark.action'),
      async onRun({ files, prog, res }) {
        const txt = (text.value || t('watermark.ph')).trim();
        for (let a = 0; a < files.length; a++) {
          prog.set(a / files.length, `${files[a].name}…`);
          const doc = await loadPdfLib(await bytesOf(files[a]));
          const font = await doc.embedFont(StandardFonts.HelveticaBold);
          const tx = encodableText(font, txt);
          for (const page of doc.getPages()) {
            const { width: pw, height: ph } = page.getSize();
            const size = style.value === 'diagonal' ? Math.max(24, Math.min(90, pw / (tx.length * 0.62))) : Math.max(12, pw / 28);
            const tw = font.widthOfTextAtSize(tx, size);
            const common = { size, font, color: COLORS[color.value], opacity: parseFloat(opacity.value) };
            if (style.value === 'diagonal') {
              const ang = Math.atan2(ph, pw);
              page.drawText(tx, { x: pw / 2 - (tw / 2) * Math.cos(ang), y: ph / 2 - (tw / 2) * Math.sin(ang), rotate: degrees(ang * 180 / Math.PI), ...common });
            } else {
              const y = style.value === 'bottom' ? mm(10) : ph - mm(10) - size;
              page.drawText(tx, { x: (pw - tw) / 2, y, ...common });
            }
          }
          const name = `${baseName(files[a].name)}_${t('suffix.watermark')}.pdf`;
          res.success(name, download(await doc.save(), name));
        }
        prog.set(1, t('progress.done'));
      },
    });
  },
};

// =======================================================================
// Page numbers
// =======================================================================
const pageNumbers = {
  id: 'page-numbers', group: 'edit',
  icon: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 17h2m4 0h2"/><path d="M12 7v4"/>'),
  mount() {
    const format = selectBox([[t('numbers.fmt1'), t('numbers.f1')], [t('numbers.fmt2'), t('numbers.f2')], [t('numbers.fmt3'), t('numbers.f3')], [t('numbers.fmt4'), t('numbers.f4')]], t('numbers.fmt3'));
    const position = selectBox([['bc', t('numbers.pos_bc')], ['br', t('numbers.pos_br')], ['bl', t('numbers.pos_bl')], ['tc', t('numbers.pos_tc')], ['tr', t('numbers.pos_tr')]], 'bc');
    const start = textInput({ type: 'number', value: '1', min: '0', style: 'width:6rem' });
    const size = selectBox([['9', t('numbers.small')], ['11', t('numbers.medium')], ['14', t('numbers.large')]], '11');
    const picker = pdfPicker();
    return toolLayout({
      picker, options: [field(t('numbers.format'), format), field(t('field.position'), position), field(t('numbers.start'), start), field(t('field.page_size'), size)], actionLabel: t('numbers.action'),
      async onRun({ files, prog, res }) {
        const begin = parseInt(start.value, 10) || 0, fontSize = parseInt(size.value, 10), margin = mm(10);
        for (let a = 0; a < files.length; a++) {
          prog.set(a / files.length, `${files[a].name}…`);
          const doc = await loadPdfLib(await bytesOf(files[a]));
          const font = await doc.embedFont(StandardFonts.Helvetica);
          const pages = doc.getPages(), total = pages.length;
          pages.forEach((page, i) => {
            const tx = encodableText(font, format.value.replace('{n}', begin + i).replace('{t}', begin + total - 1));
            const tw = font.widthOfTextAtSize(tx, fontSize);
            const { width: pw, height: ph } = page.getSize();
            const topBar = position.value[0] === 't';
            const y = topBar ? ph - margin - fontSize : margin;
            const side = position.value[1];
            const x = side === 'c' ? (pw - tw) / 2 : side === 'r' ? pw - margin - tw : margin;
            page.drawText(tx, { x, y, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) });
          });
          const name = `${baseName(files[a].name)}_${t('suffix.numbered')}.pdf`;
          res.success(name, download(await doc.save(), name));
        }
        prog.set(1, t('progress.done'));
      },
    });
  },
};

// =======================================================================
// Extract text (.txt)
// =======================================================================
const extractText = {
  id: 'extract-text', group: 'convert',
  icon: ic('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 16h6M9 10h3"/>'),
  mount() {
    const picker = pdfPicker();
    return toolLayout({
      picker, actionLabel: t('extract.action'), hint: t('extract.hint'),
      async onRun({ files, prog, res }) {
        for (let a = 0; a < files.length; a++) {
          prog.set(a / files.length, `${files[a].name}…`);
          const task = loadPdfjs(await bytesOf(files[a]));
          const doc = await task.promise;
          let txt = '';
          for (let i = 1; i <= doc.numPages; i++) {
            const pg = await doc.getPage(i);
            const c = await pg.getTextContent();
            txt += `\n\n--- ${t('extract.page', { n: i })} ---\n\n` + c.items.map((x) => x.str).join(' ');
            pg.cleanup();
          }
          await task.destroy();
          const cleaned = txt.trim();
          if (cleaned.replace(/-{3}[^\n]*-{3}/g, '').trim().length < 10) {
            res.error(t('extract.too_little', { name: files[a].name }));
            continue;
          }
          const name = `${baseName(files[a].name)}.txt`;
          res.success(name, download(new TextEncoder().encode(cleaned), name, 'text/plain;charset=utf-8'));
        }
        prog.set(1, t('progress.done'));
      },
    });
  },
};

// ---------- icons ----------
function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
function num(n) { return el('span', { class: 'num', text: n }); }

export const tools = [merge, organize, imagesToPdf, pdfToImages, watermark, pageNumbers, extractText];
