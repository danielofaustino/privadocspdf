// Router + home + sidebar navigation. Everything local, nothing is uploaded.
import { $, el, definirRodapeSucesso } from './js/core.js';
import { t, idioma, setIdioma, onMudanca, IDIOMAS } from './js/i18n.js';
import { PAGINAS } from './js/paginas.js';
import { ferramentaOCR } from './js/ocr.js';
import { ferramentas } from './js/tools.js';
import { ferramentasRapidas } from './js/tools2.js';
import { ferramentasSeguranca } from './js/tools3.js';
import { ferramentasDocumento } from './js/tools4.js';
import { compactar } from './js/compactar.js';

const TODAS = [...ferramentasDocumento, compactar, ferramentaOCR, ...ferramentas, ...ferramentasRapidas, ...ferramentasSeguranca];
// Shown first on the home page: the tasks people search for the most.
const DESTAQUES = ['juntar', 'compactar', 'pdf-word', 'imagens-pdf', 'preencher', 'assinar'];
const GRUPOS = ['Converter', 'Organizar', 'Editar', 'Seguranca'];

// Support links (plain external navigations; no backend, no token, no script).
// Brazil: Mercado Pago payment links (Pix/cards). International: GitHub Sponsors.
// Entries with an empty url are ignored. One entry → a direct link; several → a
// popover grouped by region (international first when the UI is not Portuguese).
const APOIOS = [
  { regiao: 'br', valor: 'R$ 10', url: 'https://mpago.la/1hNvcUe' },
  { regiao: 'br', valor: 'R$ 50', url: 'https://mpago.la/1sDxGwL' },
  { regiao: 'br', valor: 'R$ 100', url: 'https://mpago.la/2GC2UMp' },
  { regiao: 'intl', valor: 'GitHub Sponsors', url: 'https://github.com/sponsors/danielofaustino' },
];

// Translated name/summary for a tool (falls back to the tool's own PT strings).
const nomeDe = (f) => t('tool.' + f.id + '.nome') || f.nome;
const resumoDe = (f) => t('tool.' + f.id + '.resumo') || f.resumo;
const grupoLabel = (g) => t('grupo.' + g);

const palco = $('#palco');
const sidebar = $('#sidebar');
const backdrop = $('#backdrop');
const btnMenu = $('#menu');

// Opened straight from disk (file://): browsers block the OCR workers there.
if (location.protocol === 'file:') $('#aviso-arquivo').hidden = false;

