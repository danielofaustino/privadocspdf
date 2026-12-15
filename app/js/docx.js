// PDF → Word. Reads positioned text and images with pdf.js, rebuilds lines and
// paragraphs, and writes a minimal .docx. Layout is approximate by nature: a PDF
// stores positions, not paragraphs.
import { pdfjsLib, el, canvasBytes } from './core.js';
import { montarZip } from './zip.js';

const { OPS, Util } = pdfjsLib;
const mediana = (v) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

// ---------- 1. read the page ----------
const FAMILIAS = [[/arial|helvet|liberation ?sans/i, 'Arial'], [/times|liberation ?serif|nimbusrom/i, 'Times New Roman'], [/courier|mono/i, 'Courier New'], [/calibri|carlito/i, 'Calibri'], [/cambria/i, 'Cambria'], [/georgia/i, 'Georgia'], [/verdana/i, 'Verdana'], [/garamond/i, 'Garamond'], [/tahoma/i, 'Tahoma']];
function fonteDe(pg, nome, estilo) {
  let f = null;
  try { if (pg.commonObjs.has(nome)) f = pg.commonObjs.get(nome); } catch { /* not loaded */ }
  const real = (f?.name || '').replace(/^[A-Z]{6}\+/, '');
  const familia = FAMILIAS.find(([re]) => re.test(real))?.[1] || (estilo === 'serif' ? 'Times New Roman' : estilo === 'monospace' ? 'Courier New' : 'Arial');
  return { familia, negrito: !!f?.bold || /bold|black|heavy|semibold/i.test(real), italico: !!f?.italic || /ital|obli/i.test(real) };
}

async function lerTextos(pg, vp) {
  const tc = await pg.getTextContent();
  const fontes = new Map(), itens = [];
  for (const it of tc.items) {
    if (!it.str || !it.str.trim()) continue;
    const m = Util.transform(vp.transform, it.transform);
    const tam = Math.hypot(m[2], m[3]) || 10;
    if (!fontes.has(it.fontName)) fontes.set(it.fontName, fonteDe(pg, it.fontName, tc.styles[it.fontName]?.fontFamily));
    const deitado = Math.abs(m[1]) < 0.1 * Math.hypot(m[0], m[1]);
    itens.push({ txt: it.str, x: m[4], y: m[5], larg: deitado ? it.width : tam, tam, deitado, ...fontes.get(it.fontName) });
  }
  return itens;
}

const objeto = (pg, id) => new Promise((ok) => {
  const limite = setTimeout(() => ok(null), 5000);
  (id.startsWith('g_') ? pg.commonObjs : pg.objs).get(id, (o) => { clearTimeout(limite); ok(o); });
});

function pintar(img) {
  const c = el('canvas', { width: img.width, height: img.height }), g = c.getContext('2d');
  if (img.bitmap) { g.drawImage(img.bitmap, 0, 0); return c; }
  const { data: d, kind, width: w, height: h } = img;
  if (!d) return null;
  const out = new ImageData(w, h), o = out.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const j = i * 4;
    if (kind === 1) { o[j] = o[j + 1] = o[j + 2] = d[y * ((w + 7) >> 3) + (x >> 3)] & (128 >> (x & 7)) ? 255 : 0; o[j + 3] = 255; }
    else if (kind === 2) { o[j] = d[i * 3]; o[j + 1] = d[i * 3 + 1]; o[j + 2] = d[i * 3 + 2]; o[j + 3] = 255; }
    else { o[j] = d[j]; o[j + 1] = d[j + 1]; o[j + 2] = d[j + 2]; o[j + 3] = d[j + 3]; }
  }
  g.putImageData(out, 0, 0);
  return c;
}
async function codificar(c) {
  const g = c.getContext('2d', { willReadFrequently: true });
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let transparente = false;
  for (let i = 3; i < d.length && !transparente; i += 4) transparente = d[i] < 250;
  const png = transparente || c.width * c.height < 40000;
  return { ext: png ? 'png' : 'jpeg', dados: await canvasBytes(c, png ? 'image/png' : 'image/jpeg', 0.88) };
}

