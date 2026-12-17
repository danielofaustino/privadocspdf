// i18n — Português / English / Español. All local; the choice stays in the browser.
// Flags as inline SVG (flag emoji do not show on Windows).

export const LANGUAGES = [
  { code: 'pt', name: 'Português', htmlLang: 'pt-BR', flag: flagBR() },
  { code: 'en', name: 'English', htmlLang: 'en', flag: flagUK() },
  { code: 'es', name: 'Español', htmlLang: 'es', flag: flagES() },
];

function flagBR() {
  return '<svg viewBox="0 0 24 16" class="flag"><rect width="24" height="16" rx="2" fill="#009b3a"/><path d="M12 2.2 21.4 8 12 13.8 2.6 8Z" fill="#ffdf00"/><circle cx="12" cy="8" r="3.1" fill="#002776"/></svg>';
}
function flagUK() {
  return '<svg viewBox="0 0 24 16" class="flag"><defs><clipPath id="rbuk"><rect width="24" height="16" rx="2"/></clipPath></defs><g clip-path="url(#rbuk)"><rect width="24" height="16" fill="#012169"/><path d="M0 0 24 16M24 0 0 16" stroke="#fff" stroke-width="3.2"/><path d="M0 0 24 16M24 0 0 16" stroke="#C8102E" stroke-width="1.6"/><path d="M12 0V16M0 8H24" stroke="#fff" stroke-width="5.2"/><path d="M12 0V16M0 8H24" stroke="#C8102E" stroke-width="3"/></g></svg>';
}
function flagES() {
  return '<svg viewBox="0 0 24 16" class="flag"><rect width="24" height="16" rx="2" fill="#c60b1e"/><rect y="4" width="24" height="8" fill="#ffc400"/></svg>';
}

// Kept in Portuguese on purpose: renaming it would lose the language people already chose.
const STORAGE_KEY = 'privadocspdf_idioma';

