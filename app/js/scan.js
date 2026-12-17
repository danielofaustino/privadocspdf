// Scan to PDF: photos of paper become clean pages. The sheet is found in the photo, the
// person adjusts the corners and the look, and each page goes into one PDF. All local:
// neither the photos nor the pages leave the device.
import {
  PDFLib, $, el, download, bytesOf, canvasBytes, baseName,
  filePicker, resultsPanel, progressPanel, field, selectBox,
} from './core.js';
import { t, registerStrings } from './i18n.js';
import { fileGrid } from './cards.js';
import { WHOLE_PHOTO, detectSheet, renderPage, fitCanvas, isConvex, toBits } from './scan-image.js';

const { PDFDocument, pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject } = PDFLib;
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
const PHOTO_SIDE = 4096, PAGE_SIDE = 3000, PREVIEW_SIDE = 1500; // px of the longest side
const A4 = { w: 595.28, h: 841.89 };
const EFFECTS = ['color', 'bw', 'gray', 'original'];
const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

// Page on screen → the photo it came from and how it was adjusted, so it can be opened
// again. Kept per file, so switching the language does not lose the work.
const scans = new WeakMap(); // File → { photo: File, corners, turns, effect, darkness }
let lastLook = { effect: 'color', darkness: 0 }; // the next photo starts with the same look

async function openPhoto(file) {
  const bmp = await createImageBitmap(file);
  try { return fitCanvas(bmp, PHOTO_SIDE); } finally { bmp.close(); }
}
async function makePage(photo, source, look) {
  const bw = look.effect === 'bw';
  const bytes = await canvasBytes(renderPage(photo, look, PAGE_SIDE), bw ? 'image/png' : 'image/jpeg', 0.86);
  const file = new File([bytes], `${baseName(source.name)}.${bw ? 'png' : 'jpg'}`, { type: bw ? 'image/png' : 'image/jpeg' });
  scans.set(file, { ...look, photo: source });
  return file;
}
const nextFrame = () => new Promise((ok) => setTimeout(ok, 30)); // lets the screen update between pages