// Walks the drawing commands to learn where each image lands on the page.
async function lerImagens(pg, vp, temTexto) {
  const ops = await pg.getOperatorList();
  const achadas = [], pilha = [];
  let m = vp.transform;
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i], a = ops.argsArray[i];
    if (fn === OPS.save) pilha.push(m);
    else if (fn === OPS.restore) m = pilha.pop() || m;
    else if (fn === OPS.transform) m = Util.transform(m, a);
    else if (fn === OPS.paintFormXObjectBegin) { pilha.push(m); if (a[0]) m = Util.transform(m, a[0]); }
    else if (fn === OPS.paintFormXObjectEnd) m = pilha.pop() || m;
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
      const xs = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]], ys = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]];
      const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
      if (w < 8 || h < 8) continue;                                        // rules and dots
      if (temTexto && w * h > 0.8 * vp.width * vp.height) continue;         // scan behind an OCR text layer
      const img = fn === OPS.paintImageXObject ? await objeto(pg, a[0]) : a[0];
      const c = img && pintar(img);
      if (c) achadas.push({ x, y, w, h, ...(await codificar(c)) });
    }
  }
  return achadas;
}

// ---------- 2. items → lines → paragraphs ----------
function montarLinhas(itens) {
  const linhas = [];
  for (const it of [...itens].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const l = linhas[linhas.length - 1];
    if (l && it.deitado && l.deitado && Math.abs(it.y - l.y) < 0.45 * Math.min(it.tam, l.tam)) { l.itens.push(it); l.tam = Math.max(l.tam, it.tam); }
    else linhas.push({ y: it.y, tam: it.tam, deitado: it.deitado, itens: [it] });
  }
  for (const l of linhas) {
    l.itens.sort((a, b) => a.x - b.x);
    l.trechos = []; // pieces separated by a wide gap (table cells, columns)
    let fim = null;
    for (const it of l.itens) {
      const vao = fim == null ? Infinity : it.x - fim;
      if (vao > 1.8 * it.tam) l.trechos.push({ x: it.x, itens: [it] });
      else {
        const tr = l.trechos[l.trechos.length - 1], ant = tr.itens[tr.itens.length - 1];
        const espaco = vao > 0.15 * it.tam && !/\s$/.test(ant.txt) && !/^\s/.test(it.txt);
        tr.itens.push(espaco ? { ...it, txt: ' ' + it.txt } : it);
      }
      fim = Math.max(fim ?? -Infinity, it.x + it.larg);
      l.trechos[l.trechos.length - 1].fim = fim;
    }
    l.x = l.trechos[0].x; l.fim = fim;
  }
  return linhas;
}

// Two text columns: many lines share an empty vertical strip near the middle, and both
// sides are filled like running text (table cells are not).
function separarColunas(linhas, largura) {
  const pares = linhas.filter((l) => l.trechos.length === 2 && l.trechos[1].x > 0.4 * largura && l.trechos[1].x < 0.65 * largura);
  if (pares.length < 8 || pares.length < 0.5 * linhas.length) return [linhas];
  const inicio = mediana(pares.map((l) => l.trechos[1].x)), borda = Math.min(...linhas.map((l) => l.x));
  const cheias = pares.filter((l) => Math.abs(l.trechos[1].x - inicio) < 12 && l.trechos[0].fim - borda > 0.7 * (inicio - borda));
  if (cheias.length < 0.6 * pares.length) return [linhas];
  const blocos = [];
  let esq = [], dir = [];
  const fechar = () => { if (esq.length) blocos.push(esq); if (dir.length) blocos.push(dir); esq = []; dir = []; };
  const parte = (l, trs) => ({ ...l, trechos: trs, itens: trs.flatMap((x) => x.itens), x: trs[0].x, fim: trs[trs.length - 1].fim });
  for (const l of linhas) {
    const a = l.trechos.filter((x) => x.x < inicio - 12), b = l.trechos.filter((x) => x.x >= inicio - 12);
    if (a.some((x) => x.fim > inicio)) { fechar(); blocos.push([l]); continue; } // crosses both columns
    if (a.length) esq.push(parte(l, a));
    if (b.length) dir.push(parte(l, b));
  }
  fechar();
  return blocos;
}

