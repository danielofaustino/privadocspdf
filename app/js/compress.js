// Compress PDF. First choice: re-encode the images inside the file, so the text
// stays selectable. Turning whole pages into images is opt-in.
import {
  PDFLib, el, baseName, formatSize, download, bytesOf, loadPdfjs, renderPageToCanvas, canvasBytes,
  filePicker, toolLayout, field, selectBox,
} from './core.js';
import { t, registerStrings } from './i18n.js';

const { PDFDocument, PDFRawStream, PDFName, PDFNumber, PDFArray, PDFDict, decodePDFRawStream } = PDFLib;
const N = (s) => PDFName.of(s);

// side: longest side allowed for an image, in pixels. dpi: used when pages become images.
const LEVELS = {
  light: { side: 2200, q: 0.75, dpi: 150 },
  medium: { side: 1650, q: 0.6, dpi: 120 },
  strong: { side: 1240, q: 0.45, dpi: 100 },
  minimum: { side: 900, q: 0.35, dpi: 72 },
};
// The limits of e-mail and court systems may count 1 MB as 1,000,000 bytes: use the stricter one.
const toBytes = (mb) => Math.floor(parseFloat(mb) * 1e6);

// ---------- images inside the PDF ----------
// Number of color components, or 0 when the color space is not a plain gray/RGB one.
function colorComponents(ctx, cs) {
  if (cs === N('DeviceRGB') || cs === N('CalRGB')) return 3;
  if (cs === N('DeviceGray') || cs === N('CalGray')) return 1;
  if (cs instanceof PDFArray) {
    const type = ctx.lookup(cs.get(0));
    if (type === N('CalRGB')) return 3;
    if (type === N('CalGray')) return 1;
    if (type === N('ICCBased')) { const n = ctx.lookup(cs.get(1))?.dict?.lookup(N('N'))?.asNumber?.(); return n === 1 || n === 3 ? n : 0; }
  }
  return 0;
}

// Reverses the PNG row filters that PDF writers apply before deflating.
function undoPredictor(d, w, h, n) {
  const stride = w * n, out = new Uint8Array(stride * h);
  if (d.length < (stride + 1) * h) return null;
  for (let y = 0; y < h; y++) {
    const f = d[y * (stride + 1)], from = y * (stride + 1) + 1, p = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= n ? out[p + x - n] : 0, b = y ? out[p + x - stride] : 0, c = x >= n && y ? out[p + x - stride - n] : 0;
      let v = 0;
      if (f === 1) v = a; else if (f === 2) v = b; else if (f === 3) v = (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[p + x] = d[from + x] + v;
    }
  }
  return out;
}

async function readImage(ctx, obj, w, h) {
  const dict = obj.dict;
  let filter = dict.lookup(N('Filter'));
  if (filter instanceof PDFArray) { if (filter.size() !== 1) return null; filter = filter.lookup(0); }
  if (filter === N('DCTDecode')) {
    // PDF viewers ignore the EXIF rotation, so it must be ignored here too.
    return createImageBitmap(new Blob([obj.contents], { type: 'image/jpeg' }), { imageOrientation: 'none' });
  }
  if (filter !== N('FlateDecode') || dict.lookup(N('BitsPerComponent'))?.asNumber?.() !== 8) return null;
  const n = colorComponents(ctx, dict.lookup(N('ColorSpace')));
  let data = decodePDFRawStream(obj).decode();
  let parms = dict.lookup(N('DecodeParms'));
  if (parms instanceof PDFArray) parms = parms.lookup(0);
  const pred = parms instanceof PDFDict ? parms.lookup(N('Predictor'))?.asNumber?.() ?? 1 : 1;
  if (pred >= 10) data = undoPredictor(data, w, h, n); else if (pred !== 1) return null;
  if (!data || data.length < w * h * n) return null;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0, k = 0; i < w * h; i++, j += 4, k += n) {
    rgba[j] = data[k]; rgba[j + 1] = data[n === 3 ? k + 1 : k]; rgba[j + 2] = data[n === 3 ? k + 2 : k]; rgba[j + 3] = 255;
  }
  return createImageBitmap(new ImageData(rgba, w, h));
}

