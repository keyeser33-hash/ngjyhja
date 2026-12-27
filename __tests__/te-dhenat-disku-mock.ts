// A stand-in for expo-file-system over a real temporary folder, for the tests where a file made by SQLite itself must be seen (not a test file).
/// <reference types="node" />
import * as nfs from 'fs';
import { createHash } from 'crypto';
import { tmpdir } from 'os';
import { dirname, join } from 'path';

export const disku = {
  rrenja: '',
  /** Free bytes the phone reports. */
  lire: 1e12 as number,
  /** Set to make copies or writes fail; `pritje` holds every digest back. */
  gabimKopje: null as Error | null,
  gabimShkrimi: null as Error | null,
  pritje: null as Promise<void> | null,
  shkrime: 0,
  i_ri() { this.rrenja = nfs.mkdtempSync(join(tmpdir(), 'ngjyhja-disku-')); nfs.mkdirSync(join(this.rrenja, 'doc')); nfs.mkdirSync(join(this.rrenja, 'cache')); this.lire = 1e12; this.gabimKopje = null; this.gabimShkrimi = null; this.pritje = null; this.shkrime = 0; },
  pastro() { if (this.rrenja) nfs.rmSync(this.rrenja, { recursive: true, force: true }); },
  shtegu(...p: string[]) { return join(this.rrenja, ...p); },
};

export function modulIDiskut(): Record<string, unknown> {
  const rruga = (a: unknown, ...b: string[]): string => join((typeof a === 'string' ? a : (a as { uri: string }).uri).replace(/^file:\/\//, ''), ...b);
  class File {
    uri: string;
    constructor(a: unknown, ...b: string[]) { this.uri = `file://${rruga(a, ...b)}`; }
    private get p() { return this.uri.slice(7); }
    get exists() { return nfs.existsSync(this.p); }
    get size() { return this.exists ? nfs.statSync(this.p).size : 0; }
    get lastModified() { return this.exists ? nfs.statSync(this.p).mtimeMs : null; }
    delete() { nfs.rmSync(this.p); }
    async copy(d: File) { if (disku.gabimKopje) { nfs.writeFileSync(d.p, 'gjysma'); throw disku.gabimKopje; } nfs.copyFileSync(this.p, d.p); }
    async move(d: File) { if (disku.gabimKopje) throw disku.gabimKopje; nfs.renameSync(this.p, d.p); this.uri = d.uri; }
    async digest() { if (disku.pritje) await disku.pritje; return createHash('sha256').update(nfs.readFileSync(this.p)).digest('hex'); }
    open() {
      const b = new Uint8Array(nfs.readFileSync(this.p));
      return { offset: 0, size: b.length, async readBytes(n: number) { const r = b.slice(this.offset, this.offset + n); this.offset += r.length; return r; }, close: () => undefined };
    }
    async base64() { return nfs.readFileSync(this.p).toString('base64'); }
    async bytes() { return new Uint8Array(nfs.readFileSync(this.p)); }
    textSync() { return nfs.readFileSync(this.p, 'utf8'); }
    writeSync(t: string | Uint8Array) { if (disku.gabimShkrimi) throw disku.gabimShkrimi; disku.shkrime++; nfs.mkdirSync(dirname(this.p), { recursive: true }); nfs.writeFileSync(this.p, t); }
    async write(t: string | Uint8Array) { this.writeSync(t); }
  }
  class Directory {
    uri: string;
    constructor(a: unknown, ...b: string[]) { this.uri = `file://${rruga(a, ...b)}`; }
    get exists() { return nfs.existsSync(this.uri.slice(7)); }
    create() { nfs.mkdirSync(this.uri.slice(7), { recursive: true }); }
    list() { return nfs.readdirSync(this.uri.slice(7)).map((e) => new File(this.uri, e)); }
  }
  const Paths = {
    get document() { return { uri: `file://${disku.shtegu('doc')}` }; },
    get cache() { return { uri: `file://${disku.shtegu('cache')}` }; },
    get availableDiskSpace() { return disku.lire; },
  };
  return { File, Directory, Paths, FileMode: { ReadOnly: 'r' } };
}
