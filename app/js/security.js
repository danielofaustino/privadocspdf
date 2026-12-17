// The security page: what protects the documents, what does not, and a test that anyone
// can run. Every claim here must be true of the published site: change both together.
import { el } from './core.js';
import { t, registerStrings } from './i18n.js';

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  block: svg('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>'),
  trash: svg('<path d="M4 7h16M9 7V5h6v2m-8 0l1 13h8l1-13"/>'),
  box: svg('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>'),
  eye: svg('<path d="M4 4l16 16"/><path d="M9.9 5.2A10 10 0 0112 5c6 0 9.5 7 9.5 7a17 17 0 01-3.2 4M6.3 7.1A16 16 0 002.5 12S6 19 12 19a9.6 9.6 0 004-.9"/>'),
  clean: svg('<path d="M6 3h8l4 4v14H6z"/><path d="M9 13l2 2 4-4.5"/>'),
  camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
  shield: svg('<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>'),
  key: svg('<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2.5 2.5"/>'),
};
const REPORT = 'https://github.com/danielofaustino/privadocspdf/issues';

export function securityPage({ icon, externalLink, repo, installLink }) {
  const points = (ids) => el('ul', { class: 'sec-points' }, ids.map(([id, img]) => el('li', {}, [
    el('span', { class: 'sec-icon', html: ICONS[img] }),
    el('div', {}, [el('h3', { text: t(`sec.${id}_t`) }), el('p', { text: t(`sec.${id}`) })]),
  ])));
  const list = (title, key, n, kind) => el('div', { class: 'sec-side ' + kind }, [el('h3', { text: t(title) }), el('ul', {}, Array.from({ length: n }, (_, i) => el('li', { text: t(key + (i + 1)) })))]);
  const card = (title, kids) => el('section', { class: 'card' }, [el('h2', { text: t(title) }), ...kids]);
  return el('div', { class: 'security-page' }, [
    el('div', { class: 'tool-header', 'data-group': 'security' }, [
      el('span', { class: 'tool-icon large', html: icon }),
      el('div', {}, [el('h1', { text: t('sec.title') }), el('p', { class: 'sub', text: t('sec.sub') })]),
    ]),
    card('sec.where', [
      el('p', { class: 'sec-lead', text: t('sec.where_p') }),
      el('div', { class: 'sec-sides' }, [list('sec.stays', 'sec.stays', 4, 'stays'), list('sec.passes', 'sec.passes', 3, 'passes')]),
    ]),
    selfTest(installLink),
    card('sec.site', [points([['csp', 'block'], ['store', 'trash'], ['track', 'eye'], ['libs', 'box'], ['clean', 'clean'], ['cam', 'camera']])]),
    card('sec.cf', [el('p', { class: 'sec-lead', text: t('sec.cf_p') }), points([['tls', 'lock'], ['ddos', 'shield']]), el('p', { class: 'hint', text: t('sec.cf_note') })]),
    card('sec.you', [el('p', { class: 'sec-lead', text: t('sec.you_p') }), el('ul', { class: 'sec-list' }, [1, 2, 3, 4].map((n) => el('li', { text: t('sec.you' + n) })))]),
    card('sec.it', [el('p', { class: 'sec-lead', text: t('sec.it_p') }), el('ul', { class: 'sec-list' }, [1, 2, 3].map((n) => el('li', { text: t('sec.it' + n) })))]),
    card('sec.report', [
      el('p', { class: 'sec-lead', text: t('sec.report_p') }),
      el('div', { class: 'sec-links' }, [externalLink(repo, t('trust.code'), 'btn ghost'), externalLink(REPORT, t('footer.problem'), 'btn ghost')]),
    ]),
  ]);
}

