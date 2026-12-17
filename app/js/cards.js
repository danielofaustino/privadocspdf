// The chosen files as cards, each one showing its first page, so the person sees what
// goes first, second and so on before running the tool.
import { el, formatSize } from './core.js';
import { t, registerStrings } from './i18n.js';
import { previewOf, enlarge } from './preview.js';
import { sortable, moveTo, slide } from './sortable.js';

const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

// Files turned on their card. Kept per file, so switching the language does not lose it.
const rotations = new WeakMap(); // File → degrees, always growing so it turns the same way
export const rotationOf = (file) => (rotations.get(file) || 0) % 360;

/**
 * Grid of files. `reorder`: drag, ◀ ▶ and A–Z. `rotate`: a button that turns the file.
 * `onOpen(file)`: what a click on the page does, instead of enlarging it.
 * `onChange(files)` runs after the person reorders, turns or removes.
 * Returns { element, add(files), replace(file, newFile), clear(), files() }.
 */
export function fileGrid({ reorder = false, rotate = false, onOpen, onChange }) {
  const items = []; // { file, card, before, after }, in the order on screen
  const grid = el('ul', { class: 'docs' });
  const summaryLabel = el('span');
  const sortBtn = el('button', { type: 'button', class: 'btn ghost', onclick: sortByName });
  const bar = el('div', { class: 'docs-bar', hidden: true }, [summaryLabel, reorder ? sortBtn : null]);
  const announcer = el('p', { class: 'sr-only', 'aria-live': 'polite' });
  let descending = false;

  if (reorder) sortable(grid, (cards) => { items.sort((a, b) => cards.indexOf(a.card) - cards.indexOf(b.card)); changed(); });

  function create(file) {
    const it = { file };
    const sheet = el('button', { type: 'button', class: 'doc-sheet', 'data-drag': true, 'aria-disabled': 'true', 'aria-label': t(onOpen ? 'cards.adjust' : 'preview.enlarge', { name: file.name }), onclick: () => { if (sheet.ariaDisabled === 'true') return; if (onOpen) onOpen(file); else enlarge(file, { origin: sheet, rotation: rotationOf(file) }); } });
    const info = el('small', { text: formatSize(file.size) });
    const mini = (extraClass, label, html, onclick) => el('button', { type: 'button', class: 'doc-btn ' + extraClass, title: label, 'aria-label': `${label} · ${file.name}`, html, onclick });
    it.before = reorder && mini('', t('organize.before'), '◀', () => move(it, -1));
    it.after = reorder && mini('', t('organize.after'), '▶', () => move(it, 1));
    it.card = el('li', { class: 'doc' }, [
      sheet,
      reorder ? el('span', { class: 'order' }) : null, // the number comes from the CSS
      el('div', { class: 'doc-actions' }, [
        rotate ? mini('', t('organize.rotate_right'), ROTATE_ICON, () => { rotations.set(file, (rotations.get(file) || 0) + 90); applyRotation(); changed(); }) : null,
        mini('remove', t('picker.remove'), '✕', () => remove(it)),
      ]),
      el('span', { class: 'name', title: file.name, text: file.name }),
      el('div', { class: 'doc-footer' }, [it.before || null, info, it.after || null]),
    ]);
    const applyRotation = () => { const img = sheet.querySelector('img'); if (img) img.style.transform = `rotate(${rotations.get(file) || 0}deg)`; };
    previewOf(file, () => items.includes(it)).then((p) => {
      if (p.url) {
        sheet.ariaDisabled = 'false';
        sheet.append(el('img', { src: p.url, alt: '', draggable: 'false' }), el('span', { class: 'doc-zoom', 'aria-hidden': 'true', html: onOpen ? ADJUST_ICON : ZOOM_ICON }));
        applyRotation();
        if (p.pages) {
          const pages = t(p.pages === 1 ? 'cards.page' : 'cards.pages', { n: p.pages });
          info.title = `${pages} · ${formatSize(file.size)}`;
          info.textContent = reorder ? pages : info.title; // between the arrows only the pages fit
        }
      } else sheet.append(el('span', { class: 'doc-none' }, [el('span', { 'aria-hidden': 'true', html: p.password ? LOCK_ICON : SHEET_ICON }), p.fail]));
      sheet.classList.add('ready');
    });
    return it;
  }

  function update() {
    if (reorder) items.forEach((it, i) => { it.before.disabled = i === 0; it.after.disabled = i === items.length - 1; });
    bar.hidden = !reorder || items.length < 2;
    summaryLabel.textContent = t(IS_TOUCH ? 'cards.order_tap' : 'cards.order', { n: items.length });
    sortBtn.textContent = t(descending ? 'cards.za' : 'cards.az');
  }
  function changed() { update(); onChange?.(items.map((it) => it.file)); }

  function move(it, d) {
    const i = items.indexOf(it), j = i + d;
    if (j < 0 || j >= items.length) return;
    items.splice(j, 0, items.splice(i, 1)[0]);
    slide(grid, () => moveTo(grid, it.card, j));
    changed();
    const [used, other] = d < 0 ? [it.before, it.after] : [it.after, it.before];
    (used.disabled ? other : used).focus(); // at the end of the line the button turns off
    announcer.textContent = t('cards.position', { name: it.file.name, n: j + 1, total: items.length });
  }
  function remove(it) {
    const i = items.indexOf(it);
    items.splice(i, 1);
    slide(grid, () => it.card.remove());
    changed();
    (items[i] || items[i - 1])?.card.querySelector('.remove').focus({ preventScroll: true });
  }
  // "Scan 2" comes before "Scan 10". Pressing again inverts.
  function sortByName() {
    const s = descending ? -1 : 1;
    items.sort((a, b) => s * a.file.name.localeCompare(b.file.name, undefined, { numeric: true, sensitivity: 'base' }));
    descending = !descending;
    slide(grid, () => grid.append(...items.map((it) => it.card)));
    changed();
  }

  return {
    element: el('div', { class: 'docs-box' }, [bar, grid, announcer]),
    add(files) {
      const added = files.map(create);
      items.push(...added); grid.append(...added.map((it) => it.card));
      descending = false;
      update();
    },
    replace(file, newFile) {
      const i = items.findIndex((it) => it.file === file);
      if (i < 0) return;
      const it = create(newFile), old = items[i].card, focused = old.contains(document.activeElement);
      items[i] = it; old.replaceWith(it.card);
      if (focused) it.card.querySelector('.doc-sheet').focus({ preventScroll: true });
      changed();
    },
    clear() { items.length = 0; grid.replaceChildren(); update(); },
    files: () => items.map((it) => it.file),
  };
}

