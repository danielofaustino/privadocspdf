// PDF → Word and Fill PDF. All local, like every other tool.
import {
  PDFLib, el, baseName, download, bytesOf, loadPdfLib, openOrReport, openPdf,
  filePicker, toolLayout, field, selectBox, textInput, resultsPanel,
} from './core.js';
import { t, lang, registerStrings } from './i18n.js';
import { readPage, buildDocx } from './docx.js';
import { deliver, removeHiddenFields } from './hidden-data.js';
import { pageViewer, openPdfOrWarn, capturePointer, clamp } from './tools3.js';

const { StandardFonts, rgb, degrees, LineCapStyle, PDFName } = PDFLib;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
function ic(inner) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; }
const num = (n) => el('span', { class: 'num', text: n });

// =======================================================================
// PDF → Word (.docx)
// =======================================================================
const pdfToWord = {
  id: 'pdf-to-word', group: 'convert',
  search: 'docx doc converter editar convert edit convertir',
  icon: ic('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9 12l1.3 5 1.7-4 1.7 4 1.3-5"/>'),
  mount() {
    return toolLayout({
      picker: filePicker({ title: t('picker.drag_pdfs'), sub: t('picker.click_short') }),
      actionLabel: t('to_word.action'), hint: t('to_word.hint'),
      async onRun({ files, prog, res }) {
        for (let a = 0; a < files.length; a++) {
          const f = files[a];
          prog.set(a / files.length, `${f.name}…`);
          // Without this option pdf.js hides the font names, so bold and italic would be lost.
          const doc = await openOrReport(f, res, (bytes, name) => openPdf(bytes, name, { fontExtraProperties: true }));
          if (!doc) continue;
          try {
            const pages = [];
            for (let i = 1; i <= doc.numPages; i++) {
              prog.set((a + (i - 1) / doc.numPages) / files.length, t('to_word.page', { name: f.name, i, total: doc.numPages }));
              const pg = await doc.getPage(i);
              pages.push(await readPage(pg));
              pg.cleanup();
            }
            const withoutText = pages.filter((p) => !p.hasText).length;
            if (withoutText === pages.length) { res.error(t('to_word.scanned', { name: f.name })); continue; }
            const name = `${baseName(f.name)}.docx`;
            res.success(name, download(buildDocx(pages), name, DOCX));
            if (withoutText) res.info(t('to_word.partial', { n: withoutText }));
          } catch (e) { console.error(e); res.error(`${f.name}: ${e.message || e}`); } finally { await doc.loadingTask.destroy(); }
        }
        prog.set(1, t('progress.done'));
      },
    });
  },
};

// =======================================================================
// Fill PDF: text, check marks and dates placed on the pages. Written as real
// text and lines, so it stays sharp and searchable.
// =======================================================================
const COLORS = { black: ['#111827', rgb(0.067, 0.094, 0.153)], blue: ['#1d3fa8', rgb(0.114, 0.247, 0.659)] };
const measurer = document.createElement('canvas').getContext('2d');
// Marks, as strokes in a 1×1 box (y down).
const MARKS = { check: [[0.12, 0.55, 0.4, 0.85], [0.4, 0.85, 0.9, 0.15]], cross: [[0.15, 0.15, 0.85, 0.85], [0.85, 0.15, 0.15, 0.85]] };
const FONT_STACK = 'Helvetica, Arial, "Liberation Sans", sans-serif';

