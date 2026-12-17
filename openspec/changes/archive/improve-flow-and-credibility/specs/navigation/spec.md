## MODIFIED Requirements

### Requirement: Barra lateral de navegação
O sistema SHALL exibir, dentro das ferramentas, uma barra lateral com todas as
ferramentas agrupadas por categoria e um atalho para a tela inicial. Na tela inicial,
a lista completa SHALL aparecer na própria página, com busca.

#### Scenario: Trocar de ferramenta pela barra
- **WHEN** o usuário clica em uma ferramenta na barra lateral
- **THEN** o sistema SHALL abrir essa ferramenta e atualizar o endereço

#### Scenario: Buscar na tela inicial
- **WHEN** o usuário digita "agua" na busca
- **THEN** a lista SHALL mostrar "Marca d'água"

## ADDED Requirements

### Requirement: Começar pelo arquivo
O sistema SHALL aceitar arquivos na tela inicial e oferecer as ferramentas adequadas.

#### Scenario: Soltar um PDF
- **WHEN** o usuário solta um PDF em qualquer parte da tela inicial e escolhe uma ferramenta
- **THEN** a ferramenta SHALL abrir com o arquivo já selecionado

### Requirement: Continuar com o resultado
O sistema SHALL permitir levar o PDF salvo para outra ferramenta sem escolhê-lo de novo.

#### Scenario: Diminuir e assinar
- **WHEN** o usuário diminui um PDF e escolhe "Assinar PDF" abaixo do resultado
- **THEN** a ferramenta de assinatura SHALL abrir com o PDF diminuído
