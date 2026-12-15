# Proposta: ferramentas mais procuradas

## Por quê
"PDF para Word", "diminuir PDF" e preencher formulários estão entre as tarefas de
PDF mais comuns. As duas novas não existiam, e a compactação transformava toda
página em imagem, perdendo o texto.

## O que muda
- **Diminuir PDF:** recomprime só as imagens, mantém texto e links e aceita um
  tamanho máximo em MB. Transformar páginas em imagens vira opção.
- **PDF → Word:** gera `.docx` no navegador, sem biblioteca nova.
- **Preencher PDF:** textos, ✓, X e data sobre as páginas.
- **Início:** seção "Mais procuradas".

## Impacto
- Specs afetadas: `tools`.
- Código: `compactar.js`, `docx.js`, `tools4.js`, `core.js`, `app.js`.
- Limites: no Word, tabelas viram texto alinhado; linhas, cores e fundos não são copiados.
