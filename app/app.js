// Router + home + sidebar navigation. Everything local, nothing is uploaded.
import { $, el, definirRodapeSucesso, seletorArquivos, seletorNaTela, esquecerSeletor, liberarSaidas, appUrl } from './js/core.js';
import { t, idioma, setIdioma, onMudanca, IDIOMAS } from './js/i18n.js';
import { PAGINAS } from './js/paginas.js';
import { ferramentaOCR } from './js/ocr.js';
import { ferramentas } from './js/tools.js';
import { ferramentasRapidas } from './js/tools2.js';
import { ferramentasSeguranca } from './js/tools3.js';
import { ferramentasDocumento } from './js/tools4.js';
import { compactar } from './js/compactar.js';
import { criarGaveta } from './js/gaveta.js';

const TODAS = [...ferramentasDocumento, compactar, ferramentaOCR, ...ferramentas, ...ferramentasRapidas, ...ferramentasSeguranca];
// Shown first on the home page: the tasks people search for the most.
const DESTAQUES = ['juntar', 'compactar', 'pdf-word', 'imagens-pdf', 'preencher', 'assinar'];
// Offered for a file dropped on the home page, and after a result ("continue with").
const PARA_UM = ['compactar', 'pdf-word', 'assinar', 'preencher', 'organizar', 'dividir', 'proteger', 'redigir'];
const PARA_VARIOS = ['juntar', 'compactar', 'pdf-word', 'proteger', 'marca-dagua', 'numeros'];
const REPO = 'https://github.com/danielofaustino/privadocspdf';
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
const porId = (id) => TODAS.find((f) => f.id === id);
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
// `arquivos` (a list or a function returning it) go along to the tool that opens.
const irPara = (id, arquivos) => (e) => {
  if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const levar = typeof arquivos === 'function' ? arquivos() : arquivos;
  if (id !== rotaId()) history.pushState(null, '', urlDe(id));
  rotear(levar);
  window.scrollTo(0, 0);
  const tit = $('#palco h1'); // screen readers announce the new screen
  if (tit) { tit.tabIndex = -1; tit.focus({ preventScroll: true }); }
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
  const selo = $('.selo-topo');
  if (selo) { selo.replaceChildren(el('span', { class: 'cadeado', html: ESCUDO }), t('ui.selo')); selo.title = t('ui.selo_titulo'); }
  const aviso = $('#aviso-arquivo'); if (aviso) aviso.innerHTML = t('ui.aviso_arquivo');
  $('#idiomas')?.setAttribute('aria-label', t('ui.idioma'));
}

// ---------- Support menu in the header (plain links to the payment pages) ----------
const linkFora = (url, texto, classe) => el('a', { class: classe, href: url, target: '_blank', rel: 'noopener noreferrer', text: texto });
// International first when the UI is not in Portuguese.
const apoiosEmOrdem = () => (idioma() === 'pt' ? ['br', 'intl'] : ['intl', 'br'])
  .map((r) => [r, APOIOS.filter((a) => a.url && a.regiao === r)]).filter(([, lista]) => lista.length);

function construirApoio() {
  const menu = $('#apoio');
  menu.hidden = !apoiosEmOrdem().length;
  menu.open = false;
  menu.replaceChildren(
    el('summary', { class: 'btn', title: t('ui.apoio_t'), 'aria-label': t('ui.apoio_t') }, [el('span', { class: 'cadeado', 'aria-hidden': 'true', html: ICN_CORACAO }), el('span', { class: 'apoio-txt', text: t('ui.apoio_t') })]),
    el('div', { class: 'apoio-menu' }, apoiosEmOrdem().flatMap(([r, lista]) => [
      el('small', { text: t('ui.apoio_' + r) }),
      ...lista.map((a) => linkFora(a.url, a.valor, 'apoio-opt')),
    ])),
  );
}
document.addEventListener('click', (e) => { const m = $('#apoio'); if (m.open && !m.contains(e.target)) m.open = false; });

// ---------- Footer ----------
function construirRodape() {
  const coluna = (titulo, links) => el('div', {}, [el('h2', { text: titulo }), el('ul', {}, links.map((a) => el('li', {}, [a])))]);
  $('.rodape').replaceChildren(el('div', { class: 'conteudo' }, [
    el('div', { class: 'rod-colunas' }, [
      el('div', { class: 'rod-marca' }, [el('b', { text: 'PrivaDocPDF' }), el('p', { text: t('ui.rodape1') })]),
      coluna(t('rod.ferramentas'), DESTAQUES.map((id) => el('a', { href: urlDe(id), onclick: irPara(id), text: nomeDe(porId(id)) }))),
      coluna(t('rod.projeto'), [linkFora(REPO, t('rod.codigo')), linkFora(REPO + '/issues', t('rod.problema')), linkFora(REPO + '/blob/main/CHANGELOG.md', t('rod.novidades'))]),
      coluna(t('rod.apoie'), apoiosEmOrdem().flatMap(([, lista]) => lista.map((a) => linkFora(a.url, a.valor)))),
    ]),
    el('p', { class: 'rod-base' }, [t('ui.autor') + ' ', linkFora('https://github.com/danielofaustino', '@danielofaustino'), ' · ' + t('ui.rodape2')]),
  ]));
}

