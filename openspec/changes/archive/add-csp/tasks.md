# Tasks — Add CSP

- [x] 1. Definir a política permitindo WASM/workers/blob e bloqueando origens externas
- [x] 2. Adicionar `<meta http-equiv="Content-Security-Policy">` no index.html
- [x] 3. Adicionar cabeçalhos de segurança no netlify.toml (`/*`)
- [x] 4. Adicionar os mesmos cabeçalhos no servidor.ps1
- [x] 5. Testar no navegador: OCR (WASM) e ferramentas funcionam sem violação de CSP
- [x] 6. Testar que um envio para domínio externo é bloqueado pelo navegador
