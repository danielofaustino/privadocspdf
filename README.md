# PDF OCR Portable

### ⬇️ [Baixar para Windows / Download for Windows (ZIP)](https://github.com/danielofaustino/pdf-ocr-portable/archive/refs/heads/main.zip)

Extraia o ZIP e dê dois cliques em `INICIAR.bat`. · Unzip and double-click `INICIAR.bat`.

**🇧🇷 [Português](#português) · 🇺🇸 [English](#english)**

---

## Português

Transforme PDFs escaneados em **PDFs pesquisáveis** (OCR) ou **extraia páginas** de um PDF, direto no Windows, **sem instalar nada** e **sem enviar arquivos para a internet**.

Foi feito para computadores corporativos que bloqueiam a instalação de programas: basta extrair a pasta ZIP e dar dois cliques em `INICIAR.bat`. Uma página simples abre no navegador (Edge ou Chrome), e qualquer pessoa consegue usar.

### Recursos

- **PDF pesquisável (OCR):** a imagem original de cada página é mantida e recebe uma camada de texto invisível, que você pode buscar (Ctrl+F), selecionar e copiar.
- **Extrair páginas:** copia só as páginas escolhidas (ex.: `3-5, 8`) sem recomprimir nada, com a qualidade original.
- **Revisão antes de salvar:** mostra a página com as palavras de leitura duvidosa destacadas. Basta clicar na palavra para corrigir, o que é ideal para números de lote, datas e códigos. Também tem busca no texto lido.
- **Reforço de letras finas ou serrilhadas:** melhora a leitura de faxes e cópias ruins. A imagem salva continua sendo a original.
- Idiomas **Inglês**, **Português** ou ambos. Resolução de 200, 300 ou 400 DPI. Saída em tons de cinza ou colorida.
- Processa **vários PDFs** de uma vez.
- **100% local:** o OCR roda no navegador (WebAssembly). O servidor só escuta em `localhost` e nada sai do computador.

### Requisitos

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

[MIT](LICENSE): uso livre, inclusive comercial. Os componentes de terceiros incluídos (Tesseract, PDF.js, pdf-lib) têm licenças próprias, também livres (Apache-2.0 e MIT). Veja [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

## English

Turn scanned PDFs into **searchable PDFs** (OCR) or **extract pages** from a PDF on Windows, **without installing anything** and **without uploading files anywhere**.

It is built for locked-down corporate PCs that block software installation: unzip the folder and double-click `INICIAR.bat`. A simple page opens in the browser (Edge or Chrome) that anyone can use. The interface is in Portuguese.

### Features

- **Searchable PDF (OCR):** each page keeps its original image and gets an invisible text layer you can search (Ctrl+F), select and copy.
- **Extract pages:** copies only the pages you choose (e.g. `3-5, 8`) without re-compressing anything, at original quality.
- **Review before saving:** shows each page with low-confidence words highlighted. Click any word to fix it, which is ideal for lot numbers, dates and codes. Includes search over the recognized text.
- **Thicken thin or jagged strokes:** improves accuracy on faxes and poor copies. The saved image stays the original.
- **English**, **Portuguese** or both. 200, 300 or 400 DPI. Grayscale or color output.
- **Batch** processing of several PDFs.
- **100% local:** OCR runs in the browser (WebAssembly). The server listens on `localhost` only and nothing leaves the computer.

### Requirements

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

[MIT](LICENSE): free to use, including commercially. Bundled third-party components (Tesseract, PDF.js, pdf-lib) keep their own permissive licenses (Apache-2.0 and MIT). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
