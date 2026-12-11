// Roteador + tela inicial + barra lateral de navegação. Tudo local, nada é enviado.
import { $, el } from './js/core.js';
import { ferramentaOCR } from './js/ocr.js';
import { ferramentas } from './js/tools.js';
import { ferramentasRapidas } from './js/tools2.js';

const TODAS = [ferramentaOCR, ...ferramentas, ...ferramentasRapidas];
const GRUPOS = ['Converter', 'Organizar', 'Editar'];

const palco = $('#palco');
const sidebar = $('#sidebar');
const backdrop = $('#backdrop');
const btnMenu = $('#menu');

// Botão "Encerrar" só faz sentido no servidor local (Windows). Na web, some.
const localServidor = location.protocol !== 'file:' && ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
if (localServidor) {
  const b = $('#encerrar'); b.hidden = false;
  b.onclick = async () => { try { await fetch('/__encerrar', { method: 'POST' }); } catch {} document.body.innerHTML = '<main class="encerrado"><h2>Programa encerrado</h2><p>Você já pode fechar esta aba.</p></main>'; };
}
if (location.protocol === 'file:') $('#aviso-arquivo').hidden = false;

function irPara(hash) { if (location.hash === hash) rotear(); else location.hash = hash; }

// ---------- Barra lateral ----------
const itensNav = []; // { el, id, grupoEl, busca }
function construirBarra() {
  const busca = el('input', { type: 'search', class: 'nav-busca', placeholder: 'Buscar ferramenta…', 'aria-label': 'Buscar ferramenta', oninput: () => filtrar(busca.value) });
  const nav = el('nav', { class: 'nav', 'aria-label': 'Ferramentas' });

  let i = 0;
  const addItem = (id, hash, icone, nome, grupoEl) => {
    const a = el('a', { class: 'nav-item', href: hash, style: { '--i': i++ }, onclick: () => fecharMobile() }, [
      el('span', { class: 'ni-icone', html: icone }),
      el('span', { class: 'ni-nome', text: nome }),
    ]);
    itensNav.push({ el: a, id, grupoEl, busca: (nome + ' ' + (grupoEl?._resumo || '')).toLowerCase() });
    return a;
  };

  nav.appendChild(addItem('', '#/', ICN_HOME, 'Início', null));
  for (const g of GRUPOS) {
    const doGrupo = TODAS.filter((f) => f.grupo === g);
    if (!doGrupo.length) continue;
    const titulo = el('div', { class: 'nav-grupo', text: g });
    nav.appendChild(titulo);
    for (const f of doGrupo) {
      nav.appendChild(addItem(f.id, '#/t/' + f.id, f.icone, f.nome, titulo));
      itensNav[itensNav.length - 1].busca = (f.nome + ' ' + f.resumo).toLowerCase();
    }
  }
  const semResultado = el('p', { class: 'nav-vazio', text: 'Nenhuma ferramenta encontrada.', hidden: true });
  nav.appendChild(semResultado);

  sidebar.append(
    el('div', { class: 'nav-topo' }, [busca]),
    nav,
    el('div', { class: 'nav-rodape' }, [el('span', { class: 'cadeado', html: ESCUDO }), el('span', { html: 'Tudo roda no seu navegador.<br>Nada é enviado.' })]),
  );
  sidebar._semResultado = semResultado;
}

function filtrar(q) {
  const t = q.trim().toLowerCase();
  const gruposVisiveis = new Set();
  let algum = false;
  for (const it of itensNav) {
    if (it.id === '') { it.el.hidden = !!t; continue; } // "Início" some durante a busca
    const ok = !t || it.busca.includes(t);
    it.el.hidden = !ok;
    if (ok) { algum = true; if (it.grupoEl) gruposVisiveis.add(it.grupoEl); }
  }
  for (const it of itensNav) if (it.grupoEl) it.grupoEl.hidden = t && !gruposVisiveis.has(it.grupoEl);
  sidebar._semResultado.hidden = !(t && !algum);
}

function marcarAtivo(id) {
  for (const it of itensNav) it.el.classList.toggle('ativo', it.id === id);
}

function abrirMobile() { sidebar.classList.add('aberta'); backdrop.classList.add('ativo'); btnMenu.setAttribute('aria-expanded', 'true'); }
function fecharMobile() { sidebar.classList.remove('aberta'); backdrop.classList.remove('ativo'); btnMenu.setAttribute('aria-expanded', 'false'); }
btnMenu.onclick = () => (sidebar.classList.contains('aberta') ? fecharMobile() : abrirMobile());
backdrop.onclick = fecharMobile;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMobile(); });