const DICT = {
  // =================================================================== PT
  pt: {
    'ui.search': 'Buscar ferramenta…', 'ui.search_aria': 'Buscar ferramenta',
    'ui.home': 'Início', 'ui.none': 'Nenhuma ferramenta encontrada.', 'ui.featured': 'Mais procuradas',
    'ui.sidebar_footer': 'Tudo roda no seu navegador.<br>Nada é enviado.',
    'picker.more': 'Adicionar mais arquivos',
    'picker.change': 'Trocar arquivo',
    'home.drop': 'Solte um arquivo para começar',
    'home.click': 'ou clique para escolher · PDF ou imagem',
    'home.tap': 'Escolher um arquivo',
    'home.tap_sub': 'PDF ou imagem, direto do seu aparelho',
    'home.what': 'O que você quer fazer?',
    'home.f1': 'Grátis, sem cadastro',
    'home.f2': 'Sem limite de uso',
    'home.f3': 'Código aberto',
    'home.all': 'Todas as ferramentas',
    'trust.title': 'Não precisa acreditar. Confira.',
    'trust.1': 'Abra uma ferramenta e espere alguns segundos.',
    'trust.2': 'Desligue o Wi-Fi ou ative o modo avião.',
    'trust.3': 'Use normalmente. Se o arquivo dependesse de um servidor, nada aconteceria.',
    'trust.check': 'O servidor só vê que a página foi aberta, como em qualquer site. Nunca o arquivo, nem o nome dele.',
    'trust.code': 'Ver o código no GitHub',
    'result.continue': 'Continuar com este arquivo',
    'result.continue_many': 'Continuar com estes arquivos',
    'footer.tools': 'Ferramentas',
    'footer.project': 'Projeto',
    'footer.code': 'Código no GitHub',
    'footer.problem': 'Relatar um problema',
    'footer.changelog': 'Novidades',
    'footer.support': 'Apoie o projeto',
    'ui.menu': 'Abrir menu', 'ui.language': 'Idioma',
    'ui.support': 'Pague-me um café', 'ui.support_t': 'Apoie o projeto', 'ui.support_br': 'Brasil · Pix ou cartão', 'ui.support_intl': 'Internacional · cartão',
    'support.title_result': 'Economizou seu tempo?', 'support.title_home': 'Este site ajuda você?',
    'support.invite_br': 'O site é grátis e sem anúncios. Um Pix ou cartão ajuda a manter assim.', 'support.invite_intl': 'O site é grátis e sem anúncios. Seu apoio ajuda a manter assim.',
    'ui.author': 'Feito por',
    'ui.badge': 'Nada é enviado', 'ui.badge_title': 'Todo o processamento é feito no seu navegador',
    'ui.file_warning': 'Esta página foi aberta direto do arquivo, e o navegador bloqueia partes do app assim. Use o site <b>privadocpdf.com.br</b> ou sirva a pasta <b>app</b> por HTTP.',
    'ui.tagline': 'Nada é enviado para a internet · seus PDFs são processados localmente no navegador.',
    'ui.credits': 'OCR: Tesseract · PDF: pdf.js e pdf-lib · Código aberto (MIT)', 'ui.version': 'Versão {v}',
    'group.convert': 'Converter', 'group.organize': 'Organizar', 'group.edit': 'Editar',

    'hero.badge': '100% no seu aparelho', 'hero.why': 'Por que é seguro',
    'hero.title': 'Ferramentas de PDF que não expõem seus dados',
    'hero.sub': 'Converta, organize e edite PDFs direto no navegador. Seus arquivos nunca saem do seu aparelho.',
    'hero.p1t': 'Nada é enviado', 'hero.p1': 'Os arquivos são processados na memória do navegador. Nenhum upload, nenhum servidor recebe seus documentos.',
    'hero.p2t': 'Funciona offline', 'hero.p2': 'Depois da primeira visita, o site abre e funciona até sem internet. Só o OCR precisa de internet no primeiro uso, para baixar o leitor de texto.',
    'hero.p3t': 'Não deixa rastro', 'hero.p3': 'Ao fechar a aba, seus arquivos somem: nada fica no servidor nem no navegador. Nenhum histórico.',
    'hero.p4t': 'Código aberto', 'hero.p4': 'O código é público e auditável. Sua equipe de TI pode verificar exatamente o que ele faz.',
    'strip.privacy': '<b>Privado:</b> este arquivo é processado só no seu navegador e não é enviado a lugar nenhum.',

    'form.files': 'Escolha os arquivos', 'form.options': 'Opções', 'form.run': 'Processar',
    'form.running': 'Processando…', 'form.failed': 'Não foi possível concluir. Veja o motivo abaixo.',
    'picker.drag': 'Arraste os arquivos para cá', 'picker.click': 'ou clique para procurar',
    'picker.tap_pdfs': 'Toque para escolher os PDFs', 'picker.tap_pdf': 'Toque para escolher o PDF', 'picker.tap_images': 'Toque para escolher as imagens',
    'picker.tap_order': 'depois você vê cada um e escolhe a ordem', 'picker.tap_sub': 'o arquivo fica só no seu aparelho',
    'picker.drag_pdfs': 'Arraste os PDFs', 'picker.click_short': 'ou clique para procurar',
    'picker.ignored': '{n} arquivo(s) ignorado(s) por não serem do tipo aceito.',
    'picker.remove': 'Remover',
    'result.saved': 'salvo na pasta Downloads', 'result.download': 'Baixar de novo', 'result.ready': 'pronto para salvar', 'result.share': 'Salvar ou enviar',
    'progress.done': 'Concluído.', 'progress.saving': 'Salvando…',

    'err.range': 'Intervalo inválido: "{p}"',
    'err.page': 'A página {n} não existe (o arquivo tem {total}).',
    'err.not_understood': 'Não entendi "{p}". Use algo como 3-5, 8, 10-',
    'err.no_page': 'Nenhuma página válida selecionada.',
    'err.open': 'não foi possível abrir este PDF. Ele pode estar danificado.',
    'err.locked': '{name}: este PDF tem senha. Use antes a ferramenta Desbloquear PDF.',
    'err.restricted': '{name}: quem criou este PDF não permite alterações. Peça uma versão sem essa restrição.',
    'err.image': 'Falha ao gerar imagem.',

    'tool.ocr.name': 'PDF pesquisável (OCR)', 'tool.ocr.summary': 'Lê o texto de PDFs escaneados para você buscar, selecionar e copiar.',
    'tool.merge.name': 'Juntar PDFs', 'tool.merge.summary': 'Combina vários PDFs em um só, na ordem que você escolher.',
    'tool.organize.name': 'Organizar páginas', 'tool.organize.summary': 'Reordene, gire ou exclua páginas. Também divide e extrai.',
    'tool.images-to-pdf.name': 'Imagens → PDF', 'tool.images-to-pdf.summary': 'Transforma JPG, PNG e outras imagens em um PDF, uma por página.',
    'tool.pdf-to-images.name': 'PDF → Imagens', 'tool.pdf-to-images.summary': 'Exporta cada página como PNG ou JPG (baixa tudo em um ZIP).',
    'tool.watermark.name': "Marca d'água", 'tool.watermark.summary': 'Carimba um texto (ex.: CONFIDENCIAL) em todas as páginas.',
    'tool.page-numbers.name': 'Números de página', 'tool.page-numbers.summary': 'Adiciona numeração no rodapé ou topo, com vários formatos.',
    'tool.extract-text.name': 'Extrair texto', 'tool.extract-text.summary': 'Salva o texto de um PDF como arquivo .txt (para PDFs com texto).',
    'tool.rotate.name': 'Girar PDF', 'tool.rotate.summary': 'Gira as páginas para a esquerda ou direita (90°, 180°).',
    'tool.split.name': 'Dividir PDF', 'tool.split.summary': 'Separa um PDF em vários: uma página por arquivo ou em blocos.',
    'tool.crop.name': 'Recortar PDF', 'tool.crop.summary': 'Corta as margens das páginas (útil para remover bordas em branco).',
    'tool.photo-to-pdf.name': 'Foto → PDF', 'tool.photo-to-pdf.summary': 'Fotografe documentos com a câmera e gere um PDF (ótimo no celular).',

    'field.pages': 'Páginas', 'field.pages_empty': 'Vazio = todas.', 'field.format': 'Formato', 'field.position': 'Posição',
    'field.resolution': 'Resolução', 'field.page_size': 'Tamanho da página', 'field.colors': 'Cores', 'field.color': 'Cor',
    'common.all_example': 'Todas (ex.: 1, 3-5)',

    'ocr.sel_t': 'Arraste os PDFs escaneados', 'ocr.ph_pages': 'Todas (ex.: 3-5, 8, 10-)',
    'ocr.language': 'Idioma do documento', 'ocr.lang_eng': 'Inglês', 'ocr.lang_por': 'Português', 'ocr.lang_engpor': 'Inglês + Português',
    'ocr.dpi200': '200 DPI (menor)', 'ocr.dpi300': '300 DPI (recomendado)', 'ocr.dpi400': '400 DPI (letras pequenas)',
    'ocr.color_gray': 'Tons de cinza (menor)', 'ocr.color_color': 'Colorido',
    'ocr.thicken_t': 'Reforçar letras finas ou serrilhadas', 'ocr.thicken_s': 'Ajuda em fax e cópias ruins. A imagem salva continua a original.',
    'ocr.review_t': 'Revisar o texto antes de salvar', 'ocr.review_s': 'Destaca leituras duvidosas para você corrigir (ideal para lotes e datas).',
    'ocr.action': 'Gerar PDF pesquisável',
    'ocr.prepare': 'Preparando o leitor de texto ({i}/{n})…',
    'ocr.opening': '{r}: abrindo o PDF…', 'ocr.prepare_page': '{r}: preparando página {n} ({k} de {total})…',
    'ocr.read': '{r}: texto lido em {c} de {total} página(s)…', 'ocr.building': '{r}: montando o PDF final…',
    'ocr.skipped': 'Arquivo pulado: {name}', 'ocr.warnings': 'Concluído com avisos (veja acima).', 'ocr.ok': 'Concluído. Arquivos na pasta Downloads.',
    'review.search': 'Buscar no texto lido (ex.: lote, data)', 'review.pages': 'Páginas', 'review.doubtful': 'Palavras duvidosas nesta página',
    'review.save': 'Salvar PDF', 'review.skip': 'Pular este arquivo', 'review.title': 'Revisão: {name}',
    'review.help': 'Clique em qualquer palavra para corrigir. Caixas <span class="tag low">vermelhas</span> e <span class="tag medium">amarelas</span> são leituras duvidosas; <span class="tag ok">verdes</span> foram corrigidas.',
    'review.show': 'Mostrar texto lido sobre a imagem', 'review.no_doubts': 'Nenhuma palavra duvidosa nesta página.',
    'review.ok': 'OK', 'review.undo': 'Desfazer', 'review.page': 'Página {n}', 'review.correction': 'Correção',
    'review.conf': 'Confiança {c}%', 'review.conf_orig': 'Confiança {c}% · original: "{o}"', 'review.read': 'Lido: "{t}" (confiança {c}%)',
    'review.not_found': 'Não encontrado no texto lido. Se aparece na imagem, o OCR pode ter lido errado: procure na página e corrija.',
    'review.occurrences': 'Página {n}: {c} ocorrência(s), ex. "{ex}"',

    'merge.sel_t': 'Arraste os PDFs para cá', 'merge.sel_s': 'depois você vê cada um e escolhe a ordem',
    'merge.action': 'Juntar em um PDF', 'merge.hint': 'Os números mostram a ordem no arquivo final.',
    'merge.minimum': 'Escolha pelo menos 2 PDFs para juntar.', 'merge.merging': 'Juntando {name}…', 'merge.pages': 'Concluído: {n} páginas.',

    'organize.sel_t': 'Arraste um PDF para organizar', 'organize.choose': 'Escolha o PDF', 'organize.opening': 'Abrindo o PDF…',
    'organize.organize': 'Organize as páginas',
    'organize.before': 'Mover para antes', 'organize.after': 'Mover para depois',
    'organize.hint': 'Arraste ou use ◀ ▶ para reordenar. Em cada página: ⟲ ⟳ para girar, ✕ para excluir, ★ para marcar (usado em "extrair").',
    'organize.save': 'Salvar', 'organize.save_organized': 'Salvar PDF organizado', 'organize.extract': 'Salvar só as páginas marcadas (extrair)',
    'organize.thumbnails': 'Gerando miniaturas… {i}/{n}', 'organize.rotate_left': 'Girar à esquerda', 'organize.rotate_right': 'Girar à direita',
    'organize.mark': 'Marcar página', 'organize.delete': 'Excluir', 'organize.page': 'pág. {n}', 'organize.all_deleted': 'Todas as páginas foram excluídas.',
    'organize.mark_one': 'Marque ao menos uma página (★) para extrair.', 'organize.no_page': 'Não há páginas para salvar.',

    'to_pdf.sel_t': 'Arraste as imagens', 'to_pdf.sel_s': 'JPG, PNG, WEBP… arraste para ordenar',
    'to_pdf.size_fit': 'Do tamanho de cada imagem', 'to_pdf.size_a4': 'A4 retrato', 'to_pdf.size_a4p': 'A4 paisagem',
    'to_pdf.margin': 'Margem (no A4)', 'to_pdf.m0': 'Sem margem', 'to_pdf.m10': 'Margem 10 mm', 'to_pdf.m20': 'Margem 20 mm',
    'to_pdf.action': 'Criar PDF', 'to_pdf.add': 'Adicionando {name}…', 'to_pdf.not_supported': '{name}: formato de imagem não suportado.',
    'to_pdf.none': 'Nenhuma imagem pôde ser adicionada.', 'to_pdf.pages': 'Concluído: {n} página(s).',

    'to_images.dpi100': '100 DPI (tela)', 'to_images.dpi150': '150 DPI (recomendado)', 'to_images.dpi200': '200 DPI (impressão)',
    'to_images.png': 'PNG (sem perda)', 'to_images.jpg': 'JPG (menor)', 'to_images.action': 'Gerar imagens',
    'to_images.page': '{name}: página {i}/{total}…', 'to_images.zip': 'Montando o ZIP…', 'to_images.done': 'Concluído: {n} imagem(ns).',

    'watermark.ph': 'CONFIDENCIAL', 'watermark.text': 'Texto', 'watermark.pos_diagonal': 'Diagonal no centro', 'watermark.pos_bottom': 'Rodapé', 'watermark.pos_top': 'Topo',
    'watermark.strength': 'Intensidade', 'watermark.light': 'Bem suave', 'watermark.medium': 'Suave', 'watermark.strong': 'Forte',
    'watermark.gray': 'Cinza', 'watermark.red': 'Vermelho', 'watermark.blue': 'Azul', 'watermark.action': "Aplicar marca d'água",

    'numbers.format': 'Formato', 'numbers.f1': '1, 2, 3…', 'numbers.f2': 'Página 1, Página 2…', 'numbers.f3': '1 / 10', 'numbers.f4': 'Página 1 de 10',
    'numbers.fmt1': '{n}', 'numbers.fmt2': 'Pagina {n}', 'numbers.fmt3': '{n} / {t}', 'numbers.fmt4': 'Pagina {n} de {t}',
    'numbers.pos_bc': 'Rodapé centro', 'numbers.pos_br': 'Rodapé direita', 'numbers.pos_bl': 'Rodapé esquerda', 'numbers.pos_tc': 'Topo centro', 'numbers.pos_tr': 'Topo direita',
    'numbers.start': 'Começar em', 'numbers.small': 'Pequeno', 'numbers.medium': 'Médio', 'numbers.large': 'Grande', 'numbers.action': 'Numerar páginas',

    'extract.action': 'Extrair texto', 'extract.hint': 'Funciona com PDFs que já têm texto. Se o PDF for escaneado (só imagem), use antes a ferramenta <b>PDF pesquisável (OCR)</b>.',
    'extract.page': 'Página {n}', 'extract.too_little': '{name}: quase nenhum texto encontrado. Parece escaneado — use a ferramenta de OCR primeiro.',


    'rotate.direction': 'Girar para', 'rotate.right': 'Direita (90°)', 'rotate.left': 'Esquerda (90°)', 'rotate.180': 'De cabeça para baixo (180°)', 'rotate.action': 'Girar',
    'split.how': 'Como dividir', 'split.each': 'Uma página por arquivo', 'split.blocks': 'Em blocos de N páginas', 'split.per_block': 'Páginas por bloco',
    'split.action': 'Dividir', 'split.created': '{name}: {n} arquivos gerados.',
    'crop.choose': 'Escolha o PDF', 'crop.sel_t': 'Arraste um PDF',
    'crop.adjust': 'Ajuste as margens a cortar', 'crop.hint': 'O retângulo mostra o que vai sobrar. As margens valem para todas as páginas. O que fica de fora some da tela, mas continua no arquivo: para apagar de verdade, use Ocultar dados.',
    'crop.top': 'Cima', 'crop.bottom': 'Baixo', 'crop.left': 'Esquerda', 'crop.right': 'Direita', 'crop.mm': '{side} (mm)',
    'crop.save': 'Salvar', 'crop.action': 'Recortar e salvar', 'crop.margin_too_big': 'As margens removem a página inteira. Reduza os valores.',
    'photo.choose': 'Fotografe ou escolha as imagens', 'photo.open_camera': '📷 Abrir câmera', 'photo.take': 'Capturar foto',
    'photo.close_camera': 'Fechar câmera', 'photo.pick': 'Ou escolher imagens', 'photo.no_camera': 'Não foi possível abrir a câmera (permissão negada ou sem câmera). Use "Escolher imagens".',
    'photo.size': 'Tamanho da página', 'photo.a4': 'A4 retrato', 'photo.fit': 'Do tamanho da foto', 'photo.generate': 'Gerar PDF',
    'photo.photo': 'Foto {n}', 'photo.filename': 'documento_fotografado.pdf',
    'filename.merged': 'documento_unido.pdf', 'filename.images': 'imagens.pdf', 'filename.images_zip': 'imagens_pdf.zip',
    'suffix.watermark': 'marca', 'suffix.numbered': 'numerado', 'suffix.compressed': 'compactado', 'suffix.organized': 'organizado', 'suffix.extracted': 'extraido',
    'suffix.rotated': 'girado', 'suffix.split': 'dividido', 'suffix.cropped': 'recortado',
  },
};

