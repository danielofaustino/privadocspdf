// Office PDF tools — all run in the browser only.
import {
  PDFLib, el, nomeBase,
  baixar, bytesDe, carregarPdfLib, carregarPdfjs, miniaturaDePagina,
  seletorArquivos, oficina, campo, selecao, entrada, painelProgresso, painelResultados,
} from './core.js';
import { t } from './i18n.js';
import { montarZip } from './zip.js';
import { giroDe } from './cartoes.js';
import { ampliar } from './previa.js';
import { ordenavel, levarPara, deslizar } from './ordenar.js';

const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;

// ---------- helpers ----------
function limparFonte(fonte, txt) { let s = ''; for (const c of txt) { try { fonte.encodeText(c); s += c; } catch { s += '?'; } } return s; }
async function renderPagina(page, dpi) {
  const vp = page.getViewport({ scale: dpi / 72 });
  const canvas = el('canvas'); canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
  return canvas;
}
function canvasParaBytes(canvas, tipo, q) {
  return new Promise((ok, falha) => canvas.toBlob(async (b) => b ? ok(new Uint8Array(await b.arrayBuffer())) : falha(new Error(t('err.imagem'))), tipo, q));
}
const A4 = { w: 595.28, h: 841.89 };
const mm = (v) => v * 72 / 25.4;
const selPdfs = () => seletorArquivos({ titulo: t('sel.arraste_pdfs'), sub: t('sel.clique_curto') });

// =======================================================================
// Merge PDFs
// =======================================================================
const juntar = {
  id: 'juntar', grupo: 'Organizar', nome: 'Juntar PDFs',
  resumo: 'Combina vários PDFs em um só, na ordem que você escolher.',
  icone: ic('<path d="M7 3h7l4 4v4"/><path d="M14 3v4h4"/><rect x="3" y="11" width="12" height="10" rx="1.5"/>'),
  montar() {
    const seletor = seletorArquivos({ reordenar: true, girar: true, titulo: t('juntar.sel_t'), sub: t('juntar.sel_s') });
    return oficina({
      seletor, rotuloAcao: t('juntar.acao'), dica: t('juntar.dica'),
      async aoExecutar({ arquivos, prog, res }) {
        if (arquivos.length < 2) throw new Error(t('juntar.min'));
        const out = await PDFDocument.create();
        for (let i = 0; i < arquivos.length; i++) {
          prog.set(i / arquivos.length, t('juntar.juntando', { nome: arquivos[i].name }));
          const src = await carregarPdfLib(await bytesDe(arquivos[i]));
          if (src.isEncrypted) throw new Error(t('cp.protegido', { nome: arquivos[i].name })); // its pages would come out blank
          const ps = await out.copyPages(src, src.getPageIndices());
          const giro = giroDe(arquivos[i]); // turned on its card
          ps.forEach((p) => { if (giro) p.setRotation(degrees((p.getRotation().angle + giro) % 360)); out.addPage(p); });
        }
        prog.set(0.97, t('proc.salvando'));
        const nome = t('nome.unido');
        res.sucesso(nome, baixar(await out.save(), nome));
        prog.set(1, t('juntar.pags', { n: out.getPageCount() }));
      },
    });
  },
};

