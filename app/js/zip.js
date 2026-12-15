// Gerador de ZIP mínimo (método "store", sem compressão) — sem dependências.
// Os arquivos (PNG/JPEG) já são comprimidos, então não há perda de tamanho relevante.

const TABELA = (() => {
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
  for (let i = 0; i < buf.length; i++) c = TABELA[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** arquivos: [{ nome: string, dados: Uint8Array }] -> Uint8Array (ZIP) */
export function montarZip(arquivos) {
  const enc = new TextEncoder();
  const partes = [];
  const central = [];
  let deslocamento = 0;

  for (const a of arquivos) {
    const nome = enc.encode(a.nome);
    const crc = crc32(a.dados);
    const tam = a.dados.length;

    const local = new Uint8Array(30 + nome.length);
    const dv = new DataView(local.buffer);
    dv.setUint32(0, 0x04034b50, true);   // assinatura local
    dv.setUint16(4, 20, true);           // versão necessária
    dv.setUint16(6, 0, true);            // flags
    dv.setUint16(8, 0, true);            // método: store
    dv.setUint16(10, 0, true);           // hora
    dv.setUint16(12, 0x21, true);        // data: 1980-01-01, a menor válida
    dv.setUint32(14, crc, true);
    dv.setUint32(18, tam, true);         // tamanho comprimido
    dv.setUint32(22, tam, true);         // tamanho original
    dv.setUint16(26, nome.length, true);
    dv.setUint16(28, 0, true);           // extra
    local.set(nome, 30);
    partes.push(local, a.dados);

    const cen = new Uint8Array(46 + nome.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);   // assinatura central
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x21, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, tam, true);
    cv.setUint32(24, tam, true);
    cv.setUint16(28, nome.length, true);
    cv.setUint32(42, deslocamento, true);
    cen.set(nome, 46);
    central.push(cen);

    deslocamento += local.length + tam;
  }

  const tamCentral = central.reduce((s, c) => s + c.length, 0);
  const fim = new Uint8Array(22);
  const fv = new DataView(fim.buffer);
  fv.setUint32(0, 0x06054b50, true);
  fv.setUint16(8, arquivos.length, true);
  fv.setUint16(10, arquivos.length, true);
  fv.setUint32(12, tamCentral, true);
  fv.setUint32(16, deslocamento, true);

  const total = deslocamento + tamCentral + 22;
  const saida = new Uint8Array(total);
  let p = 0;
  for (const parte of [...partes, ...central, fim]) { saida.set(parte, p); p += parte.length; }
  return saida;
}
