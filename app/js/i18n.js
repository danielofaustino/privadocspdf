// i18n — Português / English / Español. Tudo local; a escolha fica só no navegador.
// Bandeiras em SVG inline (emoji de bandeira não aparece no Windows).

export const IDIOMAS = [
  { code: 'pt', nome: 'Português', htmlLang: 'pt-BR', bandeira: bandeiraBR() },
  { code: 'en', nome: 'English', htmlLang: 'en', bandeira: bandeiraUK() },
  { code: 'es', nome: 'Español', htmlLang: 'es', bandeira: bandeiraES() },
];

function bandeiraBR() {
  return '<svg viewBox="0 0 24 16" class="bandeira"><rect width="24" height="16" rx="2" fill="#009b3a"/><path d="M12 2.2 21.4 8 12 13.8 2.6 8Z" fill="#ffdf00"/><circle cx="12" cy="8" r="3.1" fill="#002776"/></svg>';
}
function bandeiraUK() {
  return '<svg viewBox="0 0 24 16" class="bandeira"><defs><clipPath id="rbuk"><rect width="24" height="16" rx="2"/></clipPath></defs><g clip-path="url(#rbuk)"><rect width="24" height="16" fill="#012169"/><path d="M0 0 24 16M24 0 0 16" stroke="#fff" stroke-width="3.2"/><path d="M0 0 24 16M24 0 0 16" stroke="#C8102E" stroke-width="1.6"/><path d="M12 0V16M0 8H24" stroke="#fff" stroke-width="5.2"/><path d="M12 0V16M0 8H24" stroke="#C8102E" stroke-width="3"/></g></svg>';
}
function bandeiraES() {
  return '<svg viewBox="0 0 24 16" class="bandeira"><rect width="24" height="16" rx="2" fill="#c60b1e"/><rect y="4" width="24" height="8" fill="#ffc400"/></svg>';
}

const CHAVE = 'privadocspdf_idioma';

