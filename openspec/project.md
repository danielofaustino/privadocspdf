# PrivaDocsPDF

## Purpose

PrivaDocsPDF é uma suíte de ferramentas de PDF para escritório que roda **100% no
navegador**. Os arquivos do usuário nunca são enviados para a internet nem ficam
guardados em servidor: todo o processamento (OCR, edição, conversão) acontece na
máquina de quem usa. O objetivo é oferecer a utilidade de um "ilovepdf/smallpdf"
sem o risco de privacidade de subir documentos sensíveis para a nuvem.

Público-alvo: equipes de RH, jurídico, contabilidade e saúde, e computadores
corporativos que bloqueiam instalação de software.

## Tech Stack

- **Frontend:** HTML, CSS e JavaScript puro (ES modules). Sem build, sem framework.
- **OCR:** Tesseract.js (WebAssembly) + dados de idioma `eng`/`por`.
- **PDF:** pdf.js (renderização/leitura) e pdf-lib (montagem/edição).
- **Empacotamento:** todas as bibliotecas ficam em `app/lib/` (vendored), para
  funcionar offline e sem CDN.
- **Distribuição:** (a) Windows — `servidor.ps1` serve a pasta `app/` em
  `localhost` via `INICIAR.bat`, sem instalação; (b) Web — site estático
  (Netlify/GitHub Pages/Vercel), publicando a pasta `app/`.

## Project Conventions

- **Idioma da interface:** português do Brasil. Código e nomes de arquivos também
  em português, seguindo o padrão já existente em `app/js/`.
- **Privacidade é regra:** nenhuma funcionalidade pode enviar dados para fora do
  navegador nem persistir arquivos do usuário (sem `localStorage`/`indexedDB` de
  conteúdo, sem upload). Qualquer exceção precisa ser explícita e aprovada.
- **Sem dependências novas de runtime:** novas bibliotecas entram vendored em
  `app/lib/`, nunca por CDN.
- **Acessibilidade:** respeitar `prefers-reduced-motion`, navegação por teclado e
  rótulos `aria-*`.

## Estrutura do código

- `app/index.html` — shell da página.
- `app/app.js` — roteador por hash, tela inicial e (nova) navegação lateral.
- `app/js/core.js` — utilidades, carregamento de PDF e componentes de UI.
- `app/js/ocr.js` — ferramenta de OCR + revisão.
- `app/js/tools.js` — demais ferramentas (juntar, organizar, imagens, etc.).
- `app/js/zip.js` — gerador de ZIP (método store).
