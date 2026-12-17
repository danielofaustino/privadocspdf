// Installing the site as an app: the invitation, the steps on iPhone, and the update of
// the stored version (the storing itself is in ../sw.js).
import { el, appUrl, activePicker } from './core.js';
import { t, registerStrings } from './i18n.js';

const INSTALLED = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
// iPads say they are Macs; only they have a touch screen.
const IS_APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const DEVICE = IS_APPLE ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'computer';
const DECLINED = 'privadocspdf_no_install';
const svg = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const PHONE_ICON = svg('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7v7M9 11.5l3 3 3-3"/>');
export const SHARE_ICON = svg('<path d="M12 15V3.5M8 7l4-3.5L16 7"/><path d="M8 10.5H6.5A1.5 1.5 0 005 12v7a1.5 1.5 0 001.5 1.5h11A1.5 1.5 0 0019 19v-7a1.5 1.5 0 00-1.5-1.5H16"/>');

// ---------- Invitation ----------
let offer = null; // what the browser gives when it can install (Android, desktop Chrome)
let done = false;
const changed = [];
/** Runs `fn` when installing becomes possible, or is no longer needed. */
export const onInstallChange = (fn) => { changed.push(fn); };
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; changed.forEach((fn) => fn()); });
window.addEventListener('appinstalled', () => { offer = null; done = true; changed.forEach((fn) => fn()); });

/** 'running' as an app, just 'done', 'offer' from the browser, or nothing to say. */
export const installState = () => (INSTALLED ? 'running' : done ? 'done' : offer ? 'offer' : null);
const canInstall = () => !INSTALLED && (!!offer || IS_APPLE);
export async function install() {
  if (!offer) { appleSteps(); return; }
  const asked = offer;
  offer = null; // it works only once; the browser sends another one if the person declines
  await asked.prompt();
  changed.forEach((fn) => fn());
}
/** A quiet line after a result. Closing it is for good. */
export function installInvite() {
  let declined = false;
  try { declined = localStorage.getItem(DECLINED) === '1'; } catch { /* storage is off */ }
  if (declined || !canInstall()) return null;
  const box = el('div', { class: 'install-invite' }, [
    el('span', { class: 'install-icon', html: PHONE_ICON }),
    el('div', { class: 'invite-text' }, [el('b', { text: t('install.title') }), el('p', { text: t('install.text') })]),
    el('button', { type: 'button', class: 'btn ghost', text: t('install.action'), onclick: install }),
    el('button', { type: 'button', class: 'lightbox-btn', 'aria-label': t('install.no'), title: t('install.no'), text: '✕', onclick: () => { try { localStorage.setItem(DECLINED, '1'); } catch { /* only for now */ } box.remove(); } }),
  ]);
  return box;
}
// iPhone and iPad have no install button for sites: the person does it from the menu.
function appleSteps() {
  const dialog = el('dialog', { class: 'install-steps', 'aria-label': t('install.title') }, [
    el('h2', { text: t('install.title') }),
    el('ol', {}, [
      el('li', {}, [el('span', {}, [t('install.ios1') + ' ', el('span', { class: 'share-sign', html: SHARE_ICON })])]),
      el('li', { text: t('install.ios2') }), el('li', { text: t('install.ios3') }),
    ]),
    el('p', { class: 'hint', text: t('install.ios_note') }),
    el('button', { type: 'button', class: 'btn primary large', text: t('install.ok'), onclick: () => dialog.close() }),
  ]);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog); dialog.showModal();
}

// ---------- Stored version ----------
// A new version is used at once while the page is untouched, or when the person changes
// screens with no file chosen. Never in the middle of something.
let touched = false, waiting = null, asked = false;
for (const type of ['pointerdown', 'keydown', 'dragenter']) window.addEventListener(type, () => { touched = true; }, { once: true, capture: true });
function useNewVersion() {
  if (!waiting || asked || activePicker()?.files.length) return;
  asked = true;
  waiting.postMessage('use-new-version');
  setTimeout(() => { asked = false; }, 3000); // another tab is open: try again later
}
async function keepOffline() {
  const workers = navigator.serviceWorker;
  if (!workers || (navigator.connection?.saveData && !INSTALLED)) return;
  workers.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  window.addEventListener('leave-tool', () => setTimeout(useNewVersion)); // after the next screen got its files
  const registration = await workers.register(appUrl('sw.js'), { updateViaCache: 'none' });
  const ready = (worker) => { if (!workers.controller) return; waiting = worker; if (!touched) useNewVersion(); };
  if (registration.waiting) ready(registration.waiting);
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker.addEventListener('statechange', () => { if (worker.state === 'installed') ready(worker); });
  });
  // Browsers look for a new version when they see fit. Ask at every visit and, since an
  // installed app can stay open for days, when it comes back to the screen.
  const check = () => registration.update().catch(() => {}); // no connection: next time
  check();
  let last = Date.now();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 36e5) { last = Date.now(); check(); } });
}
const start = () => keepOffline().catch((e) => console.warn('Offline copy not available', e));
if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });

registerStrings({
  pt: {
    'install.title': 'Use como aplicativo', 'install.text': 'Fica na tela inicial e abre até sem internet.', 'install.action': 'Instalar', 'install.no': 'Não mostrar de novo', 'install.footer': 'Instalar o aplicativo', 'install.group': 'Aplicativo',
    'install.ios1': 'Toque em Compartilhar', 'install.ios2': 'Escolha “Adicionar à Tela de Início”', 'install.ios3': 'Toque em “Adicionar”', 'install.ios_note': 'Não achou o botão Compartilhar? Ele pode estar no menu “•••”. Se abriu o site dentro de outro aplicativo, abra no Safari.', 'install.ok': 'Entendi',
  },
  en: {
    'install.title': 'Use it as an app', 'install.text': 'It stays on the home screen and opens even without internet.', 'install.action': 'Install', 'install.no': 'Do not show again', 'install.footer': 'Install the app', 'install.group': 'App',
    'install.ios1': 'Tap Share', 'install.ios2': 'Choose “Add to Home Screen”', 'install.ios3': 'Tap “Add”', 'install.ios_note': 'Cannot find the Share button? It may be in the “•••” menu. If you opened the site inside another app, open it in Safari.', 'install.ok': 'Got it',
  },
  es: {
    'install.title': 'Úsalo como aplicación', 'install.text': 'Queda en la pantalla de inicio y se abre incluso sin internet.', 'install.action': 'Instalar', 'install.no': 'No volver a mostrar', 'install.footer': 'Instalar la aplicación', 'install.group': 'Aplicación',
    'install.ios1': 'Toca Compartir', 'install.ios2': 'Elige “Añadir a pantalla de inicio”', 'install.ios3': 'Toca “Añadir”', 'install.ios_note': '¿No encuentras el botón Compartir? Puede estar en el menú “•••”. Si abriste el sitio dentro de otra aplicación, ábrelo en Safari.', 'install.ok': 'Entendido',
  },
});