// ---------- The test ----------
// Tries to reach another site from this page, with no user data. The browser refuses
// before anything leaves the device: that is what the answer shows.
const OUTSIDE = 'https://example.com/';
/** Runs `attempt` and tells whether the security policy of the page stopped it. */
function refused(attempt) {
  return new Promise((done) => {
    const end = (ok) => { clearTimeout(timer); document.removeEventListener('securitypolicyviolation', stopped); done(ok); };
    const stopped = (e) => { if (e.blockedURI.startsWith('https://example.com')) end(true); };
    const timer = setTimeout(() => end(false), 1500);
    document.addEventListener('securitypolicyviolation', stopped);
    attempt();
  });
}
const CHECKS = [
  ['send', () => refused(() => { fetch(OUTSIDE, { method: 'POST', mode: 'no-cors', body: 'test' }).catch(() => {}); })],
  ['code', () => refused(() => { const s = el('script', { src: OUTSIDE }); document.head.append(s); s.remove(); })],
  ['https', () => location.protocol === 'https:'],
  ['frame', async () => /frame-ancestors 'none'/.test((await fetch(location.href, { method: 'HEAD', cache: 'no-store' })).headers.get('content-security-policy'))],
];
function selfTest(installLink) {
  const results = el('ul', { class: 'sec-results', role: 'status' });
  const btn = el('button', { type: 'button', class: 'btn primary', text: t('sec.test_btn'), onclick: async () => {
    btn.disabled = true; results.replaceChildren();
    for (const [id, check] of CHECKS) {
      let ok = null; // null: could not be checked, e.g. without a connection
      try { ok = await check(); } catch { /* stays null */ }
      const state = ok === null ? 'unknown' : ok ? 'ok' : 'bad';
      results.append(el('li', { class: state }, [el('span', { class: 'sec-mark', 'aria-hidden': 'true', text: { ok: '✓', bad: '✕', unknown: '–' }[state] }), el('span', {}, [el('b', { text: t('sec.test_' + id) }), el('small', { text: t(ok === null ? 'sec.test_unknown' : ok ? `sec.test_${id}_ok` : 'sec.test_bad') })])]));
    }
    btn.textContent = t('sec.test_again'); btn.disabled = false;
  } });
  return el('section', { class: 'card' }, [
    el('h2', { text: t('sec.test') }), el('p', { class: 'sec-lead', text: t('sec.test_p') }), btn, results,
    el('p', { class: 'hint' }, [t('sec.test_wifi') + ' ', installLink(t('sec.test_install'), 'strip-link')]),
  ]);
}