const DIC = {
  // =================================================================== PT
  pt: {
    'ui.buscar': 'Buscar ferramenta…', 'ui.buscar_aria': 'Buscar ferramenta',
    'ui.inicio': 'Início', 'ui.nenhuma': 'Nenhuma ferramenta encontrada.', 'ui.destaques': 'Mais procuradas',
    'ui.rodape_barra': 'Tudo roda no seu navegador.<br>Nada é enviado.',
    'sel.mais': 'Adicionar mais arquivos',
    'sel.trocar': 'Trocar arquivo',
    'home.solte': 'Solte um arquivo para começar',
    'home.clique': 'ou clique para escolher · PDF ou imagem',
    'home.toque': 'Escolher um arquivo',
    'home.toque_sub': 'PDF ou imagem, direto do seu aparelho',
    'home.oque': 'O que você quer fazer?',
    'home.f1': 'Grátis, sem cadastro',
    'home.f2': 'Sem limite de uso',
    'home.f3': 'Código aberto',
    'home.todas': 'Todas as ferramentas',
    'conf.tit': 'Não precisa acreditar. Confira.',
    'conf.1': 'Abra uma ferramenta e espere alguns segundos.',
    'conf.2': 'Desligue o Wi-Fi ou ative o modo avião.',
    'conf.3': 'Use normalmente. Se o arquivo dependesse de um servidor, nada aconteceria.',
    'conf.ver': 'O servidor só vê que a página foi aberta, como em qualquer site. Nunca o arquivo, nem o nome dele.',
    'conf.codigo': 'Ver o código no GitHub',
    'res.continuar': 'Continuar com este arquivo',
    'res.continuar_n': 'Continuar com estes arquivos',
    'rod.ferramentas': 'Ferramentas',
    'rod.projeto': 'Projeto',
    'rod.codigo': 'Código no GitHub',
    'rod.problema': 'Relatar um problema',
    'rod.novidades': 'Novidades',
    'rod.apoie': 'Apoie o projeto',
    'ui.menu': 'Abrir menu', 'ui.idioma': 'Idioma',
    'ui.apoio': 'Pague-me um café', 'ui.apoio_t': 'Apoie o projeto', 'ui.apoio_br': 'Brasil · Pix ou cartão', 'ui.apoio_intl': 'Internacional · cartão',
    'apoio.tit_resultado': 'Economizou seu tempo?', 'apoio.tit_inicio': 'Este site ajuda você?',
    'apoio.convite_br': 'O site é grátis e sem anúncios. Um Pix ou cartão ajuda a manter assim.', 'apoio.convite_intl': 'O site é grátis e sem anúncios. Seu apoio ajuda a manter assim.',
    'ui.autor': 'Feito por',
    'ui.selo': 'Nada é enviado', 'ui.selo_titulo': 'Todo o processamento é feito no seu navegador',
    'ui.aviso_arquivo': 'Esta página foi aberta direto do arquivo, e o navegador bloqueia partes do app assim. Use o site <b>privadocpdf.com.br</b> ou sirva a pasta <b>app</b> por HTTP.',
    'ui.rodape1': 'Nada é enviado para a internet · seus PDFs são processados localmente no navegador.',
    'ui.rodape2': 'OCR: Tesseract · PDF: pdf.js e pdf-lib · Código aberto (MIT)',
    'grupo.Converter': 'Converter', 'grupo.Organizar': 'Organizar', 'grupo.Editar': 'Editar',

    'hero.selo': '100% no seu aparelho', 'hero.porque': 'Por que é seguro',
    'hero.tit': 'Ferramentas de PDF que não expõem seus dados',
    'hero.sub': 'Converta, organize e edite PDFs direto no navegador. Seus arquivos nunca saem do seu aparelho.',
    'hero.p1t': 'Nada é enviado', 'hero.p1': 'Os arquivos são processados na memória do navegador. Nenhum upload, nenhum servidor recebe seus documentos.',
    'hero.p2t': 'Funciona offline', 'hero.p2': 'Com a página aberta, dá para desligar a internet e continuar usando. Só o OCR precisa de internet no primeiro uso, para baixar o leitor de texto.',
    'hero.p3t': 'Não deixa rastro', 'hero.p3': 'Ao fechar a aba, nada permanece — nem no servidor, nem no navegador. Nenhum histórico de arquivos.',
    'hero.p4t': 'Código aberto', 'hero.p4': 'O código é público e auditável. Sua equipe de TI pode verificar exatamente o que ele faz.',
    'faixa.priv': '<b>Privado:</b> este arquivo é processado só no seu navegador e não é enviado a lugar nenhum.',

    'of.arquivos': 'Escolha os arquivos', 'of.opcoes': 'Opções', 'of.processar': 'Processar',
    'of.processando': 'Processando…', 'of.falha': 'Não foi possível concluir. Veja o motivo abaixo.',
    'sel.arraste': 'Arraste os arquivos para cá', 'sel.clique': 'ou clique para procurar',
    'sel.toque_pdfs': 'Toque para escolher os PDFs', 'sel.toque_pdf': 'Toque para escolher o PDF', 'sel.toque_imgs': 'Toque para escolher as imagens',
    'sel.toque_ordem': 'depois use ▲ ▼ para mudar a ordem', 'sel.toque_sub': 'o arquivo fica só no seu aparelho',
    'sel.arraste_pdfs': 'Arraste os PDFs', 'sel.clique_curto': 'ou clique para procurar',
    'sel.ignorados': '{n} arquivo(s) ignorado(s) por não serem do tipo aceito.',
    'sel.subir': 'Subir', 'sel.descer': 'Descer', 'sel.remover': 'Remover',
    'res.salvo': 'salvo na pasta Downloads', 'res.baixar': 'Baixar de novo',
    'proc.concluido': 'Concluído.', 'proc.salvando': 'Salvando…',

    'err.intervalo': 'Intervalo inválido: "{p}"',
    'err.pagina': 'A página {n} não existe (o arquivo tem {total}).',
    'err.nao_entendi': 'Não entendi "{p}". Use algo como 3-5, 8, 10-',
    'err.nenhuma_pagina': 'Nenhuma página válida selecionada.',
    'err.abrir': 'Não foi possível abrir este PDF (pode estar protegido por senha ou danificado).',
    'err.imagem': 'Falha ao gerar imagem.',

    'tool.ocr.nome': 'PDF pesquisável (OCR)', 'tool.ocr.resumo': 'Lê o texto de PDFs escaneados para você buscar, selecionar e copiar.',
    'tool.juntar.nome': 'Juntar PDFs', 'tool.juntar.resumo': 'Combina vários PDFs em um só, na ordem que você escolher.',
    'tool.organizar.nome': 'Organizar páginas', 'tool.organizar.resumo': 'Reordene, gire ou exclua páginas. Também divide e extrai.',
    'tool.imagens-pdf.nome': 'Imagens → PDF', 'tool.imagens-pdf.resumo': 'Transforma JPG, PNG e outras imagens em um PDF, uma por página.',
    'tool.pdf-imagens.nome': 'PDF → Imagens', 'tool.pdf-imagens.resumo': 'Exporta cada página como PNG ou JPG (baixa tudo em um ZIP).',
    'tool.marca-dagua.nome': "Marca d'água", 'tool.marca-dagua.resumo': 'Carimba um texto (ex.: CONFIDENCIAL) em todas as páginas.',
    'tool.numeros.nome': 'Números de página', 'tool.numeros.resumo': 'Adiciona numeração no rodapé ou topo, com vários formatos.',
    'tool.extrair-texto.nome': 'Extrair texto', 'tool.extrair-texto.resumo': 'Salva o texto de um PDF como arquivo .txt (para PDFs com texto).',
    'tool.girar.nome': 'Girar PDF', 'tool.girar.resumo': 'Gira as páginas para a esquerda ou direita (90°, 180°).',
    'tool.dividir.nome': 'Dividir PDF', 'tool.dividir.resumo': 'Separa um PDF em vários: uma página por arquivo ou em blocos.',
    'tool.recortar.nome': 'Recortar PDF', 'tool.recortar.resumo': 'Corta as margens das páginas (útil para remover bordas em branco).',
    'tool.foto-pdf.nome': 'Foto → PDF', 'tool.foto-pdf.resumo': 'Fotografe documentos com a câmera e gere um PDF (ótimo no celular).',

    'f.paginas': 'Páginas', 'f.paginas_vazio': 'Vazio = todas.', 'f.formato': 'Formato', 'f.posicao': 'Posição',
    'f.resolucao': 'Resolução', 'f.tamanho_pagina': 'Tamanho da página', 'f.cores': 'Cores', 'f.cor': 'Cor',
    'c.todas_ex': 'Todas (ex.: 1, 3-5)',

    'ocr.sel_t': 'Arraste os PDFs escaneados', 'ocr.ph_paginas': 'Todas (ex.: 3-5, 8, 10-)',
    'ocr.idioma': 'Idioma do documento', 'ocr.idi_eng': 'Inglês', 'ocr.idi_por': 'Português', 'ocr.idi_engpor': 'Inglês + Português',
    'ocr.dpi200': '200 DPI (menor)', 'ocr.dpi300': '300 DPI (recomendado)', 'ocr.dpi400': '400 DPI (letras pequenas)',
    'ocr.cor_cinza': 'Tons de cinza (menor)', 'ocr.cor_cor': 'Colorido',
    'ocr.reforcar_t': 'Reforçar letras finas ou serrilhadas', 'ocr.reforcar_s': 'Ajuda em fax e cópias ruins. A imagem salva continua a original.',
    'ocr.revisar_t': 'Revisar o texto antes de salvar', 'ocr.revisar_s': 'Destaca leituras duvidosas para você corrigir (ideal para lotes e datas).',
    'ocr.acao': 'Gerar PDF pesquisável',
    'ocr.prep': 'Preparando o leitor de texto ({i}/{n})…',
    'ocr.abrindo': '{r}: abrindo o PDF…', 'ocr.prep_pag': '{r}: preparando página {n} ({k} de {total})…',
    'ocr.lido': '{r}: texto lido em {c} de {total} página(s)…', 'ocr.montando': '{r}: montando o PDF final…',
    'ocr.pulado': 'Arquivo pulado: {nome}', 'ocr.avisos': 'Concluído com avisos (veja acima).', 'ocr.ok': 'Concluído. Arquivos na pasta Downloads.',
    'rev.busca': 'Buscar no texto lido (ex.: lote, data)', 'rev.paginas': 'Páginas', 'rev.duvidosas': 'Palavras duvidosas nesta página',
    'rev.salvar': 'Salvar PDF', 'rev.pular': 'Pular este arquivo', 'rev.titulo': 'Revisão: {nome}',
    'rev.ajuda': 'Clique em qualquer palavra para corrigir. Caixas <span class="tag ruim">vermelhas</span> e <span class="tag media">amarelas</span> são leituras duvidosas; <span class="tag ok">verdes</span> foram corrigidas.',
    'rev.mostrar': 'Mostrar texto lido sobre a imagem', 'rev.sem_duvida': 'Nenhuma palavra duvidosa nesta página.',
    'rev.ok': 'OK', 'rev.desfazer': 'Desfazer', 'rev.pagina': 'Página {n}', 'rev.correcao': 'Correção',
    'rev.conf': 'Confiança {c}%', 'rev.conf_orig': 'Confiança {c}% · original: "{o}"', 'rev.lido': 'Lido: "{t}" (confiança {c}%)',
    'rev.nao_achado': 'Não encontrado no texto lido. Se aparece na imagem, o OCR pode ter lido errado: procure na página e corrija.',
    'rev.ocorr': 'Página {n}: {c} ocorrência(s), ex. "{ex}"',

    'juntar.sel_t': 'Arraste os PDFs na ordem desejada', 'juntar.sel_s': 'arraste para reordenar; use ▲ ▼ também',
    'juntar.acao': 'Juntar em um PDF', 'juntar.dica': 'A ordem da lista é a ordem no arquivo final.',
    'juntar.min': 'Escolha pelo menos 2 PDFs para juntar.', 'juntar.juntando': 'Juntando {nome}…', 'juntar.pags': 'Concluído: {n} páginas.',

    'org.sel_t': 'Arraste um PDF para organizar', 'org.escolha': 'Escolha o PDF', 'org.abrindo': 'Abrindo o PDF…',
    'org.falhou': 'Não foi possível abrir este PDF.', 'org.organize': 'Organize as páginas',
    'org.antes': 'Mover para antes', 'org.depois': 'Mover para depois',
    'org.dica': 'Arraste ou use ◀ ▶ para reordenar. Em cada página: ⟲ ⟳ para girar, ✕ para excluir, ★ para marcar (usado em "extrair").',
    'org.salvar': 'Salvar', 'org.salvar_org': 'Salvar PDF organizado', 'org.extrair': 'Salvar só as páginas marcadas (extrair)',
    'org.minis': 'Gerando miniaturas… {i}/{n}', 'org.girar_e': 'Girar à esquerda', 'org.girar_d': 'Girar à direita',
    'org.marcar': 'Marcar página', 'org.excluir': 'Excluir', 'org.pag': 'pág. {n}', 'org.todas_excl': 'Todas as páginas foram excluídas.',
    'org.marque': 'Marque ao menos uma página (★) para extrair.', 'org.sem_pag': 'Não há páginas para salvar.',

    'img.sel_t': 'Arraste as imagens', 'img.sel_s': 'JPG, PNG, WEBP… arraste para ordenar',
    'img.tam_ajustar': 'Do tamanho de cada imagem', 'img.tam_a4': 'A4 retrato', 'img.tam_a4p': 'A4 paisagem',
    'img.margem': 'Margem (no A4)', 'img.m0': 'Sem margem', 'img.m10': 'Margem 10 mm', 'img.m20': 'Margem 20 mm',
    'img.acao': 'Criar PDF', 'img.add': 'Adicionando {nome}…', 'img.nao_sup': '{nome}: formato de imagem não suportado.',
    'img.nenhuma': 'Nenhuma imagem pôde ser adicionada.', 'img.pags': 'Concluído: {n} página(s).',

    'pi.dpi100': '100 DPI (tela)', 'pi.dpi150': '150 DPI (recomendado)', 'pi.dpi200': '200 DPI (impressão)',
    'pi.png': 'PNG (sem perda)', 'pi.jpg': 'JPG (menor)', 'pi.acao': 'Gerar imagens',
    'pi.pag': '{nome}: página {i}/{total}…', 'pi.zip': 'Montando o ZIP…', 'pi.fim': 'Concluído: {n} imagem(ns).',

    'mw.ph': 'CONFIDENCIAL', 'mw.texto': 'Texto', 'mw.pos_diag': 'Diagonal no centro', 'mw.pos_rod': 'Rodapé', 'mw.pos_topo': 'Topo',
    'mw.intensidade': 'Intensidade', 'mw.suave1': 'Bem suave', 'mw.suave2': 'Suave', 'mw.suave3': 'Forte',
    'mw.cinza': 'Cinza', 'mw.vermelho': 'Vermelho', 'mw.azul': 'Azul', 'mw.acao': "Aplicar marca d'água",

    'nm.formato': 'Formato', 'nm.f1': '1, 2, 3…', 'nm.f2': 'Página 1, Página 2…', 'nm.f3': '1 / 10', 'nm.f4': 'Página 1 de 10',
    'nm.fmt1': '{n}', 'nm.fmt2': 'Pagina {n}', 'nm.fmt3': '{n} / {t}', 'nm.fmt4': 'Pagina {n} de {t}',
    'nm.pos_rc': 'Rodapé centro', 'nm.pos_rd': 'Rodapé direita', 'nm.pos_re': 'Rodapé esquerda', 'nm.pos_tc': 'Topo centro', 'nm.pos_td': 'Topo direita',
    'nm.comecar': 'Começar em', 'nm.peq': 'Pequeno', 'nm.med': 'Médio', 'nm.gra': 'Grande', 'nm.acao': 'Numerar páginas',

    'ex.acao': 'Extrair texto', 'ex.dica': 'Funciona com PDFs que já têm texto. Se o PDF for escaneado (só imagem), use antes a ferramenta <b>PDF pesquisável (OCR)</b>.',
    'ex.pag': 'Página {n}', 'ex.pouco': '{nome}: quase nenhum texto encontrado. Parece escaneado — use a ferramenta de OCR primeiro.',


    'gi.para': 'Girar para', 'gi.dir': 'Direita (90°)', 'gi.esq': 'Esquerda (90°)', 'gi.180': 'De cabeça para baixo (180°)', 'gi.acao': 'Girar',
    'di.como': 'Como dividir', 'di.cada': 'Uma página por arquivo', 'di.blocos': 'Em blocos de N páginas', 'di.por_bloco': 'Páginas por bloco',
    'di.acao': 'Dividir', 'di.gerados': '{nome}: {n} arquivos gerados.',
    'rc.escolha': 'Escolha o PDF', 'rc.sel_t': 'Arraste um PDF', 'rc.nao_abriu': 'Não foi possível abrir este PDF.',
    'rc.ajuste': 'Ajuste as margens a cortar', 'rc.dica': 'O retângulo mostra o que vai sobrar. As margens valem para todas as páginas.',
    'rc.cima': 'Cima', 'rc.baixo': 'Baixo', 'rc.esq': 'Esquerda', 'rc.dir': 'Direita', 'rc.mm': '{lado} (mm)',
    'rc.salvar': 'Salvar', 'rc.acao': 'Recortar e salvar', 'rc.margem_demais': 'As margens removem a página inteira. Reduza os valores.',
    'fp.capture': 'Fotografe ou escolha as imagens', 'fp.abrir_cam': '📷 Abrir câmera', 'fp.capturar': 'Capturar foto',
    'fp.fechar_cam': 'Fechar câmera', 'fp.escolher': 'Ou escolher imagens', 'fp.sem_cam': 'Não foi possível abrir a câmera (permissão negada ou sem câmera). Use "Escolher imagens".',
    'fp.tam': 'Tamanho da página', 'fp.a4': 'A4 retrato', 'fp.ajustar': 'Do tamanho da foto', 'fp.gerar': 'Gerar PDF',
    'fp.foto': 'Foto {n}', 'fp.remover': 'Remover', 'fp.nome_pdf': 'documento_fotografado.pdf',
    'nome.unido': 'documento_unido.pdf', 'nome.imagens': 'imagens.pdf', 'nome.zip_img': 'imagens_pdf.zip',
    'suf.marca': 'marca', 'suf.numerado': 'numerado', 'suf.compactado': 'compactado', 'suf.organizado': 'organizado', 'suf.extraido': 'extraido',
    'suf.girado': 'girado', 'suf.dividido': 'dividido', 'suf.recortado': 'recortado',
  },
};