const scan = {
  id: 'scan', group: 'convert',
  search: 'scanner escanear escaner digitalizador camscanner camera foto celular preto e branco black white document photo phone documento camara movil',
  icon: svg('<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3"/><path d="M8 8h8v8H8z"/><path d="M3 12h18"/>'),
  mount() {
    const cont = el('div', { class: 'tool-layout' });
    const status = el('p', { class: 'hint', role: 'status', hidden: true });
    const pages = fileGrid({ reorder: true, onOpen: openPage, onChange: update });
    const picker = filePicker({
      accept: 'image/*,.jpg,.jpeg,.png,.webp,.heic', title: t('scan.drop'), sub: t('picker.click'),
      touchTitle: t('scan.choose'), touchSub: t('scan.choose_sub'), onFiles: (files) => { queue = queue.then(() => addPhotos(files)); },
    });
    const camera = cameraPanel((file) => { queue = queue.then(() => addPhotos([file])); });
    const size = selectBox([['a4', t('scan.a4')], ['sheet', t('scan.sheet')]], 'a4');
    const prog = progressPanel(), res = resultsPanel();
    const btn = el('button', { class: 'btn primary large', text: t('scan.action') });
    let queue = Promise.resolve();

    function update() {
      const files = pages.files();
      picker.sync(files);
      after.hidden = !files.length;
      res.clear(); prog.hide(); // the saved PDF belongs to the previous pages
    }
    const say = (text) => { status.textContent = text; status.hidden = !text; };

    async function addPhotos(files) {
      const failed = [], fresh = files.filter((f) => !scans.has(f)).length;
      let n = 0;
      for (const file of files) {
        if (!cont.isConnected) return; // left meanwhile
        if (scans.has(file)) { pages.add([file]); update(); continue; } // already a page: the language changed
        say(t('scan.preparing', { n: ++n, total: fresh })); await nextFrame();
        try {
          const photo = await openPhoto(file), corners = detectSheet(photo);
          let look = { corners: corners || WHOLE_PHOTO, turns: 0, ...lastLook };
          // One photo at a time is adjusted right away. A batch goes straight to the cards.
          if (fresh === 1) look = await editPage({ photo, name: file.name, look, found: !!corners, others: pages.files().length > 0 });
          if (look) { pages.add([await makePage(photo, file, look)]); update(); if (look.toAll) await restyle(look); }
        } catch (e) { console.error(e); failed.push(file.name); }
      }
      say(failed.length ? t('scan.not_opened', { name: failed.join(', ') }) : '');
    }

    let editing = false; // a double click opens one editor, not two
    function openPage(file) {
      if (editing) return;
      editing = true;
      queue = queue.then(() => adjust(file)).catch((e) => { console.error(e); say(t('scan.not_opened', { name: file.name })); }).finally(() => { editing = false; });
    }
    async function adjust(file) {
      const { photo: source, ...look } = scans.get(file);
      const photo = await openPhoto(source);
      const edited = await editPage({ photo, name: source.name, look, found: true, others: pages.files().length > 1 });
      if (!edited || !cont.isConnected) return;
      say(t('scan.preparing', { n: 1, total: 1 })); await nextFrame();
      pages.replace(file, await makePage(photo, source, edited));
      if (edited.toAll) await restyle(edited);
      say('');
    }
    // The same look on every page, each one with its own corners.
    async function restyle({ effect, darkness }) {
      const files = pages.files();
      for (const [i, file] of files.entries()) {
        const { photo: source, ...look } = scans.get(file);
        if (look.effect === effect && look.darkness === darkness) continue;
        say(t('scan.preparing', { n: i + 1, total: files.length })); await nextFrame();
        pages.replace(file, await makePage(await openPhoto(source), source, { ...look, effect, darkness }));
      }
    }

    btn.onclick = async () => {
      btn.disabled = true; res.clear();
      try {
        const out = await PDFDocument.create(), files = pages.files();
        for (const [i, file] of files.entries()) {
          prog.set(i / files.length, t('scan.adding', { n: i + 1, total: files.length })); await nextFrame();
          await addToPdf(out, file, size.value);
        }
        prog.set(0.97, t('progress.saving'));
        const name = t('scan.filename');
        res.success(name, download(await out.save(), name));
        prog.set(1, t('progress.done'));
      } catch (e) { console.error(e); res.error(e.message || String(e)); prog.hide(); }
      btn.disabled = false;
    };

    const after = el('section', { class: 'card', hidden: true }, [
      el('h2', {}, [el('span', { class: 'num', text: 2 }), t('form.options')]),
      el('div', { class: 'grid' }, [field(t('photo.size'), size)]),
      el('div', { class: 'action' }, [btn, prog.element, res.element]),
    ]);
    cont.append(
      el('section', { class: 'card' }, [
        el('h2', {}, [el('span', { class: 'num', text: 1 }), t('scan.photos')]),
        pages.element, camera, status, picker.element,
        el('p', { class: 'hint', text: t('scan.hint') }),
      ]),
      after,
    );
    return cont;
  },
};

// ---------- Camera ----------
// On a phone the camera app takes far better photos than a page can. Elsewhere, the webcam.
function cameraPanel(onPhoto) {
  let taken = 0, stream = null;
  if (IS_TOUCH) {
    const input = el('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: () => { const [f] = input.files; input.value = ''; if (f) onPhoto(f); } });
    return el('div', { class: 'cam-area' }, [el('button', { type: 'button', class: 'btn primary large', text: t('scan.take'), onclick: () => input.click() }), input]);
  }
  const video = el('video', { autoplay: true, playsinline: true, class: 'cam-video', hidden: true });
  video.muted = true;
  const button = (kind, key, onclick, hidden = false) => el('button', { type: 'button', class: 'btn ' + kind, text: t(key), onclick, hidden });
  const openBtn = button('ghost', 'photo.open_camera', open), takeBtn = button('primary', 'photo.take', take, true), stopBtn = button('ghost', 'photo.close_camera', stop, true);
  const notice = el('p', { class: 'hint', hidden: true });
  const panel = el('div', { class: 'cam-area' }, [video, el('div', { class: 'cam-buttons' }, [openBtn, takeBtn, stopBtn]), notice]);

  function show(on) { video.hidden = takeBtn.hidden = stopBtn.hidden = !on; openBtn.hidden = on; }
  async function open() {
    notice.hidden = true;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false });
      if (!panel.isConnected) { s.getTracks().forEach((track) => track.stop()); return; } // left while the permission was pending
      stream = s; video.srcObject = s; show(true);
      window.addEventListener('leave-tool', stop, { once: true });
    } catch { notice.textContent = t('scan.no_camera'); notice.hidden = false; }
  }
  function stop() { stream?.getTracks().forEach((track) => track.stop()); stream = null; show(false); }
  async function take() {
    if (!video.videoWidth) return;
    const c = el('canvas', { width: video.videoWidth, height: video.videoHeight });
    c.getContext('2d').drawImage(video, 0, 0);
    onPhoto(new File([await canvasBytes(c, 'image/jpeg', 0.95)], `${t('photo.photo', { n: ++taken })}.jpg`, { type: 'image/jpeg' }));
  }
  return panel;
}

