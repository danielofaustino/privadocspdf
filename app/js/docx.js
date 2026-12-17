// PDF → Word. Reads positioned text and images with pdf.js, rebuilds lines and
// paragraphs, and writes a minimal .docx. Layout is approximate by nature: a PDF
// stores positions, not paragraphs.
import { pdfjsLib, el, canvasBytes } from './core.js';
import { buildZip } from './zip.js';

const { OPS, Util } = pdfjsLib;
const median = (v) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

// ---------- 1. read the page ----------
const FAMILIES = [[/arial|helvet|liberation ?sans/i, 'Arial'], [/times|liberation ?serif|nimbusrom/i, 'Times New Roman'], [/courier|mono/i, 'Courier New'], [/calibri|carlito/i, 'Calibri'], [/cambria/i, 'Cambria'], [/georgia/i, 'Georgia'], [/verdana/i, 'Verdana'], [/garamond/i, 'Garamond'], [/tahoma/i, 'Tahoma']];
function fontOf(pg, name, style) {
  let f = null;
  try { if (pg.commonObjs.has(name)) f = pg.commonObjs.get(name); } catch { /* not loaded */ }
  const real = (f?.name || '').replace(/^[A-Z]{6}\+/, '');
  const family = FAMILIES.find(([re]) => re.test(real))?.[1] || (style === 'serif' ? 'Times New Roman' : style === 'monospace' ? 'Courier New' : 'Arial');
  return { family, bold: !!f?.bold || /bold|black|heavy|semibold/i.test(real), italic: !!f?.italic || /ital|obli/i.test(real) };
}

async function readTexts(pg, vp) {
  const tc = await pg.getTextContent();
  const fonts = new Map(), items = [];
  for (const it of tc.items) {
    if (!it.str || !it.str.trim()) continue;
    const m = Util.transform(vp.transform, it.transform);
    const size = Math.hypot(m[2], m[3]) || 10;
    if (!fonts.has(it.fontName)) fonts.set(it.fontName, fontOf(pg, it.fontName, tc.styles[it.fontName]?.fontFamily));
    const horizontal = Math.abs(m[1]) < 0.1 * Math.hypot(m[0], m[1]);
    items.push({ txt: it.str, x: m[4], y: m[5], width: horizontal ? it.width : size, size, horizontal, ...fonts.get(it.fontName) });
  }
  return items;
}

const pdfObject = (pg, id) => new Promise((ok) => {
  const limit = setTimeout(() => ok(null), 5000);
  (id.startsWith('g_') ? pg.commonObjs : pg.objs).get(id, (o) => { clearTimeout(limit); ok(o); });
});

function paint(img) {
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
async function encodeImage(c) {
  const g = c.getContext('2d', { willReadFrequently: true });
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let transparent = false;
  for (let i = 3; i < d.length && !transparent; i += 4) transparent = d[i] < 250;
  const png = transparent || c.width * c.height < 40000;
  return { ext: png ? 'png' : 'jpeg', data: await canvasBytes(c, png ? 'image/png' : 'image/jpeg', 0.88) };
}

// Walks the drawing commands to learn where each image lands on the page.
async function readImages(pg, vp, hasText) {
  const ops = await pg.getOperatorList();
  const found = [], stack = [];
  let m = vp.transform;
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i], a = ops.argsArray[i];
    if (fn === OPS.save) stack.push(m);
    else if (fn === OPS.restore) m = stack.pop() || m;
    else if (fn === OPS.transform) m = Util.transform(m, a);
    else if (fn === OPS.paintFormXObjectBegin) { stack.push(m); if (a[0]) m = Util.transform(m, a[0]); }
    else if (fn === OPS.paintFormXObjectEnd) m = stack.pop() || m;
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
      const xs = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]], ys = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]];
      const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
      if (w < 8 || h < 8) continue;                                        // rules and dots
      if (hasText && w * h > 0.8 * vp.width * vp.height) continue;         // scan behind an OCR text layer
      const img = fn === OPS.paintImageXObject ? await pdfObject(pg, a[0]) : a[0];
      const c = img && paint(img);
      if (c) found.push({ x, y, w, h, ...(await encodeImage(c)) });
    }
  }
  return found;
}