DIC.en = {
  'ui.buscar': 'Search tools…', 'ui.buscar_aria': 'Search tools',
  'ui.inicio': 'Home', 'ui.nenhuma': 'No tools found.', 'ui.destaques': 'Most wanted',
  'ui.rodape_barra': 'Everything runs in your browser.<br>Nothing is uploaded.',
  'sel.mais': 'Add more files',
  'sel.trocar': 'Change file',
  'home.solte': 'Drop a file to get started',
  'home.clique': 'or click to choose · PDF or image',
  'home.toque': 'Choose a file',
  'home.toque_sub': 'PDF or image, straight from your device',
  'home.oque': 'What do you want to do?',
  'home.f1': 'Free, no sign-up',
  'home.f2': 'No usage limits',
  'home.f3': 'Open source',
  'home.todas': 'All tools',
  'conf.tit': 'Don’t take our word for it. Check.',
  'conf.1': 'Open a tool and wait a few seconds.',
  'conf.2': 'Turn off Wi-Fi or switch on airplane mode.',
  'conf.3': 'Use it as usual. If the file needed a server, nothing would happen.',
  'conf.ver': 'The server only sees that the page was opened, like any website. Never the file, nor its name.',
  'conf.codigo': 'See the code on GitHub',
  'res.continuar': 'Continue with this file',
  'res.continuar_n': 'Continue with these files',
  'rod.ferramentas': 'Tools',
  'rod.projeto': 'Project',
  'rod.codigo': 'Code on GitHub',
  'rod.problema': 'Report a problem',
  'rod.novidades': 'What’s new',
  'rod.apoie': 'Support the project',
  'ui.menu': 'Open menu', 'ui.idioma': 'Language',
  'ui.apoio': 'Buy me a coffee', 'ui.apoio_t': 'Support the project', 'ui.apoio_br': 'Brazil · Pix or card', 'ui.apoio_intl': 'International · card',
  'apoio.tit_resultado': 'Saved you time?', 'apoio.tit_inicio': 'Is this site useful to you?',
  'apoio.convite_br': 'It is free and has no ads. A Pix or card payment helps keep it that way.', 'apoio.convite_intl': 'It is free and has no ads. Your support helps keep it that way.',
  'ui.autor': 'Made by',
  'ui.selo': 'Nothing is uploaded', 'ui.selo_titulo': 'All processing happens in your browser',
  'ui.aviso_arquivo': 'This page was opened straight from the file, and the browser blocks parts of the app that way. Use the <b>privadocpdf.com.br</b> site or serve the <b>app</b> folder over HTTP.',
  'ui.rodape1': 'Nothing is uploaded · your PDFs are processed locally in the browser.',
  'ui.rodape2': 'OCR: Tesseract · PDF: pdf.js and pdf-lib · Open source (MIT)',
  'grupo.Converter': 'Convert', 'grupo.Organizar': 'Organize', 'grupo.Editar': 'Edit',

  'hero.selo': '100% on your device', 'hero.porque': 'Why it is safe',
  'hero.tit': 'PDF tools that never expose your data',
  'hero.sub': 'Convert, organize and edit PDFs right in your browser. Your files never leave your device.',
  'hero.p1t': 'Nothing is uploaded', 'hero.p1': 'Files are processed in the browser’s memory. No upload, no server ever receives your documents.',
  'hero.p2t': 'Works offline', 'hero.p2': 'With the page open, you can turn off the internet and keep working. Only OCR needs a connection the first time, to download the text reader.',
  'hero.p3t': 'Leaves no trace', 'hero.p3': 'When you close the tab, nothing remains — not on a server, not in the browser. No file history.',
  'hero.p4t': 'Open source', 'hero.p4': 'The code is public and auditable. Your IT team can verify exactly what it does.',
  'faixa.priv': '<b>Private:</b> this file is processed only in your browser and is not sent anywhere.',

  'of.arquivos': 'Choose the files', 'of.opcoes': 'Options', 'of.processar': 'Process',
  'of.processando': 'Processing…', 'of.falha': 'Could not finish. See the reason below.',
  'sel.arraste': 'Drag your files here', 'sel.clique': 'or click to browse',
  'sel.toque_pdfs': 'Tap to choose the PDFs', 'sel.toque_pdf': 'Tap to choose the PDF', 'sel.toque_imgs': 'Tap to choose the images',
  'sel.toque_ordem': 'then use ▲ ▼ to change the order', 'sel.toque_sub': 'the file stays on your device',
  'sel.arraste_pdfs': 'Drag the PDFs here', 'sel.clique_curto': 'or click to browse',
  'sel.ignorados': '{n} file(s) ignored for not being an accepted type.',
  'sel.subir': 'Move up', 'sel.descer': 'Move down', 'sel.remover': 'Remove',
  'res.salvo': 'saved to your Downloads folder', 'res.baixar': 'Download again',
  'proc.concluido': 'Done.', 'proc.salvando': 'Saving…',

  'err.intervalo': 'Invalid range: "{p}"',
  'err.pagina': 'Page {n} does not exist (the file has {total}).',
  'err.nao_entendi': 'Could not read "{p}". Try something like 3-5, 8, 10-',
  'err.nenhuma_pagina': 'No valid page selected.',
  'err.abrir': 'Could not open this PDF (it may be password-protected or damaged).',
  'err.imagem': 'Could not generate image.',

  'tool.ocr.nome': 'Searchable PDF (OCR)', 'tool.ocr.resumo': 'Reads the text of scanned PDFs so you can search, select and copy it.',
  'tool.juntar.nome': 'Merge PDFs', 'tool.juntar.resumo': 'Combine several PDFs into one, in the order you choose.',
  'tool.organizar.nome': 'Organize pages', 'tool.organizar.resumo': 'Reorder, rotate or delete pages. Also splits and extracts.',
  'tool.imagens-pdf.nome': 'Images → PDF', 'tool.imagens-pdf.resumo': 'Turn JPG, PNG and other images into a PDF, one per page.',
  'tool.pdf-imagens.nome': 'PDF → Images', 'tool.pdf-imagens.resumo': 'Export each page as PNG or JPG (download it all in a ZIP).',
  'tool.marca-dagua.nome': 'Watermark', 'tool.marca-dagua.resumo': 'Stamp text (e.g. CONFIDENTIAL) on every page.',
  'tool.numeros.nome': 'Page numbers', 'tool.numeros.resumo': 'Add numbering in the footer or header, with several formats.',
  'tool.extrair-texto.nome': 'Extract text', 'tool.extrair-texto.resumo': 'Save a PDF’s text as a .txt file (for PDFs that already have text).',
  'tool.girar.nome': 'Rotate PDF', 'tool.girar.resumo': 'Rotate pages left or right (90°, 180°).',
  'tool.dividir.nome': 'Split PDF', 'tool.dividir.resumo': 'Split a PDF into several: one page per file or in blocks.',
  'tool.recortar.nome': 'Crop PDF', 'tool.recortar.resumo': 'Trim the page margins (handy to remove white borders).',
  'tool.foto-pdf.nome': 'Photo → PDF', 'tool.foto-pdf.resumo': 'Snap documents with the camera and build a PDF (great on mobile).',

  'f.paginas': 'Pages', 'f.paginas_vazio': 'Empty = all.', 'f.formato': 'Format', 'f.posicao': 'Position',
  'f.resolucao': 'Resolution', 'f.tamanho_pagina': 'Page size', 'f.cores': 'Colors', 'f.cor': 'Color',
  'c.todas_ex': 'All (e.g. 1, 3-5)',

  'ocr.sel_t': 'Drag the scanned PDFs here', 'ocr.ph_paginas': 'All (e.g. 3-5, 8, 10-)',
  'ocr.idioma': 'Document language', 'ocr.idi_eng': 'English', 'ocr.idi_por': 'Portuguese', 'ocr.idi_engpor': 'English + Portuguese',
  'ocr.dpi200': '200 DPI (smaller)', 'ocr.dpi300': '300 DPI (recommended)', 'ocr.dpi400': '400 DPI (small type)',
  'ocr.cor_cinza': 'Grayscale (smaller)', 'ocr.cor_cor': 'Color',
  'ocr.reforcar_t': 'Thicken thin or jagged letters', 'ocr.reforcar_s': 'Helps with faxes and poor copies. The saved image stays the original.',
  'ocr.revisar_t': 'Review the text before saving', 'ocr.revisar_s': 'Highlights low-confidence words for you to fix (ideal for lot numbers and dates).',
  'ocr.acao': 'Generate searchable PDF',
  'ocr.prep': 'Preparing the text reader ({i}/{n})…',
  'ocr.abrindo': '{r}: opening the PDF…', 'ocr.prep_pag': '{r}: preparing page {n} ({k} of {total})…',
  'ocr.lido': '{r}: text read on {c} of {total} page(s)…', 'ocr.montando': '{r}: building the final PDF…',
  'ocr.pulado': 'File skipped: {nome}', 'ocr.avisos': 'Finished with warnings (see above).', 'ocr.ok': 'Done. Files are in your Downloads folder.',
  'rev.busca': 'Search the read text (e.g. lot, date)', 'rev.paginas': 'Pages', 'rev.duvidosas': 'Low-confidence words on this page',
  'rev.salvar': 'Save PDF', 'rev.pular': 'Skip this file', 'rev.titulo': 'Review: {nome}',
  'rev.ajuda': 'Click any word to fix it. <span class="tag ruim">Red</span> and <span class="tag media">yellow</span> boxes are low-confidence reads; <span class="tag ok">green</span> ones were corrected.',
  'rev.mostrar': 'Show the read text over the image', 'rev.sem_duvida': 'No low-confidence words on this page.',
  'rev.ok': 'OK', 'rev.desfazer': 'Undo', 'rev.pagina': 'Page {n}', 'rev.correcao': 'Correction',
  'rev.conf': 'Confidence {c}%', 'rev.conf_orig': 'Confidence {c}% · original: "{o}"', 'rev.lido': 'Read: "{t}" (confidence {c}%)',
  'rev.nao_achado': 'Not found in the read text. If it appears in the image, OCR may have misread it: find it on the page and fix it.',
  'rev.ocorr': 'Page {n}: {c} match(es), e.g. "{ex}"',

  'juntar.sel_t': 'Drag the PDFs in the order you want', 'juntar.sel_s': 'drag to reorder; ▲ ▼ work too',
  'juntar.acao': 'Merge into one PDF', 'juntar.dica': 'The list order is the order in the final file.',
  'juntar.min': 'Choose at least 2 PDFs to merge.', 'juntar.juntando': 'Merging {nome}…', 'juntar.pags': 'Done: {n} pages.',

  'org.sel_t': 'Drag a PDF to organize', 'org.escolha': 'Choose the PDF', 'org.abrindo': 'Opening the PDF…',
  'org.falhou': 'Could not open this PDF.', 'org.organize': 'Organize the pages',
  'org.antes': 'Move earlier', 'org.depois': 'Move later',
  'org.dica': 'Drag or use ◀ ▶ to reorder. On each page: ⟲ ⟳ to rotate, ✕ to delete, ★ to mark (used in "extract").',
  'org.salvar': 'Save', 'org.salvar_org': 'Save organized PDF', 'org.extrair': 'Save only the marked pages (extract)',
  'org.minis': 'Generating thumbnails… {i}/{n}', 'org.girar_e': 'Rotate left', 'org.girar_d': 'Rotate right',
  'org.marcar': 'Mark page', 'org.excluir': 'Delete', 'org.pag': 'p. {n}', 'org.todas_excl': 'All pages were deleted.',
  'org.marque': 'Mark at least one page (★) to extract.', 'org.sem_pag': 'There are no pages to save.',

  'img.sel_t': 'Drag the images here', 'img.sel_s': 'JPG, PNG, WEBP… drag to order',
  'img.tam_ajustar': 'Size of each image', 'img.tam_a4': 'A4 portrait', 'img.tam_a4p': 'A4 landscape',
  'img.margem': 'Margin (on A4)', 'img.m0': 'No margin', 'img.m10': '10 mm margin', 'img.m20': '20 mm margin',
  'img.acao': 'Create PDF', 'img.add': 'Adding {nome}…', 'img.nao_sup': '{nome}: unsupported image format.',
  'img.nenhuma': 'No image could be added.', 'img.pags': 'Done: {n} page(s).',

  'pi.dpi100': '100 DPI (screen)', 'pi.dpi150': '150 DPI (recommended)', 'pi.dpi200': '200 DPI (print)',
  'pi.png': 'PNG (lossless)', 'pi.jpg': 'JPG (smaller)', 'pi.acao': 'Generate images',
  'pi.pag': '{nome}: page {i}/{total}…', 'pi.zip': 'Building the ZIP…', 'pi.fim': 'Done: {n} image(s).',

  'mw.ph': 'CONFIDENTIAL', 'mw.texto': 'Text', 'mw.pos_diag': 'Diagonal, centered', 'mw.pos_rod': 'Footer', 'mw.pos_topo': 'Header',
  'mw.intensidade': 'Intensity', 'mw.suave1': 'Very light', 'mw.suave2': 'Light', 'mw.suave3': 'Strong',
  'mw.cinza': 'Gray', 'mw.vermelho': 'Red', 'mw.azul': 'Blue', 'mw.acao': 'Apply watermark',

  'nm.formato': 'Format', 'nm.f1': '1, 2, 3…', 'nm.f2': 'Page 1, Page 2…', 'nm.f3': '1 / 10', 'nm.f4': 'Page 1 of 10',
  'nm.fmt1': '{n}', 'nm.fmt2': 'Page {n}', 'nm.fmt3': '{n} / {t}', 'nm.fmt4': 'Page {n} of {t}',
  'nm.pos_rc': 'Footer center', 'nm.pos_rd': 'Footer right', 'nm.pos_re': 'Footer left', 'nm.pos_tc': 'Header center', 'nm.pos_td': 'Header right',
  'nm.comecar': 'Start at', 'nm.peq': 'Small', 'nm.med': 'Medium', 'nm.gra': 'Large', 'nm.acao': 'Number pages',

  'ex.acao': 'Extract text', 'ex.dica': 'Works with PDFs that already have text. If the PDF is scanned (image only), run the <b>Searchable PDF (OCR)</b> tool first.',
  'ex.pag': 'Page {n}', 'ex.pouco': '{nome}: almost no text found. Looks scanned — use the OCR tool first.',


  'gi.para': 'Rotate to', 'gi.dir': 'Right (90°)', 'gi.esq': 'Left (90°)', 'gi.180': 'Upside down (180°)', 'gi.acao': 'Rotate',
  'di.como': 'How to split', 'di.cada': 'One page per file', 'di.blocos': 'In blocks of N pages', 'di.por_bloco': 'Pages per block',
  'di.acao': 'Split', 'di.gerados': '{nome}: {n} files generated.',
  'rc.escolha': 'Choose the PDF', 'rc.sel_t': 'Drag a PDF here', 'rc.nao_abriu': 'Could not open this PDF.',
  'rc.ajuste': 'Adjust the margins to cut', 'rc.dica': 'The rectangle shows what will remain. Margins apply to every page.',
  'rc.cima': 'Top', 'rc.baixo': 'Bottom', 'rc.esq': 'Left', 'rc.dir': 'Right', 'rc.mm': '{lado} (mm)',
  'rc.salvar': 'Save', 'rc.acao': 'Crop and save', 'rc.margem_demais': 'The margins remove the whole page. Lower the values.',
  'fp.capture': 'Take photos or choose images', 'fp.abrir_cam': '📷 Open camera', 'fp.capturar': 'Capture photo',
  'fp.fechar_cam': 'Close camera', 'fp.escolher': 'Or choose images', 'fp.sem_cam': 'Could not open the camera (permission denied or no camera). Use "Choose images".',
  'fp.tam': 'Page size', 'fp.a4': 'A4 portrait', 'fp.ajustar': 'Photo size', 'fp.gerar': 'Generate PDF',
  'fp.foto': 'Photo {n}', 'fp.remover': 'Remove', 'fp.nome_pdf': 'scanned_document.pdf',
  'nome.unido': 'merged_document.pdf', 'nome.imagens': 'images.pdf', 'nome.zip_img': 'pdf_images.zip',
  'suf.marca': 'watermark', 'suf.numerado': 'numbered', 'suf.compactado': 'compressed', 'suf.organizado': 'organized', 'suf.extraido': 'extracted',
  'suf.girado': 'rotated', 'suf.dividido': 'split', 'suf.recortado': 'cropped',
};

