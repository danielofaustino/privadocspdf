// Ferramenta: criar PDF pesquisável (OCR) com revisão opcional.
import {
  pdfjsLib, PDFLib, appUrl, el, esc, nomeBase, interpretarPaginas, rotuloPaginas,
  baixar, bytesDe, carregarPdfjs, oficina, campo, selecao, entrada,
} from './core.js';
import { t } from './i18n.js';

const {
  PDFDocument, StandardFonts, TextRenderingMode,
  pushGraphicsState, popGraphicsState, beginText, endText,
  setFontAndSize, setTextRenderingMode, setCharacterSqueeze, setTextMatrix, showText,
} = PDFLib;

// ---------- Motor de OCR ----------
let agendador = null, agendadorIdioma = '';
async function obterAgendador(idioma, aoProgresso) {
  if (agendador && agendadorIdioma === idioma) return agendador;
  if (agendador) { await agendador.terminate(); agendador = null; }
  const n = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 2)));
  const sch = Tesseract.createScheduler();
  for (let i = 0; i < n; i++) {
    aoProgresso?.(t('ocr.prep', { i: i + 1, n }));
    const w = await Tesseract.createWorker(idioma.split('+'), 1, {
      workerPath: appUrl('lib/tesseract/worker.min.js'),
      corePath: appUrl('lib/tesseract-core/'),
      langPath: appUrl('lib/lang'),
      cacheMethod: 'none', gzip: true,
    });
    sch.addWorker(w);
  }
  agendador = sch; agendadorIdioma = idioma;
  return sch;
}

async function renderizar(pagina, dpi, cinza) {
  const vp1 = pagina.getViewport({ scale: 1 });
  const vp = pagina.getViewport({ scale: dpi / 72 });
  const canvas = el('canvas');
  canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await pagina.render({ canvas, canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
  if (cinza) {
    const im = ctx.getImageData(0, 0, canvas.width, canvas.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; d[i] = d[i + 1] = d[i + 2] = y; }
    ctx.putImageData(im, 0, 0);
  }
  return { canvas, larguraPt: vp1.width, alturaPt: vp1.height };
}

function reforcarTracos(origem) {
  const w = origem.width, h = origem.height;
  const src = origem.getContext('2d').getImageData(0, 0, w, h);
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (src.data[i] * 299 + src.data[i + 1] * 587 + src.data[i + 2] * 114) / 1000;
  const tmp = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) { let m = g[o + x]; if (x > 0 && g[o + x - 1] < m) m = g[o + x - 1]; if (x < w - 1 && g[o + x + 1] < m) m = g[o + x + 1]; tmp[o + x] = m; } }
  const out = new ImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; let m = tmp[k]; if (y > 0 && tmp[k - w] < m) m = tmp[k - w]; if (y < h - 1 && tmp[k + w] < m) m = tmp[k + w]; const p = k * 4; out.data[p] = out.data[p + 1] = out.data[p + 2] = m; out.data[p + 3] = 255; }
  const c = el('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(out, 0, 0);
  return c;
}

function canvasParaJpeg(canvas, q = 0.85) {
  return new Promise((ok, falha) => canvas.toBlob(async (b) => b ? ok(new Uint8Array(await b.arrayBuffer())) : falha(new Error(t('err.imagem'))), 'image/jpeg', q));
}

function baseY(b, x) { return b.x1 === b.x0 ? b.y0 : b.y0 + (b.y1 - b.y0) * ((x - b.x0) / (b.x1 - b.x0)); }
function extrairPalavras(data) {
  const palavras = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
    const lh = l.bbox.y1 - l.bbox.y0;
    for (const w of l.words || []) {
      const t = (w.text || '').trim(); if (!t) continue;
      palavras.push({ texto: t, original: t, conf: Math.round(w.confidence ?? 0), editada: false, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1, linhaAltura: lh, linhaBase: l.baseline ? baseY(l.baseline, (w.bbox.x0 + w.bbox.x1) / 2) : null });
    }
  }
  return palavras;
}

