// Version 1.21.0: one suite for both stores (not a test file). A title for later meets its book, a removed book keeps its place in the plan, a damaged
// or locked EPUB never reaches the shelf, a restore finds the book that is here already, and a new book stands on top.
/// <reference types="node" />
import { GabimDepoje, type Depo, type SkedarIZgjedhur } from '../src/kontrata/depo';
import { KONTEJNERI, bejEpub, bejZip, emri } from './epub-prove';
import { gabimi } from './te-dhenat-faza7-pjesa';

export interface Ndertuesi { hap(): Promise<Depo>; skedar(bajtat: Uint8Array, emri: string): SkedarIZgjedhur; skedaretERuajtur(): Promise<number>; }

const KUR = '2026-12-20T10:00:00.000Z';
const PDF = (kripe = '') => new Uint8Array(Buffer.from(`%PDF-1.4\n${kripe}${' '.repeat(80)}`));
const MEDITIME = (kripe = '') => bejEpub(emri('Meditime', 'Mark Aureli'), kripe);
const I_PRERE = () => { const b = MEDITIME(); return b.subarray(0, b.length >> 1); };
const mbrojtur = (menyra: string, uri: string) => bejZip([
  { emri: 'mimetype', bajtat: 'application/epub+zip', paNgjeshje: true }, { emri: 'META-INF/container.xml', bajtat: KONTEJNERI() },
  { emri: 'META-INF/encryption.xml', bajtat: `<encryption xmlns:enc="x"><enc:EncryptedData><enc:EncryptionMethod Algorithm="${menyra}"/><enc:CipherData><enc:CipherReference URI="${uri}"/></enc:CipherData></enc:EncryptedData></encryption>` },
]);
const I_KYCUR = () => mbrojtur('http://www.w3.org/2001/04/xmlenc#aes256-cbc', 'OEBPS/k1.xhtml');
const DEMTUAR = 'Ky skedar EPUB është i dëmtuar ose nuk u shkarkua i tëri. Zgjidh një skedar tjetër.';
const KYCUR = 'Ky libër është i kyçur nga dyqani ku u ble dhe nuk hapet këtu.';

