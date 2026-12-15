// Security tools: Redact (true removal) and Sign (visual signature). All local:
// pdf.js renders and reads text, pdf-lib writes the output. Nothing leaves the browser.
import {
  pdfjsLib, PDFLib, el, nomeBase, baixar, bytesDe, carregarPdfLib, carregarPdfjs,
  renderPaginaCanvas, canvasBytes, miniaturaDePagina, seletorArquivos, campo, selecao, entrada,
  painelProgresso, painelResultados,
} from './core.js';
import { t, idioma, registrar } from './i18n.js';

const { PDFDocument, degrees, rgb, StandardFonts } = PDFLib;
// Where a legally binding (certified) signature can be made, by region.
const ONDE_ASSINAR = {
  br: 'https://www.gov.br/governodigital/pt-br/identidade/assinatura-eletronica',
  pt: 'https://www.autenticacao.gov.pt/cmd-assinatura',
  ue: 'https://eidas.ec.europa.eu/efda/trust-services/browse/eidas/tls',
  outro: '',
};
const PAISES_UE = 'at be bg hr cy cz dk ee fi fr de gr hu ie it lv lt lu mt nl pl ro sk si es se'.split(' ');
const LINGUAS_UE = 'de fr it nl pl sv da fi el cs hu ro bg hr sk sl lt lv et ga mt'.split(' ');
function regiaoInicial() {
  const [lang, pais = ''] = (navigator.language || 'pt-BR').toLowerCase().split('-');
  if (lang === 'pt') return pais === 'pt' ? 'pt' : 'br';
  if (PAISES_UE.includes(pais) || LINGUAS_UE.includes(lang)) return 'ue';
  return 'outro';
}
function guiaValidade() {
  const regiao = selecao([['br', t('as.r_br')], ['pt', t('as.r_pt')], ['ue', t('as.r_ue')], ['outro', t('as.r_outro')]], regiaoInicial());
  const texto = el('p', { class: 'guia-texto' });
  const mostrar = () => { texto.innerHTML = t('as.g_' + regiao.value, { url: ONDE_ASSINAR[regiao.value] }); };
  regiao.addEventListener('change', mostrar); mostrar();
  return el('div', { class: 'aviso-legal' }, [
    el('p', { html: t('as.legal_intro') }),
    el('label', { class: 'guia-linha' }, [el('b', { text: t('as.onde') }), regiao]),
    texto,
  ]);
}

