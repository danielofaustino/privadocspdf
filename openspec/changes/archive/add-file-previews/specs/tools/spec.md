## ADDED Requirements

### Requirement: Prévia dos arquivos escolhidos
As ferramentas que aceitam vários arquivos SHALL mostrar a primeira página de cada um,
desenhada no próprio aparelho.

#### Scenario: Escolher arquivos
- **WHEN** o usuário escolhe um ou mais arquivos
- **THEN** cada um SHALL aparecer com a primeira página, o nome e o número de páginas

#### Scenario: Arquivo sem prévia
- **WHEN** o arquivo tem senha ou não pode ser lido
- **THEN** o cartão SHALL dizer isso, e os outros arquivos continuam com a prévia

#### Scenario: Ampliar
- **WHEN** o usuário aciona a prévia
- **THEN** o arquivo SHALL abrir em tamanho grande, com todas as páginas

### Requirement: Ordem visível
Quando a ordem muda o resultado, os cartões SHALL ser numerados e reordenáveis com mouse,
toque e teclado.

#### Scenario: Arrastar um arquivo
- **WHEN** o usuário arrasta um cartão para outra posição
- **THEN** os números SHALL acompanhar, e o arquivo final SHALL sair nessa ordem
