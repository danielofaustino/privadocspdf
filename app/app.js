// Router + home + sidebar navigation. Everything local, nothing is uploaded.
import { $, el, setSuccessFooter, filePicker, activePicker, forgetPicker, releaseOutputs, appUrl } from './js/core.js';
import { t, lang, setLang, onLangChange, LANGUAGES } from './js/i18n.js';
import { VERSION } from './js/version.js';
import { PAGES, LEGACY_IDS } from './js/pages.js';
import { ocrTool } from './js/ocr.js';
import { tools } from './js/tools.js';
import { quickTools } from './js/tools2.js';
import { securityTools } from './js/tools3.js';
import { documentTools } from './js/tools4.js';
import { compress } from './js/compress.js';
import { scanTools } from './js/scan.js';
import { securityPage } from './js/security.js';
import { installInvite, PHONE_ICON } from './js/install.js';
import { installPage } from './js/install-page.js';
import { createDrawer } from './js/drawer.js';

const ALL_TOOLS = [...documentTools, compress, ocrTool, ...scanTools, ...tools, ...quickTools, ...securityTools];
// Shown first on the home page: the tasks people search for the most.
const FEATURED = ['merge', 'compress', 'pdf-to-word', 'scan', 'fill', 'sign'];
// Offered for a file dropped on the home page, and after a result ("continue with").
const FOR_ONE = ['compress', 'pdf-to-word', 'sign', 'fill', 'organize', 'split', 'protect', 'redact'];
const FOR_MANY = ['merge', 'compress', 'pdf-to-word', 'protect', 'watermark', 'page-numbers'];
const REPO = 'https://github.com/danielofaustino/privadocspdf';
const GROUPS = ['convert', 'organize', 'edit', 'security'];

// Support links (plain external navigations; no backend, no token, no script).
// Brazil: Mercado Pago payment links (Pix/cards). International: GitHub Sponsors.
// Entries with an empty url are ignored. One entry → a direct link; several → a
// popover grouped by region (international first when the UI is not Portuguese).
const SUPPORT_LINKS = [
  { region: 'br', value: 'R$ 10', url: 'https://mpago.la/1hNvcUe' },
  { region: 'br', value: 'R$ 50', url: 'https://mpago.la/1sDxGwL' },
  { region: 'br', value: 'R$ 100', url: 'https://mpago.la/2GC2UMp' },
  { region: 'intl', value: 'GitHub Sponsors', url: 'https://github.com/sponsors/danielofaustino' },
];

// The names and summaries of the tools live in the dictionaries.
const nameOf = (f) => t('tool.' + f.id + '.name');
const byId = (id) => ALL_TOOLS.find((f) => f.id === id);
const summaryOf = (f) => t('tool.' + f.id + '.summary');
const groupLabel = (g) => t('group.' + g);

const stage = $('#stage');
const sidebar = $('#sidebar');
const backdrop = $('#backdrop');
const menuBtn = $('#menu');

// Opened straight from disk (file://): browsers block the OCR workers there.
if (location.protocol === 'file:') $('#file-warning').hidden = false;