function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
function num(n) { return el('span', { class: 'num', text: n }); }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const capturar = (alvo, e) => { try { alvo.setPointerCapture(e.pointerId); } catch { /* some pens/browsers refuse; dragging still works */ } };
// Affine helpers (same convention as pdf.js Util.transform / applyTransform).
const aplicar = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// -----------------------------------------------------------------------
// Page viewer: one page at a time, with an overlay layer for marks/signatures.
// Coordinates on the layer are normalized (0..1) in the rendered (rotated) page.
// -----------------------------------------------------------------------
export function visorPaginas(doc, aoPintar) {
  const total = doc.numPages;
  let atual = 0, token = 0;
  const cache = new Map(); // page index -> { url, vp }
  const img = el('img', { class: 'vp-img', alt: '', draggable: 'false' });
  const camada = el('div', { class: 'vp-camada' });
  const palco = el('div', { class: 'vp-palco' }, [img, camada]);
  const rot = el('span', { class: 'vp-rot' });
  const ant = el('button', { type: 'button', class: 'btn fantasma', html: '‹', title: t('sg.ant'), 'aria-label': t('sg.ant'), onclick: () => ir(atual - 1) });
  const prox = el('button', { type: 'button', class: 'btn fantasma', html: '›', title: t('sg.prox'), 'aria-label': t('sg.prox'), onclick: () => ir(atual + 1) });

  async function info(i) {
    if (!cache.has(i)) {
      const pg = await doc.getPage(i + 1);
      const vp = pg.getViewport({ scale: 1 });
      const m = await miniaturaDePagina(pg, 1100);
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
  async function ir(i) {
    if (i < 0 || i >= total) return;
    atual = i; const meu = ++token;
    rot.textContent = t('sg.pagina', { n: i + 1, t: total });
    ant.disabled = i === 0; prox.disabled = i === total - 1;
    const inf = await info(i);
    if (meu !== token) return;
    img.src = inf.url;
    aoPintar(i, camada, inf.vp);
  }
  const barra = el('div', { class: 'vp-barra' }, [ant, rot, prox]);
  return { elemento: el('div', { class: 'vp' }, [barra, palco]), barra, camada, ir, viewport, total, get atual() { return atual; }, repintar: () => ir(atual) };
}

export function abrirPdfOuAvisar(area, bytes) {
  return carregarPdfjs(bytes.slice()).promise.catch(() => { area.append(el('p', { class: 'vazio', text: t('sg.nao_abriu') })); return null; });
}

// =======================================================================
// Redact: paint areas black on a rasterized copy of the page, so the text
// underneath is really gone. Pages without marks are copied untouched.
// =======================================================================
const PADROES = {
  cpf: () => /\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g,
  cnpj: () => /\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g,
  email: () => /[\w.+-]+@[\w-]+(\.[\w-]+)+/g,
};

const redigir = {
  id: 'redigir', grupo: 'Seguranca', nome: 'Ocultar dados (redação)',
  resumo: 'Apaga de verdade textos e imagens sensíveis — não só cobre.',
  icone: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="6" y="9" width="8" height="2.5" fill="currentColor" stroke="none"/><path d="M6 15h12"/>'),
  montar() {
    const cont = el('div', { class: 'oficina' });
    const seletor = seletorArquivos({ multiple: false, titulo: t('rd.sel_t'), sub: t('sel.clique_curto') });
    const area = el('div');
    cont.append(el('section', { class: 'cartao' }, [el('h2', {}, [num(1), t('rd.escolha')]), seletor.elemento]), area);
    seletor.aoMudar = (arqs) => { if (arqs.length) abrir(arqs[0]); else area.innerHTML = ''; };

    async function abrir(file) {
      area.innerHTML = '';
      const bytes = await bytesDe(file);
      const doc = await abrirPdfOuAvisar(area, bytes);
      if (!doc) return;

      const marcas = new Map(); // page index -> [{x,y,w,h}] normalized
      const historico = [];     // [{ pagina, marca }] for undo
      let ultimaBusca = null;   // { re, termo } to double-check the output
      const contador = el('span', { class: 'dica' });
      const totalMarcas = () => [...marcas.values()].reduce((s, a) => s + a.length, 0);
      const atualizarContador = () => { contador.textContent = t('rd.total', { n: totalMarcas() }); };
      const add = (pagina, marca) => {
        if (!marcas.has(pagina)) marcas.set(pagina, []);
        marcas.get(pagina).push(marca); historico.push({ pagina, marca });
      };

      const visor = visorPaginas(doc, (i, camada) => {
        camada.innerHTML = '';
        for (const m of marcas.get(i) || []) camada.appendChild(caixa(i, m));
        atualizarContador();
      });
      function caixa(i, m) {
        const d = el('div', { class: 'rd-caixa', style: { left: m.x * 100 + '%', top: m.y * 100 + '%', width: m.w * 100 + '%', height: m.h * 100 + '%' } }, [
          el('button', { type: 'button', class: 'rd-x', title: t('rd.remover'), 'aria-label': t('rd.remover'), html: '×', onclick: () => {
            const arr = marcas.get(i); arr.splice(arr.indexOf(m), 1);
            const h = historico.findIndex((x) => x.marca === m); if (h > -1) historico.splice(h, 1);
            visor.repintar();
          } }),
        ]);
        return d;
      }

      // Draw marks with mouse / finger.
      const camada = visor.camada;
      let ini = null, temp = null;
      const pos = (e) => { const r = camada.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
      camada.addEventListener('pointerdown', (e) => {
        if (e.target !== camada) return;
        e.preventDefault(); capturar(camada, e);
        ini = pos(e); temp = el('div', { class: 'rd-caixa temp' }); camada.appendChild(temp);
      });
      camada.addEventListener('pointermove', (e) => {
        if (!ini) return;
        const [x, y] = pos(e);
        Object.assign(temp.style, { left: Math.min(x, ini[0]) * 100 + '%', top: Math.min(y, ini[1]) * 100 + '%', width: Math.abs(x - ini[0]) * 100 + '%', height: Math.abs(y - ini[1]) * 100 + '%' });
      });
      const soltar = (e) => {
        if (!ini) return;
        const [x, y] = pos(e);
        const m = { x: Math.min(x, ini[0]), y: Math.min(y, ini[1]), w: Math.abs(x - ini[0]), h: Math.abs(y - ini[1]) };
        ini = null; temp?.remove(); temp = null;
        if (m.w > 0.004 && m.h > 0.004) add(visor.atual, m);
        visor.repintar();
      };
      camada.addEventListener('pointerup', soltar);
      camada.addEventListener('pointercancel', soltar);

      // Search & mark.
      const tipo = selecao([['texto', t('rd.t_texto')], ['cpf', 'CPF'], ['cnpj', 'CNPJ'], ['email', t('rd.t_email')]], 'texto');
      const termo = entrada({ placeholder: t('rd.termo_ph') });
      const campoTermo = campo(t('rd.termo'), termo);
      tipo.addEventListener('change', () => { campoTermo.style.display = tipo.value === 'texto' ? '' : 'none'; });
      const infoBusca = el('p', { class: 'dica', 'aria-live': 'polite' });
      const btnBuscar = el('button', { type: 'button', class: 'btn fantasma', text: t('rd.marcar_btn') });
      btnBuscar.onclick = async () => {
        let re;
        if (tipo.value === 'texto') {
          const s = termo.value.trim(); if (!s) { termo.focus(); return; }
          re = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          ultimaBusca = { re: () => new RegExp(re.source, 'gi'), termo: s };
        } else {
          re = PADROES[tipo.value]();
          ultimaBusca = { re: PADROES[tipo.value], termo: tipo.options[tipo.selectedIndex].text };
        }
        btnBuscar.disabled = true; infoBusca.textContent = '…';
        let n = 0; const paginas = new Set();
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
              add(i, caixaDoTexto(it, mm.index, mm[0].length, vp, tc.styles[it.fontName]?.fontFamily)); n++; paginas.add(i);
            }
          }
          pg.cleanup();
        }
        btnBuscar.disabled = false;
        infoBusca.textContent = n ? t('rd.achou', { n, p: paginas.size }) : t('rd.nada');
        if (n && !paginas.has(visor.atual)) visor.ir([...paginas][0]); else visor.repintar();
      };

      const btnDesfazer = el('button', { type: 'button', class: 'btn fantasma', text: t('rd.desfazer'), onclick: () => {
        const u = historico.pop(); if (!u) return;
        const arr = marcas.get(u.pagina); arr.splice(arr.indexOf(u.marca), 1);
        if (u.pagina !== visor.atual) visor.ir(u.pagina); else visor.repintar();
      } });
      const btnLimpar = el('button', { type: 'button', class: 'btn fantasma', text: t('rd.limpar'), onclick: () => { marcas.clear(); historico.length = 0; visor.repintar(); } });
      visor.barra.append(btnDesfazer, btnLimpar, contador);

      // Apply.
      const dpi = selecao([['150', t('rd.q150')], ['200', t('rd.q200')], ['300', t('rd.q300')]], '200');
      const prog = painelProgresso();
      const res = painelResultados();
      const btn = el('button', { class: 'btn primario grande', text: t('rd.aplicar') });
      btn.onclick = async () => {
        res.limpar();
        if (!totalMarcas()) { res.erro(t('rd.sem_marcas')); return; }
        btn.disabled = true;
        try {
          const src = await carregarPdfLib(bytes);
          const out = await PDFDocument.create();
          const d = parseInt(dpi.value, 10);
          const ocultadas = [];
          for (let i = 0; i < doc.numPages; i++) {
            prog.set(i / doc.numPages, t('rd.prog', { n: i + 1, t: doc.numPages }));
            const ms = marcas.get(i);
            if (!ms || !ms.length) { const [p] = await out.copyPages(src, [i]); out.addPage(p); continue; }
            const pg = await doc.getPage(i + 1);
            const vp = pg.getViewport({ scale: 1 });
            const canvas = await renderPaginaCanvas(pg, d);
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
            ocultadas.push(i);
          }
          out.setProducer('PrivaDocPDF'); out.setCreator('PrivaDocPDF');
          const saida = await out.save();

          // Double-check the result: redacted pages must carry no text, and
          // the last searched term should not remain anywhere.
          prog.set(0.98, t('rd.conferindo'));
          const tarefa = carregarPdfjs(saida.slice());
          const ver = await tarefa.promise;
          let textoNasOcultas = 0, restantes = 0;
          for (let i = 0; i < ver.numPages; i++) {
            const pg = await ver.getPage(i + 1);
            const txt = (await pg.getTextContent()).items.map((it) => it.str).join(' ');
            if (ocultadas.includes(i) && txt.trim()) textoNasOcultas++;
            if (ultimaBusca && ultimaBusca.re().test(txt)) restantes++;
            pg.cleanup();
          }
          tarefa.destroy();
          prog.set(1, t('proc.concluido'));
          const nome = `${nomeBase(file.name)}_${t('suf.ocultado')}.pdf`;
          res.sucesso(nome, baixar(saida, nome));
          if (!textoNasOcultas) res.info('✔ ' + t('rd.ok', { n: ocultadas.length }));
          if (restantes) res.erro(t('rd.resta', { termo: ultimaBusca.termo, n: restantes }));
        } catch (e) {
          console.error(e); res.erro(e.message || String(e)); prog.set(1, t('of.falha'));
        }
        btn.disabled = false;
      };

      area.append(
        el('section', { class: 'cartao' }, [
          el('h2', {}, [num(2), t('rd.marcar')]),
          el('p', { class: 'dica', text: t('rd.dica') }),
          el('div', { class: 'grade' }, [campo(t('rd.tipo'), tipo), campoTermo]),
          el('div', { class: 'rd-barra' }, [btnBuscar]), infoBusca,
          visor.elemento,
        ]),
        el('section', { class: 'cartao' }, [
          el('h2', {}, [num(3), t('rd.salvar')]),
          el('p', { class: 'aviso-legal', text: t('rd.aviso') }),
          el('div', { class: 'grade' }, [campo(t('rd.qualidade'), dpi)]),
          btn, prog.elemento, res.elemento,
        ]),
      );
      visor.ir(0);
    }
    return cont;
  },
};

