// Ferramentas de escritório para PDF — todas rodam só no navegador.
import {
  pdfjsLib, PDFLib, el, esc, nomeBase, fmtTamanho, interpretarPaginas,
  baixar, bytesDe, carregarPdfLib, carregarPdfjs, miniaturaDePagina,
  seletorArquivos, oficina, campo, selecao, entrada, painelProgresso, painelResultados,
} from './core.js';
import { montarZip } from './zip.js';

const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;

// ---------- auxiliares ----------
function checkLinha(input, titulo, sub) {
  return el('label', { class: 'check larga' }, [input, el('span', {}, [el('b', { text: titulo }), el('small', { text: sub })])]);
}
function limparFonte(fonte, t) { let s = ''; for (const c of t) { try { fonte.encodeText(c); s += c; } catch { s += '?'; } } return s; }
async function renderPagina(page, dpi) {
  const vp = page.getViewport({ scale: dpi / 72 });
  const canvas = el('canvas'); canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
  return canvas;
}
function canvasParaBytes(canvas, tipo, q) {
  return new Promise((ok, falha) => canvas.toBlob(async (b) => b ? ok(new Uint8Array(await b.arrayBuffer())) : falha(new Error('Falha ao gerar imagem.')), tipo, q));
}
const A4 = { w: 595.28, h: 841.89 };
const mm = (v) => v * 72 / 25.4;

// =======================================================================
// Juntar PDFs
// =======================================================================
const juntar = {
  id: 'juntar', grupo: 'Organizar', nome: 'Juntar PDFs',
  resumo: 'Combina vários PDFs em um só, na ordem que você escolher.',
  icone: ic('<path d="M7 3h7l4 4v4"/><path d="M14 3v4h4"/><rect x="3" y="11" width="12" height="10" rx="1.5"/>'),
  montar() {
    const seletor = seletorArquivos({ reordenar: true, titulo: 'Arraste os PDFs na ordem desejada', sub: 'arraste para reordenar; use ▲ ▼ também' });
    return oficina({
      seletor, rotuloAcao: 'Juntar em um PDF',
      dica: 'A ordem da lista é a ordem no arquivo final.',
      async aoExecutar({ arquivos, prog, res }) {
        if (arquivos.length < 2) throw new Error('Escolha pelo menos 2 PDFs para juntar.');
        const out = await PDFDocument.create();
        for (let i = 0; i < arquivos.length; i++) {
          prog.set(i / arquivos.length, `Juntando ${arquivos[i].name}…`);
          const src = await carregarPdfLib(await bytesDe(arquivos[i]));
          const ps = await out.copyPages(src, src.getPageIndices());
          ps.forEach((p) => out.addPage(p));
        }
        prog.set(0.97, 'Salvando…');
        const nome = 'documento_unido.pdf';
        res.sucesso(nome, baixar(await out.save(), nome));
        prog.set(1, `Concluído: ${out.getPageCount()} páginas.`);
      },
    });
  },
};

