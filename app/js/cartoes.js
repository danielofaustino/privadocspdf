// The chosen files as cards, each one showing its first page, so the person sees what
// goes first, second and so on before running the tool.
import { el, fmtTamanho } from './core.js';
import { t, registrar } from './i18n.js';
import { previaDe, ampliar } from './previa.js';
import { ordenavel, levarPara, deslizar } from './ordenar.js';

const TOQUE = matchMedia('(pointer: coarse)').matches;

// Files turned on their card. Kept per file, so switching the language does not lose it.
const giros = new WeakMap(); // File → degrees, always growing so it turns the same way
export const giroDe = (file) => (giros.get(file) || 0) % 360;

/**
 * Grid of files. `reordenar`: drag, ◀ ▶ and A–Z. `girar`: a button that turns the file.
 * `aoMudar(arquivos)` runs after the person reorders, turns or removes.
 * Returns { elemento, adicionar(files), limpar(), arquivos() }.
 */
export function gradeDeArquivos({ reordenar = false, girar = false, aoMudar }) {
  const itens = []; // { file, card, antes, depois }, in the order on screen
  const grade = el('ul', { class: 'docs' });
  const conta = el('span');
  const btnAz = el('button', { type: 'button', class: 'btn fantasma', onclick: ordenarPorNome });
  const barra = el('div', { class: 'docs-barra', hidden: true }, [conta, reordenar ? btnAz : null]);
  const voz = el('p', { class: 'so-leitor', 'aria-live': 'polite' });
  let decrescente = false;

  if (reordenar) ordenavel(grade, (cards) => { itens.sort((a, b) => cards.indexOf(a.card) - cards.indexOf(b.card)); mudou(); });

  function criar(file) {
    const it = { file };
    const folha = el('button', { type: 'button', class: 'doc-folha', 'data-arrasta': true, 'aria-disabled': 'true', 'aria-label': t('pv.ver', { nome: file.name }), onclick: () => { if (folha.ariaDisabled !== 'true') ampliar(file, { origem: folha, giro: giroDe(file) }); } });
    const info = el('small', { text: fmtTamanho(file.size) });
    const mini = (classe, rotulo, html, onclick) => el('button', { type: 'button', class: 'doc-btn ' + classe, title: rotulo, 'aria-label': `${rotulo} · ${file.name}`, html, onclick });
    it.antes = reordenar && mini('', t('org.antes'), '◀', () => mover(it, -1));
    it.depois = reordenar && mini('', t('org.depois'), '▶', () => mover(it, 1));
    it.card = el('li', { class: 'doc' }, [
      folha,
      reordenar ? el('span', { class: 'ordem' }) : null, // the number comes from the CSS
      el('div', { class: 'doc-acoes' }, [
        girar ? mini('', t('org.girar_d'), GIRAR, () => { giros.set(file, (giros.get(file) || 0) + 90); virar(); mudou(); }) : null,
        mini('remover', t('sel.remover'), '✕', () => remover(it)),
      ]),
      el('span', { class: 'nome', title: file.name, text: file.name }),
      el('div', { class: 'doc-rod' }, [it.antes || null, info, it.depois || null]),
    ]);
    const virar = () => { const img = folha.querySelector('img'); if (img) img.style.transform = `rotate(${giros.get(file) || 0}deg)`; };
    previaDe(file, () => itens.includes(it)).then((p) => {
      if (p.url) {
        folha.ariaDisabled = 'false';
        folha.append(el('img', { src: p.url, alt: '', draggable: 'false' }), el('span', { class: 'doc-lupa', 'aria-hidden': 'true', html: LUPA }));
        virar();
        if (p.paginas) {
          const paginas = t(p.paginas === 1 ? 'dc.pag' : 'dc.pags', { n: p.paginas });
          info.title = `${paginas} · ${fmtTamanho(file.size)}`;
          info.textContent = reordenar ? paginas : info.title; // between the arrows only the pages fit
        }
      } else folha.append(el('span', { class: 'doc-sem' }, [el('span', { 'aria-hidden': 'true', html: p.senha ? CADEADO : FOLHA }), p.falha]));
      folha.classList.add('pronta');
    });
    return it;
  }

  function atualizar() {
    if (reordenar) itens.forEach((it, i) => { it.antes.disabled = i === 0; it.depois.disabled = i === itens.length - 1; });
    barra.hidden = !reordenar || itens.length < 2;
    conta.textContent = t(TOQUE ? 'dc.ordem_toque' : 'dc.ordem', { n: itens.length });
    btnAz.textContent = t(decrescente ? 'dc.za' : 'dc.az');
  }
  function mudou() { atualizar(); aoMudar?.(itens.map((it) => it.file)); }

  function mover(it, d) {
    const i = itens.indexOf(it), j = i + d;
    if (j < 0 || j >= itens.length) return;
    itens.splice(j, 0, itens.splice(i, 1)[0]);
    deslizar(grade, () => levarPara(grade, it.card, j));
    mudou();
    const [usado, outro] = d < 0 ? [it.antes, it.depois] : [it.depois, it.antes];
    (usado.disabled ? outro : usado).focus(); // at the end of the line the button turns off
    voz.textContent = t('dc.posicao', { nome: it.file.name, n: j + 1, total: itens.length });
  }
  function remover(it) {
    const i = itens.indexOf(it);
    itens.splice(i, 1);
    deslizar(grade, () => it.card.remove());
    mudou();
    (itens[i] || itens[i - 1])?.card.querySelector('.remover').focus({ preventScroll: true });
  }
  // "Scan 2" comes before "Scan 10". Pressing again inverts.
  function ordenarPorNome() {
    const s = decrescente ? -1 : 1;
    itens.sort((a, b) => s * a.file.name.localeCompare(b.file.name, undefined, { numeric: true, sensitivity: 'base' }));
    decrescente = !decrescente;
    deslizar(grade, () => grade.append(...itens.map((it) => it.card)));
    mudou();
  }

  return {
    elemento: el('div', { class: 'docs-caixa' }, [barra, grade, voz]),
    adicionar(files) {
      const novos = files.map(criar);
      itens.push(...novos); grade.append(...novos.map((it) => it.card));
      decrescente = false;
      atualizar();
    },
    limpar() { itens.length = 0; grade.replaceChildren(); atualizar(); },
    arquivos: () => itens.map((it) => it.file),
  };
}