export function suite121(kush: string, n: Ndertuesi): void {
  describe(`${kush}: 1.21.0`, () => {
    let depo: Depo;
    beforeEach(async () => { depo = await n.hap(); jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
    afterEach(() => { jest.restoreAllMocks(); });
    const shto = (b = MEDITIME(), e = 'meditime.epub') => depo.shtoLiber(n.skedar(b, e));
    const falas = (b: Uint8Array, burimi = 'gutenberg:2680') => depo.shtoLiber(n.skedar(b, 'x.epub'), { titulli: 'Meditations', autori: 'Marcus Aurelius', burimi });
    const vazot = async () => (await depo.listoVazot()).map((v) => ({ ...v.vazo, neRaft: v.liberId }));
    const perMeVone = (titulli = 'Meditime', autori?: string) => depo.shtoVazo({ fusha: 'mendja', nendarja: 'psikologjia', titulli, autori });

    describe('a title for later and its book (rule 208)', () => {
      test('the book placed in that field takes the pot that waited: one row, in the new place, with the book\'s name, key and read mark', async () => {
        const v = await perMeVone(' meditime ', 'mark aureli');
        await perMeVone('Tjetër');
        const l = await shto();
        await depo.shenoTeLexuar(l.id, KUR);
        const r = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
        expect(r).toEqual({ ...v, nendarja: 'qetesia', liberId: l.id, titulli: 'Meditime', autori: 'Mark Aureli', mbaruar: KUR });
        expect(await vazot()).toHaveLength(2);
        expect((await vazot()).find((x) => x.id === v.id)).toEqual({ ...r, neRaft: l.id });
        expect((await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: l.id })).id).toBe(v.id); // and stays one pot
        expect(await vazot()).toHaveLength(2);
      });
      test('two that fit, another field, another author: a new pot, nothing guessed', async () => {
        const l = await shto();
        await perMeVone(); await perMeVone();
        await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
        expect(await vazot()).toHaveLength(3);
        const t = await shto(bejEpub(emri('Letra', 'Seneka')), 'letra.epub');
        await perMeVone('Letra', 'Tjetër');
        await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Letra' });
        await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: t.id });
        expect(await vazot()).toHaveLength(6);
      });
      test('the same book placed twice at one moment: one pot', async () => {
        const v = await perMeVone();
        const l = await shto();
        const [a, b] = await Promise.all([depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id }), depo.shtoVazo({ fusha: 'mendja', nendarja: 'psikologjia', liberId: l.id })]);
        expect([a.id, b.id]).toEqual([v.id, v.id]);
        expect(await vazot()).toHaveLength(1);
      });

      test('lidhVazon: the chosen book in the same place, also under another name', async () => {
        const v = await perMeVone('Shënimet e Mark Aurelit');
        const l = await falas(MEDITIME());
        await depo.shenoTeLexuar(l.id, KUR);
        expect(await depo.lidhVazon(v.id, l.id)).toEqual({ ...v, liberId: l.id, titulli: 'Meditations', autori: 'Marcus Aurelius', celesiFalas: 'gutenberg:2680', mbaruar: KUR });
        expect((await vazot())[0].neRaft).toBe(l.id);
        await depo.shenoTeLexuar(l.id, null);
        expect((await vazot())[0].mbaruar).toBeNull();
      });
      test('lidhVazon refuses an unknown pot or book, a pot whose book is on the shelf (by id or by its key), and a book that has its place', async () => {
        const l = await shto(), f = await falas(MEDITIME('b')), v = await perMeVone('Tjetër');
        const iLibrit = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: l.id });
        const iCelesit = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Falas', celesiFalas: 'gutenberg:2680' });
        const lire = await shto(PDF(), 'lire.pdf');
        const para = await vazot();
        for (const [id, liberId, mesazhi] of [
          ['ska', lire.id, 'Ky libër nuk është më në plan.'], [v.id, 'ska', 'Ky libër nuk është më në raft.'],
          [iLibrit.id, lire.id, 'Ky vend në plan e ka tashmë librin e vet.'], [iCelesit.id, lire.id, 'Ky vend në plan e ka tashmë librin e vet.'],
          [v.id, l.id, 'Ky libër ka tashmë një vend në plan.'], [v.id, f.id, 'Ky libër ka tashmë një vend në plan.'],
        ]) expect((await gabimi(depo.lidhVazon(id, liberId))).mesazhi).toBe(mesazhi);
        expect(await vazot()).toEqual(para);
      });
      test('a pot whose own book left the shelf can get another one; the ring and nothing else of the old book stays', async () => {
        const i = await shto(PDF('vjeter'), 'i vjeter.pdf');
        const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: i.id });
        await depo.shenoTeLexuar(i.id, KUR);
        await depo.fshiLiber(i.id);
        expect((await depo.eksporto(KUR)).titujtEHequr).toHaveLength(1);
        const l = await shto();
        expect(await depo.lidhVazon(v.id, l.id)).toMatchObject({ id: v.id, liberId: l.id, mbaruar: null });
        const k = await depo.eksporto(KUR);
        expect(k.titujtEHequr).toBeUndefined();
        expect(k.tehequrit).toEqual([{ id: i.id, mbaruar: KUR }]);
        expect((await depo.merrGjurmetELeximit()).mbaruar).toEqual([KUR]);
      });

      test('ndryshoVazon corrects a title for later, with the rules of shtoVazo for the text', async () => {
        const v = await perMeVone('Meditme', 'M. Aureli');
        const re = await depo.ndryshoVazon(v.id, { titulli: '  Meditime\n ', autori: ' Mark Aureli ' });
        expect(re).toEqual({ ...v, titulli: 'Meditime', autori: 'Mark Aureli' });
        expect(await vazot()).toEqual([{ ...re, neRaft: null }]);
        expect((await depo.ndryshoVazon(v.id, { titulli: 'x'.repeat(300), autori: '  ' }))).toMatchObject({ titulli: 'x'.repeat(200), autori: null });
      });
      test('ndryshoVazon refuses an empty title, an unknown pot, a book of the shelf and a free book: their name is the book\'s own', async () => {
        const l = await shto(), v = await perMeVone('Tjetër');
        const iLibrit = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: l.id });
        const iFalas = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Falas', celesiFalas: 'gutenberg:9' });
        const para = await vazot();
        for (const [id, titulli, mesazhi] of [
          [v.id, ' \n ', 'Shkruaj titullin e librit.'], ['ska', 'x', 'Ky libër nuk është më në plan.'],
          [iLibrit.id, 'x', 'Ky libër është në raft. Ndryshoje titullin te Biblioteka.'], [iFalas.id, 'x', 'Ky është libër falas dhe e mban titullin e vet.'],
        ]) expect((await gabimi(depo.ndryshoVazon(id, { titulli, autori: null }))).mesazhi).toBe(mesazhi);
        expect(await vazot()).toEqual(para);
      });
    });

    describe('a removed book with a place in the plan (rules 126 and 127)', () => {
      test('without a sentence or an action, the same file is the same book again and its place knows it', async () => {
        const l = await shto();
        await depo.ndryshoLibrin(l.id, { titulli: 'Meditimet e mia', autori: null });
        const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
        await depo.fshiLiber(l.id);
        expect(await vazot()).toEqual([{ ...v, neRaft: null }]);
        const re = await shto(MEDITIME(), 'tjeter emer.epub');
        expect(re).toMatchObject({ id: l.id, titulli: 'Meditimet e mia' });
        expect(await vazot()).toEqual([{ ...v, neRaft: l.id }]);
        expect((await depo.eksporto(KUR)).titujtEHequr).toBeUndefined();
      });
      test('out of the plan too, nothing of its name is kept', async () => {
        const l = await shto();
        const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
        await depo.fshiLiber(l.id);
        expect((await depo.eksporto(KUR)).titujtEHequr).toHaveLength(1);
        await depo.fshiVazo(v.id);
        expect((await depo.eksporto(KUR)).titujtEHequr).toBeUndefined();
      });
      test('another file of the book, placed in the same field, takes the place of the one that left', async () => {
        const l = await shto();
        const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
        await depo.fshiLiber(l.id);
        const tjeter = await shto(MEDITIME('botim tjeter'));
        expect(tjeter.id).not.toBe(l.id);
        await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: tjeter.id });
        expect(await vazot()).toEqual([{ ...v, liberId: tjeter.id, neRaft: tjeter.id }]);
        expect((await depo.eksporto(KUR)).titujtEHequr).toBeUndefined();
      });
    });

    describe('an EPUB that cannot be read here', () => {
      test.each([['cut short', I_PRERE, DEMTUAR], ['locked by a shop', I_KYCUR, KYCUR]])('%s: refused by every way in, and nothing of it stays', async (_e, bej, mesazhi) => {
        expect((await gabimi(shto(bej()))).mesazhi).toBe(mesazhi);
        expect((await gabimi(depo.pranoSkedarin(n.skedar(bej(), 'hap-me.epub')))).mesazhi).toBe(mesazhi);
        expect(await depo.listoLibrat()).toEqual([]);
        expect(await n.skedaretERuajtur()).toBe(0);
      });
      test('a download that came in half says that it did not come whole', async () => {
        expect((await gabimi(falas(I_PRERE()))).mesazhi).toBe('Libri nuk u shkarkua i tëri. Provo përsëri.');
        expect((await falas(MEDITIME())).titulli).toBe('Meditations'); // the next try goes in
      });
      test('chosen in place of a good file: refused, and the good one stays', async () => {
        const l = await shto();
        const para = await depo.lexoSkedarin(l.id);
        for (const [bej, mesazhi] of [[I_PRERE, DEMTUAR], [I_KYCUR, KYCUR]] as const) expect((await gabimi(depo.zevendesoSkedarin(l.id, n.skedar(bej(), 'tjeter.epub')))).mesazhi).toBe(mesazhi);
        expect(await depo.lexoSkedarin(l.id)).toBe(para);
        expect((await depo.listoLibrat())[0].liber).toEqual(l);
        expect(await n.skedaretERuajtur()).toBe(1);
      });
      test('chosen for a book that waits for its file: refused, and the book goes on waiting; the wrong kind is said first', async () => {
        const l = await shto(), p = await shto(PDF(), 'pdf.pdf');
        const kopja = await depo.eksporto(KUR);
        depo = await n.hap();
        await depo.rikthe(kopja);
        expect((await gabimi(depo.vendosSkedarin(l.id, n.skedar(I_PRERE(), 'meditime.epub')))).mesazhi).toBe(DEMTUAR);
        expect((await gabimi(depo.vendosSkedarin(p.id, n.skedar(I_PRERE(), 'pdf.epub')))).mesazhi).toBe('Ky libër ishte PDF. Zgjidh skedarin PDF.');
        expect(await n.skedaretERuajtur()).toBe(0);
        expect((await depo.vendosSkedarin(l.id, n.skedar(MEDITIME(), 'meditime.epub'))).skedari).toBeTruthy();
      });
      test('a book with scrambled fonts only is a book', async () => {
        expect((await shto(mbrojtur('http://www.idpf.org/2008/embedding', 'OEBPS/f.otf'), 'shkronja.epub')).titulli).toBe('shkronja');
      });
    });

    describe('restore over a book that was added by hand first', () => {
      test('the sentences, the place in the plan and the reading place go to the book that is here; the file stays', async () => {
        const l = await shto();
        await depo.shtoIde({ liberId: l.id, vendi: 'zemra', teksti: 'Fjali.', faqja: null, cfi: 'x' });
        await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
        await depo.ruajPozicionin({ liberId: l.id, faqja: null, cfi: 'x', perqind: 0.4, ndryshuar: KUR });
        const kopja = await depo.eksporto(KUR);
        depo = await n.hap();
        const ketu = await shto();
        expect(ketu.id).not.toBe(l.id);
        expect(await depo.rikthe(kopja)).toEqual({ libra: 0, idete: 1, planet: 0, seancat: 0, vazot: 1, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0 });
        expect((await depo.listoLibrat()).map((x) => [x.liber, x.pozicioni?.perqind])).toEqual([[ketu, 0.4]]);
        expect((await depo.listoIdete())[0]).toMatchObject({ ide: { liberId: ketu.id }, titulliLibrit: 'Meditime' });
        expect((await vazot())[0].neRaft).toBe(ketu.id);
        expect(await depo.rikthe(kopja)).toMatchObject({ libra: 0, idete: 0, vazot: 0 }); // again: nothing twice
        expect(await depo.listoLibrat()).toHaveLength(1);
      });
      describe('finished in the copy (rules 42, 114 and 127)', () => {
        const meTjeter = async () => { const t = await shto(PDF(), 'tjeter.pdf'); await depo.shenoTeLexuar(t.id, '2026-12-01T10:00:00.000Z'); return t; };
        const kopjo = async (id: string, vazo: boolean) => {
          await depo.ruajPozicionin({ liberId: id, faqja: null, cfi: 'x', perqind: 1, ndryshuar: KUR });
          await depo.shenoTeLexuar(id, KUR);
          await meTjeter();
          if (vazo) await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: id });
          return depo.eksporto(KUR);
        };
        const mbaruar = async () => (await depo.merrGjurmetELeximit()).mbaruar;
        const libri = async (id: string) => { const x = (await depo.listoLibrat()).find((l) => l.liber.id === id)!; return [x.liber.mbaruar, x.pozicioni?.perqind]; };
        test.each([['its own file', shto], ['a free book', () => falas(MEDITIME())]])('%s, added here and never opened: read here too, with its ring, also in the plan of this phone', async (_e, bej) => {
          const kopja = await kopjo((await bej()).id, false);
          depo = await n.hap();
          const ketu = await bej();
          await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: ketu.id });
          expect(await depo.rikthe(kopja)).toMatchObject({ libra: 1 });
          expect(await depo.rikthe(kopja)).not.toHaveProperty('vendetELena');
          expect(await libri(ketu.id)).toEqual([KUR, 1]);
          expect(await mbaruar()).toEqual(['2026-12-01T10:00:00.000Z', KUR]);
          expect((await vazot())[0].mbaruar).toBe(KUR); // the pot keeps the mark with the book (rule 37)
          await depo.shenoTeLexuar(ketu.id, null);
          expect([await mbaruar(), (await vazot())[0].mbaruar]).toEqual([['2026-12-01T10:00:00.000Z'], null]);
        });
        test.each([['with a pot in the copy', true], ['without one', false]])('opened here first: the place stays, the book is unread, and the ring is one, %s', async (_e, vazo) => {
          const kopja = await kopjo((await shto()).id, vazo);
          depo = await n.hap();
          const ketu = await shto();
          await depo.ruajPozicionin({ liberId: ketu.id, faqja: null, cfi: 'y', perqind: 0.01, ndryshuar: KUR });
          for (let i = 0; i < 2; i++) expect((await depo.rikthe(kopja)).vendetELena).toBe(1);
          expect(await libri(ketu.id)).toEqual([null, 0.01]);
          expect(await mbaruar()).toEqual(['2026-12-01T10:00:00.000Z', KUR]);
          await depo.shenoTeLexuar(ketu.id, '2026-12-26T10:00:00.000Z'); // read to the end again: still one ring, with the new day
          expect(await mbaruar()).toEqual(['2026-12-01T10:00:00.000Z', '2026-12-26T10:00:00.000Z']);
        });
      });
      test('a free book that was opened here first keeps its place, and the summary counts it', async () => {
        const l = await falas(MEDITIME());
        await depo.ruajPozicionin({ liberId: l.id, faqja: null, cfi: 'x', perqind: 0.72, ndryshuar: KUR });
        await depo.shenoTeLexuar(l.id, KUR);
        const kopja = await depo.eksporto(KUR);
        depo = await n.hap();
        const ketu = await falas(MEDITIME());
        await depo.ruajPozicionin({ liberId: ketu.id, faqja: null, cfi: 'y', perqind: 0.01, ndryshuar: KUR });
        expect((await depo.rikthe(kopja)).vendetELena).toBe(1);
        const [x] = await depo.listoLibrat();
        expect([x.pozicioni?.perqind, x.liber.mbaruar]).toEqual([0.01, null]);
      });
    });

    test('a book added now stands above one read yesterday', async () => {
      const a = await shto(PDF('a'), 'a.pdf');
      await depo.ruajPozicionin({ liberId: a.id, faqja: 1, cfi: null, perqind: 0.5, ndryshuar: new Date(Date.now() - 86_400_000).toISOString() });
      await new Promise((z) => setTimeout(z, 2));
      const b = await shto(PDF('b'), 'b.pdf');
      expect((await depo.listoLibrat()).map((x) => x.liber.id)).toEqual([b.id, a.id]);
    });
    test('a failure while a pot gets its book changes nothing', async () => {
      const v = await perMeVone();
      expect(await gabimi(depo.lidhVazon(v.id, 'ska'))).toBeInstanceOf(GabimDepoje);
      expect(await vazot()).toEqual([{ ...v, neRaft: null }]);
    });
  });
}
