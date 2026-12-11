// OCR PDF Portátil — todo o processamento acontece no navegador (nada é enviado à internet).
import * as pdfjsLib from './lib/pdfjs/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./lib/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

const {
  PDFDocument, StandardFonts, TextRenderingMode,
  pushGraphicsState, popGraphicsState, beginText, endText,
  setFontAndSize, setTextRenderingMode, setCharacterSqueeze, setTextMatrix, showText,
} = window.PDFLib;

const $ = (id) => document.getElementById(id);
const abs = (p) => new URL(p, location.href).href;

// ---------- Estado ----------
const arquivos = [];          // File[]
let ocupado = false;

// ---------- Utilidades ----------
function fmtTamanho(b) {
  if (b < 1024 * 1024) return (b / 1024).toFixed(0) + ' KB';
  return (b / 1024 / 1024).toFixed(1) + ' MB';
}
function nomeBase(nome) { return nome.replace(/\.pdf$/i, ''); }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/** "3-5, 8, 10-" -> [2,3,4,7,9,10,...] (índices base 0). Vazio = todas. */
function interpretarPaginas(texto, total) {
  const t = (texto || '').trim().toLowerCase();
  if (!t || t === 'todas' || t === 'all') return [...Array(total).keys()];
  const res = new Set();
  for (const parte of t.split(/[,;\s]+/).filter(Boolean)) {
    const m = parte.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const a = m[1] ? parseInt(m[1], 10) : 1;
      const b = m[2] ? parseInt(m[2], 10) : total;
      if (a < 1 || b < a) throw new Error(`Intervalo inválido: "${parte}"`);
      for (let i = a; i <= Math.min(b, total); i++) res.add(i - 1);
    } else if (/^\d+$/.test(parte)) {
      const n = parseInt(parte, 10);
      if (n < 1 || n > total) throw new Error(`A página ${n} não existe (o arquivo tem ${total}).`);
      res.add(n - 1);
    } else {
      throw new Error(`Não entendi "${parte}". Use algo como 3-5, 8, 10-`);
    }
  }
  if (!res.size) throw new Error('Nenhuma página válida selecionada.');
  return [...res].sort((x, y) => x - y);
}

function baixar(bytes, nome, tipo = 'application/pdf') {
  const url = URL.createObjectURL(new Blob([bytes], { type: tipo }));
  const a = document.createElement('a');
  a.href = url; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  return url;
}

function opcoes() {
  return {
    modo: document.querySelector('input[name=modo]:checked').value,
    paginas: $('paginas').value,
    idioma: $('idioma').value,
    dpi: parseInt($('dpi').value, 10),
    cinza: $('cor').value === 'cinza',
    reforcar: $('reforcar').checked,
    revisar: $('revisar').checked,
  };
}

