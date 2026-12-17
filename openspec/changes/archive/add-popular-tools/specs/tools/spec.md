# Delta: tools

## ADDED Requirements

### Requirement: Diminuir PDF
O sistema SHALL reduzir as imagens do PDF mantendo o texto selecionável, e SHALL
aceitar um tamanho máximo em MB.

#### Scenario: Limite escolhido
- **WHEN** o usuário escolhe "Até 1 MB" e o arquivo pode chegar a esse tamanho
- **THEN** o resultado tem no máximo 1.000.000 bytes e o texto continua selecionável

#### Scenario: Não há o que diminuir
- **WHEN** o arquivo já está no menor tamanho possível
- **THEN** nenhum arquivo é salvo e o motivo é exibido

### Requirement: PDF → Word
O sistema SHALL gerar um `.docx` editável com parágrafos, negrito, itálico e imagens.

#### Scenario: PDF escaneado
- **WHEN** o PDF só tem imagens
- **THEN** nada é salvo e o usuário é orientado a usar o OCR antes

### Requirement: Preencher PDF
O sistema SHALL permitir colocar textos, marcações e data nas páginas e salvar como texto real.

#### Scenario: Página girada
- **WHEN** o usuário escreve em uma página girada
- **THEN** o texto sai na posição e na direção vistas na tela