// Asked only after a file is ready: a quiet line under the result, never a popup.
function aposSucesso(saidas) {
  return el('div', { class: 'apos' }, [continuarCom(saidas), conviteApoio()]);
}
// The saved PDFs go straight to the next tool, without looking for them in Downloads.
function continuarCom(saidas) {
  if (!saidas.length || rotaAtual === 'proteger' || saidas.some((f) => f.type !== 'application/pdf')) return null;
  const ids = (saidas.length > 1 ? PARA_VARIOS : ['compactar', 'assinar', 'proteger', 'pdf-word', 'juntar']).filter((id) => id !== rotaAtual).slice(0, 4);
  return el('div', { class: 'continuar' }, [el('span', { text: t(saidas.length > 1 ? 'res.continuar_n' : 'res.continuar') }), atalhos(ids, saidas)]);
}
const atalhos = (ids, arquivos) => el('div', { class: 'atalhos' }, ids.map((id) =>
  el('a', { class: 'atalho', 'data-grupo': porId(id).grupo, href: urlDe(id), onclick: irPara(id, arquivos) }, [el('span', { class: 'ni-icone', html: porId(id).icone }), nomeDe(porId(id))])));

// `titulo`: what fits the moment (after a result, or at the end of the home page).
function conviteApoio(titulo = t('apoio.tit_resultado')) {
  const regiao = idioma() === 'pt' ? 'br' : 'intl';
  const opcoes = APOIOS.filter((a) => a.url && a.regiao === regiao);
  if (!opcoes.length) return null;
  return el('div', { class: 'convite-apoio' }, [
    el('span', { class: 'convite-icone', 'aria-hidden': 'true', html: ICN_CORACAO }),
    el('div', { class: 'convite-txt' }, [el('b', { text: titulo }), el('p', { text: t('apoio.convite_' + regiao) })]),
    el('div', { class: 'convite-opcoes' }, opcoes.map((a) => linkFora(a.url, a.valor, 'apoio-opt'))),
  ]);
}
definirRodapeSucesso(aposSucesso);