DICT.en = {
  'ui.search': 'Search tools…', 'ui.search_aria': 'Search tools',
  'ui.home': 'Home', 'ui.none': 'No tools found.', 'ui.featured': 'Most wanted',
  'ui.sidebar_footer': 'Everything runs in your browser.<br>Nothing is uploaded.',
  'picker.more': 'Add more files',
  'picker.change': 'Change file',
  'home.drop': 'Drop a file to get started',
  'home.click': 'or click to choose · PDF or image',
  'home.tap': 'Choose a file',
  'home.tap_sub': 'PDF or image, straight from your device',
  'home.what': 'What do you want to do?',
  'home.f1': 'Free, no sign-up',
  'home.f2': 'No usage limits',
  'home.f3': 'Open source',
  'home.all': 'All tools',
  'trust.title': 'Don’t take our word for it. Check.',
  'trust.1': 'Open a tool and wait a few seconds.',
  'trust.2': 'Turn off Wi-Fi or switch on airplane mode.',
  'trust.3': 'Use it as usual. If the file needed a server, nothing would happen.',
  'trust.check': 'The server only sees that the page was opened, like any website. Never the file, nor its name.',
  'trust.code': 'See the code on GitHub',
  'result.continue': 'Continue with this file',
  'result.continue_many': 'Continue with these files',
  'footer.tools': 'Tools',
  'footer.project': 'Project',
  'footer.code': 'Code on GitHub',
  'footer.problem': 'Report a problem',
  'footer.changelog': 'What’s new',
  'footer.support': 'Support the project',
  'ui.menu': 'Open menu', 'ui.language': 'Language',
  'ui.support': 'Buy me a coffee', 'ui.support_t': 'Support the project', 'ui.support_br': 'Brazil · Pix or card', 'ui.support_intl': 'International · card',
  'support.title_result': 'Saved you time?', 'support.title_home': 'Is this site useful to you?',
  'support.invite_br': 'It is free and has no ads. A Pix or card payment helps keep it that way.', 'support.invite_intl': 'It is free and has no ads. Your support helps keep it that way.',
  'ui.author': 'Made by',
  'ui.badge': 'Nothing is uploaded', 'ui.badge_title': 'All processing happens in your browser',
  'ui.file_warning': 'This page was opened straight from the file, and the browser blocks parts of the app that way. Use the <b>privadocpdf.com.br</b> site or serve the <b>app</b> folder over HTTP.',
  'ui.tagline': 'Nothing is uploaded · your PDFs are processed locally in the browser.',
  'ui.credits': 'OCR: Tesseract · PDF: pdf.js and pdf-lib · Open source (MIT)', 'ui.version': 'Version {v}',
  'group.convert': 'Convert', 'group.organize': 'Organize', 'group.edit': 'Edit',

  'hero.badge': '100% on your device', 'hero.why': 'Why it is safe',
  'hero.title': 'PDF tools that never expose your data',
  'hero.sub': 'Convert, organize and edit PDFs right in your browser. Your files never leave your device.',
  'hero.p1t': 'Nothing is uploaded', 'hero.p1': 'Files are processed in the browser’s memory. No upload, no server ever receives your documents.',
  'hero.p2t': 'Works offline', 'hero.p2': 'After the first visit, the site opens and works even without internet. Only OCR needs a connection the first time, to download the text reader.',
  'hero.p3t': 'Leaves no trace', 'hero.p3': 'When you close the tab, your files are gone: nothing stays on a server or in the browser. No history.',
  'hero.p4t': 'Open source', 'hero.p4': 'The code is public and auditable. Your IT team can verify exactly what it does.',
  'strip.privacy': '<b>Private:</b> this file is processed only in your browser and is not sent anywhere.',

  'form.files': 'Choose the files', 'form.options': 'Options', 'form.run': 'Process',
  'form.running': 'Processing…', 'form.failed': 'Could not finish. See the reason below.',
  'picker.drag': 'Drag your files here', 'picker.click': 'or click to browse',
  'picker.tap_pdfs': 'Tap to choose the PDFs', 'picker.tap_pdf': 'Tap to choose the PDF', 'picker.tap_images': 'Tap to choose the images',
  'picker.tap_order': 'then see each one and choose the order', 'picker.tap_sub': 'the file stays on your device',
  'picker.drag_pdfs': 'Drag the PDFs here', 'picker.click_short': 'or click to browse',
  'picker.ignored': '{n} file(s) ignored for not being an accepted type.',
  'picker.remove': 'Remove',
  'result.saved': 'saved to your Downloads folder', 'result.download': 'Download again', 'result.ready': 'ready to save', 'result.share': 'Save or send',
  'progress.done': 'Done.', 'progress.saving': 'Saving…',

  'err.range': 'Invalid range: "{p}"',
  'err.page': 'Page {n} does not exist (the file has {total}).',
  'err.not_understood': 'Could not read "{p}". Try something like 3-5, 8, 10-',
  'err.no_page': 'No valid page selected.',
  'err.open': 'could not open this PDF. It may be damaged.',
  'err.locked': '{name}: this PDF has a password. Use the Unlock PDF tool first.',
  'err.restricted': '{name}: the author of this PDF does not allow changes. Ask for a version without that restriction.',
  'err.image': 'Could not generate image.',

  'tool.ocr.name': 'Searchable PDF (OCR)', 'tool.ocr.summary': 'Reads the text of scanned PDFs so you can search, select and copy it.',
  'tool.merge.name': 'Merge PDFs', 'tool.merge.summary': 'Combine several PDFs into one, in the order you choose.',
  'tool.organize.name': 'Organize pages', 'tool.organize.summary': 'Reorder, rotate or delete pages. Also splits and extracts.',
  'tool.images-to-pdf.name': 'Images → PDF', 'tool.images-to-pdf.summary': 'Turn JPG, PNG and other images into a PDF, one per page.',
  'tool.pdf-to-images.name': 'PDF → Images', 'tool.pdf-to-images.summary': 'Export each page as PNG or JPG (download it all in a ZIP).',
  'tool.watermark.name': 'Watermark', 'tool.watermark.summary': 'Stamp text (e.g. CONFIDENTIAL) on every page.',
  'tool.page-numbers.name': 'Page numbers', 'tool.page-numbers.summary': 'Add numbering in the footer or header, with several formats.',
  'tool.extract-text.name': 'Extract text', 'tool.extract-text.summary': 'Save a PDF’s text as a .txt file (for PDFs that already have text).',
  'tool.rotate.name': 'Rotate PDF', 'tool.rotate.summary': 'Rotate pages left or right (90°, 180°).',
  'tool.split.name': 'Split PDF', 'tool.split.summary': 'Split a PDF into several: one page per file or in blocks.',
  'tool.crop.name': 'Crop PDF', 'tool.crop.summary': 'Trim the page margins (handy to remove white borders).',
  'tool.photo-to-pdf.name': 'Photo → PDF', 'tool.photo-to-pdf.summary': 'Snap documents with the camera and build a PDF (great on mobile).',

  'field.pages': 'Pages', 'field.pages_empty': 'Empty = all.', 'field.format': 'Format', 'field.position': 'Position',
  'field.resolution': 'Resolution', 'field.page_size': 'Page size', 'field.colors': 'Colors', 'field.color': 'Color',
  'common.all_example': 'All (e.g. 1, 3-5)',

  'ocr.sel_t': 'Drag the scanned PDFs here', 'ocr.ph_pages': 'All (e.g. 3-5, 8, 10-)',
  'ocr.language': 'Document language', 'ocr.lang_eng': 'English', 'ocr.lang_por': 'Portuguese', 'ocr.lang_engpor': 'English + Portuguese',
  'ocr.dpi200': '200 DPI (smaller)', 'ocr.dpi300': '300 DPI (recommended)', 'ocr.dpi400': '400 DPI (small type)',
  'ocr.color_gray': 'Grayscale (smaller)', 'ocr.color_color': 'Color',
  'ocr.thicken_t': 'Thicken thin or jagged letters', 'ocr.thicken_s': 'Helps with faxes and poor copies. The saved image stays the original.',
  'ocr.review_t': 'Review the text before saving', 'ocr.review_s': 'Highlights low-confidence words for you to fix (ideal for lot numbers and dates).',
  'ocr.action': 'Generate searchable PDF',
  'ocr.prepare': 'Preparing the text reader ({i}/{n})…',
  'ocr.opening': '{r}: opening the PDF…', 'ocr.prepare_page': '{r}: preparing page {n} ({k} of {total})…',
  'ocr.read': '{r}: text read on {c} of {total} page(s)…', 'ocr.building': '{r}: building the final PDF…',
  'ocr.skipped': 'File skipped: {name}', 'ocr.warnings': 'Finished with warnings (see above).', 'ocr.ok': 'Done. Files are in your Downloads folder.',
  'review.search': 'Search the read text (e.g. lot, date)', 'review.pages': 'Pages', 'review.doubtful': 'Low-confidence words on this page',
  'review.save': 'Save PDF', 'review.skip': 'Skip this file', 'review.title': 'Review: {name}',
  'review.help': 'Click any word to fix it. <span class="tag low">Red</span> and <span class="tag medium">yellow</span> boxes are low-confidence reads; <span class="tag ok">green</span> ones were corrected.',
  'review.show': 'Show the read text over the image', 'review.no_doubts': 'No low-confidence words on this page.',
  'review.ok': 'OK', 'review.undo': 'Undo', 'review.page': 'Page {n}', 'review.correction': 'Correction',
  'review.conf': 'Confidence {c}%', 'review.conf_orig': 'Confidence {c}% · original: "{o}"', 'review.read': 'Read: "{t}" (confidence {c}%)',
  'review.not_found': 'Not found in the read text. If it appears in the image, OCR may have misread it: find it on the page and fix it.',
  'review.occurrences': 'Page {n}: {c} match(es), e.g. "{ex}"',

  'merge.sel_t': 'Drag the PDFs here', 'merge.sel_s': 'then see each one and choose the order',
  'merge.action': 'Merge into one PDF', 'merge.hint': 'The numbers show the order in the final file.',
  'merge.minimum': 'Choose at least 2 PDFs to merge.', 'merge.merging': 'Merging {name}…', 'merge.pages': 'Done: {n} pages.',

  'organize.sel_t': 'Drag a PDF to organize', 'organize.choose': 'Choose the PDF', 'organize.opening': 'Opening the PDF…',
  'organize.organize': 'Organize the pages',
  'organize.before': 'Move earlier', 'organize.after': 'Move later',
  'organize.hint': 'Drag or use ◀ ▶ to reorder. On each page: ⟲ ⟳ to rotate, ✕ to delete, ★ to mark (used in "extract").',
  'organize.save': 'Save', 'organize.save_organized': 'Save organized PDF', 'organize.extract': 'Save only the marked pages (extract)',
  'organize.thumbnails': 'Generating thumbnails… {i}/{n}', 'organize.rotate_left': 'Rotate left', 'organize.rotate_right': 'Rotate right',
  'organize.mark': 'Mark page', 'organize.delete': 'Delete', 'organize.page': 'p. {n}', 'organize.all_deleted': 'All pages were deleted.',
  'organize.mark_one': 'Mark at least one page (★) to extract.', 'organize.no_page': 'There are no pages to save.',

  'to_pdf.sel_t': 'Drag the images here', 'to_pdf.sel_s': 'JPG, PNG, WEBP… drag to order',
  'to_pdf.size_fit': 'Size of each image', 'to_pdf.size_a4': 'A4 portrait', 'to_pdf.size_a4p': 'A4 landscape',
  'to_pdf.margin': 'Margin (on A4)', 'to_pdf.m0': 'No margin', 'to_pdf.m10': '10 mm margin', 'to_pdf.m20': '20 mm margin',
  'to_pdf.action': 'Create PDF', 'to_pdf.add': 'Adding {name}…', 'to_pdf.not_supported': '{name}: unsupported image format.',
  'to_pdf.none': 'No image could be added.', 'to_pdf.pages': 'Done: {n} page(s).',

  'to_images.dpi100': '100 DPI (screen)', 'to_images.dpi150': '150 DPI (recommended)', 'to_images.dpi200': '200 DPI (print)',
  'to_images.png': 'PNG (lossless)', 'to_images.jpg': 'JPG (smaller)', 'to_images.action': 'Generate images',
  'to_images.page': '{name}: page {i}/{total}…', 'to_images.zip': 'Building the ZIP…', 'to_images.done': 'Done: {n} image(s).',

  'watermark.ph': 'CONFIDENTIAL', 'watermark.text': 'Text', 'watermark.pos_diagonal': 'Diagonal, centered', 'watermark.pos_bottom': 'Footer', 'watermark.pos_top': 'Header',
  'watermark.strength': 'Intensity', 'watermark.light': 'Very light', 'watermark.medium': 'Light', 'watermark.strong': 'Strong',
  'watermark.gray': 'Gray', 'watermark.red': 'Red', 'watermark.blue': 'Blue', 'watermark.action': 'Apply watermark',

  'numbers.format': 'Format', 'numbers.f1': '1, 2, 3…', 'numbers.f2': 'Page 1, Page 2…', 'numbers.f3': '1 / 10', 'numbers.f4': 'Page 1 of 10',
  'numbers.fmt1': '{n}', 'numbers.fmt2': 'Page {n}', 'numbers.fmt3': '{n} / {t}', 'numbers.fmt4': 'Page {n} of {t}',
  'numbers.pos_bc': 'Footer center', 'numbers.pos_br': 'Footer right', 'numbers.pos_bl': 'Footer left', 'numbers.pos_tc': 'Header center', 'numbers.pos_tr': 'Header right',
  'numbers.start': 'Start at', 'numbers.small': 'Small', 'numbers.medium': 'Medium', 'numbers.large': 'Large', 'numbers.action': 'Number pages',

  'extract.action': 'Extract text', 'extract.hint': 'Works with PDFs that already have text. If the PDF is scanned (image only), run the <b>Searchable PDF (OCR)</b> tool first.',
  'extract.page': 'Page {n}', 'extract.too_little': '{name}: almost no text found. Looks scanned — use the OCR tool first.',


  'rotate.direction': 'Rotate to', 'rotate.right': 'Right (90°)', 'rotate.left': 'Left (90°)', 'rotate.180': 'Upside down (180°)', 'rotate.action': 'Rotate',
  'split.how': 'How to split', 'split.each': 'One page per file', 'split.blocks': 'In blocks of N pages', 'split.per_block': 'Pages per block',
  'split.action': 'Split', 'split.created': '{name}: {n} files generated.',
  'crop.choose': 'Choose the PDF', 'crop.sel_t': 'Drag a PDF here',
  'crop.adjust': 'Adjust the margins to cut', 'crop.hint': 'The rectangle shows what will remain. Margins apply to every page. What is left out disappears from view but stays in the file: to erase it for good, use Redact.',
  'crop.top': 'Top', 'crop.bottom': 'Bottom', 'crop.left': 'Left', 'crop.right': 'Right', 'crop.mm': '{side} (mm)',
  'crop.save': 'Save', 'crop.action': 'Crop and save', 'crop.margin_too_big': 'The margins remove the whole page. Lower the values.',
  'photo.choose': 'Take photos or choose images', 'photo.open_camera': '📷 Open camera', 'photo.take': 'Capture photo',
  'photo.close_camera': 'Close camera', 'photo.pick': 'Or choose images', 'photo.no_camera': 'Could not open the camera (permission denied or no camera). Use "Choose images".',
  'photo.size': 'Page size', 'photo.a4': 'A4 portrait', 'photo.fit': 'Photo size', 'photo.generate': 'Generate PDF',
  'photo.photo': 'Photo {n}', 'photo.filename': 'scanned_document.pdf',
  'filename.merged': 'merged_document.pdf', 'filename.images': 'images.pdf', 'filename.images_zip': 'pdf_images.zip',
  'suffix.watermark': 'watermark', 'suffix.numbered': 'numbered', 'suffix.compressed': 'compressed', 'suffix.organized': 'organized', 'suffix.extracted': 'extracted',
  'suffix.rotated': 'rotated', 'suffix.split': 'split', 'suffix.cropped': 'cropped',
};