// ---------- Interface: seleção de arquivos ----------
function atualizarLista() {
  const ul = $('lista');
  ul.innerHTML = '';
  arquivos.forEach((f, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="nome" title="${esc(f.name)}">${esc(f.name)}</span>
      <span class="info">${fmtTamanho(f.size)}</span>
      <button title="Remover" aria-label="Remover ${esc(f.name)}">×</button>`;
    li.querySelector('button').onclick = () => { arquivos.splice(i, 1); atualizarLista(); };
    ul.appendChild(li);
  });
  const btn = $('btnIniciar');
  btn.disabled = !arquivos.length || ocupado;
  if (!ocupado) {
    btn.textContent = !arquivos.length ? 'Escolha ao menos um PDF'
      : opcoes().modo === 'ocr' ? `Gerar PDF pesquisável (${arquivos.length} arquivo${arquivos.length > 1 ? 's' : ''})`
      : `Extrair páginas (${arquivos.length} arquivo${arquivos.length > 1 ? 's' : ''})`;
  }
}

function adicionar(lista) {
  for (const f of lista) {
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) arquivos.push(f);
  }
  atualizarLista();
}

function iniciarInterface() {
  if (location.protocol === 'file:') $('avisoArquivo').hidden = false;

  // O botão "Encerrar programa" só desliga o servidor PowerShell local.
  // Na web (Netlify etc.) não há servidor para desligar: esconde o botão.
  const localServidor = location.protocol !== 'file:' &&
    ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
  if (!localServidor) $('btnEncerrar').hidden = true;

  const zona = $('zona');
  $('entrada').onchange = (e) => { adicionar(e.target.files); e.target.value = ''; };
  zona.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('entrada').click(); } });
  ['dragenter', 'dragover'].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add('arrastando'); }));
  ['dragleave', 'drop'].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.remove('arrastando'); }));
  zona.addEventListener('drop', (e) => adicionar(e.dataTransfer.files));
  // evita que soltar o arquivo fora da zona abra o PDF no navegador
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  document.querySelectorAll('input[name=modo]').forEach((r) => r.onchange = () => {
    $('telaConfig').classList.toggle('oculto-ocr', opcoes().modo !== 'ocr');
    atualizarLista();
  });

  $('btnIniciar').onclick = processarTudo;
  $('btnEncerrar').onclick = async () => {
    try { await fetch('/__encerrar', { method: 'POST' }); } catch { /* servidor já parado */ }
    document.body.innerHTML = '<main><section class="cartao"><h2>Programa encerrado</h2><p>Você já pode fechar esta aba.</p></section></main>';
  };
}

// ---------- Progresso ----------
function progresso(frac, texto) {
  $('progresso').hidden = false;
  $('barra').style.width = Math.round(frac * 100) + '%';
  if (texto) $('status').textContent = texto;
}
function addResultado(html, falha = false) {
  const d = document.createElement('div');
  d.className = 'resultado' + (falha ? ' falha' : '');
  d.innerHTML = html;
  $('resultados').appendChild(d);
}

// ---------- Fluxo principal ----------
async function processarTudo() {
  if (ocupado || !arquivos.length) return;
  const op = opcoes();
  ocupado = true;
  $('btnIniciar').disabled = true;
  $('btnIniciar').textContent = 'Processando…';
  $('resultados').innerHTML = '';
  const fila = [...arquivos];
  let falhas = 0;
  for (let i = 0; i < fila.length; i++) {
    const f = fila[i];
    const rotulo = fila.length > 1 ? `[${i + 1}/${fila.length}] ${f.name}` : f.name;
    try {
      const nome = op.modo === 'ocr' ? await processarOCR(f, op, rotulo, i < fila.length - 1) : await extrairPaginas(f, op, rotulo);
      if (nome) addResultado(`<span>✔ ${esc(nome.saida)}</span><a href="${nome.url}" download="${esc(nome.saida)}">Baixar de novo</a>`);
      else addResultado(`<span>Arquivo pulado: ${esc(f.name)}</span>`, true);
    } catch (err) {
      console.error(err);
      falhas++;
      addResultado(`<span>✖ ${esc(f.name)}: ${esc(err.message || err)}</span>`, true);
    }
  }
  progresso(1, falhas === fila.length ? 'Não foi possível processar. Veja o motivo abaixo.'
    : falhas ? 'Concluído com problemas em alguns arquivos (veja abaixo). Os demais foram salvos na pasta Downloads.'
    : 'Concluído. Os arquivos foram salvos na pasta Downloads do navegador.');
  ocupado = false;
  atualizarLista();
}

async function extrairPaginas(file, op, rotulo) {
  progresso(0.1, `${rotulo}: lendo o arquivo…`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let src;
  try {
    src = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  } catch (e) {
    throw new Error('Não foi possível abrir este PDF para extração direta. Tente o modo OCR.');
  }
  const idx = interpretarPaginas(op.paginas, src.getPageCount());
  progresso(0.5, `${rotulo}: copiando ${idx.length} página(s)…`);
  const out = await PDFDocument.create();
  const copiadas = await out.copyPages(src, idx);
  copiadas.forEach((p) => out.addPage(p));
  const saida = `${nomeBase(file.name)}_paginas_${rotuloPaginas(idx)}.pdf`;
  const url = baixar(await out.save(), saida);
  return { saida, url };
}

function rotuloPaginas(idx) {
  // [2,3,4,7] -> "3-5_8"
  const partes = [];
  for (let i = 0; i < idx.length; i++) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
    partes.push(i === j ? `${idx[i] + 1}` : `${idx[i] + 1}-${idx[j] + 1}`);
    i = j;
  }
  const s = partes.join('_');
  return s.length > 40 ? 'selecao' : s;
}

// ---------- OCR ----------
let agendador = null;
let agendadorIdioma = '';

async function obterAgendador(idioma, aoProgresso) {
  if (agendador && agendadorIdioma === idioma) return agendador;
  if (agendador) await agendador.terminate();
  const n = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 2)));
  const sch = Tesseract.createScheduler();
  for (let i = 0; i < n; i++) {
    aoProgresso?.(`Preparando o leitor de texto (${i + 1}/${n})…`);
    const w = await Tesseract.createWorker(idioma.split('+'), 1, {
      workerPath: abs('lib/tesseract/worker.min.js'),
      corePath: abs('lib/tesseract-core/'),
      langPath: abs('lib/lang'),
      cacheMethod: 'none',
      gzip: true,
    });
    sch.addWorker(w);
  }
  agendador = sch;
  agendadorIdioma = idioma;
  return sch;
}

async function renderizar(pagina, dpi, cinza) {
  const vp1 = pagina.getViewport({ scale: 1 });
  const vp = pagina.getViewport({ scale: dpi / 72 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(vp.width);
  canvas.height = Math.floor(vp.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await pagina.render({ canvas, canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
  if (cinza) {
    const im = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
      d[i] = d[i + 1] = d[i + 2] = y;
    }
    ctx.putImageData(im, 0, 0);
  }
  return { canvas, larguraPt: vp1.width, alturaPt: vp1.height };
}

/** Engrossa traços escuros (filtro de mínimo 3x3) numa cópia, só para o OCR. */
function reforcarTracos(origem) {
  const w = origem.width, h = origem.height;
  const src = origem.getContext('2d').getImageData(0, 0, w, h);
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (src.data[i] * 299 + src.data[i + 1] * 587 + src.data[i + 2] * 114) / 1000;
  const tmp = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = 0; x < w; x++) {
      let m = g[o + x];
      if (x > 0 && g[o + x - 1] < m) m = g[o + x - 1];
      if (x < w - 1 && g[o + x + 1] < m) m = g[o + x + 1];
      tmp[o + x] = m;
    }
  }
  const out = new ImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      let m = tmp[k];
      if (y > 0 && tmp[k - w] < m) m = tmp[k - w];
      if (y < h - 1 && tmp[k + w] < m) m = tmp[k + w];
      const p = k * 4;
      out.data[p] = out.data[p + 1] = out.data[p + 2] = m;
      out.data[p + 3] = 255;
    }
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').putImageData(out, 0, 0);
  return c;
}

function canvasParaJpeg(canvas, qualidade = 0.85) {
  return new Promise((ok, falha) => canvas.toBlob(async (b) => {
    if (!b) return falha(new Error('Falha ao gerar a imagem da página.'));
    ok(new Uint8Array(await b.arrayBuffer()));
  }, 'image/jpeg', qualidade));
}

function extrairPalavras(data) {
  const palavras = [];
  for (const b of data.blocks || []) {
    for (const p of b.paragraphs || []) {
      for (const l of p.lines || []) {
        const lh = l.bbox.y1 - l.bbox.y0;
        for (const w of l.words || []) {
          const t = (w.text || '').trim();
          if (!t) continue;
          palavras.push({
            texto: t, original: t, conf: Math.round(w.confidence ?? 0), editada: false,
            x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1, linhaAltura: lh,
            linhaBase: l.baseline ? baseY(l.baseline, (w.bbox.x0 + w.bbox.x1) / 2) : null,
          });
        }
      }
    }
  }
  return palavras;
}
function baseY(b, x) {
  if (b.x1 === b.x0) return b.y0;
  return b.y0 + (b.y1 - b.y0) * ((x - b.x0) / (b.x1 - b.x0));
}

async function processarOCR(file, op, rotulo, haMais) {
  progresso(0.02, `${rotulo}: abrindo o PDF…`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const tarefaPdf = pdfjsLib.getDocument({ data: bytes, isEvalSupported: false });
  const doc = await tarefaPdf.promise;
  const idx = interpretarPaginas(op.paginas, doc.numPages);
  const sch = await obterAgendador(op.idioma, (t) => progresso(0.03, t));

  const paginas = new Array(idx.length);
  let concluidas = 0;
  const emAndamento = new Set();
  const limite = Math.max(2, sch.getNumWorkers() + 1);

  for (let k = 0; k < idx.length; k++) {
    const n = idx[k] + 1;
    progresso(concluidas / idx.length, `${rotulo}: preparando página ${n} (${k + 1} de ${idx.length})…`);
    const pg = await doc.getPage(n);
    const { canvas, larguraPt, alturaPt } = await renderizar(pg, op.dpi, op.cinza);
    pg.cleanup();
    const jpeg = await canvasParaJpeg(canvas);
    const alvo = op.reforcar ? reforcarTracos(canvas) : canvas;
    const pos = k;
    const tarefa = sch.addJob('recognize', alvo, {}, { blocks: true }).then((r) => {
      paginas[pos] = {
        numero: n, larguraPt, alturaPt, jpeg, largPx: canvas.width, altPx: canvas.height,
        palavras: extrairPalavras(r.data),
      };
      concluidas++;
      progresso(concluidas / idx.length, `${rotulo}: texto lido em ${concluidas} de ${idx.length} página(s)…`);
    });
    emAndamento.add(tarefa);
    tarefa.finally(() => emAndamento.delete(tarefa));
    if (emAndamento.size >= limite) await Promise.race(emAndamento);
  }
  await Promise.all(emAndamento);
  await tarefaPdf.destroy();

  const saida = `${nomeBase(file.name)}${op.paginas.trim() ? '_paginas_' + rotuloPaginas(idx) : ''}_OCR.pdf`;

  if (op.revisar) {
    const decisao = await revisar(file.name, paginas, haMais);
    if (decisao === 'pular') return null;
  }
  progresso(0.98, `${rotulo}: montando o PDF final…`);
  const pdfBytes = await montarPdf(paginas, nomeBase(file.name));
  const url = baixar(pdfBytes, saida);
  return { saida, url };
}

// ---------- Montagem do PDF: imagem + texto invisível ----------
const MAPA_CARACTERES = { '’': "'", '‘': "'", '“': '"', '”': '"', '—': '-', '–': '-', '…': '...', ' ': ' ', 'ﬁ': 'fi', 'ﬂ': 'fl' };

function criarSanitizador(fonte) {
  const cache = new Map();
  return (texto) => {
    let s = '';
    for (const ch0 of texto) {
      const ch = MAPA_CARACTERES[ch0] ?? ch0;
      if (!cache.has(ch)) {
        let ok = true;
        try { fonte.encodeText(ch); fonte.widthOfTextAtSize(ch, 10); } catch { ok = false; }
        cache.set(ch, ok);
      }
      s += cache.get(ch) ? ch : '?';
    }
    return s;
  };
}

async function montarPdf(paginas, titulo) {
  const out = await PDFDocument.create();
  out.setTitle(titulo);
  out.setCreator('OCR PDF Portátil');
  out.setProducer('OCR PDF Portátil (Tesseract + pdf-lib)');
  const fonte = await out.embedFont(StandardFonts.Helvetica);
  const limpar = criarSanitizador(fonte);

  for (const p of paginas) {
    const page = out.addPage([p.larguraPt, p.alturaPt]);
    const img = await out.embedJpg(p.jpeg);
    page.drawImage(img, { x: 0, y: 0, width: p.larguraPt, height: p.alturaPt });

    const esc = p.larguraPt / p.largPx; // pontos por pixel
    const chave = page.node.newFontDictionary(fonte.name, fonte.ref);
    const ops = [pushGraphicsState(), beginText(), setTextRenderingMode(TextRenderingMode.Invisible)];
    for (const w of p.palavras) {
      const texto = limpar(w.texto);
      if (!texto) continue;
      const larguraPt = (w.x1 - w.x0) * esc;
      const tamanho = Math.max(2, Math.min(200, (w.linhaAltura || (w.y1 - w.y0)) * esc * 0.8));
      const natural = fonte.widthOfTextAtSize(texto, tamanho);
      const aperto = natural > 0 ? Math.max(5, Math.min(1000, (larguraPt / natural) * 100)) : 100;
      const baseline = w.linhaBase ?? w.y1;
      const x = w.x0 * esc;
      const y = p.alturaPt - baseline * esc;
      ops.push(
        setFontAndSize(chave, tamanho),
        setCharacterSqueeze(aperto),
        setTextMatrix(1, 0, 0, 1, x, y),
        showText(fonte.encodeText(texto + ' ')),
      );
    }
    ops.push(endText(), popGraphicsState());
    page.pushOperators(...ops);
  }
  return out.save();
}

// ---------- Revisão ----------
function classe(w) {
  if (w.editada) return 'editada';
  if (w.conf < 60) return 'ruim';
  if (w.conf < 85 || (/\d/.test(w.texto) && w.conf < 92)) return 'media';
  return '';
}
const duvidosa = (w) => w.conf < 85 || (/\d/.test(w.texto) && w.conf < 92) || w.editada;

function revisar(nomeArquivo, paginas, haMais) {
  return new Promise((resolver) => {
    $('telaConfig').hidden = true;
    $('telaRevisao').hidden = false;
    $('revTitulo').textContent = `Revisão: ${nomeArquivo}`;
    $('btnPular').hidden = !haMais;
    $('busca').value = '';
    $('buscaRes').innerHTML = '';
    const urls = paginas.map((p) => URL.createObjectURL(new Blob([p.jpeg], { type: 'image/jpeg' })));
    let atual = 0;
    let achadas = new Set();

    const fim = (decisao) => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      $('telaRevisao').hidden = true;
      $('telaConfig').hidden = false;
      $('folha').innerHTML = '';
      resolver(decisao);
    };
    $('btnSalvar').onclick = () => fim('salvar');
    $('btnPular').onclick = () => fim('pular');
    $('mostrarTexto').onchange = (e) => $('folha').classList.toggle('mostrar-texto', e.target.checked);
    $('folha').classList.toggle('mostrar-texto', $('mostrarTexto').checked);

    function desenharAbas() {
      const box = $('revPaginas');
      box.innerHTML = '';
      paginas.forEach((p, i) => {
        const b = document.createElement('button');
        b.textContent = p.numero;
        b.title = `Página ${p.numero} do original`;
        if (i === atual) b.className = 'ativa';
        if (p.palavras.some((w) => classe(w) === 'ruim')) b.insertAdjacentHTML('beforeend', '<span class="pt"></span>');
        b.onclick = () => { atual = i; mostrar(); };
        box.appendChild(b);
      });
    }

    function editar(w, el) {
      document.querySelector('.editor')?.remove();
      const folha = $('folha');
      const ed = document.createElement('div');
      ed.className = 'editor';
      ed.style.left = el.style.left;
      ed.style.top = `calc(${el.style.top} + ${el.style.height} + 4px)`;
      ed.innerHTML = `<input type="text" value="${esc(w.texto)}"><button>OK</button><button class="x">Desfazer</button>`;
      const inp = ed.querySelector('input');
      const salvar = () => {
        const v = inp.value.trim();
        if (v) { w.texto = v; w.editada = v !== w.original; }
        ed.remove(); mostrar(false);
      };
      ed.querySelector('button').onclick = salvar;
      ed.querySelector('.x').onclick = () => { w.texto = w.original; w.editada = false; ed.remove(); mostrar(false); };
      inp.onkeydown = (e) => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') ed.remove(); };
      folha.appendChild(ed);
      inp.focus(); inp.select();
    }

    function mostrar(rolarTopo = true) {
      desenharAbas();
      const p = paginas[atual];
      const folha = $('folha');
      const visor = folha.parentElement;
      const largura = Math.min(visor.clientWidth - 40, 1100);
      folha.style.width = largura + 'px';
      const f = largura / p.largPx;
      folha.innerHTML = `<img src="${urls[atual]}" alt="Página ${p.numero}">`;
      p.palavras.forEach((w) => {
        const d = document.createElement('div');
        d.className = 'palavra ' + classe(w) + (achadas.has(w) ? ' achada' : '');
        d.style.left = (w.x0 * f) + 'px';
        d.style.top = (w.y0 * f) + 'px';
        d.style.width = Math.max(4, (w.x1 - w.x0) * f) + 'px';
        d.style.height = Math.max(6, (w.y1 - w.y0) * f) + 'px';
        d.title = `Lido: "${w.texto}" (confiança ${w.conf}%)`;
        const lido = document.createElement('span');
        lido.className = 'lido';
        lido.textContent = w.texto;
        lido.style.fontSize = Math.max(7, (w.y1 - w.y0) * f * 0.85) + 'px';
        d.appendChild(lido);
        d.onclick = () => editar(w, d);
        folha.appendChild(d);
      });
      if (rolarTopo) visor.scrollTop = 0;

      // Lista lateral de palavras duvidosas
      const box = $('duvidas');
      box.innerHTML = '';
      const lista = p.palavras.filter(duvidosa).sort((a, b) => a.conf - b.conf);
      if (!lista.length) { box.innerHTML = '<p class="vazio">Nenhuma palavra duvidosa nesta página.</p>'; return; }
      for (const w of lista.slice(0, 150)) {
        const item = document.createElement('div');
        item.className = 'duvida' + (w.editada ? ' feita' : '');
        const pad = 6;
        const larg = w.x1 - w.x0 + pad * 2, alt = w.y1 - w.y0 + pad * 2;
        const escala = Math.min(280 / larg, 40 / alt, 1.5);
        item.innerHTML = `<div class="recorte" style="width:${larg * escala}px;height:${alt * escala}px;
          background-image:url(${urls[atual]});background-size:${p.largPx * escala}px ${p.altPx * escala}px;
          background-position:-${(w.x0 - pad) * escala}px -${(w.y0 - pad) * escala}px"></div>
          <input type="text" value="${esc(w.texto)}" aria-label="Correção">
          <span class="conf">Confiança ${w.conf}%${w.editada ? ` · original: "${esc(w.original)}"` : ''}</span>`;
        const inp = item.querySelector('input');
        inp.onchange = () => {
          const v = inp.value.trim();
          if (!v) { inp.value = w.texto; return; }
          w.texto = v; w.editada = v !== w.original;
          mostrar(false);
        };
        item.querySelector('.recorte').onclick = () => {
          const alvo = [...$('folha').querySelectorAll('.palavra')][p.palavras.indexOf(w)];
          alvo?.scrollIntoView({ block: 'center', behavior: 'smooth' });
          alvo?.click();
        };
        box.appendChild(item);
      }
    }

    $('busca').oninput = () => {
      const q = $('busca').value.trim().toLowerCase();
      achadas = new Set();
      const res = $('buscaRes');
      res.innerHTML = '';
      if (q.length < 2) { mostrar(false); return; }
      const porPagina = [];
      paginas.forEach((p, i) => {
        const hits = p.palavras.filter((w) => w.texto.toLowerCase().includes(q));
        hits.forEach((w) => achadas.add(w));
        if (hits.length) porPagina.push([i, hits]);
      });
      if (!porPagina.length) res.innerHTML = '<span class="vazio">Não encontrado no texto lido. Se a palavra aparece na imagem, o OCR pode ter lido errado: procure-a na página e corrija.</span>';
      for (const [i, hits] of porPagina) {
        const b = document.createElement('button');
        b.textContent = `Página ${paginas[i].numero}: ${hits.length} ocorrência(s), ex. "${hits[0].texto}"`;
        b.onclick = () => { atual = i; mostrar(); setTimeout(() => $('folha').querySelector('.achada')?.scrollIntoView({ block: 'center' }), 50); };
        res.appendChild(b);
      }
      mostrar(false);
    };

    window.onresize = () => { if (!$('telaRevisao').hidden) mostrar(false); };
    mostrar();
  });
}

iniciarInterface();
atualizarLista();