DIC.es = {
  'ui.buscar': 'Buscar herramienta…', 'ui.buscar_aria': 'Buscar herramienta',
  'ui.inicio': 'Inicio', 'ui.nenhuma': 'No se encontraron herramientas.', 'ui.destaques': 'Más buscadas',
  'ui.rodape_barra': 'Todo se ejecuta en tu navegador.<br>Nada se envía.',
  'sel.mais': 'Añadir más archivos',
  'sel.trocar': 'Cambiar archivo',
  'home.solte': 'Suelta un archivo para empezar',
  'home.clique': 'o haz clic para elegir · PDF o imagen',
  'home.toque': 'Elegir un archivo',
  'home.toque_sub': 'PDF o imagen, directo desde tu dispositivo',
  'home.oque': '¿Qué quieres hacer?',
  'home.f1': 'Gratis, sin registro',
  'home.f2': 'Sin límite de uso',
  'home.f3': 'Código abierto',
  'home.todas': 'Todas las herramientas',
  'conf.tit': 'No hace falta creernos. Compruébalo.',
  'conf.1': 'Abre una herramienta y espera unos segundos.',
  'conf.2': 'Apaga el Wi-Fi o activa el modo avión.',
  'conf.3': 'Úsala con normalidad. Si el archivo dependiera de un servidor, no pasaría nada.',
  'conf.ver': 'El servidor solo ve que se abrió la página, como en cualquier sitio. Nunca el archivo ni su nombre.',
  'conf.codigo': 'Ver el código en GitHub',
  'res.continuar': 'Continuar con este archivo',
  'res.continuar_n': 'Continuar con estos archivos',
  'rod.ferramentas': 'Herramientas',
  'rod.projeto': 'Proyecto',
  'rod.codigo': 'Código en GitHub',
  'rod.problema': 'Informar de un problema',
  'rod.novidades': 'Novedades',
  'rod.apoie': 'Apoya el proyecto',
  'ui.menu': 'Abrir menú', 'ui.idioma': 'Idioma',
  'ui.apoio': 'Invítame un café', 'ui.apoio_t': 'Apoya el proyecto', 'ui.apoio_br': 'Brasil · Pix o tarjeta', 'ui.apoio_intl': 'Internacional · tarjeta',
  'apoio.tit_resultado': '¿Te ahorró tiempo?', 'apoio.tit_inicio': '¿Te sirve este sitio?',
  'apoio.convite_br': 'Es gratis y sin anuncios. Un Pix o tarjeta ayuda a mantenerlo así.', 'apoio.convite_intl': 'Es gratis y sin anuncios. Tu apoyo ayuda a mantenerlo así.',
  'ui.autor': 'Hecho por',
  'ui.selo': 'Nada se envía', 'ui.selo_titulo': 'Todo el procesamiento ocurre en tu navegador',
  'ui.aviso_arquivo': 'Esta página se abrió directamente desde el archivo, y el navegador bloquea partes de la app así. Usa el sitio <b>privadocpdf.com.br</b> o sirve la carpeta <b>app</b> por HTTP.',
  'ui.rodape1': 'Nada se envía a internet · tus PDF se procesan localmente en el navegador.',
  'ui.rodape2': 'OCR: Tesseract · PDF: pdf.js y pdf-lib · Código abierto (MIT)',
  'grupo.Converter': 'Convertir', 'grupo.Organizar': 'Organizar', 'grupo.Editar': 'Editar',

  'hero.selo': '100% en tu dispositivo', 'hero.porque': 'Por qué es seguro',
  'hero.tit': 'Herramientas de PDF que no exponen tus datos',
  'hero.sub': 'Convierte, organiza y edita PDF directamente en el navegador. Tus archivos nunca salen de tu dispositivo.',
  'hero.p1t': 'Nada se envía', 'hero.p1': 'Los archivos se procesan en la memoria del navegador. Sin subidas, ningún servidor recibe tus documentos.',
  'hero.p2t': 'Funciona sin conexión', 'hero.p2': 'Con la página abierta, puedes apagar internet y seguir trabajando. Solo el OCR necesita conexión la primera vez, para descargar el lector de texto.',
  'hero.p3t': 'No deja rastro', 'hero.p3': 'Al cerrar la pestaña no queda nada — ni en el servidor ni en el navegador. Sin historial de archivos.',
  'hero.p4t': 'Código abierto', 'hero.p4': 'El código es público y auditable. Tu equipo de TI puede verificar exactamente qué hace.',
  'faixa.priv': '<b>Privado:</b> este archivo se procesa solo en tu navegador y no se envía a ningún sitio.',

  'of.arquivos': 'Elige los archivos', 'of.opcoes': 'Opciones', 'of.processar': 'Procesar',
  'of.processando': 'Procesando…', 'of.falha': 'No se pudo completar. Mira el motivo abajo.',
  'sel.arraste': 'Arrastra tus archivos aquí', 'sel.clique': 'o haz clic para buscar',
  'sel.toque_pdfs': 'Toca para elegir los PDF', 'sel.toque_pdf': 'Toca para elegir el PDF', 'sel.toque_imgs': 'Toca para elegir las imágenes',
  'sel.toque_ordem': 'luego usa ▲ ▼ para cambiar el orden', 'sel.toque_sub': 'el archivo se queda en tu dispositivo',
  'sel.arraste_pdfs': 'Arrastra los PDF', 'sel.clique_curto': 'o haz clic para buscar',
  'sel.ignorados': '{n} archivo(s) ignorado(s) por no ser del tipo aceptado.',
  'sel.subir': 'Subir', 'sel.descer': 'Bajar', 'sel.remover': 'Quitar',
  'res.salvo': 'guardado en la carpeta Descargas', 'res.baixar': 'Descargar de nuevo',
  'proc.concluido': 'Listo.', 'proc.salvando': 'Guardando…',

  'err.intervalo': 'Intervalo inválido: "{p}"',
  'err.pagina': 'La página {n} no existe (el archivo tiene {total}).',
  'err.nao_entendi': 'No entendí "{p}". Prueba algo como 3-5, 8, 10-',
  'err.nenhuma_pagina': 'Ninguna página válida seleccionada.',
  'err.abrir': 'No se pudo abrir este PDF (puede estar protegido con contraseña o dañado).',
  'err.imagem': 'No se pudo generar la imagen.',

  'tool.ocr.nome': 'PDF con búsqueda (OCR)', 'tool.ocr.resumo': 'Lee el texto de PDF escaneados para que puedas buscar, seleccionar y copiar.',
  'tool.juntar.nome': 'Unir PDF', 'tool.juntar.resumo': 'Combina varios PDF en uno, en el orden que elijas.',
  'tool.organizar.nome': 'Organizar páginas', 'tool.organizar.resumo': 'Reordena, gira o elimina páginas. También divide y extrae.',
  'tool.imagens-pdf.nome': 'Imágenes → PDF', 'tool.imagens-pdf.resumo': 'Convierte JPG, PNG y otras imágenes en un PDF, una por página.',
  'tool.pdf-imagens.nome': 'PDF → Imágenes', 'tool.pdf-imagens.resumo': 'Exporta cada página como PNG o JPG (todo en un ZIP).',
  'tool.marca-dagua.nome': 'Marca de agua', 'tool.marca-dagua.resumo': 'Estampa un texto (ej.: CONFIDENCIAL) en todas las páginas.',
  'tool.numeros.nome': 'Números de página', 'tool.numeros.resumo': 'Agrega numeración en el pie o encabezado, con varios formatos.',
  'tool.extrair-texto.nome': 'Extraer texto', 'tool.extrair-texto.resumo': 'Guarda el texto de un PDF como archivo .txt (para PDF con texto).',
  'tool.girar.nome': 'Girar PDF', 'tool.girar.resumo': 'Gira las páginas a la izquierda o derecha (90°, 180°).',
  'tool.dividir.nome': 'Dividir PDF', 'tool.dividir.resumo': 'Separa un PDF en varios: una página por archivo o en bloques.',
  'tool.recortar.nome': 'Recortar PDF', 'tool.recortar.resumo': 'Corta los márgenes de las páginas (útil para quitar bordes en blanco).',
  'tool.foto-pdf.nome': 'Foto → PDF', 'tool.foto-pdf.resumo': 'Fotografía documentos con la cámara y genera un PDF (ideal en el móvil).',

  'f.paginas': 'Páginas', 'f.paginas_vazio': 'Vacío = todas.', 'f.formato': 'Formato', 'f.posicao': 'Posición',
  'f.resolucao': 'Resolución', 'f.tamanho_pagina': 'Tamaño de página', 'f.cores': 'Colores', 'f.cor': 'Color',
  'c.todas_ex': 'Todas (ej.: 1, 3-5)',

  'ocr.sel_t': 'Arrastra los PDF escaneados', 'ocr.ph_paginas': 'Todas (ej.: 3-5, 8, 10-)',
  'ocr.idioma': 'Idioma del documento', 'ocr.idi_eng': 'Inglés', 'ocr.idi_por': 'Portugués', 'ocr.idi_engpor': 'Inglés + Portugués',
  'ocr.dpi200': '200 DPI (menor)', 'ocr.dpi300': '300 DPI (recomendado)', 'ocr.dpi400': '400 DPI (letra pequeña)',
  'ocr.cor_cinza': 'Escala de grises (menor)', 'ocr.cor_cor': 'Color',
  'ocr.reforcar_t': 'Reforzar letras finas o irregulares', 'ocr.reforcar_s': 'Ayuda en faxes y copias malas. La imagen guardada sigue siendo la original.',
  'ocr.revisar_t': 'Revisar el texto antes de guardar', 'ocr.revisar_s': 'Resalta lecturas dudosas para que las corrijas (ideal para lotes y fechas).',
  'ocr.acao': 'Generar PDF con búsqueda',
  'ocr.prep': 'Preparando el lector de texto ({i}/{n})…',
  'ocr.abrindo': '{r}: abriendo el PDF…', 'ocr.prep_pag': '{r}: preparando página {n} ({k} de {total})…',
  'ocr.lido': '{r}: texto leído en {c} de {total} página(s)…', 'ocr.montando': '{r}: armando el PDF final…',
  'ocr.pulado': 'Archivo omitido: {nome}', 'ocr.avisos': 'Terminado con avisos (mira arriba).', 'ocr.ok': 'Listo. Los archivos están en Descargas.',
  'rev.busca': 'Buscar en el texto leído (ej.: lote, fecha)', 'rev.paginas': 'Páginas', 'rev.duvidosas': 'Palabras dudosas en esta página',
  'rev.salvar': 'Guardar PDF', 'rev.pular': 'Omitir este archivo', 'rev.titulo': 'Revisión: {nome}',
  'rev.ajuda': 'Haz clic en cualquier palabra para corregir. Las cajas <span class="tag ruim">rojas</span> y <span class="tag media">amarillas</span> son lecturas dudosas; las <span class="tag ok">verdes</span> fueron corregidas.',
  'rev.mostrar': 'Mostrar el texto leído sobre la imagen', 'rev.sem_duvida': 'No hay palabras dudosas en esta página.',
  'rev.ok': 'OK', 'rev.desfazer': 'Deshacer', 'rev.pagina': 'Página {n}', 'rev.correcao': 'Corrección',
  'rev.conf': 'Confianza {c}%', 'rev.conf_orig': 'Confianza {c}% · original: "{o}"', 'rev.lido': 'Leído: "{t}" (confianza {c}%)',
  'rev.nao_achado': 'No encontrado en el texto leído. Si aparece en la imagen, el OCR pudo leer mal: búscalo en la página y corrígelo.',
  'rev.ocorr': 'Página {n}: {c} coincidencia(s), ej. "{ex}"',

  'juntar.sel_t': 'Arrastra los PDF en el orden deseado', 'juntar.sel_s': 'arrastra para reordenar; también ▲ ▼',
  'juntar.acao': 'Unir en un PDF', 'juntar.dica': 'El orden de la lista es el orden del archivo final.',
  'juntar.min': 'Elige al menos 2 PDF para unir.', 'juntar.juntando': 'Uniendo {nome}…', 'juntar.pags': 'Listo: {n} páginas.',

  'org.sel_t': 'Arrastra un PDF para organizar', 'org.escolha': 'Elige el PDF', 'org.abrindo': 'Abriendo el PDF…',
  'org.falhou': 'No se pudo abrir este PDF.', 'org.organize': 'Organiza las páginas',
  'org.antes': 'Mover antes', 'org.depois': 'Mover después',
  'org.dica': 'Arrastra o usa ◀ ▶ para reordenar. En cada página: ⟲ ⟳ para girar, ✕ para eliminar, ★ para marcar (se usa en "extraer").',
  'org.salvar': 'Guardar', 'org.salvar_org': 'Guardar PDF organizado', 'org.extrair': 'Guardar solo las páginas marcadas (extraer)',
  'org.minis': 'Generando miniaturas… {i}/{n}', 'org.girar_e': 'Girar a la izquierda', 'org.girar_d': 'Girar a la derecha',
  'org.marcar': 'Marcar página', 'org.excluir': 'Eliminar', 'org.pag': 'pág. {n}', 'org.todas_excl': 'Se eliminaron todas las páginas.',
  'org.marque': 'Marca al menos una página (★) para extraer.', 'org.sem_pag': 'No hay páginas para guardar.',

  'img.sel_t': 'Arrastra las imágenes', 'img.sel_s': 'JPG, PNG, WEBP… arrastra para ordenar',
  'img.tam_ajustar': 'Tamaño de cada imagen', 'img.tam_a4': 'A4 vertical', 'img.tam_a4p': 'A4 horizontal',
  'img.margem': 'Margen (en A4)', 'img.m0': 'Sin margen', 'img.m10': 'Margen 10 mm', 'img.m20': 'Margen 20 mm',
  'img.acao': 'Crear PDF', 'img.add': 'Agregando {nome}…', 'img.nao_sup': '{nome}: formato de imagen no admitido.',
  'img.nenhuma': 'No se pudo agregar ninguna imagen.', 'img.pags': 'Listo: {n} página(s).',

  'pi.dpi100': '100 DPI (pantalla)', 'pi.dpi150': '150 DPI (recomendado)', 'pi.dpi200': '200 DPI (impresión)',
  'pi.png': 'PNG (sin pérdida)', 'pi.jpg': 'JPG (menor)', 'pi.acao': 'Generar imágenes',
  'pi.pag': '{nome}: página {i}/{total}…', 'pi.zip': 'Armando el ZIP…', 'pi.fim': 'Listo: {n} imagen(es).',

  'mw.ph': 'CONFIDENCIAL', 'mw.texto': 'Texto', 'mw.pos_diag': 'Diagonal, centrado', 'mw.pos_rod': 'Pie', 'mw.pos_topo': 'Encabezado',
  'mw.intensidade': 'Intensidad', 'mw.suave1': 'Muy suave', 'mw.suave2': 'Suave', 'mw.suave3': 'Fuerte',
  'mw.cinza': 'Gris', 'mw.vermelho': 'Rojo', 'mw.azul': 'Azul', 'mw.acao': 'Aplicar marca de agua',

  'nm.formato': 'Formato', 'nm.f1': '1, 2, 3…', 'nm.f2': 'Página 1, Página 2…', 'nm.f3': '1 / 10', 'nm.f4': 'Página 1 de 10',
  'nm.fmt1': '{n}', 'nm.fmt2': 'Pagina {n}', 'nm.fmt3': '{n} / {t}', 'nm.fmt4': 'Pagina {n} de {t}',
  'nm.pos_rc': 'Pie centro', 'nm.pos_rd': 'Pie derecha', 'nm.pos_re': 'Pie izquierda', 'nm.pos_tc': 'Encabezado centro', 'nm.pos_td': 'Encabezado derecha',
  'nm.comecar': 'Comenzar en', 'nm.peq': 'Pequeño', 'nm.med': 'Mediano', 'nm.gra': 'Grande', 'nm.acao': 'Numerar páginas',

  'ex.acao': 'Extraer texto', 'ex.dica': 'Funciona con PDF que ya tienen texto. Si el PDF está escaneado (solo imagen), usa antes la herramienta <b>PDF con búsqueda (OCR)</b>.',
  'ex.pag': 'Página {n}', 'ex.pouco': '{nome}: casi no se encontró texto. Parece escaneado — usa primero la herramienta de OCR.',


  'gi.para': 'Girar a', 'gi.dir': 'Derecha (90°)', 'gi.esq': 'Izquierda (90°)', 'gi.180': 'Al revés (180°)', 'gi.acao': 'Girar',
  'di.como': 'Cómo dividir', 'di.cada': 'Una página por archivo', 'di.blocos': 'En bloques de N páginas', 'di.por_bloco': 'Páginas por bloque',
  'di.acao': 'Dividir', 'di.gerados': '{nome}: {n} archivos generados.',
  'rc.escolha': 'Elige el PDF', 'rc.sel_t': 'Arrastra un PDF', 'rc.nao_abriu': 'No se pudo abrir este PDF.',
  'rc.ajuste': 'Ajusta los márgenes a cortar', 'rc.dica': 'El rectángulo muestra lo que quedará. Los márgenes valen para todas las páginas.',
  'rc.cima': 'Arriba', 'rc.baixo': 'Abajo', 'rc.esq': 'Izquierda', 'rc.dir': 'Derecha', 'rc.mm': '{lado} (mm)',
  'rc.salvar': 'Guardar', 'rc.acao': 'Recortar y guardar', 'rc.margem_demais': 'Los márgenes eliminan toda la página. Reduce los valores.',
  'fp.capture': 'Fotografía o elige las imágenes', 'fp.abrir_cam': '📷 Abrir cámara', 'fp.capturar': 'Capturar foto',
  'fp.fechar_cam': 'Cerrar cámara', 'fp.escolher': 'O elegir imágenes', 'fp.sem_cam': 'No se pudo abrir la cámara (permiso denegado o sin cámara). Usa "Elegir imágenes".',
  'fp.tam': 'Tamaño de página', 'fp.a4': 'A4 vertical', 'fp.ajustar': 'Tamaño de la foto', 'fp.gerar': 'Generar PDF',
  'fp.foto': 'Foto {n}', 'fp.remover': 'Quitar', 'fp.nome_pdf': 'documento_escaneado.pdf',
  'nome.unido': 'documento_unido.pdf', 'nome.imagens': 'imagenes.pdf', 'nome.zip_img': 'imagenes_pdf.zip',
  'suf.marca': 'marca', 'suf.numerado': 'numerado', 'suf.compactado': 'comprimido', 'suf.organizado': 'organizado', 'suf.extraido': 'extraido',
  'suf.girado': 'girado', 'suf.dividido': 'dividido', 'suf.recortado': 'recortado',
};

