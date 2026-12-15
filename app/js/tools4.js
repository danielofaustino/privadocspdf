// PDF → Word and Fill PDF. All local, like every other tool.
import {
  PDFLib, el, nomeBase, baixar, bytesDe, carregarPdfLib, carregarPdfjs,
  seletorArquivos, oficina, campo, selecao, entrada, painelResultados,
} from './core.js';
import { t, idioma, registrar } from './i18n.js';
import { lerPagina, gerarDocx } from './docx.js';
import { visorPaginas, abrirPdfOuAvisar, capturar, clamp } from './tools3.js';

const { StandardFonts, rgb, degrees, LineCapStyle, PDFName } = PDFLib;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
const num = (n) => el('span', { class: 'num', text: n });

// =======================================================================
// PDF → Word (.docx)
// =======================================================================
const pdfWord = {
  id: 'pdf-word', grupo: 'Converter', nome: 'PDF → Word',
  resumo: 'Transforma o PDF em um documento .docx para você editar.',
  busca: 'docx doc converter editar convert edit convertir',
  icone: ic('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9 12l1.3 5 1.7-4 1.7 4 1.3-5"/>'),
  montar() {
    return oficina({
      seletor: seletorArquivos({ titulo: t('sel.arraste_pdfs'), sub: t('sel.clique_curto') }),
      rotuloAcao: t('wd.acao'), dica: t('wd.dica'),
      async aoExecutar({ arquivos, prog, res }) {
        for (let a = 0; a < arquivos.length; a++) {
          const f = arquivos[a];
          prog.set(a / arquivos.length, `${f.name}…`);
          // Without this option pdf.js hides the font names, so bold and italic would be lost.
          const tarefa = carregarPdfjs(await bytesDe(f), { fontExtraProperties: true });
          try {
            const doc = await tarefa.promise.catch(() => { throw new Error(t('err.abrir')); });
            const paginas = [];
            for (let i = 1; i <= doc.numPages; i++) {
              prog.set((a + (i - 1) / doc.numPages) / arquivos.length, t('wd.pag', { nome: f.name, i, total: doc.numPages }));
              const pg = await doc.getPage(i);
              paginas.push(await lerPagina(pg));
              pg.cleanup();
            }
            const semTexto = paginas.filter((p) => !p.temTexto).length;
            if (semTexto === paginas.length) { res.erro(t('wd.escaneado', { nome: f.name })); continue; }
            const nome = `${nomeBase(f.name)}.docx`;
            res.sucesso(nome, baixar(gerarDocx(paginas), nome, DOCX));
            if (semTexto) res.info(t('wd.parcial', { n: semTexto }));
          } catch (e) { console.error(e); res.erro(`${f.name}: ${e.message || e}`); } finally { await tarefa.destroy(); }
        }
        prog.set(1, t('proc.concluido'));
      },
    });
  },
};

// =======================================================================
// Fill PDF: text, check marks and dates placed on the pages. Written as real
// text and lines, so it stays sharp and searchable.
// =======================================================================
const CORES = { preto: ['#111827', rgb(0.067, 0.094, 0.153)], azul: ['#1d3fa8', rgb(0.114, 0.247, 0.659)] };
const medidor = document.createElement('canvas').getContext('2d');
// Marks, as strokes in a 1×1 box (y down).
const MARCAS = { certo: [[0.12, 0.55, 0.4, 0.85], [0.4, 0.85, 0.9, 0.15]], xis: [[0.15, 0.15, 0.85, 0.85], [0.85, 0.15, 0.15, 0.85]] };
const FONTE = 'Helvetica, Arial, "Liberation Sans", sans-serif';