// ---------- Addresses: one static page per tool, switched without reloading ----------
const BASE = new URL('./', import.meta.url);
const urlOf = (id) => new URL(id ? PAGES[id] + '/' : './', BASE).href;
function routeId() {
  const folder = location.pathname.slice(BASE.pathname.length).replace(/index\.html$/, '').replace(/\/$/, '');
  return Object.keys(PAGES).find((id) => PAGES[id] === folder) || '';
}
// Link handler. Ctrl/middle click and the like keep the browser's own behavior.
// `files` (a list or a function returning it) go along to the tool that opens.
const navigateTo = (id, files) => (e) => {
  if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const carry = typeof files === 'function' ? files() : files;
  if (id !== routeId()) history.pushState(null, '', urlOf(id));
  route(carry);
  window.scrollTo(0, 0);
  const heading = $('#stage h1'); // screen readers announce the new screen
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
};
// Links from before the tool pages existed: #/t/<id>
function convertHash() {
  const m = location.hash.match(/^#\/(?:t\/([\w-]+))?$/);
  if (!m) return;
  const id = LEGACY_IDS[m[1]] ?? m[1];
  history.replaceState(null, '', urlOf(PAGES[id] ? id : ''));
}

// ---------- Guides: they live in the tool pages, not in the JavaScript ----------
const guides = new Map(); // id → { title, section }
const readGuide = (doc) => ({ title: doc.title, section: document.importNode(doc.getElementById('guide'), true) });
if (document.getElementById('guide')) guides.set(routeId(), readGuide(document));
async function guideOf(id) {
  if (!guides.has(id)) {
    const r = await fetch(urlOf(id));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    guides.set(id, readGuide(new DOMParser().parseFromString(await r.text(), 'text/html')));
  }
  return guides.get(id);
}
async function showGuide(id, space) {
  let g;
  try { g = await guideOf(id); } catch { return; } // offline: the tool works without it
  if (!space.isConnected) return; // the user already moved on
  for (const b of g.section.querySelectorAll('[data-lang]')) b.hidden = b.dataset.lang !== lang();
  space.replaceChildren(g.section);
  if (lang() === 'pt') document.title = g.title; // the page titles are in Portuguese
}

// ---------- Static chrome text (filled per language) ----------
function applyStaticTexts() {
  menuBtn.setAttribute('aria-label', t('ui.menu'));
  const badge = $('.header-badge');
  if (badge) { badge.replaceChildren(el('span', { class: 'lock', html: SHIELD_ICON }), t('ui.badge')); badge.title = t('ui.badge_title'); badge.href = urlOf('security'); badge.onclick = openInfoLink('security'); }
  const notice = $('#file-warning'); if (notice) notice.innerHTML = t('ui.file_warning');
  $('#languages')?.setAttribute('aria-label', t('ui.language'));
}

// ---------- Support menu in the header (plain links to the payment pages) ----------
const externalLink = (url, text, wordClass) => el('a', { class: wordClass, href: url, target: '_blank', rel: 'noopener noreferrer', text });
// International first when the UI is not in Portuguese.
const supportLinksInOrder = () => (lang() === 'pt' ? ['br', 'intl'] : ['intl', 'br'])
  .map((r) => [r, SUPPORT_LINKS.filter((a) => a.url && a.region === r)]).filter(([, list]) => list.length);

function buildSupport() {
  const menu = $('#support');
  menu.hidden = !supportLinksInOrder().length;
  menu.open = false;
  menu.replaceChildren(
    el('summary', { class: 'btn', title: t('ui.support_t'), 'aria-label': t('ui.support_t') }, [el('span', { class: 'lock', 'aria-hidden': 'true', html: HEART_ICON }), el('span', { class: 'support-text', text: t('ui.support_t') })]),
    el('div', { class: 'support-menu' }, supportLinksInOrder().flatMap(([r, list]) => [
      el('small', { text: t('ui.support_' + r) }),
      ...list.map((a) => externalLink(a.url, a.value, 'support-option')),
    ])),
  );
}
document.addEventListener('click', (e) => { const m = $('#support'); if (m.open && !m.contains(e.target)) m.open = false; });

// ---------- Footer ----------
function buildFooter() {
  const column = (title, links) => el('div', {}, [el('h2', { text: title }), el('ul', {}, links.map((a) => el('li', {}, [a])))]);
  $('.footer').replaceChildren(el('div', { class: 'content' }, [
    el('div', { class: 'footer-columns' }, [
      el('div', { class: 'footer-brand' }, [el('b', { text: 'PrivaDocPDF' }), el('p', { text: t('ui.tagline') })]),
      column(t('footer.tools'), FEATURED.map((id) => el('a', { href: urlOf(id), onclick: navigateTo(id), text: nameOf(byId(id)) }))),
      column(t('footer.project'), [installLink(t('install.footer')), securityLink(t('sec.title')), externalLink(REPO, t('footer.code')), externalLink(REPO + '/issues', t('footer.problem')), externalLink(REPO + '/blob/main/CHANGELOG.md', t('footer.changelog'))]),
      column(t('footer.support'), supportLinksInOrder().flatMap(([, list]) => list.map((a) => externalLink(a.url, a.value)))),
    ]),
    el('p', { class: 'footer-base' }, [t('ui.author') + ' ', externalLink('https://github.com/danielofaustino', '@danielofaustino'), ' · ' + t('ui.credits') + ' · ', externalLink(REPO + '/blob/main/CHANGELOG.md', t('ui.version', { v: VERSION }))]),
  ]));
}

// Asked only after a file is ready: a quiet line under the result, never a popup.
function afterSuccess(outputs) {
  return el('div', { class: 'after-result' }, [continueWith(outputs), installInvite(), supportInvite()]);
}
// The saved PDFs go straight to the next tool, without looking for them in Downloads.
function continueWith(outputs) {
  if (!outputs.length || currentRoute === 'protect' || outputs.some((f) => f.type !== 'application/pdf')) return null;
  const ids = (outputs.length > 1 ? FOR_MANY : currentRoute === 'scan' ? ['ocr', 'sign', 'protect', 'merge'] : ['compress', 'sign', 'protect', 'pdf-to-word', 'merge']).filter((id) => id !== currentRoute).slice(0, 4);
  return el('div', { class: 'continue' }, [el('span', { text: t(outputs.length > 1 ? 'result.continue_many' : 'result.continue') }), shortcuts(ids, outputs)]);
}
const shortcuts = (ids, files) => el('div', { class: 'shortcuts' }, ids.map((id) =>
  el('a', { class: 'shortcut', 'data-group': byId(id).group, href: urlOf(id), onclick: navigateTo(id, files) }, [el('span', { class: 'nav-icon', html: byId(id).icon }), nameOf(byId(id))])));

// `heading`: what fits the moment (after a result, or at the end of the home page).
function supportInvite(title = t('support.title_result')) {
  const region = lang() === 'pt' ? 'br' : 'intl';
  const options = SUPPORT_LINKS.filter((a) => a.url && a.region === region);
  if (!options.length) return null;
  return el('div', { class: 'support-invite' }, [
    el('span', { class: 'invite-icon', 'aria-hidden': 'true', html: HEART_ICON }),
    el('div', { class: 'invite-text' }, [el('b', { text: title }), el('p', { text: t('support.invite_' + region) })]),
    el('div', { class: 'invite-options' }, options.map((a) => externalLink(a.url, a.value, 'support-option'))),
  ]);
}
setSuccessFooter(afterSuccess);

// ---------- Language switcher ----------
function buildLanguages() {
  const cont = $('#languages'); if (!cont) return;
  cont.innerHTML = '';
  for (const lng of LANGUAGES) {
    const b = el('button', {
      type: 'button', title: lng.name, 'aria-label': lng.name,
      'aria-pressed': lng.code === lang() ? 'true' : 'false', onclick: () => setLang(lng.code),
    }, [el('span', { class: 'flag-box', 'aria-hidden': 'true', html: lng.flag }), el('span', { class: 'lang-code', text: lng.code.toUpperCase() })]);
    cont.appendChild(b);
  }
}

// ---------- Sidebar ----------
const navItems = []; // { el, id, groupEl, search }
function buildSidebar() {
  sidebar.innerHTML = '';
  navItems.length = 0;
  const search = el('input', { type: 'search', class: 'nav-search', placeholder: t('ui.search'), 'aria-label': t('ui.search_aria'), oninput: () => filterTools(search.value) });
  const nav = el('nav', { class: 'nav', 'aria-label': 'PDF tools' });

  const addItem = (id, icon, name, groupEl, searchText) => {
    const a = el('a', { class: 'nav-item', 'data-group': byId(id)?.group, href: urlOf(id), onclick: navigateTo(id) }, [
      el('span', { class: 'nav-icon', html: icon }),
      el('span', { class: 'nav-name', text: name }),
    ]);
    navItems.push({ el: a, id, groupEl, search: searchText || '' });
    return a;
  };

  nav.appendChild(addItem('', HOME_ICON, t('ui.home'), null));
  for (const g of GROUPS) {
    const inGroup = ALL_TOOLS.filter((f) => f.group === g);
    if (!inGroup.length) continue;
    const title = el('div', { class: 'nav-group', text: groupLabel(g) });
    nav.appendChild(title);
    for (const f of inGroup) nav.appendChild(addItem(f.id, f.icon, nameOf(f), title, searchTextOf(f)));
  }
  const appTitle = el('div', { class: 'nav-group', text: t('install.group') });
  nav.append(appTitle, addItem('install', PHONE_ICON, t('install.footer'), appTitle, withoutAccents(t('install.footer') + ' app offline')));
  const noResults = el('p', { class: 'nav-empty', text: t('ui.none'), hidden: true });
  nav.appendChild(noResults);

  sidebar.append(
    el('div', { class: 'nav-top' }, [search]),
    nav,
    el('div', { class: 'nav-footer' }, [el('span', { class: 'lock', html: SHIELD_ICON }), el('span', { html: t('ui.sidebar_footer') })]),
  );
  sidebar._noResults = noResults;
}

// "agua" finds "água".
const withoutAccents = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const searchTextOf = (f) => withoutAccents([nameOf(f), summaryOf(f), f.search].join(' '));

function filterTools(q) {
  const term = withoutAccents(q.trim());
  const visibleGroups = new Set();
  let any = false;
  for (const it of navItems) {
    if (it.id === '') { it.el.hidden = !!term; continue; } // "Home" hides during search
    const ok = !term || it.search.includes(term);
    it.el.hidden = !ok;
    if (ok) { any = true; if (it.groupEl) visibleGroups.add(it.groupEl); }
  }
  for (const it of navItems) if (it.groupEl) it.groupEl.hidden = term && !visibleGroups.has(it.groupEl);
  sidebar._noResults.hidden = !(term && !any);
}

function markActive(id) {
  for (const it of navItems) it.el.classList.toggle('active', it.id === id);
}

const drawer = createDrawer({ panel: sidebar, backdrop, onChange: (isOpen) => menuBtn.setAttribute('aria-expanded', String(isOpen)) });
menuBtn.onclick = () => (drawer.isOpen ? drawer.close() : drawer.open());
backdrop.onclick = drawer.close;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  drawer.close();
  const support = $('#support');
  if (support.open) { support.open = false; $('summary', support).focus(); }
});

