// Quick tools: Rotate, Split, Crop, Photo -> PDF. All local.
import {
  pdfjsLib, PDFLib, el, baseName, formatSize, parsePages,
  download, bytesOf, loadPdfLib, openToEdit, openOrReport, pageThumbnail, renderPageToCanvas, canvasBytes,
  filePicker, toolLayout, field, selectBox, textInput, progressPanel, resultsPanel,
} from './core.js';
import { t } from './i18n.js';
import { buildZip } from './zip.js';
import { fileGrid } from './cards.js';
import { copyPages } from './copy-pages.js';
import { save, tell, deliver } from './hidden-data.js';

const { PDFDocument, degrees } = PDFLib;
const mm = (v) => v * 72 / 25.4;
function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
function num(n) { return el('span', { class: 'num', text: n }); }
const pdfPicker = (title) => filePicker({ title: title || t('picker.drag_pdfs'), sub: t('picker.click_short') });

// =======================================================================
// Rotate PDF
// =======================================================================
const rotate = {
  id: 'rotate', group: 'organize',
  icon: ic('<path d="M21 12a9 9 0 11-3-6.7"/><path d="M21 4v4h-4"/>'),
  mount() {
    const angle = selectBox([['90', t('rotate.right')], ['270', t('rotate.left')], ['180', t('rotate.180')]], '90');
    const pages = textInput({ placeholder: t('common.all_example') });
    const picker = pdfPicker();
    return toolLayout({
      picker, options: [field(t('rotate.direction'), angle), field(t('field.pages'), pages, t('field.pages_empty'))], actionLabel: t('rotate.action'),
      async onRun({ files, prog, res }) {
        const ang = parseInt(angle.value, 10);
        for (let a = 0; a < files.length; a++) {
          prog.set(a / files.length, `${files[a].name}…`);
          const doc = await openOrReport(files[a], res);
          if (!doc) continue;
          const idx = parsePages(pages.value, doc.getPageCount());
          const pgs = doc.getPages();
          idx.forEach((i) => pgs[i].setRotation(degrees((pgs[i].getRotation().angle + ang) % 360)));
          const name = `${baseName(files[a].name)}_${t('suffix.rotated')}.pdf`;
          await deliver(res, doc, name);
        }
        prog.set(1, t('progress.done'));
      },
    });
  },
};

// =======================================================================
// Split PDF
// =======================================================================
const split = {
  id: 'split', group: 'organize',
  icon: ic('<path d="M12 3v18"/><path d="M7 8l-4 4 4 4M17 8l4 4-4 4"/>'),
  mount() {
    const mode = selectBox([['each', t('split.each')], ['blocks', t('split.blocks')]], 'each');
    const n = textInput({ type: 'number', value: '2', min: '1', style: 'width:6rem' });
    const countField = field(t('split.per_block'), n);
    const update = () => { countField.style.display = mode.value === 'blocks' ? '' : 'none'; };
    mode.addEventListener('change', update); update();
    const picker = pdfPicker();
    return toolLayout({
      picker, options: [field(t('split.how'), mode), countField], actionLabel: t('split.action'),
      async onRun({ files, prog, res }) {
        const size = mode.value === 'each' ? 1 : Math.max(1, parseInt(n.value, 10) || 1);
        for (let a = 0; a < files.length; a++) {
          const f = files[a];
          prog.set(a / files.length, `${f.name}…`);
          const src = await openOrReport(f, res);
          if (!src) continue;
          const total = src.getPageCount();
          const parts = []; // { name, doc }
          for (let start = 0; start < total; start += size) {
            const end = Math.min(start + size, total);
            const out = await PDFDocument.create();
            const copies = await copyPages(out, src, Array.from({ length: end - start }, (_, k) => start + k));
            copies.forEach((p) => out.addPage(p));
            const suffix = end - start === 1 ? `${start + 1}` : `${start + 1}-${end}`;
            parts.push({ name: `${baseName(f.name)}_${suffix}.pdf`, doc: out });
          }
          if (parts.length === 1) await deliver(res, parts[0].doc, parts[0].name);
          else {
            const name = `${baseName(f.name)}_${t('suffix.split')}.zip`, type = 'application/zip';
            const write = async () => { const list = []; for (const p of parts) list.push({ name: p.name, data: await save(p.doc) }); return buildZip(list); };
            const url = download(await write(), name, type);
            res.success(name, url);
            tell(res, parts.map((p) => p.doc), { name, url, type, write });
            res.info(t('split.created', { name: f.name, n: parts.length }));
          }
        }
        prog.set(1, t('progress.done'));
      },
    });
  },
};

