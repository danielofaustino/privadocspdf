// Tool id → folder of its page. Shared by the router and scripts/generate-pages.mjs.
// These are public addresses (search engines, bookmarks): do not rename them.
export const PAGES = {
  'ocr': 'ocr-pdf',
  'pdf-to-word': 'pdf-para-word',
  'images-to-pdf': 'imagem-para-pdf',
  'pdf-to-images': 'pdf-para-imagem',
  'extract-text': 'extrair-texto-pdf',
  'photo-to-pdf': 'foto-para-pdf',
  'scan': 'digitalizar-documento',
  'merge': 'juntar-pdf',
  'organize': 'organizar-pdf',
  'rotate': 'girar-pdf',
  'split': 'dividir-pdf',
  'watermark': 'marca-dagua-pdf',
  'page-numbers': 'numerar-pdf',
  'fill': 'preencher-pdf',
  'compress': 'comprimir-pdf',
  'crop': 'recortar-pdf',
  'redact': 'tarjar-pdf',
  'sign': 'assinar-pdf',
  'protect': 'proteger-pdf',
  'unlock': 'desbloquear-pdf',
  'security': 'seguranca', // not a tool: js/security.js
  'install': 'instalar', // not a tool: js/install-page.js
};

// Ids used by the old #/t/<id> links, from before the tool pages existed → current id.
export const LEGACY_IDS = {
  'pdf-word': 'pdf-to-word',
  'imagens-pdf': 'images-to-pdf',
  'pdf-imagens': 'pdf-to-images',
  'extrair-texto': 'extract-text',
  'foto-pdf': 'photo-to-pdf',
  'juntar': 'merge',
  'organizar': 'organize',
  'girar': 'rotate',
  'dividir': 'split',
  'marca-dagua': 'watermark',
  'numeros': 'page-numbers',
  'preencher': 'fill',
  'compactar': 'compress',
  'recortar': 'crop',
  'redigir': 'redact',
  'assinar': 'sign',
  'proteger': 'protect',
  'desbloquear': 'unlock',
};
