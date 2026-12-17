# PrivaDocPDF

Suíte de ferramentas de PDF para escritório que roda **100% no navegador** — seus arquivos nunca saem do computador. · A suite of office PDF tools that runs **100% in the browser** — your files never leave your computer.

### 🌐 [privadocpdf.com.br](https://privadocpdf.com.br)

Abra no navegador e use — sem instalar nada, sem cadastro. · Open it in your browser and use it — nothing to install, no sign-up.

**🇧🇷 [Português](#português) · 🇺🇸 [English](#english)**

---

## Português

Converta, organize e edite PDFs no dia a dia do escritório, direto no navegador, **sem instalar nada** e **sem enviar arquivos para a internet**.

Ótimo para computadores corporativos que bloqueiam a instalação de programas: é só abrir o site no navegador (Edge, Chrome, Firefox ou Safari, também no celular), e qualquer pessoa consegue usar.

### Ferramentas

- **PDF pesquisável (OCR):** mantém a imagem de cada página e adiciona uma camada de texto invisível que você pode buscar (Ctrl+F), selecionar e copiar. Inclui **revisão** das palavras de leitura duvidosa (ideal para lotes e datas) e **reforço** de letras finas em fax e cópias ruins.
- **Juntar PDFs:** combina vários PDFs em um só, na ordem que você escolher. Mostra a primeira página de cada arquivo; arraste para ordenar.
- **Organizar páginas:** reordene arrastando, **gire**, **exclua**, **divida** e **extraia** páginas marcadas.
- **Imagens → PDF:** transforma JPG, PNG e outras imagens em um PDF, uma por página (tamanho da imagem ou A4).
- **PDF → Imagens:** exporta cada página como PNG ou JPG e baixa tudo em um ZIP.
- **Extrair texto:** salva o texto de um PDF como `.txt`.
- **Marca d'água:** carimba um texto (ex.: CONFIDENCIAL) em todas as páginas, em diagonal, rodapé ou topo.
- **Números de página:** numeração no rodapé ou topo, com vários formatos (`1 / 10`, `Página 1 de 10`…).
- **Diminuir PDF (comprimir):** reduz as imagens e mantém o texto selecionável. Dá para escolher o tamanho máximo (ex.: até 2 MB) que o e-mail ou sistema aceita.
- **PDF → Word:** gera um `.docx` editável com parágrafos, negrito, itálico e imagens. Tabelas viram texto alinhado; PDFs escaneados precisam do OCR antes.
- **Preencher PDF:** escreva textos, ✓, X e data em formulários e contratos.
- **Girar PDF:** gira as páginas 90° (esquerda/direita) ou 180°.
- **Dividir PDF:** separa em vários arquivos — uma página por arquivo ou em blocos de N páginas (sai em ZIP).
- **Recortar PDF:** corta as margens das páginas, com pré-visualização do que vai sobrar.
- **Foto → PDF:** fotografe documentos com a câmera do celular (ou escolha imagens) e gere um PDF.
- **Digitalizar documento:** fotografe papéis (ou traga as fotos) e gere um PDF limpo: acha a folha, endireita, permite ajustar as bordas e aplicar preto e branco, cinza ou cores sem sombra.
- **Ocultar dados (redação):** apaga de verdade CPF, nomes, e-mails ou qualquer área marcada — o conteúdo é removido, não só coberto.
- **Assinar PDF:** desenhe, digite ou envie sua assinatura e posicione nas páginas (assinatura visual; a ferramenta indica onde fazer a assinatura com validade jurídica no Brasil, em Portugal, na UE e em outros países).
- **Proteger com senha:** criptografa o PDF com AES-256 (com restrições opcionais de impressão, cópia e edição).
- **Desbloquear PDF:** remove a senha de abertura de um PDF cuja senha você sabe (não quebra senhas nem contorna restrições).

A interface está disponível em **português, inglês e espanhol** (troque pelo seletor de bandeiras no topo).

### Segurança e privacidade

- **Nada é enviado:** os arquivos são processados na memória do navegador. Nenhum upload, nenhum servidor recebe seus documentos.
- **Não deixa rastro:** ao fechar a aba, seus arquivos somem. O navegador guarda só o próprio site e suas preferências.
- **Funciona offline:** depois da primeira visita, o site abre e funciona sem internet, e pode ser [instalado como aplicativo](https://privadocpdf.com.br/instalar/). O OCR precisa de conexão no primeiro uso.
- **Código aberto (MIT):** sua equipe de TI pode auditar exatamente o que o programa faz.

### Por que é seguro usar online

Só o **código do app** é baixado do servidor; os seus PDFs são processados no seu navegador e **nenhum arquivo é enviado**. Uma Content-Security-Policy rígida faz o navegador bloquear qualquer conexão para fora do próprio site — então, mesmo que quisesse, o app não teria como mandar seus arquivos para lugar nenhum.

### Como usar

1. Abra **[privadocpdf.com.br](https://privadocpdf.com.br)** e escolha a ferramenta no menu.
2. Arraste os arquivos para a página, ajuste as opções e clique no botão de ação.
3. O resultado vai para a pasta **Downloads**.

> Dica: o campo **Páginas** aceita `3-5`, `1, 4, 9`, `10-` (da 10 até o fim) ou fica vazio para usar todas.

### Problemas comuns

| Situação | O que fazer |
|---|---|
| Leitura errada de números no OCR | Deixe **Revisar o texto antes de salvar** ligado e corrija as palavras destacadas. Teste também **Reforçar letras finas**. |
| OCR demorado | Cada página leva alguns segundos. São usados até 4 núcleos do processador. 200 DPI é mais rápido. |
| PDF com senha não abre nas ferramentas | Use **Desbloquear PDF** primeiro (com a senha que você sabe). |

### Publicar sua própria cópia

É um site estático, sem backend nem build. No **Cloudflare Pages**: *Workers & Pages → Create → Pages → Connect to Git*, comando de build vazio e pasta publicada `app` — ou como Worker (o [`wrangler.jsonc`](wrangler.jsonc) já publica a pasta `app`) — o arquivo [`app/_headers`](app/_headers) aplica a CSP e os cabeçalhos de segurança. No Netlify: *Add new site → Import an existing project*, escolha este repositório e confirme — o [`netlify.toml`](netlify.toml) já define a pasta publicada (`app`), os tipos de arquivo e os cabeçalhos de segurança. Também funciona em GitHub Pages ou Vercel publicando a pasta `app`.

Para desenvolver localmente, sirva a pasta `app` por HTTP (abrir o `index.html` direto do disco não funciona, porque o navegador bloqueia os *workers* do OCR em `file://`):

```
python3 -m http.server 8080 -d app
```

As páginas de cada ferramenta (`app/juntar-pdf/` etc.) e o `sitemap.xml` são gerados e versionados. Depois de mudar `app/index.html`, `app/js/pages.js` ou `scripts/guides.mjs`, rode `node scripts/generate-pages.mjs`.

### Como funciona

```
site estático (pasta app/) → seu navegador
      ├─ PDF.js           renderiza as páginas
      ├─ Tesseract (WASM) lê o texto e a posição de cada palavra (OCR)
      └─ pdf-lib          monta o PDF de saída
```

### Licença

[MIT](LICENSE): uso livre, inclusive comercial. Os componentes de terceiros incluídos (Tesseract, PDF.js, pdf-lib e @cantoo/pdf-lib) têm licenças próprias, também livres (Apache-2.0 e MIT). Veja [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

## English

Convert, organize and edit everyday office PDFs right in the browser, **without installing anything** and **without uploading files anywhere**.

Great for locked-down corporate PCs that block software installation: just open the site in the browser (Edge, Chrome, Firefox or Safari, on mobile too), and anyone can use it.

### Tools

- **Searchable PDF (OCR):** keeps each page's image and adds an invisible text layer you can search (Ctrl+F), select and copy. Includes a **review** step for low-confidence words (ideal for lot numbers and dates) and stroke **thickening** for faxes and poor copies.
- **Merge PDFs:** combine several PDFs into one, in the order you choose. Shows the first page of each file; drag to reorder.
- **Organize pages:** reorder by dragging, **rotate**, **delete**, **split** and **extract** marked pages.
- **Images → PDF:** turn JPG, PNG and other images into a PDF, one per page (image size or A4).
- **PDF → Images:** export each page as PNG or JPG and download them all in a ZIP.
- **Extract text:** save a PDF's text as a `.txt` file.
- **Watermark:** stamp text (e.g. CONFIDENTIAL) on every page — diagonal, footer or header.
- **Page numbers:** numbering in the footer or header, with several formats (`1 / 10`, `Page 1 of 10`…).
- **Compress PDF:** shrinks the images and keeps the text selectable. You can pick the maximum size (e.g. up to 2 MB) the email or system accepts.
- **PDF → Word:** creates an editable `.docx` with paragraphs, bold, italics and images. Tables become aligned text; scanned PDFs need OCR first.
- **Fill PDF:** write text, ✓, X and dates on forms and contracts.
- **Rotate PDF:** rotate pages 90° (left/right) or 180°.
- **Split PDF:** separate into several files — one page per file or in blocks of N pages (delivered as a ZIP).
- **Crop PDF:** trim page margins, with a live preview of what will remain.
- **Photo → PDF:** snap documents with your phone camera (or pick images) and build a PDF.
- **Scan document:** take photos of papers (or bring them) and get a clean PDF: finds the sheet, straightens it, lets you adjust the edges and apply black and white, gray or shadow-free color.
- **Redact PDF:** truly removes IDs, names, e-mails or any marked area — the content is erased, not just covered.
- **Sign PDF:** draw, type or upload your signature and place it on the pages (visual signature; the tool points to where a legally binding signature can be made in Brazil, Portugal, the EU and other countries).
- **Protect with password:** encrypts the PDF with AES-256 (optional printing, copying and editing restrictions).
- **Unlock PDF:** removes the open password of a PDF whose password you know (it does not crack passwords or bypass restrictions).

The interface is available in **Portuguese, English and Spanish** (switch with the flag picker at the top).

### Security & privacy

- **Nothing is uploaded:** files are processed in the browser's memory. No upload, no server receives your documents.
- **No traces left:** when you close the tab, your files are gone. The browser keeps only the site itself and your preferences.
- **Works offline:** after the first visit, the site opens and works without internet, and can be [installed as an app](https://privadocpdf.com.br/instalar/). OCR needs a connection on first use.
- **Open source (MIT):** your IT team can audit exactly what it does.

### Why it is safe to use online

Only the **app code** is downloaded from the server; your PDFs are processed in your browser and **no file is uploaded**. A strict Content-Security-Policy makes the browser block any connection outside the site itself — so even if it wanted to, the app could not send your files anywhere.

### Usage

1. Open **[privadocpdf.com.br](https://privadocpdf.com.br)** and pick a tool from the menu.
2. Drop your files onto the page, adjust the options and click the action button.
3. The result goes to your **Downloads** folder.

> Tip: the **Pages** field accepts `3-5`, `1, 4, 9`, `10-` (from 10 to the end) or stays empty for all pages.

### Troubleshooting

| Problem | Fix |
|---|---|
| Misread digits in OCR | Keep **review before saving** on and fix the highlighted words. Also try **thicken strokes**. |
| Slow OCR | Each page takes a few seconds. Up to 4 CPU cores are used. 200 DPI is faster. |
| A password-protected PDF does not open in the tools | Use **Unlock PDF** first (with the password you know). |

### Host your own copy

It is a static site, with no backend and no build step. On **Cloudflare Pages**: *Workers & Pages → Create → Pages → Connect to Git*, empty build command and `app` as the output folder — or as a Worker ([`wrangler.jsonc`](wrangler.jsonc) already publishes `app`) — [`app/_headers`](app/_headers) applies the CSP and security headers. On Netlify: *Add new site → Import an existing project*, pick this repository and confirm — the included [`netlify.toml`](netlify.toml) already sets the publish folder (`app`), content types and security headers. It also works on GitHub Pages or Vercel by publishing the `app` folder.

For local development, serve the `app` folder over HTTP (opening `index.html` straight from disk does not work, because browsers block the OCR workers on `file://`):

```
python3 -m http.server 8080 -d app
```

The tool pages (`app/juntar-pdf/` and so on) and `sitemap.xml` are generated and committed. After changing `app/index.html`, `app/js/pages.js` or `scripts/guides.mjs`, run `node scripts/generate-pages.mjs`.

### How it works

```
static site (app/ folder) → your browser
      ├─ PDF.js           renders the pages
      ├─ Tesseract (WASM) recognizes text and word positions (OCR)
      └─ pdf-lib          builds the output PDF
```

### License

[MIT](LICENSE): free to use, including commercially. Bundled third-party components (Tesseract, PDF.js, pdf-lib and @cantoo/pdf-lib) keep their own permissive licenses (Apache-2.0 and MIT). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