/** Re-encodes the images of a PDF. Everything else (text, links, forms) is kept. */
async function reduceImages(bytes, { side, q }, advance) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const ctx = doc.context;
  const images = ctx.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.lookup(N('Subtype')) === N('Image'));
  // Transparency masks must stay gray, and a canvas only writes RGB JPEGs.
  const masks = new Set(images.flatMap(([, o]) => [o.dict.get(N('SMask')), o.dict.get(N('Mask'))]).filter(Boolean));
  let done = 0;
  for (const [ref, obj] of images) {
    advance(done++ / images.length);
    if (masks.has(ref)) continue;
    const d = obj.dict;
    const w = d.lookup(N('Width'))?.asNumber?.(), h = d.lookup(N('Height'))?.asNumber?.();
    // Left alone: stencils, color keys, custom ranges, CMYK/indexed colors and tiny images.
    if (!w || !h || obj.contents.length < 8192 || d.has(N('ImageMask')) || d.has(N('Decode')) || d.lookup(N('Mask')) instanceof PDFArray || !colorComponents(ctx, d.lookup(N('ColorSpace')))) continue;
    let bmp = null;
    try { bmp = await readImage(ctx, obj, w, h); } catch { /* unusual encoding: keep the original */ }
    if (!bmp) continue;
    const s = Math.min(1, side / Math.max(w, h));
    const c = el('canvas', { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) });
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const jpg = await canvasBytes(c, 'image/jpeg', q);
    if (jpg.length < obj.contents.length) {
      const newDict = d.clone(ctx);
      newDict.delete(N('DecodeParms'));
      for (const [k, v] of [['Filter', N('DCTDecode')], ['ColorSpace', N('DeviceRGB')], ['BitsPerComponent', PDFNumber.of(8)], ['Width', PDFNumber.of(c.width)], ['Height', PDFNumber.of(c.height)], ['Length', PDFNumber.of(jpg.length)]]) newDict.set(N(k), v);
      ctx.assign(ref, PDFRawStream.of(newDict, jpg));
    }
    c.width = c.height = 0;
  }
  return doc.save();
}

/** Every page becomes a JPEG. Smaller for some files, but the text is lost. */
async function pagesToImages(bytes, { dpi, q }, advance) {
  const task = loadPdfjs(bytes.slice()); // pdf.js neuters the array it receives
  try {
    const doc = await task.promise;
    const out = await PDFDocument.create();
    for (let i = 1; i <= doc.numPages; i++) {
      advance((i - 1) / doc.numPages);
      const pg = await doc.getPage(i);
      const vp = pg.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(pg, dpi); pg.cleanup();
      const img = await out.embedJpg(await canvasBytes(canvas, 'image/jpeg', q));
      canvas.width = canvas.height = 0;
      out.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    }
    return await out.save();
  } finally { await task.destroy(); }
}

/**
 * Smallest change that does the job. Returns { bytes, asImage }.
 * limit: target size in bytes, or 0 to just apply `level`.
 */
async function shrink(bytes, { limit, level, allowImages }, advance) {
  const levels = limit ? Object.values(LEVELS) : [LEVELS[level]];
  let best = { bytes, asImage: false };
  const fits = () => limit && best.bytes.length <= limit;
  if (fits()) return best;
  for (const [asImage, fn] of [[false, reduceImages], [true, pagesToImages]]) {
    if (asImage && !allowImages) break;
    for (const n of levels) {
      const output = await fn(bytes, n, advance);
      if (output.length < best.bytes.length) best = { bytes: output, asImage };
      if (fits()) return best;
    }
  }
  return best;
}

async function isProtected(bytes) {
  try { return (await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })).isEncrypted; } catch { throw new Error(t('err.open')); }
}