const svg = (d, n) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ZOOM_ICON = svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8.5v5M8.5 11h5"/>', 16);
const ADJUST_ICON = svg('<path d="M7 3v14h14"/><path d="M3 7h14v14"/>', 16);
const ROTATE_ICON = svg('<path d="M20 12a8 8 0 11-2.6-5.9"/><path d="M20 3.5v4h-4"/>', 16);
const LOCK_ICON = svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', 28);
const SHEET_ICON = svg('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>', 28);

registerStrings({
  pt: {
    'cards.page': '1 página', 'cards.pages': '{n} páginas', 'cards.az': 'Ordenar de A a Z', 'cards.za': 'Ordenar de Z a A',
    'cards.order': '{n} arquivos. Arraste para mudar a ordem.', 'cards.order_tap': '{n} arquivos. Segure e arraste para mudar a ordem.',
    'cards.position': '{name}: posição {n} de {total}', 'cards.adjust': 'Ajustar {name}',
  },
  en: {
    'cards.page': '1 page', 'cards.pages': '{n} pages', 'cards.az': 'Sort A to Z', 'cards.za': 'Sort Z to A',
    'cards.order': '{n} files. Drag to change the order.', 'cards.order_tap': '{n} files. Hold and drag to change the order.',
    'cards.position': '{name}: position {n} of {total}', 'cards.adjust': 'Adjust {name}',
  },
  es: {
    'cards.page': '1 página', 'cards.pages': '{n} páginas', 'cards.az': 'Ordenar de A a Z', 'cards.za': 'Ordenar de Z a A',
    'cards.order': '{n} archivos. Arrastra para cambiar el orden.', 'cards.order_tap': '{n} archivos. Mantén pulsado y arrastra para cambiar el orden.',
    'cards.position': '{name}: posición {n} de {total}', 'cards.adjust': 'Ajustar {name}',
  },
});