// ---------- Adjusting one page ----------
/** Corners, then the look. Resolves with the new look, or null when the person gives up. */
function editPage({ photo, name, look, found, others = false }) {
  const small = fitCanvas(photo, PREVIEW_SIDE);
  let corners = look.corners.map((p) => ({ ...p })), { turns, effect, darkness } = look, result = null, step = 'edges';

  // --- 1. edges: the photo with a frame whose corners and sides can be dragged
  const mask = el('div', { class: 'scan-mask', html: '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="scan-outside"/><path class="scan-frame"/></svg>' });
  const loupe = el('canvas', { class: 'scan-loupe', width: 240, height: 240, hidden: true, 'aria-hidden': 'true' });
  const names = ['scan.tl', 'scan.tr', 'scan.br', 'scan.bl'];
  const cornerBtns = names.map((k, i) => handle('scan-corner', t(k), [i]));
  const sideBtns = ['scan.top', 'scan.right', 'scan.bottom', 'scan.left'].map((k, i) => handle('scan-side', t(k), [i, (i + 1) % 4]));
  small.classList.add('scan-canvas');
  const frame = el('div', { class: 'scan-photo' }, [small, mask, ...sideBtns, ...cornerBtns]);

  function handle(kind, label, moved) {
    const b = el('button', { type: 'button', class: kind, 'aria-label': label, title: label });
    let start = null;
    b.addEventListener('pointerdown', (e) => {
      if (e.button || !e.isPrimary) return;
      e.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, box: frame.getBoundingClientRect(), from: corners.map((p) => ({ ...p })) };
      zoomAt(moved, e);
    });
    b.addEventListener('pointermove', (e) => {
      if (!start) return;
      shift(moved, (e.clientX - start.x) / start.box.width, (e.clientY - start.y) / start.box.height, start.from);
      zoomAt(moved, e);
    });
    const end = () => { start = null; loupe.hidden = true; };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    b.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const k = e.shiftKey ? 0.03 : 0.004;
      shift(moved, d[0] * k, d[1] * k, corners);
    });
    return b;
  }
  // Moves corners by a share of the photo. A move that would cross the frame is ignored.
  function shift(moved, dx, dy, from) {
    const next = corners.map((p, i) => (moved.includes(i) ? { x: clamp01(from[i].x + dx), y: clamp01(from[i].y + dy) } : p));
    if (!isConvex(next)) return;
    corners = next; drawFrame();
  }
  function drawFrame() {
    const d = 'M' + corners.map((p) => `${p.x * 100} ${p.y * 100}`).join('L') + 'Z';
    $('.scan-outside', mask).setAttribute('d', 'M0 0H100V100H0Z' + d); $('.scan-frame', mask).setAttribute('d', d);
    const put = (b, x, y) => { b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%'; };
    corners.forEach((p, i) => { const q = corners[(i + 1) % 4]; put(cornerBtns[i], p.x, p.y); put(sideBtns[i], (p.x + q.x) / 2, (p.y + q.y) / 2); });
  }
  // The finger hides the corner, so it is shown enlarged on the other side of the screen.
  function zoomAt(moved, e) {
    if (moved.length > 1) return;
    const p = corners[moved[0]], g = loupe.getContext('2d'), r = 240 / 5, x = p.x * small.width, y = p.y * small.height;
    loupe.hidden = false;
    loupe.classList.toggle('on-right', e.clientX < innerWidth / 2);
    g.fillStyle = '#1d1d1f'; g.fillRect(0, 0, 240, 240);
    g.drawImage(small, x - r, y - r, r * 2, r * 2, 0, 0, 240, 240);
    g.strokeStyle = '#1650d8'; g.lineWidth = 3; g.beginPath();
    for (const q of [corners[(moved[0] + 3) % 4], corners[(moved[0] + 1) % 4]]) { g.moveTo(120, 120); g.lineTo(120 + (q.x * small.width - x) * 2.5, 120 + (q.y * small.height - y) * 2.5); }
    g.stroke();
  }
  const setCorners = (c) => { corners = c.map((p) => ({ ...p })); drawFrame(); };
  const note = el('p', { class: 'scan-note', role: 'status', text: found ? '' : t('scan.not_found') });
  const find = () => { const c = detectSheet(photo); note.textContent = c ? '' : t('scan.not_found'); if (c) setCorners(c); };

  // --- 2. look: the straightened page, with the effects
  const view = el('div', { class: 'scan-result' });
  const thumbs = EFFECTS.map((id) => el('button', { type: 'button', class: 'scan-effect', onclick: () => { effect = id; drawLook(); } }, [el('span', { class: 'scan-thumb' }), t('scan.' + id)]));
  const darkInput = el('input', { type: 'range', min: '-100', max: '100', step: '10', value: String(darkness * 100), oninput: () => { darkness = darkInput.value / 100; schedule(); } });
  const toAll = el('input', { type: 'checkbox' });
  const darkField = field(t('scan.darkness'), darkInput);
  let pending = 0, refining = 0;
  const schedule = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(drawLook); };
  function drawThumbs() {
    EFFECTS.forEach((id, i) => $('.scan-thumb', thumbs[i]).replaceChildren(renderPage(small, { corners, turns, effect: id, darkness: 0 }, 200)));
  }
  function drawLook() {
    thumbs.forEach((b, i) => b.setAttribute('aria-pressed', String(EFFECTS[i] === effect)));
    darkInput.disabled = effect === 'original';
    show(small, PREVIEW_SIDE);
    // Quick first, then exactly what will be saved, once the person stops changing it.
    clearTimeout(refining);
    refining = setTimeout(() => { if (dialog.open && step === 'look') show(photo, PAGE_SIDE); }, 300);
  }
  function show(source, side) {
    // Reduced here: scaled down by the browser, black and white letters break up.
    const page = fitCanvas(renderPage(source, { corners, turns, effect, darkness }, side), Math.max(view.clientWidth, view.clientHeight, 300) * Math.max(1, devicePixelRatio || 1));
    page.setAttribute('role', 'img'); page.setAttribute('aria-label', t('scan.result'));
    view.replaceChildren(page);
  }

  // --- the window around both steps
  const tabs = [['edges', t('scan.edges')], ['look', t('scan.look')]].map(([id, text]) => el('button', { type: 'button', class: 'tab', text, onclick: () => go(id) }));
  const toolBtn = (icon, key, onclick) => el('button', { type: 'button', class: 'btn ghost', onclick }, [el('span', { 'aria-hidden': 'true', html: icon }), t(key)]);
  const edgeTools = el('div', { class: 'scan-tools' }, [note, el('div', { class: 'scan-buttons' }, [toolBtn(FIND_ICON, 'scan.find', find), toolBtn(WHOLE_ICON, 'scan.whole', () => { note.textContent = ''; setCorners(WHOLE_PHOTO); })])]);
  const lookTools = el('div', { class: 'scan-tools' }, [
    el('div', { class: 'scan-effects', role: 'group', 'aria-label': t('scan.look') }, thumbs),
    el('div', { class: 'scan-buttons' }, [darkField, toolBtn(TURN_ICON, 'organize.rotate_right', () => { turns = (turns + 1) % 4; drawThumbs(); drawLook(); })]),
    others ? el('label', { class: 'check inline' }, [toAll, t('scan.to_all')]) : null,
  ]);
  const doneBtn = el('button', { type: 'button', class: 'btn primary large', onclick: () => (step === 'edges' ? go('look') : finish()) });
  const sheet = el('div', { class: 'lightbox-sheet scan-sheet' }, [frame, view, loupe]);
  const dialog = el('dialog', { class: 'lightbox scan-editor', 'aria-label': t('cards.adjust', { name }) }, [
    el('div', { class: 'lightbox-header' }, [
      el('div', { class: 'tabs', role: 'group' }, tabs),
      el('button', { type: 'button', class: 'lightbox-btn', 'aria-label': t('preview.close'), title: t('preview.close'), html: '✕', onclick: () => dialog.close() }),
    ]),
    sheet, edgeTools, lookTools, el('div', { class: 'scan-done' }, [doneBtn]),
  ]);

  function go(next) {
    step = next;
    const edges = step === 'edges';
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === edges)));
    frame.hidden = edgeTools.hidden = !edges; view.hidden = lookTools.hidden = edges;
    doneBtn.textContent = t(edges ? 'scan.next' : 'scan.use');
    if (edges) fit(); else { drawThumbs(); drawLook(); }
  }
  function finish() {
    lastLook = { effect, darkness };
    result = { corners, turns, effect, darkness, toAll: toAll.checked };
    dialog.close();
  }
  // As large as it fits, keeping the shape of the photo: the handles follow its edges.
  function fit() {
    const css = getComputedStyle(sheet), w = sheet.clientWidth - parseFloat(css.paddingLeft) * 2, h = sheet.clientHeight - parseFloat(css.paddingTop) * 2;
    const s = Math.min(w / small.width, h / small.height);
    if (s > 0) Object.assign(frame.style, { width: small.width * s + 'px', height: small.height * s + 'px' });
  }

  return new Promise((ok) => {
    const close = () => dialog.close(), resized = new ResizeObserver(fit);
    dialog.addEventListener('close', () => {
      window.removeEventListener('leave-tool', close);
      resized.disconnect(); cancelAnimationFrame(pending); clearTimeout(refining);
      dialog.remove(); ok(result);
    });
    window.addEventListener('leave-tool', close);
    document.body.append(dialog);
    dialog.showModal();
    resized.observe(sheet);
    drawFrame(); go('edges');
    doneBtn.focus();
  });
}
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const FIND_ICON = svg('<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/>');
const WHOLE_ICON = svg('<rect x="4" y="4" width="16" height="16" rx="1.5"/>');
const TURN_ICON = svg('<path d="M20 12a8 8 0 11-2.6-5.9"/><path d="M20 3.5v4h-4"/>');