async function processarOCR(file, op, rotulo, haMais, prog) {
  prog.set(0.02, t('ocr.abrindo', { r: rotulo }));
  const tarefaPdf = carregarPdfjs(await bytesDe(file));
  const doc = await tarefaPdf.promise;
  const idx = interpretarPaginas(op.paginas, doc.numPages);
  const sch = await obterAgendador(op.idioma, (t) => prog.set(0.03, t));

  const paginas = new Array(idx.length);
  let concluidas = 0;
  const emAndamento = new Set();
  const limite = Math.max(2, sch.getNumWorkers() + 1);

  for (let k = 0; k < idx.length; k++) {
    const n = idx[k] + 1;
    prog.set(concluidas / idx.length, t('ocr.prep_pag', { r: rotulo, n, k: k + 1, total: idx.length }));
    const pg = await doc.getPage(n);
    const { canvas, larguraPt, alturaPt } = await renderizar(pg, op.dpi, op.cinza);
    pg.cleanup();
    const jpeg = await canvasParaJpeg(canvas);
    const alvo = op.reforcar ? reforcarTracos(canvas) : canvas;
    const pos = k;
    const tarefa = sch.addJob('recognize', alvo, {}, { blocks: true }).then((r) => {
      paginas[pos] = { numero: n, larguraPt, alturaPt, jpeg, largPx: canvas.width, altPx: canvas.height, palavras: extrairPalavras(r.data) };
      concluidas++;
      prog.set(concluidas / idx.length, t('ocr.lido', { r: rotulo, c: concluidas, total: idx.length }));
    });
    emAndamento.add(tarefa); tarefa.finally(() => emAndamento.delete(tarefa));
    if (emAndamento.size >= limite) await Promise.race(emAndamento);
  }
  await Promise.all(emAndamento);
  await tarefaPdf.destroy();

  const saida = `${nomeBase(file.name)}${op.paginas.trim() ? '_paginas_' + rotuloPaginas(idx) : ''}_OCR.pdf`;
  if (op.revisar) { if (await revisar(file.name, paginas, haMais) === 'pular') return null; }
  prog.set(0.98, t('ocr.montando', { r: rotulo }));
  const url = baixar(await montarPdf(paginas, nomeBase(file.name)), saida);
  return { saida, url };
}

// ---------- Montagem: imagem + texto invisível ----------
const MAPA = { '’': "'", '‘': "'", '“': '"', '”': '"', '—': '-', '–': '-', '…': '...', 'ﬁ': 'fi', 'ﬂ': 'fl' };
function criarSanitizador(fonte) {
  const cache = new Map();
  return (t) => { let s = ''; for (const c0 of t) { const c = MAPA[c0] ?? c0; if (!cache.has(c)) { let ok = true; try { fonte.encodeText(c); fonte.widthOfTextAtSize(c, 10); } catch { ok = false; } cache.set(c, ok); } s += cache.get(c) ? c : '?'; } return s; };
}
async function montarPdf(paginas, titulo) {
  const out = await PDFDocument.create();
  out.setTitle(titulo); out.setCreator('PrivaDocsPDF'); out.setProducer('PrivaDocsPDF (Tesseract + pdf-lib)');
  const fonte = await out.embedFont(StandardFonts.Helvetica);
  const limpar = criarSanitizador(fonte);
  for (const p of paginas) {
    const page = out.addPage([p.larguraPt, p.alturaPt]);
    page.drawImage(await out.embedJpg(p.jpeg), { x: 0, y: 0, width: p.larguraPt, height: p.alturaPt });
    const escP = p.larguraPt / p.largPx;
    const chave = page.node.newFontDictionary(fonte.name, fonte.ref);
    const ops = [pushGraphicsState(), beginText(), setTextRenderingMode(TextRenderingMode.Invisible)];
    for (const w of p.palavras) {
      const texto = limpar(w.texto); if (!texto) continue;
      const larguraPt = (w.x1 - w.x0) * escP;
      const tamanho = Math.max(2, Math.min(200, (w.linhaAltura || (w.y1 - w.y0)) * escP * 0.8));
      const natural = fonte.widthOfTextAtSize(texto, tamanho);
      const aperto = natural > 0 ? Math.max(5, Math.min(1000, (larguraPt / natural) * 100)) : 100;
      const baseline = w.linhaBase ?? w.y1;
      ops.push(setFontAndSize(chave, tamanho), setCharacterSqueeze(aperto), setTextMatrix(1, 0, 0, 1, w.x0 * escP, p.alturaPt - baseline * escP), showText(fonte.encodeText(texto + ' ')));
    }
    ops.push(endText(), popGraphicsState());
    page.pushOperators(...ops);
  }
  return out.save();
}

