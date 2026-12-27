// Version 1.9.0, shared by te-dhenat-titujt.test.ts (phone, real SQLite) and te-dhenat-titujt-depo-web.test.ts (IndexedDB): the book's own title
// (rule 125) and a file that another app opens with Ngjyhja (rule 123). (Not a test file: jest's testMatch wants `.test.ts`.)
/// <reference types="node" />
import type { Depo, SkedarIZgjedhur } from '../src/kontrata/depo';
import { gabimi, klono, TANI } from './te-dhenat-faza7-pjesa';
import { bejEpub, bejZip, emri } from './epub-prove';

export interface NdertuesiITitujve {
  hap(): Promise<Depo>;
  /** Opens the store that was opened last once more, as after a restart. */
  rihap(): Promise<Depo>;
  skedar(b: Uint8Array, emri: string): SkedarIZgjedhur;
  /** What an older version left behind: the name of the file as the title, no author, no mark, added before 1.9.0. */
  siMeParePerpara(id: string, titulli: string): Promise<void>;
  skedaretERuajtur(): Promise<number>;
}
const tekst = (s: string) => new Uint8Array(Buffer.from(s, 'utf8'));
const PDF = (s = '') => tekst(`%PDF-1.4\n${s}${' '.repeat(80)}`);

export function suiteETitujve(kush: string, n: NdertuesiITitujve): void {
  const titujt = async (d: Depo) => (await d.listoLibrat()).map((x) => [x.liber.titulli, x.liber.autori]).sort();

  describe(`${kush}: titulli i vërtetë`, () => {
    let depo: Depo;
    beforeEach(async () => { depo = await n.hap(); jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
    afterEach(() => { jest.restoreAllMocks(); });

    test('an added EPUB takes the title and the author it carries; without them, and for a PDF, the name of the file', async () => {
      const a = await depo.shtoLiber(n.skedar(bejEpub(emri('Meditime', 'Mark Aureli')), 'marcus-aurelius_meditations (z-lib.org).epub'));
      expect(a).toMatchObject({ titulli: 'Meditime', autori: 'Mark Aureli', lloji: 'epub', burimi: null });
      expect(await depo.shtoLiber(n.skedar(bejEpub(emri('', 'Vetëm Autori')), 'Libri_im.epub'))).toMatchObject({ titulli: 'Libri im', autori: 'Vetëm Autori' });
      expect(await depo.shtoLiber(n.skedar(PDF(), 'raport-2026.pdf'))).toMatchObject({ titulli: 'raport 2026', autori: null, lloji: 'pdf' });
      await expect(depo.shtoLiber(n.skedar(bejZip([{ emri: 'mimetype', bajtat: 'application/epub+zip', paNgjeshje: true }]), 'i prishur.epub'))).rejects.toMatchObject({ mesazhi: expect.stringContaining('i dëmtuar') });
      expect((await depo.listoLibrat()).find((x) => x.liber.id === a.id)!.liber).toMatchObject({ titulli: 'Meditime', autori: 'Mark Aureli' });
    });
    test('two books with one title stay apart; a download keeps the name the shelf gives it', async () => {
      const b = bejEpub(emri('Meditime', 'Mark Aureli'));
      await depo.shtoLiber(n.skedar(b, 'a.epub'));
      expect((await depo.shtoLiber(n.skedar(b, 'b.epub'))).titulli).toBe('Meditime (2)');
      expect(await depo.shtoLiber(n.skedar(b, 'c.epub'), { titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680' })).toMatchObject({ titulli: 'Meditations', autori: 'Marcus Aurelius' });
    });
    test('ndryshoLibrin: the reader\'s own words, on the shelf, in Thesari and in the plan', async () => {
      const l = await depo.shtoLiber(n.skedar(PDF(), 'skanim_0042.pdf'));
      const tjeter = await depo.shtoLiber(n.skedar(PDF('b'), 'tjeter.pdf'));
      const ide = await depo.shtoIde({ liberId: l.id, vendi: 'koka', teksti: 'Fjali.', faqja: 1, cfi: null });
      await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
      await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Why We Sleep', autori: 'Matthew Walker' });
      const re = await depo.ndryshoLibrin(l.id, { titulli: '  Kështjella \n', autori: ' Ismail  Kadare ' });
      expect(re).toEqual({ ...l, titulli: 'Kështjella', autori: 'Ismail Kadare' });
      expect((await depo.listoLibrat()).find((x) => x.liber.id === l.id)!.liber).toEqual(re);
      expect((await depo.listoLibrat()).find((x) => x.liber.id === tjeter.id)!.liber).toEqual(tjeter);
      expect(await depo.listoIdete()).toEqual([{ ide, titulliLibrit: 'Kështjella', autoriLibrit: 'Ismail Kadare' }]);
      expect((await depo.listoVazot()).map((v) => [v.vazo.titulli, v.vazo.autori]).sort()).toEqual([['Kështjella', 'Ismail Kadare'], ['Why We Sleep', 'Matthew Walker']]);
      expect((await depo.ndryshoLibrin(l.id, { titulli: 'Kështjella', autori: '' })).autori).toBeNull();
      expect((await depo.listoVazot()).find((v) => v.vazo.liberId === l.id)!.vazo.autori).toBeNull();
    });
    test('ndryshoLibrin: the pot found by its free-book key too', async () => {
      await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'Meditations', autori: 'Marcus Aurelius', celesiFalas: 'gutenberg:2680' });
      const l = await depo.shtoLiber(n.skedar(bejEpub(''), 'c.epub'), { titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680' });
      await depo.ndryshoLibrin(l.id, { titulli: 'Meditime', autori: 'Mark Aureli' });
      expect((await depo.listoVazot()).map((v) => [v.vazo.titulli, v.vazo.autori])).toEqual([['Meditime', 'Mark Aureli']]);
    });
    test('ndryshoLibrin refuses an empty title and an unknown book, and changes nothing', async () => {
      const l = await depo.shtoLiber(n.skedar(PDF(), 'a.pdf'));
      expect((await gabimi(depo.ndryshoLibrin(l.id, { titulli: '  ', autori: 'X' }))).mesazhi).toBe('Shkruaj titullin e librit.');
      expect((await gabimi(depo.ndryshoLibrin('nuk-ka', { titulli: 'X', autori: null }))).mesazhi).toBe('Ky libër nuk është më në raft.');
      expect(await titujt(depo)).toEqual([['a', null]]);
    });
    test('a changed name goes into the backup and comes back', async () => {
      const l = await depo.shtoLiber(n.skedar(PDF(), 'a.pdf'));
      await depo.ndryshoLibrin(l.id, { titulli: 'I imi', autori: 'Unë' });
      const k = klono(await depo.eksporto(TANI));
      const ku = await n.hap();
      await ku.rikthe(k);
      expect(await titujt(ku)).toEqual([['I imi', 'Unë']]);
    });
  });

  describe(`${kush}: plotesoTitujt, një herë për telefon`, () => {
    beforeEach(() => { jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
    afterEach(() => { jest.restoreAllMocks(); });
    test('books from before 1.9.0 get their real name, in the plan too; the rest stay as they are; the second time does nothing', async () => {
      const depo = await n.hap();
      const a = await depo.shtoLiber(n.skedar(bejEpub(emri('Meditime', 'Mark Aureli')), 'x.epub'));
      const b = await depo.shtoLiber(n.skedar(bejEpub(emri('Meditime', 'Mark Aureli'), 'b'), 'y.epub'));
      const c = await depo.shtoLiber(n.skedar(bejEpub(''), 'pa_emer.epub'));
      const p = await depo.shtoLiber(n.skedar(PDF(), 'skanim.pdf'));
      const f = await depo.shtoLiber(n.skedar(bejEpub(emri('Tjetër')), 'f.epub'), { titulli: 'Walden', autori: null, burimi: 'gutenberg:205' });
      await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: a.id });
      await n.siMeParePerpara(a.id, 'marcus aurelius meditations (z lib.org)');
      await n.siMeParePerpara(b.id, 'marcus aurelius meditations (z lib.org) (2)');
      const re = await n.rihap();
      expect(await re.plotesoTitujt()).toBe(2);
      const sipas = new Map((await re.listoLibrat()).map((x) => [x.liber.id, x.liber]));
      expect([sipas.get(a.id)!.titulli, sipas.get(b.id)!.titulli].sort()).toEqual(['Meditime', 'Meditime (2)']);
      expect(sipas.get(a.id)!.autori).toBe('Mark Aureli');
      expect(sipas.get(c.id)).toEqual(c); expect(sipas.get(p.id)).toEqual(p); expect(sipas.get(f.id)).toEqual(f);
      expect((await re.listoVazot())[0].vazo).toMatchObject({ titulli: sipas.get(a.id)!.titulli, autori: 'Mark Aureli' });
      // later the reader gives it a name without an author: it stays, also after another start
      await re.ndryshoLibrin(a.id, { titulli: 'Emri im', autori: null });
      expect(await re.plotesoTitujt()).toBe(0);
      expect(await (await n.rihap()).plotesoTitujt()).toBe(0);
      expect((await re.listoLibrat()).find((x) => x.liber.id === a.id)!.liber.titulli).toBe('Emri im');
    });
    test('a name given by hand while the books are being read stays', async () => {
      const depo = await n.hap();
      const a = await depo.shtoLiber(n.skedar(bejEpub(emri('Meditime', 'Mark Aureli')), 'x.epub'));
      await n.siMeParePerpara(a.id, 'x');
      await Promise.all([depo.plotesoTitujt(), depo.ndryshoLibrin(a.id, { titulli: 'Emri im', autori: null })]);
      expect(await titujt(depo)).toEqual([['Emri im', null]]);
    });
    test('an empty shelf is marked too', async () => {
      const depo = await n.hap();
      expect(await depo.plotesoTitujt()).toBe(0);
      const a = await depo.shtoLiber(n.skedar(bejEpub(emri('Meditime')), 'x.epub'));
      await depo.ndryshoLibrin(a.id, { titulli: 'Emri im', autori: null });
      expect(await depo.plotesoTitujt()).toBe(0);
      expect(await titujt(depo)).toEqual([['Emri im', null]]);
    });
  });

  describe(`${kush}: pranoSkedarin (skedar nga një aplikacion tjetër)`, () => {
    let depo: Depo;
    beforeEach(async () => { depo = await n.hap(); });
    const epub = (k = '') => bejEpub(emri('Meditime', 'Mark Aureli'), k);
    test('a new file is a new book; the very same file is the book already there, whatever its name', async () => {
      const a = await depo.pranoSkedarin(n.skedar(epub(), 'a.epub'));
      expect(a).toMatchObject({ iRi: true, liber: { titulli: 'Meditime', autori: 'Mark Aureli' } });
      await depo.ndryshoLibrin(a.liber.id, { titulli: 'Emri im', autori: null });
      const b = await depo.pranoSkedarin(n.skedar(epub(), 'emër tjetër (1).epub'));
      expect(b).toEqual({ iRi: false, liber: { ...a.liber, titulli: 'Emri im', autori: null } });
      expect(await n.skedaretERuajtur()).toBe(1);
      expect((await depo.listoLibrat())).toHaveLength(1);
    });
    test('one byte different is another book; also a PDF, and a book from the free shelf', async () => {
      await depo.pranoSkedarin(n.skedar(PDF('a'), 'a.pdf'));
      expect((await depo.pranoSkedarin(n.skedar(PDF('b'), 'a.pdf'))).iRi).toBe(true);
      expect((await depo.pranoSkedarin(n.skedar(PDF('a'), 'z.pdf'))).iRi).toBe(false);
      const f = await depo.shtoLiber(n.skedar(epub('f'), 'f.epub'), { titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680' });
      expect(await depo.pranoSkedarin(n.skedar(epub('f'), 'nga-emaili.epub'))).toEqual({ iRi: false, liber: f });
      expect(await n.skedaretERuajtur()).toBe(3);
    });
    test('the same file twice at once is one book', async () => {
      const r = await Promise.all([1, 2, 3].map((i) => depo.pranoSkedarin(n.skedar(epub(), `${i}.epub`))));
      expect(r.map((x) => x.iRi).sort()).toEqual([false, false, true]);
      expect(new Set(r.map((x) => x.liber.id)).size).toBe(1);
      expect(await n.skedaretERuajtur()).toBe(1);
    });
    test('a removed book comes back as a new one; a file that is not a book is refused and leaves nothing', async () => {
      const a = await depo.pranoSkedarin(n.skedar(epub(), 'a.epub'));
      await depo.fshiLiber(a.liber.id);
      expect((await depo.pranoSkedarin(n.skedar(epub(), 'a.epub'))).iRi).toBe(true);
      expect((await gabimi(depo.pranoSkedarin(n.skedar(tekst('thjesht tekst '.repeat(9)), 'a.epub')))).mesazhi).toMatch(/PDF|EPUB/);
      expect(await n.skedaretERuajtur()).toBe(1);
    });
    describe('after a restore the books wait for their files', () => {
      /** The shelf as a backup brings it back: the rows, no files. */
      const rikthyer = async (librat: (d: Depo) => Promise<unknown>) => {
        const para = await n.hap();
        await librat(para);
        const k = klono(await para.eksporto(TANI));
        const d = await n.hap();
        await d.rikthe(k);
        return d;
      };
      const rafti = async (d: Depo) => (await d.listoLibrat()).map((x) => [x.liber.titulli, x.liber.autori, x.liber.skedari !== null]).sort();
      test('an EPUB with the same title and author inside goes to its book, whatever the file is called', async () => {
        const d = await rikthyer((p) => p.shtoLiber(n.skedar(epub(), 'a.epub')));
        const l = (await d.listoLibrat())[0].liber;
        const r = await d.pranoSkedarin(n.skedar(epub('tjetër botim'), 'DOC-20261224-WA0007.epub'));
        expect(r).toMatchObject({ iRi: false, liber: { id: l.id, titulli: 'Meditime', autori: 'Mark Aureli' } });
        expect(await rafti(d)).toEqual([['Meditime', 'Mark Aureli', true]]);
        expect(await n.skedaretERuajtur()).toBe(1);
        // it has its file now: the next one is another book
        expect((await d.pranoSkedarin(n.skedar(epub('i tretë'), 'b.epub'))).iRi).toBe(true);
      });
      const hyn = async (d: Depo, b: Uint8Array, e: string) => { const r = await d.pranoSkedarin(n.skedar(b, e)); return [r.iRi, r.liber.titulli]; };
      test('what an EPUB does not say about itself, its file says: without a title, without an author, without both', async () => {
        const librat: [Uint8Array, string, string][] = [[bejEpub(emri('', 'Mark Aureli')), 'medi_time.epub', 'medi time'], [bejEpub(emri('Prilli i thyer')), 'kadare-prilli.epub', 'Prilli i thyer'], [bejEpub(''), 'pa_gje.epub', 'pa gje']];
        const d = await rikthyer(async (p) => { for (const [b, e] of librat) await p.shtoLiber(n.skedar(b, e)); });
        for (const [b, e, titulli] of librat) expect(await hyn(d, b, e)).toEqual([false, titulli]);
        expect(await d.listoLibrat()).toHaveLength(3);
      });
      test('a book that an older version added is known by the name of its file, letter for letter, and takes its real name, in the plan too', async () => {
        const d = await rikthyer(async (p) => {
          for (const [k, titulli] of [['1', 'marcus aurelius meditations (z lib.org)'], ['2', 'Meditime'], ['3', 'Libër pa titull']]) {
            const l = await p.shtoLiber(n.skedar(epub(k), `${k}.epub`));
            await p.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
            await n.siMeParePerpara(l.id, titulli);
          }
        });
        expect(await hyn(d, epub('x'), 'Marcus-Aurelius_Meditations (z-lib.org).epub')).toEqual([true, 'Meditime (2)']);
        expect(await hyn(d, epub('x3'), '')).toEqual([true, 'Meditime (3)']);
        expect(await hyn(d, epub('1'), 'marcus-aurelius_meditations (z-lib.org).epub')).toEqual([false, 'Meditime (4)']);
        expect(await hyn(d, epub('2'), 'Meditime.epub')).toEqual([false, 'Meditime']);
        expect((await rafti(d)).filter((x) => !x[2])).toEqual([['Libër pa titull', null, false]]);
        expect((await d.listoVazot()).map((v) => v.vazo.titulli)).toContain('Meditime (4)');
      });
      test('two volumes with one name: neither is guessed; the second book of a pair is found by the title without its "(2)"', async () => {
        const d = await rikthyer(async (p) => { for (const k of ['v1', 'v2']) await p.shtoLiber(n.skedar(epub(k), `${k}.epub`)); });
        expect(await rafti(d)).toEqual([['Meditime (2)', 'Mark Aureli', false], ['Meditime', 'Mark Aureli', false]]);
        expect(await hyn(d, epub('v2'), 'v2.epub')).toEqual([true, 'Meditime (3)']);
        const c = await rikthyer(async (p) => { await p.shtoLiber(n.skedar(PDF(), 'Meditime.pdf')); await p.shtoLiber(n.skedar(epub(), 'a.epub')); });
        expect(await hyn(c, epub(), 'a.epub')).toEqual([false, 'Meditime (2)']);
        // a number that the publisher wrote is part of the name
        const v = (k: number) => bejEpub(emri(`Lufta (${k})`, 'Tolstoi'));
        const l = await rikthyer((p) => p.shtoLiber(n.skedar(v(3), 'l3.epub')));
        expect(await hyn(l, v(2), 'l2.epub')).toEqual([true, 'Lufta (2)']);
      });
      test('a file that says it is another book, or says nothing at all, is a new book', async () => {
        const d = await rikthyer(async (p) => {
          const l = await p.shtoLiber(n.skedar(bejEpub(emri('Poezi')), 'Poezi.epub'));
          await p.shtoIde({ liberId: l.id, vendi: 'zemra', teksti: 'Fjali.', faqja: null, cfi: 'c' });
          await p.shtoLiber(n.skedar(bejEpub(''), ''));
        });
        expect(await hyn(d, bejEpub(emri('Poezi të zgjedhura', 'Dritëro Agolli')), 'Poezi.epub')).toEqual([true, 'Poezi të zgjedhura']);
        expect(await hyn(d, bejEpub(emri('Poezi', 'Dritëro Agolli')), 'Poezi.epub')).toEqual([true, 'Poezi (2)']);
        expect(await hyn(d, bejEpub('', 'tjetër'), '')).toEqual([true, 'Libër pa titull (2)']);
        expect((await d.listoIdete()).map((x) => [x.titulliLibrit, x.autoriLibrit])).toEqual([['Poezi', null]]);
      });
      test('another author, a PDF: a new book, and nobody else\'s file is touched', async () => {
        const d = await rikthyer(async (p) => { await p.ndryshoLibrin((await p.shtoLiber(n.skedar(epub(), 'a.epub'))).id, { titulli: 'Meditime', autori: 'Dikush Tjetër' }); await p.shtoLiber(n.skedar(PDF(), 'raport.pdf')); });
        expect((await hyn(d, epub(), 'a.epub'))[0]).toBe(true);
        expect((await hyn(d, PDF(), 'raport.pdf'))[0]).toBe(true);
        expect((await rafti(d)).filter((x) => !x[2])).toEqual([['Meditime', 'Dikush Tjetër', false], ['raport', null, false]]);
      });
      test('the file picked by hand gives the real name as well, in the plan too, but only to a book still called like its file, letter for letter', async () => {
        const TITUJT = ['libri im (2)', 'Emri që i dhashë vetë', 'Prilli i thyer', 'Duna (1965)'];
        const d = await rikthyer(async (p) => {
          for (const [i, titulli] of TITUJT.entries()) {
            const l = await p.shtoLiber(n.skedar(epub(`${i}`), `${i}.epub`));
            if (i === 0) await p.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
            await n.siMeParePerpara(l.id, titulli);
          }
        });
        const id = async (x: string) => (await d.listoLibrat()).find((y) => y.liber.titulli === x)!.liber.id;
        const skedaret = ['libri_im.epub', 'libri-im.epub', 'prilli-i-thyer.epub', 'Duna.epub'];
        for (const [i, titulli] of TITUJT.entries()) {
          expect(await d.vendosSkedarin(await id(titulli), n.skedar(epub(`${i}`), skedaret[i]))).toMatchObject(i === 0 ? { titulli: 'Meditime', autori: 'Mark Aureli' } : { titulli, autori: null });
        }
        expect(await rafti(d)).toEqual([['Duna (1965)', null, true], ['Emri që i dhashë vetë', null, true], ['Meditime', 'Mark Aureli', true], ['Prilli i thyer', null, true]]);
        expect((await d.listoVazot())[0].vazo).toMatchObject({ titulli: 'Meditime', autori: 'Mark Aureli' });
      });
    });
    test('the picker still adds the same file again, as before', async () => {
      await depo.shtoLiber(n.skedar(epub(), 'a.epub'));
      expect((await depo.shtoLiber(n.skedar(epub(), 'a.epub'))).titulli).toBe('Meditime (2)');
    });
  });
}