// Bounding box (normalized, in the rotated page) of chars [ini, ini+len) of a text item.
// Glyph offsets are measured with a canvas font close to the PDF one (proportional,
// not by char count), then padded generously: in redaction, covering a little too
// much is fine, leaving a sliver uncovered is not.
const medidor = document.createElement('canvas').getContext('2d');
function caixaDoTexto(it, ini, len, vp, familia) {
  const tr = it.transform;
  const comp = Math.hypot(tr[0], tr[1]) || 1;
  const ux = tr[0] / comp, uy = tr[1] / comp;   // baseline direction (user space)
  const vx = tr[2], vy = tr[3];                 // "up" vector, length = font size
  const fs = Math.hypot(vx, vy) || comp;
  medidor.font = `100px ${familia || 'sans-serif'}`;
  const total = medidor.measureText(it.str).width || 1;
  const larg = it.width || fs * it.str.length * 0.55;
  const a = larg * medidor.measureText(it.str.slice(0, ini)).width / total;
  const b = larg * medidor.measureText(it.str.slice(0, ini + len)).width / total;
  const padX = fs * 0.3;
  const base = [tr[4], tr[5]];
  const cantos = [];
  for (const s of [a - padX, b + padX]) {
    for (const k of [-0.3, 1.05]) cantos.push(aplicar(vp.transform, base[0] + ux * s + vx * k, base[1] + uy * s + vy * k));
  }
  const xs = cantos.map((c) => c[0]), ys = cantos.map((c) => c[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x: clamp(x0 / vp.width, 0, 1), y: clamp(y0 / vp.height, 0, 1), w: clamp((x1 - x0) / vp.width, 0, 1), h: clamp((y1 - y0) / vp.height, 0, 1) };
}

// =======================================================================
// Sign: draw / type / upload a signature and stamp it on the pages.
// This is a visual (simple electronic) signature, not a certified one.
// =======================================================================
const FONTES = {
  f1: 'italic 120px "Segoe Script", "Brush Script MT", "Lucida Handwriting", "URW Chancery L", cursive',
  f2: 'italic 120px Georgia, "Times New Roman", serif',
  f3: '600 110px system-ui, "Segoe UI", sans-serif',
};
const CORES = { preto: '#111827', azul: '#1d3fa8' };

function tingir(canvas, hex) {
  const ctx = canvas.getContext('2d');
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3]) { d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; }
  ctx.putImageData(d, 0, 0);
}
// Crop a canvas to its non-transparent pixels (with a small margin). null if empty.
function aparar(canvas) {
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

const assinar = {
  id: 'assinar', grupo: 'Seguranca', nome: 'Assinar PDF',
  resumo: 'Desenhe, digite ou envie sua assinatura e posicione nas páginas.',
  icone: ic('<path d="M3 17c3-1 4-6 6-6s1 5 3 5 3-3 4-3 1 2 2 2h3"/><path d="M3 21h18"/>'),
  montar() {
    const cont = el('div', { class: 'oficina' });
    const seletor = seletorArquivos({ multiple: false, titulo: t('as.sel_t'), sub: t('sel.clique_curto') });
    const area = el('div');
    cont.append(
      guiaValidade(),
      el('section', { class: 'cartao' }, [el('h2', {}, [num(1), t('as.escolha')]), seletor.elemento]),
      area,
    );
    seletor.aoMudar = (arqs) => { if (arqs.length) abrir(arqs[0]); else area.innerHTML = ''; };

    async function abrir(file) {
      area.innerHTML = '';
      const bytes = await bytesDe(file);
      const doc = await abrirPdfOuAvisar(area, bytes);
      if (!doc) return;

      let assin = null;          // { url, bytes, aspect }
      let modo = 'desenhar';
      const colocadas = [];      // { page, x, y, w } normalized; h derives from aspect
      let larguraPadrao = 0.28;

      // ---- 2. create the signature ----
      const cor = selecao([['preto', t('as.preto')], ['azul', t('as.azul')]], 'azul');
      const hexCor = () => CORES[cor.value];
      const pad = el('canvas', { class: 'ass-pad', width: 900, height: 300 });
      const pctx = pad.getContext('2d');
      let temTraco = false, desenhando = false, ultimo = null;
      const ponto = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault(); capturar(pad, e);
        desenhando = true; ultimo = ponto(e);
        pctx.fillStyle = hexCor(); pctx.beginPath(); pctx.arc(ultimo[0], ultimo[1], 2.6, 0, Math.PI * 2); pctx.fill();
        temTraco = true;
      });
      pad.addEventListener('pointermove', (e) => {
        if (!desenhando) return;
        const p = ponto(e);
        Object.assign(pctx, { strokeStyle: hexCor(), lineWidth: 5.2, lineCap: 'round', lineJoin: 'round' });
        pctx.beginPath(); pctx.moveTo(ultimo[0], ultimo[1]); pctx.lineTo(p[0], p[1]); pctx.stroke();
        ultimo = p;
      });
      const fimTraco = () => { if (desenhando) { desenhando = false; atualizar(); } };
      pad.addEventListener('pointerup', fimTraco); pad.addEventListener('pointercancel', fimTraco);
      const btnLimparPad = el('button', { type: 'button', class: 'btn fantasma', text: t('as.limpar'), onclick: () => { pctx.clearRect(0, 0, pad.width, pad.height); temTraco = false; atualizar(); } });

      const nome = entrada({ placeholder: t('as.nome_ph'), oninput: () => atualizar() });
      const estilo = selecao([['f1', t('as.f1')], ['f2', t('as.f2')], ['f3', t('as.f3')]], 'f1');
      estilo.addEventListener('change', () => atualizar());

      let bitmap = null;
      const fundo = el('input', { type: 'checkbox', checked: true, onchange: () => atualizar() });
      const inputImg = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, onchange: async (e) => {
        const f = e.target.files[0]; e.target.value = '';
        if (!f) return;
        try { bitmap = await createImageBitmap(f); } catch { bitmap = null; }
        atualizar();
      } });
      const btnImg = el('button', { type: 'button', class: 'btn fantasma', text: t('as.img_btn'), onclick: () => inputImg.click() });

      cor.addEventListener('change', () => { if (temTraco) tingir(pad, hexCor()); atualizar(); });

      function fonteTexto() {
        const s = nome.value.trim(); if (!s) return null;
        const c = el('canvas', { width: 10, height: 10 });
        const ctx = c.getContext('2d');
        ctx.font = FONTES[estilo.value];
        const w = Math.ceil(ctx.measureText(s).width) + 60;
        c.width = Math.min(4000, w); c.height = 220;
        ctx.font = FONTES[estilo.value]; ctx.fillStyle = hexCor(); ctx.textBaseline = 'middle';
        ctx.fillText(s, 30, 115);
        return c;
      }
      function fonteImagem() {
        if (!bitmap) return null;
        const s = Math.min(1, 1200 / bitmap.width);
        const c = el('canvas', { width: Math.round(bitmap.width * s), height: Math.round(bitmap.height * s) });
        const ctx = c.getContext('2d');
        ctx.drawImage(bitmap, 0, 0, c.width, c.height);
        if (fundo.checked) {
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
      const previa = el('img', { class: 'ass-previa', alt: t('as.previa'), hidden: true });
      const statusAss = el('p', { class: 'dica', 'aria-live': 'polite' });
      let geracao = 0;
      async function atualizar() {
        const minha = ++geracao;
        const src = modo === 'desenhar' ? (temTraco ? pad : null) : modo === 'digitar' ? fonteTexto() : fonteImagem();
        const c = src && aparar(src);
        if (!c) { assin = null; } else {
          const b = await canvasBytes(c, 'image/png');
          if (minha !== geracao) return;
          assin = { url: c.toDataURL('image/png'), bytes: b, aspect: c.width / c.height };
        }
        previa.hidden = !assin; if (assin) previa.src = assin.url;
        statusAss.textContent = assin ? t('as.pronta') : t('as.vazia');
        visor.repintar();
      }

      const painel = {
        desenhar: el('div', { class: 'ass-painel' }, [el('p', { class: 'dica', text: t('as.desenhe') }), pad, el('div', { class: 'rd-barra' }, [btnLimparPad])]),
        digitar: el('div', { class: 'ass-painel', hidden: true }, [el('div', { class: 'grade' }, [campo(t('as.nome'), nome), campo(t('as.fonte'), estilo)])]),
        imagem: el('div', { class: 'ass-painel', hidden: true }, [
          el('div', { class: 'rd-barra' }, [btnImg, inputImg]),
          el('label', { class: 'check larga' }, [fundo, el('span', {}, [el('b', { text: t('as.fundo') })])]),
        ]),
      };
      const abas = el('div', { class: 'abas', role: 'group' }, ['desenhar', 'digitar', 'imagem'].map((m) => el('button', {
        type: 'button', class: 'aba', 'aria-pressed': String(m === modo), text: t('as.' + m),
        onclick: (e) => {
          modo = m;
          for (const b of abas.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
          for (const [k, p] of Object.entries(painel)) p.hidden = k !== m;
          atualizar();
        },
      })));

      // ---- 3. place on the pages ----
      const comData = el('input', { type: 'checkbox', onchange: () => visor.repintar() });
      const hoje = () => new Date().toLocaleDateString({ en: 'en-US', es: 'es-ES' }[idioma()] || 'pt-BR');
      const contador = el('span', { class: 'dica' });

      const visor = visorPaginas(doc, (i, camada, vp) => {
        camada.innerHTML = '';
        contador.textContent = t('as.total', { n: colocadas.length });
        if (!assin) return;
        for (const pl of colocadas.filter((p) => p.page === i)) camada.appendChild(elementoColocada(pl, vp));
      });
      function alturaNorm(pl, vp) { return (pl.w * vp.width / assin.aspect) / vp.height; }
      function elementoColocada(pl, vp) {
        const box = el('div', { class: 'as-colocada' }, [
          el('img', { src: assin.url, alt: '' }),
          comData.checked ? el('span', { class: 'as-data', text: hoje() }) : null,
          el('span', { class: 'as-alca', title: t('as.redim') }),
          el('button', { type: 'button', class: 'as-x', html: '×', title: t('as.remover'), 'aria-label': t('as.remover'), onclick: () => { colocadas.splice(colocadas.indexOf(pl), 1); visor.repintar(); } }),
        ]);
        const posicionar = () => Object.assign(box.style, { left: pl.x * 100 + '%', top: pl.y * 100 + '%', width: pl.w * 100 + '%', height: alturaNorm(pl, vp) * 100 + '%' });
        posicionar();
        let arr = null;
        box.addEventListener('pointerdown', (e) => {
          if (e.target.classList.contains('as-x')) return;
          e.preventDefault(); e.stopPropagation(); capturar(box, e);
          const r = visor.camada.getBoundingClientRect();
          arr = { redim: e.target.classList.contains('as-alca'), x: e.clientX, y: e.clientY, px: pl.x, py: pl.y, pw: pl.w, rw: r.width, rh: r.height };
        });
        box.addEventListener('pointermove', (e) => {
          if (!arr) return;
          const dx = (e.clientX - arr.x) / arr.rw, dy = (e.clientY - arr.y) / arr.rh;
          if (arr.redim) { pl.w = clamp(arr.pw + dx, 0.04, 1 - pl.x); larguraPadrao = pl.w; }
          else { pl.x = clamp(arr.px + dx, 0, 1 - pl.w); pl.y = clamp(arr.py + dy, 0, Math.max(0, 1 - alturaNorm(pl, vp))); }
          posicionar();
        });
        const fim = () => { arr = null; };
        box.addEventListener('pointerup', fim); box.addEventListener('pointercancel', fim);
        return box;
      }
      visor.camada.addEventListener('pointerdown', async (e) => {
        if (e.target !== visor.camada) return;
        if (!assin) { statusAss.textContent = t('as.vazia'); return; }
        const r = visor.camada.getBoundingClientRect();
        const vp = await visor.viewport(visor.atual);
        const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
        const pl = { page: visor.atual, w: larguraPadrao, x: 0, y: 0 };
        const h = alturaNorm(pl, vp);
        pl.x = clamp(fx - pl.w / 2, 0, 1 - pl.w); pl.y = clamp(fy - h / 2, 0, Math.max(0, 1 - h));
        colocadas.push(pl); visor.repintar();
      });
      const btnRepetir = el('button', { type: 'button', class: 'btn fantasma', text: t('as.repetir'), onclick: () => {
        const base = [...colocadas].reverse().find((p) => p.page === visor.atual) || colocadas[colocadas.length - 1];
        if (!base) { statusAss.textContent = t('as.nenhuma'); return; }
        for (let i = 0; i < doc.numPages; i++) {
          if (!colocadas.some((p) => p.page === i && Math.abs(p.x - base.x) < 0.01 && Math.abs(p.y - base.y) < 0.01)) colocadas.push({ ...base, page: i });
        }
        visor.repintar();
      } });
      visor.barra.append(btnRepetir, contador);

      // ---- 4. save ----
      const res = painelResultados();
      const btn = el('button', { class: 'btn primario grande', text: t('as.aplicar') });
      btn.onclick = async () => {
        res.limpar();
        if (!assin) { res.erro(t('as.vazia')); return; }
        if (!colocadas.length) { res.erro(t('as.nenhuma')); return; }
        btn.disabled = true;
        try {
          const out = await carregarPdfLib(bytes);
          const png = await out.embedPng(assin.bytes);
          const fonte = comData.checked ? await out.embedFont(StandardFonts.Helvetica) : null;
          const data = hoje();
          for (const pl of colocadas) {
            const page = out.getPage(pl.page);
            const vp = await visor.viewport(pl.page);
            // Work in the rotated (displayed) page, then map back to PDF user space:
            // the image's displayed bottom-left becomes the anchor, and rotating by the
            // page's /Rotate keeps the signature upright on screen.
            const vw = pl.w * vp.width, vh = vw / assin.aspect;
            const vx = pl.x * vp.width, vy = pl.y * vp.height;
            const [px, py] = vp.convertToPdfPoint(vx, vy + vh);
            const rot = degrees(((vp.rotation % 360) + 360) % 360);
            page.drawImage(png, { x: px, y: py, width: vw, height: vh, rotate: rot });
            if (fonte) {
              const size = clamp(vh * 0.22, 7, 14);
              const [tx, ty] = vp.convertToPdfPoint(vx, vy + vh + size * 1.15);
              page.drawText(data, { x: tx, y: ty, size, font: fonte, color: rgb(0.1, 0.1, 0.12), rotate: rot });
            }
          }
          const nomeArq = `${nomeBase(file.name)}_${t('suf.assinado')}.pdf`;
          res.sucesso(nomeArq, baixar(await out.save(), nomeArq));
        } catch (e) { console.error(e); res.erro(e.message || String(e)); }
        btn.disabled = false;
      };

      area.append(
        el('section', { class: 'cartao' }, [
          el('h2', {}, [num(2), t('as.criar')]),
          abas, painel.desenhar, painel.digitar, painel.imagem,
          el('div', { class: 'grade' }, [campo(t('as.cor'), cor)]),
          el('div', { class: 'rd-barra' }, [previa, statusAss]),
        ]),
        el('section', { class: 'cartao' }, [
          el('h2', {}, [num(3), t('as.posicionar')]),
          el('p', { class: 'dica', text: t('as.dica_pos') }),
          el('label', { class: 'check larga' }, [comData, el('span', {}, [el('b', { text: t('as.data') })])]),
          visor.elemento,
        ]),
        el('section', { class: 'cartao' }, [el('h2', {}, [num(4), t('as.salvar')]), btn, res.elemento]),
      );
      statusAss.textContent = t('as.vazia');
      visor.ir(0);
    }
    return cont;
  },
};

