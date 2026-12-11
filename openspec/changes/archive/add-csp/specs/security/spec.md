# Security Specification (delta)

## ADDED Requirements

### Requirement: Content-Security-Policy restritiva
O sistema SHALL declarar uma Content-Security-Policy que impeça o navegador de
abrir conexões para qualquer origem fora do próprio domínio, preservando o
funcionamento local (WebAssembly, workers em blob, imagens em data/blob).

#### Scenario: Bloqueio de envio externo
- **WHEN** um script tenta enviar dados para um domínio externo
- **THEN** o navegador SHALL bloquear a conexão por violação de CSP