DICT.es = {
  'ui.search': 'Buscar herramienta…', 'ui.search_aria': 'Buscar herramienta',
  'ui.home': 'Inicio', 'ui.none': 'No se encontraron herramientas.', 'ui.featured': 'Más buscadas',
  'ui.sidebar_footer': 'Todo se ejecuta en tu navegador.<br>Nada se envía.',
  'picker.more': 'Añadir más archivos',
  'picker.change': 'Cambiar archivo',
  'home.drop': 'Suelta un archivo para empezar',
  'home.click': 'o haz clic para elegir · PDF o imagen',
  'home.tap': 'Elegir un archivo',
  'home.tap_sub': 'PDF o imagen, directo desde tu dispositivo',
  'home.what': '¿Qué quieres hacer?',
  'home.f1': 'Gratis, sin registro',
  'home.f2': 'Sin límite de uso',
  'home.f3': 'Código abierto',
  'home.all': 'Todas las herramientas',
  'trust.title': 'No hace falta creernos. Compruébalo.',
  'trust.1': 'Abre una herramienta y espera unos segundos.',
  'trust.2': 'Apaga el Wi-Fi o activa el modo avión.',
  'trust.3': 'Úsala con normalidad. Si el archivo dependiera de un servidor, no pasaría nada.',
  'trust.check': 'El servidor solo ve que se abrió la página, como en cualquier sitio. Nunca el archivo ni su nombre.',
  'trust.code': 'Ver el código en GitHub',
  'result.continue': 'Continuar con este archivo',
  'result.continue_many': 'Continuar con estos archivos',
  'footer.tools': 'Herramientas',
  'footer.project': 'Proyecto',
  'footer.code': 'Código en GitHub',
  'footer.problem': 'Informar de un problema',
  'footer.changelog': 'Novedades',
  'footer.support': 'Apoya el proyecto',
  'ui.menu': 'Abrir menú', 'ui.language': 'Idioma',
  'ui.support': 'Invítame un café', 'ui.support_t': 'Apoya el proyecto', 'ui.support_br': 'Brasil · Pix o tarjeta', 'ui.support_intl': 'Internacional · tarjeta',
  'support.title_result': '¿Te ahorró tiempo?', 'support.title_home': '¿Te sirve este sitio?',
  'support.invite_br': 'Es gratis y sin anuncios. Un Pix o tarjeta ayuda a mantenerlo así.', 'support.invite_intl': 'Es gratis y sin anuncios. Tu apoyo ayuda a mantenerlo así.',
  'ui.author': 'Hecho por',
  'ui.badge': 'Nada se envía', 'ui.badge_title': 'Todo el procesamiento ocurre en tu navegador',
  'ui.file_warning': 'Esta página se abrió directamente desde el archivo, y el navegador bloquea partes de la app así. Usa el sitio <b>privadocpdf.com.br</b> o sirve la carpeta <b>app</b> por HTTP.',
  'ui.tagline': 'Nada se envía a internet · tus PDF se procesan localmente en el navegador.',
  'ui.credits': 'OCR: Tesseract · PDF: pdf.js y pdf-lib · Código abierto (MIT)', 'ui.version': 'Versión {v}',
  'group.convert': 'Convertir', 'group.organize': 'Organizar', 'group.edit': 'Editar',

  'hero.badge': '100% en tu dispositivo', 'hero.why': 'Por qué es seguro',
  'hero.title': 'Herramientas de PDF que no exponen tus datos',
  'hero.sub': 'Convierte, organiza y edita PDF directamente en el navegador. Tus archivos nunca salen de tu dispositivo.',
  'hero.p1t': 'Nada se envía', 'hero.p1': 'Los archivos se procesan en la memoria del navegador. Sin subidas, ningún servidor recibe tus documentos.',
  'hero.p2t': 'Funciona sin conexión', 'hero.p2': 'Después de la primera visita, el sitio se abre y funciona incluso sin internet. Solo el OCR necesita conexión la primera vez, para descargar el lector de texto.',
  'hero.p3t': 'No deja rastro', 'hero.p3': 'Al cerrar la pestaña, tus archivos desaparecen: nada queda en el servidor ni en el navegador. Sin historial.',
  'hero.p4t': 'Código abierto', 'hero.p4': 'El código es público y auditable. Tu equipo de TI puede verificar exactamente qué hace.',
  'strip.privacy': '<b>Privado:</b> este archivo se procesa solo en tu navegador y no se envía a ningún sitio.',

  'form.files': 'Elige los archivos', 'form.options': 'Opciones', 'form.run': 'Procesar',
  'form.running': 'Procesando…', 'form.failed': 'No se pudo completar. Mira el motivo abajo.',
  'picker.drag': 'Arrastra tus archivos aquí', 'picker.click': 'o haz clic para buscar',
  'picker.tap_pdfs': 'Toca para elegir los PDF', 'picker.tap_pdf': 'Toca para elegir el PDF', 'picker.tap_images': 'Toca para elegir las imágenes',
  'picker.tap_order': 'luego ves cada uno y eliges el orden', 'picker.tap_sub': 'el archivo se queda en tu dispositivo',
  'picker.drag_pdfs': 'Arrastra los PDF', 'picker.click_short': 'o haz clic para buscar',
  'picker.ignored': '{n} archivo(s) ignorado(s) por no ser del tipo aceptado.',
  'picker.remove': 'Quitar',
  'result.saved': 'guardado en la carpeta Descargas', 'result.download': 'Descargar de nuevo', 'result.ready': 'listo para guardar', 'result.share': 'Guardar o enviar',
  'progress.done': 'Listo.', 'progress.saving': 'Guardando…',

  'err.range': 'Intervalo inválido: "{p}"',
  'err.page': 'La página {n} no existe (el archivo tiene {total}).',
  'err.not_understood': 'No entendí "{p}". Prueba algo como 3-5, 8, 10-',
  'err.no_page': 'Ninguna página válida seleccionada.',
  'err.open': 'no se pudo abrir este PDF. Puede estar dañado.',
  'err.locked': '{name}: este PDF tiene contraseña. Usa antes la herramienta Desbloquear PDF.',
  'err.restricted': '{name}: quien creó este PDF no permite cambios. Pide una versión sin esa restricción.',
  'err.image': 'No se pudo generar la imagen.',

  'tool.ocr.name': 'PDF con búsqueda (OCR)', 'tool.ocr.summary': 'Lee el texto de PDF escaneados para que puedas buscar, seleccionar y copiar.',
  'tool.merge.name': 'Unir PDF', 'tool.merge.summary': 'Combina varios PDF en uno, en el orden que elijas.',
  'tool.organize.name': 'Organizar páginas', 'tool.organize.summary': 'Reordena, gira o elimina páginas. También divide y extrae.',
  'tool.images-to-pdf.name': 'Imágenes → PDF', 'tool.images-to-pdf.summary': 'Convierte JPG, PNG y otras imágenes en un PDF, una por página.',
  'tool.pdf-to-images.name': 'PDF → Imágenes', 'tool.pdf-to-images.summary': 'Exporta cada página como PNG o JPG (todo en un ZIP).',
  'tool.watermark.name': 'Marca de agua', 'tool.watermark.summary': 'Estampa un texto (ej.: CONFIDENCIAL) en todas las páginas.',
  'tool.page-numbers.name': 'Números de página', 'tool.page-numbers.summary': 'Agrega numeración en el pie o encabezado, con varios formatos.',
  'tool.extract-text.name': 'Extraer texto', 'tool.extract-text.summary': 'Guarda el texto de un PDF como archivo .txt (para PDF con texto).',
  'tool.rotate.name': 'Girar PDF', 'tool.rotate.summary': 'Gira las páginas a la izquierda o derecha (90°, 180°).',
  'tool.split.name': 'Dividir PDF', 'tool.split.summary': 'Separa un PDF en varios: una página por archivo o en bloques.',
  'tool.crop.name': 'Recortar PDF', 'tool.crop.summary': 'Corta los márgenes de las páginas (útil para quitar bordes en blanco).',
  'tool.photo-to-pdf.name': 'Foto → PDF', 'tool.photo-to-pdf.summary': 'Fotografía documentos con la cámara y genera un PDF (ideal en el móvil).',

  'field.pages': 'Páginas', 'field.pages_empty': 'Vacío = todas.', 'field.format': 'Formato', 'field.position': 'Posición',
  'field.resolution': 'Resolución', 'field.page_size': 'Tamaño de página', 'field.colors': 'Colores', 'field.color': 'Color',
  'common.all_example': 'Todas (ej.: 1, 3-5)',

  'ocr.sel_t': 'Arrastra los PDF escaneados', 'ocr.ph_pages': 'Todas (ej.: 3-5, 8, 10-)',
  'ocr.language': 'Idioma del documento', 'ocr.lang_eng': 'Inglés', 'ocr.lang_por': 'Portugués', 'ocr.lang_engpor': 'Inglés + Portugués',
  'ocr.dpi200': '200 DPI (menor)', 'ocr.dpi300': '300 DPI (recomendado)', 'ocr.dpi400': '400 DPI (letra pequeña)',
  'ocr.color_gray': 'Escala de grises (menor)', 'ocr.color_color': 'Color',
  'ocr.thicken_t': 'Reforzar letras finas o irregulares', 'ocr.thicken_s': 'Ayuda en faxes y copias malas. La imagen guardada sigue siendo la original.',
  'ocr.review_t': 'Revisar el texto antes de guardar', 'ocr.review_s': 'Resalta lecturas dudosas para que las corrijas (ideal para lotes y fechas).',
  'ocr.action': 'Generar PDF con búsqueda',
  'ocr.prepare': 'Preparando el lector de texto ({i}/{n})…',
  'ocr.opening': '{r}: abriendo el PDF…', 'ocr.prepare_page': '{r}: preparando página {n} ({k} de {total})…',
  'ocr.read': '{r}: texto leído en {c} de {total} página(s)…', 'ocr.building': '{r}: armando el PDF final…',
  'ocr.skipped': 'Archivo omitido: {name}', 'ocr.warnings': 'Terminado con avisos (mira arriba).', 'ocr.ok': 'Listo. Los archivos están en Descargas.',
  'review.search': 'Buscar en el texto leído (ej.: lote, fecha)', 'review.pages': 'Páginas', 'review.doubtful': 'Palabras dudosas en esta página',
  'review.save': 'Guardar PDF', 'review.skip': 'Omitir este archivo', 'review.title': 'Revisión: {name}',
  'review.help': 'Haz clic en cualquier palabra para corregir. Las cajas <span class="tag low">rojas</span> y <span class="tag medium">amarillas</span> son lecturas dudosas; las <span class="tag ok">verdes</span> fueron corregidas.',
  'review.show': 'Mostrar el texto leído sobre la imagen', 'review.no_doubts': 'No hay palabras dudosas en esta página.',
  'review.ok': 'OK', 'review.undo': 'Deshacer', 'review.page': 'Página {n}', 'review.correction': 'Corrección',
  'review.conf': 'Confianza {c}%', 'review.conf_orig': 'Confianza {c}% · original: "{o}"', 'review.read': 'Leído: "{t}" (confianza {c}%)',
  'review.not_found': 'No encontrado en el texto leído. Si aparece en la imagen, el OCR pudo leer mal: búscalo en la página y corrígelo.',
  'review.occurrences': 'Página {n}: {c} coincidencia(s), ej. "{ex}"',

  'merge.sel_t': 'Arrastra los PDF aquí', 'merge.sel_s': 'luego ves cada uno y eliges el orden',
  'merge.action': 'Unir en un PDF', 'merge.hint': 'Los números muestran el orden en el archivo final.',
  'merge.minimum': 'Elige al menos 2 PDF para unir.', 'merge.merging': 'Uniendo {name}…', 'merge.pages': 'Listo: {n} páginas.',

  'organize.sel_t': 'Arrastra un PDF para organizar', 'organize.choose': 'Elige el PDF', 'organize.opening': 'Abriendo el PDF…',
  'organize.organize': 'Organiza las páginas',
  'organize.before': 'Mover antes', 'organize.after': 'Mover después',
  'organize.hint': 'Arrastra o usa ◀ ▶ para reordenar. En cada página: ⟲ ⟳ para girar, ✕ para eliminar, ★ para marcar (se usa en "extraer").',
  'organize.save': 'Guardar', 'organize.save_organized': 'Guardar PDF organizado', 'organize.extract': 'Guardar solo las páginas marcadas (extraer)',
  'organize.thumbnails': 'Generando miniaturas… {i}/{n}', 'organize.rotate_left': 'Girar a la izquierda', 'organize.rotate_right': 'Girar a la derecha',
  'organize.mark': 'Marcar página', 'organize.delete': 'Eliminar', 'organize.page': 'pág. {n}', 'organize.all_deleted': 'Se eliminaron todas las páginas.',
  'organize.mark_one': 'Marca al menos una página (★) para extraer.', 'organize.no_page': 'No hay páginas para guardar.',

  'to_pdf.sel_t': 'Arrastra las imágenes', 'to_pdf.sel_s': 'JPG, PNG, WEBP… arrastra para ordenar',
  'to_pdf.size_fit': 'Tamaño de cada imagen', 'to_pdf.size_a4': 'A4 vertical', 'to_pdf.size_a4p': 'A4 horizontal',
  'to_pdf.margin': 'Margen (en A4)', 'to_pdf.m0': 'Sin margen', 'to_pdf.m10': 'Margen 10 mm', 'to_pdf.m20': 'Margen 20 mm',
  'to_pdf.action': 'Crear PDF', 'to_pdf.add': 'Agregando {name}…', 'to_pdf.not_supported': '{name}: formato de imagen no admitido.',
  'to_pdf.none': 'No se pudo agregar ninguna imagen.', 'to_pdf.pages': 'Listo: {n} página(s).',

  'to_images.dpi100': '100 DPI (pantalla)', 'to_images.dpi150': '150 DPI (recomendado)', 'to_images.dpi200': '200 DPI (impresión)',
  'to_images.png': 'PNG (sin pérdida)', 'to_images.jpg': 'JPG (menor)', 'to_images.action': 'Generar imágenes',
  'to_images.page': '{name}: página {i}/{total}…', 'to_images.zip': 'Armando el ZIP…', 'to_images.done': 'Listo: {n} imagen(es).',

  'watermark.ph': 'CONFIDENCIAL', 'watermark.text': 'Texto', 'watermark.pos_diagonal': 'Diagonal, centrado', 'watermark.pos_bottom': 'Pie', 'watermark.pos_top': 'Encabezado',
  'watermark.strength': 'Intensidad', 'watermark.light': 'Muy suave', 'watermark.medium': 'Suave', 'watermark.strong': 'Fuerte',
  'watermark.gray': 'Gris', 'watermark.red': 'Rojo', 'watermark.blue': 'Azul', 'watermark.action': 'Aplicar marca de agua',

  'numbers.format': 'Formato', 'numbers.f1': '1, 2, 3…', 'numbers.f2': 'Página 1, Página 2…', 'numbers.f3': '1 / 10', 'numbers.f4': 'Página 1 de 10',
  'numbers.fmt1': '{n}', 'numbers.fmt2': 'Pagina {n}', 'numbers.fmt3': '{n} / {t}', 'numbers.fmt4': 'Pagina {n} de {t}',
  'numbers.pos_bc': 'Pie centro', 'numbers.pos_br': 'Pie derecha', 'numbers.pos_bl': 'Pie izquierda', 'numbers.pos_tc': 'Encabezado centro', 'numbers.pos_tr': 'Encabezado derecha',
  'numbers.start': 'Comenzar en', 'numbers.small': 'Pequeño', 'numbers.medium': 'Mediano', 'numbers.large': 'Grande', 'numbers.action': 'Numerar páginas',

  'extract.action': 'Extraer texto', 'extract.hint': 'Funciona con PDF que ya tienen texto. Si el PDF está escaneado (solo imagen), usa antes la herramienta <b>PDF con búsqueda (OCR)</b>.',
  'extract.page': 'Página {n}', 'extract.too_little': '{name}: casi no se encontró texto. Parece escaneado — usa primero la herramienta de OCR.',


  'rotate.direction': 'Girar a', 'rotate.right': 'Derecha (90°)', 'rotate.left': 'Izquierda (90°)', 'rotate.180': 'Al revés (180°)', 'rotate.action': 'Girar',
  'split.how': 'Cómo dividir', 'split.each': 'Una página por archivo', 'split.blocks': 'En bloques de N páginas', 'split.per_block': 'Páginas por bloque',
  'split.action': 'Dividir', 'split.created': '{name}: {n} archivos generados.',
  'crop.choose': 'Elige el PDF', 'crop.sel_t': 'Arrastra un PDF',
  'crop.adjust': 'Ajusta los márgenes a cortar', 'crop.hint': 'El rectángulo muestra lo que quedará. Los márgenes valen para todas las páginas. Lo que queda fuera deja de verse, pero sigue en el archivo: para borrarlo de verdad, usa Ocultar datos.',
  'crop.top': 'Arriba', 'crop.bottom': 'Abajo', 'crop.left': 'Izquierda', 'crop.right': 'Derecha', 'crop.mm': '{side} (mm)',
  'crop.save': 'Guardar', 'crop.action': 'Recortar y guardar', 'crop.margin_too_big': 'Los márgenes eliminan toda la página. Reduce los valores.',
  'photo.choose': 'Fotografía o elige las imágenes', 'photo.open_camera': '📷 Abrir cámara', 'photo.take': 'Capturar foto',
  'photo.close_camera': 'Cerrar cámara', 'photo.pick': 'O elegir imágenes', 'photo.no_camera': 'No se pudo abrir la cámara (permiso denegado o sin cámara). Usa "Elegir imágenes".',
  'photo.size': 'Tamaño de página', 'photo.a4': 'A4 vertical', 'photo.fit': 'Tamaño de la foto', 'photo.generate': 'Generar PDF',
  'photo.photo': 'Foto {n}', 'photo.filename': 'documento_escaneado.pdf',
  'filename.merged': 'documento_unido.pdf', 'filename.images': 'imagenes.pdf', 'filename.images_zip': 'imagenes_pdf.zip',
  'suffix.watermark': 'marca', 'suffix.numbered': 'numerado', 'suffix.compressed': 'comprimido', 'suffix.organized': 'organizado', 'suffix.extracted': 'extraido',
  'suffix.rotated': 'girado', 'suffix.split': 'dividido', 'suffix.cropped': 'recortado',
};

