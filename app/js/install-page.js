// The page that teaches how to install the site as an app. The steps for the device in
// use come first. What it says about storage and saving must match install.js and sw.js.
import { el, appUrl } from './core.js';
import { t, lang, registerStrings } from './i18n.js';
import { DEVICE, SHARE_ICON, PHONE_ICON, installState, install, onInstallChange } from './install.js';

const DEVICES = ['iphone', 'android', 'computer'];
const STEPS = { iphone: ['install.ios1', 'install.ios2', 'install.ios3'], android: ['inst.android1', 'inst.android2'], computer: ['inst.computer1', 'inst.computer2'] };
const FAQ = ['store', 'space', 'saved', 'update', 'private', 'remove'];

// The button only exists while the browser offers to install.
const slot = el('div', { class: 'install-now', role: 'status' });
function fillSlot() {
  const state = installState();
  slot.replaceChildren(...(state === 'offer' ? [el('button', { type: 'button', class: 'btn primary large', text: t('install.action'), onclick: install })]
    : state ? [el('p', { class: 'install-done', text: t('inst.' + state) })] : []));
}
onInstallChange(fillSlot);

export function installPage({ securityLink }) {
  fillSlot();
  const steps = (device) => el('ol', { class: 'install-list' }, STEPS[device].map((key) => el('li', {}, [
    el('span', {}, [t(key), ...(key === 'install.ios1' ? [' ', el('span', { class: 'share-sign', html: SHARE_ICON })] : [])]),
  ])));
  // Drawn by scripts/install-demo. The numbers in it are the ones of the steps.
  const demo = (device) => el('picture', { class: 'install-demo' }, [
    el('source', { media: '(prefers-reduced-motion: reduce)', srcset: appUrl(`img/install-${device}-${lang()}.png`) }),
    el('img', { src: appUrl(`img/install-${device}-${lang()}.gif`), alt: t('inst.demo', { device: t('inst.' + device) }), width: 540, height: 945, loading: 'lazy' }),
  ]);
  const card = (title, kids) => el('section', { class: 'card' }, [el('h2', { text: t(title) }), ...kids]);
  const deviceCard = (device) => el('section', { class: 'card install-card' }, [
    el('div', {}, [
      el('div', { class: 'install-device' }, [el('h2', { text: t('inst.' + device) }), ...(device === DEVICE ? [el('span', { class: 'install-yours', text: t('inst.yours') })] : [])]),
      el('p', { class: 'sec-lead', text: t(`inst.${device}_open`) }),
      ...(device === DEVICE ? [slot] : []), steps(device), el('p', { class: 'hint', text: t(`inst.${device}_note`) }),
    ]),
    ...(device === 'computer' ? [] : [demo(device)]),
  ]);
  return el('div', { class: 'security-page' }, [
    el('div', { class: 'tool-header', 'data-group': 'convert' }, [
      el('span', { class: 'tool-icon large', html: PHONE_ICON }),
      el('div', {}, [el('h1', { text: t('install.footer') }), el('p', { class: 'sub', text: t('inst.sub') })]),
    ]),
    ...[DEVICE, ...DEVICES.filter((d) => d !== DEVICE)].map(deviceCard),
    card('inst.plane', [el('p', { class: 'sec-lead', text: t('inst.plane_p') }), el('ol', { class: 'install-list' }, [1, 2, 3].map((n) => el('li', { text: t('inst.plane' + n) }))), el('p', { class: 'hint', text: t('inst.plane_note') })]),
    card('inst.faq', [
      el('ul', { class: 'install-faq' }, FAQ.map((id) => el('li', {}, [el('h3', { text: t(`inst.${id}_t`) }), el('p', { text: t('inst.' + id) })]))),
      el('div', { class: 'sec-links' }, [securityLink(t('sec.all'), 'btn ghost')]),
    ]),
  ]);
}