// =======================================================================
// Organizar páginas (reordenar, girar, excluir) + dividir
// =======================================================================
const organizar = {
  id: 'organizar', grupo: 'Organizar', nome: 'Organizar páginas',
  resumo: 'Reordene (arrastando), gire ou exclua páginas. Também divide e extrai.',
  icone: ic('<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/>'),
  montar() {
    const cont = el('div', { class: 'oficina' });
    const seletor = seletorArquivos({ multiple: false, titulo: 'Arraste um PDF para organizar', sub: 'ou clique para procurar' });
    const area = el('div');
    cont.append(el('section', { class: 'cartao' }, [el('h2', {}, [num(1), 'Escolha o PDF']), seletor.elemento]), area);
    seletor.aoMudar = (arqs) => { if (arqs.length) abrir(arqs[arqs.length - 1]); };

    async function abrir(file) {
      area.innerHTML = '';
      const prog = painelProgresso(); area.append(prog.elemento); prog.set(0.05, 'Abrindo o PDF…');
      const bytes = await bytesDe(file);
      let doc;
      // pdf.js esvazia o array recebido; passamos uma cópia e guardamos 'bytes' para o pdf-lib ao salvar.
      try { doc = await carregarPdfjs(bytes.slice()).promise; } catch { prog.set(1, 'Não foi possível abrir este PDF.'); return; }
      const N = doc.numPages;
      const itens = Array.from({ length: N }, (_, i) => ({ orig: i, rot: 0, removido: false }));
      const grade = el('div', { class: 'org-grade' });
      const res = painelResultados();
      const btnSalvar = el('button', { class: 'btn primario', text: 'Salvar PDF organizado' });
      const btnExtrair = el('button', { class: 'btn fantasma', text: 'Salvar só as páginas marcadas (extrair)' });

      area.innerHTML = '';
      area.append(
        el('section', { class: 'cartao' }, [
          el('h2', {}, [num(2), 'Organize as páginas']),
          el('p', { class: 'dica', html: 'Arraste para reordenar. Em cada página: ⟲ ⟳ para girar, ✕ para excluir, ★ para marcar (usado em "extrair").' }),
          grade,
        ]),
        el('section', { class: 'cartao' }, [el('h2', {}, [num(3), 'Salvar']), el('div', { class: 'linha-botoes' }, [btnSalvar, btnExtrair]), res.elemento]),
      );

      const thumbs = new Array(N);
      for (let i = 0; i < N; i++) {
        prog.set((i + 1) / N, `Gerando miniaturas… ${i + 1}/${N}`);
        const pg = await doc.getPage(i + 1);
        thumbs[i] = await miniaturaDePagina(pg, 200);
        pg.cleanup();
      }
      prog.esconder();

      let arrastando = -1;
      function render() {
        grade.innerHTML = '';
        itens.forEach((it, pos) => {
          if (it.removido) return;
          const img = el('img', { src: thumbs[it.orig].url, alt: `Página ${it.orig + 1}`, style: { transform: `rotate(${it.rot}deg)` } });
          const card = el('div', {
            class: 'org-card', draggable: 'true',
            ondragstart: () => { arrastando = pos; card.classList.add('arrasta'); },
            ondragend: () => { arrastando = -1; card.classList.remove('arrasta'); },
            ondragover: (e) => { e.preventDefault(); card.classList.add('alvo'); },
            ondragleave: () => card.classList.remove('alvo'),
            ondrop: (e) => { e.preventDefault(); card.classList.remove('alvo'); if (arrastando > -1 && arrastando !== pos) { const [m] = itens.splice(arrastando, 1); itens.splice(pos, 0, m); render(); } },
          }, [
            el('div', { class: 'org-thumb' }, [img]),
            el('div', { class: 'org-rot' }, [
              el('button', { title: 'Girar à esquerda', html: '⟲', onclick: () => { it.rot = (it.rot + 270) % 360; render(); } }),
              el('button', { class: it.marcada ? 'marcada' : '', title: 'Marcar página', html: '★', onclick: () => { it.marcada = !it.marcada; render(); } }),
              el('button', { title: 'Girar à direita', html: '⟳', onclick: () => { it.rot = (it.rot + 90) % 360; render(); } }),
            ]),
            el('div', { class: 'org-rod' }, [el('span', { text: 'pág. ' + (it.orig + 1) }), el('button', { class: 'excluir', title: 'Excluir', html: '✕', onclick: () => { it.removido = true; render(); } })]),
          ]);
          grade.appendChild(card);
        });
        if (!itens.some((it) => !it.removido)) grade.appendChild(el('p', { class: 'vazio', text: 'Todas as páginas foram excluídas.' }));
      }
      render();

      async function salvar(soMarcadas) {
        res.limpar();
        const src = await carregarPdfLib(bytes);
        const out = await PDFDocument.create();
        let ordem = itens.filter((it) => !it.removido);
        if (soMarcadas) ordem = ordem.filter((it) => it.marcada);
        if (!ordem.length) { res.erro(soMarcadas ? 'Marque ao menos uma página (★) para extrair.' : 'Não há páginas para salvar.'); return; }
        const copias = await out.copyPages(src, ordem.map((it) => it.orig));
        copias.forEach((pg, i) => { pg.setRotation(degrees((pg.getRotation().angle + ordem[i].rot) % 360)); out.addPage(pg); });
        const nome = `${nomeBase(file.name)}_${soMarcadas ? 'extraido' : 'organizado'}.pdf`;
        res.sucesso(nome, baixar(await out.save(), nome));
      }
      btnSalvar.onclick = () => salvar(false);
      btnExtrair.onclick = () => salvar(true);
    }
    return cont;
  },
};