const svg = (d, n) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const LUPA = svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8.5v5M8.5 11h5"/>', 16);
const GIRAR = svg('<path d="M20 12a8 8 0 11-2.6-5.9"/><path d="M20 3.5v4h-4"/>', 16);
const CADEADO = svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', 28);
const FOLHA = svg('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>', 28);

registrar({
  pt: {
    'dc.pag': '1 página', 'dc.pags': '{n} páginas', 'dc.az': 'Ordenar de A a Z', 'dc.za': 'Ordenar de Z a A',
    'dc.ordem': '{n} arquivos. Arraste para mudar a ordem.', 'dc.ordem_toque': '{n} arquivos. Segure e arraste para mudar a ordem.',
    'dc.posicao': '{nome}: posição {n} de {total}',
  },
  en: {
    'dc.pag': '1 page', 'dc.pags': '{n} pages', 'dc.az': 'Sort A to Z', 'dc.za': 'Sort Z to A',
    'dc.ordem': '{n} files. Drag to change the order.', 'dc.ordem_toque': '{n} files. Hold and drag to change the order.',
    'dc.posicao': '{nome}: position {n} of {total}',
  },
  es: {
    'dc.pag': '1 página', 'dc.pags': '{n} páginas', 'dc.az': 'Ordenar de A a Z', 'dc.za': 'Ordenar de Z a A',
    'dc.ordem': '{n} archivos. Arrastra para cambiar el orden.', 'dc.ordem_toque': '{n} archivos. Mantén pulsado y arrastra para cambiar el orden.',
    'dc.posicao': '{nome}: posición {n} de {total}',
  },
});