// The line under the header shows only while the page passes beneath it.
const topBar = $('.header');
const markScroll = () => topBar.classList.toggle('scrolled', window.scrollY > 4);
window.addEventListener('scroll', markScroll, { passive: true });
markScroll();
document.addEventListener('touchstart', () => {}, { passive: true }); // iOS only applies :active with a listener

// ---------- Routes ----------
let currentRoute = null;
function route(files) {
  window.dispatchEvent(new Event('leave-tool')); // e.g. turns the camera off
  releaseOutputs();
  forgetPicker();
  convertHash();
  currentRoute = routeId();
  stage.innerHTML = '';
  drawer.close();
  document.body.classList.toggle('in-tool', !!currentRoute);
  markActive(currentRoute);
  const tool = byId(currentRoute);
  if (tool) openTool(tool); else if (currentRoute === 'security') openSecurity(); else if (currentRoute === 'install') openInstall(); else homeScreen();
  if (files?.length) activePicker()?.add(files);
}

function homeScreen() {
  document.title = 'PrivaDocPDF — ' + t('hero.title');
  const hero = heroSection();
  const carry = () => hero.files; // a file already chosen goes along to any tool
  stage.append(
    hero.element,
    el('section', { class: 'content group' }, [
      el('h2', { text: t('ui.featured') }),
      el('div', { class: 'cards' }, FEATURED.map((id) => toolCard(byId(id), carry))),
    ]),
    allTools(carry),
    trustSection(),
    el('section', { class: 'support-strip' }, [el('div', { class: 'content' }, [supportInvite(t('support.title_home'))])]),
  );
}

