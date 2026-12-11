# Privacy Specification

## Purpose

A promessa central do produto: os documentos do usuário são processados apenas no
navegador e nunca saem do computador.

## Requirements

### Requirement: Processamento somente local
O sistema SHALL processar todos os arquivos do usuário exclusivamente no
navegador, sem enviar o conteúdo para nenhum servidor ou serviço externo.

#### Scenario: Nenhum upload do conteúdo do usuário
- **WHEN** o usuário processa qualquer arquivo em qualquer ferramenta
- **THEN** o sistema SHALL NOT enviar o conteúdo do arquivo por rede a nenhum
  destino externo

### Requirement: Sem persistência de conteúdo
O sistema SHALL NOT armazenar o conteúdo dos arquivos do usuário entre sessões
(sem `localStorage`/`indexedDB`/cookies com conteúdo).

#### Scenario: Nada permanece após fechar a aba
- **WHEN** o usuário fecha a aba do navegador
- **THEN** nenhum arquivo ou conteúdo processado SHALL permanecer armazenado

### Requirement: Funcionamento offline
O sistema SHALL funcionar sem conexão com a internet após o carregamento inicial
da página, carregando todas as bibliotecas do próprio domínio.

#### Scenario: Uso sem internet
- **WHEN** a página já foi carregada e a conexão é desligada
- **THEN** todas as ferramentas SHALL continuar funcionando