// =======================================================================
// Password protect / Unlock — @cantoo/pdf-lib (vendored, pinned, audited),
// loaded on demand only by these two tools. AES-256 by default.
// =======================================================================
let libCripto = null;
const cripto = () => (libCripto ||= import('../lib/cantoo-pdf-lib/pdf-lib.esm.min.js'));
const senhaAleatoria = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');

function campoSenha(rotulo, ajuda) {
  const input = el('input', { type: 'password', autocomplete: 'new-password', spellcheck: 'false' });
  const ver = el('button', { type: 'button', class: 'btn fantasma senha-ver', text: t('pw.mostrar'), onclick: () => {
    const oculto = input.type === 'password';
    input.type = oculto ? 'text' : 'password'; ver.textContent = oculto ? t('pw.ocultar') : t('pw.mostrar');
  } });
  return { input, elemento: campo(rotulo, el('div', { class: 'senha-linha' }, [input, ver]), ajuda) };
}
const checkSimples = (rotulo) => {
  const input = el('input', { type: 'checkbox' });
  return { input, elemento: el('label', { class: 'check larga' }, [input, el('span', {}, [el('b', { text: rotulo })])]) };
};

const protegerSenha = {
  id: 'proteger', grupo: 'Seguranca', nome: 'Proteger com senha',
  resumo: 'Criptografa o PDF (AES-256): só abre com a senha.',
  icone: ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/>'),
  montar() {
    const seletor = seletorArquivos({ titulo: t('sel.arraste_pdfs'), sub: t('sel.clique_curto') });
    const s1 = campoSenha(t('pw.senha'), t('pw.dica_forca'));
    const s2 = campoSenha(t('pw.confirmar'));
    const impr = checkSimples(t('pw.r_impr'));
    const copia = checkSimples(t('pw.r_copia'));
    const edicao = checkSimples(t('pw.r_edicao'));
    const dono = campoSenha(t('pw.dono'), t('pw.dono_ajuda'));
    const prog = painelProgresso();
    const res = painelResultados();
    const btn = el('button', { class: 'btn primario grande', text: t('pw.acao') });
    btn.onclick = async () => {
      res.limpar();
      const senha = s1.input.value;
      if (!seletor.arquivos.length) { res.erro(t('pw.sem_arquivo')); return; }
      if (senha.length < 4) { res.erro(t('pw.curta')); s1.input.focus(); return; }
      if (senha !== s2.input.value) { res.erro(t('pw.diferentes')); s2.input.focus(); return; }
      btn.disabled = true;
      try {
        const { PDFDocument: Doc } = await cripto();
        const arqs = [...seletor.arquivos];
        for (let a = 0; a < arqs.length; a++) {
          prog.set(a / arqs.length, `${arqs[a].name}…`);
          try {
            const doc = await Doc.load(await bytesDe(arqs[a]), { ignoreEncryption: true, updateMetadata: false });
            if (doc.isEncrypted) { res.erro(t('pw.ja_protegido', { nome: arqs[a].name })); continue; }
            doc.encrypt({
              userPassword: senha,
              ownerPassword: dono.input.value || senhaAleatoria(),
              permissions: {
                printing: impr.input.checked ? false : 'highResolution',
                copying: !copia.input.checked,
                contentAccessibility: true,
                modifying: !edicao.input.checked,
                annotating: !edicao.input.checked,
                fillingForms: !edicao.input.checked,
                documentAssembly: !edicao.input.checked,
              },
            });
            const nome = `${nomeBase(arqs[a].name)}_${t('suf.protegido')}.pdf`;
            res.sucesso(nome, baixar(await doc.save(), nome));
          } catch (e) { console.error(e); res.erro(`${arqs[a].name}: ${t('err.abrir')}`); }
        }
        prog.set(1, t('proc.concluido'));
      } catch (e) { console.error(e); res.erro(e.message || String(e)); prog.set(1, t('of.falha')); }
      btn.disabled = false;
    };
    const depois = el('section', { class: 'cartao', hidden: true }, [
        el('h2', {}, [num(2), t('pw.defina')]),
        el('div', { class: 'grade' }, [s1.elemento, s2.elemento]),
        el('p', { class: 'aviso-legal', text: t('pw.aviso_guardar') }),
        el('details', { class: 'pw-avancado' }, [
          el('summary', { text: t('pw.restricoes') }),
          el('p', { class: 'dica', text: t('pw.restricoes_dica') }),
          impr.elemento, copia.elemento, edicao.elemento,
          el('div', { class: 'grade' }, [dono.elemento]),
        ]),
        el('div', { class: 'acao' }, [btn, prog.elemento, res.elemento]),
    ]);
    seletor.aoMudar = (arqs) => { if (btn.disabled) return; depois.hidden = !arqs.length; res.limpar(); prog.esconder(); };
    return el('div', { class: 'oficina' }, [
      el('section', { class: 'cartao' }, [el('h2', {}, [num(1), t('of.arquivos')]), seletor.elemento]),
      depois,
    ]);
  },
};