let currentLang = detectLang();
const listeners = [];

function detectLang() {
  // Chosen before, or already in use in this tab (reloading a tool page keeps it).
  for (const storeName of ['localStorage', 'sessionStorage']) {
    try { const s = window[storeName].getItem(STORAGE_KEY); if (s && DICT[s]) return s; } catch {}
  }
  if (document.documentElement.dataset.page) return 'pt'; // the tool pages are in Portuguese
  const nav = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  return DICT[nav] ? nav : 'pt';
}

export function lang() { return currentLang; }

export function setLang(code) {
  if (!DICT[code]) return;
  if (code === currentLang) { applyLang(code); return; }
  currentLang = code;
  try { localStorage.setItem(STORAGE_KEY, code); } catch {}
  applyLang(code);
  for (const fn of listeners) { try { fn(code); } catch (e) { console.error(e); } }
}

function applyLang(code) {
  const info = LANGUAGES.find((i) => i.code === code);
  if (info) document.documentElement.lang = info.htmlLang;
  try { sessionStorage.setItem(STORAGE_KEY, code); } catch {}
}

export function onLangChange(fn) { listeners.push(fn); }

// Lets a tool module ship its own strings: registerStrings({ pt: {...}, en: {...}, es: {...} }).
export function registerStrings(extra) {
  for (const [lang, keys] of Object.entries(extra)) Object.assign(DICT[lang] || (DICT[lang] = {}), keys);
}

export function t(key, params) {
  let s = (DICT[currentLang] && DICT[currentLang][key]) ?? DICT.pt[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split('{' + k + '}').join(v);
  return s;
}

applyLang(currentLang);
