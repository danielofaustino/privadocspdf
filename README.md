# PrivaDocsPDF

Suíte de ferramentas de PDF para escritório que roda **100% no navegador** — seus arquivos nunca saem do computador. · A suite of office PDF tools that runs **100% in the browser** — your files never leave your computer.

### ⬇️ [Baixar para Windows / Download for Windows (ZIP)](https://github.com/danielofaustino/pdf-ocr-portable/archive/refs/heads/main.zip)

Extraia o ZIP e dê dois cliques em `INICIAR.bat`. · Unzip and double-click `INICIAR.bat`.

> **Máquina bloqueia PowerShell/scripts?** Use a **versão web** (abaixo): mesmo programa, abre numa página, sem instalar nada. · **PowerShell/scripts blocked?** Use the **web version** (below): same program, in a web page, nothing to install.

**🇧🇷 [Português](#português) · 🇺🇸 [English](#english)**

---

## Português

Converta, organize e edite PDFs no dia a dia do escritório, direto no navegador, **sem instalar nada** e **sem enviar arquivos para a internet**.

Foi feito para computadores corporativos que bloqueiam a instalação de programas: basta extrair a pasta ZIP e dar dois cliques em `INICIAR.bat`. Uma página simples abre no navegador (Edge ou Chrome), e qualquer pessoa consegue usar.

### Ferramentas

- **PDF pesquisável (OCR):** mantém a imagem de cada página e adiciona uma camada de texto invisível que você pode buscar (Ctrl+F), selecionar e copiar. Inclui **revisão** das palavras de leitura duvidosa (ideal para lotes e datas) e **reforço** de letras finas em fax e cópias ruins.
- **Juntar PDFs:** combina vários PDFs em um só, na ordem que você escolher (arrastando).
- **Organizar páginas:** reordene arrastando, **gire**, **exclua**, **divida** e **extraia** páginas marcadas.
- **Imagens → PDF:** transforma JPG, PNG e outras imagens em um PDF, uma por página (tamanho da imagem ou A4).
- **PDF → Imagens:** exporta cada página como PNG ou JPG e baixa tudo em um ZIP.
- **Extrair texto:** salva o texto de um PDF como `.txt`.
- **Marca d'água:** carimba um texto (ex.: CONFIDENCIAL) em todas as páginas, em diagonal, rodapé ou topo.
- **Números de página:** numeração no rodapé ou topo, com vários formatos (`1 / 10`, `Página 1 de 10`…).
- **Compactar PDF:** reduz o tamanho do arquivo para caber em e-mail e anexos.
- **Girar PDF:** gira as páginas 90° (esquerda/direita) ou 180°.
- **Dividir PDF:** separa em vários arquivos — uma página por arquivo ou em blocos de N páginas (sai em ZIP).
- **Recortar PDF:** corta as margens das páginas, com pré-visualização do que vai sobrar.
- **Foto → PDF:** fotografe documentos com a câmera do celular (ou escolha imagens) e gere um PDF.
- **Ocultar dados (redação):** apaga de verdade CPF, nomes, e-mails ou qualquer área marcada — o conteúdo é removido, não só coberto.
- **Assinar PDF:** desenhe, digite ou envie sua assinatura e posicione nas páginas (assinatura visual; a ferramenta indica onde fazer a assinatura com validade jurídica no Brasil, em Portugal, na UE e em outros países).
- **Proteger com senha:** criptografa o PDF com AES-256 (com restrições opcionais de impressão, cópia e edição).
- **Desbloquear PDF:** remove a senha de abertura de um PDF cuja senha você sabe (não quebra senhas nem contorna restrições).

A interface está disponível em **português, inglês e espanhol** (troque pelo seletor de bandeiras no topo).

### Segurança e privacidade

- **Nada é enviado:** os arquivos são processados na memória do navegador. Nenhum upload, nenhum servidor recebe seus documentos.
- **Não deixa rastro:** ao fechar a aba, nada permanece — nem no servidor, nem no navegador (não há histórico nem armazenamento de arquivos).
- **Funciona offline:** depois de abrir a página, dá para desligar a internet.
- **Código aberto (MIT):** sua equipe de TI pode auditar exatamente o que o programa faz.

### Versão web (sem PowerShell)

Se a máquina bloqueia scripts do PowerShell (política da empresa) ou você só quer um link para abrir no navegador, publique o programa como um **site estático**. Mesmo assim, **os seus PDFs continuam sem sair do computador**: só o código do app é baixado do servidor; o OCR roda no seu navegador e nenhum arquivo é enviado.

**Publicar no Netlify (grátis):**

- **Mais fácil — arrastar e soltar:** entre em [app.netlify.com/drop](https://app.netlify.com/drop) e arraste a pasta **`app`** (a que tem o `index.html`). Em segundos sai um link `https://algo.netlify.app`.
- **Pelo repositório (recomendado):** no Netlify, *Add new site → Import an existing project*, escolha este repositório do GitHub e confirme. O arquivo [`netlify.toml`](netlify.toml) já define a pasta publicada (`app`) e os tipos de arquivo corretos — é só clicar em *Deploy*.

> Funciona igual em GitHub Pages ou Vercel. Em qualquer um deles, publique o conteúdo da pasta `app`.

Depois é só abrir o link no Edge ou Chrome e usar do mesmo jeito. Para usar sem internet depois de aberto, dá para instalar a página como atalho pelo próprio navegador (*Instalar este site* / *Criar atalho*).

### Requisitos (versão Windows)

- Windows 10 ou 11, com o **Windows PowerShell** que já vem no sistema.
- Microsoft Edge ou Google Chrome atualizados.
- Nenhuma instalação, nenhum privilégio de administrador e nenhuma conexão com a internet.

### Como usar

1. Baixe o pacote: **[pdf-ocr-portable (ZIP)](https://github.com/danielofaustino/pdf-ocr-portable/archive/refs/heads/main.zip)**.
2. **Antes de extrair**, clique com o botão direito no ZIP → **Propriedades** → marque **Desbloquear** → OK. Isso evita avisos do Windows.
3. Extraia o ZIP **inteiro** para uma pasta, por exemplo `Documentos`. Ela vai se chamar `pdf-ocr-portable-main`.
4. Dê dois cliques em **`INICIAR.bat`**. Uma janela preta se abre (é o servidor local) e o navegador abre sozinho.
5. Arraste os PDFs para a página, escolha as opções e clique em **Gerar PDF pesquisável**.
6. Os arquivos prontos vão para a pasta **Downloads**, com o nome `nome-original_OCR.pdf`.
7. Para terminar, clique em **Encerrar programa** na página, ou feche a janela preta.

> Dica: o campo **Páginas** aceita `3-5`, `1, 4, 9`, `10-` (da 10 até o fim) ou fica vazio para usar todas.

### Problemas comuns

| Situação | O que fazer |
|---|---|
| "O Windows protegeu o computador" | Clique em **Mais informações → Executar assim mesmo**, ou desbloqueie o ZIP antes de extrair (passo 2). |
| A janela preta abre e fecha | Abra o PowerShell na pasta e rode: `powershell -ExecutionPolicy Bypass -File .\servidor.ps1` para ver a mensagem de erro. Se a TI bloqueia o PowerShell por política (AppLocker), fale com eles. |
| O navegador não abriu | Abra manualmente o endereço mostrado na janela preta (ex.: `http://localhost:8765/`). |
| Abri o `index.html` direto e não funciona | É esperado: o navegador bloqueia o OCR em arquivos locais. Use sempre o `INICIAR.bat`. |
| Leitura errada de números | Deixe **Revisar o texto antes de salvar** ligado e corrija as palavras destacadas. Teste também **Reforçar letras finas**. |
| Demora | Cada página leva alguns segundos. São usados até 4 núcleos do processador. 200 DPI é mais rápido. |

### Como funciona

```
INICIAR.bat → servidor.ps1 (HttpListener do .NET, só em localhost)
                 └─ serve a pasta app/ → navegador
                       ├─ PDF.js           renderiza cada página em 300 DPI
                       ├─ Tesseract (WASM) lê o texto e a posição de cada palavra
                       └─ pdf-lib          monta o PDF: imagem JPEG + texto invisível
```

### Licença

[MIT](LICENSE): uso livre, inclusive comercial. Os componentes de terceiros incluídos (Tesseract, PDF.js, pdf-lib e @cantoo/pdf-lib) têm licenças próprias, também livres (Apache-2.0 e MIT). Veja [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

## English

Convert, organize and edit everyday office PDFs right in the browser, **without installing anything** and **without uploading files anywhere**.

It is built for locked-down corporate PCs that block software installation: unzip the folder and double-click `INICIAR.bat`. A simple page opens in the browser (Edge or Chrome) that anyone can use. The interface is in Portuguese.

### Tools

- **Searchable PDF (OCR):** keeps each page's image and adds an invisible text layer you can search (Ctrl+F), select and copy. Includes a **review** step for low-confidence words (ideal for lot numbers and dates) and stroke **thickening** for faxes and poor copies.
- **Merge PDFs:** combine several PDFs into one, in the order you choose (by dragging).
- **Organize pages:** reorder by dragging, **rotate**, **delete**, **split** and **extract** marked pages.
- **Images → PDF:** turn JPG, PNG and other images into a PDF, one per page (image size or A4).
- **PDF → Images:** export each page as PNG or JPG and download them all in a ZIP.
- **Extract text:** save a PDF's text as a `.txt` file.
- **Watermark:** stamp text (e.g. CONFIDENTIAL) on every page — diagonal, footer or header.
- **Page numbers:** numbering in the footer or header, with several formats (`1 / 10`, `Page 1 of 10`…).
- **Compress PDF:** shrink the file so it fits in email and attachments.
- **Rotate PDF:** rotate pages 90° (left/right) or 180°.
- **Split PDF:** separate into several files — one page per file or in blocks of N pages (delivered as a ZIP).
- **Crop PDF:** trim page margins, with a live preview of what will remain.
- **Photo → PDF:** snap documents with your phone camera (or pick images) and build a PDF.
- **Redact PDF:** truly removes IDs, names, e-mails or any marked area — the content is erased, not just covered.
- **Sign PDF:** draw, type or upload your signature and place it on the pages (visual signature; the tool points to where a legally binding signature can be made in Brazil, Portugal, the EU and other countries).
- **Protect with password:** encrypts the PDF with AES-256 (optional printing, copying and editing restrictions).
- **Unlock PDF:** removes the open password of a PDF whose password you know (it does not crack passwords or bypass restrictions).

The interface is available in **Portuguese, English and Spanish** (switch with the flag picker at the top).

### Security & privacy

- **Nothing is uploaded:** files are processed in the browser's memory. No upload, no server receives your documents.
- **No traces left:** when you close the tab, nothing remains — not on a server, not in the browser (no history or file storage).
- **Works offline:** once the page is open, you can disconnect from the internet.
- **Open source (MIT):** your IT team can audit exactly what it does.

### Web version (no PowerShell)

If the machine blocks PowerShell scripts (company policy) or you just want a link to open in the browser, publish the program as a **static site**. Your PDFs still **never leave the computer**: only the app code is downloaded from the server; OCR runs in your browser and no file is uploaded.

**Deploy to Netlify (free):**

- **Easiest — drag & drop:** go to [app.netlify.com/drop](https://app.netlify.com/drop) and drop the **`app`** folder (the one with `index.html`). You get a `https://something.netlify.app` link in seconds.
- **From the repo (recommended):** in Netlify, *Add new site → Import an existing project*, pick this GitHub repo and confirm. The included [`netlify.toml`](netlify.toml) already sets the publish folder (`app`) and the right content types — just click *Deploy*.

> Works the same on GitHub Pages or Vercel. On any of them, publish the contents of the `app` folder.

Then open the link in Edge or Chrome and use it the same way. To use it offline afterwards, you can install the page as a shortcut from the browser (*Install this site* / *Create shortcut*).

### Requirements (Windows version)

- Windows 10 or 11, with the built-in **Windows PowerShell**.
- An up-to-date Microsoft Edge or Google Chrome.
- No installation, no admin rights and no internet connection.

### Usage

1. Download the package: **[pdf-ocr-portable (ZIP)](https://github.com/danielofaustino/pdf-ocr-portable/archive/refs/heads/main.zip)**.
2. **Before extracting**, right-click the ZIP → **Properties** → tick **Unblock** → OK. This avoids Windows warnings.
3. Extract the **whole** ZIP to a folder.
4. Double-click **`INICIAR.bat`**. A console window opens (the local server) and the browser opens automatically.
5. Drop your PDFs onto the page, pick the options and click **Gerar PDF pesquisável** (*Create searchable PDF*).
6. Results are saved to your **Downloads** folder as `original-name_OCR.pdf`.
7. To quit, click **Encerrar programa** (*Quit*) on the page, or close the console window.

### Troubleshooting

| Problem | Fix |
|---|---|
| "Windows protected your PC" | Click **More info → Run anyway**, or unblock the ZIP before extracting (step 2). |
| The console window flashes and closes | Run `powershell -ExecutionPolicy Bypass -File .\servidor.ps1` from that folder to see the error. If IT blocks PowerShell by policy (AppLocker), ask them. |
| The browser did not open | Open the address shown in the console window (e.g. `http://localhost:8765/`). |
| Opening `index.html` directly does not work | This is expected: browsers block OCR workers on `file://`. Always use `INICIAR.bat`. |
| Misread digits | Keep **review before saving** on and fix the highlighted words. Also try **thicken strokes**. |

### How it works

```
INICIAR.bat → servidor.ps1 (.NET HttpListener, localhost only)
                 └─ serves app/ → browser
                       ├─ PDF.js           renders each page at 300 DPI
                       ├─ Tesseract (WASM) recognizes text and word positions
                       └─ pdf-lib          builds the PDF: JPEG image + invisible text
```

### License

[MIT](LICENSE): free to use, including commercially. Bundled third-party components (Tesseract, PDF.js, pdf-lib and @cantoo/pdf-lib) keep their own permissive licenses (Apache-2.0 and MIT). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