const MARCADOR = /^\s*([•●▪◦‣–—\-*]\s|\(?\d{1,3}(\.\d+)*[.)]\s|\(?[a-zA-Z][.)]\s|[IVXLC]+\s[-–—]\s|(§|Art\.)\s)/;
const textoDe = (l) => l.trechos.map((x) => x.itens.map((i) => i.txt).join('')).join('\t');
const todoNegrito = (l) => l.itens.every((i) => i.negrito);

function montarParagrafos(linhas, geral) {
  const esq = Math.min(...linhas.map((l) => l.x)), dir = Math.max(...linhas.map((l) => l.fim));
  const larg = Math.max(1, dir - esq), entre = [];
  for (let i = 1; i < linhas.length; i++) entre.push((linhas[i].y - linhas[i - 1].y) / linhas[i].tam);
  const normal = Math.min(2.2, Math.max(1, mediana(entre.filter((v) => v > 0.8 && v < 2.5)) || 1.2));
  const pars = [];
  for (const l of linhas) {
    const p = pars[pars.length - 1], ant = p?.linhas[p.linhas.length - 1];
    let continua = false;
    if (ant && l.trechos.length === 1 && ant.trechos.length === 1 && l.deitado && ant.deitado) {
      const txt = textoDe(l), palavra = txt.trim().split(/\s/)[0].length / Math.max(1, txt.length) * (l.fim - l.x);
      continua = (l.y - ant.y) < (normal + 0.25) * l.tam && Math.abs(l.tam - ant.tam) < 0.1 * l.tam
        && todoNegrito(l) === todoNegrito(ant) && !MARCADOR.test(txt)
        && ant.fim + palavra + 0.2 * l.tam > dir - 0.02 * larg   // the next word would not have fit
        && l.x < (p.linhas.length > 1 ? ant.x : Math.max(ant.x, esq + 3 * l.tam)) + 0.6 * l.tam; // not a new first-line indent
    }
    if (continua) p.linhas.push(l); else pars.push({ linhas: [l] });
  }
  for (const p of pars) {
    const [l0, l1] = p.linhas, n = p.linhas.length;
    const x = Math.min(...p.linhas.map((l) => l.x)), fim = Math.max(...p.linhas.map((l) => l.fim));
    const pEsq = geral.esq, pLarg = geral.dir - geral.esq;
    const meio = Math.abs((x + fim) / 2 - (geral.esq + geral.dir) / 2) < 0.02 * pLarg;
    p.alinhar = 'left';
    if (n > 2 && p.linhas.slice(0, -1).every((l) => fim - l.fim < 1.5)) p.alinhar = 'both';
    else if (l0.trechos.length === 1 && meio && x - pEsq > 0.05 * pLarg) p.alinhar = 'center';
    else if (n === 1 && l0.trechos.length === 1 && geral.dir - fim < 2 && x - pEsq > 0.3 * pLarg) p.alinhar = 'right';
    p.recuo = p.alinhar === 'center' || p.alinhar === 'right' ? 0 : l1 ? l1.x - pEsq : l0.x - pEsq;
    p.primeira = p.alinhar !== 'center' && l1 ? l0.x - l1.x : 0;
    p.y = l0.y - l0.tam; p.base = p.linhas[n - 1].y + 0.25 * p.linhas[n - 1].tam;
    p.altura = l1 ? (p.linhas[n - 1].y - l0.y) / (n - 1) : 0;
    p.tabs = l0.trechos.slice(1).map((tr) => tr.x - pEsq);
  }
  return pars;
}