const desbloquear = {
  id: 'desbloquear', grupo: 'Seguranca', nome: 'Desbloquear PDF',
  resumo: 'Remove a senha de abertura de um PDF cuja senha você sabe.',
  icone: ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017.6-1.7"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/>'),
  montar() {
    const seletor = seletorArquivos({ titulo: t('sel.arraste_pdfs'), sub: t('sel.clique_curto') });
    const s = campoSenha(t('pw.senha_atual'));
    s.input.autocomplete = 'current-password';
    const prog = painelProgresso();
    const res = painelResultados();
    const btn = el('button', { class: 'btn primario grande', text: t('dl.acao') });
    btn.onclick = async () => {
      res.limpar();
      if (!seletor.arquivos.length) { res.erro(t('pw.sem_arquivo')); return; }
      if (!s.input.value) { res.erro(t('dl.sem_senha')); s.input.focus(); return; }
      btn.disabled = true;
      try {
        const { PDFDocument: Doc } = await cripto();
        const arqs = [...seletor.arquivos];
        for (let a = 0; a < arqs.length; a++) {
          prog.set(a / arqs.length, `${arqs[a].name}…`);
          const bytes = await bytesDe(arqs[a]);
          let sonda;
          try { sonda = await Doc.load(bytes, { ignoreEncryption: true, updateMetadata: false }); } catch { res.erro(`${arqs[a].name}: ${t('err.abrir')}`); continue; }
          if (!sonda.isEncrypted) { res.info(t('dl.sem_protecao', { nome: arqs[a].name })); continue; }
          // No open password (only usage restrictions): we do not bypass restrictions.
          let semSenhaAbertura = false;
          try { await Doc.load(bytes, { password: '', updateMetadata: false }); semSenhaAbertura = true; } catch { /* needs a password */ }
          if (semSenhaAbertura) { res.info(t('dl.so_restricoes', { nome: arqs[a].name })); continue; }
          let doc;
          try { doc = await Doc.load(bytes, { password: s.input.value, updateMetadata: false }); } catch { res.erro(t('dl.senha_errada', { nome: arqs[a].name })); continue; }
          // Copy the decrypted pages into a fresh, unencrypted document.
          const out = await Doc.create();
          (await out.copyPages(doc, doc.getPageIndices())).forEach((p) => out.addPage(p));
          // Metadata: read through pdf.js (it decrypts the Info strings reliably).
          try {
            const tarefa = pdfjsLib.getDocument({ data: bytes.slice(), password: s.input.value, isEvalSupported: false });
            const { info } = await (await tarefa.promise).getMetadata();
            tarefa.destroy();
            if (info.Title) out.setTitle(info.Title);
            if (info.Author) out.setAuthor(info.Author);
            if (info.Subject) out.setSubject(info.Subject);
            if (info.Keywords) out.setKeywords([info.Keywords]);
          } catch { /* metadata is optional */ }
          const nome = `${nomeBase(arqs[a].name)}_${t('suf.desbloqueado')}.pdf`;
          res.sucesso(nome, baixar(await out.save(), nome));
        }
        prog.set(1, t('proc.concluido'));
      } catch (e) { console.error(e); res.erro(e.message || String(e)); prog.set(1, t('of.falha')); }
      btn.disabled = false;
    };
    const depois = el('section', { class: 'cartao', hidden: true }, [
        el('h2', {}, [num(2), t('dl.informe')]),
        el('div', { class: 'grade' }, [s.elemento]),
        el('p', { class: 'dica', text: t('dl.dica') }),
        el('div', { class: 'acao' }, [btn, prog.elemento, res.elemento]),
    ]);
    seletor.aoMudar = (arqs) => { if (btn.disabled) return; depois.hidden = !arqs.length; res.limpar(); prog.esconder(); };
    return el('div', { class: 'oficina' }, [
      el('section', { class: 'cartao' }, [el('h2', {}, [num(1), t('of.arquivos')]), seletor.elemento]),
      depois,
    ]);
  },
};