export const compress = {
  id: 'compress', group: 'edit',
  search: 'compactar reduzir tamanho compress reduce shrink size comprimir disminuir',
  icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v6m0 0l-3-3m3 3l3-3"/><path d="M12 21v-6m0 0l-3 3m3-3l3 3"/><path d="M4 12h16"/></svg>',
  mount() {
    const target = selectBox([['', t('compress.no_limit')], ...['1', '1.5', '2', '3', '5', '10', '20'].map((v) => [v, t('compress.up_to', { mb: t('compress.decimal') === ',' ? v.replace('.', ',') : v })])], '');
    const level = selectBox([['light', t('compress.light')], ['medium', t('compress.medium')], ['strong', t('compress.strong')]], 'medium');
    const levelField = field(t('compress.level'), level);
    target.addEventListener('change', () => { levelField.style.display = target.value ? 'none' : ''; });
    const image = el('input', { type: 'checkbox' });
    const imageOption = el('label', { class: 'check wide' }, [image, el('span', {}, [el('b', { text: t('compress.images_t') }), el('small', { text: t('compress.images_s') })])]);
    return toolLayout({
      picker: filePicker({ title: t('picker.drag_pdfs'), sub: t('picker.click_short') }),
      options: [field(t('compress.target'), target), levelField, imageOption], actionLabel: t('compress.action'), hint: t('compress.hint'),
      async onRun({ files, prog, res }) {
        const limit = target.value ? toBytes(target.value) : 0;
        for (let a = 0; a < files.length; a++) {
          const f = files[a];
          const advance = (x) => prog.set((a + x) / files.length, t('compress.progress', { name: f.name }));
          advance(0);
          try {
            const bytes = await bytesOf(f), from = bytes.length;
            if (limit && from <= limit) { res.info(t('compress.already_fits', { name: f.name, from: formatSize(from) })); continue; }
            if (await isProtected(bytes)) { res.error(t('compress.protected', { name: f.name })); continue; }
            const r = await shrink(bytes, { limit, level: level.value, allowImages: image.checked }, advance);
            const pct = Math.round((1 - r.bytes.length / from) * 100);
            // On a small file, pages turned into images would only make it bigger.
            const suggestion = image.checked || from < 3e5 ? '' : ' ' + t('compress.try_images');
            if (pct < 1) { res.info(t('compress.already_small', { name: f.name, from: formatSize(from) }) + suggestion); continue; }
            const name = `${baseName(f.name)}_${t('suffix.compressed')}.pdf`;
            res.success(name, download(r.bytes, name));
            res.info(t('compress.reduced', { name: f.name, from: formatSize(from), to: formatSize(r.bytes.length), pct }) + ' ' + t(r.asImage ? 'compress.text_lost' : 'compress.text_kept'));
            if (limit && r.bytes.length > limit) res.error(t('compress.did_not_fit', { name: f.name }) + (suggestion || ' ' + t('compress.split')));
          } catch (e) { console.error(e); res.error(`${f.name}: ${e.message || e}`); }
        }
        prog.set(1, t('progress.done'));
      },
    });
  },
};

