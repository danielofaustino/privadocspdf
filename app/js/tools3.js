// Security tools: Redact (true removal) and Sign (visual signature). All local:
// pdf.js renders and reads text, pdf-lib writes the output. Nothing leaves the browser.
import {
  PDFLib, el, nomeBase, baixar, bytesDe, carregarPdfLib, carregarPdfjs,
  renderPaginaCanvas, canvasBytes, miniaturaDePagina, seletorArquivos, campo, selecao, entrada,
  painelProgresso, painelResultados,
} from './core.js';
import { t, idioma, registrar } from './i18n.js';

const { PDFDocument, degrees, rgb, StandardFonts } = PDFLib;
const GOVBR = 'https://www.gov.br/governodigital/pt-br/identidade/assinatura-eletronica';

function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
function num(n) { return el('span', { class: 'num', text: n }); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const capturar = (alvo, e) => { try { alvo.setPointerCapture(e.pointerId); } catch { /* some pens/browsers refuse; dragging still works */ } };
// Affine helpers (same convention as pdf.js Util.transform / applyTransform).
const aplicar = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// -----------------------------------------------------------------------
// Page viewer: one page at a time, with an overlay layer for marks/signatures.
// Coordinates on the layer are normalized (0..1) in the rendered (rotated) page.
// -----------------------------------------------------------------------
function visorPaginas(doc, aoPintar) {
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

function abrirPdfOuAvisar(area, bytes) {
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
    seletor.aoMudar = (arqs) => { if (arqs.length) abrir(arqs[arqs.length - 1]); };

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
          out.setProducer('PrivaDocsPDF'); out.setCreator('PrivaDocsPDF');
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
      el('p', { class: 'aviso-legal', html: t('as.legal', { url: GOVBR }) }),
      el('section', { class: 'cartao' }, [el('h2', {}, [num(1), t('as.escolha')]), seletor.elemento]),
      area,
    );
    seletor.aoMudar = (arqs) => { if (arqs.length) abrir(arqs[arqs.length - 1]); };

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
    'as.legal': '<b>Assinatura visual</b> (eletrônica simples): boa para acordos informais. Para validade jurídica plena, use a <a href="{url}" target="_blank" rel="noopener noreferrer">assinatura gov.br</a> ou um certificado ICP-Brasil — e faça todas as edições <b>antes</b>, pois alterar o PDF depois invalida a assinatura oficial.',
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
    'as.legal': '<b>Visual signature</b> (simple electronic signature): fine for informal agreements. For full legal validity, use a certified digital signature — in Brazil, the <a href="{url}" target="_blank" rel="noopener noreferrer">gov.br signature</a> or an ICP-Brasil certificate. Make all edits <b>first</b>: changing the PDF afterwards invalidates a certified signature.',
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
    'as.legal': '<b>Firma visual</b> (firma electrónica simple): sirve para acuerdos informales. Para plena validez legal, usa una firma digital certificada (cualificada) — en Brasil, la <a href="{url}" target="_blank" rel="noopener noreferrer">firma gov.br</a> o un certificado ICP-Brasil. Haz todas las ediciones <b>antes</b>: cambiar el PDF después invalida la firma certificada.',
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

export const ferramentasSeguranca = [redigir, assinar];