registrar({
  pt: {
    'tool.proteger.nome': 'Proteger com senha', 'tool.proteger.resumo': 'Criptografa o PDF (AES-256): só abre com a senha.',
    'tool.desbloquear.nome': 'Desbloquear PDF', 'tool.desbloquear.resumo': 'Remove a senha de abertura de um PDF cuja senha você sabe.',
    'pw.senha': 'Senha para abrir', 'pw.confirmar': 'Confirme a senha', 'pw.mostrar': 'Mostrar', 'pw.ocultar': 'Ocultar',
    'pw.dica_forca': 'Use 8+ caracteres, misturando letras, números e símbolos.',
    'pw.defina': 'Defina a senha',
    'pw.aviso_guardar': 'Guarde bem a senha: sem ela não há como abrir o arquivo — nem nós conseguimos recuperá-la. A senha nunca sai do seu navegador.',
    'pw.restricoes': 'Restrições opcionais (impressão, cópia, edição)',
    'pw.restricoes_dica': 'Leitores de PDF respeitam essas restrições, mas elas são uma proteção fraca. A proteção forte é a senha de abertura.',
    'pw.r_impr': 'Impedir impressão', 'pw.r_copia': 'Impedir cópia de texto e imagens', 'pw.r_edicao': 'Impedir edição (alterar, comentar, montar páginas)',
    'pw.dono': 'Senha de permissões (opcional)', 'pw.dono_ajuda': 'Permite tirar as restrições depois. Se ficar vazia, criamos uma aleatória.',
    'pw.acao': 'Proteger e salvar', 'pw.sem_arquivo': 'Escolha pelo menos um PDF.',
    'pw.curta': 'A senha precisa ter pelo menos 4 caracteres (recomendado: 8 ou mais).', 'pw.diferentes': 'As senhas não conferem.',
    'pw.ja_protegido': '{nome} já está protegido. Desbloqueie antes de definir uma nova senha.',
    'pw.senha_atual': 'Senha atual do PDF', 'dl.informe': 'Informe a senha', 'dl.acao': 'Desbloquear e salvar',
    'dl.sem_senha': 'Digite a senha do PDF.', 'dl.senha_errada': '{nome}: senha incorreta.',
    'dl.sem_protecao': '{nome} não tem senha — nada a fazer.',
    'dl.so_restricoes': '{nome} não tem senha de abertura, só restrições de uso. Esta ferramenta remove apenas senhas que você conhece.',
    'dl.dica': 'Funciona só com a senha correta: não quebramos senhas. O arquivo sai sem criptografia; favoritos e campos de formulário podem não ser mantidos.',
    'suf.protegido': 'protegido', 'suf.desbloqueado': 'desbloqueado',
  },
  en: {
    'tool.proteger.nome': 'Protect with password', 'tool.proteger.resumo': 'Encrypts the PDF (AES-256): it only opens with the password.',
    'tool.desbloquear.nome': 'Unlock PDF', 'tool.desbloquear.resumo': 'Removes the open password of a PDF whose password you know.',
    'pw.senha': 'Password to open', 'pw.confirmar': 'Confirm password', 'pw.mostrar': 'Show', 'pw.ocultar': 'Hide',
    'pw.dica_forca': 'Use 8+ characters, mixing letters, numbers and symbols.',
    'pw.defina': 'Set the password',
    'pw.aviso_guardar': 'Keep the password safe: without it the file cannot be opened — not even we can recover it. The password never leaves your browser.',
    'pw.restricoes': 'Optional restrictions (printing, copying, editing)',
    'pw.restricoes_dica': 'PDF readers honor these restrictions, but they are weak protection. The strong protection is the open password.',
    'pw.r_impr': 'Prevent printing', 'pw.r_copia': 'Prevent copying text and images', 'pw.r_edicao': 'Prevent editing (changes, comments, page assembly)',
    'pw.dono': 'Permissions password (optional)', 'pw.dono_ajuda': 'Lets you lift the restrictions later. If empty, we create a random one.',
    'pw.acao': 'Protect and save', 'pw.sem_arquivo': 'Choose at least one PDF.',
    'pw.curta': 'The password must have at least 4 characters (recommended: 8 or more).', 'pw.diferentes': 'The passwords do not match.',
    'pw.ja_protegido': '{nome} is already protected. Unlock it before setting a new password.',
    'pw.senha_atual': 'Current PDF password', 'dl.informe': 'Enter the password', 'dl.acao': 'Unlock and save',
    'dl.sem_senha': 'Type the PDF password.', 'dl.senha_errada': '{nome}: wrong password.',
    'dl.sem_protecao': '{nome} has no password — nothing to do.',
    'dl.so_restricoes': '{nome} has no open password, only usage restrictions. This tool only removes passwords you know.',
    'dl.dica': 'Works only with the correct password: we do not crack passwords. The file is saved unencrypted; bookmarks and form fields may not be kept.',
    'suf.protegido': 'protected', 'suf.desbloqueado': 'unlocked',
  },
  es: {
    'tool.proteger.nome': 'Proteger con contraseña', 'tool.proteger.resumo': 'Cifra el PDF (AES-256): solo se abre con la contraseña.',
    'tool.desbloquear.nome': 'Desbloquear PDF', 'tool.desbloquear.resumo': 'Quita la contraseña de apertura de un PDF cuya contraseña conoces.',
    'pw.senha': 'Contraseña para abrir', 'pw.confirmar': 'Confirma la contraseña', 'pw.mostrar': 'Mostrar', 'pw.ocultar': 'Ocultar',
    'pw.dica_forca': 'Usa 8+ caracteres, mezclando letras, números y símbolos.',
    'pw.defina': 'Define la contraseña',
    'pw.aviso_guardar': 'Guarda bien la contraseña: sin ella no hay forma de abrir el archivo — ni nosotros podemos recuperarla. La contraseña nunca sale de tu navegador.',
    'pw.restricoes': 'Restricciones opcionales (impresión, copia, edición)',
    'pw.restricoes_dica': 'Los lectores de PDF respetan estas restricciones, pero son una protección débil. La protección fuerte es la contraseña de apertura.',
    'pw.r_impr': 'Impedir impresión', 'pw.r_copia': 'Impedir copiar texto e imágenes', 'pw.r_edicao': 'Impedir edición (cambios, comentarios, montaje de páginas)',
    'pw.dono': 'Contraseña de permisos (opcional)', 'pw.dono_ajuda': 'Permite quitar las restricciones después. Si queda vacía, creamos una aleatoria.',
    'pw.acao': 'Proteger y guardar', 'pw.sem_arquivo': 'Elige al menos un PDF.',
    'pw.curta': 'La contraseña debe tener al menos 4 caracteres (recomendado: 8 o más).', 'pw.diferentes': 'Las contraseñas no coinciden.',
    'pw.ja_protegido': '{nome} ya está protegido. Desbloquéalo antes de definir una nueva contraseña.',
    'pw.senha_atual': 'Contraseña actual del PDF', 'dl.informe': 'Escribe la contraseña', 'dl.acao': 'Desbloquear y guardar',
    'dl.sem_senha': 'Escribe la contraseña del PDF.', 'dl.senha_errada': '{nome}: contraseña incorrecta.',
    'dl.sem_protecao': '{nome} no tiene contraseña: no hay nada que hacer.',
    'dl.so_restricoes': '{nome} no tiene contraseña de apertura, solo restricciones de uso. Esta herramienta solo quita contraseñas que conoces.',
    'dl.dica': 'Solo funciona con la contraseña correcta: no rompemos contraseñas. El archivo se guarda sin cifrado; los marcadores y campos de formulario pueden no conservarse.',
    'suf.protegido': 'protegido', 'suf.desbloqueado': 'desbloqueado',
  },
});