registerStrings({
  pt: {
    'tool.compress.name': 'Diminuir PDF (comprimir)', 'tool.compress.summary': 'Deixa o arquivo menor para caber no limite do e-mail ou do sistema.',
    'compress.target': 'Tamanho máximo', 'compress.no_limit': 'Só diminuir, sem limite', 'compress.up_to': 'Até {mb} MB', 'compress.decimal': ',',
    'compress.level': 'Quanto diminuir', 'compress.light': 'Pouco (melhor qualidade)', 'compress.medium': 'Médio (recomendado)', 'compress.strong': 'Muito (imagens mais simples)',
    'compress.images_t': 'Se precisar, transformar as páginas em imagens', 'compress.images_s': 'Diminui mais, mas o texto deixa de ser selecionável.',
    'compress.action': 'Diminuir PDF', 'compress.hint': 'As imagens são reduzidas e o texto continua selecionável. PDFs só com texto costumam já ser pequenos e quase não mudam.',
    'compress.progress': 'Diminuindo {name}…', 'compress.reduced': '{name}: de {from} para {to} (−{pct}%).',
    'compress.text_kept': 'Textos e links foram mantidos.', 'compress.text_lost': 'As páginas viraram imagens.',
    'compress.already_small': '{name}: já está no menor tamanho possível sem perder o texto ({from}). Nenhum arquivo foi salvo.',
    'compress.already_fits': '{name}: já cabe no limite ({from}). Não precisa diminuir.',
    'compress.did_not_fit': '{name}: ainda está acima do tamanho máximo escolhido.',
    'compress.try_images': 'Para ir além, marque a opção de transformar as páginas em imagens.', 'compress.split': 'Use Dividir PDF para separar em partes menores.',
    'compress.protected': '{name}: este PDF está protegido. Use antes a ferramenta Desbloquear PDF.',
  },
  en: {
    'tool.compress.name': 'Compress PDF', 'tool.compress.summary': 'Makes the file smaller to fit email or upload limits.',
    'compress.target': 'Maximum size', 'compress.no_limit': 'Just make it smaller', 'compress.up_to': 'Up to {mb} MB', 'compress.decimal': '.',
    'compress.level': 'How much', 'compress.light': 'A little (best quality)', 'compress.medium': 'Medium (recommended)', 'compress.strong': 'A lot (simpler images)',
    'compress.images_t': 'If needed, turn the pages into images', 'compress.images_s': 'Shrinks more, but the text can no longer be selected.',
    'compress.action': 'Compress PDF', 'compress.hint': 'Images are reduced and the text stays selectable. Text-only PDFs are usually small already and barely change.',
    'compress.progress': 'Compressing {name}…', 'compress.reduced': '{name}: from {from} to {to} (−{pct}%).',
    'compress.text_kept': 'Text and links were kept.', 'compress.text_lost': 'The pages became images.',
    'compress.already_small': '{name}: already as small as it gets without losing the text ({from}). No file was saved.',
    'compress.already_fits': '{name}: already within the limit ({from}). No need to compress.',
    'compress.did_not_fit': '{name}: still above the maximum size you chose.',
    'compress.try_images': 'To go further, tick the option that turns pages into images.', 'compress.split': 'Use Split PDF to separate it into smaller parts.',
    'compress.protected': '{name}: this PDF is protected. Run it through Unlock PDF first.',
  },
  es: {
    'tool.compress.name': 'Comprimir PDF', 'tool.compress.summary': 'Reduce el archivo para que quepa en el correo o en el sistema.',
    'compress.target': 'Tamaño máximo', 'compress.no_limit': 'Solo reducir, sin límite', 'compress.up_to': 'Hasta {mb} MB', 'compress.decimal': ',',
    'compress.level': 'Cuánto reducir', 'compress.light': 'Poco (mejor calidad)', 'compress.medium': 'Medio (recomendado)', 'compress.strong': 'Mucho (imágenes más simples)',
    'compress.images_t': 'Si hace falta, convertir las páginas en imágenes', 'compress.images_s': 'Reduce más, pero el texto deja de ser seleccionable.',
    'compress.action': 'Comprimir PDF', 'compress.hint': 'Las imágenes se reducen y el texto sigue siendo seleccionable. Los PDF solo con texto ya suelen ser pequeños y casi no cambian.',
    'compress.progress': 'Comprimiendo {name}…', 'compress.reduced': '{name}: de {from} a {to} (−{pct}%).',
    'compress.text_kept': 'Se conservaron textos y enlaces.', 'compress.text_lost': 'Las páginas se convirtieron en imágenes.',
    'compress.already_small': '{name}: ya tiene el menor tamaño posible sin perder el texto ({from}). No se guardó ningún archivo.',
    'compress.already_fits': '{name}: ya cabe en el límite ({from}). No hace falta reducirlo.',
    'compress.did_not_fit': '{name}: todavía supera el tamaño máximo elegido.',
    'compress.try_images': 'Para ir más allá, marca la opción de convertir las páginas en imágenes.', 'compress.split': 'Usa Dividir PDF para separarlo en partes menores.',
    'compress.protected': '{name}: este PDF está protegido. Usa antes la herramienta Desbloquear PDF.',
  },
});