registerStrings({
  pt: {
    'inst.sub': 'Use as ferramentas de PDF direto da tela inicial, até sem internet. É grátis e leva menos de um minuto.',
    'inst.yours': 'Seu aparelho', 'inst.demo': 'Animação dos passos de instalação: {device}', 'inst.running': 'Você já está usando o aplicativo.', 'inst.done': 'Instalado! Procure o ícone do PrivaDocPDF entre seus aplicativos.',
    'inst.iphone': 'iPhone e iPad', 'inst.iphone_open': 'Abra privadocpdf.com.br no Safari.',
    'inst.iphone_note': 'A animação é ilustrativa: a posição dos botões muda conforme a versão. Não achou o botão Compartilhar? Ele pode estar no menu “•••”. Se a opção não aparecer na lista, role para baixo.',
    'inst.android': 'Android', 'inst.android_open': 'Abra privadocpdf.com.br no Chrome.', 'inst.android1': 'Toque no botão Instalar, nesta página. Se ele não aparecer, abra o menu ⋮ e escolha “Instalar app” ou “Adicionar à tela inicial”.', 'inst.android2': 'Confirme em “Instalar”.',
    'inst.android_note': 'Em outro navegador, procure no menu a opção “Adicionar à tela inicial”.',
    'inst.computer': 'Computador', 'inst.computer_open': 'Abra privadocpdf.com.br no Chrome ou no Edge.', 'inst.computer1': 'Clique no botão Instalar, nesta página, ou no ícone de instalar que aparece na barra de endereço.', 'inst.computer2': 'Confirme em “Instalar”.',
    'inst.computer_note': 'No Mac, com o Safari, use o menu Arquivo → “Adicionar ao Dock”.',
    'inst.plane': 'Veja funcionar sem internet', 'inst.plane_p': 'É a prova mais simples de que seus documentos não saem do aparelho.',
    'inst.plane1': 'Abra o aplicativo uma vez com internet e espere uns 10 segundos.', 'inst.plane2': 'Feche, ligue o modo avião e desligue o Wi-Fi.', 'inst.plane3': 'Abra de novo e use uma ferramenta, como Juntar PDFs.',
    'inst.plane_note': 'Só o PDF pesquisável (OCR) precisa de internet no primeiro uso de cada idioma.',
    'inst.faq': 'Dúvidas comuns',
    'inst.store_t': 'Está na App Store ou na Play Store?', 'inst.store': 'Não. O aplicativo é o próprio site, instalado pelo navegador.',
    'inst.space_t': 'Quanto espaço ocupa?', 'inst.space': 'Cerca de 4 MB. Quem usa o OCR guarda mais alguns megabytes.',
    'inst.saved_t': 'Onde fica o PDF pronto?', 'inst.saved': 'No Android e no computador, na pasta Downloads. No iPhone, toque em “Salvar ou enviar” e escolha “Salvar em Arquivos”.',
    'inst.update_t': 'Como atualizar?', 'inst.update': 'Não precisa fazer nada. Ele se atualiza quando é aberto com internet.',
    'inst.private_t': 'Meus documentos ficam guardados no aplicativo?', 'inst.private': 'Não. Ele guarda só os arquivos do site e suas preferências, como o idioma.',
    'inst.remove_t': 'Como remover?', 'inst.remove': 'Como qualquer outro aplicativo. Os PDFs que você salvou continuam no aparelho.',
  },
  en: {
    'inst.sub': 'Use the PDF tools straight from the home screen, even without internet. It is free and takes less than a minute.',
    'inst.yours': 'Your device', 'inst.demo': 'Animation of the installation steps: {device}', 'inst.running': 'You are already using the app.', 'inst.done': 'Installed! Look for the PrivaDocPDF icon among your apps.',
    'inst.iphone': 'iPhone and iPad', 'inst.iphone_open': 'Open privadocpdf.com.br in Safari.',
    'inst.iphone_note': 'The animation is an illustration: buttons move between versions. Cannot find the Share button? It may be in the “•••” menu. If the option is not in the list, scroll down.',
    'inst.android': 'Android', 'inst.android_open': 'Open privadocpdf.com.br in Chrome.', 'inst.android1': 'Tap the Install button on this page. If it is not there, open the ⋮ menu and choose “Install app” or “Add to Home screen”.', 'inst.android2': 'Confirm with “Install”.',
    'inst.android_note': 'In another browser, look for “Add to Home screen” in the menu.',
    'inst.computer': 'Computer', 'inst.computer_open': 'Open privadocpdf.com.br in Chrome or Edge.', 'inst.computer1': 'Click the Install button on this page, or the install icon in the address bar.', 'inst.computer2': 'Confirm with “Install”.',
    'inst.computer_note': 'On a Mac, with Safari, use the menu File → “Add to Dock”.',
    'inst.plane': 'See it work without internet', 'inst.plane_p': 'It is the simplest proof that your documents do not leave the device.',
    'inst.plane1': 'Open the app once with internet and wait about 10 seconds.', 'inst.plane2': 'Close it, turn on airplane mode and turn off Wi-Fi.', 'inst.plane3': 'Open it again and use a tool, such as Merge PDFs.',
    'inst.plane_note': 'Only the searchable PDF (OCR) needs internet, the first time each language is used.',
    'inst.faq': 'Common questions',
    'inst.store_t': 'Is it on the App Store or Play Store?', 'inst.store': 'No. The app is the site itself, installed by the browser.',
    'inst.space_t': 'How much space does it take?', 'inst.space': 'About 4 MB. Using OCR adds a few more megabytes.',
    'inst.saved_t': 'Where is the finished PDF?', 'inst.saved': 'On Android and computers, in the Downloads folder. On iPhone, tap “Save or send” and choose “Save to Files”.',
    'inst.update_t': 'How do I update it?', 'inst.update': 'You do not need to do anything. It updates when opened with internet.',
    'inst.private_t': 'Are my documents kept in the app?', 'inst.private': 'No. It keeps only the files of the site and your preferences, such as the language.',
    'inst.remove_t': 'How do I remove it?', 'inst.remove': 'Like any other app. The PDFs you saved stay on the device.',
  },
  es: {
    'inst.sub': 'Usa las herramientas de PDF desde la pantalla de inicio, incluso sin internet. Es gratis y lleva menos de un minuto.',
    'inst.yours': 'Tu dispositivo', 'inst.demo': 'Animación de los pasos de instalación: {device}', 'inst.running': 'Ya estás usando la aplicación.', 'inst.done': '¡Instalada! Busca el icono de PrivaDocPDF entre tus aplicaciones.',
    'inst.iphone': 'iPhone y iPad', 'inst.iphone_open': 'Abre privadocpdf.com.br en Safari.',
    'inst.iphone_note': 'La animación es ilustrativa: la posición de los botones cambia según la versión. ¿No encuentras el botón Compartir? Puede estar en el menú “•••”. Si la opción no aparece en la lista, desplázate hacia abajo.',
    'inst.android': 'Android', 'inst.android_open': 'Abre privadocpdf.com.br en Chrome.', 'inst.android1': 'Toca el botón Instalar, en esta página. Si no aparece, abre el menú ⋮ y elige “Instalar aplicación” o “Añadir a pantalla de inicio”.', 'inst.android2': 'Confirma en “Instalar”.',
    'inst.android_note': 'En otro navegador, busca en el menú la opción “Añadir a pantalla de inicio”.',
    'inst.computer': 'Ordenador', 'inst.computer_open': 'Abre privadocpdf.com.br en Chrome o Edge.', 'inst.computer1': 'Haz clic en el botón Instalar, en esta página, o en el icono de instalar de la barra de direcciones.', 'inst.computer2': 'Confirma en “Instalar”.',
    'inst.computer_note': 'En Mac, con Safari, usa el menú Archivo → “Añadir al Dock”.',
    'inst.plane': 'Míralo funcionar sin internet', 'inst.plane_p': 'Es la prueba más simple de que tus documentos no salen del dispositivo.',
    'inst.plane1': 'Abre la aplicación una vez con internet y espera unos 10 segundos.', 'inst.plane2': 'Ciérrala, activa el modo avión y apaga el Wi-Fi.', 'inst.plane3': 'Ábrela de nuevo y usa una herramienta, como Unir PDF.',
    'inst.plane_note': 'Solo el PDF con búsqueda (OCR) necesita internet en el primer uso de cada idioma.',
    'inst.faq': 'Preguntas frecuentes',
    'inst.store_t': '¿Está en la App Store o en Play Store?', 'inst.store': 'No. La aplicación es el propio sitio, instalado por el navegador.',
    'inst.space_t': '¿Cuánto espacio ocupa?', 'inst.space': 'Unos 4 MB. Quien usa el OCR guarda algunos megabytes más.',
    'inst.saved_t': '¿Dónde queda el PDF listo?', 'inst.saved': 'En Android y en el ordenador, en la carpeta Descargas. En iPhone, toca “Guardar o enviar” y elige “Guardar en Archivos”.',
    'inst.update_t': '¿Cómo se actualiza?', 'inst.update': 'No tienes que hacer nada. Se actualiza al abrirla con internet.',
    'inst.private_t': '¿Mis documentos quedan guardados en la aplicación?', 'inst.private': 'No. Guarda solo los archivos del sitio y tus preferencias, como el idioma.',
    'inst.remove_t': '¿Cómo se elimina?', 'inst.remove': 'Como cualquier otra aplicación. Los PDF que guardaste siguen en el dispositivo.',
  },
});