// -----------------------------------------------------------------------
// Strings (pt / en / es)
// -----------------------------------------------------------------------
registrar({
  pt: {
    'grupo.Seguranca': 'Segurança',
    'tool.redigir.nome': 'Ocultar dados (redação)', 'tool.redigir.resumo': 'Apaga de verdade textos e imagens sensíveis (CPF, nomes, valores) — não só cobre.',
    'tool.assinar.nome': 'Assinar PDF', 'tool.assinar.resumo': 'Desenhe, digite ou envie sua assinatura e posicione nas páginas.',
    'sg.pagina': 'Página {n} de {t}', 'sg.ant': 'Página anterior', 'sg.prox': 'Próxima página',
    'sg.nao_abriu': 'Não foi possível abrir este PDF. Se ele tiver senha, desbloqueie-o primeiro.',
    'rd.escolha': 'Escolha o PDF', 'rd.sel_t': 'Arraste o PDF com dados a ocultar',
    'rd.marcar': 'Marque o que deve sumir',
    'rd.dica': 'Arraste sobre a página para cobrir uma área; o × remove a marca. Ou busque um texto/padrão para marcar automaticamente.',
    'rd.tipo': 'Buscar', 'rd.t_texto': 'Texto exato', 'rd.t_email': 'E-mail',
    'rd.termo': 'Texto', 'rd.termo_ph': 'Ex.: João da Silva', 'rd.marcar_btn': 'Marcar ocorrências',
    'rd.achou': '{n} ocorrência(s) marcada(s) em {p} página(s). Confira visualmente antes de salvar.',
    'rd.nada': 'Nada encontrado. Em PDFs escaneados (imagem) não há texto para buscar: rode o OCR antes ou marque à mão.',
    'rd.desfazer': 'Desfazer', 'rd.limpar': 'Limpar tudo', 'rd.total': '{n} área(s) marcada(s)', 'rd.remover': 'Remover marca',
    'rd.salvar': 'Aplicar e salvar', 'rd.qualidade': 'Qualidade das páginas ocultadas',
    'rd.q150': '150 DPI (arquivo menor)', 'rd.q200': '200 DPI (recomendado)', 'rd.q300': '300 DPI (máxima)',
    'rd.aplicar': 'Ocultar e salvar',
    'rd.aviso': 'Como funciona: cada página com marca vira uma imagem com as áreas pintadas de preto — o conteúdo por baixo é apagado de verdade (não dá para copiar nem recuperar). Páginas sem marca ficam intactas. Os metadados do arquivo original não são copiados.',
    'rd.sem_marcas': 'Marque pelo menos uma área antes de salvar.',
    'rd.prog': 'Processando página {n} de {t}…', 'rd.conferindo': 'Conferindo o resultado…',
    'rd.ok': 'Conferido: as {n} página(s) ocultadas não contêm mais texto.',
    'rd.resta': 'Atenção: "{termo}" ainda aparece em {n} página(s). Marque essas ocorrências também.',
    'as.legal_intro': '<b>Assinatura visual</b> (eletrônica simples): serve para acordos informais. Para validade jurídica plena, use uma assinatura digital certificada — e faça todas as edições <b>antes</b>, pois alterar o PDF depois invalida a assinatura certificada.',
    'as.onde': 'Onde a assinatura precisa valer?', 'as.r_br': 'Brasil', 'as.r_pt': 'Portugal', 'as.r_ue': 'União Europeia (outros países)', 'as.r_outro': 'Outro país',
    'as.g_br': 'Use a <a href="{url}" target="_blank" rel="noopener noreferrer">assinatura gov.br</a> (gratuita, precisa de conta gov.br prata ou ouro) ou um certificado ICP-Brasil (e-CPF). Para conferir, use validar.iti.gov.br.',
    'as.g_pt': 'Use a <a href="{url}" target="_blank" rel="noopener noreferrer">assinatura digital com Chave Móvel Digital</a> ou o Cartão de Cidadão (autenticacao.gov.pt): tem a mesma validade de uma assinatura à mão.',
    'as.g_ue': 'Use uma assinatura eletrônica qualificada (eIDAS), de um prestador da <a href="{url}" target="_blank" rel="noopener noreferrer">lista de confiança da UE</a>. Em muitos países, o documento de identidade nacional já permite assinar.',
    'as.g_outro': 'Procure um serviço de assinatura digital certificada reconhecido no seu país (autoridade certificadora local). Em muitos países — por exemplo, nos EUA (lei ESIGN) — assinaturas eletrônicas simples como esta já valem para a maioria dos contratos privados.',
    'as.escolha': 'Escolha o PDF', 'as.sel_t': 'Arraste o PDF a assinar',
    'as.criar': 'Crie sua assinatura', 'as.desenhar': 'Desenhar', 'as.digitar': 'Digitar', 'as.imagem': 'Imagem',
    'as.desenhe': 'Desenhe com o mouse ou o dedo no quadro abaixo.', 'as.limpar': 'Limpar',
    'as.cor': 'Cor', 'as.preto': 'Preto', 'as.azul': 'Azul (caneta)',
    'as.nome': 'Seu nome', 'as.nome_ph': 'Ex.: Maria Souza', 'as.fonte': 'Estilo',
    'as.f1': 'Manuscrita', 'as.f2': 'Clássica', 'as.f3': 'Simples',
    'as.img_btn': 'Escolher imagem da assinatura', 'as.fundo': 'Remover fundo branco',
    'as.previa': 'Prévia da assinatura', 'as.pronta': 'Assinatura pronta. Agora clique na página para posicioná-la.',
    'as.vazia': 'Crie a assinatura primeiro (passo 2).',
    'as.posicionar': 'Posicione nas páginas',
    'as.dica_pos': 'Clique na página para colocar a assinatura. Arraste para mover, use o canto azul para redimensionar e o × para remover.',
    'as.data': 'Adicionar a data abaixo da assinatura', 'as.repetir': 'Repetir em todas as páginas',
    'as.total': '{n} assinatura(s) posicionada(s)', 'as.redim': 'Arraste para redimensionar', 'as.remover': 'Remover',
    'as.nenhuma': 'Coloque a assinatura em pelo menos uma página.',
    'as.salvar': 'Salvar', 'as.aplicar': 'Assinar e salvar',
    'suf.ocultado': 'ocultado', 'suf.assinado': 'assinado',
  },
  en: {
    'grupo.Seguranca': 'Security',
    'tool.redigir.nome': 'Redact PDF', 'tool.redigir.resumo': 'Truly removes sensitive text and images (IDs, names, amounts) — not just covers them.',
    'tool.assinar.nome': 'Sign PDF', 'tool.assinar.resumo': 'Draw, type or upload your signature and place it on the pages.',
    'sg.pagina': 'Page {n} of {t}', 'sg.ant': 'Previous page', 'sg.prox': 'Next page',
    'sg.nao_abriu': 'Could not open this PDF. If it is password-protected, unlock it first.',
    'rd.escolha': 'Choose the PDF', 'rd.sel_t': 'Drag the PDF with data to redact',
    'rd.marcar': 'Mark what must disappear',
    'rd.dica': 'Drag over the page to cover an area; × removes a mark. Or search a text/pattern to mark it automatically.',
    'rd.tipo': 'Search', 'rd.t_texto': 'Exact text', 'rd.t_email': 'Email',
    'rd.termo': 'Text', 'rd.termo_ph': 'e.g. John Smith', 'rd.marcar_btn': 'Mark matches',
    'rd.achou': '{n} match(es) marked on {p} page(s). Check them visually before saving.',
    'rd.nada': 'Nothing found. Scanned PDFs (images) have no text to search: run OCR first or mark by hand.',
    'rd.desfazer': 'Undo', 'rd.limpar': 'Clear all', 'rd.total': '{n} area(s) marked', 'rd.remover': 'Remove mark',
    'rd.salvar': 'Apply and save', 'rd.qualidade': 'Quality of redacted pages',
    'rd.q150': '150 DPI (smaller file)', 'rd.q200': '200 DPI (recommended)', 'rd.q300': '300 DPI (maximum)',
    'rd.aplicar': 'Redact and save',
    'rd.aviso': 'How it works: each marked page becomes an image with the areas painted black — the content underneath is really erased (it cannot be copied or recovered). Unmarked pages stay intact. The original file metadata is not copied.',
    'rd.sem_marcas': 'Mark at least one area before saving.',
    'rd.prog': 'Processing page {n} of {t}…', 'rd.conferindo': 'Checking the result…',
    'rd.ok': 'Checked: the {n} redacted page(s) no longer contain text.',
    'rd.resta': 'Warning: "{termo}" still appears on {n} page(s). Mark those matches too.',
    'as.legal_intro': '<b>Visual signature</b> (simple electronic signature): fine for informal agreements. For full legal validity, use a certified digital signature — and make all edits <b>first</b>: changing the PDF afterwards invalidates a certified signature.',
    'as.onde': 'Where must the signature be valid?', 'as.r_br': 'Brazil', 'as.r_pt': 'Portugal', 'as.r_ue': 'European Union (other countries)', 'as.r_outro': 'Another country',
    'as.g_br': 'Use the <a href="{url}" target="_blank" rel="noopener noreferrer">gov.br signature</a> (free, needs a silver or gold gov.br account) or an ICP-Brasil certificate (e-CPF). To check it, use validar.iti.gov.br.',
    'as.g_pt': 'Use the <a href="{url}" target="_blank" rel="noopener noreferrer">Chave Móvel Digital digital signature</a> or the Citizen Card (autenticacao.gov.pt): it has the same validity as a handwritten signature.',
    'as.g_ue': 'Use a qualified electronic signature (eIDAS) from a provider on the <a href="{url}" target="_blank" rel="noopener noreferrer">EU trusted lists</a>. In many countries your national ID card can already sign.',
    'as.g_outro': 'Look for a certified digital signature service recognized in your country (local certificate authority). In many countries — e.g. the US (ESIGN Act) — simple electronic signatures like this one are already valid for most private contracts.',
    'as.escolha': 'Choose the PDF', 'as.sel_t': 'Drag the PDF to sign',
    'as.criar': 'Create your signature', 'as.desenhar': 'Draw', 'as.digitar': 'Type', 'as.imagem': 'Image',
    'as.desenhe': 'Draw with the mouse or your finger in the box below.', 'as.limpar': 'Clear',
    'as.cor': 'Color', 'as.preto': 'Black', 'as.azul': 'Blue (pen)',
    'as.nome': 'Your name', 'as.nome_ph': 'e.g. Mary Smith', 'as.fonte': 'Style',
    'as.f1': 'Handwritten', 'as.f2': 'Classic', 'as.f3': 'Plain',
    'as.img_btn': 'Choose signature image', 'as.fundo': 'Remove white background',
    'as.previa': 'Signature preview', 'as.pronta': 'Signature ready. Now click the page to place it.',
    'as.vazia': 'Create the signature first (step 2).',
    'as.posicionar': 'Place it on the pages',
    'as.dica_pos': 'Click the page to place the signature. Drag to move, use the blue corner to resize and × to remove.',
    'as.data': 'Add the date below the signature', 'as.repetir': 'Repeat on every page',
    'as.total': '{n} signature(s) placed', 'as.redim': 'Drag to resize', 'as.remover': 'Remove',
    'as.nenhuma': 'Place the signature on at least one page.',
    'as.salvar': 'Save', 'as.aplicar': 'Sign and save',
    'suf.ocultado': 'redacted', 'suf.assinado': 'signed',
  },
  es: {
    'grupo.Seguranca': 'Seguridad',
    'tool.redigir.nome': 'Ocultar datos (redacción)', 'tool.redigir.resumo': 'Elimina de verdad textos e imágenes sensibles (documentos, nombres, importes): no solo los tapa.',
    'tool.assinar.nome': 'Firmar PDF', 'tool.assinar.resumo': 'Dibuja, escribe o sube tu firma y colócala en las páginas.',
    'sg.pagina': 'Página {n} de {t}', 'sg.ant': 'Página anterior', 'sg.prox': 'Página siguiente',
    'sg.nao_abriu': 'No se pudo abrir este PDF. Si tiene contraseña, desbloquéalo primero.',
    'rd.escolha': 'Elige el PDF', 'rd.sel_t': 'Arrastra el PDF con datos a ocultar',
    'rd.marcar': 'Marca lo que debe desaparecer',
    'rd.dica': 'Arrastra sobre la página para cubrir un área; la × quita la marca. O busca un texto/patrón para marcarlo automáticamente.',
    'rd.tipo': 'Buscar', 'rd.t_texto': 'Texto exacto', 'rd.t_email': 'Correo',
    'rd.termo': 'Texto', 'rd.termo_ph': 'Ej.: Juan Pérez', 'rd.marcar_btn': 'Marcar coincidencias',
    'rd.achou': '{n} coincidencia(s) marcada(s) en {p} página(s). Revísalas antes de guardar.',
    'rd.nada': 'No se encontró nada. Los PDF escaneados (imagen) no tienen texto: aplica OCR antes o marca a mano.',
    'rd.desfazer': 'Deshacer', 'rd.limpar': 'Borrar todo', 'rd.total': '{n} área(s) marcada(s)', 'rd.remover': 'Quitar marca',
    'rd.salvar': 'Aplicar y guardar', 'rd.qualidade': 'Calidad de las páginas ocultadas',
    'rd.q150': '150 DPI (archivo menor)', 'rd.q200': '200 DPI (recomendado)', 'rd.q300': '300 DPI (máxima)',
    'rd.aplicar': 'Ocultar y guardar',
    'rd.aviso': 'Cómo funciona: cada página marcada se convierte en una imagen con las áreas pintadas de negro: el contenido de debajo se borra de verdad (no se puede copiar ni recuperar). Las páginas sin marcas quedan intactas. Los metadatos del archivo original no se copian.',
    'rd.sem_marcas': 'Marca al menos un área antes de guardar.',
    'rd.prog': 'Procesando página {n} de {t}…', 'rd.conferindo': 'Comprobando el resultado…',
    'rd.ok': 'Comprobado: las {n} página(s) ocultadas ya no contienen texto.',
    'rd.resta': 'Atención: "{termo}" todavía aparece en {n} página(s). Márcalas también.',
    'as.legal_intro': '<b>Firma visual</b> (firma electrónica simple): sirve para acuerdos informales. Para plena validez legal, usa una firma digital certificada — y haz todas las ediciones <b>antes</b>: cambiar el PDF después invalida la firma certificada.',
    'as.onde': '¿Dónde debe tener validez la firma?', 'as.r_br': 'Brasil', 'as.r_pt': 'Portugal', 'as.r_ue': 'Unión Europea (otros países)', 'as.r_outro': 'Otro país',
    'as.g_br': 'Usa la <a href="{url}" target="_blank" rel="noopener noreferrer">firma gov.br</a> (gratuita, requiere cuenta gov.br plata u oro) o un certificado ICP-Brasil (e-CPF). Para verificarla, usa validar.iti.gov.br.',
    'as.g_pt': 'Usa la <a href="{url}" target="_blank" rel="noopener noreferrer">firma digital con Chave Móvel Digital</a> o la Tarjeta de Ciudadano (autenticacao.gov.pt): tiene la misma validez que una firma manuscrita.',
    'as.g_ue': 'Usa una firma electrónica cualificada (eIDAS) de un prestador de las <a href="{url}" target="_blank" rel="noopener noreferrer">listas de confianza de la UE</a>. En muchos países el DNI electrónico ya permite firmar (en España, por ejemplo, el DNIe).',
    'as.g_outro': 'Busca un servicio de firma digital certificada reconocido en tu país (autoridad de certificación local). En muchos países — por ejemplo, en EE. UU. (ley ESIGN) — las firmas electrónicas simples como esta ya valen para la mayoría de los contratos privados.',
    'as.escolha': 'Elige el PDF', 'as.sel_t': 'Arrastra el PDF a firmar',
    'as.criar': 'Crea tu firma', 'as.desenhar': 'Dibujar', 'as.digitar': 'Escribir', 'as.imagem': 'Imagen',
    'as.desenhe': 'Dibuja con el ratón o el dedo en el recuadro de abajo.', 'as.limpar': 'Borrar',
    'as.cor': 'Color', 'as.preto': 'Negro', 'as.azul': 'Azul (bolígrafo)',
    'as.nome': 'Tu nombre', 'as.nome_ph': 'Ej.: María Gómez', 'as.fonte': 'Estilo',
    'as.f1': 'Manuscrita', 'as.f2': 'Clásica', 'as.f3': 'Sencilla',
    'as.img_btn': 'Elegir imagen de la firma', 'as.fundo': 'Quitar fondo blanco',
    'as.previa': 'Vista previa de la firma', 'as.pronta': 'Firma lista. Ahora haz clic en la página para colocarla.',
    'as.vazia': 'Crea la firma primero (paso 2).',
    'as.posicionar': 'Colócala en las páginas',
    'as.dica_pos': 'Haz clic en la página para colocar la firma. Arrastra para mover, usa la esquina azul para cambiar el tamaño y la × para quitarla.',
    'as.data': 'Añadir la fecha debajo de la firma', 'as.repetir': 'Repetir en todas las páginas',
    'as.total': '{n} firma(s) colocada(s)', 'as.redim': 'Arrastra para cambiar el tamaño', 'as.remover': 'Quitar',
    'as.nenhuma': 'Coloca la firma en al menos una página.',
    'as.salvar': 'Guardar', 'as.aplicar': 'Firmar y guardar',
    'suf.ocultado': 'ocultado', 'suf.assinado': 'firmado',
  },
});

export const ferramentasSeguranca = [redigir, assinar, protegerSenha, desbloquear];