const fill = {
  id: 'fill', group: 'edit',
  search: 'escrever editar formulário formulario texto fill form edit write type rellenar escribir',
  icon: ic('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h3"/><path d="M8 16.5l1.5 1.5 3-3.5"/>'),
  mount() {
    const cont = el('div', { class: 'tool-layout' });
    const picker = filePicker({ multiple: false, title: t('fill.sel_t'), sub: t('picker.click_short') });
    const area = el('div');
    cont.append(el('section', { class: 'card' }, [el('h2', {}, [num(1), t('redact.choose')]), picker.element]), area);
    picker.onChange = (files) => { if (files.length) open(files[0]); else area.innerHTML = ''; };

    async function open(file) {
      area.innerHTML = '';
      const bytes = await bytesOf(file);
      const doc = await openPdfOrWarn(area, bytes, file.name);
      if (!doc) return;

      const items = []; // { page, type: 'text'|'check'|'cross', txt, size, color, x, y } — x, y: top left, 0..1
      let mode = 'text', current = null;
      const today = () => new Date().toLocaleDateString({ en: 'en-US', es: 'es-ES' }[lang()] || 'pt-BR');

      const text = textInput({ placeholder: t('fill.text_ph'), oninput: () => { if (current?.type === 'text') { current.txt = text.value; viewer.repaint(); } } });
      const textField = field(t('fill.text'), text);
      const size = selectBox(['8', '10', '11', '12', '14', '18', '24'].map((v) => [v, v]), '11');
      const color = selectBox([['black', t('sign.black')], ['blue', t('sign.blue')]], 'black');
      size.addEventListener('change', () => { if (current) { current.size = +size.value; viewer.repaint(); } });
      color.addEventListener('change', () => { if (current) { current.color = color.value; viewer.repaint(); } });
      const tabs = el('div', { class: 'tabs', role: 'group' }, ['text', 'check', 'cross', 'date'].map((m) => el('button', { type: 'button', class: 'tab', 'data-mode': m, text: t('fill.m_' + m), onclick: () => { current = null; setMode(m); viewer.repaint(); } })));
      function setMode(m) {
        mode = m;
        for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
        textField.style.display = m === 'text' ? '' : 'none';
        if (m === 'text') text.value = current?.txt ?? '';
      }
      const counter = el('span', { class: 'hint', 'aria-live': 'polite' });

      // Size of an item, in page points.
      function measure(it) {
        if (it.type !== 'text') return [it.size, it.size];
        measurer.font = `100px ${FONT_STACK}`;
        return [Math.max(it.size, measurer.measureText(it.txt || t('fill.empty')).width * it.size / 100), it.size * 1.2];
      }
      function keepInside(it, vp) { const [w, h] = measure(it); it.x = clamp(it.x, 0, Math.max(0, 1 - w / vp.width)); it.y = clamp(it.y, 0, Math.max(0, 1 - h / vp.height)); }

      const viewer = pageViewer(doc, (i, layer, vp) => {
        layer.innerHTML = '';
        counter.textContent = t('fill.total', { n: items.filter((x) => x.type !== 'text' || x.txt.trim()).length });
        for (const it of items) if (it.page === i) layer.appendChild(box(it, vp));
      });
      viewer.layer.classList.add('fill-layer');

      function box(it, vp) {
        const [w, h] = measure(it);
        const inner = it.type === 'text'
          ? el('span', { class: 'fill-text' + (it.txt ? '' : ' empty'), text: it.txt || t('fill.empty'), style: { fontSize: it.size / vp.width * 100 + 'cqw' } })
          : el('span', { class: 'fill-mark', html: `<svg viewBox="0 0 1 1" fill="none" stroke="currentColor" stroke-width=".13" stroke-linecap="round">${MARKS[it.type].map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}"/>`).join('')}</svg>` });
        const box = el('div', { class: 'fill-item' + (it === current ? ' current' : ''), style: { color: COLORS[it.color][0], left: it.x * 100 + '%', top: it.y * 100 + '%', width: w / vp.width * 100 + '%', height: h / vp.height * 100 + '%' } }, [
          inner,
          it === current ? el('button', { type: 'button', class: 'mark-remove', html: '×', title: t('sign.remove'), 'aria-label': t('sign.remove'), onclick: () => { items.splice(items.indexOf(it), 1); current = null; text.value = ''; viewer.repaint(); } }) : null,
        ]);
        let arr = null;
        box.addEventListener('pointerdown', (e) => {
          if (e.target.classList.contains('mark-remove')) return;
          e.preventDefault(); e.stopPropagation(); capturePointer(box, e);
          const r = viewer.layer.getBoundingClientRect();
          arr = { x: e.clientX, y: e.clientY, px: it.x, py: it.y, rw: r.width, rh: r.height };
        });
        box.addEventListener('pointermove', (e) => {
          if (!arr) return;
          it.x = arr.px + (e.clientX - arr.x) / arr.rw; it.y = arr.py + (e.clientY - arr.y) / arr.rh;
          keepInside(it, vp);
          Object.assign(box.style, { left: it.x * 100 + '%', top: it.y * 100 + '%' });
        });
        const end = () => { if (!arr) return; arr = null; choose(it); };
        box.addEventListener('pointerup', end); box.addEventListener('pointercancel', () => { arr = null; });
        return box;
      }
      function choose(it) {
        current = it; size.value = String(it.size); color.value = it.color;
        setMode(it.type); viewer.repaint();
        if (it.type === 'text') text.focus({ preventScroll: true });
      }

      viewer.layer.addEventListener('click', async (e) => {
        if (e.target !== viewer.layer) return;
        const r = viewer.layer.getBoundingClientRect();
        const page = viewer.current, vp = await viewer.viewport(page);
        const isDate = mode === 'date';
        // A text left empty is moved instead of piling up.
        for (let i = items.length - 1; i >= 0; i--) if (items[i].type === 'text' && !items[i].txt.trim()) items.splice(i, 1);
        const it = { page, type: isDate ? 'text' : mode, txt: isDate ? today() : '', size: +size.value, color: color.value };
        const [w, h] = measure(it);
        it.x = (e.clientX - r.left) / r.width - (it.type === 'text' ? 0 : w / vp.width / 2);
        it.y = (e.clientY - r.top) / r.height - h / vp.height / 2;
        keepInside(it, vp);
        items.push(it);
        if (it.type === 'text' && !isDate) choose(it); else { current = it; viewer.repaint(); } // marks and dates: keep placing
      });
      viewer.bar.append(counter);

      const res = resultsPanel();
      const btn = el('button', { class: 'btn primary large', text: t('fill.action') });
      btn.onclick = async () => {
        res.clear();
        const filled = items.filter((x) => x.type !== 'text' || x.txt.trim());
        if (!filled.length) { res.error(t('fill.nothing')); return; }
        btn.disabled = true;
        try {
          const { doc: out, hidden } = await openForWriting(bytes, file.name);
          const font = await out.embedFont(StandardFonts.Helvetica);
          const unsupported = new Set();
          for (const it of filled) {
            const page = out.getPage(it.page), vp = await viewer.viewport(it.page), color = COLORS[it.color][1];
            const px = it.x * vp.width, py = it.y * vp.height;
            if (it.type === 'text') {
              let s = '';
              for (const c of it.txt) { try { font.encodeText(c); s += c; } catch { unsupported.add(c); } }
              // The baseline sits at 0.95 of the size in the on-screen box (line height 1.2).
              const [x, y] = vp.convertToPdfPoint(px, py + it.size * 0.95);
              page.drawText(s, { x, y, size: it.size, font, color, rotate: degrees(((vp.rotation % 360) + 360) % 360) });
            } else {
              for (const [a, b, c, d] of MARKS[it.type]) {
                const [x1, y1] = vp.convertToPdfPoint(px + a * it.size, py + b * it.size), [x2, y2] = vp.convertToPdfPoint(px + c * it.size, py + d * it.size);
                page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: it.size * 0.13, color, lineCap: LineCapStyle.Round });
              }
            }
          }
          const name = `${baseName(file.name)}_${t('suffix.filled')}.pdf`;
          await deliver(res, out, name);
          if (hidden) res.info(t('fill.hidden'));
          if (unsupported.size) res.error(t('fill.no_glyph', { c: [...unsupported].join(' ') }));
        } catch (e) { console.error(e); res.error(e.message || String(e)); }
        btn.disabled = false;
      };

      area.append(
        el('section', { class: 'card' }, [
          el('h2', {}, [num(2), t('fill.write')]),
          el('p', { class: 'hint', text: t('fill.hint') }),
          tabs, el('div', { class: 'grid' }, [textField, field(t('fill.size'), size), field(t('sign.color'), color)]),
          viewer.element,
        ]),
        el('section', { class: 'card' }, [el('h2', {}, [num(3), t('sign.save')]), btn, res.element]),
      );
      setMode('text');
      viewer.goTo(0);
    }
    return cont;
  },
};

// Form fields are painted above the page content and would hide what is written over
// them, so they are merged into the page first (their current values are kept).
async function openForWriting(bytes, name) {
  const doc = await loadPdfLib(bytes, name);
  if (!doc.catalog.has(PDFName.of('AcroForm'))) return { doc, hidden: 0 };
  // Becoming part of the page would show what the form keeps hidden.
  try { const hidden = removeHiddenFields(doc); doc.getForm().flatten(); return { doc, hidden }; } catch (e) { console.warn(e); return { doc: await loadPdfLib(bytes, name), hidden: 0 }; }
}

registerStrings({
  pt: {
    'tool.pdf-to-word.name': 'PDF → Word', 'tool.pdf-to-word.summary': 'Transforma o PDF em um documento .docx para você editar.',
    'to_word.action': 'Converter para Word',
    'to_word.hint': 'O texto, os parágrafos e as imagens são mantidos. Tabelas viram texto alinhado por tabulação, e linhas, cores e fundos não são copiados: confira antes de usar.',
    'to_word.page': '{name}: página {i}/{total}…',
    'to_word.scanned': '{name}: este PDF é escaneado, só tem imagens. Passe antes pela ferramenta PDF pesquisável (OCR) e converta o resultado.',
    'to_word.partial': '{n} página(s) sem texto entraram como imagem. Para editar o texto delas, use antes a ferramenta de OCR.',
    'tool.fill.name': 'Preencher PDF', 'tool.fill.summary': 'Escreva em formulários e contratos: textos, ✓, X e data.',
    'fill.sel_t': 'Arraste o PDF a preencher', 'fill.write': 'Escreva nas páginas',
    'fill.hidden': 'Os campos ocultos do formulário foram retirados do arquivo.',
    'fill.hint': 'Toque na página onde quer escrever e digite no campo Texto. Arraste um item para mover; toque nele para editar ou remover.',
    'fill.m_text': 'Texto', 'fill.m_check': '✓ Certo', 'fill.m_cross': '✗ X', 'fill.m_date': 'Data de hoje',
    'fill.text': 'Texto', 'fill.text_ph': 'Toque na página e digite aqui', 'fill.empty': 'Digite…', 'fill.size': 'Tamanho',
    'fill.total': '{n} item(ns)', 'fill.action': 'Salvar PDF preenchido', 'fill.nothing': 'Escreva ou marque algo na página antes de salvar.',
    'fill.no_glyph': 'Estes caracteres não puderam ser escritos e ficaram de fora: {c}',
    'suffix.filled': 'preenchido',
  },
  en: {
    'tool.pdf-to-word.name': 'PDF → Word', 'tool.pdf-to-word.summary': 'Turns the PDF into a .docx document you can edit.',
    'to_word.action': 'Convert to Word',
    'to_word.hint': 'Text, paragraphs and images are kept. Tables become text aligned with tabs, and lines, colors and backgrounds are not copied: check the result before using it.',
    'to_word.page': '{name}: page {i}/{total}…',
    'to_word.scanned': '{name}: this PDF is scanned and only holds images. Run it through Searchable PDF (OCR) first and convert the result.',
    'to_word.partial': '{n} page(s) without text were added as images. To edit their text, use the OCR tool first.',
    'tool.fill.name': 'Fill PDF', 'tool.fill.summary': 'Write on forms and contracts: text, ✓, X and date.',
    'fill.sel_t': 'Drag the PDF to fill in', 'fill.write': 'Write on the pages',
    'fill.hidden': 'The hidden fields of the form were taken out of the file.',
    'fill.hint': 'Tap the page where you want to write, then type in the Text field. Drag an item to move it; tap it to edit or remove.',
    'fill.m_text': 'Text', 'fill.m_check': '✓ Check', 'fill.m_cross': '✗ X', 'fill.m_date': "Today's date",
    'fill.text': 'Text', 'fill.text_ph': 'Tap the page and type here', 'fill.empty': 'Type…', 'fill.size': 'Size',
    'fill.total': '{n} item(s)', 'fill.action': 'Save filled PDF', 'fill.nothing': 'Write or mark something on the page before saving.',
    'fill.no_glyph': 'These characters could not be written and were left out: {c}',
    'suffix.filled': 'filled',
  },
  es: {
    'tool.pdf-to-word.name': 'PDF → Word', 'tool.pdf-to-word.summary': 'Convierte el PDF en un documento .docx que puedes editar.',
    'to_word.action': 'Convertir a Word',
    'to_word.hint': 'Se conservan el texto, los párrafos y las imágenes. Las tablas pasan a ser texto alineado con tabulaciones, y las líneas, colores y fondos no se copian: revisa el resultado antes de usarlo.',
    'to_word.page': '{name}: página {i}/{total}…',
    'to_word.scanned': '{name}: este PDF está escaneado y solo contiene imágenes. Pásalo antes por PDF con búsqueda (OCR) y convierte el resultado.',
    'to_word.partial': '{n} página(s) sin texto se añadieron como imagen. Para editar su texto, usa antes la herramienta de OCR.',
    'tool.fill.name': 'Rellenar PDF', 'tool.fill.summary': 'Escribe en formularios y contratos: textos, ✓, X y fecha.',
    'fill.sel_t': 'Arrastra el PDF a rellenar', 'fill.write': 'Escribe en las páginas',
    'fill.hidden': 'Los campos ocultos del formulario se quitaron del archivo.',
    'fill.hint': 'Toca la página donde quieras escribir y teclea en el campo Texto. Arrastra un elemento para moverlo; tócalo para editarlo o quitarlo.',
    'fill.m_text': 'Texto', 'fill.m_check': '✓ Correcto', 'fill.m_cross': '✗ X', 'fill.m_date': 'Fecha de hoy',
    'fill.text': 'Texto', 'fill.text_ph': 'Toca la página y escribe aquí', 'fill.empty': 'Escribe…', 'fill.size': 'Tamaño',
    'fill.total': '{n} elemento(s)', 'fill.action': 'Guardar PDF rellenado', 'fill.nothing': 'Escribe o marca algo en la página antes de guardar.',
    'fill.no_glyph': 'Estos caracteres no se pudieron escribir y quedaron fuera: {c}',
    'suffix.filled': 'rellenado',
  },
});

export const documentTools = [pdfToWord, fill];
