// Compress PDF. First choice: re-encode the images inside the file, so the text
// stays selectable. Turning whole pages into images is opt-in.
import {
  PDFLib, el, nomeBase, fmtTamanho, baixar, bytesDe, carregarPdfjs, renderPaginaCanvas, canvasBytes,
  seletorArquivos, oficina, campo, selecao,
} from './core.js';
import { t, registrar } from './i18n.js';

const { PDFDocument, PDFRawStream, PDFName, PDFNumber, PDFArray, PDFDict, decodePDFRawStream } = PDFLib;
const N = (s) => PDFName.of(s);

// lado: longest side allowed for an image, in pixels. dpi: used when pages become images.
const NIVEIS = {
  leve: { lado: 2200, q: 0.75, dpi: 150 },
  medio: { lado: 1650, q: 0.6, dpi: 120 },
  forte: { lado: 1240, q: 0.45, dpi: 100 },
  minimo: { lado: 900, q: 0.35, dpi: 72 },
};
// The limits of e-mail and court systems may count 1 MB as 1,000,000 bytes: use the stricter one.
const emBytes = (mb) => Math.floor(parseFloat(mb) * 1e6);

// ---------- images inside the PDF ----------
// Number of color components, or 0 when the color space is not a plain gray/RGB one.
function componentes(ctx, cs) {
  if (cs === N('DeviceRGB') || cs === N('CalRGB')) return 3;
  if (cs === N('DeviceGray') || cs === N('CalGray')) return 1;
  if (cs instanceof PDFArray) {
    const tipo = ctx.lookup(cs.get(0));
    if (tipo === N('CalRGB')) return 3;
    if (tipo === N('CalGray')) return 1;
    if (tipo === N('ICCBased')) { const n = ctx.lookup(cs.get(1))?.dict?.lookup(N('N'))?.asNumber?.(); return n === 1 || n === 3 ? n : 0; }
  }
  return 0;
}

// Reverses the PNG row filters that PDF writers apply before deflating.
function desfazerPreditor(d, w, h, n) {
  const passo = w * n, out = new Uint8Array(passo * h);
  if (d.length < (passo + 1) * h) return null;
  for (let y = 0; y < h; y++) {
    const f = d[y * (passo + 1)], de = y * (passo + 1) + 1, p = y * passo;
    for (let x = 0; x < passo; x++) {
      const a = x >= n ? out[p + x - n] : 0, b = y ? out[p + x - passo] : 0, c = x >= n && y ? out[p + x - passo - n] : 0;
      let v = 0;
      if (f === 1) v = a; else if (f === 2) v = b; else if (f === 3) v = (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[p + x] = d[de + x] + v;
    }
  }
  return out;
}

async function lerImagem(ctx, obj, w, h) {
  const dict = obj.dict;
  let filtro = dict.lookup(N('Filter'));
  if (filtro instanceof PDFArray) { if (filtro.size() !== 1) return null; filtro = filtro.lookup(0); }
  if (filtro === N('DCTDecode')) {
    // PDF viewers ignore the EXIF rotation, so it must be ignored here too.
    return createImageBitmap(new Blob([obj.contents], { type: 'image/jpeg' }), { imageOrientation: 'none' });
  }
  if (filtro !== N('FlateDecode') || dict.lookup(N('BitsPerComponent'))?.asNumber?.() !== 8) return null;
  const n = componentes(ctx, dict.lookup(N('ColorSpace')));
  let dados = decodePDFRawStream(obj).decode();
  let parms = dict.lookup(N('DecodeParms'));
  if (parms instanceof PDFArray) parms = parms.lookup(0);
  const pred = parms instanceof PDFDict ? parms.lookup(N('Predictor'))?.asNumber?.() ?? 1 : 1;
  if (pred >= 10) dados = desfazerPreditor(dados, w, h, n); else if (pred !== 1) return null;
  if (!dados || dados.length < w * h * n) return null;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0, k = 0; i < w * h; i++, j += 4, k += n) {
    rgba[j] = dados[k]; rgba[j + 1] = dados[n === 3 ? k + 1 : k]; rgba[j + 2] = dados[n === 3 ? k + 2 : k]; rgba[j + 3] = 255;
  }
  return createImageBitmap(new ImageData(rgba, w, h));
}