// ---------- 2. items → lines → paragraphs ----------
function buildLines(items) {
  const lines = [];
  for (const it of [...items].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const l = lines[lines.length - 1];
    if (l && it.horizontal && l.horizontal && Math.abs(it.y - l.y) < 0.45 * Math.min(it.size, l.size)) { l.items.push(it); l.size = Math.max(l.size, it.size); }
    else lines.push({ y: it.y, size: it.size, horizontal: it.horizontal, items: [it] });
  }
  for (const l of lines) {
    l.items.sort((a, b) => a.x - b.x);
    l.runs = []; // pieces separated by a wide gap (table cells, columns)
    let end = null;
    for (const it of l.items) {
      const gap = end == null ? Infinity : it.x - end;
      if (gap > 1.8 * it.size) l.runs.push({ x: it.x, items: [it] });
      else {
        const tr = l.runs[l.runs.length - 1], prev = tr.items[tr.items.length - 1];
        const space = gap > 0.15 * it.size && !/\s$/.test(prev.txt) && !/^\s/.test(it.txt);
        tr.items.push(space ? { ...it, txt: ' ' + it.txt } : it);
      }
      end = Math.max(end ?? -Infinity, it.x + it.width);
      l.runs[l.runs.length - 1].end = end;
    }
    l.x = l.runs[0].x; l.end = end;
  }
  return lines;
}

// Two text columns: many lines share an empty vertical strip near the middle, and both
// sides are filled like running text (table cells are not).
function splitColumns(lines, width) {
  const pairs = lines.filter((l) => l.runs.length === 2 && l.runs[1].x > 0.4 * width && l.runs[1].x < 0.65 * width);
  if (pairs.length < 8 || pairs.length < 0.5 * lines.length) return [lines];
  const start = median(pairs.map((l) => l.runs[1].x)), margin = Math.min(...lines.map((l) => l.x));
  const full = pairs.filter((l) => Math.abs(l.runs[1].x - start) < 12 && l.runs[0].end - margin > 0.7 * (start - margin));
  if (full.length < 0.6 * pairs.length) return [lines];
  const blocks = [];
  let left = [], right = [];
  const close = () => { if (left.length) blocks.push(left); if (right.length) blocks.push(right); left = []; right = []; };
  const part = (l, trs) => ({ ...l, runs: trs, items: trs.flatMap((x) => x.items), x: trs[0].x, end: trs[trs.length - 1].end });
  for (const l of lines) {
    const a = l.runs.filter((x) => x.x < start - 12), b = l.runs.filter((x) => x.x >= start - 12);
    if (a.some((x) => x.end > start)) { close(); blocks.push([l]); continue; } // crosses both columns
    if (a.length) left.push(part(l, a));
    if (b.length) right.push(part(l, b));
  }
  close();
  return blocks;
}

const LIST_MARKER = /^\s*([•●▪◦‣–—\-*]\s|\(?\d{1,3}(\.\d+)*[.)]\s|\(?[a-zA-Z][.)]\s|[IVXLC]+\s[-–—]\s|(§|Art\.)\s)/;
const textOf = (l) => l.runs.map((x) => x.items.map((i) => i.txt).join('')).join('\t');
const allBold = (l) => l.items.every((i) => i.bold);

function buildParagraphs(lines, overall) {
  const left = Math.min(...lines.map((l) => l.x)), right = Math.max(...lines.map((l) => l.end));
  const width = Math.max(1, right - left), gaps = [];
  for (let i = 1; i < lines.length; i++) gaps.push((lines[i].y - lines[i - 1].y) / lines[i].size);
  const normal = Math.min(2.2, Math.max(1, median(gaps.filter((v) => v > 0.8 && v < 2.5)) || 1.2));
  const pars = [];
  for (const l of lines) {
    const p = pars[pars.length - 1], prev = p?.lines[p.lines.length - 1];
    let continues = false;
    if (prev && l.runs.length === 1 && prev.runs.length === 1 && l.horizontal && prev.horizontal) {
      const txt = textOf(l), word = txt.trim().split(/\s/)[0].length / Math.max(1, txt.length) * (l.end - l.x);
      continues = (l.y - prev.y) < (normal + 0.25) * l.size && Math.abs(l.size - prev.size) < 0.1 * l.size
        && allBold(l) === allBold(prev) && !LIST_MARKER.test(txt)
        && prev.end + word + 0.2 * l.size > right - 0.02 * width   // the next word would not have fit
        && l.x < (p.lines.length > 1 ? prev.x : Math.max(prev.x, left + 3 * l.size)) + 0.6 * l.size; // not a new first-line indent
    }
    if (continues) p.lines.push(l); else pars.push({ lines: [l] });
  }
  for (const p of pars) {
    const [l0, l1] = p.lines, n = p.lines.length;
    const x = Math.min(...p.lines.map((l) => l.x)), end = Math.max(...p.lines.map((l) => l.end));
    const leftEdge = overall.left, areaWidth = overall.right - overall.left;
    const centered = Math.abs((x + end) / 2 - (overall.left + overall.right) / 2) < 0.02 * areaWidth;
    p.align = 'left';
    if (n > 2 && p.lines.slice(0, -1).every((l) => end - l.end < 1.5)) p.align = 'both';
    else if (l0.runs.length === 1 && centered && x - leftEdge > 0.05 * areaWidth) p.align = 'center';
    else if (n === 1 && l0.runs.length === 1 && overall.right - end < 2 && x - leftEdge > 0.3 * areaWidth) p.align = 'right';
    p.indent = p.align === 'center' || p.align === 'right' ? 0 : l1 ? l1.x - leftEdge : l0.x - leftEdge;
    p.firstIndent = p.align !== 'center' && l1 ? l0.x - l1.x : 0;
    p.y = l0.y - l0.size; p.base = p.lines[n - 1].y + 0.25 * p.lines[n - 1].size;
    p.lineHeight = l1 ? (p.lines[n - 1].y - l0.y) / (n - 1) : 0;
    p.tabs = l0.runs.slice(1).map((tr) => tr.x - leftEdge);
  }
  return pars;
}

