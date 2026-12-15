// Núcleo compartilhado — utilidades, carregamento de PDF e componentes de UI.
// Tudo roda no navegador; nenhuma destas funções faz requisição de rede externa.
import * as pdfjsLib from '../lib/pdfjs/pdf.min.mjs';
import { t } from './i18n.js';

const BASE = new URL('../', import.meta.url); // pasta app/
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('lib/pdfjs/pdf.worker.min.mjs', BASE).href;

export { pdfjsLib };
export const PDFLib = window.PDFLib;
export const appUrl = (p) => new URL(p, BASE).href;

// ---------- DOM ----------
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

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

// ---------- Texto / formato ----------
export function fmtTamanho(b) {
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(0) + ' KB';
  return (b / 1024 / 1024).toFixed(1) + ' MB';
}
export const nomeBase = (n) => n.replace(/\.[^.]+$/, '');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** "3-5, 8, 10-" -> [2,3,4,7,9,...] (base 0). Vazio = todas. */
export function interpretarPaginas(texto, total) {
  const txt = (texto || '').trim().toLowerCase();
  if (!txt || txt === 'todas' || txt === 'all') return [...Array(total).keys()];
  const res = new Set();
  for (const parte of txt.split(/[,;\s]+/).filter(Boolean)) {
    const m = parte.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const a = m[1] ? parseInt(m[1], 10) : 1;
      const b = m[2] ? parseInt(m[2], 10) : total;
      if (a < 1 || b < a) throw new Error(t('err.intervalo', { p: parte }));
      for (let i = a; i <= Math.min(b, total); i++) res.add(i - 1);
    } else if (/^\d+$/.test(parte)) {
      const n = parseInt(parte, 10);
      if (n < 1 || n > total) throw new Error(t('err.pagina', { n, total }));
      res.add(n - 1);
    } else throw new Error(t('err.nao_entendi', { p: parte }));
  }
  if (!res.size) throw new Error(t('err.nenhuma_pagina'));
  return [...res].sort((x, y) => x - y);
}

export function rotuloPaginas(idx) {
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

// ---------- Download ----------
export function baixar(bytes, nome, tipo = 'application/pdf') {
  const url = URL.createObjectURL(new Blob([bytes], { type: tipo }));
  const a = el('a', { href: url, download: nome });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return url;
}

// ---------- PDF ----------
export async function bytesDe(file) { return new Uint8Array(await file.arrayBuffer()); }

export async function carregarPdfLib(bytes) {
  try {
    return await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  } catch (e) {
    throw new Error(t('err.abrir'));
  }
}
export function carregarPdfjs(bytes, opcoes = {}) {
  return pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, ...opcoes });
}

export async function renderPaginaCanvas(page, dpi) {
  const vp = page.getViewport({ scale: dpi / 72 });
  const canvas = el('canvas');
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
  return canvas;
}
export function canvasBytes(canvas, tipo = 'image/jpeg', q = 0.85) {
  return new Promise((ok, falha) => canvas.toBlob(async (b) => b ? ok(new Uint8Array(await b.arrayBuffer())) : falha(new Error(t('err.imagem'))), tipo, q));
}