function heroSection() {
  const options = el('div', { class: 'choice', hidden: true });
  const picker = filePicker({
    accept: 'application/pdf,.pdf,image/*', title: t('home.drop'), sub: t('home.click'),
    touchTitle: t('home.tap'), touchSub: t('home.tap_sub'),
    onChange: (files) => {
      options.hidden = !files.length;
      if (!files.length) return;
      const pdfs = files.filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf').length;
      const ids = pdfs === 0 ? ['scan', 'images-to-pdf'] : pdfs > 1 ? [...FOR_MANY] : [...FOR_ONE];
      if (pdfs && pdfs < files.length) ids.push('images-to-pdf');
      options.replaceChildren(el('b', { text: t('home.what') }), shortcuts(ids, () => picker.files));
    },
  });
  const fact = (text) => el('li', {}, [el('span', { 'aria-hidden': 'true', html: CHECK_ICON }), text]);
  return {
    files: picker.files,
    element: el('section', { class: 'hero' }, [el('div', { class: 'content' }, [
      el('div', { class: 'hero-text' }, [
        el('h1', { text: t('hero.title') }),
        el('p', { text: t('hero.sub') }),
      ]),
      el('div', { class: 'hero-zone' }, [picker.element, options]),
      el('ul', { class: 'facts' }, [fact(t('home.f1')), fact(t('home.f2')), fact(t('home.f3'))]),
    ])]),
  };
}