/** Re-encodes the images of a PDF. Everything else (text, links, forms) is kept. */
async function reduzirImagens(bytes, { lado, q }, avancar) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const ctx = doc.context;
  const imagens = ctx.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.lookup(N('Subtype')) === N('Image'));
  // Transparency masks must stay gray, and a canvas only writes RGB JPEGs.
  const mascaras = new Set(imagens.flatMap(([, o]) => [o.dict.get(N('SMask')), o.dict.get(N('Mask'))]).filter(Boolean));
  let feitas = 0;
  for (const [ref, obj] of imagens) {
    avancar(feitas++ / imagens.length);
    if (mascaras.has(ref)) continue;
    const d = obj.dict;
    const w = d.lookup(N('Width'))?.asNumber?.(), h = d.lookup(N('Height'))?.asNumber?.();
    // Left alone: stencils, color keys, custom ranges, CMYK/indexed colors and tiny images.
    if (!w || !h || obj.contents.length < 8192 || d.has(N('ImageMask')) || d.has(N('Decode')) || d.lookup(N('Mask')) instanceof PDFArray || !componentes(ctx, d.lookup(N('ColorSpace')))) continue;
    let bmp = null;
    try { bmp = await lerImagem(ctx, obj, w, h); } catch { /* unusual encoding: keep the original */ }
    if (!bmp) continue;
    const s = Math.min(1, lado / Math.max(w, h));
    const c = el('canvas', { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) });
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const jpg = await canvasBytes(c, 'image/jpeg', q);
    if (jpg.length < obj.contents.length) {
      const novo = d.clone(ctx);
      novo.delete(N('DecodeParms'));
      for (const [k, v] of [['Filter', N('DCTDecode')], ['ColorSpace', N('DeviceRGB')], ['BitsPerComponent', PDFNumber.of(8)], ['Width', PDFNumber.of(c.width)], ['Height', PDFNumber.of(c.height)], ['Length', PDFNumber.of(jpg.length)]]) novo.set(N(k), v);
      ctx.assign(ref, PDFRawStream.of(novo, jpg));
    }
    c.width = c.height = 0;
  }
  return doc.save();
}

/** Every page becomes a JPEG. Smaller for some files, but the text is lost. */
async function virarImagens(bytes, { dpi, q }, avancar) {
  const tarefa = carregarPdfjs(bytes.slice()); // pdf.js neuters the array it receives
  try {
    const doc = await tarefa.promise;
    const out = await PDFDocument.create();
    for (let i = 1; i <= doc.numPages; i++) {
      avancar((i - 1) / doc.numPages);
      const pg = await doc.getPage(i);
      const vp = pg.getViewport({ scale: 1 });
      const canvas = await renderPaginaCanvas(pg, dpi); pg.cleanup();
      const img = await out.embedJpg(await canvasBytes(canvas, 'image/jpeg', q));
      canvas.width = canvas.height = 0;
      out.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    }
    return await out.save();
  } finally { await tarefa.destroy(); }
}

/**
 * Smallest change that does the job. Returns { bytes, comoImagem }.
 * limite: target size in bytes, or 0 to just apply `nivel`.
 */
async function diminuir(bytes, { limite, nivel, permitirImagem }, avancar) {
  const niveis = limite ? Object.values(NIVEIS) : [NIVEIS[nivel]];
  let melhor = { bytes, comoImagem: false };
  const serve = () => limite && melhor.bytes.length <= limite;
  if (serve()) return melhor;
  for (const [comoImagem, fn] of [[false, reduzirImagens], [true, virarImagens]]) {
    if (comoImagem && !permitirImagem) break;
    for (const n of niveis) {
      const saida = await fn(bytes, n, avancar);
      if (saida.length < melhor.bytes.length) melhor = { bytes: saida, comoImagem };
      if (serve()) return melhor;
    }
  }
  return melhor;
}

async function protegido(bytes) {
  try { return (await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })).isEncrypted; } catch { throw new Error(t('err.abrir')); }
}