// ---------- Rotas ----------
function rotear() {
  const m = location.hash.match(/^#\/t\/([\w-]+)$/);
  palco.innerHTML = '';
  fecharMobile();
  if (m) {
    const ferr = TODAS.find((f) => f.id === m[1]);
    if (ferr) { marcarAtivo(ferr.id); return abrirFerramenta(ferr); }
  }
  marcarAtivo('');
  telaInicial();
}

function telaInicial() {
  document.title = 'PrivaDocsPDF — ferramentas de PDF 100% no navegador';
  palco.appendChild(hero());
  for (const g of GRUPOS) {
    const doGrupo = TODAS.filter((f) => f.grupo === g);
    if (!doGrupo.length) continue;
    palco.appendChild(el('section', { class: 'grupo' }, [
      el('h2', { class: 'grupo-tit', text: g }),
      el('div', { class: 'cartoes' }, doGrupo.map(cartaoFerramenta)),
    ]));
  }
}

function cartaoFerramenta(f) {
  return el('button', { class: 'ferramenta', onclick: () => irPara('#/t/' + f.id) }, [
    el('span', { class: 'f-icone', html: f.icone }),
    el('span', { class: 'f-txt' }, [el('b', { text: f.nome }), el('small', { text: f.resumo })]),
    el('span', { class: 'f-seta', html: '→' }),
  ]);
}

function abrirFerramenta(f) {
  document.title = `${f.nome} — PrivaDocsPDF`;
  palco.appendChild(el('div', { class: 'cabecalho-ferramenta' }, [
    el('span', { class: 'f-icone grande', html: f.icone }),
    el('div', {}, [el('h1', { text: f.nome }), el('p', { class: 'sub', text: f.resumo })]),
  ]));
  palco.appendChild(faixaPrivacidade());
  palco.appendChild(f.montar());
  window.scrollTo(0, 0);
}

function hero() {
  return el('section', { class: 'hero' }, [
    el('div', { class: 'hero-selo' }, [el('span', { class: 'cadeado', html: ESCUDO }), el('span', { text: '100% no seu computador' })]),
    el('h1', { class: 'hero-tit', text: 'Ferramentas de PDF que não expõem seus dados' }),
    el('p', { class: 'hero-sub', text: 'Converta, organize e edite PDFs direto no navegador. Seus arquivos nunca são enviados para a internet nem ficam guardados em nenhum servidor — tudo acontece aqui, na sua máquina.' }),
    el('div', { class: 'hero-pontos' }, [
      ponto(ICN_NUVEM, 'Nada é enviado', 'Os arquivos são processados na memória do navegador. Nenhum upload, nenhum servidor recebe seus documentos.'),
      ponto(ICN_RAIO, 'Funciona offline', 'Depois de abrir a página, dá para desligar a internet. Nenhuma funcionalidade depende de conexão.'),
      ponto(ICN_LIXO, 'Não deixa rastro', 'Ao fechar a aba, nada permanece — nem no servidor, nem no navegador. Nenhum histórico de arquivos.'),
      ponto(ICN_CODIGO, 'Código aberto', 'O código é público e auditável. Sua equipe de TI pode verificar exatamente o que ele faz.'),
    ]),
  ]);
}
function ponto(icone, titulo, texto) { return el('div', { class: 'hero-ponto' }, [el('span', { class: 'hp-icone', html: icone }), el('div', {}, [el('b', { text: titulo }), el('p', { text: texto })])]); }
function faixaPrivacidade() { return el('div', { class: 'faixa-priv' }, [el('span', { class: 'cadeado', html: ESCUDO }), el('span', { html: '<b>Privado:</b> este arquivo é processado só no seu navegador e não é enviado a lugar nenhum.' })]); }

// ---------- ícones ----------
const ESCUDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
const ICN_HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/></svg>';
const ICN_NUVEM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4 4 0 010-8 5 5 0 019.6-1.3A3.5 3.5 0 1117 18z"/><path d="M4 4l16 16" stroke-width="2"/></svg>';
const ICN_RAIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L5 14h6l-1 8 8-12h-6z"/></svg>';
const ICN_LIXO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0l1 13h8l1-13"/></svg>';
const ICN_CODIGO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg>';

construirBarra();
window.addEventListener('hashchange', rotear);
rotear();