let idiomaAtual = detectar();
const ouvintes = [];

function detectar() {
  // Chosen before, or already in use in this tab (reloading a tool page keeps it).
  for (const guarda of ['localStorage', 'sessionStorage']) {
    try { const s = window[guarda].getItem(CHAVE); if (s && DIC[s]) return s; } catch {}
  }
  if (document.documentElement.dataset.pagina) return 'pt'; // the tool pages are in Portuguese
  const nav = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  return DIC[nav] ? nav : 'pt';
}

export function idioma() { return idiomaAtual; }

export function setIdioma(code) {
  if (!DIC[code]) return;
  if (code === idiomaAtual) { aplicarLang(code); return; }
  idiomaAtual = code;
  try { localStorage.setItem(CHAVE, code); } catch {}
  aplicarLang(code);
  for (const fn of ouvintes) { try { fn(code); } catch (e) { console.error(e); } }
}

function aplicarLang(code) {
  const info = IDIOMAS.find((i) => i.code === code);
  if (info) document.documentElement.lang = info.htmlLang;
  try { sessionStorage.setItem(CHAVE, code); } catch {}
}

export function onMudanca(fn) { ouvintes.push(fn); }

// Lets a tool module ship its own strings: registrar({ pt: {...}, en: {...}, es: {...} }).
export function registrar(extra) {
  for (const [lang, chaves] of Object.entries(extra)) Object.assign(DIC[lang] || (DIC[lang] = {}), chaves);
}

export function t(chave, params) {
  let s = (DIC[idiomaAtual] && DIC[idiomaAtual][chave]) ?? DIC.pt[chave] ?? chave;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split('{' + k + '}').join(v);
  return s;
}

aplicarLang(idiomaAtual);