// =======================================================================
// Organize pages (reorder, rotate, delete) + split/extract
// =======================================================================
const organizar = {
  id: 'organizar', grupo: 'Organizar', nome: 'Organizar páginas',
  resumo: 'Reordene, gire ou exclua páginas. Também divide e extrai.',
  icone: ic('<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/>'),
  montar() {
    const cont = el('div', { class: 'oficina' });
    const seletor = seletorArquivos({ multiple: false, titulo: t('org.sel_t'), sub: t('sel.clique_curto') });
    const area = el('div');
    cont.append(el('section', { class: 'cartao' }, [el('h2', {}, [num(1), t('org.escolha')]), seletor.elemento]), area);
    seletor.aoMudar = (arqs) => { if (arqs.length) abrir(arqs[0]); else area.innerHTML = ''; };

    async function abrir(file) {
      area.innerHTML = '';
      const prog = painelProgresso(); area.append(prog.elemento); prog.set(0.05, t('org.abrindo'));
      const bytes = await bytesDe(file);
      let doc;
      // pdf.js neuters the array it receives; we pass a copy and keep 'bytes' for pdf-lib on save.
      try { doc = await carregarPdfjs(bytes.slice()).promise; } catch { prog.set(1, t('org.falhou')); return; }
      const N = doc.numPages;
      const itens = Array.from({ length: N }, (_, i) => ({ orig: i, rot: 0, removido: false }));
      const grade = el('div', { class: 'org-grade' });
      const res = painelResultados();
      const btnSalvar = el('button', { class: 'btn primario', text: t('org.salvar_org') });
      const btnExtrair = el('button', { class: 'btn fantasma', text: t('org.extrair') });

      area.innerHTML = '';
      area.append(
        el('section', { class: 'cartao' }, [
          el('h2', {}, [num(2), t('org.organize')]),
          el('p', { class: 'dica', text: t('org.dica') }),
          grade,
        ]),
        el('section', { class: 'cartao' }, [el('h2', {}, [num(3), t('org.salvar')]), el('div', { class: 'linha-botoes' }, [btnSalvar, btnExtrair]), res.elemento]),
      );

      const thumbs = new Array(N);
      for (let i = 0; i < N; i++) {
        prog.set((i + 1) / N, t('org.minis', { i: i + 1, n: N }));
        const pg = await doc.getPage(i + 1);
        thumbs[i] = await miniaturaDePagina(pg, 200);
        pg.cleanup();
      }
      prog.esconder();

      const visiveis = () => itens.filter((x) => !x.removido);
      const card = new Map(); // item → its card, in `grade` in the same order as `visiveis()`
      // Moves a page one place (d: -1 or 1) and keeps the focus on the same button,
      // so it can be pressed repeatedly.
      function mover(it, d) {
        const lista = visiveis(), j = lista.indexOf(it) + d;
        if (!lista[j]) return;
        deslizar(grade, () => levarPara(grade, card.get(it), j));
        aplicarOrdem();
        const [antes, depois] = card.get(it).querySelectorAll('.org-mover button');
        const alvo = d < 0 ? antes : depois;
        (alvo.disabled ? (d < 0 ? depois : antes) : alvo).focus();
      }
      function aplicarOrdem() {
        const lugar = new Map([...grade.children].map((c, i) => [c, i]));
        itens.sort((a, b) => (lugar.get(card.get(a)) ?? Infinity) - (lugar.get(card.get(b)) ?? Infinity) || 0);
        pontas();
      }
      function pontas() {
        const lista = visiveis();
        lista.forEach((it, i) => {
          const [antes, depois] = card.get(it).querySelectorAll('.org-mover button');
          antes.disabled = i === 0; depois.disabled = i === lista.length - 1;
        });
      }
      function criarCard(it) {
        const n = it.orig + 1, pag = t('org.pag', { n });
        const img = el('img', { src: thumbs[it.orig].url, alt: '', draggable: 'false' });
        const girarPag = (d) => { it.rot += d; img.style.transform = `rotate(${it.rot}deg)`; };
        const folha = el('button', { type: 'button', class: 'org-thumb', 'data-arrasta': true, 'aria-label': t('pv.ver', { nome: pag }), onclick: () => ampliar(file, { origem: folha, pagina: n, giro: (it.rot % 360 + 360) % 360 }) }, [img]);
        const estrela = el('button', { title: t('org.marcar'), 'aria-label': t('org.marcar') + ' · ' + pag, 'aria-pressed': 'false', html: '★', onclick: () => { it.marcada = !it.marcada; estrela.classList.toggle('marcada', it.marcada); estrela.ariaPressed = String(it.marcada); } });
        return el('div', { class: 'org-card' }, [
          folha,
          el('div', { class: 'org-mover' }, [
            el('button', { title: t('org.antes'), 'aria-label': t('org.antes') + ' · ' + pag, html: '◀', onclick: () => mover(it, -1) }),
            el('button', { title: t('org.depois'), 'aria-label': t('org.depois') + ' · ' + pag, html: '▶', onclick: () => mover(it, 1) }),
          ]),
          el('div', { class: 'org-rot' }, [
            el('button', { title: t('org.girar_e'), 'aria-label': t('org.girar_e') + ' · ' + pag, html: '⟲', onclick: () => girarPag(-90) }),
            estrela,
            el('button', { title: t('org.girar_d'), 'aria-label': t('org.girar_d') + ' · ' + pag, html: '⟳', onclick: () => girarPag(90) }),
          ]),
          el('div', { class: 'org-rod' }, [el('span', { text: pag }), el('button', { class: 'excluir', title: t('org.excluir'), 'aria-label': t('org.excluir') + ' · ' + pag, html: '✕', onclick: () => excluir(it) })]),
        ]);
      }
      function excluir(it) {
        it.removido = true;
        deslizar(grade, () => card.get(it).remove());
        pontas();
        if (!visiveis().length) grade.before(el('p', { class: 'vazio', text: t('org.todas_excl') }));
      }
      for (const it of itens) { card.set(it, criarCard(it)); grade.append(card.get(it)); }
      pontas();
      ordenavel(grade, aplicarOrdem);

      async function salvar(soMarcadas) {
        res.limpar();
        const src = await carregarPdfLib(bytes);
        const out = await PDFDocument.create();
        let ordem = itens.filter((it) => !it.removido);
        if (soMarcadas) ordem = ordem.filter((it) => it.marcada);
        if (!ordem.length) { res.erro(soMarcadas ? t('org.marque') : t('org.sem_pag')); return; }
        const copias = await out.copyPages(src, ordem.map((it) => it.orig));
        copias.forEach((pg, i) => { pg.setRotation(degrees(((pg.getRotation().angle + ordem[i].rot) % 360 + 360) % 360)); out.addPage(pg); });
        const nome = `${nomeBase(file.name)}_${soMarcadas ? t('suf.extraido') : t('suf.organizado')}.pdf`;
        res.sucesso(nome, baixar(await out.save(), nome));
      }
      btnSalvar.onclick = () => salvar(false);
      btnExtrair.onclick = () => salvar(true);
    }
    return cont;
  },
};

