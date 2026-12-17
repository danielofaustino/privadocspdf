// What a PDF carries that its pages do not show. Every tool that changes a PDF saves it
// through here. What no page uses any more is always left out; what may be there on purpose
// (author, attachments, hidden comments) stays, and the person is told and may remove it.
import { PDFLib, el, download, baseName } from './core.js';
import { t, registerStrings } from './i18n.js';

const { PDFName, PDFDict, PDFArray, PDFRef, PDFStream, PDFRawStream, PDFString, PDFHexString, PDFInvalidObject, PDFCatalog, PDFPageTree, PDFPageLeaf, decodePDFRawStream } = PDFLib;
const N = (s) => PDFName.of(s);
const dictOf = (o) => (o instanceof PDFStream ? o.dict : o instanceof PDFDict ? o : null);
const valuesOf = (o) => (o instanceof PDFArray ? o.asArray() : dictOf(o)?.values() ?? []);
/** Follows a path of keys. Damaged or unexpected values count as missing. */
const at = (from, ...path) => path.reduce((o, key) => dictOf(o)?.lookup(N(key)), from);
const isText = (o) => o instanceof PDFString || o instanceof PDFHexString;
const textOf = (o) => { try { return isText(o) ? o.decodeText().trim() : ''; } catch { return ''; } };
const itemsOf = (array) => (array instanceof PDFArray ? array.asArray().map((ref, i) => [ref, array.lookup(i)]) : []);

// ---------- Always ----------
/** Leaves out the old content other editors keep in the file, without any visible change. */
function tidy(doc) {
  const { context } = doc, { trailerInfo } = context;
  const pages = new Set(doc.getPages().map((p) => p.node));
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    const dict = dictOf(obj);
    if (!dict) continue;
    // A page that was deleted, but that a link or a bookmark still knows.
    if (dict.get(N('Type')) === N('Page') && !pages.has(dict)) { context.delete(ref); continue; }
    dict.delete(N('PieceInfo')); // private data of the program that made it
    if (pages.has(dict)) dict.delete(N('Thumb')); // a picture of the page as it was before
  }
  const used = new Set(), todo = [trailerInfo.Root, trailerInfo.Info, trailerInfo.ID];
  while (todo.length) {
    let obj = todo.pop();
    if (obj instanceof PDFRef) { if (used.has(obj)) continue; used.add(obj); obj = context.lookup(obj); }
    for (const value of valuesOf(obj)) if (value instanceof PDFRef || value instanceof PDFArray || value instanceof PDFDict) todo.push(value);
  }
  for (const [ref] of context.enumerateIndirectObjects()) if (!used.has(ref)) context.delete(ref);
}
export async function save(doc) {
  await doc.flush(); // the fonts and images just added become part of the file
  tidy(doc);
  return doc.save();
}

// ---------- Told to the person ----------
const annotationsOf = (doc) => doc.getPages().flatMap((page) => itemsOf(page.node.lookup(N('Annots'))).map(([ref, dict]) => ({ page, ref, dict })).filter((a) => a.dict instanceof PDFDict));
const isType = (dict, ...types) => types.some((type) => dict.lookup(N('Subtype')) === N(type));
const HIDDEN = 2 | 32; // never shown, or shown only when printed
const isHidden = (dict) => !!((dict.lookup(N('F'))?.asNumber?.() ?? 0) & HIDDEN);
function hasValue(dict) {
  for (let d = dict, i = 0; d instanceof PDFDict && i < 20; d = d.lookup(N('Parent')), i++) {
    if (d.has(N('V'))) { const v = d.lookup(N('V')); return isText(v) ? !!textOf(v) : v instanceof PDFStream; }
  }
  return false;
}
const isHiddenNote = ({ dict }) => isHidden(dict) && !isType(dict, 'Widget', 'Popup');
const isHiddenField = ({ dict }) => isHidden(dict) && isType(dict, 'Widget') && hasValue(dict);
const isFile = ({ dict }) => isType(dict, 'FileAttachment');
const isScript = (action) => at(action, 'S') === N('JavaScript');