export async function miniaturaDePagina(page, maxLado = 240) {
  const vp1 = page.getViewport({ scale: 1 });
  const escala = maxLado / Math.max(vp1.width, vp1.height);
  const vp = page.getViewport({ scale: escala });
  const canvas = el('canvas');
  canvas.width = Math.max(1, Math.ceil(vp.width));
  canvas.height = Math.max(1, Math.ceil(vp.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
  return { url: canvas.toDataURL('image/png'), w: canvas.width, h: canvas.height };
}

// ---------- Componente: seleção de arquivos ----------
// Main pointer is a finger: the pickers say "tap" instead of "drag"/"click".
const TOQUE = matchMedia('(pointer: coarse)').matches;

function aceita(accept, file) {
  if (!accept || accept === '*') return true;
  const nome = file.name.toLowerCase(), tipo = (file.type || '').toLowerCase();
  return accept.split(',').map((s) => s.trim().toLowerCase()).some((regra) => {
    if (regra.endsWith('/*')) return tipo.startsWith(regra.slice(0, -1));
    if (regra.startsWith('.')) return nome.endsWith(regra);
    return tipo === regra;
  });
}

/**
 * Seletor com arrastar-e-soltar, lista, remover e (opcional) reordenar.
 * Retorna { elemento, arquivos, aoMudar, limpar }.
 */
export function seletorArquivos({
  accept = 'application/pdf,.pdf', multiple = true, reordenar = false,
  titulo = t('sel.arraste'), sub = t('sel.clique'),
  aoMudar,
} = {}) {
  if (TOQUE) {
    titulo = t(accept.startsWith('image/') ? 'sel.toque_imgs' : multiple ? 'sel.toque_pdfs' : 'sel.toque_pdf');
    sub = t(reordenar ? 'sel.toque_ordem' : 'sel.toque_sub');
  }
  const arquivos = [];
  const input = el('input', { type: 'file', accept, multiple, hidden: true, onchange: (e) => { adicionar(e.target.files); e.target.value = ''; } });
  const zona = el('label', { class: 'zona', tabindex: '0' }, [
    input,
    el('span', { class: 'zona-icone', 'aria-hidden': 'true', html: ICONE_SOLTAR }),
    el('span', { class: 'zona-titulo', text: titulo }),
    el('span', { class: 'zona-sub', text: sub }),
  ]);
  zona.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragenter', 'dragover'].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add('arrastando'); }));
  ['dragleave', 'drop'].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.remove('arrastando'); }));
  zona.addEventListener('drop', (e) => adicionar(e.dataTransfer.files));

  const lista = el('ul', { class: 'lista' + (reordenar ? ' ordenavel' : '') });
  const comp = { elemento: el('div', {}, [zona, lista]), arquivos, aoMudar, limpar };

  function adicionar(fl) {
    let ignorados = 0;
    for (const f of fl) { if (aceita(accept, f)) arquivos.push(f); else ignorados++; }
    render(ignorados);
  }
  function limpar() { arquivos.length = 0; render(); }
  function mover(i, d) { const j = i + d; if (j < 0 || j >= arquivos.length) return; [arquivos[i], arquivos[j]] = [arquivos[j], arquivos[i]]; render(); }

  let arrastando = -1;
  function render(ignorados = 0) {
    lista.innerHTML = '';
    arquivos.forEach((f, i) => {
      const controles = [];
      if (reordenar) {
        controles.push(el('span', { class: 'ordem', text: i + 1 }));
      }
      const li = el('li', reordenar ? {
        draggable: 'true',
        ondragstart: () => { arrastando = i; li.classList.add('arrasta'); },
        ondragend: () => { arrastando = -1; li.classList.remove('arrasta'); },
        ondragover: (e) => e.preventDefault(),
        ondrop: (e) => { e.preventDefault(); if (arrastando > -1 && arrastando !== i) { const [m] = arquivos.splice(arrastando, 1); arquivos.splice(i, 0, m); render(); } },
      } : {}, [
        reordenar ? el('span', { class: 'ordem', text: i + 1 }) : null,
        el('span', { class: 'nome', title: f.name, text: f.name }),
        el('span', { class: 'info', text: fmtTamanho(f.size) }),
        reordenar ? el('button', { class: 'mini', title: t('sel.subir'), 'aria-label': t('sel.subir'), onclick: () => mover(i, -1), html: '▲' }) : null,
        reordenar ? el('button', { class: 'mini', title: t('sel.descer'), 'aria-label': t('sel.descer'), onclick: () => mover(i, 1), html: '▼' }) : null,
        el('button', { class: 'remover', title: t('sel.remover'), 'aria-label': t('sel.remover') + ' ' + f.name, onclick: () => { arquivos.splice(i, 1); render(); }, html: '×' }),
      ]);
      lista.appendChild(li);
    });
    if (ignorados) {
      lista.appendChild(el('li', { class: 'aviso-mini', text: t('sel.ignorados', { n: ignorados }) }));
    }
    comp.aoMudar?.(arquivos);
  }

  return comp;
}

