// Version 1.10.0, shared by the phone store (real SQLite) and the browser store (fake-indexeddb): removed books keep their name and come back
// as themselves (rules 126, 127), correcting a sentence (133), another file for a book (137), the new preferences. (Not a test file.)
/// <reference types="node" />
import { neRaft, type Depo, type SkedarIZgjedhur } from '../src/kontrata/depo';
import { bejEpub, emri } from './epub-prove';
import { gabimi } from './te-dhenat-faza7-pjesa';

export interface NdertuesiIHequrve {
  hap(): Promise<Depo>;
  skedar(b: Uint8Array, emri: string): SkedarIZgjedhur;
  skedaretERuajtur(): Promise<number>;
}
const PDF = (s = '') => new Uint8Array(Buffer.from(`%PDF-1.4\n${s}${' '.repeat(80)}`, 'utf8'));
const KUR = '2026-12-24T10:00:00.000Z';

export function suiteETeHequrve(kush: string, n: NdertuesiIHequrve): void {
  describe(`${kush}: librat e hequr`, () => {
    let depo: Depo;
    beforeEach(async () => { depo = await n.hap(); jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
    afterEach(() => { jest.restoreAllMocks(); });

    /** A book with a sentence, an action, a pot and a read mark, then taken off the shelf. */
    async function hequr(skedari = PDF('a'), burimi?: string) {
      const liber = await depo.shtoLiber(n.skedar(skedari, 'meditime.pdf'), burimi ? { titulli: 'Meditations', autori: 'Marcus', burimi } : undefined);
      await depo.ndryshoLibrin(liber.id, { titulli: 'Meditime', autori: 'Mark Aureli' });
      const ide = await depo.shtoIde({ liberId: liber.id, vendi: 'zemra', teksti: 'Fjali.', faqja: 2, cfi: null });
      const plan = await depo.shtoPlan({ ideId: ide.id, veprimi: 'Bëje', afati: null });
      await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: liber.id });
      await depo.shenoTeLexuar(liber.id, KUR);
      await depo.ruajPozicionin({ liberId: liber.id, faqja: 9, cfi: null, perqind: 0.5, ndryshuar: KUR });
      await depo.fshiLiber(liber.id);
      return { liber, ide, plan };
    }

    test('the name stays with the sentence, the review and the action; a book without them keeps none', async () => {
      const bosh = await depo.shtoLiber(n.skedar(PDF('bosh'), 'bosh.pdf'));
      await depo.fshiLiber(bosh.id);
      const { liber } = await hequr();
      expect((await depo.eksporto(KUR)).pozicionet).toEqual([]); // where the reading stopped goes with the book
      const [i] = await depo.listoIdete();
      expect(i).toMatchObject({ titulliLibrit: 'Meditime', autoriLibrit: 'Mark Aureli', hequr: true });
      expect(neRaft(i)).toBe(false);
      expect((await depo.rikujtimet('2027-01-10T10:00:00.000Z')).sot[0]).toMatchObject({ titulliLibrit: 'Meditime', hequr: true });
      expect((await depo.listoPlanet())[0]).toMatchObject({ liberId: liber.id, titulliLibrit: 'Meditime', hequr: true });
      expect((await depo.eksporto(KUR)).titujtEHequr).toEqual([expect.objectContaining({ id: liber.id, titulli: 'Meditime', autori: 'Mark Aureli', lloji: 'pdf', gjurma: expect.stringMatching(/^[0-9a-f]{64}$/) })]);
    });

    test('the very same file is the same book again: its id and name, from the start, unfinished, one ring', async () => {
      const { liber, ide } = await hequr();
      const re = await depo.shtoLiber(n.skedar(PDF('a'), 'emer-tjeter.pdf'));
      expect(re).toMatchObject({ id: liber.id, titulli: 'Meditime', autori: 'Mark Aureli', mbaruar: null });
      expect(await depo.merrPozicionin(liber.id)).toBeNull();
      expect((await depo.listoLibrat())[0].pozicioni).toBeNull();
      const [i] = await depo.listoIdete();
      expect(i).toEqual({ ide, titulliLibrit: 'Meditime', autoriLibrit: 'Mark Aureli' });
      expect((await depo.listoVazot())[0].liberId).toBe(liber.id);
      expect((await depo.vendetELibrave()).get(liber.id)).toBe('zemra');
      expect((await depo.eksporto(KUR)).titujtEHequr).toBeUndefined();
      expect((await depo.merrGjurmetELeximit()).mbaruar).toHaveLength(1);
      await depo.shenoTeLexuar(liber.id, '2027-01-01T10:00:00.000Z');
      expect((await depo.merrGjurmetELeximit()).mbaruar).toEqual(['2027-01-01T10:00:00.000Z']);
      expect(await depo.lexoSkedarin(liber.id)).toBe(Buffer.from(PDF('a')).toString('base64'));
    });

    test('a file another app sends comes back the same way, as a new arrival', async () => {
      const { liber } = await hequr();
      expect(await depo.pranoSkedarin(n.skedar(PDF('a'), 'x.pdf'))).toMatchObject({ iRi: true, liber: { id: liber.id, titulli: 'Meditime' } });
    });

    test('another file is another book, even with the same name', async () => {
      const { liber } = await hequr();
      const tjeter = await depo.shtoLiber(n.skedar(PDF('tjeter'), 'meditime.pdf'));
      expect(tjeter.id).not.toBe(liber.id);
      expect((await depo.listoIdete())[0].hequr).toBe(true);
    });

    test('a free book comes back by its key, whatever the bytes', async () => {
      const { liber } = await hequr(PDF('v1'), 'gutenberg:2680');
      const re = await depo.shtoLiber(n.skedar(PDF('v2'), 'pg2680.pdf'), { titulli: 'Meditations', autori: 'Marcus', burimi: 'gutenberg:2680' });
      expect(re).toMatchObject({ id: liber.id, titulli: 'Meditime', burimi: 'gutenberg:2680' });
    });

    test('two adds at once never give one id twice', async () => {
      const { liber } = await hequr();
      const [a, b] = await Promise.all([depo.shtoLiber(n.skedar(PDF('a'), 'a.pdf')), depo.shtoLiber(n.skedar(PDF('a'), 'b.pdf'))]);
      expect([a.id, b.id].filter((x) => x === liber.id)).toHaveLength(1);
      expect((await depo.listoLibrat()).map((x) => x.liber.titulli).sort()[0]).toBe('Meditime');
      expect(await n.skedaretERuajtur()).toBe(2);
    });

    test('the name goes with the last sentence, action and place in the plan, not before', async () => {
      const { ide, plan } = await hequr();
      await depo.fshiIde(ide.id);
      expect((await depo.listoPlanet())[0]).toMatchObject({ titulliLibrit: 'Meditime', hequr: true });
      await depo.fshiPlan(plan.id);
      expect((await depo.eksporto(KUR)).titujtEHequr).toHaveLength(1);
      await depo.fshiVazo((await depo.listoVazot())[0].vazo.id);
      expect((await depo.eksporto(KUR)).titujtEHequr).toBeUndefined();
      const re = await depo.shtoLiber(n.skedar(PDF('a'), 'meditime.pdf'));
      expect(re.titulli).toBe('meditime');
    });

    test('the backup carries the names; a restore on a new phone shows them', async () => {
      const { liber } = await hequr();
      const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
      depo = await n.hap();
      kopja.titujtEHequr.push({ id: 'keq', titulli: 5 });
      expect((await depo.rikthe(kopja)).teAnashkaluara).toBe(1);
      expect((await depo.listoIdete())[0]).toMatchObject({ titulliLibrit: 'Meditime', hequr: true });
      expect(await depo.shtoLiber(n.skedar(PDF('a'), 'a.pdf'))).toMatchObject({ id: liber.id, titulli: 'Meditime' });
    });

    test('a restore that puts the book back on the shelf drops its name', async () => {
      const l = await depo.shtoLiber(n.skedar(PDF('a'), 'a.pdf'));
      await depo.shtoIde({ liberId: l.id, vendi: 'koka', teksti: 'x', faqja: null, cfi: null });
      const para = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
      await depo.fshiLiber(l.id);
      await depo.rikthe(para);
      expect((await depo.listoIdete())[0]).toEqual(expect.objectContaining({ titulliLibrit: 'a' }));
      expect((await depo.listoIdete())[0].hequr).toBeUndefined();
      expect((await depo.eksporto(KUR)).titujtEHequr).toBeUndefined();
    });

    test('a removed free book from a backup follows the copy already on this phone', async () => {
      await hequr(PDF('v1'), 'gutenberg:2680');
      const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
      depo = await n.hap();
      const ketu = await depo.shtoLiber(n.skedar(PDF('v1'), 'pg.pdf'), { titulli: 'Meditations', autori: null, burimi: 'gutenberg:2680' });
      await depo.rikthe(kopja);
      expect((await depo.listoIdete())[0]).toMatchObject({ titulliLibrit: 'Meditations', ide: { liberId: ketu.id } });
      expect((await depo.eksporto(KUR)).titujtEHequr).toBeUndefined();
    });

    test('a backup with the free book on its shelf brings back the book removed here: its id, both halves together', async () => {
      const falas = { titulli: 'Meditations', autori: null, burimi: 'gutenberg:2680' };
      const atje = await depo.shtoLiber(n.skedar(PDF('v1'), 'pg.pdf'), falas);
      await depo.shtoIde({ liberId: atje.id, vendi: 'koka', teksti: 'Fjali atje.', faqja: 4, cfi: null });
      await depo.ruajPozicionin({ liberId: atje.id, faqja: 5, cfi: null, perqind: 0.2, ndryshuar: KUR });
      const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
      depo = await n.hap();
      const { liber } = await hequr(PDF('v1'), 'gutenberg:2680');
      expect(await depo.rikthe(kopja)).toMatchObject({ libra: 1, idete: 1, libraPaSkedar: 1 });
      expect((await depo.listoLibrat()).map((x) => [x.liber.id, x.liber.burimi, x.pozicioni?.faqja])).toEqual([[liber.id, 'gutenberg:2680', 5]]);
      const idete = await depo.listoIdete();
      expect(idete.map((x) => [x.ide.liberId, neRaft(x)])).toEqual([[liber.id, true], [liber.id, true]]);
      expect((await depo.eksporto(KUR)).titujtEHequr).toBeUndefined();
      expect(await depo.shtoLiber(n.skedar(PDF('v2'), 'pg.pdf'), falas)).toMatchObject({ id: liber.id }); // the download gives it its file
      expect(await depo.rikthe(kopja)).toMatchObject({ libra: 0, idete: 0 });
    });

    test('the same picked file removed on two phones is one book: the rows join, one ring, and the file brings all of it back', async () => {
      await hequr();
      const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
      depo = await n.hap();
      const { liber } = await hequr();
      await depo.rikthe(kopja);
      expect((await depo.listoIdete()).map((x) => [x.ide.liberId, x.titulliLibrit])).toEqual([[liber.id, 'Meditime'], [liber.id, 'Meditime']]);
      expect((await depo.eksporto(KUR)).titujtEHequr).toHaveLength(1);
      expect((await depo.merrGjurmetELeximit()).mbaruar).toEqual([KUR]);
      expect((await depo.shtoLiber(n.skedar(PDF('a'), 'a.pdf'))).id).toBe(liber.id);
      expect((await depo.listoIdete()).every(neRaft)).toBe(true);
    });

    test('one file twice on one shelf is two books: a restore does not move the rows of one to the other', async () => {
      const dy = [await depo.shtoLiber(n.skedar(PDF('a'), 'a.pdf')), await depo.shtoLiber(n.skedar(PDF('a'), 'b.pdf'))];
      const ide = async (l: number, teksti: string) => depo.shtoIde({ liberId: dy[l].id, vendi: 'koka', teksti, faqja: null, cfi: null });
      await ide(0, 'a1'); await ide(1, 'b1');
      const b2 = await ide(1, 'b2');
      for (const l of dy) await depo.fshiLiber(l.id);
      const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
      await depo.fshiIde(b2.id);
      await depo.rikthe(kopja);
      expect(new Map((await depo.listoIdete()).map((x) => [x.ide.teksti, x.titulliLibrit]))).toEqual(new Map([['a1', 'a'], ['b1', 'b'], ['b2', 'b']]));
    });

    test('a free book finished without a sentence comes back with its old id: its time, its ring and its name are one book', async () => {
      const falas = (d: Depo) => d.shtoLiber(n.skedar(PDF('v'), 'x.pdf'), { titulli: 'Alice', autori: null, burimi: 'gutenberg:11' });
      const a = await falas(depo);
      await depo.ruajSeancen({ id: 's1', ngaPerqind: 0, deriPerqind: 1, ide: 0, liberId: a.id, filloi: '2026-12-24T08:00:00.000Z', mbaroi: '2026-12-24T09:00:00.000Z', sekonda: 3600 });
      await depo.shenoTeLexuar(a.id, KUR);
      const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
      await depo.fshiLiber(a.id);
      const re = await falas(depo);
      expect(re).toMatchObject({ id: a.id, titulli: 'Alice', mbaruar: null });
      expect((await depo.listoLibrat()).map((x) => x.liber.id)).toEqual([a.id]);
      expect((await depo.listoSeancat('1970-01-01T00:00:00.000Z')).map((x) => x.liberId)).toEqual([a.id]);
      expect((await depo.merrGjurmetELeximit()).mbaruar).toEqual([KUR]);
      // the same through a backup of another phone, where the book has another id
      await depo.fshiLiber(a.id);
      kopja.libra[0].id = 'tjeter'; kopja.pozicionet = []; kopja.seancat = kopja.seancat.map((x: object) => ({ ...x, id: 's-tjeter', liberId: 'tjeter' }));
      await depo.rikthe(kopja);
      expect((await depo.listoLibrat()).map((x) => x.liber.id)).toEqual([a.id]);
      expect((await depo.merrGjurmetELeximit()).mbaruar).toEqual([KUR]);
    });

    test('a restore gives an old sentence without a name its book back, though a newer removed copy of it has a name here', async () => {
      const falas = () => depo.shtoLiber(n.skedar(PDF('v'), 'x.pdf'), { titulli: 'Meditations', autori: 'Marcus', burimi: 'gutenberg:2680' });
      const b = await falas();
      await depo.shtoIde({ liberId: b.id, vendi: 'koka', teksti: 'E vjetër.', faqja: 1, cfi: null });
      const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
      depo = await n.hap();
      await depo.rikthe({ ...kopja, libra: [], titujtEHequr: undefined }); // as 1.9.0 left it: the sentence, and no word of its book
      const a = await falas();
      await depo.shtoIde({ liberId: a.id, vendi: 'koka', teksti: 'E re.', faqja: 1, cfi: null });
      await depo.fshiLiber(a.id);
      expect(a.id).not.toBe(b.id);
      await depo.rikthe(kopja);
      expect((await depo.listoIdete()).map((i) => [i.ide.teksti, i.titulliLibrit, !!i.hequr]).sort()).toEqual([['E re.', 'Meditations', true], ['E vjetër.', 'Meditations', false]]);
    });

    test('a book that comes back from a backup keeps the name it was given here', async () => {
      for (const burimi of [undefined, 'gutenberg:2680']) {
        depo = await n.hap();
        const liber = await depo.shtoLiber(n.skedar(PDF('a'), 'scan 001.pdf'), burimi ? { titulli: 'Meditations', autori: 'Marcus', burimi } : undefined);
        await depo.shtoIde({ liberId: liber.id, vendi: 'koka', teksti: 'x', faqja: 1, cfi: null });
        const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR))); // made before the name was changed
        await depo.ndryshoLibrin(liber.id, { titulli: 'Meditime', autori: 'Mark Aureli' });
        await depo.fshiLiber(liber.id);
        await depo.rikthe(kopja);
        expect((await depo.listoLibrat())[0].liber).toMatchObject({ id: liber.id, titulli: 'Meditime', autori: 'Mark Aureli' });
        expect((await depo.listoIdete())[0]).toMatchObject({ titulliLibrit: 'Meditime', autoriLibrit: 'Mark Aureli' });
      }
    });

    test('after a restore the same file finds its book whatever it is called now, EPUB or PDF, also when a sentence was removed meanwhile', async () => {
      for (const [skedari, emriF] of [[bejEpub(emri('Meditations', 'Marcus Aurelius')), 'm.epub'], [PDF('a'), 'scan 001.pdf']] as const) {
        depo = await n.hap();
        const { liber } = await depo.pranoSkedarin(n.skedar(skedari, emriF));
        const ide = (teksti: string) => depo.shtoIde({ liberId: liber.id, vendi: 'koka' as const, teksti, faqja: 1, cfi: null });
        await ide('x'); const e2 = await ide('y');
        const kopja = JSON.parse(JSON.stringify(await depo.eksporto(KUR)));
        await depo.ndryshoLibrin(liber.id, { titulli: 'Meditime', autori: 'Mark Aureli' });
        await depo.fshiLiber(liber.id);
        await depo.rikthe(kopja);
        await depo.fshiIde(e2.id);
        expect(await depo.pranoSkedarin(n.skedar(emriF === 'm.epub' ? bejEpub(emri('Tjetër', 'Dikush')) : PDF('b'), 'tjeter.' + emriF.slice(-4)))).toMatchObject({ iRi: true }); // other bytes: another book
        expect(await depo.pranoSkedarin(n.skedar(skedari, 'x' + emriF))).toMatchObject({ iRi: false, liber: { id: liber.id, titulli: 'Meditime', autori: 'Mark Aureli' } });
        expect(await depo.listoLibrat()).toHaveLength(2);
        expect((await depo.listoLibrat()).every((x) => x.liber.skedari)).toBe(true);
      }
    });

    test('ndryshoIden: only the text and the place change', async () => {
      const l = await depo.shtoLiber(n.skedar(PDF(), 'a.pdf'));
      const ide = await depo.shtoIde({ liberId: l.id, vendi: 'koka', teksti: 'Gabim.', faqja: 3, cfi: null });
      await depo.ndryshoShenimin(ide.id, 'shënimi');
      await depo.ruajRikujtimin({ ideId: ide.id, hapi: 2, radhaTjeter: KUR });
      const re = await depo.ndryshoIden(ide.id, { teksti: '  E  drejtë. ', vendi: 'duart' });
      expect(re).toEqual({ ...ide, teksti: 'E drejtë.', vendi: 'duart', shenimi: 'shënimi' });
      expect(await depo.ndryshoIden(ide.id, { teksti: 'E drejtë.', vendi: 'duart' })).toEqual(re);
      expect((await depo.rikujtimet(KUR)).sot[0].rikujtim.hapi).toBe(2);
      await gabimi(depo.ndryshoIden(ide.id, { teksti: '   ', vendi: 'koka' }));
      await gabimi(depo.ndryshoIden(ide.id, { teksti: 'x', vendi: 'kembet' as never }));
      await gabimi(depo.ndryshoIden('nuk-ka', { teksti: 'x', vendi: 'koka' }));
      expect((await depo.listoIdete())[0].ide).toEqual(re);
    });

    test('zevendesoSkedarin: the new file, the old place, nothing left behind; a wrong one keeps the old', async () => {
      const l = await depo.shtoLiber(n.skedar(PDF('gabim'), 'a.pdf'));
      await depo.ruajPozicionin({ liberId: l.id, faqja: 7, cfi: null, perqind: 0.3, ndryshuar: KUR });
      expect((await gabimi(depo.zevendesoSkedarin(l.id, n.skedar(bejEpub(''), 'b.epub')))).mesazhi).toBe('Ky libër ishte PDF. Zgjidh skedarin PDF.');
      expect(await depo.lexoSkedarin(l.id)).toBe(Buffer.from(PDF('gabim')).toString('base64'));
      expect(await n.skedaretERuajtur()).toBe(1);
      const re = await depo.zevendesoSkedarin(l.id, n.skedar(PDF('i drejti'), 'c.pdf'));
      expect(re).toMatchObject({ id: l.id, titulli: 'a' });
      expect(await depo.lexoSkedarin(l.id)).toBe(Buffer.from(PDF('i drejti')).toString('base64'));
      expect((await depo.merrPozicionin(l.id))!.faqja).toBe(7);
      expect(await n.skedaretERuajtur()).toBe(1);
      await gabimi(depo.zevendesoSkedarin('nuk-ka', n.skedar(PDF(), 'd.pdf')));
    });

    test('titulliNeSkedar: what the file calls itself, else null', async () => {
      const e = await depo.shtoLiber(n.skedar(bejEpub(emri('Meditime', 'Mark Aureli')), 'a.epub'));
      await depo.ndryshoLibrin(e.id, { titulli: 'Tjetër', autori: null });
      expect(await depo.titulliNeSkedar(e.id)).toBe('Meditime');
      expect(await depo.titulliNeSkedar((await depo.shtoLiber(n.skedar(PDF(), 'b.pdf'))).id)).toBeNull();
      expect(await depo.titulliNeSkedar('nuk-ka')).toBeNull();
    });

    test('preferences and "Prit anët" are kept; none of them enters the backup', async () => {
      await depo.ndryshoPreferencat({ kopjaMeVone: KUR, porcioni: { dita: '2026-12-24', bere: 2, leje: 5 } });
      expect(await depo.ndryshoPreferencat({ tingulli: true })).toMatchObject({ kopjaMeVone: KUR, porcioni: { bere: 2 } });
      expect(await depo.merrPreferencat()).toMatchObject({ kopjaMeVone: KUR, porcioni: { dita: '2026-12-24', bere: 2, leje: 5 } });
      await gabimi(depo.ndryshoPreferencat({ kopjaMeVone: 'dje' }));
      await gabimi(depo.ndryshoPreferencat({ porcioni: { dita: 'sot' } as never }));
      await depo.ruajCilesimet({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 100, pritAnet: true });
      expect((await depo.merrCilesimet()).pritAnet).toBe(true);
      await depo.ruajCilesimet({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 100, pritAnet: false as never });
      expect('pritAnet' in (await depo.merrCilesimet())).toBe(false);
      expect(JSON.stringify(await depo.eksporto(KUR))).not.toMatch(/porcioni|kopjaMeVone|pritAnet/);
    });
  });
}