export const compactar = {
  id: 'compactar', grupo: 'Editar', nome: 'Diminuir PDF (comprimir)',
  resumo: 'Deixa o arquivo menor para caber no limite do e-mail ou do sistema.',
  busca: 'compactar reduzir tamanho compress reduce shrink size comprimir disminuir',
  icone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v6m0 0l-3-3m3 3l3-3"/><path d="M12 21v-6m0 0l-3 3m3-3l3 3"/><path d="M4 12h16"/></svg>',
  montar() {
    const alvo = selecao([['', t('cp.sem_limite')], ...['1', '1.5', '2', '3', '5', '10', '20'].map((v) => [v, t('cp.ate', { mb: t('cp.decimal') === ',' ? v.replace('.', ',') : v })])], '');
    const nivel = selecao([['leve', t('cp.leve')], ['medio', t('cp.medio')], ['forte', t('cp.forte')]], 'medio');
    const campoNivel = campo(t('cp.nivel'), nivel);
    alvo.addEventListener('change', () => { campoNivel.style.display = alvo.value ? 'none' : ''; });
    const imagem = el('input', { type: 'checkbox' });
    const caixaImagem = el('label', { class: 'check larga' }, [imagem, el('span', {}, [el('b', { text: t('cp.img_t') }), el('small', { text: t('cp.img_s') })])]);
    return oficina({
      seletor: seletorArquivos({ titulo: t('sel.arraste_pdfs'), sub: t('sel.clique_curto') }),
      opcoes: [campo(t('cp.alvo'), alvo), campoNivel, caixaImagem], rotuloAcao: t('cp.acao'), dica: t('cp.dica'),
      async aoExecutar({ arquivos, prog, res }) {
        const limite = alvo.value ? emBytes(alvo.value) : 0;
        for (let a = 0; a < arquivos.length; a++) {
          const f = arquivos[a];
          const avancar = (x) => prog.set((a + x) / arquivos.length, t('cp.prog', { nome: f.name }));
          avancar(0);
          try {
            const bytes = await bytesDe(f), de = bytes.length;
            if (limite && de <= limite) { res.info(t('cp.ja_cabe', { nome: f.name, de: fmtTamanho(de) })); continue; }
            if (await protegido(bytes)) { res.erro(t('cp.protegido', { nome: f.name })); continue; }
            const r = await diminuir(bytes, { limite, nivel: nivel.value, permitirImagem: imagem.checked }, avancar);
            const pct = Math.round((1 - r.bytes.length / de) * 100);
            // On a small file, pages turned into images would only make it bigger.
            const sugestao = imagem.checked || de < 3e5 ? '' : ' ' + t('cp.tente_img');
            if (pct < 1) { res.info(t('cp.ja_otim', { nome: f.name, de: fmtTamanho(de) }) + sugestao); continue; }
            const nome = `${nomeBase(f.name)}_${t('suf.compactado')}.pdf`;
            res.sucesso(nome, baixar(r.bytes, nome));
            res.info(t('cp.reduziu', { nome: f.name, de: fmtTamanho(de), para: fmtTamanho(r.bytes.length), pct }) + ' ' + t(r.comoImagem ? 'cp.sem_texto' : 'cp.com_texto'));
            if (limite && r.bytes.length > limite) res.erro(t('cp.nao_coube', { nome: f.name }) + (sugestao || ' ' + t('cp.divida')));
          } catch (e) { console.error(e); res.erro(`${f.name}: ${e.message || e}`); }
        }
        prog.set(1, t('proc.concluido'));
      },
    });
  },
};

