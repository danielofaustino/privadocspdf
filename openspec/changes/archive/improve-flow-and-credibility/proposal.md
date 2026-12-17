# Proposta: fluxo contínuo e aparência confiável

## Por quê
- A tela inicial repetia 6 ferramentas, não aceitava arquivos e tinha um botão de
  apoio sobre os cartões.
- Nas ferramentas, as opções apareciam antes do arquivo e o botão principal ficava
  fora da tela.
- "Funciona offline" não era verdade para quem abria só a tela inicial.

## O que muda
- **Arquivo primeiro:** solte ou escolha na tela inicial e depois decida o que fazer.
- **Um passo por vez:** opções e botão aparecem depois do arquivo.
- **Continuar com este arquivo:** o resultado segue para outra ferramenta.
- **Confiança:** como conferir a privacidade, rodapé completo, tipografia própria.
- **Offline:** partes carregadas sob demanda são adiantadas, exceto o OCR (7 MB).

## Impacto
- Specs afetadas: `navigation`, `tools`, `privacy`.
- Código: `app.js`, `core.js`, `style.css`, `i18n.js`, `index.html`.
- Nenhuma conexão externa nova; a CSP não muda.