registerStrings({
  pt: {
    'sec.title': 'Segurança', 'sec.sub': 'O que protege seus documentos aqui, e como conferir você mesmo.',
    'sec.more': 'Veja como', 'sec.all': 'Ver todas as proteções',
    'sec.where': 'Seu documento não sai do aparelho',
    'sec.where_p': 'As ferramentas rodam dentro do seu navegador. Nenhum servidor recebe o arquivo, então não existe uma cópia nossa que possa vazar.',
    'sec.stays': 'Fica no seu aparelho', 'sec.stays1': 'O arquivo e o nome dele', 'sec.stays2': 'As fotos e a imagem da câmera', 'sec.stays3': 'As senhas que você digita', 'sec.stays4': 'O resultado',
    'sec.passes': 'Passa pela internet', 'sec.passes1': 'A página do site e as ferramentas, que você baixa', 'sec.passes2': 'O leitor de texto do OCR, baixado ao usar', 'sec.passes3': 'Seu endereço IP e a página aberta, como em qualquer site',
    'sec.test': 'Teste agora', 'sec.test_p': 'Esta página tenta falar com outro site na sua frente, sem nenhum dado seu. O navegador precisa impedir.',
    'sec.test_btn': 'Fazer o teste', 'sec.test_install': 'Veja como instalar', 'sec.test_again': 'Testar de novo', 'sec.test_wifi': 'Outra prova: abra uma ferramenta, desligue a internet e use normalmente.',
    'sec.test_send': 'Enviar dados para outro site', 'sec.test_send_ok': 'Bloqueado pelo navegador',
    'sec.test_code': 'Carregar código de outro site', 'sec.test_code_ok': 'Bloqueado pelo navegador',
    'sec.test_https': 'Conexão com este site', 'sec.test_https_ok': 'Cifrada (HTTPS)',
    'sec.test_frame': 'Site falso exibindo esta página dentro dele', 'sec.test_frame_ok': 'Proibido',
    'sec.test_bad': 'Sem proteção neste endereço. Use privadocpdf.com.br.', 'sec.test_unknown': 'Não deu para verificar. Confira a conexão.',
    'sec.site': 'Proteções do site',
    'sec.csp_t': 'Envio bloqueado', 'sec.csp': 'O site diz ao navegador para recusar conexões, imagens e scripts de outros endereços.',
    'sec.store_t': 'Nada guardado', 'sec.store': 'Os arquivos ficam só na memória e somem ao fechar a aba. O navegador guarda só o próprio site, para abrir sem internet, e suas preferências, como o idioma.',
    'sec.track_t': 'Sem rastreadores', 'sec.track': 'Sem cadastro, sem anúncios, sem cookies e sem ferramentas de análise de visitas.',
    'sec.libs_t': 'Código conferido', 'sec.libs': 'As bibliotecas são servidas daqui mesmo, em versões fixas, idênticas às originais publicadas.',
    'sec.clean_t': 'Nada escondido no PDF', 'sec.clean': 'A tarja apaga o conteúdo de verdade, as fotos viram PDF sem o local e a data, e o site avisa se o PDF leva autor, anexos ou comentários ocultos.',
    'sec.cam_t': 'Câmera só quando você usa', 'sec.cam': 'Ela desliga ao sair da ferramenta. Microfone e localização ficam proibidos no site inteiro.',
    'sec.cf': 'Proteções da Cloudflare', 'sec.cf_p': 'A Cloudflare entrega as páginas do site até você. Seus documentos não passam por ela.',
    'sec.tls_t': 'Conexão cifrada', 'sec.tls': 'O site abre sempre em HTTPS, com TLS 1.3 nos navegadores atuais. Ninguém na mesma rede Wi-Fi troca a página no caminho.',
    'sec.ddos_t': 'Defesa contra ataques', 'sec.ddos': 'Ataques que tentam derrubar o site com excesso de acessos (DDoS) são detectados e barrados automaticamente.',
    'sec.cf_note': 'A Cloudflare hospeda o site, mas não o certifica nem faz auditoria dele.',
    'sec.you': 'O que depende de você', 'sec.you_p': 'Nenhum site protege contra tudo. Cuide destes pontos:',
    'sec.you1': 'Um aparelho com vírus, ou uma extensão do navegador mal-intencionada, pode ler o que está na tela.', 'sec.you2': 'O resultado fica na pasta Downloads. Em computador compartilhado, apague depois de usar.', 'sec.you3': 'Ao proteger um PDF, use uma senha longa e envie por outro canal.', 'sec.you4': 'Confira o endereço: privadocpdf.com.br.',
    'sec.it': 'Para a equipe de TI', 'sec.it_p': 'Em redes com filtro ou navegador isolado, o site pode não abrir. Liberar ou não é decisão da empresa. O que ajuda a avaliar:',
    'sec.it1': 'Tudo vem de um só endereço, privadocpdf.com.br, por HTTPS. Não há outro domínio.', 'sec.it2': 'As ferramentas usam arquivos .js, .mjs, .wasm e .gz. Se um deles for barrado, elas não abrem.', 'sec.it3': 'O site só serve arquivos estáticos: não existe endereço que receba envios.',
    'sec.report': 'Código aberto', 'sec.report_p': 'Qualquer pessoa pode ler o código e verificar o que está escrito aqui. Achou uma falha? Avise, sem anexar documentos.',
  },
  en: {
    'sec.title': 'Security', 'sec.sub': 'What protects your documents here, and how to check it yourself.',
    'sec.more': 'See how', 'sec.all': 'See every protection',
    'sec.where': 'Your document does not leave your device',
    'sec.where_p': 'The tools run inside your browser. No server receives the file, so there is no copy of ours that could leak.',
    'sec.stays': 'Stays on your device', 'sec.stays1': 'The file and its name', 'sec.stays2': 'The photos and the camera image', 'sec.stays3': 'The passwords you type', 'sec.stays4': 'The result',
    'sec.passes': 'Goes over the internet', 'sec.passes1': 'The page and the tools, which you download', 'sec.passes2': 'The OCR text reader, downloaded when used', 'sec.passes3': 'Your IP address and the page you opened, like on any site',
    'sec.test': 'Test it now', 'sec.test_p': 'This page tries to reach another site in front of you, with none of your data. The browser has to stop it.',
    'sec.test_btn': 'Run the test', 'sec.test_install': 'See how to install', 'sec.test_again': 'Test again', 'sec.test_wifi': 'Another proof: open a tool, turn off the internet and use it as usual.',
    'sec.test_send': 'Send data to another site', 'sec.test_send_ok': 'Blocked by the browser',
    'sec.test_code': 'Load code from another site', 'sec.test_code_ok': 'Blocked by the browser',
    'sec.test_https': 'Connection to this site', 'sec.test_https_ok': 'Encrypted (HTTPS)',
    'sec.test_frame': 'Fake site showing this page inside it', 'sec.test_frame_ok': 'Forbidden',
    'sec.test_bad': 'Not protected at this address. Use privadocpdf.com.br.', 'sec.test_unknown': 'Could not be checked. Look at your connection.',
    'sec.site': 'Protections of the site',
    'sec.csp_t': 'Sending is blocked', 'sec.csp': 'The site tells the browser to refuse connections, images and scripts from other addresses.',
    'sec.store_t': 'Nothing is kept', 'sec.store': 'Files live only in memory and are gone when you close the tab. The browser keeps only the site itself, to open without internet, and your preferences, such as the language.',
    'sec.track_t': 'No trackers', 'sec.track': 'No sign-up, no ads, no cookies and no visit analytics.',
    'sec.libs_t': 'Verified code', 'sec.libs': 'The libraries are served from this very site, in fixed versions identical to the published originals.',
    'sec.clean_t': 'Nothing hidden in the PDF', 'sec.clean': 'Redaction truly erases the content, photos become a PDF without the place and the date, and the site tells you if a PDF carries its author, attachments or hidden comments.',
    'sec.cam_t': 'Camera only while you use it', 'sec.cam': 'It turns off when you leave the tool. Microphone and location are forbidden on the whole site.',
    'sec.cf': 'Protections by Cloudflare', 'sec.cf_p': 'Cloudflare delivers the pages of the site to you. Your documents do not go through it.',
    'sec.tls_t': 'Encrypted connection', 'sec.tls': 'The site always opens over HTTPS, with TLS 1.3 in current browsers. Nobody on the same Wi-Fi can swap the page on its way.',
    'sec.ddos_t': 'Defense against attacks', 'sec.ddos': 'Attacks that try to bring the site down with too many visits (DDoS) are detected and stopped automatically.',
    'sec.cf_note': 'Cloudflare hosts the site, but does not certify or audit it.',
    'sec.you': 'What depends on you', 'sec.you_p': 'No site protects against everything. Take care of these:',
    'sec.you1': 'A device with a virus, or a malicious browser extension, can read what is on the screen.', 'sec.you2': 'The result is in the Downloads folder. On a shared computer, delete it after use.', 'sec.you3': 'When protecting a PDF, use a long password and send it through another channel.', 'sec.you4': 'Check the address: privadocpdf.com.br.',
    'sec.it': 'For the IT team', 'sec.it_p': 'On networks with a filter or an isolated browser, the site may not open. Allowing it is a decision of the company. What helps to evaluate it:',
    'sec.it1': 'Everything comes from one address, privadocpdf.com.br, over HTTPS. There is no other domain.', 'sec.it2': 'The tools use .js, .mjs, .wasm and .gz files. If one of them is blocked, they do not open.', 'sec.it3': 'The site only serves static files: no address receives uploads.',
    'sec.report': 'Open source', 'sec.report_p': 'Anyone can read the code and verify what is written here. Found a flaw? Tell us, without attaching documents.',
  },
  es: {
    'sec.title': 'Seguridad', 'sec.sub': 'Qué protege tus documentos aquí y cómo comprobarlo tú mismo.',
    'sec.more': 'Mira cómo', 'sec.all': 'Ver todas las protecciones',
    'sec.where': 'Tu documento no sale del dispositivo',
    'sec.where_p': 'Las herramientas se ejecutan dentro de tu navegador. Ningún servidor recibe el archivo, así que no existe una copia nuestra que pueda filtrarse.',
    'sec.stays': 'Se queda en tu dispositivo', 'sec.stays1': 'El archivo y su nombre', 'sec.stays2': 'Las fotos y la imagen de la cámara', 'sec.stays3': 'Las contraseñas que escribes', 'sec.stays4': 'El resultado',
    'sec.passes': 'Pasa por internet', 'sec.passes1': 'La página del sitio y las herramientas, que tú descargas', 'sec.passes2': 'El lector de texto del OCR, que se descarga al usarlo', 'sec.passes3': 'Tu dirección IP y la página abierta, como en cualquier sitio',
    'sec.test': 'Pruébalo ahora', 'sec.test_p': 'Esta página intenta hablar con otro sitio delante de ti, sin ningún dato tuyo. El navegador tiene que impedirlo.',
    'sec.test_btn': 'Hacer la prueba', 'sec.test_install': 'Cómo instalar', 'sec.test_again': 'Probar de nuevo', 'sec.test_wifi': 'Otra prueba: abre una herramienta, apaga internet y úsala con normalidad.',
    'sec.test_send': 'Enviar datos a otro sitio', 'sec.test_send_ok': 'Bloqueado por el navegador',
    'sec.test_code': 'Cargar código de otro sitio', 'sec.test_code_ok': 'Bloqueado por el navegador',
    'sec.test_https': 'Conexión con este sitio', 'sec.test_https_ok': 'Cifrada (HTTPS)',
    'sec.test_frame': 'Sitio falso que muestra esta página dentro', 'sec.test_frame_ok': 'Prohibido',
    'sec.test_bad': 'Sin protección en esta dirección. Usa privadocpdf.com.br.', 'sec.test_unknown': 'No se pudo comprobar. Revisa la conexión.',
    'sec.site': 'Protecciones del sitio',
    'sec.csp_t': 'Envío bloqueado', 'sec.csp': 'El sitio le dice al navegador que rechace conexiones, imágenes y scripts de otras direcciones.',
    'sec.store_t': 'Nada guardado', 'sec.store': 'Los archivos están solo en la memoria y desaparecen al cerrar la pestaña. El navegador guarda solo el propio sitio, para abrirse sin internet, y tus preferencias, como el idioma.',
    'sec.track_t': 'Sin rastreadores', 'sec.track': 'Sin registro, sin anuncios, sin cookies y sin herramientas de análisis de visitas.',
    'sec.libs_t': 'Código comprobado', 'sec.libs': 'Las bibliotecas se sirven desde este mismo sitio, en versiones fijas, idénticas a las originales publicadas.',
    'sec.clean_t': 'Nada oculto en el PDF', 'sec.clean': 'La redacción borra el contenido de verdad, las fotos pasan a PDF sin el lugar ni la fecha, y el sitio avisa si el PDF lleva autor, adjuntos o comentarios ocultos.',
    'sec.cam_t': 'Cámara solo cuando la usas', 'sec.cam': 'Se apaga al salir de la herramienta. El micrófono y la ubicación están prohibidos en todo el sitio.',
    'sec.cf': 'Protecciones de Cloudflare', 'sec.cf_p': 'Cloudflare te entrega las páginas del sitio. Tus documentos no pasan por ella.',
    'sec.tls_t': 'Conexión cifrada', 'sec.tls': 'El sitio se abre siempre con HTTPS, con TLS 1.3 en los navegadores actuales. Nadie en la misma red Wi-Fi puede cambiar la página por el camino.',
    'sec.ddos_t': 'Defensa contra ataques', 'sec.ddos': 'Los ataques que intentan tumbar el sitio con exceso de visitas (DDoS) se detectan y se frenan automáticamente.',
    'sec.cf_note': 'Cloudflare aloja el sitio, pero no lo certifica ni lo audita.',
    'sec.you': 'Lo que depende de ti', 'sec.you_p': 'Ningún sitio protege contra todo. Cuida estos puntos:',
    'sec.you1': 'Un dispositivo con virus, o una extensión del navegador maliciosa, puede leer lo que hay en la pantalla.', 'sec.you2': 'El resultado queda en la carpeta Descargas. En un ordenador compartido, bórralo después de usarlo.', 'sec.you3': 'Al proteger un PDF, usa una contraseña larga y envíala por otro canal.', 'sec.you4': 'Comprueba la dirección: privadocpdf.com.br.',
    'sec.it': 'Para el equipo de TI', 'sec.it_p': 'En redes con filtro o navegador aislado, el sitio puede no abrirse. Permitirlo es decisión de la empresa. Lo que ayuda a evaluarlo:',
    'sec.it1': 'Todo viene de una sola dirección, privadocpdf.com.br, por HTTPS. No hay otro dominio.', 'sec.it2': 'Las herramientas usan archivos .js, .mjs, .wasm y .gz. Si se bloquea uno, no se abren.', 'sec.it3': 'El sitio solo sirve archivos estáticos: ninguna dirección recibe envíos.',
    'sec.report': 'Código abierto', 'sec.report_p': 'Cualquiera puede leer el código y comprobar lo que se dice aquí. ¿Encontraste un fallo? Avísanos, sin adjuntar documentos.',
  },
});