// ---------- Addresses: one static page per tool, switched without reloading ----------
const BASE = new URL('./', import.meta.url);
const urlDe = (id) => new URL(id ? PAGINAS[id] + '/' : './', BASE).href;
function rotaId() {
  const pasta = location.pathname.slice(BASE.pathname.length).replace(/index\.html$/, '').replace(/\/$/, '');
  return Object.keys(PAGINAS).find((id) => PAGINAS[id] === pasta) || '';
}
// Link handler. Ctrl/middle click and the like keep the browser's own behavior.
const irPara = (id) => (e) => {
  if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (id !== rotaId()) history.pushState(null, '', urlDe(id));
  rotear();
  window.scrollTo(0, 0);
};
// Links from before the tool pages existed: #/t/<id>
function converterHash() {
  const m = location.hash.match(/^#\/(?:t\/([\w-]+))?$/);
  if (m) history.replaceState(null, '', urlDe(PAGINAS[m[1]] ? m[1] : ''));
}

// ---------- Guides: they live in the tool pages, not in the JavaScript ----------
const guias = new Map(); // id → { titulo, secao }
const lerGuia = (doc) => ({ titulo: doc.title, secao: document.importNode(doc.getElementById('guia'), true) });
if (document.getElementById('guia')) guias.set(rotaId(), lerGuia(document));
async function guiaDe(id) {
  if (!guias.has(id)) {
    const r = await fetch(urlDe(id));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    guias.set(id, lerGuia(new DOMParser().parseFromString(await r.text(), 'text/html')));
  }
  return guias.get(id);
}
async function mostrarGuia(id, espaco) {
  let g;
  try { g = await guiaDe(id); } catch { return; } // offline: the tool works without it
  if (!espaco.isConnected) return; // the user already moved on
  for (const b of g.secao.querySelectorAll('[data-idioma]')) b.hidden = b.dataset.idioma !== idioma();
  espaco.replaceChildren(g.secao);
  if (idioma() === 'pt') document.title = g.titulo; // the page titles are in Portuguese
}

// ---------- Static chrome text (filled per language) ----------
function aplicarEstaticos() {
  btnMenu.setAttribute('aria-label', t('ui.menu'));
  const selo = $('.selo-topo'); if (selo) { selo.textContent = t('ui.selo'); selo.title = t('ui.selo_titulo'); }
  const aviso = $('#aviso-arquivo'); if (aviso) aviso.innerHTML = t('ui.aviso_arquivo');
  const rod = document.querySelectorAll('.rodape span');
  if (rod[0]) rod[0].textContent = t('ui.rodape1');
  if (rod[1]) rod[1].textContent = t('ui.rodape2');
  const autor = document.getElementById('autor'); if (autor) autor.innerHTML = `${t('ui.autor')} <a href="https://github.com/danielofaustino" target="_blank" rel="noopener noreferrer">@danielofaustino</a>`;
  $('#idiomas')?.setAttribute('aria-label', t('ui.idioma'));
}

// ---------- Support button (external Mercado Pago payment link) ----------
function construirApoio() {
  document.getElementById('apoio-wrap')?.remove();
  const tiers = APOIOS.filter((a) => a.url);
  if (!tiers.length) return;
  const cafe = () => el('span', { class: 'cafe', 'aria-hidden': 'true', html: '☕' });
  const txt = () => el('span', { class: 'apoio-txt', text: t('ui.apoio') });

  // Single tier → the button is a direct link.
  if (tiers.length === 1) {
    document.body.appendChild(el('div', { id: 'apoio-wrap', class: 'apoio-wrap' }, [
      el('a', { id: 'apoio', class: 'btn-apoio', href: tiers[0].url, target: '_blank', rel: 'noopener noreferrer', title: t('ui.apoio_t') }, [cafe(), txt()]),
    ]));
    return;
  }

  // Several tiers → the button toggles a popover, grouped by region.
  const ordem = idioma() === 'pt' ? ['br', 'intl'] : ['intl', 'br'];
  const menu = el('div', { class: 'apoio-menu', hidden: true, role: 'menu' },
    ordem.flatMap((r) => {
      const grupo = tiers.filter((ti) => ti.regiao === r);
      if (!grupo.length) return [];
      return [
        el('div', { class: 'apoio-grupo', text: t('ui.apoio_' + r) }),
        ...grupo.map((ti) => el('a', { class: 'apoio-opt' + (r === 'intl' ? ' intl' : ''), role: 'menuitem', href: ti.url, target: '_blank', rel: 'noopener noreferrer' }, [ti.valor])),
      ];
    }));
  const btn = el('button', {
    type: 'button', id: 'apoio', class: 'btn-apoio', title: t('ui.apoio_t'),
    'aria-haspopup': 'true', 'aria-expanded': 'false',
    onclick: () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); },
  }, [cafe(), txt()]);
  document.body.appendChild(el('div', { id: 'apoio-wrap', class: 'apoio-wrap' }, [menu, btn]));

  // Close the popover on an outside click (installed once; reads the live node).
  if (!window.__apoioOutside) {
    window.__apoioOutside = true;
    document.addEventListener('click', (e) => {
      const w = document.getElementById('apoio-wrap'); if (!w) return;
      const m = w.querySelector('.apoio-menu'); const b = w.querySelector('#apoio');
      if (m && !m.hidden && !w.contains(e.target)) { m.hidden = true; b?.setAttribute('aria-expanded', 'false'); }
    });
  }
}

// Asked only after a file is ready: a quiet line under the result, never a popup.
function conviteApoio() {
  const regiao = idioma() === 'pt' ? 'br' : 'intl';
  const opcoes = APOIOS.filter((a) => a.url && a.regiao === regiao);
  if (!opcoes.length) return null;
  return el('div', { class: 'convite-apoio' }, [
    el('span', { text: t('apoio.convite_' + regiao) }),
    el('span', { class: 'convite-opcoes' }, opcoes.map((a) => el('a', { class: 'apoio-opt', href: a.url, target: '_blank', rel: 'noopener noreferrer', text: a.valor }))),
  ]);
}
definirRodapeSucesso(conviteApoio);

