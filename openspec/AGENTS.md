# OpenSpec — como trabalhar neste projeto

Este diretório segue a convenção do [OpenSpec](https://github.com/Fission-AI/OpenSpec):
as **specs** descrevem o comportamento que já existe (a verdade atual); as
**changes** são propostas de mudança que, depois de implementadas e aprovadas,
são incorporadas às specs e arquivadas.

## Estrutura

```
openspec/
  project.md              Contexto do projeto (stack, convenções)
  AGENTS.md               Este guia
  specs/<capability>/spec.md     Verdade atual, por capacidade
  changes/<id>/
    proposal.md           Por quê, o que muda, impacto
    tasks.md              Checklist de implementação
    design.md             (opcional) decisões técnicas
    specs/<capability>/spec.md   Delta: ## ADDED / ## MODIFIED / ## REMOVED
```

## Fluxo

1. Criar uma change em `changes/<id>/` com `proposal.md`, `tasks.md` e o delta das
   specs afetadas.
2. Implementar, marcando as tarefas em `tasks.md`.
3. Ao concluir, incorporar o delta à spec em `specs/<capability>/spec.md` e mover
   a change para `changes/archive/`.

## Formato das requisitos

Cada requisito usa o verbo **SHALL** e tem ao menos um cenário:

```
### Requirement: O sistema SHALL ...
Texto do requisito.

#### Scenario: Caso de uso
- **WHEN** condição
- **THEN** resultado esperado
```