/** Page → { width, height, blocks, hasText }. Blocks are paragraphs or images, top to bottom. */
export async function readPage(pg) {
  const vp = pg.getViewport({ scale: 1 });
  await pg.getOperatorList(); // loads fonts and images
  const items = await readTexts(pg, vp);
  const hasText = items.length > 0;
  const images = await readImages(pg, vp, hasText);
  const page = { width: vp.width, height: vp.height, hasText, blocks: [] };
  if (hasText) {
    const lines = buildLines(items);
    const overall = { left: Math.min(...lines.map((l) => l.x)), right: Math.max(...lines.map((l) => l.end)) };
    Object.assign(page, overall, { top: Math.min(...lines.map((l) => l.y - l.size)) });
    for (const block of splitColumns(lines, vp.width)) {
      // The right column comes after the left one in Word, so it starts at the margin too.
      const x = Math.min(...block.map((l) => l.x)), isRight = block.length < lines.length && x > 0.4 * vp.width;
      page.blocks.push(...buildParagraphs(block, isRight ? { left: x, right: Math.max(...block.map((l) => l.end)) } : overall));
    }
  }
  // Each image goes before the first paragraph that starts below it.
  for (const im of images) {
    const i = page.blocks.findIndex((b) => b.y >= im.y);
    page.blocks.splice(i < 0 ? page.blocks.length : i, 0, { ...im, image: true, base: im.y + im.h });
    if (hasText) page.top = Math.min(page.top, im.y);
  }
  return page;
}