// ---------- Language switcher ----------
function construirIdiomas() {
  const cont = $('#idiomas'); if (!cont) return;
  cont.innerHTML = '';
  for (const lng of IDIOMAS) {
    const b = el('button', {
      class: 'bandeira-btn' + (lng.code === idioma() ? ' ativo' : ''),
      type: 'button', title: lng.nome, 'aria-label': lng.nome,
      'aria-pressed': lng.code === idioma() ? 'true' : 'false',
      html: lng.bandeira, onclick: () => setIdioma(lng.code),
    });
    cont.appendChild(b);
  }
}

// ---------- Sidebar ----------
const itensNav = []; // { el, id, grupoEl, busca }
function construirBarra() {
  sidebar.innerHTML = '';
  itensNav.length = 0;
  const busca = el('input', { type: 'search', class: 'nav-busca', placeholder: t('ui.buscar'), 'aria-label': t('ui.buscar_aria'), oninput: () => filtrar(busca.value) });
  const nav = el('nav', { class: 'nav', 'aria-label': 'PDF tools' });

  let i = 0;
  const addItem = (id, icone, nome, grupoEl, textoBusca) => {
    const a = el('a', { class: 'nav-item', href: urlDe(id), style: { '--i': i++ }, onclick: irPara(id) }, [
      el('span', { class: 'ni-icone', html: icone }),
      el('span', { class: 'ni-nome', text: nome }),
    ]);
    itensNav.push({ el: a, id, grupoEl, busca: (textoBusca || nome).toLowerCase() });
    return a;
  };

  nav.appendChild(addItem('', ICN_HOME, t('ui.inicio'), null));
  for (const g of GRUPOS) {
    const doGrupo = TODAS.filter((f) => f.grupo === g);
    if (!doGrupo.length) continue;
    const titulo = el('div', { class: 'nav-grupo', text: grupoLabel(g) });
    nav.appendChild(titulo);
    for (const f of doGrupo) nav.appendChild(addItem(f.id, f.icone, nomeDe(f), titulo, [nomeDe(f), resumoDe(f), f.busca].join(' ')));
  }
  const semResultado = el('p', { class: 'nav-vazio', text: t('ui.nenhuma'), hidden: true });
  nav.appendChild(semResultado);

  sidebar.append(
    el('div', { class: 'nav-topo' }, [busca]),
    nav,
    el('div', { class: 'nav-rodape' }, [el('span', { class: 'cadeado', html: ESCUDO }), el('span', { html: t('ui.rodape_barra') })]),
  );
  sidebar._semResultado = semResultado;
}

function filtrar(q) {
  const termo = q.trim().toLowerCase();
  const gruposVisiveis = new Set();
  let algum = false;
  for (const it of itensNav) {
    if (it.id === '') { it.el.hidden = !!termo; continue; } // "Home" hides during search
    const ok = !termo || it.busca.includes(termo);
    it.el.hidden = !ok;
    if (ok) { algum = true; if (it.grupoEl) gruposVisiveis.add(it.grupoEl); }
  }
  for (const it of itensNav) if (it.grupoEl) it.grupoEl.hidden = termo && !gruposVisiveis.has(it.grupoEl);
  sidebar._semResultado.hidden = !(termo && !algum);
}

function marcarAtivo(id) {
  for (const it of itensNav) it.el.classList.toggle('ativo', it.id === id);
}

function abrirMobile() { sidebar.classList.add('aberta'); backdrop.classList.add('ativo'); btnMenu.setAttribute('aria-expanded', 'true'); }
function fecharMobile() { sidebar.classList.remove('aberta'); backdrop.classList.remove('ativo'); btnMenu.setAttribute('aria-expanded', 'false'); }
btnMenu.onclick = () => (sidebar.classList.contains('aberta') ? fecharMobile() : abrirMobile());
backdrop.onclick = fecharMobile;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMobile(); });

// ---------- Routes ----------
let rotaAtual = null;
function rotear() {
  converterHash();
  rotaAtual = rotaId();
  palco.innerHTML = '';
  fecharMobile();
  document.body.classList.toggle('em-ferramenta', !!rotaAtual);
  marcarAtivo(rotaAtual);
  const ferr = TODAS.find((f) => f.id === rotaAtual);
  if (ferr) return abrirFerramenta(ferr);
  telaInicial();
}