registrar({
  pt: {
    'tool.compactar.nome': 'Diminuir PDF (comprimir)', 'tool.compactar.resumo': 'Deixa o arquivo menor para caber no limite do e-mail ou do sistema.',
    'cp.alvo': 'Tamanho máximo', 'cp.sem_limite': 'Só diminuir, sem limite', 'cp.ate': 'Até {mb} MB', 'cp.decimal': ',',
    'cp.nivel': 'Quanto diminuir', 'cp.leve': 'Pouco (melhor qualidade)', 'cp.medio': 'Médio (recomendado)', 'cp.forte': 'Muito (imagens mais simples)',
    'cp.img_t': 'Se precisar, transformar as páginas em imagens', 'cp.img_s': 'Diminui mais, mas o texto deixa de ser selecionável.',
    'cp.acao': 'Diminuir PDF', 'cp.dica': 'As imagens são reduzidas e o texto continua selecionável. PDFs só com texto costumam já ser pequenos e quase não mudam.',
    'cp.prog': 'Diminuindo {nome}…', 'cp.reduziu': '{nome}: de {de} para {para} (−{pct}%).',
    'cp.com_texto': 'Textos e links foram mantidos.', 'cp.sem_texto': 'As páginas viraram imagens.',
    'cp.ja_otim': '{nome}: já está no menor tamanho possível sem perder o texto ({de}). Nenhum arquivo foi salvo.',
    'cp.ja_cabe': '{nome}: já cabe no limite ({de}). Não precisa diminuir.',
    'cp.nao_coube': '{nome}: ainda está acima do tamanho máximo escolhido.',
    'cp.tente_img': 'Para ir além, marque a opção de transformar as páginas em imagens.', 'cp.divida': 'Use Dividir PDF para separar em partes menores.',
    'cp.protegido': '{nome}: este PDF está protegido. Use antes a ferramenta Desbloquear PDF.',
  },
  en: {
    'tool.compactar.nome': 'Compress PDF', 'tool.compactar.resumo': 'Makes the file smaller to fit email or upload limits.',
    'cp.alvo': 'Maximum size', 'cp.sem_limite': 'Just make it smaller', 'cp.ate': 'Up to {mb} MB', 'cp.decimal': '.',
    'cp.nivel': 'How much', 'cp.leve': 'A little (best quality)', 'cp.medio': 'Medium (recommended)', 'cp.forte': 'A lot (simpler images)',
    'cp.img_t': 'If needed, turn the pages into images', 'cp.img_s': 'Shrinks more, but the text can no longer be selected.',
    'cp.acao': 'Compress PDF', 'cp.dica': 'Images are reduced and the text stays selectable. Text-only PDFs are usually small already and barely change.',
    'cp.prog': 'Compressing {nome}…', 'cp.reduziu': '{nome}: from {de} to {para} (−{pct}%).',
    'cp.com_texto': 'Text and links were kept.', 'cp.sem_texto': 'The pages became images.',
    'cp.ja_otim': '{nome}: already as small as it gets without losing the text ({de}). No file was saved.',
    'cp.ja_cabe': '{nome}: already within the limit ({de}). No need to compress.',
    'cp.nao_coube': '{nome}: still above the maximum size you chose.',
    'cp.tente_img': 'To go further, tick the option that turns pages into images.', 'cp.divida': 'Use Split PDF to separate it into smaller parts.',
    'cp.protegido': '{nome}: this PDF is protected. Run it through Unlock PDF first.',
  },
  es: {
    'tool.compactar.nome': 'Comprimir PDF', 'tool.compactar.resumo': 'Reduce el archivo para que quepa en el correo o en el sistema.',
    'cp.alvo': 'Tamaño máximo', 'cp.sem_limite': 'Solo reducir, sin límite', 'cp.ate': 'Hasta {mb} MB', 'cp.decimal': ',',
    'cp.nivel': 'Cuánto reducir', 'cp.leve': 'Poco (mejor calidad)', 'cp.medio': 'Medio (recomendado)', 'cp.forte': 'Mucho (imágenes más simples)',
    'cp.img_t': 'Si hace falta, convertir las páginas en imágenes', 'cp.img_s': 'Reduce más, pero el texto deja de ser seleccionable.',
    'cp.acao': 'Comprimir PDF', 'cp.dica': 'Las imágenes se reducen y el texto sigue siendo seleccionable. Los PDF solo con texto ya suelen ser pequeños y casi no cambian.',
    'cp.prog': 'Comprimiendo {nome}…', 'cp.reduziu': '{nome}: de {de} a {para} (−{pct}%).',
    'cp.com_texto': 'Se conservaron textos y enlaces.', 'cp.sem_texto': 'Las páginas se convirtieron en imágenes.',
    'cp.ja_otim': '{nome}: ya tiene el menor tamaño posible sin perder el texto ({de}). No se guardó ningún archivo.',
    'cp.ja_cabe': '{nome}: ya cabe en el límite ({de}). No hace falta reducirlo.',
    'cp.nao_coube': '{nome}: todavía supera el tamaño máximo elegido.',
    'cp.tente_img': 'Para ir más allá, marca la opción de convertir las páginas en imágenes.', 'cp.divida': 'Usa Dividir PDF para separarlo en partes menores.',
    'cp.protegido': '{nome}: este PDF está protegido. Usa antes la herramienta Desbloquear PDF.',
  },
});