// ---------- Revisão (overlay) ----------
const classe = (w) => w.editada ? 'editada' : w.conf < 60 ? 'ruim' : (w.conf < 85 || (/\d/.test(w.texto) && w.conf < 92)) ? 'media' : '';
const duvidosa = (w) => w.conf < 85 || (/\d/.test(w.texto) && w.conf < 92) || w.editada;

function revisar(nomeArquivo, paginas, haMais) {
  return new Promise((resolver) => {
    const urls = paginas.map((p) => URL.createObjectURL(new Blob([p.jpeg], { type: 'image/jpeg' })));
    let atual = 0, achadas = new Set(), mostrarTexto = false;

    const folha = el('div', { class: 'folha' });
    const visor = el('div', { class: 'rev-visor' }, [folha]);
    const abas = el('div', { class: 'rev-paginas' });
    const duvidas = el('div', { class: 'duvidas' });
    const buscaRes = el('div', { class: 'busca-res' });
    const busca = el('input', { type: 'search', placeholder: t('rev.busca') });
    const chkTexto = el('input', { type: 'checkbox' });
    const lateral = el('aside', { class: 'rev-lateral' }, [
      el('div', { class: 'busca' }, [busca, buscaRes]),
      el('h3', { text: t('rev.paginas') }), abas,
      el('h3', { text: t('rev.duvidosas') }), duvidas,
    ]);
    const btnSalvar = el('button', { class: 'btn primario', text: t('rev.salvar') });
    const btnPular = el('button', { class: 'btn fantasma', text: t('rev.pular'), hidden: !haMais });
    const overlay = el('div', { class: 'revisao' }, [
      el('div', { class: 'rev-barra' }, [
        el('div', {}, [el('h2', { text: t('rev.titulo', { nome: nomeArquivo }) }), el('p', { class: 'sub', html: t('rev.ajuda') })]),
        el('div', { class: 'rev-acoes' }, [el('label', { class: 'check inline' }, [chkTexto, ' ' + t('rev.mostrar')]), btnSalvar, btnPular]),
      ]),
      el('div', { class: 'rev-corpo' }, [lateral, visor]),
    ]);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    const fim = (d) => { urls.forEach(URL.revokeObjectURL); overlay.remove(); document.body.style.overflow = ''; window.removeEventListener('resize', aoRedimensionar); resolver(d); };
    btnSalvar.onclick = () => fim('salvar');
    btnPular.onclick = () => fim('pular');
    chkTexto.onchange = () => { mostrarTexto = chkTexto.checked; folha.classList.toggle('mostrar-texto', mostrarTexto); };

    function desenharAbas() {
      abas.innerHTML = '';
      paginas.forEach((p, i) => {
        const b = el('button', { class: i === atual ? 'ativa' : '', title: t('rev.pagina', { n: p.numero }), text: p.numero, onclick: () => { atual = i; mostrar(); } });
        if (p.palavras.some((w) => classe(w) === 'ruim')) b.appendChild(el('span', { class: 'pt' }));
        abas.appendChild(b);
      });
    }
    function editar(w, elCaixa) {
      overlay.querySelector('.editor')?.remove();
      const inp = el('input', { type: 'text', value: w.texto });
      const ed = el('div', { class: 'editor', style: { left: elCaixa.style.left, top: `calc(${elCaixa.style.top} + ${elCaixa.style.height} + 4px)` } }, [
        inp,
        el('button', { text: t('rev.ok'), onclick: salvar }),
        el('button', { class: 'x', text: t('rev.desfazer'), onclick: () => { w.texto = w.original; w.editada = false; ed.remove(); mostrar(false); } }),
      ]);
      function salvar() { const v = inp.value.trim(); if (v) { w.texto = v; w.editada = v !== w.original; } ed.remove(); mostrar(false); }
      inp.onkeydown = (e) => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') ed.remove(); };
      folha.appendChild(ed); inp.focus(); inp.select();
    }
    function mostrar(rolarTopo = true) {
      desenharAbas();
      const p = paginas[atual];
      const largura = Math.min(visor.clientWidth - 40, 1100);
      folha.style.width = largura + 'px';
      const f = largura / p.largPx;
      folha.innerHTML = '';
      folha.appendChild(el('img', { src: urls[atual], alt: t('rev.pagina', { n: p.numero }) }));
      p.palavras.forEach((w) => {
        const d = el('div', { class: 'palavra ' + classe(w) + (achadas.has(w) ? ' achada' : ''), title: t('rev.lido', { t: w.texto, c: w.conf }), style: { left: w.x0 * f + 'px', top: w.y0 * f + 'px', width: Math.max(4, (w.x1 - w.x0) * f) + 'px', height: Math.max(6, (w.y1 - w.y0) * f) + 'px' }, onclick: () => editar(w, d) }, [el('span', { class: 'lido', text: w.texto, style: { fontSize: Math.max(7, (w.y1 - w.y0) * f * 0.85) + 'px' } })]);
        folha.appendChild(d);
      });
      if (rolarTopo) visor.scrollTop = 0;
      duvidas.innerHTML = '';
      const lista = p.palavras.filter(duvidosa).sort((a, b) => a.conf - b.conf);
      if (!lista.length) { duvidas.appendChild(el('p', { class: 'vazio', text: t('rev.sem_duvida') })); return; }
      for (const w of lista.slice(0, 150)) {
        const pad = 6, lg = w.x1 - w.x0 + pad * 2, at = w.y1 - w.y0 + pad * 2, es = Math.min(280 / lg, 40 / at, 1.5);
        const inp = el('input', { type: 'text', value: w.texto, 'aria-label': t('rev.correcao') });
        inp.onchange = () => { const v = inp.value.trim(); if (!v) { inp.value = w.texto; return; } w.texto = v; w.editada = v !== w.original; mostrar(false); };
        const rec = el('div', { class: 'recorte', style: { width: lg * es + 'px', height: at * es + 'px', backgroundImage: `url(${urls[atual]})`, backgroundSize: `${p.largPx * es}px ${p.altPx * es}px`, backgroundPosition: `-${(w.x0 - pad) * es}px -${(w.y0 - pad) * es}px` }, onclick: () => { const alvo = [...folha.querySelectorAll('.palavra')][p.palavras.indexOf(w)]; alvo?.scrollIntoView({ block: 'center', behavior: 'smooth' }); alvo?.click(); } });
        duvidas.appendChild(el('div', { class: 'duvida' + (w.editada ? ' feita' : '') }, [rec, inp, el('span', { class: 'conf', html: w.editada ? t('rev.conf_orig', { c: w.conf, o: esc(w.original) }) : t('rev.conf', { c: w.conf }) })]));
      }
    }
    busca.oninput = () => {
      const q = busca.value.trim().toLowerCase(); achadas = new Set(); buscaRes.innerHTML = '';
      if (q.length < 2) { mostrar(false); return; }
      const porPagina = [];
      paginas.forEach((p, i) => { const hits = p.palavras.filter((w) => w.texto.toLowerCase().includes(q)); hits.forEach((w) => achadas.add(w)); if (hits.length) porPagina.push([i, hits]); });
      if (!porPagina.length) buscaRes.appendChild(el('span', { class: 'vazio', text: t('rev.nao_achado') }));
      for (const [i, hits] of porPagina) buscaRes.appendChild(el('button', { text: t('rev.ocorr', { n: paginas[i].numero, c: hits.length, ex: hits[0].texto }), onclick: () => { atual = i; mostrar(); setTimeout(() => folha.querySelector('.achada')?.scrollIntoView({ block: 'center' }), 50); } }));
      mostrar(false);
    };
    const aoRedimensionar = () => mostrar(false);
    window.addEventListener('resize', aoRedimensionar);
    mostrar();
  });
}