// Every tool once, as a compact index.
function allTools(carry) {
  const empty = el('p', { class: 'nav-empty', text: t('ui.none'), hidden: true });
  const items = [];
  const columns = GROUPS.map((g) => el('div', { 'data-group': g }, [
    el('h3', { text: groupLabel(g) }),
    el('ul', {}, ALL_TOOLS.filter((f) => f.group === g).map((f) => {
      const li = el('li', {}, [el('a', { class: 'nav-item', href: urlOf(f.id), title: summaryOf(f), onclick: navigateTo(f.id, carry) }, [el('span', { class: 'nav-icon', html: f.icon }), nameOf(f)])]);
      items.push({ li, search: searchTextOf(f) });
      return li;
    })),
  ]));
  const search = el('input', {
    type: 'search', class: 'nav-search', placeholder: t('ui.search'), 'aria-label': t('ui.search_aria'),
    oninput: () => {
      const term = withoutAccents(search.value.trim());
      for (const it of items) it.li.hidden = !it.search.includes(term);
      for (const c of columns) c.hidden = !c.querySelector('li:not([hidden])');
      empty.hidden = columns.some((c) => !c.hidden);
    },
  });
  return el('section', { class: 'content group' }, [
    el('div', { class: 'group-header' }, [el('h2', { text: t('home.all') }), search]),
    el('div', { class: 'index' }, columns), empty,
  ]);
}

function openSecurity() {
  document.title = `${t('sec.title')} — PrivaDocPDF`;
  stage.append(securityPage({ icon: SHIELD_ICON, externalLink, repo: REPO, installLink }));
}
function openInstall() {
  document.title = `${t('install.footer')} — PrivaDocPDF`;
  stage.append(installPage({ securityLink }));
}
// With files on the screen, it opens in another tab: nobody loses the work to read about it.
const openInfoLink = (id) => (e) => {
  const working = !!activePicker()?.files.length;
  e.currentTarget.target = working ? '_blank' : '';
  if (!working) navigateTo(id)(e);
};
const infoLink = (id) => (text, look) => el('a', { class: look, href: urlOf(id), onclick: openInfoLink(id), text });
const securityLink = infoLink('security'), installLink = infoLink('install');

function toolCard(f, carry) {
  return el('a', { class: 'tool-card', 'data-group': f.group, href: urlOf(f.id), onclick: navigateTo(f.id, carry) }, [
    el('span', { class: 'tool-icon', html: f.icon }),
    el('span', { class: 'tool-text' }, [el('b', { text: nameOf(f) }), el('small', { text: summaryOf(f) })]),
  ]);
}

function openTool(f) {
  document.title = `${nameOf(f)} — PrivaDocPDF`;
  stage.appendChild(el('div', { class: 'tool-header', 'data-group': f.group }, [
    el('span', { class: 'tool-icon large', html: f.icon }),
    el('div', {}, [el('h1', { text: nameOf(f) }), el('p', { class: 'sub', text: summaryOf(f) })]),
  ]));
  stage.appendChild(f.mount());
  stage.appendChild(privacyStrip());
  const space = el('div', { class: 'guide-slot' });
  stage.appendChild(space);
  showGuide(f.id, space);
}

