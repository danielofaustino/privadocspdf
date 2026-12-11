# Security Specification

## Purpose

Garantias técnicas que reforçam a promessa de privacidade, de forma verificável
por terceiros (ex.: equipe de TID do usuário).

## Requirements

### Requirement: Content-Security-Policy restritiva
O sistema SHALL declarar uma Content-Security-Policy que impeça o navegador de
abrir conexões para qualquer origem fora do próprio domínio.

#### Scenario: Bloqueio de envio externo
- **WHEN** qualquer script da página tenta enviar dados para um domínio externo
- **THEN** o navegador SHALL bloquear a conexão por violação de CSP

#### Scenario: Funcionalidades locais preservadas
- **WHEN** o usuário usa o OCR (WebAssembly) e as demais ferramentas
- **THEN** a CSP SHALL permitir o que é do próprio domínio (scripts, workers em
  blob, WASM, imagens em data/blob) para que tudo continue funcionando

### Requirement: CSP presente nas duas formas de distribuição
O sistema SHALL aplicar a CSP tanto via `<meta>` na página quanto via cabeçalho
HTTP no servidor local (Windows) e na publicação web (Netlify).

#### Scenario: Auditável pela TI
- **WHEN** a equipe de TI inspeciona os cabeçalhos de resposta ou o HTML
- **THEN** a Content-Security-Policy SHALL estar presente e legível

### Requirement: Cabeçalhos de endurecimento
O sistema SHALL enviar `X-Content-Type-Options: nosniff`, `Referrer-Policy:
no-referrer` e impedir o embute em iframes de outros sites
(`frame-ancestors 'none'` / `X-Frame-Options: DENY`).