/** Page → { larg, alt, blocos, temTexto }. Blocks are paragraphs or images, top to bottom. */
export async function lerPagina(pg) {
  const vp = pg.getViewport({ scale: 1 });
  await pg.getOperatorList(); // loads fonts and images
  const itens = await lerTextos(pg, vp);
  const temTexto = itens.length > 0;
  const imagens = await lerImagens(pg, vp, temTexto);
  const pagina = { larg: vp.width, alt: vp.height, temTexto, blocos: [] };
  if (temTexto) {
    const linhas = montarLinhas(itens);
    const geral = { esq: Math.min(...linhas.map((l) => l.x)), dir: Math.max(...linhas.map((l) => l.fim)) };
    Object.assign(pagina, geral, { topo: Math.min(...linhas.map((l) => l.y - l.tam)) });
    for (const bloco of separarColunas(linhas, vp.width)) {
      // The right column comes after the left one in Word, so it starts at the margin too.
      const x = Math.min(...bloco.map((l) => l.x)), direita = bloco.length < linhas.length && x > 0.4 * vp.width;
      pagina.blocos.push(...montarParagrafos(bloco, direita ? { esq: x, dir: Math.max(...bloco.map((l) => l.fim)) } : geral));
    }
  }
  // Each image goes before the first paragraph that starts below it.
  for (const im of imagens) {
    const i = pagina.blocos.findIndex((b) => b.y >= im.y);
    pagina.blocos.splice(i < 0 ? pagina.blocos.length : i, 0, { ...im, imagem: true, base: im.y + im.h });
    if (temTexto) pagina.topo = Math.min(pagina.topo, im.y);
  }
  return pagina;
}

