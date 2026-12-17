# Proposta: ver os arquivos antes de usar

## Por quê
Retorno de uma cliente: no iLovePDF dá para ver os documentos antes de juntar e saber
qual vai primeiro. Aqui a lista mostrava só os nomes, e nomes de scanner
(`Scan_2026_12_17_...`) não dizem nada.

## O que muda
- **Cartões com a primeira página** em toda escolha de vários arquivos, inclusive na
  tela inicial.
- **Ordem visível:** cartões numerados, com arrastar, ◀ ▶ e ordenar por nome em Juntar
  PDFs, Imagens → PDF e Foto → PDF.
- **Ampliar e folhear** o arquivo; **girar** no cartão em Juntar PDFs.
- **Organizar páginas** usa o mesmo arrastar, que agora funciona no toque.

Ferramentas de um arquivo só (organizar, recortar, ocultar, assinar, preencher) continuam
com uma linha: elas já mostram a página logo abaixo.

## Impacto
- Spec afetada: `tools`.
- Código: `cartoes.js`, `previa.js`, `ordenar.js` (novos), `core.js`, `tools.js`,
  `tools2.js`, `style.css`, `i18n.js`.
- Nada sai do aparelho: as prévias são desenhadas com o pdf.js que já existia, lendo só
  os trechos necessários do arquivo. Nenhuma biblioteca nova; a CSP não muda.