function telaInicial() {
  document.title = 'PrivaDocPDF — ' + t('hero.tit');
  palco.appendChild(hero());
  const secao = (titulo, lista) => palco.appendChild(el('section', { class: 'grupo' }, [
    el('h2', { class: 'grupo-tit', text: titulo }),
    el('div', { class: 'cartoes' }, lista.map(cartaoFerramenta)),
  ]));
  secao(t('ui.destaques'), DESTAQUES.map((id) => TODAS.find((f) => f.id === id)));
  for (const g of GRUPOS) {
    const doGrupo = TODAS.filter((f) => f.grupo === g);
    if (doGrupo.length) secao(grupoLabel(g), doGrupo);
  }
  palco.appendChild(beneficios());
}

function cartaoFerramenta(f) {
  return el('a', { class: 'ferramenta', href: urlDe(f.id), onclick: irPara(f.id) }, [
    el('span', { class: 'f-icone', html: f.icone }),
    el('span', { class: 'f-txt' }, [el('b', { text: nomeDe(f) }), el('small', { text: resumoDe(f) })]),
    el('span', { class: 'f-seta', html: '→' }),
  ]);
}

function abrirFerramenta(f) {
  document.title = `${nomeDe(f)} — PrivaDocPDF`;
  palco.appendChild(el('div', { class: 'cabecalho-ferramenta' }, [
    el('span', { class: 'f-icone grande', html: f.icone }),
    el('div', {}, [el('h1', { text: nomeDe(f) }), el('p', { class: 'sub', text: resumoDe(f) })]),
  ]));
  palco.appendChild(faixaPrivacidade());
  palco.appendChild(f.montar());
  const espaco = el('div', { class: 'guia-espaco' });
  palco.appendChild(espaco);
  mostrarGuia(f.id, espaco);
}

function hero() {
  return el('section', { class: 'hero' }, [
    el('div', { class: 'hero-selo' }, [el('span', { class: 'cadeado', html: ESCUDO }), el('span', { text: t('hero.selo') })]),
    el('h1', { class: 'hero-tit', text: t('hero.tit') }),
    el('p', { class: 'hero-sub', text: t('hero.sub') }),
  ]);
}
function beneficios() {
  return el('section', { class: 'grupo' }, [
    el('h2', { class: 'grupo-tit', text: t('hero.porque') }),
    el('div', { class: 'hero-pontos' }, [
      ponto(ICN_NUVEM, t('hero.p1t'), t('hero.p1')),
      ponto(ICN_RAIO, t('hero.p2t'), t('hero.p2')),
      ponto(ICN_LIXO, t('hero.p3t'), t('hero.p3')),
      ponto(ICN_CODIGO, t('hero.p4t'), t('hero.p4')),
    ]),
  ]);
}
function ponto(icone, titulo, texto) { return el('div', { class: 'hero-ponto' }, [el('span', { class: 'hp-icone', html: icone }), el('div', {}, [el('b', { text: titulo }), el('p', { text: texto })])]); }
function faixaPrivacidade() { return el('div', { class: 'faixa-priv' }, [el('span', { class: 'cadeado', html: ESCUDO }), el('span', { html: t('faixa.priv') })]); }

// ---------- icons ----------
const ESCUDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
const ICN_HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/></svg>';
const ICN_NUVEM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4 4 0 010-8 5 5 0 019.6-1.3A3.5 3.5 0 1117 18z"/><path d="M4 4l16 16" stroke-width="2"/></svg>';
const ICN_RAIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L5 14h6l-1 8 8-12h-6z"/></svg>';
const ICN_LIXO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0l1 13h8l1-13"/></svg>';
const ICN_CODIGO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg>';

// ---------- boot + re-render on language change ----------
aplicarEstaticos();
construirIdiomas();
construirApoio();
construirBarra();
$('.marca').onclick = irPara('');
// Also fires for old #/t/ links typed in the address bar. Same tool: keep its files.
window.addEventListener('popstate', () => { converterHash(); if (rotaId() !== rotaAtual) rotear(); });
onMudanca(() => { aplicarEstaticos(); construirIdiomas(); construirApoio(); construirBarra(); marcarAtivo(rotaId()); rotear(); });
rotear();
