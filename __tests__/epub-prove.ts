// Small ZIP and EPUB files made in memory for the tests (not a test file).
/// <reference types="node" />
import { deflateRawSync, type ZlibOptions } from 'zlib';

export interface PjesaEZip { emri: string; bajtat: Uint8Array | string; paNgjeshje?: boolean; zlib?: ZlibOptions; }
export function bejZip(pjeset: readonly PjesaEZip[], koment = ''): Uint8Array {
  const trupi: Buffer[] = [], lista: Buffer[] = [];
  let ku = 0;
  for (const p of pjeset) {
    const plote = Buffer.from(p.bajtat as Uint8Array), emri = Buffer.from(p.emri, 'utf8');
    const te = p.paNgjeshje ? plote : deflateRawSync(plote, p.zlib);
    const menyra = p.paNgjeshje ? 0 : 8;
    const koka = Buffer.alloc(30);
    koka.writeUInt32LE(0x04034b50, 0); koka.writeUInt16LE(20, 4); koka.writeUInt16LE(menyra, 8);
    koka.writeUInt32LE(te.length, 18); koka.writeUInt32LE(plote.length, 22); koka.writeUInt16LE(emri.length, 26);
    const r = Buffer.alloc(46);
    r.writeUInt32LE(0x02014b50, 0); r.writeUInt16LE(menyra, 10); r.writeUInt32LE(te.length, 20); r.writeUInt32LE(plote.length, 24);
    r.writeUInt16LE(emri.length, 28); r.writeUInt32LE(ku, 42);
    trupi.push(koka, emri, te); lista.push(r, emri);
    ku += 30 + emri.length + te.length;
  }
  const l = Buffer.concat(lista), f = Buffer.alloc(22), k = Buffer.from(koment, 'latin1');
  f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(pjeset.length, 8); f.writeUInt16LE(pjeset.length, 10);
  f.writeUInt32LE(l.length, 12); f.writeUInt32LE(ku, 16); f.writeUInt16LE(k.length, 20);
  return new Uint8Array(Buffer.concat([...trupi, l, f, k]));
}

export const KONTEJNERI = (shtegu = 'OEBPS/content.opf') => `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="${shtegu}" media-type="application/oebps-package+xml"/></rootfiles></container>`;
export const PAKETA = (meta: string) => `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">${meta}</metadata><manifest/><spine/></package>`;
/** An EPUB that says only this about itself. `kripe` makes two books with the same name different files. */
export function bejEpub(meta: string, kripe = ''): Uint8Array {
  return bejZip([
    { emri: 'mimetype', bajtat: 'application/epub+zip', paNgjeshje: true },
    { emri: 'META-INF/container.xml', bajtat: KONTEJNERI() },
    { emri: 'OEBPS/content.opf', bajtat: PAKETA(meta) },
    { emri: 'OEBPS/k1.xhtml', bajtat: `<html><body><p>Fjalia e parë.${kripe}</p></body></html>` },
  ]);
}
export const emri = (titulli: string, autori?: string) => `<dc:title>${titulli}</dc:title>${autori === undefined ? '' : `<dc:creator>${autori}</dc:creator>`}`;