const preencher = {
  id: 'preencher', grupo: 'Editar', nome: 'Preencher PDF',
  resumo: 'Escreva em formulários e contratos: textos, ✓, X e data.',
  busca: 'escrever editar formulário formulario texto fill form edit write type rellenar escribir',
  icone: ic('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h3"/><path d="M8 16.5l1.5 1.5 3-3.5"/>'),
  montar() {
    const cont = el('div', { class: 'oficina' });
    const seletor = seletorArquivos({ multiple: false, titulo: t('pr.sel_t'), sub: t('sel.clique_curto') });
    const area = el('div');
    cont.append(el('section', { class: 'cartao' }, [el('h2', {}, [num(1), t('rd.escolha')]), seletor.elemento]), area);
    seletor.aoMudar = (arqs) => { if (arqs.length) abrir(arqs[arqs.length - 1]); else area.innerHTML = ''; };

    async function abrir(file) {
      area.innerHTML = '';
      const bytes = await bytesDe(file);
      const doc = await abrirPdfOuAvisar(area, bytes);
      if (!doc) return;

      const itens = []; // { page, tipo: 'texto'|'certo'|'xis', txt, tam, cor, x, y } — x, y: top left, 0..1
      let modo = 'texto', atual = null;
      const hoje = () => new Date().toLocaleDateString({ en: 'en-US', es: 'es-ES' }[idioma()] || 'pt-BR');

      const texto = entrada({ placeholder: t('pr.texto_ph'), oninput: () => { if (atual?.tipo === 'texto') { atual.txt = texto.value; visor.repintar(); } } });
      const campoTexto = campo(t('pr.texto'), texto);
      const tam = selecao(['8', '10', '11', '12', '14', '18', '24'].map((v) => [v, v]), '11');
      const cor = selecao([['preto', t('as.preto')], ['azul', t('as.azul')]], 'preto');
      tam.addEventListener('change', () => { if (atual) { atual.tam = +tam.value; visor.repintar(); } });
      cor.addEventListener('change', () => { if (atual) { atual.cor = cor.value; visor.repintar(); } });
      const abas = el('div', { class: 'abas', role: 'group' }, ['texto', 'certo', 'xis', 'data'].map((m) => el('button', { type: 'button', class: 'aba', 'data-modo': m, text: t('pr.m_' + m), onclick: () => { atual = null; mudarModo(m); visor.repintar(); } })));
      function mudarModo(m) {
        modo = m;
        for (const b of abas.children) b.setAttribute('aria-pressed', String(b.dataset.modo === m));
        campoTexto.style.display = m === 'texto' ? '' : 'none';
        if (m === 'texto') texto.value = atual?.txt ?? '';
      }
      const contador = el('span', { class: 'dica', 'aria-live': 'polite' });

      // Size of an item, in page points.
      function medida(it) {
        if (it.tipo !== 'texto') return [it.tam, it.tam];
        medidor.font = `100px ${FONTE}`;
        return [Math.max(it.tam, medidor.measureText(it.txt || t('pr.vazio')).width * it.tam / 100), it.tam * 1.2];
      }
      function prender(it, vp) { const [w, h] = medida(it); it.x = clamp(it.x, 0, Math.max(0, 1 - w / vp.width)); it.y = clamp(it.y, 0, Math.max(0, 1 - h / vp.height)); }

      const visor = visorPaginas(doc, (i, camada, vp) => {
        camada.innerHTML = '';
        contador.textContent = t('pr.total', { n: itens.filter((x) => x.tipo !== 'texto' || x.txt.trim()).length });
        for (const it of itens) if (it.page === i) camada.appendChild(caixa(it, vp));
      });
      visor.camada.classList.add('pr-camada');

      function caixa(it, vp) {
        const [w, h] = medida(it);
        const dentro = it.tipo === 'texto'
          ? el('span', { class: 'pr-txt' + (it.txt ? '' : ' vazio'), text: it.txt || t('pr.vazio'), style: { fontSize: it.tam / vp.width * 100 + 'cqw' } })
          : el('span', { class: 'pr-marca', html: `<svg viewBox="0 0 1 1" fill="none" stroke="currentColor" stroke-width=".13" stroke-linecap="round">${MARCAS[it.tipo].map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}"/>`).join('')}</svg>` });
        const box = el('div', { class: 'pr-item' + (it === atual ? ' atual' : ''), style: { color: CORES[it.cor][0], left: it.x * 100 + '%', top: it.y * 100 + '%', width: w / vp.width * 100 + '%', height: h / vp.height * 100 + '%' } }, [
          dentro,
          it === atual ? el('button', { type: 'button', class: 'as-x', html: '×', title: t('as.remover'), 'aria-label': t('as.remover'), onclick: () => { itens.splice(itens.indexOf(it), 1); atual = null; texto.value = ''; visor.repintar(); } }) : null,
        ]);
        let arr = null;
        box.addEventListener('pointerdown', (e) => {
          if (e.target.classList.contains('as-x')) return;
          e.preventDefault(); e.stopPropagation(); capturar(box, e);
          const r = visor.camada.getBoundingClientRect();
          arr = { x: e.clientX, y: e.clientY, px: it.x, py: it.y, rw: r.width, rh: r.height };
        });
        box.addEventListener('pointermove', (e) => {
          if (!arr) return;
          it.x = arr.px + (e.clientX - arr.x) / arr.rw; it.y = arr.py + (e.clientY - arr.y) / arr.rh;
          prender(it, vp);
          Object.assign(box.style, { left: it.x * 100 + '%', top: it.y * 100 + '%' });
        });
        const fim = () => { if (!arr) return; arr = null; escolher(it); };
        box.addEventListener('pointerup', fim); box.addEventListener('pointercancel', () => { arr = null; });
        return box;
      }
      function escolher(it) {
        atual = it; tam.value = String(it.tam); cor.value = it.cor;
        mudarModo(it.tipo); visor.repintar();
        if (it.tipo === 'texto') texto.focus({ preventScroll: true });
      }

      visor.camada.addEventListener('click', async (e) => {
        if (e.target !== visor.camada) return;
        const r = visor.camada.getBoundingClientRect();
        const pagina = visor.atual, vp = await visor.viewport(pagina);
        const ehData = modo === 'data';
        // A text left empty is moved instead of piling up.
        for (let i = itens.length - 1; i >= 0; i--) if (itens[i].tipo === 'texto' && !itens[i].txt.trim()) itens.splice(i, 1);
        const it = { page: pagina, tipo: ehData ? 'texto' : modo, txt: ehData ? hoje() : '', tam: +tam.value, cor: cor.value };
        const [w, h] = medida(it);
        it.x = (e.clientX - r.left) / r.width - (it.tipo === 'texto' ? 0 : w / vp.width / 2);
        it.y = (e.clientY - r.top) / r.height - h / vp.height / 2;
        prender(it, vp);
        itens.push(it);
        if (it.tipo === 'texto' && !ehData) escolher(it); else { atual = it; visor.repintar(); } // marks and dates: keep placing
      });
      visor.barra.append(contador);

      const res = painelResultados();
      const btn = el('button', { class: 'btn primario grande', text: t('pr.acao') });
      btn.onclick = async () => {
        res.limpar();
        const uteis = itens.filter((x) => x.tipo !== 'texto' || x.txt.trim());
        if (!uteis.length) { res.erro(t('pr.nada')); return; }
        btn.disabled = true;
        try {
          const out = await abrirParaEscrever(bytes);
          const fonte = await out.embedFont(StandardFonts.Helvetica);
          const ruins = new Set();
          for (const it of uteis) {
            const page = out.getPage(it.page), vp = await visor.viewport(it.page), color = CORES[it.cor][1];
            const px = it.x * vp.width, py = it.y * vp.height;
            if (it.tipo === 'texto') {
              let s = '';
              for (const c of it.txt) { try { fonte.encodeText(c); s += c; } catch { ruins.add(c); } }
              // The baseline sits at 0.95 of the size in the on-screen box (line height 1.2).
              const [x, y] = vp.convertToPdfPoint(px, py + it.tam * 0.95);
              page.drawText(s, { x, y, size: it.tam, font: fonte, color, rotate: degrees(((vp.rotation % 360) + 360) % 360) });
            } else {
              for (const [a, b, c, d] of MARCAS[it.tipo]) {
                const [x1, y1] = vp.convertToPdfPoint(px + a * it.tam, py + b * it.tam), [x2, y2] = vp.convertToPdfPoint(px + c * it.tam, py + d * it.tam);
                page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: it.tam * 0.13, color, lineCap: LineCapStyle.Round });
              }
            }
          }
          const nome = `${nomeBase(file.name)}_${t('suf.preenchido')}.pdf`;
          res.sucesso(nome, baixar(await out.save(), nome));
          if (ruins.size) res.erro(t('pr.sem_letra', { c: [...ruins].join(' ') }));
        } catch (e) { console.error(e); res.erro(e.message || String(e)); }
        btn.disabled = false;
      };

      area.append(
        el('section', { class: 'cartao' }, [
          el('h2', {}, [num(2), t('pr.escreva')]),
          el('p', { class: 'dica', text: t('pr.dica') }),
          abas, el('div', { class: 'grade' }, [campoTexto, campo(t('pr.tam'), tam), campo(t('as.cor'), cor)]),
          visor.elemento,
        ]),
        el('section', { class: 'cartao' }, [el('h2', {}, [num(3), t('as.salvar')]), btn, res.elemento]),
      );
      mudarModo('texto');
      visor.ir(0);
    }
    return cont;
  },
};

// Form fields are painted above the page content and would hide what is written over
// them, so they are merged into the page first (their current values are kept).
async function abrirParaEscrever(bytes) {
  const doc = await carregarPdfLib(bytes);
  if (doc.isEncrypted) throw new Error(t('pr.protegido'));
  if (!doc.catalog.has(PDFName.of('AcroForm'))) return doc;
  try { doc.getForm().flatten(); return doc; } catch (e) { console.warn(e); return carregarPdfLib(bytes); }
}

registrar({
  pt: {
    'tool.pdf-word.nome': 'PDF → Word', 'tool.pdf-word.resumo': 'Transforma o PDF em um documento .docx para você editar.',
    'wd.acao': 'Converter para Word',
    'wd.dica': 'O texto, os parágrafos e as imagens são mantidos. Tabelas viram texto alinhado por tabulação, e linhas, cores e fundos não são copiados: confira antes de usar.',
    'wd.pag': '{nome}: página {i}/{total}…',
    'wd.escaneado': '{nome}: este PDF é escaneado, só tem imagens. Passe antes pela ferramenta PDF pesquisável (OCR) e converta o resultado.',
    'wd.parcial': '{n} página(s) sem texto entraram como imagem. Para editar o texto delas, use antes a ferramenta de OCR.',
    'tool.preencher.nome': 'Preencher PDF', 'tool.preencher.resumo': 'Escreva em formulários e contratos: textos, ✓, X e data.',
    'pr.sel_t': 'Arraste o PDF a preencher', 'pr.escreva': 'Escreva nas páginas',
    'pr.dica': 'Toque na página onde quer escrever e digite no campo Texto. Arraste um item para mover; toque nele para editar ou remover.',
    'pr.m_texto': 'Texto', 'pr.m_certo': '✓ Certo', 'pr.m_xis': '✗ X', 'pr.m_data': 'Data de hoje',
    'pr.texto': 'Texto', 'pr.texto_ph': 'Toque na página e digite aqui', 'pr.vazio': 'Digite…', 'pr.tam': 'Tamanho',
    'pr.total': '{n} item(ns)', 'pr.acao': 'Salvar PDF preenchido', 'pr.nada': 'Escreva ou marque algo na página antes de salvar.',
    'pr.sem_letra': 'Estes caracteres não puderam ser escritos e ficaram de fora: {c}',
    'pr.protegido': 'Este PDF está protegido. Use antes a ferramenta Desbloquear PDF.', 'suf.preenchido': 'preenchido',
  },
  en: {
    'tool.pdf-word.nome': 'PDF → Word', 'tool.pdf-word.resumo': 'Turns the PDF into a .docx document you can edit.',
    'wd.acao': 'Convert to Word',
    'wd.dica': 'Text, paragraphs and images are kept. Tables become text aligned with tabs, and lines, colors and backgrounds are not copied: check the result before using it.',
    'wd.pag': '{nome}: page {i}/{total}…',
    'wd.escaneado': '{nome}: this PDF is scanned and only holds images. Run it through Searchable PDF (OCR) first and convert the result.',
    'wd.parcial': '{n} page(s) without text were added as images. To edit their text, use the OCR tool first.',
    'tool.preencher.nome': 'Fill PDF', 'tool.preencher.resumo': 'Write on forms and contracts: text, ✓, X and date.',
    'pr.sel_t': 'Drag the PDF to fill in', 'pr.escreva': 'Write on the pages',
    'pr.dica': 'Tap the page where you want to write, then type in the Text field. Drag an item to move it; tap it to edit or remove.',
    'pr.m_texto': 'Text', 'pr.m_certo': '✓ Check', 'pr.m_xis': '✗ X', 'pr.m_data': "Today's date",
    'pr.texto': 'Text', 'pr.texto_ph': 'Tap the page and type here', 'pr.vazio': 'Type…', 'pr.tam': 'Size',
    'pr.total': '{n} item(s)', 'pr.acao': 'Save filled PDF', 'pr.nada': 'Write or mark something on the page before saving.',
    'pr.sem_letra': 'These characters could not be written and were left out: {c}',
    'pr.protegido': 'This PDF is protected. Run it through Unlock PDF first.', 'suf.preenchido': 'filled',
  },
  es: {
    'tool.pdf-word.nome': 'PDF → Word', 'tool.pdf-word.resumo': 'Convierte el PDF en un documento .docx que puedes editar.',
    'wd.acao': 'Convertir a Word',
    'wd.dica': 'Se conservan el texto, los párrafos y las imágenes. Las tablas pasan a ser texto alineado con tabulaciones, y las líneas, colores y fondos no se copian: revisa el resultado antes de usarlo.',
    'wd.pag': '{nome}: página {i}/{total}…',
    'wd.escaneado': '{nome}: este PDF está escaneado y solo contiene imágenes. Pásalo antes por PDF con búsqueda (OCR) y convierte el resultado.',
    'wd.parcial': '{n} página(s) sin texto se añadieron como imagen. Para editar su texto, usa antes la herramienta de OCR.',
    'tool.preencher.nome': 'Rellenar PDF', 'tool.preencher.resumo': 'Escribe en formularios y contratos: textos, ✓, X y fecha.',
    'pr.sel_t': 'Arrastra el PDF a rellenar', 'pr.escreva': 'Escribe en las páginas',
    'pr.dica': 'Toca la página donde quieras escribir y teclea en el campo Texto. Arrastra un elemento para moverlo; tócalo para editarlo o quitarlo.',
    'pr.m_texto': 'Texto', 'pr.m_certo': '✓ Correcto', 'pr.m_xis': '✗ X', 'pr.m_data': 'Fecha de hoy',
    'pr.texto': 'Texto', 'pr.texto_ph': 'Toca la página y escribe aquí', 'pr.vazio': 'Escribe…', 'pr.tam': 'Tamaño',
    'pr.total': '{n} elemento(s)', 'pr.acao': 'Guardar PDF rellenado', 'pr.nada': 'Escribe o marca algo en la página antes de guardar.',
    'pr.sem_letra': 'Estos caracteres no se pudieron escribir y quedaron fuera: {c}',
    'pr.protegido': 'Este PDF está protegido. Usa antes la herramienta Desbloquear PDF.', 'suf.preenchido': 'rellenado',
  },
});

export const ferramentasDocumento = [pdfWord, preencher];