// ---------- 3. write the .docx ----------
const xml = (s) => s.replace(/[^\t\n\r\x20-퟿-�\u{10000}-\u{10FFFF}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tw = (pt) => Math.round(pt * 20);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
// Pronouns joined by a real hyphen ("disse-lhe"): the hyphen at the line end must stay.
const ENCLITIC = /^(me|te|se|lhe|lhes|nos|vos|o|a|os|as|lo|la|los|las|no|na)\b/i;

function runsXml(p) {
  const runs = []; // consecutive pieces with the same look are merged
  const push = (txt, i) => {
    const last = runs[runs.length - 1], halfPt = Math.round(i.size * 2);
    if (last && last.family === i.family && last.bold === i.bold && last.italic === i.italic && last.halfPt === halfPt) last.txt += txt;
    else runs.push({ txt, family: i.family, bold: i.bold, italic: i.italic, halfPt });
  };
  p.lines.forEach((l, k) => {
    l.runs.forEach((tr, j) => {
      if (j) push('\t', tr.items[0]);
      for (const i of tr.items) push(i.txt, i);
    });
    const next = p.lines[k + 1];
    if (!next) return;
    const last = runs[runs.length - 1], following = textOf(next).trimStart();
    last.txt = last.txt.trimEnd();
    if (/\p{L}-$/u.test(last.txt) && /^\p{Ll}/u.test(following)) { if (!ENCLITIC.test(following)) last.txt = last.txt.slice(0, -1); }
    else last.txt += ' ';
  });
  return runs.map((r) => `<w:r><w:rPr><w:rFonts w:ascii="${r.family}" w:hAnsi="${r.family}" w:cs="${r.family}"/>${r.bold ? '<w:b/>' : ''}${r.italic ? '<w:i/>' : ''}<w:sz w:val="${r.halfPt}"/><w:szCs w:val="${r.halfPt}"/></w:rPr>${r.txt.split('\t').map((s) => (s ? `<w:t xml:space="preserve">${xml(s)}</w:t>` : '')).join('<w:tab/>')}</w:r>`).join('');
}

function drawingXml(n, w, h) {
  const cx = Math.round(w * 12700), cy = Math.round(h * 12700);
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Imagem ${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="Imagem ${n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

export function buildDocx(pages) {
  // Consecutive pages of the same size share a section, hence the same margins.
  const sections = [];
  for (const p of pages) {
    const s = sections[sections.length - 1];
    if (s && Math.abs(s.width - p.width) < 1 && Math.abs(s.height - p.height) < 1) s.pages.push(p); else sections.push({ width: p.width, height: p.height, pages: [p] });
  }
  const media = [], body = [];
  sections.forEach((s, k) => {
    const withText = s.pages.filter((p) => p.hasText);
    const smallest = (f, pad) => (withText.length ? clamp(Math.min(...withText.map(f)), 14, 110) : pad);
    const mg = { left: smallest((p) => p.left, 36), right: smallest((p) => p.width - p.right, 36), top: smallest((p) => p.top, 36), base: 22 };
    const usable = { w: s.width - mg.left - mg.right, h: s.height - mg.top - mg.base - 4 };
    const ps = [];
    for (const p of s.pages) {
      let y = mg.top, first = true;
      const offset = p.hasText ? p.left - mg.left : 0;
      for (const b of p.blocks.length ? p.blocks : [{ empty: true, y, base: y }]) {
        const pageBreak = first && p !== s.pages[0] ? '<w:pageBreakBefore/>' : '';
        const before = clamp(b.y - y, 0, first ? 400 : 200);
        first = false;
        if (b.empty) ps.push([pageBreak, '']);
        else if (b.image) {
          const f = Math.min(1, usable.w / b.w, usable.h / b.h), n = media.push(b);
          const indent = clamp(b.x - mg.left, 0, usable.w - b.w * f);
          ps.push([`${pageBreak}<w:spacing w:before="${p.hasText ? tw(before) : 0}" w:after="0"/><w:ind w:left="${tw(indent)}"/>`, drawingXml(n, b.w * f, b.h * f)]);
        } else {
          const tabs = b.tabs.length ? `<w:tabs>${[...new Set(b.tabs.map((x) => tw(x + offset)))].map((x) => `<w:tab w:val="left" w:pos="${x}"/>`).join('')}</w:tabs>` : '';
          const line = b.lineHeight ? ` w:line="${tw(b.lineHeight)}" w:lineRule="atLeast"` : '';
          const indent = b.align === 'center' || b.align === 'right' ? 0 : Math.max(0, b.indent + offset), firstIndent = b.firstIndent;
          const ind = `<w:ind w:left="${tw(indent)}"${firstIndent > 1 ? ` w:firstLine="${tw(firstIndent)}"` : firstIndent < -1 ? ` w:hanging="${tw(Math.min(-firstIndent, indent))}"` : ''}/>`;
          ps.push([`${pageBreak}${tabs}<w:spacing w:before="${tw(before)}" w:after="0"${line}/>${ind}<w:jc w:val="${b.align}"/>`, runsXml(b)]);
        }
        y = Math.max(y, b.base);
      }
    }
    const sect = `<w:sectPr><w:pgSz w:w="${tw(s.width)}" w:h="${tw(s.height)}"${s.width > s.height ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${tw(mg.top)}" w:right="${tw(mg.right)}" w:bottom="${tw(mg.base)}" w:left="${tw(mg.left)}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
    const isLast = k === sections.length - 1;
    ps.forEach(([ppr, inner], i) => body.push(`<w:p><w:pPr>${ppr}${!isLast && i === ps.length - 1 ? sect : ''}</w:pPr>${inner}</w:p>`));
    if (isLast) body.push(sect);
  });

  const txt = (name, s) => ({ name, data: new TextEncoder().encode(XML_HEADER + s) });
  const OFFICE_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PACKAGE_NS = 'http://schemas.openxmlformats.org/package/2006';
  const WML = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  return buildZip([
    txt('[Content_Types].xml', `<Types xmlns="${PACKAGE_NS}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${WML}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${WML}.styles+xml"/></Types>`),
    txt('_rels/.rels', `<Relationships xmlns="${PACKAGE_NS}/relationships"><Relationship Id="rId1" Type="${OFFICE_NS}/officeDocument" Target="word/document.xml"/></Relationships>`),
    txt('word/document.xml', `<w:document ${NS}><w:body>${body.join('')}</w:body></w:document>`),
    txt('word/styles.xml', `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`),
    txt('word/_rels/document.xml.rels', `<Relationships xmlns="${PACKAGE_NS}/relationships"><Relationship Id="rId1" Type="${OFFICE_NS}/styles" Target="styles.xml"/>${media.map((m, i) => `<Relationship Id="img${i + 1}" Type="${OFFICE_NS}/image" Target="media/img${i + 1}.${m.ext}"/>`).join('')}</Relationships>`),
    ...media.map((m, i) => ({ name: `word/media/img${i + 1}.${m.ext}`, data: m.data })),
  ]);
}