// ---------- The PDF ----------
async function addToPdf(out, file, size) {
  const bmp = await createImageBitmap(file), { width, height } = bmp;
  let ref;
  if (scans.get(file)?.effect === 'bw') {
    // One bit per pixel: sharper than a JPEG and a fraction of the size.
    const bits = toBits(fitCanvas(bmp, PAGE_SIDE));
    ref = out.context.register(out.context.flateStream(bits, { Type: 'XObject', Subtype: 'Image', Width: width, Height: height, ColorSpace: 'DeviceGray', BitsPerComponent: 1 }));
  } else ref = (await out.embedJpg(await bytesOf(file))).ref;
  bmp.close();
  // A4 turned the way the sheet is, or a page with the shape of the sheet.
  const wide = width > height;
  let pw = wide ? A4.h : A4.w, ph = wide ? A4.w : A4.h;
  const s = Math.min(pw / width, ph / height), w = width * s, h = height * s;
  if (size === 'sheet') { pw = w; ph = h; }
  const page = out.addPage([pw, ph]), key = page.node.newXObject('Scan', ref);
  page.pushOperators(pushGraphicsState(), concatTransformationMatrix(w, 0, 0, h, (pw - w) / 2, (ph - h) / 2), drawObject(key), popGraphicsState());
}

