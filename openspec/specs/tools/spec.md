# Tools Specification

## Purpose

Conjunto de ferramentas de PDF disponíveis na suíte, cada uma acessível por uma
rota própria (`#/t/<id>`) e executada inteiramente no navegador.

## Requirements

### Requirement: Ferramenta de OCR (PDF pesquisável)
O sistema SHALL converter um PDF escaneado em um PDF pesquisável, preservando a
imagem original de cada página e adicionando uma camada de texto invisível.

#### Scenario: Gerar PDF pesquisável
- **WHEN** o usuário envia um PDF escaneado e aciona "Gerar PDF pesquisável"
- **THEN** o resultado baixado contém o texto reconhecido, selecionável e
  localizável por busca

#### Scenario: Revisar leituras duvidosas
- **WHEN** a opção de revisão está ligada
- **THEN** o sistema SHALL exibir as palavras de baixa confiança destacadas e
  permitir corrigi-las antes de salvar

### Requirement: Ferramentas de organização de páginas
O sistema SHALL permitir juntar PDFs e organizar páginas (reordenar, girar,
excluir, dividir e extrair) sem enviar dados para fora do navegador.

#### Scenario: Juntar vários PDFs
- **WHEN** o usuário escolhe dois ou mais PDFs e define a ordem
- **THEN** o sistema SHALL produzir um único PDF com as páginas na ordem definida

#### Scenario: Reordenar, girar e excluir páginas
- **WHEN** o usuário manipula as páginas de um PDF na ferramenta de organização
- **THEN** o PDF salvo SHALL refletir a nova ordem, as rotações e as exclusões

### Requirement: Ferramentas de conversão
O sistema SHALL converter entre PDF e outros formatos: imagens → PDF, PDF →
imagens (em um ZIP) e extração de texto para `.txt`.

#### Scenario: Exportar páginas como imagens
- **WHEN** o usuário envia um PDF e escolhe PNG ou JPG
- **THEN** o sistema SHALL gerar uma imagem por página e entregá-las em um ZIP

### Requirement: Ferramentas de edição
O sistema SHALL aplicar marca d'água, numeração de páginas e compactação a PDFs.

#### Scenario: Aplicar marca d'água
- **WHEN** o usuário informa um texto e aciona a marca d'água
- **THEN** o texto SHALL aparecer em todas as páginas do PDF resultante