/** The text of the XMP record, where programs also write the author and the PDF standard. */
function xmlOf(stream) {
  try { return stream instanceof PDFRawStream ? new TextDecoder().decode(decodePDFRawStream(stream).decode()) : ''; } catch { return ''; }
}
function countNames(node, seen = new Set()) {
  if (!(node instanceof PDFDict) || seen.has(node)) return 0;
  seen.add(node);
  const own = node.lookup(N('Names'));
  return (own instanceof PDFArray ? Math.floor(own.size() / 2) : 0) + itemsOf(node.lookup(N('Kids'))).reduce((n, [, kid]) => n + countNames(kid, seen), 0);
}
const NOBODY = /^\W*(anonymous|unknown|user|admin)?\W*$/i; // what programs write when they do not know
function authorOf(doc) {
  const { context, catalog } = doc;
  const author = textOf(at(context.lookup(context.trailerInfo.Info), 'Author'));
  if (!NOBODY.test(author)) return author;
  return (/<dc:creator>([\s\S]*?)<\/dc:creator>/.exec(xmlOf(catalog.lookup(N('Metadata'))))?.[1] ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
function inspect(doc) {
  const { catalog } = doc, notes = annotationsOf(doc), off = at(catalog, 'OCProperties', 'D', 'OFF');
  const attached = catalog.lookup(N('AF'));
  return {
    author: ((name) => (NOBODY.test(name) ? '' : name))(authorOf(doc)),
    files: (countNames(at(catalog, 'Names', 'EmbeddedFiles')) || (attached instanceof PDFArray ? attached.size() : 0)) + notes.filter(isFile).length,
    notes: notes.filter(isHiddenNote).length,
    fields: notes.filter(isHiddenField).length,
    script: at(catalog, 'Names', 'JavaScript') || isScript(catalog.lookup(N('OpenAction'))) ? 1 : 0,
    layers: (off instanceof PDFArray && off.size() > 0) || at(catalog, 'OCProperties', 'D', 'BaseState') === N('OFF') ? 1 : 0,
  };
}

/** Removes annotations from the pages and, when they are form fields, from the form. */
function removeAnnotations(doc, test) {
  const gone = new Set();
  for (const page of doc.getPages()) {
    const list = itemsOf(page.node.lookup(N('Annots')));
    const keep = list.filter(([ref, dict]) => {
      const out = dict instanceof PDFDict && (test({ page, ref, dict }) || (isType(dict, 'Popup') && gone.has(dict.lookup(N('Parent')))));
      if (out) gone.add(dict);
      return !out;
    });
    if (keep.length < list.length) page.node.set(N('Annots'), doc.context.obj(keep.map(([ref]) => ref)));
  }
  const prune = (parent, key, seen) => {
    const list = itemsOf(parent.lookup(N(key)));
    const keep = list.filter(([, field]) => {
      if (!(field instanceof PDFDict) || seen.has(field)) return true;
      seen.add(field);
      return !gone.has(field) && (!field.has(N('Kids')) || prune(field, 'Kids', seen) > 0);
    });
    if (keep.length < list.length) parent.set(N(key), doc.context.obj(keep.map(([ref]) => ref)));
    return keep.length;
  };
  const form = doc.catalog.lookup(N('AcroForm'));
  if (gone.size && form instanceof PDFDict) prune(form, 'Fields', new Set());
  return gone.size;
}
export const removeHiddenFields = (doc) => removeAnnotations(doc, isHiddenField);

function clean(doc) {
  const { context, catalog } = doc;
  delete context.trailerInfo.Info;
  const names = catalog.lookup(N('Names'));
  if (names instanceof PDFDict) for (const key of ['EmbeddedFiles', 'JavaScript']) names.delete(N(key));
  if (isScript(catalog.lookup(N('OpenAction')))) catalog.delete(N('OpenAction'));
  removeAnnotations(doc, (a) => isHiddenNote(a) || isHiddenField(a) || isFile(a));
  // Pages and images have records of their own: who made them, when and with what.
  for (const [, obj] of context.enumerateIndirectObjects()) for (const key of ['Metadata', 'AF']) dictOf(obj)?.delete(N(key));
}

/**
 * Tells what goes along in the files just saved, with a button to save them without it.
 * `write(docs)` returns the content to download again.
 */
export function tell(res, docs, { name, url, type, write }) {
  const found = docs.map(inspect), sum = (key) => found.reduce((n, f) => n + f[key], 0);
  const count = (key) => { const n = sum(key); return n && t(`hidden.${key}${n === 1 ? '1' : ''}`, { n }); };
  const author = found.find((f) => f.author)?.author;
  const list = [author && t('hidden.author', { name: author.length > 60 ? author.slice(0, 60) + '…' : author }), count('files'), count('notes'), count('fields'), sum('script') && t('hidden.script')].filter(Boolean);
  const layers = sum('layers') > 0;
  if (!list.length && !layers) return;
  const btn = list.length > 0 && el('button', { type: 'button', class: 'btn ghost', text: t('hidden.action'), onclick: async () => {
    btn.disabled = true;
    try {
      docs.forEach(clean);
      const ext = /\.\w+$/.exec(name)[0], newName = `${baseName(name)}_${t('hidden.suffix')}${ext}`;
      const bytes = await write(docs);
      note.remove(); res.remove(url);
      res.success(newName, download(bytes, newName, type));
      res.info(t('hidden.done', { suffix: `_${t('hidden.suffix')}${ext}` }));
    } catch (e) { console.error(e); res.error(e.message || String(e)); btn.disabled = false; }
  } });
  const text = [list.length && t('hidden.lead', { list: list.join(', ') }), layers && t('hidden.layers')].filter(Boolean).join(' ');
  const note = res.info(text, btn);
}
/** Saves, downloads and tells. `finish` changes the bytes before the download (password). */
export async function deliver(res, doc, name, finish = (bytes) => bytes) {
  const write = async () => finish(await save(doc));
  const url = download(await write(), name);
  res.success(name, url);
  tell(res, [doc], { name, url, write });
}

// ---------- Before a password ----------
/**
 * The encryption library only covers streams, and packs the loose objects into them. It
 * leaves out the catalog, the pages and the description of each stream, so a link or a
 * comment written there could be read without the password. Their texts move to objects of
 * their own, which are packed. Returns what stops being true of the file:
 * - signed: a digital signature is never encrypted, shows who signed, and is no longer
 *   valid in a new file, so it is taken out.
 * - archive: PDF/A forbids passwords, so the file stops saying it is one.
 */
export function readyToEncrypt(doc) {
  const { context, catalog } = doc, all = () => context.enumerateIndirectObjects();
  for (const [ref, obj] of all()) if (obj instanceof PDFInvalidObject) context.delete(ref);

  const isSignature = (o) => o instanceof PDFDict && o.has(N('ByteRange')) && o.has(N('Contents'));
  let signed = false;
  for (const [, obj] of all()) if (isSignature(dictOf(obj)?.lookup(N('V')))) { dictOf(obj).delete(N('V')); signed = true; }
  if (signed) { catalog.delete(N('Perms')); catalog.delete(N('DSS')); at(catalog, 'AcroForm')?.delete(N('SigFlags')); }
  for (const [ref, obj] of all()) if (isSignature(obj)) context.delete(ref);

  let archive = false;
  const xmp = catalog.lookup(N('Metadata')), xml = xmlOf(xmp);
  if (/pdfaid:part/.test(xml)) {
    archive = true;
    const text = xml.replace(/<(pdfaid:\w+)>[\s\S]*?<\/\1>/g, '').replace(/\spdfaid:\w+\s*=\s*("[^"]*"|'[^']*')/g, '');
    catalog.set(N('Metadata'), context.register(context.flateStream(new TextEncoder().encode(text), { Type: 'Metadata', Subtype: 'XML' })));
    tidy(doc); // without the old record
  }

  // Objects of a later "generation" are not packed either: they get a new number.
  const renamed = new Map();
  for (const [ref, obj] of all()) if (ref.generationNumber) { const to = context.nextRef(); renamed.set(ref, to); context.assign(to, obj); context.delete(ref); }
  if (renamed.size) {
    const { trailerInfo } = context;
    for (const key of ['Root', 'Info', 'ID']) if (renamed.has(trailerInfo[key])) trailerInfo[key] = renamed.get(trailerInfo[key]);
    const todo = all().map(([, obj]) => obj), seen = new Set();
    while (todo.length) {
      const obj = todo.pop();
      if (seen.has(obj)) continue;
      seen.add(obj);
      const entries = obj instanceof PDFArray ? obj.asArray().map((v, i) => [i, v]) : dictOf(obj)?.entries() ?? [];
      for (const [key, value] of entries) {
        if (renamed.has(value)) (dictOf(obj) ?? obj).set(key, renamed.get(value)); else if (value instanceof PDFArray || value instanceof PDFDict) todo.push(value);
      }
    }
  }

  const hasText = (o) => isText(o) || ((o instanceof PDFArray || o instanceof PDFDict) && valuesOf(o).some(hasText));
  for (const [, obj] of all()) {
    if (!(obj instanceof PDFStream || obj instanceof PDFCatalog || obj instanceof PDFPageTree || obj instanceof PDFPageLeaf)) continue;
    const dict = dictOf(obj);
    for (const [key, value] of dict.entries()) if (hasText(value)) dict.set(key, context.register(value));
  }
  return { signed, archive };
}

registerStrings({
  pt: {
    'hidden.lead': 'Este PDF também leva, sem mostrar nas páginas: {list}.', 'hidden.action': 'Salvar sem esses dados', 'hidden.suffix': 'limpo',
    'hidden.author': 'autor ({name})', 'hidden.files1': '1 anexo', 'hidden.files': '{n} anexos', 'hidden.notes1': '1 comentário oculto', 'hidden.notes': '{n} comentários ocultos',
    'hidden.fields1': '1 campo oculto preenchido', 'hidden.fields': '{n} campos ocultos preenchidos', 'hidden.script': 'código automático (JavaScript)',
    'hidden.layers': 'Há camadas ocultas, que não dá para tirar aqui: retire no programa em que o PDF foi feito.',
    'hidden.done': 'Use o arquivo terminado em “{suffix}”. O salvo antes ainda tem esses dados.',
  },
  en: {
    'hidden.lead': 'This PDF also carries, without showing it on the pages: {list}.', 'hidden.action': 'Save without this data', 'hidden.suffix': 'clean',
    'hidden.author': 'author ({name})', 'hidden.files1': '1 attachment', 'hidden.files': '{n} attachments', 'hidden.notes1': '1 hidden comment', 'hidden.notes': '{n} hidden comments',
    'hidden.fields1': '1 hidden field with data', 'hidden.fields': '{n} hidden fields with data', 'hidden.script': 'automatic code (JavaScript)',
    'hidden.layers': 'It has hidden layers, which cannot be removed here: remove them in the program that made the PDF.',
    'hidden.done': 'Use the file ending in “{suffix}”. The one saved before still has this data.',
  },
  es: {
    'hidden.lead': 'Este PDF también lleva, sin mostrarlo en las páginas: {list}.', 'hidden.action': 'Guardar sin esos datos', 'hidden.suffix': 'limpio',
    'hidden.author': 'autor ({name})', 'hidden.files1': '1 archivo adjunto', 'hidden.files': '{n} archivos adjuntos', 'hidden.notes1': '1 comentario oculto', 'hidden.notes': '{n} comentarios ocultos',
    'hidden.fields1': '1 campo oculto con datos', 'hidden.fields': '{n} campos ocultos con datos', 'hidden.script': 'código automático (JavaScript)',
    'hidden.layers': 'Tiene capas ocultas, que no se pueden quitar aquí: quítalas en el programa con el que se hizo el PDF.',
    'hidden.done': 'Usa el archivo terminado en “{suffix}”. El guardado antes todavía tiene esos datos.',
  },
});