export const scanTools = [scan];

registerStrings({
  pt: {
    'tool.scan.name': 'Digitalizar documento', 'tool.scan.summary': 'Fotografe papéis e gere um PDF limpo, como o de um scanner.',
    'scan.photos': 'Fotografe ou escolha as fotos', 'scan.take': 'Tirar foto', 'scan.choose': 'Escolher fotos da galeria', 'scan.choose_sub': 'uma ou várias', 'scan.drop': 'Arraste as fotos dos documentos',
    'scan.hint': 'A folha é encontrada na foto e endireitada. Toque em uma página para ajustar as bordas e o efeito. As fotos não saem do seu aparelho.',
    'scan.no_camera': 'Não foi possível abrir a câmera (permissão negada ou sem câmera). Escolha as fotos abaixo.',
    'scan.preparing': 'Preparando a página {n} de {total}…', 'scan.adding': 'Adicionando a página {n} de {total}…', 'scan.not_opened': 'Não foi possível abrir: {name}. Use JPG ou PNG.',
    'scan.edges': 'Bordas', 'scan.look': 'Aparência', 'scan.next': 'Continuar', 'scan.use': 'Usar esta página',
    'scan.find': 'Achar a folha', 'scan.whole': 'Foto inteira', 'scan.not_found': 'Não achei a folha sozinho. Arraste os cantos até ela.',
    'scan.tl': 'Canto superior esquerdo', 'scan.tr': 'Canto superior direito', 'scan.br': 'Canto inferior direito', 'scan.bl': 'Canto inferior esquerdo',
    'scan.top': 'Borda de cima', 'scan.right': 'Borda direita', 'scan.bottom': 'Borda de baixo', 'scan.left': 'Borda esquerda',
    'scan.color': 'Cores', 'scan.bw': 'Preto e branco', 'scan.gray': 'Cinza', 'scan.original': 'Original', 'scan.darkness': 'Escurecer a escrita', 'scan.to_all': 'Usar este efeito em todas as páginas', 'scan.result': 'Página pronta',
    'scan.a4': 'A4', 'scan.sheet': 'Do tamanho da folha', 'scan.action': 'Gerar PDF', 'scan.filename': 'documento_digitalizado.pdf',
  },
  en: {
    'tool.scan.name': 'Scan document', 'tool.scan.summary': 'Take photos of papers and get a clean PDF, like one from a scanner.',
    'scan.photos': 'Take or choose the photos', 'scan.take': 'Take photo', 'scan.choose': 'Choose from the gallery', 'scan.choose_sub': 'one or several', 'scan.drop': 'Drag the photos of the documents',
    'scan.hint': 'The sheet is found in the photo and straightened. Tap a page to adjust the edges and the effect. The photos do not leave your device.',
    'scan.no_camera': 'Could not open the camera (permission denied or no camera). Choose the photos below.',
    'scan.preparing': 'Preparing page {n} of {total}…', 'scan.adding': 'Adding page {n} of {total}…', 'scan.not_opened': 'Could not open: {name}. Use JPG or PNG.',
    'scan.edges': 'Edges', 'scan.look': 'Look', 'scan.next': 'Continue', 'scan.use': 'Use this page',
    'scan.find': 'Find the sheet', 'scan.whole': 'Whole photo', 'scan.not_found': 'Could not find the sheet. Drag the corners to it.',
    'scan.tl': 'Top left corner', 'scan.tr': 'Top right corner', 'scan.br': 'Bottom right corner', 'scan.bl': 'Bottom left corner',
    'scan.top': 'Top edge', 'scan.right': 'Right edge', 'scan.bottom': 'Bottom edge', 'scan.left': 'Left edge',
    'scan.color': 'Color', 'scan.bw': 'Black and white', 'scan.gray': 'Gray', 'scan.original': 'Original', 'scan.darkness': 'Darken the writing', 'scan.to_all': 'Use this effect on every page', 'scan.result': 'Finished page',
    'scan.a4': 'A4', 'scan.sheet': 'Size of the sheet', 'scan.action': 'Create PDF', 'scan.filename': 'scanned_document.pdf',
  },
  es: {
    'tool.scan.name': 'Escanear documento', 'tool.scan.summary': 'Fotografía papeles y crea un PDF limpio, como el de un escáner.',
    'scan.photos': 'Haz o elige las fotos', 'scan.take': 'Hacer foto', 'scan.choose': 'Elegir fotos de la galería', 'scan.choose_sub': 'una o varias', 'scan.drop': 'Arrastra las fotos de los documentos',
    'scan.hint': 'La hoja se detecta en la foto y se endereza. Toca una página para ajustar los bordes y el efecto. Las fotos no salen de tu dispositivo.',
    'scan.no_camera': 'No se pudo abrir la cámara (permiso denegado o sin cámara). Elige las fotos abajo.',
    'scan.preparing': 'Preparando la página {n} de {total}…', 'scan.adding': 'Añadiendo la página {n} de {total}…', 'scan.not_opened': 'No se pudo abrir: {name}. Usa JPG o PNG.',
    'scan.edges': 'Bordes', 'scan.look': 'Aspecto', 'scan.next': 'Continuar', 'scan.use': 'Usar esta página',
    'scan.find': 'Detectar la hoja', 'scan.whole': 'Foto completa', 'scan.not_found': 'No encontré la hoja. Arrastra las esquinas hasta ella.',
    'scan.tl': 'Esquina superior izquierda', 'scan.tr': 'Esquina superior derecha', 'scan.br': 'Esquina inferior derecha', 'scan.bl': 'Esquina inferior izquierda',
    'scan.top': 'Borde superior', 'scan.right': 'Borde derecho', 'scan.bottom': 'Borde inferior', 'scan.left': 'Borde izquierdo',
    'scan.color': 'Color', 'scan.bw': 'Blanco y negro', 'scan.gray': 'Gris', 'scan.original': 'Original', 'scan.darkness': 'Oscurecer la escritura', 'scan.to_all': 'Usar este efecto en todas las páginas', 'scan.result': 'Página lista',
    'scan.a4': 'A4', 'scan.sheet': 'Del tamaño de la hoja', 'scan.action': 'Crear PDF', 'scan.filename': 'documento_escaneado.pdf',
  },
});
