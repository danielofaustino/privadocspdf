# Navigation Specification

## Purpose

Como o usuário encontra e alterna entre as ferramentas da suíte, no desktop e no
celular. A navegação é puramente local (hash routing); nada é enviado.

## Requirements

### Requirement: Barra lateral de navegação
O sistema SHALL exibir uma barra lateral persistente com todas as ferramentas,
agrupadas por categoria, além de um atalho para a tela inicial.

#### Scenario: Navegar por uma ferramenta pela barra
- **WHEN** o usuário clica em uma ferramenta na barra lateral
- **THEN** o sistema SHALL abrir essa ferramenta e atualizar a rota (hash)

#### Scenario: Voltar ao início pela barra
- **WHEN** o usuário clica em "Início" na barra lateral
- **THEN** o sistema SHALL exibir a tela inicial

### Requirement: Indicação da ferramenta ativa
O sistema SHALL destacar, na barra lateral, o item correspondente à rota atual.

#### Scenario: Destaque sincronizado com a rota
- **WHEN** a rota muda (por clique na barra, nos cartões ou pela URL)
- **THEN** o item correspondente na barra SHALL ficar marcado como ativo e os
  demais SHALL NOT ficar marcados

### Requirement: Busca de ferramentas
O sistema SHALL oferecer um campo de busca que filtra as ferramentas da barra pelo
nome e pela descrição.

#### Scenario: Filtrar por texto
- **WHEN** o usuário digita um termo no campo de busca
- **THEN** a barra SHALL mostrar apenas as ferramentas cujo nome ou descrição
  contêm o termo, ocultando os títulos de grupos sem resultados

#### Scenario: Nenhum resultado
- **WHEN** o termo buscado não corresponde a nenhuma ferramenta
- **THEN** a barra SHALL exibir uma mensagem de "nenhuma ferramenta encontrada"

### Requirement: Navegação responsiva
Em telas pequenas, o sistema SHALL apresentar a barra como um menu deslizante
acionado por um botão, com fundo escurecido.

#### Scenario: Abrir e fechar no celular
- **WHEN** o usuário toca no botão de menu em uma tela pequena
- **THEN** a barra SHALL deslizar para dentro sobre um fundo escurecido

#### Scenario: Fechar após escolher
- **WHEN** o usuário seleciona uma ferramenta, toca no fundo escurecido ou pressiona Esc
- **THEN** a barra SHALL se fechar

### Requirement: Movimento acessível
O sistema SHALL reduzir ou remover as animações quando o usuário tiver
`prefers-reduced-motion` ativado.

#### Scenario: Preferência por menos movimento
- **WHEN** o sistema operacional do usuário sinaliza `prefers-reduced-motion`
- **THEN** as transições e animações de entrada SHALL ser desativadas ou reduzidas