// ---------- 3. write the .docx ----------
const xml = (s) => s.replace(/[^\t\n\r\x20-퟿-�\u{10000}-\u{10FFFF}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tw = (pt) => Math.round(pt * 20);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CABECA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
// Pronouns joined by a real hyphen ("disse-lhe"): the hyphen at the line end must stay.
const ENCLISE = /^(me|te|se|lhe|lhes|nos|vos|o|a|os|as|lo|la|los|las|no|na)\b/i;

function trechosXml(p) {
  const runs = []; // consecutive pieces with the same look are merged
  const por = (txt, i) => {
    const ult = runs[runs.length - 1], meio = Math.round(i.tam * 2);
    if (ult && ult.familia === i.familia && ult.negrito === i.negrito && ult.italico === i.italico && ult.meio === meio) ult.txt += txt;
    else runs.push({ txt, familia: i.familia, negrito: i.negrito, italico: i.italico, meio });
  };
  p.linhas.forEach((l, k) => {
    l.trechos.forEach((tr, j) => {
      if (j) por('\t', tr.itens[0]);
      for (const i of tr.itens) por(i.txt, i);
    });
    const prox = p.linhas[k + 1];
    if (!prox) return;
    const ult = runs[runs.length - 1], segue = textoDe(prox).trimStart();
    ult.txt = ult.txt.trimEnd();
    if (/\p{L}-$/u.test(ult.txt) && /^\p{Ll}/u.test(segue)) { if (!ENCLISE.test(segue)) ult.txt = ult.txt.slice(0, -1); }
    else ult.txt += ' ';
  });
  return runs.map((r) => `<w:r><w:rPr><w:rFonts w:ascii="${r.familia}" w:hAnsi="${r.familia}" w:cs="${r.familia}"/>${r.negrito ? '<w:b/>' : ''}${r.italico ? '<w:i/>' : ''}<w:sz w:val="${r.meio}"/><w:szCs w:val="${r.meio}"/></w:rPr>${r.txt.split('\t').map((s) => (s ? `<w:t xml:space="preserve">${xml(s)}</w:t>` : '')).join('<w:tab/>')}</w:r>`).join('');
}

function desenho(n, w, h) {
  const cx = Math.round(w * 12700), cy = Math.round(h * 12700);
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Imagem ${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="Imagem ${n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

export function gerarDocx(paginas) {
  // Consecutive pages of the same size share a section, hence the same margins.
  const secoes = [];
  for (const p of paginas) {
    const s = secoes[secoes.length - 1];
    if (s && Math.abs(s.larg - p.larg) < 1 && Math.abs(s.alt - p.alt) < 1) s.paginas.push(p); else secoes.push({ larg: p.larg, alt: p.alt, paginas: [p] });
  }
  const midias = [], corpo = [];
  secoes.forEach((s, k) => {
    const comTexto = s.paginas.filter((p) => p.temTexto);
    const menor = (f, pad) => (comTexto.length ? clamp(Math.min(...comTexto.map(f)), 14, 110) : pad);
    const mg = { esq: menor((p) => p.esq, 36), dir: menor((p) => p.larg - p.dir, 36), topo: menor((p) => p.topo, 36), base: 22 };
    const util = { w: s.larg - mg.esq - mg.dir, h: s.alt - mg.topo - mg.base - 4 };
    const ps = [];
    for (const p of s.paginas) {
      let y = mg.topo, primeiro = true;
      const desloc = p.temTexto ? p.esq - mg.esq : 0;
      for (const b of p.blocos.length ? p.blocos : [{ vazio: true, y, base: y }]) {
        const quebra = primeiro && p !== s.paginas[0] ? '<w:pageBreakBefore/>' : '';
        const antes = clamp(b.y - y, 0, primeiro ? 400 : 200);
        primeiro = false;
        if (b.vazio) ps.push([quebra, '']);
        else if (b.imagem) {
          const f = Math.min(1, util.w / b.w, util.h / b.h), n = midias.push(b);
          const recuo = clamp(b.x - mg.esq, 0, util.w - b.w * f);
          ps.push([`${quebra}<w:spacing w:before="${p.temTexto ? tw(antes) : 0}" w:after="0"/><w:ind w:left="${tw(recuo)}"/>`, desenho(n, b.w * f, b.h * f)]);
        } else {
          const abas = b.tabs.length ? `<w:tabs>${[...new Set(b.tabs.map((x) => tw(x + desloc)))].map((x) => `<w:tab w:val="left" w:pos="${x}"/>`).join('')}</w:tabs>` : '';
          const linha = b.altura ? ` w:line="${tw(b.altura)}" w:lineRule="atLeast"` : '';
          const recuo = b.alinhar === 'center' || b.alinhar === 'right' ? 0 : Math.max(0, b.recuo + desloc), prim = b.primeira;
          const ind = `<w:ind w:left="${tw(recuo)}"${prim > 1 ? ` w:firstLine="${tw(prim)}"` : prim < -1 ? ` w:hanging="${tw(Math.min(-prim, recuo))}"` : ''}/>`;
          ps.push([`${quebra}${abas}<w:spacing w:before="${tw(antes)}" w:after="0"${linha}/>${ind}<w:jc w:val="${b.alinhar}"/>`, trechosXml(b)]);
        }
        y = Math.max(y, b.base);
      }
    }
    const sect = `<w:sectPr><w:pgSz w:w="${tw(s.larg)}" w:h="${tw(s.alt)}"${s.larg > s.alt ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${tw(mg.topo)}" w:right="${tw(mg.dir)}" w:bottom="${tw(mg.base)}" w:left="${tw(mg.esq)}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
    const ultima = k === secoes.length - 1;
    ps.forEach(([ppr, dentro], i) => corpo.push(`<w:p><w:pPr>${ppr}${!ultima && i === ps.length - 1 ? sect : ''}</w:pPr>${dentro}</w:p>`));
    if (ultima) corpo.push(sect);
  });

  const txt = (nome, s) => ({ nome, dados: new TextEncoder().encode(CABECA + s) });
  const OFI = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006';
  const WML = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  return montarZip([
    txt('[Content_Types].xml', `<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${WML}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${WML}.styles+xml"/></Types>`),
    txt('_rels/.rels', `<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${OFI}/officeDocument" Target="word/document.xml"/></Relationships>`),
    txt('word/document.xml', `<w:document ${NS}><w:body>${corpo.join('')}</w:body></w:document>`),
    txt('word/styles.xml', `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`),
    txt('word/_rels/document.xml.rels', `<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${OFI}/styles" Target="styles.xml"/>${midias.map((m, i) => `<Relationship Id="img${i + 1}" Type="${OFI}/image" Target="media/img${i + 1}.${m.ext}"/>`).join('')}</Relationships>`),
    ...midias.map((m, i) => ({ nome: `word/media/img${i + 1}.${m.ext}`, dados: m.dados })),
  ]);
}