// =======================================================================
// Images -> PDF
// =======================================================================
const imagensPdf = {
  id: 'imagens-pdf', grupo: 'Converter', nome: 'Imagens → PDF',
  resumo: 'Transforma JPG, PNG e outras imagens em um PDF, uma por página.',
  icone: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5L5 20"/>'),
  montar() {
    const seletor = seletorArquivos({ accept: 'image/*,.jpg,.jpeg,.png,.webp,.bmp,.gif', reordenar: true, titulo: t('img.sel_t'), sub: t('img.sel_s') });
    const pag = selecao([['ajustar', t('img.tam_ajustar')], ['a4', t('img.tam_a4')], ['a4p', t('img.tam_a4p')]], 'ajustar');
    const margem = selecao([['0', t('img.m0')], ['10', t('img.m10')], ['20', t('img.m20')]], '0');
    return oficina({
      seletor, opcoes: [campo(t('f.tamanho_pagina'), pag), campo(t('img.margem'), margem)], rotuloAcao: t('img.acao'),
      async aoExecutar({ arquivos, prog, res }) {
        const out = await PDFDocument.create();
        const m = mm(parseInt(margem.value, 10));
        for (let i = 0; i < arquivos.length; i++) {
          prog.set(i / arquivos.length, t('img.add', { nome: arquivos[i].name }));
          let img;
          try { img = await embutirImagem(out, arquivos[i]); } catch { res.erro(t('img.nao_sup', { nome: arquivos[i].name })); continue; }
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
        if (!out.getPageCount()) throw new Error(t('img.nenhuma'));
        prog.set(0.97, t('proc.salvando'));
        const nome = t('nome.imagens');
        res.sucesso(nome, baixar(await out.save(), nome));
        prog.set(1, t('img.pags', { n: out.getPageCount() }));
      },
    });
  },
};
async function embutirImagem(out, file) {
  const bytes = await bytesDe(file), nome = file.name.toLowerCase(), tipo = (file.type || '').toLowerCase();
  const jpg = tipo === 'image/jpeg' || /\.jpe?g$/.test(nome);
  if (jpg && orientacaoJpg(bytes) === 1) return out.embedJpg(bytes);
  if (tipo === 'image/png' || nome.endsWith('.png')) return out.embedPng(bytes);
  const bmp = await createImageBitmap(new Blob([bytes]));
  const c = el('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
  return jpg ? out.embedJpg(await canvasParaBytes(c, 'image/jpeg', 0.92)) : out.embedPng(await canvasParaBytes(c, 'image/png'));
}
// Phones store the photo as the sensor saw it plus a note on how to turn it (EXIF tag
// 0x0112). A PDF ignores the note, so those photos are redrawn upright. 1 = nothing to do.
function orientacaoJpg(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    for (let p = 2; v.getUint8(p) === 0xFF && v.getUint8(p + 1) !== 0xDA; p += 2 + v.getUint16(p + 2)) {
      if (v.getUint8(p + 1) !== 0xE1 || v.getUint32(p + 4) !== 0x45786966) continue; // APP1 "Exif"
      const tiff = p + 10, le = v.getUint16(tiff) === 0x4949, ifd = tiff + v.getUint32(tiff + 4, le);
      for (let i = 0, n = v.getUint16(ifd, le); i < n; i++) {
        const e = ifd + 2 + i * 12;
        if (v.getUint16(e, le) === 0x0112) return v.getUint16(e + 8, le) || 1;
      }
    }
  } catch { /* cut short: treat it as a photo without the note */ }
  return 1;
}

// =======================================================================
// PDF -> Images (ZIP)
// =======================================================================
const pdfImagens = {
  id: 'pdf-imagens', grupo: 'Converter', nome: 'PDF → Imagens',
  resumo: 'Exporta cada página como PNG ou JPG (baixa tudo em um ZIP).',
  icone: ic('<path d="M7 3h7l4 4v14H7z" opacity=".55"/><rect x="3" y="8" width="13" height="11" rx="1.5"/><circle cx="7" cy="12" r="1.2"/><path d="M16 17l-4-4-5 6"/>'),
  montar() {
    const dpi = selecao([['100', t('pi.dpi100')], ['150', t('pi.dpi150')], ['200', t('pi.dpi200')]], '150');
    const fmt = selecao([['png', t('pi.png')], ['jpeg', t('pi.jpg')]], 'png');
    const seletor = selPdfs();
    return oficina({
      seletor, opcoes: [campo(t('f.resolucao'), dpi), campo(t('f.formato'), fmt)], rotuloAcao: t('pi.acao'),
      async aoExecutar({ arquivos, prog, res }) {
        const ext = fmt.value === 'png' ? 'png' : 'jpg', tipo = fmt.value === 'png' ? 'image/png' : 'image/jpeg';
        const imagens = [];
        let totalPag = 0;
        const docs = [];
        for (const f of arquivos) { const tk = carregarPdfjs(await bytesDe(f)); const d = await tk.promise; docs.push([f, d, tk]); totalPag += d.numPages; }
        let feito = 0;
        for (const [f, d, tk] of docs) {
          for (let i = 1; i <= d.numPages; i++) {
            prog.set(feito / totalPag, t('pi.pag', { nome: f.name, i, total: d.numPages }));
            const pg = await d.getPage(i);
            const canvas = await renderPagina(pg, parseInt(dpi.value, 10)); pg.cleanup();
            imagens.push({ nome: `${nomeBase(f.name)}_p${String(i).padStart(2, '0')}.${ext}`, dados: await canvasParaBytes(canvas, tipo, 0.9) });
            feito++;
          }
          await tk.destroy();
        }
        prog.set(0.98, t('pi.zip'));
        if (imagens.length === 1) { res.sucesso(imagens[0].nome, baixar(imagens[0].dados, imagens[0].nome, tipo)); }
        else { const nome = t('nome.zip_img'); res.sucesso(nome, baixar(montarZip(imagens), nome, 'application/zip')); }
        prog.set(1, t('pi.fim', { n: imagens.length }));
      },
    });
  },
};

// =======================================================================
// Watermark / stamp
// =======================================================================
const marcaDagua = {
  id: 'marca-dagua', grupo: 'Editar', nome: "Marca d'água",
  resumo: 'Carimba um texto (ex.: CONFIDENCIAL) em todas as páginas.',
  icone: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6 15l5-6 4 5 3-3"/>'),
  montar() {
    const texto = entrada({ placeholder: t('mw.ph'), value: t('mw.ph') });
    const estilo = selecao([['diagonal', t('mw.pos_diag')], ['rodape', t('mw.pos_rod')], ['topo', t('mw.pos_topo')]], 'diagonal');
    const opac = selecao([['0.12', t('mw.suave1')], ['0.25', t('mw.suave2')], ['0.45', t('mw.suave3')]], '0.25');
    const cor = selecao([['cinza', t('mw.cinza')], ['vermelho', t('mw.vermelho')], ['azul', t('mw.azul')]], 'cinza');
    const seletor = selPdfs();
    const CORES = { cinza: rgb(0.5, 0.5, 0.5), vermelho: rgb(0.8, 0.1, 0.1), azul: rgb(0.1, 0.25, 0.7) };
    return oficina({
      seletor, opcoes: [campo(t('mw.texto'), texto), campo(t('f.posicao'), estilo), campo(t('mw.intensidade'), opac), campo(t('f.cor'), cor)], rotuloAcao: t('mw.acao'),
      async aoExecutar({ arquivos, prog, res }) {
        const txt = (texto.value || t('mw.ph')).trim();
        for (let a = 0; a < arquivos.length; a++) {
          prog.set(a / arquivos.length, `${arquivos[a].name}…`);
          const doc = await carregarPdfLib(await bytesDe(arquivos[a]));
          const fonte = await doc.embedFont(StandardFonts.HelveticaBold);
          const tx = limparFonte(fonte, txt);
          for (const page of doc.getPages()) {
            const { width: pw, height: ph } = page.getSize();
            const tam = estilo.value === 'diagonal' ? Math.max(24, Math.min(90, pw / (tx.length * 0.62))) : Math.max(12, pw / 28);
            const tw = fonte.widthOfTextAtSize(tx, tam);
            const comum = { size: tam, font: fonte, color: CORES[cor.value], opacity: parseFloat(opac.value) };
            if (estilo.value === 'diagonal') {
              const ang = Math.atan2(ph, pw);
              page.drawText(tx, { x: pw / 2 - (tw / 2) * Math.cos(ang), y: ph / 2 - (tw / 2) * Math.sin(ang), rotate: degrees(ang * 180 / Math.PI), ...comum });
            } else {
              const y = estilo.value === 'rodape' ? mm(10) : ph - mm(10) - tam;
              page.drawText(tx, { x: (pw - tw) / 2, y, ...comum });
            }
          }
          const nome = `${nomeBase(arquivos[a].name)}_${t('suf.marca')}.pdf`;
          res.sucesso(nome, baixar(await doc.save(), nome));
        }
        prog.set(1, t('proc.concluido'));
      },
    });
  },
};

// =======================================================================
// Page numbers
// =======================================================================
const numeros = {
  id: 'numeros', grupo: 'Editar', nome: 'Números de página',
  resumo: 'Adiciona numeração no rodapé ou topo, com vários formatos.',
  icone: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 17h2m4 0h2"/><path d="M12 7v4"/>'),
  montar() {
    const formato = selecao([[t('nm.fmt1'), t('nm.f1')], [t('nm.fmt2'), t('nm.f2')], [t('nm.fmt3'), t('nm.f3')], [t('nm.fmt4'), t('nm.f4')]], t('nm.fmt3'));
    const posicao = selecao([['rc', t('nm.pos_rc')], ['rd', t('nm.pos_rd')], ['re', t('nm.pos_re')], ['tc', t('nm.pos_tc')], ['td', t('nm.pos_td')]], 'rc');
    const inicio = entrada({ type: 'number', value: '1', min: '0', style: 'width:6rem' });
    const tam = selecao([['9', t('nm.peq')], ['11', t('nm.med')], ['14', t('nm.gra')]], '11');
    const seletor = selPdfs();
    return oficina({
      seletor, opcoes: [campo(t('nm.formato'), formato), campo(t('f.posicao'), posicao), campo(t('nm.comecar'), inicio), campo(t('f.tamanho_pagina'), tam)], rotuloAcao: t('nm.acao'),
      async aoExecutar({ arquivos, prog, res }) {
        const ini = parseInt(inicio.value, 10) || 0, tamanho = parseInt(tam.value, 10), margem = mm(10);
        for (let a = 0; a < arquivos.length; a++) {
          prog.set(a / arquivos.length, `${arquivos[a].name}…`);
          const doc = await carregarPdfLib(await bytesDe(arquivos[a]));
          const fonte = await doc.embedFont(StandardFonts.Helvetica);
          const paginas = doc.getPages(), total = paginas.length;
          paginas.forEach((page, i) => {
            const tx = limparFonte(fonte, formato.value.replace('{n}', ini + i).replace('{t}', ini + total - 1));
            const tw = fonte.widthOfTextAtSize(tx, tamanho);
            const { width: pw, height: ph } = page.getSize();
            const topo = posicao.value[0] === 't';
            const y = topo ? ph - margem - tamanho : margem;
            const lado = posicao.value[1];
            const x = lado === 'c' ? (pw - tw) / 2 : lado === 'd' ? pw - margem - tw : margem;
            page.drawText(tx, { x, y, size: tamanho, font: fonte, color: rgb(0.2, 0.2, 0.2) });
          });
          const nome = `${nomeBase(arquivos[a].name)}_${t('suf.numerado')}.pdf`;
          res.sucesso(nome, baixar(await doc.save(), nome));
        }
        prog.set(1, t('proc.concluido'));
      },
    });
  },
};

// =======================================================================
// Extract text (.txt)
// =======================================================================
const extrairTexto = {
  id: 'extrair-texto', grupo: 'Converter', nome: 'Extrair texto',
  resumo: 'Salva o texto de um PDF como arquivo .txt (para PDFs com texto).',
  icone: ic('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 16h6M9 10h3"/>'),
  montar() {
    const seletor = selPdfs();
    return oficina({
      seletor, rotuloAcao: t('ex.acao'), dica: t('ex.dica'),
      async aoExecutar({ arquivos, prog, res }) {
        for (let a = 0; a < arquivos.length; a++) {
          prog.set(a / arquivos.length, `${arquivos[a].name}…`);
          const tarefa = carregarPdfjs(await bytesDe(arquivos[a]));
          const doc = await tarefa.promise;
          let txt = '';
          for (let i = 1; i <= doc.numPages; i++) {
            const pg = await doc.getPage(i);
            const c = await pg.getTextContent();
            txt += `\n\n--- ${t('ex.pag', { n: i })} ---\n\n` + c.items.map((x) => x.str).join(' ');
            pg.cleanup();
          }
          await tarefa.destroy();
          const limpo = txt.trim();
          if (limpo.replace(/-{3}[^\n]*-{3}/g, '').trim().length < 10) {
            res.erro(t('ex.pouco', { nome: arquivos[a].name }));
            continue;
          }
          const nome = `${nomeBase(arquivos[a].name)}.txt`;
          res.sucesso(nome, baixar(new TextEncoder().encode(limpo), nome, 'text/plain;charset=utf-8'));
        }
        prog.set(1, t('proc.concluido'));
      },
    });
  },
};

// ---------- icons ----------
function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
function num(n) { return el('span', { class: 'num', text: n }); }

export const ferramentas = [juntar, organizar, imagensPdf, pdfImagens, marcaDagua, numeros, extrairTexto];
