# Add sidebar navigation

## Why

Hoje a única forma de chegar a uma ferramenta é pela tela inicial (os cartões).
Depois de entrar em uma ferramenta, o usuário precisa voltar ao início para trocar
de função. Com 9 ferramentas (e mais por vir), isso é lento. Uma navegação lateral
persistente deixa todas as features sempre visíveis e a um clique, e dá ao produto
uma cara de "aplicativo" mais profissional.

## What Changes

- Adicionar uma **barra lateral** persistente listando todas as ferramentas,
  agrupadas por categoria (Converter, Organizar, Editar), além de um link "Início".
- **Busca** no topo da barra para filtrar ferramentas pelo nome/descrição.
- **Estado ativo** destacando a ferramenta aberta, sincronizado com a rota (hash).
- Comportamento **responsivo**: no celular a barra vira um menu deslizante
  (off-canvas) aberto por um botão "☰", com fundo escurecido (backdrop).
- **Efeitos de UI**: transição de deslize, destaque animado do item ativo, hover
  suave e entrada escalonada dos itens — tudo respeitando `prefers-reduced-motion`.
- Remover o botão "← Ferramentas" do topo (a barra e a marca passam a cobrir a
  volta ao início).

## Impact

- Specs afetadas: nova capability `navigation`.
- Código: `app/index.html` (shell com barra + backdrop + botão de menu),
  `app/app.js` (construção da barra, filtro, estado ativo, toggle mobile),
  `app/style.css` (layout e animações).
- Sem impacto em privacidade: navegação é puramente local; nada é enviado.