// ---------- Montagem da ferramenta ----------
export const ferramentaOCR = {
  id: 'ocr', grupo: 'Converter',
  nome: 'PDF pesquisável (OCR)',
  resumo: 'Lê o texto de PDFs escaneados para você buscar, selecionar e copiar.',
  icone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h10l6 6v10a0 0 0 01 0 0H4z"/><path d="M14 4v6h6"/><path d="M8 14h6M8 17h4"/></svg>',
  montar() {
    const paginas = entrada({ placeholder: t('ocr.ph_paginas') });
    const idioma = selecao([['eng', t('ocr.idi_eng')], ['por', t('ocr.idi_por')], ['eng+por', t('ocr.idi_engpor')]], 'eng');
    const dpi = selecao([['200', t('ocr.dpi200')], ['300', t('ocr.dpi300')], ['400', t('ocr.dpi400')]], '300');
    const cor = selecao([['cinza', t('ocr.cor_cinza')], ['cor', t('ocr.cor_cor')]], 'cinza');
    const reforcar = el('input', { type: 'checkbox' });
    const revisar = el('input', { type: 'checkbox', checked: true });
    const seletor = seletorOCR();

    const op = () => ({ paginas: paginas.value, idioma: idioma.value, dpi: parseInt(dpi.value, 10), cinza: cor.value === 'cinza', reforcar: reforcar.checked, revisar: revisar.checked });

    return oficina({
      seletor,
      opcoes: [
        campo(t('f.paginas'), paginas, t('f.paginas_vazio')),
        campo(t('ocr.idioma'), idioma),
        campo(t('f.resolucao'), dpi),
        campo(t('f.cores'), cor),
        checkLinha(reforcar, t('ocr.reforcar_t'), t('ocr.reforcar_s')),
        checkLinha(revisar, t('ocr.revisar_t'), t('ocr.revisar_s')),
      ],
      rotuloAcao: t('ocr.acao'),
      async aoExecutar({ arquivos, prog, res }) {
        const o = op();
        let falhas = 0;
        for (let i = 0; i < arquivos.length; i++) {
          const f = arquivos[i], rotulo = arquivos.length > 1 ? `[${i + 1}/${arquivos.length}] ${f.name}` : f.name;
          try {
            const r = await processarOCR(f, o, rotulo, i < arquivos.length - 1, prog);
            if (r) res.sucesso(r.saida, r.url); else res.info(t('ocr.pulado', { nome: f.name }));
          } catch (e) { console.error(e); falhas++; res.erro(`${f.name}: ${e.message || e}`); }
        }
        prog.set(1, falhas ? t('ocr.avisos') : t('ocr.ok'));
      },
    });
  },
};

// Seletor específico (usa o genérico do core, importado abaixo)
import { seletorArquivos } from './core.js';
function seletorOCR() { return seletorArquivos({ accept: 'application/pdf,.pdf', titulo: t('ocr.sel_t'), sub: t('sel.clique_curto') }); }
function checkLinha(input, titulo, sub) {
  return el('label', { class: 'check larga' }, [input, el('span', {}, [el('b', { text: titulo }), el('small', { text: sub })])]);
}
