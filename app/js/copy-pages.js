// Copies some pages of a PDF, and nothing from the pages left behind.
//
// pdf-lib copies everything a page refers to. A link to page 2 brings the whole of page 2
// along, invisible but readable by whoever opens the file with the right program. The same
// goes for form fields and for image lists shared by every page. Use this whenever the
// result must not contain some of the pages: redact, delete, extract, split. Merge uses it
// too, since it also keeps hidden layers hidden.
import { PDFLib } from './core.js';

const { PDFName, PDFDict, PDFArray, PDFRef, PDFNull, PDFRawStream, decodePDFRawStream } = PDFLib;
const name = (text) => PDFName.of(text);
const STRUCTURE = ['Page', 'Pages', 'Catalog', 'StructTreeRoot', 'StructElem'].map(name);
const INHERITED = ['Resources', 'MediaBox', 'CropBox', 'Rotate'].map(name);

const structures = new WeakMap(); // document → its page and structure objects
function structureOf(src) {
  if (!structures.has(src)) {
    const list = src.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFDict && STRUCTURE.includes(o.lookup(name('Type'))));
    for (const p of src.getPages()) if (!list.some(([ref]) => ref === p.ref)) list.push([p.ref, p.node]); // a page without its type
    structures.set(src, list);
  }
  return structures.get(src);
}

export async function copyPages(out, src, indices) {
  const ctx = src.context, pages = src.getPages(), chosen = new Set(indices.map((i) => pages[i].ref));
  const undo = [];
  const hide = (ref, object) => { undo.push(() => ctx.assign(ref, object)); ctx.assign(ref, PDFNull); };
  for (const i of indices) prepare(pages[i].node);
  trimFields(indices.map((i) => pages[i].node), undo);
  for (const p of pages) if (!chosen.has(p.ref)) for (const ref of annotations(p.node)) if (ref instanceof PDFRef && ctx.lookup(ref)) hide(ref, ctx.lookup(ref));
  for (const [ref, object] of structureOf(src)) if (!chosen.has(ref)) hide(ref, object);
  markLayers(src, undo);
  try {
    const copies = await out.copyPages(src, indices);
    keepLayers(out);
    return copies;
  } finally { undo.reverse().forEach((fn) => fn()); }
}

// Which layers are off is written in the catalog, not in the pages. Without it, what was
// hidden would show in the copy. Each layer carries its state along, in a mark of ours.
const MARK = name('PrivaDocLayer');
const list = (dict, key) => { const a = dict?.lookup(name(key)); return a instanceof PDFArray ? a.asArray() : []; };
const dictAt = (dict, key) => { const d = dict?.lookup(name(key)); return d instanceof PDFDict ? d : undefined; };
function markLayers(src, undo) {
  const all = dictAt(src.catalog, 'OCProperties'), state = dictAt(all, 'D');
  const off = new Set(list(state, 'OFF')), on = new Set(list(state, 'ON')), startsOff = state?.lookup(name('BaseState')) === name('OFF');
  for (const ref of list(all, 'OCGs')) {
    const layer = src.context.lookup(ref);
    if (!(layer instanceof PDFDict)) continue;
    layer.set(MARK, name(off.has(ref) || (startsOff && !on.has(ref)) ? 'OFF' : 'ON'));
    undo.push(() => layer.delete(MARK));
  }
}
function keepLayers(out) {
  const { context, catalog } = out;
  const marked = context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFDict && o.has(MARK));
  if (!marked.length) return;
  const old = dictAt(catalog, 'OCProperties'), layers = list(old, 'OCGs'), off = list(dictAt(old, 'D'), 'OFF');
  for (const [ref, layer] of marked) {
    layers.push(ref);
    if (layer.get(MARK) === name('OFF')) off.push(ref);
    layer.delete(MARK);
  }
  catalog.set(name('OCProperties'), context.obj({ OCGs: layers, D: { Order: layers, OFF: off } }));
}

const annotations = (node) => { const list = node.lookup(name('Annots')); return list instanceof PDFArray ? list.asArray() : []; };

// What the page takes from its parents is written on it, since the parents are hidden.
function prepare(node) {
  for (const key of INHERITED) {
    const value = node.getInheritableAttribute(key);
    if (value && !node.get(key)) node.set(key, value);
  }
  try { dropUnusedImages(node); } catch (e) { console.warn('Images not checked', e); }
}

// Some programs give every page one list with the images of the whole document.
function dropUnusedImages(node) {
  const resources = node.lookup(name('Resources')), images = resources?.lookup(name('XObject'));
  if (!(images instanceof PDFDict)) return;
  const used = new Set(), contents = node.lookup(name('Contents'));
  const read = (stream) => {
    if (!(stream instanceof PDFRawStream)) throw new Error('Unknown stream');
    const bytes = decodePDFRawStream(stream).decode();
    let text = ''; // byte by byte, the way pdf-lib reads the names
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    for (const [, word] of text.matchAll(/\/([^\s/<>[\](){}%]+)/g)) {
      const key = name(word);
      if (used.has(key)) continue;
      used.add(key);
      const object = images.lookup(key); // a drawing without its own list uses the one of the page
      if (object?.dict?.lookup(name('Subtype')) === name('Form') && !object.dict.has(name('Resources'))) read(object);
    }
  };
  if (contents instanceof PDFArray) contents.asArray().forEach((_, i) => read(contents.lookup(i))); else if (contents) read(contents);
  const unused = images.keys().filter((key) => !used.has(key));
  if (!unused.length) return;
  const ownImages = images.clone(), own = resources.clone();
  unused.forEach((key) => ownImages.delete(key));
  own.set(name('XObject'), ownImages);
  node.set(name('Resources'), own);
}

// A field knows its whole form, values included. Only the branches of these pages stay.
function trimFields(nodes, undo) {
  const keep = new Set(), parents = new Set();
  for (const node of nodes) {
    for (const item of annotations(node)) {
      let ref = item, field = node.context.lookup(item);
      while (field instanceof PDFDict && !keep.has(ref)) {
        keep.add(ref);
        ref = field.get(name('Parent')); field = field.lookup(name('Parent'));
        if (field instanceof PDFDict) parents.add(field);
      }
    }
  }
  for (const field of parents) {
    const kids = field.lookup(name('Kids'));
    if (!(kids instanceof PDFArray)) continue;
    const original = field.get(name('Kids'));
    undo.push(() => field.set(name('Kids'), original));
    field.set(name('Kids'), field.context.obj(kids.asArray().filter((ref) => keep.has(ref))));
  }
}