// ---------- Language switcher ----------
function construirIdiomas() {
  const cont = $('#idiomas'); if (!cont) return;
  cont.innerHTML = '';
  for (const lng of IDIOMAS) {
    const b = el('button', {
      type: 'button', title: lng.nome, 'aria-label': lng.nome,
      'aria-pressed': lng.code === idioma() ? 'true' : 'false', onclick: () => setIdioma(lng.code),
    }, [el('span', { class: 'bandeira-caixa', 'aria-hidden': 'true', html: lng.bandeira }), el('span', { class: 'idioma-cod', text: lng.code.toUpperCase() })]);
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

  const addItem = (id, icone, nome, grupoEl, textoBusca) => {
    const a = el('a', { class: 'nav-item', 'data-grupo': porId(id)?.grupo, href: urlDe(id), onclick: irPara(id) }, [
      el('span', { class: 'ni-icone', html: icone }),
      el('span', { class: 'ni-nome', text: nome }),
    ]);
    itensNav.push({ el: a, id, grupoEl, busca: textoBusca || '' });
    return a;
  };

  nav.appendChild(addItem('', ICN_HOME, t('ui.inicio'), null));
  for (const g of GRUPOS) {
    const doGrupo = TODAS.filter((f) => f.grupo === g);
    if (!doGrupo.length) continue;
    const titulo = el('div', { class: 'nav-grupo', text: grupoLabel(g) });
    nav.appendChild(titulo);
    for (const f of doGrupo) nav.appendChild(addItem(f.id, f.icone, nomeDe(f), titulo, textoDeBusca(f)));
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

// "agua" finds "água".
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const textoDeBusca = (f) => semAcento([nomeDe(f), resumoDe(f), f.busca].join(' '));

function filtrar(q) {
  const termo = semAcento(q.trim());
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

const gaveta = criarGaveta({ painel: sidebar, fundo: backdrop, aoMudar: (aberta) => btnMenu.setAttribute('aria-expanded', String(aberta)) });
btnMenu.onclick = () => (gaveta.aberta ? gaveta.fechar() : gaveta.abrir());
backdrop.onclick = gaveta.fechar;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  gaveta.fechar();
  const apoio = $('#apoio');
  if (apoio.open) { apoio.open = false; $('summary', apoio).focus(); }
});

// The line under the header shows only while the page passes beneath it.
const topo = $('.topo');
const marcarRolagem = () => topo.classList.toggle('rolou', window.scrollY > 4);
window.addEventListener('scroll', marcarRolagem, { passive: true });
marcarRolagem();
document.addEventListener('touchstart', () => {}, { passive: true }); // iOS only applies :active with a listener

// ---------- Routes ----------
let rotaAtual = null;
function rotear(arquivos) {
  window.dispatchEvent(new Event('sair-da-ferramenta')); // e.g. turns the camera off
  liberarSaidas();
  esquecerSeletor();
  converterHash();
  rotaAtual = rotaId();
  palco.innerHTML = '';
  gaveta.fechar();
  document.body.classList.toggle('em-ferramenta', !!rotaAtual);
  marcarAtivo(rotaAtual);
  const ferr = porId(rotaAtual);
  if (ferr) abrirFerramenta(ferr); else telaInicial();
  if (arquivos?.length) seletorNaTela()?.adicionar(arquivos);
}

function telaInicial() {
  document.title = 'PrivaDocPDF — ' + t('hero.tit');
  const inicio = heroi();
  const levar = () => inicio.arquivos; // a file already chosen goes along to any tool
  palco.append(
    inicio.elemento,
    el('section', { class: 'conteudo grupo' }, [
      el('h2', { text: t('ui.destaques') }),
      el('div', { class: 'cartoes' }, DESTAQUES.map((id) => cartaoFerramenta(porId(id), levar))),
    ]),
    todasFerramentas(levar),
    confianca(),
    el('section', { class: 'faixa-apoio' }, [el('div', { class: 'conteudo' }, [conviteApoio(t('apoio.tit_inicio'))])]),
  );
}

function heroi() {
  const opcoes = el('div', { class: 'escolha', hidden: true });
  const seletor = seletorArquivos({
    accept: 'application/pdf,.pdf,image/*', titulo: t('home.solte'), sub: t('home.clique'),
    tituloToque: t('home.toque'), subToque: t('home.toque_sub'),
    aoMudar: (arqs) => {
      opcoes.hidden = !arqs.length;
      if (!arqs.length) return;
      const pdfs = arqs.filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf').length;
      const ids = pdfs === 0 ? ['imagens-pdf'] : pdfs > 1 ? [...PARA_VARIOS] : [...PARA_UM];
      if (pdfs && pdfs < arqs.length) ids.push('imagens-pdf');
      opcoes.replaceChildren(el('b', { text: t('home.oque') }), atalhos(ids, () => seletor.arquivos));
    },
  });
  const fato = (texto) => el('li', {}, [el('span', { 'aria-hidden': 'true', html: ICN_CERTO }), texto]);
  return {
    arquivos: seletor.arquivos,
    elemento: el('section', { class: 'hero' }, [el('div', { class: 'conteudo' }, [
      el('div', { class: 'hero-txt' }, [
        el('h1', { text: t('hero.tit') }),
        el('p', { text: t('hero.sub') }),
      ]),
      el('div', { class: 'hero-zona' }, [seletor.elemento, opcoes]),
      el('ul', { class: 'fatos' }, [fato(t('home.f1')), fato(t('home.f2')), fato(t('home.f3'))]),
    ])]),
  };
}

// Every tool once, as a compact index.
function todasFerramentas(levar) {
  const vazio = el('p', { class: 'nav-vazio', text: t('ui.nenhuma'), hidden: true });
  const itens = [];
  const colunas = GRUPOS.map((g) => el('div', { 'data-grupo': g }, [
    el('h3', { text: grupoLabel(g) }),
    el('ul', {}, TODAS.filter((f) => f.grupo === g).map((f) => {
      const li = el('li', {}, [el('a', { class: 'nav-item', href: urlDe(f.id), title: resumoDe(f), onclick: irPara(f.id, levar) }, [el('span', { class: 'ni-icone', html: f.icone }), nomeDe(f)])]);
      itens.push({ li, busca: textoDeBusca(f) });
      return li;
    })),
  ]));
  const busca = el('input', {
    type: 'search', class: 'nav-busca', placeholder: t('ui.buscar'), 'aria-label': t('ui.buscar_aria'),
    oninput: () => {
      const termo = semAcento(busca.value.trim());
      for (const it of itens) it.li.hidden = !it.busca.includes(termo);
      for (const c of colunas) c.hidden = !c.querySelector('li:not([hidden])');
      vazio.hidden = colunas.some((c) => !c.hidden);
    },
  });
  return el('section', { class: 'conteudo grupo' }, [
    el('div', { class: 'grupo-topo' }, [el('h2', { text: t('home.todas') }), busca]),
    el('div', { class: 'indice' }, colunas), vazio,
  ]);
}

function cartaoFerramenta(f, levar) {
  return el('a', { class: 'ferramenta', 'data-grupo': f.grupo, href: urlDe(f.id), onclick: irPara(f.id, levar) }, [
    el('span', { class: 'f-icone', html: f.icone }),
    el('span', { class: 'f-txt' }, [el('b', { text: nomeDe(f) }), el('small', { text: resumoDe(f) })]),
  ]);
}

function abrirFerramenta(f) {
  document.title = `${nomeDe(f)} — PrivaDocPDF`;
  palco.appendChild(el('div', { class: 'cabecalho-ferramenta', 'data-grupo': f.grupo }, [
    el('span', { class: 'f-icone grande', html: f.icone }),
    el('div', {}, [el('h1', { text: nomeDe(f) }), el('p', { class: 'sub', text: resumoDe(f) })]),
  ]));
  palco.appendChild(f.montar());
  palco.appendChild(faixaPrivacidade());
  const espaco = el('div', { class: 'guia-espaco' });
  palco.appendChild(espaco);
  mostrarGuia(f.id, espaco);
}

// The claims, next to the way to check them without trusting us.
function confianca() {
  return el('section', { class: 'confianca' }, [el('div', { class: 'conteudo' }, [
    el('div', {}, [
      el('h2', { text: t('hero.porque') }),
      el('div', { class: 'hero-pontos' }, [
        ponto(ICN_NUVEM, t('hero.p1t'), t('hero.p1')),
        ponto(ICN_RAIO, t('hero.p2t'), t('hero.p2')),
        ponto(ICN_LIXO, t('hero.p3t'), t('hero.p3')),
        ponto(ICN_CODIGO, t('hero.p4t'), t('hero.p4')),
      ]),
    ]),
    el('div', { class: 'conferir' }, [
      el('div', {}, [el('h2', { text: t('conf.tit') }), el('p', { text: t('conf.ver') }), linkFora(REPO, t('conf.codigo'), 'btn fantasma')]),
      el('ol', {}, ['conf.1', 'conf.2', 'conf.3'].map((k) => el('li', { text: t(k) }))),
    ]),
  ])]);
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

const ICN_CERTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICN_CORACAO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0112 7.2a4.2 4.2 0 017.5 2.6C19.5 15.4 12 20 12 20z"/></svg>';

// ---------- A file can be dropped anywhere on the page ----------
// Without this, missing the drop area makes the browser open the PDF and leave the site.
const trazArquivos = (e) => e.dataTransfer?.types?.includes('Files');
const soltando = (sim) => document.body.classList.toggle('soltando', sim);
window.addEventListener('dragover', (e) => { if (trazArquivos(e)) { e.preventDefault(); soltando(true); } });
window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) soltando(false); });
window.addEventListener('drop', (e) => {
  soltando(false);
  if (!trazArquivos(e)) return;
  e.preventDefault();
  if (!e.target.closest?.('.zona')) seletorNaTela()?.adicionar(e.dataTransfer.files); // the area handles its own
});

// ---------- Works offline: fetch ahead the parts that load on first use ----------
// OCR is left out: it is a 7 MB download that most visits do not need.
function adiantar() {
  if (navigator.connection?.saveData) return;
  for (const p of ['lib/pdfjs/pdf.worker.min.mjs', 'lib/cantoo-pdf-lib/pdf-lib.esm.min.js']) fetch(appUrl(p), { priority: 'low' }).catch(() => {});
}
if (document.readyState === 'complete') adiantar(); else window.addEventListener('load', adiantar, { once: true });

// ---------- boot + re-render on language change ----------
aplicarEstaticos();
construirIdiomas();
construirApoio();
construirRodape();
construirBarra();
$('.marca').onclick = irPara('');
// Also fires for old #/t/ links typed in the address bar. Same tool: keep its files.
window.addEventListener('popstate', () => { converterHash(); if (rotaId() !== rotaAtual) rotear(); });
onMudanca(() => {
  const arquivos = [...(seletorNaTela()?.arquivos || [])]; // changing the language keeps the files
  aplicarEstaticos(); construirIdiomas(); construirApoio(); construirRodape(); construirBarra(); rotear(arquivos);
});
rotear();
