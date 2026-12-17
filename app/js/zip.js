// Minimal ZIP writer ("store" method, no compression), with no dependencies.
// The files (PNG/JPEG) are already compressed, so the size difference does not matter.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** files: [{ name: string, data: Uint8Array }] -> Uint8Array (ZIP) */
export function buildZip(files) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;

  for (const a of files) {
    const name = enc.encode(a.name);
    const crc = crc32(a.data);
    const size = a.data.length;

    const local = new Uint8Array(30 + name.length);
    const dv = new DataView(local.buffer);
    dv.setUint32(0, 0x04034b50, true);   // local signature
    dv.setUint16(4, 20, true);           // version needed
    dv.setUint16(6, 0, true);            // flags
    dv.setUint16(8, 0, true);            // method: store
    dv.setUint16(10, 0, true);           // time
    dv.setUint16(12, 0x21, true);        // date: 1980-01-01, the earliest valid one
    dv.setUint32(14, crc, true);
    dv.setUint32(18, size, true);         // compressed size
    dv.setUint32(22, size, true);         // original size
    dv.setUint16(26, name.length, true);
    dv.setUint16(28, 0, true);           // extra
    local.set(name, 30);
    parts.push(local, a.data);

    const centralEntry = new Uint8Array(46 + name.length);
    const cv = new DataView(centralEntry.buffer);
    cv.setUint32(0, 0x02014b50, true);   // central signature
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x21, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    centralEntry.set(name, 46);
    central.push(centralEntry);

    offset += local.length + size;
  }

  const centralSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const fv = new DataView(end.buffer);
  fv.setUint32(0, 0x06054b50, true);
  fv.setUint16(8, files.length, true);
  fv.setUint16(10, files.length, true);
  fv.setUint32(12, centralSize, true);
  fv.setUint32(16, offset, true);

  const total = offset + centralSize + 22;
  const output = new Uint8Array(total);
  let p = 0;
  for (const part of [...parts, ...central, end]) { output.set(part, p); p += part.length; }
  return output;
}
