// Shared by te-dhenat-faza8.test.ts (phone, real SQLite) and te-dhenat-faza8-depo-web.test.ts (IndexedDB): phase 8 preferences and
// merrGjurmetELeximit behave the same on both stores. (Not a test file: jest's testMatch wants `.test.ts`.)
import type { Depo } from '../src/kontrata/depo';
import { PREFERENCAT_BAZE } from '../src/kontrata/aplikacioni';
import type { FiguraEPare } from '../src/kontrata/figura';
import type { Vendi } from '../src/kontrata/mesazhet';
import { gabimi, mbushe, type Ndertuesi } from './te-dhenat-faza7-pjesa';

/** Only the clock is faked: the stores and fake-indexeddb need their timers. */
export function kohaEVrejtur(): void {
  jest.useFakeTimers({
    doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'queueMicrotask',
      'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'hrtime', 'performance'],
  });
}

export const FIGURA: FiguraEPare = { ide: 3, mbaruar: '2026-12-02T08:00:00.000Z', damare: 2 };

export function suiteEFazes8(emri: string, n: Ndertuesi, vendosPreferencat: (depo: Depo, tekst: string) => Promise<void>): void {
  describe(`${emri}: preferencat e fazës 8`, () => {
    let depo: Depo;
    beforeEach(async () => { depo = await n.hap(); });

    test('defaults: sound off, vibration on, no figure seen', async () => {
      const p = await depo.merrPreferencat();
      expect(p).toEqual(PREFERENCAT_BAZE);
      expect([p.tingulli, p.dridhjet, p.figura]).toEqual([false, true, null]);
    });
    test('preferences stored in phase 7 (without the new fields) read back with the defaults', async () => {
      await vendosPreferencat(depo, JSON.stringify({ kujtesa: { ndezur: true, ora: { ora: 8, minuta: 30 } }, hapatEPare: '2026-12-01T08:00:00.000Z', kopjaEFundit: null }));
      expect(await depo.merrPreferencat()).toEqual({
        kujtesa: { ndezur: true, ora: { ora: 8, minuta: 30 } }, hapatEPare: '2026-12-01T08:00:00.000Z', kopjaEFundit: null, tingulli: false, dridhjet: true, figura: null,
      });
    });
    test('changes one part at a time and keeps the others', async () => {
      expect((await depo.ndryshoPreferencat({ tingulli: true })).tingulli).toBe(true);
      const b = await depo.ndryshoPreferencat({ dridhjet: false });
      expect([b.tingulli, b.dridhjet]).toEqual([true, false]);
      const c = await depo.ndryshoPreferencat({ figura: FIGURA });
      expect(c).toEqual({ ...PREFERENCAT_BAZE, tingulli: true, dridhjet: false, figura: FIGURA });
      const d = await depo.ndryshoPreferencat({ hapatEPare: '2026-12-06T09:00:00.000Z' });
      expect(d.figura).toEqual(FIGURA);
      expect(await depo.merrPreferencat()).toEqual(d);
    });
    test('figura is replaced as a whole and can be cleared with null', async () => {
      await depo.ndryshoPreferencat({ figura: FIGURA });
      const b = await depo.ndryshoPreferencat({ figura: { ide: 5, mbaruar: null, damare: 0 } });
      expect(b.figura).toEqual({ ide: 5, mbaruar: null, damare: 0 });
      expect((await depo.ndryshoPreferencat({ figura: null })).figura).toBeNull();
    });
    test('the stored figure is a copy: changing the result does not change the store', async () => {
      const a = await depo.ndryshoPreferencat({ figura: FIGURA });
      a.figura!.ide = 99;
      expect((await depo.merrPreferencat()).figura!.ide).toBe(3);
    });
    test.each([
      ['a string for tingulli', { tingulli: 'po' }], ['a number for dridhjet', { dridhjet: 1 }],
      ['a negative idea count', { figura: { ide: -1, mbaruar: null, damare: 0 } }],
      ['a fractional idea count', { figura: { ide: 1.5, mbaruar: null, damare: 0 } }],
      ['five seams', { figura: { ide: 1, mbaruar: null, damare: 5 } }],
      ['an unreadable time', { figura: { ide: 1, mbaruar: 'dje', damare: 0 } }],
      ['a missing field', { figura: { ide: 1, damare: 0 } }],
      ['a negative count of done actions', { figura: { ide: 1, mbaruar: null, damare: 0, veprime: -1 } }],
    ])('refuses %s and stores nothing', async (_e, n_) => {
      const g = await gabimi(depo.ndryshoPreferencat(n_ as never));
      expect(g.message).toMatch(/Preferenca/);
      expect(await depo.merrPreferencat()).toEqual(PREFERENCAT_BAZE);
    });
    test.each([
      ['wrong types', { tingulli: 'po', dridhjet: 0, figura: 'x' }, { tingulli: false, dridhjet: true, figura: null }],
      ['a figure with a negative idea count', { figura: { ide: -2, mbaruar: null, damare: 1 } }, { figura: null }],
      ['a figure with a fractional idea count', { figura: { ide: 2.5, mbaruar: null, damare: 1 } }, { figura: null }],
      ['a figure with 5 seams', { figura: { ide: 2, mbaruar: null, damare: 5 } }, { figura: null }],
      ['a figure with -1 seams', { figura: { ide: 2, mbaruar: null, damare: -1 } }, { figura: null }],
      ['a figure with an unreadable time', { figura: { ide: 2, mbaruar: 'dje', damare: 1 } }, { figura: null }],
      ['a figure without the time field', { figura: { ide: 2, damare: 1 } }, { figura: null }],
      ['a figure with a fractional count of done actions', { figura: { ide: 2, mbaruar: null, damare: 1, veprime: 0.5 } }, { figura: null }],
      ['a figure with its done actions', { figura: { ide: 2, mbaruar: null, damare: 1, veprime: 3 } }, { figura: { ide: 2, mbaruar: null, damare: 1, veprime: 3 } }],
      ['a figure that is an array', { figura: [1, 2, 3] }, { figura: null }],
      ['a valid figure', { tingulli: true, dridhjet: false, figura: { ide: 0, mbaruar: null, damare: 4 } }, { tingulli: true, dridhjet: false, figura: { ide: 0, mbaruar: null, damare: 4 } }],
    ])('a stored value with %s falls back part by part', async (_e, ruajtur, pritet) => {
      await vendosPreferencat(depo, JSON.stringify(ruajtur));
      expect(await depo.merrPreferencat()).toEqual({ ...PREFERENCAT_BAZE, ...pritet });
    });
  });

  describe(`${emri}: merrGjurmetELeximit`, () => {
    let depo: Depo;
    beforeEach(async () => { depo = await n.hap(); });
    afterEach(() => { jest.useRealTimers(); });

    test('an empty store has no traces', async () => {
      expect(await depo.merrGjurmetELeximit()).toEqual({ seancat: [], idete: [], veprimet: [], mbaruar: [] });
    });
    test('every session end and every idea with its place, oldest first, with nothing else', async () => {
      const b = await mbushe(depo, n);
      const g = await depo.merrGjurmetELeximit();
      expect(Object.keys(g).sort()).toEqual(['idete', 'mbaruar', 'seancat', 'veprimet']);
      expect(g.seancat).toEqual(['2026-12-02T07:30:00.000Z']);
      expect(g.idete).toHaveLength(2);
      g.idete.forEach((i) => expect(Object.keys(i).sort()).toEqual(['kur', 'vendi']));
      expect(JSON.stringify(g)).not.toMatch(/Qetësia|Bëj një gjë|Shënimi/);
      expect(b.idete).toHaveLength(2);
    });
    test('ideas caught in a mixed order and sessions saved in a mixed order come back sorted', async () => {
      const e = await depo.shtoLiber(n.skedar('epub'));
      const kap = async (kur: string, vendi: Vendi) => { jest.setSystemTime(new Date(kur)); await depo.shtoIde({ liberId: e.id, vendi, teksti: 'Një fjali.', faqja: null, cfi: 'epubcfi(/6/4)' }); };
      kohaEVrejtur();
      jest.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
      await kap('2026-12-05T10:00:00.000Z', 'duart');
      await kap('2026-12-01T10:00:00.000Z', 'zemra');
      await kap('2026-12-03T10:00:00.000Z', 'barku');
      for (const [id, mbaroi] of [['s-3', '2026-12-04T09:30:00.000Z'], ['s-1', '2026-11-20T09:30:00.000Z'], ['s-2', '2026-12-02T09:30:00.000Z']]) {
        await depo.ruajSeancen({ id, liberId: e.id, filloi: mbaroi.replace('09:30', '09:00'), mbaroi, sekonda: 1800, ngaPerqind: 0, deriPerqind: 0.1, ide: 0 });
      }
      jest.useRealTimers();
      const g = await depo.merrGjurmetELeximit();
      expect(g.idete).toEqual([{ kur: '2026-12-01T10:00:00.000Z', vendi: 'zemra' }, { kur: '2026-12-03T10:00:00.000Z', vendi: 'barku' }, { kur: '2026-12-05T10:00:00.000Z', vendi: 'duart' }]);
      expect(g.seancat).toEqual(['2026-11-20T09:30:00.000Z', '2026-12-02T09:30:00.000Z', '2026-12-04T09:30:00.000Z']);
    });
    test('done actions by the time they were done; an open one leaves no trace', async () => {
      const e = await depo.shtoLiber(n.skedar('epub'));
      const i = await depo.shtoIde({ liberId: e.id, vendi: 'koka', teksti: 'Një fjali.', faqja: null, cfi: 'epubcfi(/6/4)' });
      const [a, b, c] = [await depo.shtoPlan({ ideId: i.id, veprimi: 'A', afati: null }), await depo.shtoPlan({ ideId: i.id, veprimi: 'B', afati: null }), await depo.shtoPlan({ ideId: i.id, veprimi: 'C', afati: null })];
      await depo.shenoKryer(b.id, '2026-12-05T10:00:00.000Z');
      await depo.shenoKryer(a.id, '2026-12-03T10:00:00.000Z');
      await depo.shenoKryer(c.id, '2026-12-04T10:00:00.000Z');
      await depo.shenoKryer(c.id, null);
      expect((await depo.merrGjurmetELeximit()).veprimet).toEqual(['2026-12-03T10:00:00.000Z', '2026-12-05T10:00:00.000Z']);
    });
    describe('the read mark of every finished book (rule 114)', () => {
      const NJE = '2026-12-03T10:00:00.000Z', DY = '2026-12-05T10:00:00.000Z';
      const libri = async (kur: string | null) => { const l = await depo.shtoLiber(n.skedar('epub')); if (kur) await depo.shenoTeLexuar(l.id, kur); return l.id; };
      const mbaruar = async () => (await depo.merrGjurmetELeximit()).mbaruar;

      test('the mark stays when the finished book leaves the shelf; an unread one, or one whose mark was taken back, leaves none', async () => {
        const [a, b, c, d] = [await libri(DY), await libri(NJE), await libri(null), await libri(NJE)];
        await depo.shenoTeLexuar(d, null);
        expect(await mbaruar()).toEqual([NJE, DY]);
        for (const id of [a, c, d]) await depo.fshiLiber(id);
        expect(await mbaruar()).toEqual([NJE, DY]);
        await Promise.all([depo.fshiLiber(b), depo.fshiLiber(b)]);
        expect(await mbaruar()).toEqual([NJE, DY]);
        expect((await depo.listoLibrat())).toEqual([]);
        expect((await depo.merrGjurmetELeximit()).mbaruarTeHequr).toEqual([{ id: b, kur: NJE }, { id: a, kur: DY }]);
      });
      test('mbaruarTeHequr: the finished books that only the kept list knows, not one that the plan still says was read', async () => {
        const a = await libri(DY), b = await libri(NJE);
        const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'T', autori: null, liberId: a });
        expect(await depo.merrGjurmetELeximit()).not.toHaveProperty('mbaruarTeHequr');
        await depo.fshiLiber(a);
        expect(await depo.merrGjurmetELeximit()).not.toHaveProperty('mbaruarTeHequr');
        await depo.fshiLiber(b);
        expect(await depo.merrGjurmetELeximit()).toMatchObject({ mbaruar: [NJE, DY], mbaruarTeHequr: [{ id: b, kur: NJE }] });
        await depo.fshiVazo(v.id);
        expect(await depo.merrGjurmetELeximit()).toMatchObject({ mbaruar: [NJE, DY], mbaruarTeHequr: [{ id: b, kur: NJE }, { id: a, kur: DY }] });
      });
      test('a backup carries it, without its title, and restoring twice or bringing the book back counts it once', async () => {
        const a = await libri(NJE), para = await depo.eksporto(DY);
        expect(para).not.toHaveProperty('tehequrit'); // nothing left the shelf: the file is as it was in 1.6.0
        await depo.fshiLiber(a);
        const k = JSON.parse(JSON.stringify(await depo.eksporto(DY)));
        expect(k.tehequrit).toEqual([{ id: a, mbaruar: NJE }]);
        const tjeter = await n.hap();
        for (let i = 0; i < 2; i++) await tjeter.rikthe({ ...k, tehequrit: [...k.tehequrit, { id: 5 }, { id: 'x', mbaruar: 'dje' }, null] });
        expect((await tjeter.merrGjurmetELeximit()).mbaruar).toEqual([NJE]);
        await depo.rikthe(para); // the older file has the book itself
        expect(await mbaruar()).toEqual([NJE]);
        expect(await depo.listoLibrat()).toHaveLength(1);
        await expect(depo.rikthe({ ...k, tehequrit: 'gabim' })).resolves.toBeTruthy();
        expect(await mbaruar()).toEqual([NJE]);
      });
      test('back on the shelf the book speaks for itself: marked unread it has no ring, marked read again it has the new time', async () => {
        const a = await libri(NJE), para = await depo.eksporto(DY);
        await depo.fshiLiber(a);
        const pas = await depo.eksporto(DY);
        await depo.rikthe(para);
        await depo.shenoTeLexuar(a, null);
        expect(await mbaruar()).toEqual([]);
        await depo.rikthe(pas); // a file that remembers it as removed does not mark the one on the shelf
        expect(await mbaruar()).toEqual([]);
        await depo.shenoTeLexuar(a, DY);
        await depo.fshiLiber(a);
        expect(await mbaruar()).toEqual([DY]);
      });
      test('a free book downloaded again is the same book: one ring, and one that can be taken back', async () => {
        const falas = () => depo.shtoLiber(n.skedar('epub'), { titulli: 'Meditations', autori: null, burimi: 'gutenberg:2680' });
        const a = await falas();
        await depo.shenoTeLexuar(a.id, NJE);
        await depo.fshiLiber(a.id);
        const b = await falas();
        expect([b.id === a.id, await mbaruar()]).toEqual([true, [NJE]]); // the same id, though it left no sentence; not read again yet: the first reading is still true
        await depo.shenoTeLexuar(b.id, DY);
        expect(await mbaruar()).toEqual([DY]);
        const tjeter = await n.hap();
        await tjeter.rikthe(JSON.parse(JSON.stringify(await depo.eksporto(DY))));
        await depo.fshiLiber(b.id);
        await tjeter.rikthe(JSON.parse(JSON.stringify(await depo.eksporto(DY)))); // removed here, still on the shelf there
        expect((await tjeter.merrGjurmetELeximit()).mbaruar).toEqual([DY]);
      });
      test('a book taken off the shelf before 1.7.0 is read only in the plan: it has its ring, also once it leaves the plan', async () => {
        const a = await libri(NJE), v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'T', autori: null, liberId: a });
        const k = JSON.parse(JSON.stringify(await depo.eksporto(DY)));
        const iVjeter = { ...k, libra: [], vazot: k.vazot.map((x: object) => ({ ...x, mbaruar: NJE })) }; // as 1.6.0 wrote it after the book was removed
        const tjeter = await n.hap(), gj = async () => (await tjeter.merrGjurmetELeximit()).mbaruar;
        await tjeter.rikthe(iVjeter);
        expect(await tjeter.merrGjurmetELeximit()).toMatchObject({ mbaruar: [NJE], ngaPlani: [NJE] });
        await tjeter.fshiVazo(v.id);
        await tjeter.fshiVazo(v.id);
        expect([await gj(), await tjeter.listoVazot()]).toEqual([[NJE], []]);
        expect(await mbaruar()).toEqual([NJE]); // on the shelf and in the plan: once
      });
    });
    test('a removed idea leaves no trace', async () => {
      const e = await depo.shtoLiber(n.skedar('epub'));
      const i = await depo.shtoIde({ liberId: e.id, vendi: 'koka', teksti: 'Një fjali.', faqja: null, cfi: 'epubcfi(/6/4)' });
      await depo.fshiIde(i.id);
      expect((await depo.merrGjurmetELeximit()).idete).toEqual([]);
    });
  });
}