const ICONE_SOLTAR = '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 0l-4 4m4-4l4 4"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>';

// ---------- Componente: barra de progresso + resultados ----------
export function painelProgresso() {
  const barra = el('div', { class: 'barra-int' });
  const status = el('p', { class: 'status', 'aria-live': 'polite' });
  const wrap = el('div', { class: 'progresso', hidden: true }, [el('div', { class: 'barra' }, [barra]), status]);
  return {
    elemento: wrap,
    set(frac, texto) { wrap.hidden = false; barra.style.width = Math.round(frac * 100) + '%'; if (texto != null) status.textContent = texto; },
    esconder() { wrap.hidden = true; },
  };
}

// Optional element shown once, below the saved files (set by app.js).
let criarRodape = null;
export function definirRodapeSucesso(fn) { criarRodape = fn; }

export function painelResultados() {
  const box = el('div', { class: 'resultados' });
  let rodape = null;
  return {
    elemento: box,
    limpar() { box.innerHTML = ''; rodape = null; },
    sucesso(nome, url) {
      box.appendChild(el('div', { class: 'resultado' }, [
        el('span', { html: t('res.salvo', { nome: esc(nome) }) }),
        el('a', { href: url, download: nome, text: t('res.baixar') }),
      ]));
      rodape ||= criarRodape?.() || null;
      if (rodape) box.appendChild(rodape); // re-appended, so it stays last
    },
    info(texto) { box.appendChild(el('div', { class: 'resultado' }, [el('span', { text: texto })])); },
    erro(texto) { box.appendChild(el('div', { class: 'resultado falha' }, [el('span', { text: '✖ ' + texto })])); },
  };
}

// ---------- Oficina: layout padrão de uma ferramenta ----------
export function oficina({ seletor, opcoes = [], rotuloAcao, aoExecutar, dica }) {
  const prog = painelProgresso();
  const res = painelResultados();
  const btn = el('button', { class: 'btn primario grande', disabled: true, text: rotuloAcao });

  const corpoOpcoes = opcoes.length ? el('div', { class: 'grade' }, opcoes) : null;

  seletor.aoMudar = (arqs) => { btn.disabled = !arqs.length || btn.dataset.ocupado === '1'; };

  btn.onclick = async () => {
    if (!seletor.arquivos.length || btn.dataset.ocupado === '1') return;
    btn.dataset.ocupado = '1'; btn.disabled = true;
    const txt = btn.textContent; btn.textContent = t('of.processando');
    res.limpar();
    try {
      await aoExecutar({ arquivos: [...seletor.arquivos], prog, res });
    } catch (e) {
      console.error(e);
      res.erro(e.message || String(e));
      prog.set(1, t('of.falha'));
    }
    btn.dataset.ocupado = '0'; btn.textContent = txt; btn.disabled = !seletor.arquivos.length;
  };

  return el('div', { class: 'oficina' }, [
    el('section', { class: 'cartao' }, [el('h2', {}, [passo(1), t('of.arquivos')]), seletor.elemento]),
    corpoOpcoes ? el('section', { class: 'cartao' }, [el('h2', {}, [passo(2), t('of.opcoes')]), corpoOpcoes, dica ? el('p', { class: 'dica', html: dica }) : null]) : null,
    el('section', { class: 'cartao' }, [el('h2', {}, [passo(corpoOpcoes ? 3 : 2), t('of.processar')]), btn, prog.elemento, res.elemento]),
  ]);
}

function passo(n) { return el('span', { class: 'num', text: n }); }

// Campo rotulado (select ou input) para a grade de opções.
export function campo(rotulo, controle, ajuda) {
  return el('label', { class: 'campo' }, [el('span', { text: rotulo }), controle, ajuda ? el('small', { text: ajuda }) : null]);
}
export function selecao(opcoes, valorInicial) {
  const s = el('select', {}, opcoes.map(([v, t]) => el('option', { value: v, selected: v === valorInicial }, [t])));
  return s;
}
export function entrada(props = {}) { return el('input', { type: 'text', autocomplete: 'off', ...props }); }
