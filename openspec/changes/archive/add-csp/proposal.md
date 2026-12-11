# Add Content-Security-Policy

## Why

A promessa do produto é "nada sai do seu computador". Hoje isso é verdade no
código, mas depende do código servido continuar limpo. Uma CSP faz o próprio
navegador **bloquear** qualquer tentativa de enviar dados para fora do domínio —
transformando a promessa em garantia técnica, auditável pela TI do cliente.

## What Changes

- Adicionar uma `Content-Security-Policy` restritiva: `default-src 'self'`, sem
  permitir `connect-src` para domínios externos.
- Permitir o necessário para o app funcionar: `script-src 'self' blob'
  'wasm-unsafe-eval'` (WebAssembly do Tesseract), `worker-src 'self' blob:`,
  `img-src 'self' data: blob:`.
- Aplicar a CSP via `<meta>` no HTML e via cabeçalho HTTP (Netlify e servidor
  Windows), além de `nosniff`, `Referrer-Policy: no-referrer` e `frame-ancestors`.

## Impact

- Nova capability `security`.
- Arquivos: `app/index.html` (meta), `netlify.toml` (headers), `servidor.ps1`
  (headers). Sem mudança de comportamento das ferramentas.