// =======================================================================
// Crop PDF — by margins, with live preview
// =======================================================================
const crop = {
  id: 'crop', group: 'edit',
  icon: ic('<path d="M6 2v14a2 2 0 002 2h14"/><path d="M2 6h14a2 2 0 012 2v14"/>'),
  mount() {
    const cont = el('div', { class: 'tool-layout' });
    const picker = filePicker({ multiple: false, title: t('crop.sel_t'), sub: t('picker.click_short') });
    const area = el('div');
    cont.append(el('section', { class: 'card' }, [el('h2', {}, [num(1), t('crop.choose')]), picker.element]), area);
    picker.onChange = (files) => { if (files.length) open(files[0]); else area.innerHTML = ''; };

    async function open(file) {
      area.innerHTML = '';
      const bytes = await bytesOf(file);
      let doc;
      try { doc = await openToEdit(bytes, file.name); } catch (e) { area.append(el('p', { class: 'empty', text: e.message })); return; }
      const pg = await doc.getPage(1);
      const vp = pg.getViewport({ scale: 1 });
      const prev = await pageThumbnail(pg, 360);
      pg.cleanup();

      const margins = { top: 0, bottom: 0, left: 0, right: 0 };
      const mk = (key, label) => {
        const i = textInput({ type: 'number', value: '0', min: '0', style: 'width:5.5rem', oninput: () => { margins[key] = Math.max(0, parseFloat(i.value) || 0); draw(); } });
        return field(t('crop.mm', { side: label }), i);
      };
      const img = el('img', { src: prev.url, style: { display: 'block', width: '100%' } });
      const box = el('div', { class: 'crop-box' });
      const viewer = el('div', { class: 'crop-viewer' }, [img, box]);
      const res = resultsPanel();
      const btn = el('button', { class: 'btn primary', text: t('crop.action') });

      function draw() {
        const pct = (v, total) => Math.max(0, Math.min(100, v / total * 100));
        const l = mm(margins.left), r = mm(margins.right), tp = mm(margins.top), b = mm(margins.bottom);
        box.style.left = pct(l, vp.width) + '%';
        box.style.top = pct(tp, vp.height) + '%';
        box.style.width = pct(vp.width - l - r, vp.width) + '%';
        box.style.height = pct(vp.height - tp - b, vp.height) + '%';
      }
      requestAnimationFrame(draw);

      btn.onclick = async () => {
        res.clear();
        const out = await loadPdfLib(bytes, file.name);
        for (const page of out.getPages()) {
          const { width, height } = page.getSize();
          const l = mm(margins.left), r = mm(margins.right), tp = mm(margins.top), b = mm(margins.bottom);
          const nw = width - l - r, nh = height - tp - b;
          if (nw <= 10 || nh <= 10) { res.error(t('crop.margin_too_big')); return; }
          page.setCropBox(l, b, nw, nh);
        }
        const name = `${baseName(file.name)}_${t('suffix.cropped')}.pdf`;
        await deliver(res, out, name);
      };

      area.append(
        el('section', { class: 'card' }, [
          el('h2', {}, [num(2), t('crop.adjust')]),
          el('p', { class: 'hint', text: t('crop.hint') }),
          el('div', { class: 'crop-grid' }, [
            el('div', { class: 'grid' }, [mk('top', t('crop.top')), mk('bottom', t('crop.bottom')), mk('left', t('crop.left')), mk('right', t('crop.right'))]),
            viewer,
          ]),
        ]),
        el('section', { class: 'card' }, [el('h2', {}, [num(3), t('crop.save')]), btn, res.element]),
      );
      draw();
    }
    return cont;
  },
};