// The claims, next to the way to check them without trusting us.
function trustSection() {
  return el('section', { class: 'trust' }, [el('div', { class: 'content' }, [
    el('div', {}, [
      el('h2', { text: t('hero.why') }),
      el('div', { class: 'trust-points' }, [
        trustPoint(CLOUD_ICON, t('hero.p1t'), t('hero.p1')),
        trustPoint(BOLT_ICON, t('hero.p2t'), t('hero.p2')),
        trustPoint(TRASH_ICON, t('hero.p3t'), t('hero.p3')),
        trustPoint(CODE_ICON, t('hero.p4t'), t('hero.p4')),
      ]),
      securityLink(t('sec.all'), 'btn ghost trust-more'),
    ]),
    el('div', { class: 'verify' }, [
      el('div', {}, [el('h2', { text: t('trust.title') }), el('p', { text: t('trust.check') }), externalLink(REPO, t('trust.code'), 'btn ghost')]),
      el('ol', {}, ['trust.1', 'trust.2', 'trust.3'].map((k) => el('li', { text: t(k) }))),
    ]),
  ])]);
}
function trustPoint(icon, title, text) { return el('div', { class: 'trust-point' }, [el('span', { class: 'trust-icon', html: icon }), el('div', {}, [el('b', { text: title }), el('p', { text })])]); }
function privacyStrip() { return el('div', { class: 'privacy-strip' }, [el('span', { class: 'lock', html: SHIELD_ICON }), el('span', {}, [el('span', { html: t('strip.privacy') }), ' ', securityLink(t('sec.more'), 'strip-link')])]); }

// ---------- icons ----------
const SHIELD_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
const HOME_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/></svg>';
const CLOUD_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4 4 0 010-8 5 5 0 019.6-1.3A3.5 3.5 0 1117 18z"/><path d="M4 4l16 16" stroke-width="2"/></svg>';
const BOLT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L5 14h6l-1 8 8-12h-6z"/></svg>';
const TRASH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0l1 13h8l1-13"/></svg>';
const CODE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg>';

const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const HEART_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0112 7.2a4.2 4.2 0 017.5 2.6C19.5 15.4 12 20 12 20z"/></svg>';

// ---------- A file can be dropped anywhere on the page ----------
// Without this, missing the drop area makes the browser open the PDF and leave the site.
const hasFiles = (e) => e.dataTransfer?.types?.includes('Files');
const setDropping = (on) => document.body.classList.toggle('dropping', on);
window.addEventListener('dragover', (e) => { if (hasFiles(e)) { e.preventDefault(); setDropping(true); } });
window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) setDropping(false); });
window.addEventListener('drop', (e) => {
  setDropping(false);
  if (!hasFiles(e)) return;
  e.preventDefault();
  if (!e.target.closest?.('.zone')) activePicker()?.add(e.dataTransfer.files); // the area handles its own
});

// ---------- Works offline: fetch ahead the parts that load on first use ----------
// OCR is left out: it is a 7 MB download that most visits do not need.
function prefetch() {
  if (navigator.connection?.saveData) return;
  for (const p of ['lib/pdfjs/pdf.worker.min.mjs', 'lib/cantoo-pdf-lib/pdf-lib.esm.min.js']) fetch(appUrl(p), { priority: 'low' }).catch(() => {});
}
if (document.readyState === 'complete') prefetch(); else window.addEventListener('load', prefetch, { once: true });

// ---------- boot + re-render on language change ----------
applyStaticTexts();
buildLanguages();
buildSupport();
buildFooter();
buildSidebar();
$('.brand').onclick = navigateTo('');
// Also fires for old #/t/ links typed in the address bar. Same tool: keep its files.
window.addEventListener('popstate', () => { convertHash(); if (routeId() !== currentRoute) route(); });
onLangChange(() => {
  const files = [...(activePicker()?.files || [])]; // changing the language keeps the files
  applyStaticTexts(); buildLanguages(); buildSupport(); buildFooter(); buildSidebar(); route(files);
});
route();