// =======================================================================
// Imagens -> PDF
// =======================================================================
const imagensPdf = {
  id: 'imagens-pdf', grupo: 'Converter', nome: 'Imagens → PDF',
  resumo: 'Transforma JPG, PNG e outras imagens em um PDF, uma por página.',
  icone: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5L5 20"/>'),
  montar() {
    const seletor = seletorArquivos({ accept: 'image/*,.jpg,.jpeg,.png,.webp,.bmp,.gif', reordenar: true, titulo: 'Arraste as imagens', sub: 'JPG, PNG, WEBP… arraste para ordenar' });
    const pag = selecao([['ajustar', 'Do tamanho de cada imagem'], ['a4', 'A4 retrato'], ['a4p', 'A4 paisagem']], 'ajustar');
    const margem = selecao([['0', 'Sem margem'], ['10', 'Margem 10 mm'], ['20', 'Margem 20 mm']], '0');
    return oficina({
      seletor, opcoes: [campo('Tamanho da página', pag), campo('Margem (no A4)', margem)], rotuloAcao: 'Criar PDF',
      async aoExecutar({ arquivos, prog, res }) {
        const out = await PDFDocument.create();
        const m = mm(parseInt(margem.value, 10));
        for (let i = 0; i < arquivos.length; i++) {
          prog.set(i / arquivos.length, `Adicionando ${arquivos[i].name}…`);
          let img;
          try { img = await embutirImagem(out, arquivos[i]); } catch { res.erro(`${arquivos[i].name}: formato de imagem não suportado.`); continue; }
          if (pag.value === 'ajustar') {
            const w = img.width * 0.75, h = img.height * 0.75;
            out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
          } else {
            const pw = pag.value === 'a4' ? A4.w : A4.h, ph = pag.value === 'a4' ? A4.h : A4.w;
            const page = out.addPage([pw, ph]);
            const cw = pw - 2 * m, ch = ph - 2 * m, s = Math.min(cw / img.width, ch / img.height);
            const w = img.width * s, h = img.height * s;
            page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
          }
        }
        if (!out.getPageCount()) throw new Error('Nenhuma imagem pôde ser adicionada.');
        prog.set(0.97, 'Salvando…');
        const nome = 'imagens.pdf';
        res.sucesso(nome, baixar(await out.save(), nome));
        prog.set(1, `Concluído: ${out.getPageCount()} página(s).`);
      },
    });
  },
};
async function embutirImagem(out, file) {
  const bytes = await bytesDe(file), nome = file.name.toLowerCase(), tipo = (file.type || '').toLowerCase();
  if (tipo === 'image/jpeg' || /\.jpe?g$/.test(nome)) return out.embedJpg(bytes);
  if (tipo === 'image/png' || nome.endsWith('.png')) return out.embedPng(bytes);
  const bmp = await createImageBitmap(new Blob([bytes]));
  const c = el('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
  return out.embedPng(await canvasParaBytes(c, 'image/png'));
}

// =======================================================================
// PDF -> Imagens (ZIP)
// =======================================================================
const pdfImagens = {
  id: 'pdf-imagens', grupo: 'Converter', nome: 'PDF → Imagens',
  resumo: 'Exporta cada página como PNG ou JPG (baixa tudo em um ZIP).',
  icone: ic('<path d="M7 3h7l4 4v14H7z" opacity=".55"/><rect x="3" y="8" width="13" height="11" rx="1.5"/><circle cx="7" cy="12" r="1.2"/><path d="M16 17l-4-4-5 6"/>'),
  montar() {
    const dpi = selecao([['100', '100 DPI (tela)'], ['150', '150 DPI (recomendado)'], ['200', '200 DPI (impressão)']], '150');
    const fmt = selecao([['png', 'PNG (sem perda)'], ['jpeg', 'JPG (menor)']], 'png');
    const seletor = seletorArquivos({ titulo: 'Arraste os PDFs', sub: 'ou clique para procurar' });
    return oficina({
      seletor, opcoes: [campo('Resolução', dpi), campo('Formato', fmt)], rotuloAcao: 'Gerar imagens',
      async aoExecutar({ arquivos, prog, res }) {
        const ext = fmt.value === 'png' ? 'png' : 'jpg', tipo = fmt.value === 'png' ? 'image/png' : 'image/jpeg';
        const imagens = [];
        let totalPag = 0;
        const docs = [];
        for (const f of arquivos) { const t = carregarPdfjs(await bytesDe(f)); const d = await t.promise; docs.push([f, d, t]); totalPag += d.numPages; }
        let feito = 0;
        for (const [f, d, t] of docs) {
          for (let i = 1; i <= d.numPages; i++) {
            prog.set(feito / totalPag, `${f.name}: página ${i}/${d.numPages}…`);
            const pg = await d.getPage(i);
            const canvas = await renderPagina(pg, parseInt(dpi.value, 10)); pg.cleanup();
            imagens.push({ nome: `${nomeBase(f.name)}_p${String(i).padStart(2, '0')}.${ext}`, dados: await canvasParaBytes(canvas, tipo, 0.9) });
            feito++;
          }
          await t.destroy();
        }
        prog.set(0.98, 'Montando o ZIP…');
        if (imagens.length === 1) { res.sucesso(imagens[0].nome, baixar(imagens[0].dados, imagens[0].nome, tipo)); }
        else { const nome = 'imagens_pdf.zip'; res.sucesso(nome, baixar(montarZip(imagens), nome, 'application/zip')); }
        prog.set(1, `Concluído: ${imagens.length} imagem(ns).`);
      },
    });
  },
};

// =======================================================================
// Marca d'água / carimbo
// =======================================================================
const marcaDagua = {
  id: 'marca-dagua', grupo: 'Editar', nome: "Marca d'água",
  resumo: 'Carimba um texto (ex.: CONFIDENCIAL) em todas as páginas.',
  icone: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6 15l5-6 4 5 3-3"/>'),
  montar() {
    const texto = entrada({ placeholder: 'CONFIDENCIAL', value: 'CONFIDENCIAL' });
    const estilo = selecao([['diagonal', 'Diagonal no centro'], ['rodape', 'Rodapé'], ['topo', 'Topo']], 'diagonal');
    const opac = selecao([['0.12', 'Bem suave'], ['0.25', 'Suave'], ['0.45', 'Forte']], '0.25');
    const cor = selecao([['cinza', 'Cinza'], ['vermelho', 'Vermelho'], ['azul', 'Azul']], 'cinza');
    const seletor = seletorArquivos({ titulo: 'Arraste os PDFs', sub: 'ou clique para procurar' });
    const CORES = { cinza: rgb(0.5, 0.5, 0.5), vermelho: rgb(0.8, 0.1, 0.1), azul: rgb(0.1, 0.25, 0.7) };
    return oficina({
      seletor, opcoes: [campo('Texto', texto), campo('Posição', estilo), campo('Intensidade', opac), campo('Cor', cor)], rotuloAcao: 'Aplicar marca d\'água',
      async aoExecutar({ arquivos, prog, res }) {
        const txt = (texto.value || 'CONFIDENCIAL').trim();
        for (let a = 0; a < arquivos.length; a++) {
          prog.set(a / arquivos.length, `${arquivos[a].name}…`);
          const doc = await carregarPdfLib(await bytesDe(arquivos[a]));
          const fonte = await doc.embedFont(StandardFonts.HelveticaBold);
          const t = limparFonte(fonte, txt);
          for (const page of doc.getPages()) {
            const { width: pw, height: ph } = page.getSize();
            const tam = estilo.value === 'diagonal' ? Math.max(24, Math.min(90, pw / (t.length * 0.62))) : Math.max(12, pw / 28);
            const tw = fonte.widthOfTextAtSize(t, tam);
            const comum = { size: tam, font: fonte, color: CORES[cor.value], opacity: parseFloat(opac.value) };
            if (estilo.value === 'diagonal') {
              const ang = Math.atan2(ph, pw);
              page.drawText(t, { x: pw / 2 - (tw / 2) * Math.cos(ang), y: ph / 2 - (tw / 2) * Math.sin(ang), rotate: degrees(ang * 180 / Math.PI), ...comum });
            } else {
              const y = estilo.value === 'rodape' ? mm(10) : ph - mm(10) - tam;
              page.drawText(t, { x: (pw - tw) / 2, y, ...comum });
            }
          }
          const nome = `${nomeBase(arquivos[a].name)}_marca.pdf`;
          res.sucesso(nome, baixar(await doc.save(), nome));
        }
        prog.set(1, 'Concluído.');
      },
    });
  },
};

// =======================================================================
// Números de página
// =======================================================================
const numeros = {
  id: 'numeros', grupo: 'Editar', nome: 'Números de página',
  resumo: 'Adiciona numeração no rodapé ou topo, com vários formatos.',
  icone: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 17h2m4 0h2"/><path d="M12 7v4"/>'),
  montar() {
    const formato = selecao([['{n}', '1, 2, 3…'], ['Pagina {n}', 'Página 1, Página 2…'], ['{n} / {t}', '1 / 10'], ['Pagina {n} de {t}', 'Página 1 de 10']], '{n} / {t}');
    const posicao = selecao([['rc', 'Rodapé centro'], ['rd', 'Rodapé direita'], ['re', 'Rodapé esquerda'], ['tc', 'Topo centro'], ['td', 'Topo direita']], 'rc');
    const inicio = entrada({ type: 'number', value: '1', min: '0', style: 'width:6rem' });
    const tam = selecao([['9', 'Pequeno'], ['11', 'Médio'], ['14', 'Grande']], '11');
    const seletor = seletorArquivos({ titulo: 'Arraste os PDFs', sub: 'ou clique para procurar' });
    return oficina({
      seletor, opcoes: [campo('Formato', formato), campo('Posição', posicao), campo('Começar em', inicio), campo('Tamanho', tam)], rotuloAcao: 'Numerar páginas',
      async aoExecutar({ arquivos, prog, res }) {
        const ini = parseInt(inicio.value, 10) || 0, tamanho = parseInt(tam.value, 10), margem = mm(10);
        for (let a = 0; a < arquivos.length; a++) {
          prog.set(a / arquivos.length, `${arquivos[a].name}…`);
          const doc = await carregarPdfLib(await bytesDe(arquivos[a]));
          const fonte = await doc.embedFont(StandardFonts.Helvetica);
          const paginas = doc.getPages(), total = paginas.length;
          paginas.forEach((page, i) => {
            const t = limparFonte(fonte, formato.value.replace('{n}', ini + i).replace('{t}', ini + total - 1));
            const tw = fonte.widthOfTextAtSize(t, tamanho);
            const { width: pw, height: ph } = page.getSize();
            const topo = posicao.value[0] === 't';
            const y = topo ? ph - margem - tamanho : margem;
            const lado = posicao.value[1];
            const x = lado === 'c' ? (pw - tw) / 2 : lado === 'd' ? pw - margem - tw : margem;
            page.drawText(t, { x, y, size: tamanho, font: fonte, color: rgb(0.2, 0.2, 0.2) });
          });
          const nome = `${nomeBase(arquivos[a].name)}_numerado.pdf`;
          res.sucesso(nome, baixar(await doc.save(), nome));
        }
        prog.set(1, 'Concluído.');
      },
    });
  },
};

// =======================================================================
// Extrair texto (.txt)
// =======================================================================
const extrairTexto = {
  id: 'extrair-texto', grupo: 'Converter', nome: 'Extrair texto',
  resumo: 'Salva o texto de um PDF como arquivo .txt (para PDFs com texto).',
  icone: ic('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 16h6M9 10h3"/>'),
  montar() {
    const seletor = seletorArquivos({ titulo: 'Arraste os PDFs', sub: 'ou clique para procurar' });
    return oficina({
      seletor, rotuloAcao: 'Extrair texto',
      dica: 'Funciona com PDFs que já têm texto. Se o PDF for escaneado (só imagem), use antes a ferramenta <b>PDF pesquisável (OCR)</b>.',
      async aoExecutar({ arquivos, prog, res }) {
        for (let a = 0; a < arquivos.length; a++) {
          prog.set(a / arquivos.length, `${arquivos[a].name}…`);
          const tarefa = carregarPdfjs(await bytesDe(arquivos[a]));
          const doc = await tarefa.promise;
          let txt = '';
          for (let i = 1; i <= doc.numPages; i++) {
            const pg = await doc.getPage(i);
            const c = await pg.getTextContent();
            txt += `\n\n--- Página ${i} ---\n\n` + c.items.map((x) => x.str).join(' ');
            pg.cleanup();
          }
          await tarefa.destroy();
          const limpo = txt.trim();
          if (limpo.replace(/--- Página \d+ ---/g, '').trim().length < 10) {
            res.erro(`${arquivos[a].name}: quase nenhum texto encontrado. Parece escaneado — use a ferramenta de OCR primeiro.`);
            continue;
          }
          const nome = `${nomeBase(arquivos[a].name)}.txt`;
          res.sucesso(nome, baixar(new TextEncoder().encode(limpo), nome, 'text/plain;charset=utf-8'));
        }
        prog.set(1, 'Concluído.');
      },
    });
  },
};

// =======================================================================
// Compactar PDF (reduz tamanho rasterizando as páginas)
// =======================================================================
const compactar = {
  id: 'compactar', grupo: 'Editar', nome: 'Compactar PDF',
  resumo: 'Reduz o tamanho do arquivo para caber em e-mail e anexos.',
  icone: ic('<path d="M12 3v6m0 0l-3-3m3 3l3-3"/><path d="M12 21v-6m0 0l-3 3m3-3l3 3"/><path d="M4 12h16"/>'),
  montar() {
    const nivel = selecao([['leve', 'Leve (150 DPI, melhor leitura)'], ['medio', 'Médio (120 DPI)'], ['forte', 'Forte (100 DPI, menor)']], 'medio');
    const seletor = seletorArquivos({ titulo: 'Arraste os PDFs', sub: 'ou clique para procurar' });
    const NIV = { leve: { dpi: 150, q: 0.7 }, medio: { dpi: 120, q: 0.6 }, forte: { dpi: 100, q: 0.5 } };
    return oficina({
      seletor, opcoes: [campo('Nível de compactação', nivel)], rotuloAcao: 'Compactar',
      dica: 'A compactação converte as páginas em imagens, então o texto deixa de ser selecionável. Ótimo para documentos escaneados e envio por e-mail.',
      async aoExecutar({ arquivos, prog, res }) {
        const { dpi, q } = NIV[nivel.value];
        for (let a = 0; a < arquivos.length; a++) {
          const f = arquivos[a];
          const bytes = await bytesDe(f);
          const tamOrig = bytes.length; // pdf.js esvazia o array ao carregar; guardamos antes
          const tarefa = carregarPdfjs(bytes);
          const doc = await tarefa.promise;
          const out = await PDFDocument.create();
          for (let i = 1; i <= doc.numPages; i++) {
            prog.set((a + i / doc.numPages) / arquivos.length, `${f.name}: página ${i}/${doc.numPages}…`);
            const pg = await doc.getPage(i);
            const vp = pg.getViewport({ scale: 1 });
            const canvas = await renderPagina(pg, dpi); pg.cleanup();
            const jpeg = await canvasParaBytes(canvas, 'image/jpeg', q);
            out.addPage([vp.width, vp.height]).drawImage(await out.embedJpg(jpeg), { x: 0, y: 0, width: vp.width, height: vp.height });
          }
          await tarefa.destroy();
          const saida = await out.save();
          const nome = `${nomeBase(f.name)}_compactado.pdf`;
          const url = baixar(saida, nome);
          const dif = tamOrig - saida.length;
          res.sucesso(nome, url);
          res.info(dif > 0 ? `${f.name}: de ${fmtTamanho(tamOrig)} para ${fmtTamanho(saida.length)} (−${Math.round(dif / tamOrig * 100)}%).`
            : `${f.name}: já estava otimizado (${fmtTamanho(tamOrig)} → ${fmtTamanho(saida.length)}). Tente um nível mais forte.`);
        }
        prog.set(1, 'Concluído.');
      },
    });
  },
};

// ---------- ícones ----------
function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
function num(n) { return el('span', { class: 'num', text: n }); }

export const ferramentas = [juntar, organizar, imagensPdf, pdfImagens, marcaDagua, numeros, extrairTexto, compactar];