// =======================================================================
// Photo -> PDF (device camera)
// =======================================================================
const photoToPdf = {
  id: 'photo-to-pdf', group: 'convert',
  icon: ic('<path d="M4 7h3l2-2h6l2 2h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.5"/>'),
  mount() {
    const cont = el('div', { class: 'tool-layout' });
    let taken = 0;
    let stream = null;

    const video = el('video', { autoplay: true, playsinline: true, muted: true, class: 'cam-video', hidden: true });
    const canvas = el('canvas', { hidden: true });
    const openBtn = el('button', { class: 'btn primary', text: t('photo.open_camera') });
    const captureBtn = el('button', { class: 'btn primary', text: t('photo.take'), hidden: true });
    const stopBtn = el('button', { class: 'btn ghost', text: t('photo.close_camera'), hidden: true });
    const fileInput = el('input', { type: 'file', accept: 'image/*', capture: 'environment', multiple: true, hidden: true, onchange: (e) => { addFiles([...e.target.files]); e.target.value = ''; } });
    const chooseBtn = el('button', { class: 'btn ghost', text: t('photo.pick'), onclick: () => fileInput.click() });
    const notice = el('p', { class: 'hint', hidden: true });

    const photos = fileGrid({ reorder: true, onChange: update });
    const pag = selectBox([['a4', t('photo.a4')], ['fit', t('photo.fit')]], 'a4');
    const res = resultsPanel();
    const generateBtn = el('button', { class: 'btn primary large', text: t('photo.generate'), disabled: true });

    async function openCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (!cont.isConnected) { stopCamera(); return; } // left while the permission was pending
        video.srcObject = stream; video.hidden = false; captureBtn.hidden = false; stopBtn.hidden = false; openBtn.hidden = true; notice.hidden = true;
      } catch (e) {
        notice.hidden = false; notice.textContent = t('photo.no_camera');
      }
    }
    function stopCamera() {
      if (stream) { stream.getTracks().forEach((tr) => tr.stop()); stream = null; }
      video.hidden = true; captureBtn.hidden = true; stopBtn.hidden = true; openBtn.hidden = false;
    }
    async function takePhoto() {
      if (!video.videoWidth) return;
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      const bytes = await canvasBytes(canvas, 'image/jpeg', 0.9);
      keep([new File([bytes], t('photo.photo', { n: ++taken }), { type: 'image/jpeg' })]);
    }
    async function addFiles(fl) {
      const newFiles = [];
      for (const f of fl) {
        if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|bmp|gif)$/i.test(f.name)) continue;
        const bmp = await createImageBitmap(f);
        canvas.width = bmp.width; canvas.height = bmp.height; canvas.getContext('2d').drawImage(bmp, 0, 0);
        newFiles.push(new File([await canvasBytes(canvas, 'image/jpeg', 0.9)], f.name, { type: 'image/jpeg' }));
      }
      keep(newFiles);
    }
    function keep(newFiles) { photos.add(newFiles); update(); }
    function update() {
      res.clear(); // the saved PDF belongs to the previous photos
      after.hidden = generateBtn.disabled = !photos.files().length;
    }
    openBtn.onclick = openCamera;
    captureBtn.onclick = takePhoto;
    stopBtn.onclick = stopCamera;
    generateBtn.onclick = async () => {
      generateBtn.disabled = true; res.clear();
      try {
        const out = await PDFDocument.create();
        for (const photo of photos.files()) {
          const img = await out.embedJpg(await bytesOf(photo)), ft = { w: img.width, h: img.height };
          if (pag.value === 'fit') { const w = ft.w * 0.75, h = ft.h * 0.75; out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h }); }
          else { const pw = 595.28, ph = 841.89, m = mm(10), cw = pw - 2 * m, ch = ph - 2 * m, s = Math.min(cw / ft.w, ch / ft.h), w = ft.w * s, h = ft.h * s; out.addPage([pw, ph]).drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h }); }
        }
        const name = t('photo.filename');
        res.success(name, download(await out.save(), name));
      } catch (e) { res.error(e.message || String(e)); }
      generateBtn.disabled = !photos.files().length;
    };

    // stop the camera when leaving the tool
    window.addEventListener('leave-tool', stopCamera, { once: true });

    const after = el('section', { class: 'card', hidden: true }, [
      el('h2', {}, [num(2), t('form.options')]), el('div', { class: 'grid' }, [field(t('photo.size'), pag)]),
      el('div', { class: 'action' }, [generateBtn, res.element]),
    ]);
    cont.append(
      el('section', { class: 'card' }, [
        el('h2', {}, [num(1), t('photo.choose')]),
        el('div', { class: 'cam-area' }, [video, el('div', { class: 'cam-buttons' }, [openBtn, captureBtn, stopBtn, chooseBtn, fileInput])]),
        notice, canvas, photos.element,
      ]),
      after,
    );
    return cont;
  },
};

export const quickTools = [rotate, split, crop, photoToPdf];
