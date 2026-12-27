// Shared by te-dhenat-faza7.test.ts (phone, real SQLite) and te-dhenat-faza7-depo-web.test.ts (IndexedDB): the phase 7 behaviour is the same
// on both stores, so one suite is run against each. Only the Depo interface is used here; what needs a store's internals is in the two files.
// (Not a test file: jest's testMatch wants `.test.ts`.)
import { GabimDepoje, MADHESIA_MAKS_LIBRIT, type Depo, type SkedarIZgjedhur } from '../src/kontrata/depo';
import { PREFERENCAT_BAZE, VERSIONI_I_APLIKACIONIT } from '../src/kontrata/aplikacioni';
import { LLOJI_I_KOPJES, VERSIONI_I_KOPJES, type KopjaRezerve } from '../src/kontrata/kopja';

export interface Ndertuesi {
  /** A new, empty store, independent of the ones opened before. */
  hap(): Promise<Depo>;
  skedar(lloji: 'epub' | 'pdf', emri?: string): SkedarIZgjedhur;
  /** A file that is neither PDF nor EPUB. */
  paLiber(): SkedarIZgjedhur;
}

export const TANI = '2026-12-06T10:00:00.000Z';
export const klono = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
export async function gabimi(p: Promise<unknown>): Promise<GabimDepoje> {
  try { await p; } catch (e) { expect(e).toBeInstanceOf(GabimDepoje); return e as GabimDepoje; }
  throw new Error('pritej gabim');
}
export const PA_ASGJE = { libra: 0, idete: 0, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0 };

export interface Burimi { epub: string; pdf: string; idete: string[]; plan: string; vazo: string; }
/** A phone with some work in it: a free EPUB (with position, two ideas, a review, a session, a done action, a pot) and a picked PDF. */
export async function mbushe(depo: Depo, n: Ndertuesi): Promise<Burimi> {
  const e = await depo.shtoLiber(n.skedar('epub'), { titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680' });
  const p = await depo.shtoLiber(n.skedar('pdf', 'Libri im.pdf'));
  await depo.ruajPozicionin({ liberId: e.id, faqja: null, cfi: 'epubcfi(/6/4)', perqind: 0.38, ndryshuar: '2026-12-02T08:00:00.000Z' });
  await depo.ruajPozicionin({ liberId: p.id, faqja: 12, cfi: null, perqind: 0.2, ndryshuar: '2026-12-01T08:00:00.000Z' });
  const i1 = await depo.shtoIde({ liberId: e.id, vendi: 'koka', teksti: 'Qetësia është zgjedhje.', faqja: null, cfi: 'epubcfi(/6/4!/2)' });
  const i2 = await depo.shtoIde({ liberId: p.id, vendi: 'duart', teksti: 'Bëj një gjë sot.', faqja: 12, cfi: null });
  await depo.ndryshoShenimin(i1.id, 'Shënimi im');
  await depo.ruajRikujtimin({ ideId: i1.id, hapi: 2, radhaTjeter: '2026-12-20T00:00:00.000Z' });
  await depo.ruajSeancen({ id: 'seanca-1', liberId: e.id, filloi: '2026-12-02T07:00:00.000Z', mbaroi: '2026-12-02T07:30:00.000Z', sekonda: 1800, ngaPerqind: 0.3, deriPerqind: 0.38, ide: 2 });
  const pl = await depo.shtoPlan({ ideId: i2.id, veprimi: 'Fillo me pesë minuta', afati: '2026-12-10T22:59:59.999Z' });
  await depo.shenoKryer(pl.id, '2026-12-05T10:00:00.000Z');
  await depo.ruajSiShkoi(pl.id, 'Mirë');
  const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: e.id });
  await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Why We Sleep', autori: 'Matthew Walker' });
  return { epub: e.id, pdf: p.id, idete: [i1.id, i2.id], plan: pl.id, vazo: v.id };
}

export function suiteEFazes7(emri: string, n: Ndertuesi): void {
  describe(`${emri}: preferencat`, () => {
    let depo: Depo;
    beforeEach(async () => { depo = await n.hap(); });

    test('nothing stored gives PREFERENCAT_BAZE (a copy)', async () => {
      const p = await depo.merrPreferencat();
      expect(p).toEqual(PREFERENCAT_BAZE);
      p.kujtesa.ndezur = true; // a caller changing the result must not change the defaults
      expect(PREFERENCAT_BAZE.kujtesa.ndezur).toBe(false);
    });
    test('changes only the parts given and returns the result; kujtesa is replaced as a whole', async () => {
      expect(await depo.ndryshoPreferencat({ hapatEPare: TANI })).toEqual({ ...PREFERENCAT_BAZE, hapatEPare: TANI });
      const b = await depo.ndryshoPreferencat({ kujtesa: { ndezur: true, ora: { ora: 7, minuta: 45 } } });
      expect(b).toEqual({ ...PREFERENCAT_BAZE, kujtesa: { ndezur: true, ora: { ora: 7, minuta: 45 } }, hapatEPare: TANI, kopjaEFundit: null });
      const c = await depo.ndryshoPreferencat({ kopjaEFundit: '2026-12-06T09:00:00.000Z' });
      expect(c.kujtesa).toEqual(b.kujtesa);
      expect(c.hapatEPare).toBe(TANI);
      expect(await depo.merrPreferencat()).toEqual(c);
      // null puts a part back to "never"; an empty change keeps everything
      expect((await depo.ndryshoPreferencat({ hapatEPare: null })).hapatEPare).toBeNull();
      expect(await depo.ndryshoPreferencat({})).toEqual(await depo.merrPreferencat());
    });
    test('two changes at the same moment keep both parts', async () => {
      await Promise.all([
        depo.ndryshoPreferencat({ hapatEPare: TANI }),
        depo.ndryshoPreferencat({ kujtesa: { ndezur: true, ora: { ora: 19, minuta: 30 } } }),
        depo.ndryshoPreferencat({ kopjaEFundit: TANI }),
      ]);
      expect(await depo.merrPreferencat()).toEqual({ ...PREFERENCAT_BAZE, kujtesa: { ndezur: true, ora: { ora: 19, minuta: 30 } }, hapatEPare: TANI, kopjaEFundit: TANI });
    });
    test('a time that is not a time is refused and nothing changes; a bad hour in kujtesa falls back to the default hour', async () => {
      await depo.ndryshoPreferencat({ hapatEPare: TANI });
      await gabimi(depo.ndryshoPreferencat({ hapatEPare: 'nje dite' }));
      await gabimi(depo.ndryshoPreferencat({ kopjaEFundit: 5 as unknown as string }));
      expect((await depo.merrPreferencat()).hapatEPare).toBe(TANI);
      const p = await depo.ndryshoPreferencat({ kujtesa: { ndezur: true, ora: { ora: 25, minuta: 3 } } });
      expect(p.kujtesa).toEqual({ ndezur: true, ora: PREFERENCAT_BAZE.kujtesa.ora });
    });
    test('preferences are not in the backup and the reading look is untouched', async () => {
      await depo.ndryshoPreferencat({ hapatEPare: TANI });
      await depo.ruajCilesimet({ tema: 'erret', madhesiaShkronjave: 120, zmadhimiPdf: 150 });
      const k = await depo.eksporto(TANI);
      expect(JSON.stringify(k)).not.toContain('hapatEPare');
      expect(await depo.merrCilesimet()).toEqual({ tema: 'erret', madhesiaShkronjave: 120, zmadhimiPdf: 150 });
    });
  });

  describe(`${emri}: eksporto dhe rikthe`, () => {
    let burimi: Depo, ku: Depo, b: Burimi;
    beforeEach(async () => {
      burimi = await n.hap(); ku = await n.hap();
      b = await mbushe(burimi, n);
    });

    test('an empty store exports the envelope with seven empty lists', async () => {
      const k = await ku.eksporto(TANI);
      expect(k).toEqual({ lloji: LLOJI_I_KOPJES, versioni: VERSIONI_I_KOPJES, krijuar: TANI, aplikacioni: VERSIONI_I_APLIKACIONIT, libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] });
    });

    test('export holds every row and no file path or preference; it survives JSON', async () => {
      const k = await burimi.eksporto(TANI);
      expect(k.libra.map((l) => l.titulli).sort()).toEqual(['Libri im', 'Meditations']);
      expect(k.libra.every((l) => !('skedari' in l))).toBe(true);
      expect(k.pozicionet).toHaveLength(2);
      expect(k.idete).toHaveLength(2);
      expect(k.idete.find((i) => i.id === b.idete[0])?.shenimi).toBe('Shënimi im');
      expect(k.rikujtimet).toEqual([{ ideId: b.idete[0], hapi: 2, radhaTjeter: '2026-12-20T00:00:00.000Z' }]);
      expect(k.seancat).toHaveLength(1);
      expect(k.planet).toHaveLength(1);
      expect(k.planet[0]).toMatchObject({ liberId: b.pdf, plan: { id: b.plan, ideId: b.idete[1], kryer: '2026-12-05T10:00:00.000Z', siShkoi: 'Mirë' } });
      expect(Date.parse(k.planet[0].krijuar)).not.toBeNaN();
      expect(k.vazot).toHaveLength(2);
      expect(JSON.stringify(k)).not.toMatch(/librat\/|skedaret\/|\.bin/);
      expect(JSON.parse(JSON.stringify(k))).toEqual(k);
    });

    test('export reads only: it changes nothing', async () => {
      const para = await burimi.eksporto(TANI);
      await burimi.eksporto('2027-01-01T00:00:00.000Z');
      expect(await burimi.eksporto(TANI)).toEqual(para);
    });

    test('restore into an empty store gives the same rows, books without a file; the second restore adds nothing', async () => {
      const k = klono(await burimi.eksporto(TANI));
      const p = await ku.rikthe(k);
      expect(p).toEqual({ libra: 2, idete: 2, planet: 1, seancat: 1, vazot: 2, libraPaSkedar: 2, vazotMeVend: 0, teAnashkaluara: 0 });
      expect(await ku.eksporto(TANI)).toEqual(k);
      const librat = await ku.listoLibrat();
      expect(librat).toHaveLength(2);
      expect(librat.every((x) => x.liber.skedari === null)).toBe(true);
      expect((await ku.listoIdete()).map((x) => x.ide.id).sort()).toEqual([...b.idete].sort());
      expect(await ku.numeroPlanetEKryera()).toBe(1);
      expect((await ku.rikujtimet('2026-12-06T10:00:00.000Z')).kaIde).toBe(true);
      const dytaHere = await ku.rikthe(klono(k));
      expect(dytaHere).toEqual(PA_ASGJE);
      expect(await ku.eksporto(TANI)).toEqual(k);
    });

    test('a restored book has no file: reading it says so in plain Albanian; the restored plan and pot work', async () => {
      await ku.rikthe(klono(await burimi.eksporto(TANI)));
      const e = await gabimi(ku.lexoSkedarin(b.epub));
      expect(e.mesazhi).toBe('Ky libër nuk ka skedar në këtë telefon. Hape te Biblioteka dhe zgjidh skedarin.');
      expect((await gabimi(ku.lexoSkedarin('nuk-ekziston'))).mesazhi).not.toBe(e.mesazhi);
      const vazot = await ku.listoVazot();
      expect(vazot.map((x) => x.liberId).sort()).toEqual([b.epub, null].sort());
      const plane = await ku.listoPlanet();
      expect(plane[0]).toMatchObject({ liberId: b.pdf, titulliLibrit: 'Libri im', ide: { id: b.idete[1] } });
    });

    test('restore never changes or removes a row that is here (same id, different content stays as it was)', async () => {
      await ku.rikthe(klono(await burimi.eksporto(TANI)));
      // the person works on after the restore
      await ku.ndryshoShenimin(b.idete[0], 'Shënim i ri');
      await ku.shenoKryer(b.plan, null);
      await ku.ruajPozicionin({ liberId: b.epub, faqja: null, cfi: 'epubcfi(/6/8)', perqind: 0.9, ndryshuar: '2026-12-05T08:00:00.000Z' });
      await ku.ruajRikujtimin({ ideId: b.idete[0], hapi: 3, radhaTjeter: '2027-01-30T00:00:00.000Z' });
      await ku.shenoTeLexuar(b.epub, '2026-12-05T09:00:00.000Z');
      await ku.fshiIde(b.idete[1]);
      const para = await ku.eksporto(TANI);
      // the backup says other things for the same ids
      const k = klono(await burimi.eksporto(TANI));
      k.idete.find((i) => i.id === b.idete[0])!.teksti = 'Tekst tjetër';
      k.idete.find((i) => i.id === b.idete[1])!.teksti = 'Fjali që u fshi dhe nuk kthehet me forcë';
      k.libra.forEach((l) => { l.titulli = `${l.titulli} (nga kopja)`; l.mbaruar = null; });
      k.pozicionet.forEach((x) => { x.perqind = 0.01; });
      k.rikujtimet[0].hapi = 0;
      k.seancat[0].sekonda = 5;
      k.planet[0].plan.veprimi = 'Veprim tjetër';
      k.vazot.forEach((v) => { v.fusha = 'bota'; v.nendarja = 'natyra'; v.titulli = 'Tjetër'; });
      const p = await ku.rikthe(k);
      // the one idea that was removed by the person comes back (it is missing: only adding), nothing else changes
      expect(p).toEqual({ ...PA_ASGJE, idete: 1 });
      const pas = await ku.eksporto(TANI);
      expect({ ...pas, idete: pas.idete.filter((i) => i.id === b.idete[0]) }).toEqual({ ...para, idete: para.idete.filter((i) => i.id === b.idete[0]) });
      expect(pas.idete.find((i) => i.id === b.idete[1])?.teksti).toBe('Fjali që u fshi dhe nuk kthehet me forcë');
      expect(pas.idete.find((i) => i.id === b.idete[0])?.teksti).toBe('Qetësia është zgjedhje.');
    });

    test('a book with the same burimi but another id: no second book; its rows follow the book that is here', async () => {
      const k = klono(await burimi.eksporto(TANI));
      const aty = await ku.shtoLiber(n.skedar('epub'), { titulli: 'Meditations (kopja ime)', autori: null, burimi: 'gutenberg:2680' });
      const p = await ku.rikthe(k);
      expect(p).toEqual({ libra: 1, idete: 2, planet: 1, seancat: 1, vazot: 2, libraPaSkedar: 1, vazotMeVend: 0, teAnashkaluara: 0 });
      const librat = await ku.listoLibrat();
      expect(librat).toHaveLength(2);
      const mePrejardhje = librat.find((x) => x.liber.burimi === 'gutenberg:2680')!;
      expect(mePrejardhje.liber).toMatchObject({ id: aty.id, titulli: 'Meditations (kopja ime)' }); // untouched, file kept
      expect(mePrejardhje.liber.skedari).not.toBeNull();
      expect(mePrejardhje.pozicioni).toMatchObject({ cfi: 'epubcfi(/6/4)', perqind: 0.38 }); // the position it did not have
      const idete = await ku.listoIdete({ liberId: aty.id });
      expect(idete.map((x) => x.ide.id)).toEqual([b.idete[0]]);
      expect((await ku.eksporto(TANI)).seancat[0].liberId).toBe(aty.id);
      expect((await ku.listoVazot()).find((x) => x.vazo.id === b.vazo)).toMatchObject({ liberId: aty.id, vazo: { liberId: aty.id } });
      expect((await ku.rikujtimet('2027-06-01T00:00:00.000Z')).sot.map((x) => x.ide.id)).toContain(b.idete[0]);
    });

    test('a book that is here keeps its own position: the backup position is not added', async () => {
      const k = klono(await burimi.eksporto(TANI));
      const aty = await ku.shtoLiber(n.skedar('epub'), { titulli: 'X', autori: null, burimi: 'gutenberg:2680' });
      await ku.ruajPozicionin({ liberId: aty.id, faqja: null, cfi: 'epubcfi(/6/99)', perqind: 0.5, ndryshuar: TANI });
      await ku.rikthe(k);
      expect(await ku.merrPozicionin(aty.id)).toMatchObject({ cfi: 'epubcfi(/6/99)', perqind: 0.5 });
    });

    test('a pot that would give a book a second place is skipped and counted; the other rows come in', async () => {
      const k = klono(await burimi.eksporto(TANI));
      const aty = await ku.shtoLiber(n.skedar('epub'), { titulli: 'X', autori: null, burimi: 'gutenberg:2680' });
      const poteAty = await ku.shtoVazo({ fusha: 'bota', nendarja: 'natyra', liberId: aty.id });
      const celes = await ku.shtoVazo({ fusha: 'paraja', nendarja: 'puna', titulli: 'Why We Sleep', celesiFalas: 'gutenberg:777' });
      k.vazot[k.vazot.findIndex((v) => v.titulli === 'Why We Sleep')].celesiFalas = 'gutenberg:777'; // second clash: the key
      const p = await ku.rikthe(k);
      expect(p).toMatchObject({ vazot: 0, vazotMeVend: 2, teAnashkaluara: 0, idete: 2, libra: 1 });
      const vazot = await ku.listoVazot();
      expect(vazot.map((x) => x.vazo.id).sort()).toEqual([poteAty.id, celes.id].sort());
      expect(vazot.find((x) => x.vazo.id === poteAty.id)?.vazo).toMatchObject({ fusha: 'bota', nendarja: 'natyra' });
    });

    test('two pots for one book inside the backup: the first comes in, the second is skipped', async () => {
      const k = klono(await burimi.eksporto(TANI));
      k.vazot.push({ ...k.vazot.find((v) => v.liberId)!, id: 'vazo-dyfishe', fusha: 'bota', nendarja: 'historia' });
      const p = await ku.rikthe(k);
      expect(p.vazot).toBe(2);
      expect(p.vazotMeVend).toBe(1);
      expect(p.teAnashkaluara).toBe(0);
    });

    test('damaged rows are skipped one by one and counted; the good rows come in and nothing aborts', async () => {
      const k = klono(await burimi.eksporto(TANI));
      const demtuar = {
        libra: [null, 'tekst', { id: 7 }, { ...k.libra[0], id: 'l-1', shtuar: 'jo-date' }, { ...k.libra[0], id: 'l-2', lloji: 'docx' }, { ...k.libra[0], id: 'l-3', faqeGjithsej: 'shume' }, { ...k.libra[0], id: 'l-4', burimi: 5 }],
        pozicionet: [null, { liberId: k.libra[0].id, perqind: 'gjysma', ndryshuar: TANI }, { liberId: k.libra[0].id, perqind: 0.2, ndryshuar: 'dje' }],
        idete: [{ ...k.idete[0], id: 'i-1', vendi: 'shpirti' }, { ...k.idete[0], id: 'i-2', teksti: '   ' }, { ...k.idete[0], id: 'i-3', kapur: 'asnjehere' }, { ...k.idete[0], id: '' }, { ...k.idete[0], id: 'i-5', liberId: 4 }, { ...k.idete[0], id: 'i-6', faqja: 'a' }],
        rikujtimet: [{ ideId: k.idete[0].id, hapi: 9, radhaTjeter: null }, { ideId: k.idete[0].id, hapi: 1.5, radhaTjeter: null }, { ideId: k.idete[0].id, hapi: 1, radhaTjeter: 'nesër' }],
        seancat: [{ ...k.seancat[0], id: 's-1', sekonda: 'shume' }, { ...k.seancat[0], id: 's-2', mbaroi: 'x' }, { ...k.seancat[0], id: undefined }],
        planet: [{ plan: { ...k.planet[0].plan, id: 'p-1', veprimi: '' }, liberId: k.planet[0].liberId, krijuar: TANI }, { plan: k.planet[0].plan, liberId: null, krijuar: TANI }, { ...k.planet[0], plan: { ...k.planet[0].plan, id: 'p-3' }, krijuar: 'kurre' }, 'plan'],
        vazot: [{ ...k.vazot[0], id: 'v-1', fusha: 'gjeografia' }, { ...k.vazot[0], id: 'v-2', fusha: 'mendja', nendarja: 'gjumi' }, { ...k.vazot[0], id: 'v-3', titulli: 12 }, { ...k.vazot[0], id: 'v-4', shtuar: 'x' }],
      };
      const sa = Object.values(demtuar).reduce((s, l) => s + l.length, 0);
      const p = await ku.rikthe({ ...k, libra: [...k.libra, ...demtuar.libra], pozicionet: [...k.pozicionet, ...demtuar.pozicionet], idete: [...k.idete, ...demtuar.idete],
        rikujtimet: [...k.rikujtimet, ...demtuar.rikujtimet], seancat: [...k.seancat, ...demtuar.seancat], planet: [...k.planet, ...demtuar.planet], vazot: [...k.vazot, ...demtuar.vazot] });
      expect(p).toEqual({ libra: 2, idete: 2, planet: 1, seancat: 1, vazot: 2, libraPaSkedar: 2, vazotMeVend: 0, teAnashkaluara: sa });
      expect(await ku.eksporto(TANI)).toEqual(k);
    });

    test('text is cut to the limits; a paper book comes in without a file and is not counted as "pa skedar"; a missing title becomes a plain one', async () => {
      const k = klono(await burimi.eksporto(TANI));
      const gjate = 'a'.repeat(5000);
      const baze = { ...k, libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] };
      const p = await ku.rikthe({
        ...baze,
        libra: [{ id: 'leter-1', titulli: gjate, autori: null, lloji: 'leter', faqeGjithsej: 300, shtuar: TANI, mbaruar: null }, { id: 'pdf-1', titulli: '  ', autori: 'A', lloji: 'pdf', faqeGjithsej: null, shtuar: TANI, mbaruar: TANI }],
        idete: [{ ...k.idete[0], id: 'ide-gjate', liberId: 'leter-1', teksti: gjate, shenimi: gjate }],
      });
      expect(p).toEqual({ ...PA_ASGJE, libra: 2, idete: 1, libraPaSkedar: 1 });
      const librat = (await ku.listoLibrat()).map((x) => x.liber);
      expect(librat.find((l) => l.id === 'leter-1')).toMatchObject({ lloji: 'leter', skedari: null, faqeGjithsej: 300 });
      expect(librat.find((l) => l.id === 'leter-1')!.titulli.length).toBeLessThanOrEqual(200);
      expect(librat.find((l) => l.id === 'pdf-1')).toMatchObject({ titulli: 'Libër pa titull', mbaruar: TANI });
      const ide = (await ku.listoIdete())[0].ide;
      expect(ide.teksti).toHaveLength(1000);
      expect(ide.shenimi).toHaveLength(2000);
    });

    test('ideas, sessions and actions of a book that is nowhere are kept (rules 19, 28); a position or review without its parent is left out', async () => {
      const k = klono(await burimi.eksporto(TANI));
      const baze = { ...k, libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] };
      const p = await ku.rikthe({
        ...baze,
        pozicionet: [{ liberId: 'zhdukur', faqja: 1, cfi: null, perqind: 0.1, ndryshuar: TANI }],
        idete: [{ ...k.idete[0], liberId: 'zhdukur' }],
        rikujtimet: [{ ideId: 'ide-pa-prind', hapi: 1, radhaTjeter: null }],
        planet: [{ plan: { ...k.planet[0].plan, ideId: 'ide-pa-prind' }, liberId: 'zhdukur', krijuar: TANI }],
      });
      expect(p).toEqual({ ...PA_ASGJE, idete: 1, planet: 1 });
      const k2 = await ku.eksporto(TANI);
      expect(k2.pozicionet).toEqual([]);
      expect(k2.rikujtimet).toEqual([]);
      expect(k2.idete[0].liberId).toBe('zhdukur');
    });

    test('a review is added for an idea that is here and has none; not for one that has one', async () => {
      const k = klono(await burimi.eksporto(TANI));
      await ku.rikthe({ ...k, rikujtimet: [] }); // ideas without a review row
      expect((await ku.eksporto(TANI)).rikujtimet).toEqual([]);
      const p = await ku.rikthe(k);
      expect(p).toEqual(PA_ASGJE); // the review row is added although nothing is counted: the counts are books, ideas, actions, sessions, pots
      expect((await ku.eksporto(TANI)).rikujtimet).toEqual(k.rikujtimet);
      await ku.ruajRikujtimin({ ideId: b.idete[0], hapi: 4, radhaTjeter: null });
      await ku.rikthe(k);
      expect((await ku.eksporto(TANI)).rikujtimet).toEqual([{ ideId: b.idete[0], hapi: 4, radhaTjeter: null }]);
    });

    test.each([
      ['null', null], ['a number', 5], ['a string', 'ngjyhja-kopje'], ['an array', []], ['an empty object', {}],
      ['another kind', { lloji: 'tjeter', versioni: 1, libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] }],
      ['no version', { lloji: LLOJI_I_KOPJES, libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] }],
      ['a list missing', { lloji: LLOJI_I_KOPJES, versioni: 1, libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [] }],
      ['a list that is not a list', { lloji: LLOJI_I_KOPJES, versioni: 1, libra: {}, pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] }],
    ])('%s is not a backup: refused in plain words, nothing written', async (_e, hyrja) => {
      expect((await gabimi(ku.rikthe(hyrja))).mesazhi).toBe('Ky skedar nuk është kopje e Ngjyhjes. Emri i kopjes nis zakonisht me «ngjyhja-kopje».');
      expect((await ku.eksporto(TANI)).libra).toEqual([]);
    });

    test('a newer version is refused with its own message, nothing written', async () => {
      const k = klono(await burimi.eksporto(TANI));
      expect((await gabimi(ku.rikthe({ ...k, versioni: VERSIONI_I_KOPJES + 1 }))).mesazhi).toBe('Kjo kopje është bërë nga një version më i ri i Ngjyhjes. Përditëso aplikacionin.');
      expect((await ku.eksporto(TANI)).idete).toEqual([]);
      // an older or equal version is read
      expect((await ku.rikthe({ ...k, versioni: VERSIONI_I_KOPJES })).libra).toBe(2);
    });

    test('a backup of a bigger store restores whole and a second restore adds nothing', async () => {
      const k = klono(await burimi.eksporto(TANI));
      for (let i = 0; i < 150; i++) {
        k.idete.push({ ...k.idete[0], id: `ide-${i}`, teksti: `Fjali ${i}`, kapur: new Date(Date.UTC(2026, 0, 1 + (i % 300))).toISOString() });
        k.seancat.push({ ...k.seancat[0], id: `seanca-extra-${i}` });
      }
      const p = await ku.rikthe(k);
      expect(p).toMatchObject({ idete: 152, seancat: 151, teAnashkaluara: 0 });
      expect(await ku.rikthe(k)).toEqual(PA_ASGJE);
    });
  });

  describe(`${emri}: vendosSkedarin dhe libri pa skedar`, () => {
    let burimi: Depo, ku: Depo, b: Burimi;
    beforeEach(async () => {
      burimi = await n.hap(); ku = await n.hap();
      b = await mbushe(burimi, n);
      await ku.rikthe(klono(await burimi.eksporto(TANI)));
    });

    test('attaches a file of the same kind: the book comes back with its file and can be read; title, author, ideas stay', async () => {
      const l = await ku.vendosSkedarin(b.epub, n.skedar('epub'));
      expect(l).toMatchObject({ id: b.epub, titulli: 'Meditations', autori: 'Marcus Aurelius', lloji: 'epub', burimi: 'gutenberg:2680' });
      expect(l.skedari).toEqual(expect.any(String));
      expect((await ku.listoLibrat()).find((x) => x.liber.id === b.epub)?.liber).toEqual(l);
      expect((await ku.lexoSkedarin(b.epub)).length).toBeGreaterThan(100);
      expect(await ku.merrPozicionin(b.epub)).toMatchObject({ cfi: 'epubcfi(/6/4)' });
      expect((await ku.listoIdete({ liberId: b.epub })).length).toBe(1);
      const pdf = await ku.vendosSkedarin(b.pdf, n.skedar('pdf'));
      expect(pdf).toMatchObject({ id: b.pdf, lloji: 'pdf' });
    });
    test('a file of the other kind is refused with the kind named, and the book stays without a file', async () => {
      expect((await gabimi(ku.vendosSkedarin(b.pdf, n.skedar('epub')))).mesazhi).toBe('Ky libër ishte PDF. Zgjidh skedarin PDF.');
      expect((await gabimi(ku.vendosSkedarin(b.epub, n.skedar('pdf')))).mesazhi).toBe('Ky libër ishte EPUB. Zgjidh skedarin EPUB.');
      expect((await ku.listoLibrat()).every((x) => x.liber.skedari === null)).toBe(true);
    });
    test('refused: an unknown book, a book that has a file, a file that is no book, a file that is too big', async () => {
      await gabimi(ku.vendosSkedarin('nuk-ekziston', n.skedar('epub')));
      await ku.vendosSkedarin(b.epub, n.skedar('epub'));
      expect((await gabimi(ku.vendosSkedarin(b.epub, n.skedar('epub')))).mesazhi).toBe('Ky libër ka tashmë skedar.');
      expect((await gabimi(ku.vendosSkedarin(b.pdf, n.paLiber()))).mesazhi).toBe('Ky skedar nuk është PDF ose EPUB.');
      const madh = await gabimi(ku.vendosSkedarin(b.pdf, { ...n.skedar('pdf'), madhesia: MADHESIA_MAKS_LIBRIT + 1 }));
      expect(madh.mesazhi).toMatch(/shumë i madh/);
      expect((await ku.listoLibrat()).find((x) => x.liber.id === b.pdf)?.liber.skedari).toBeNull();
    });
    test('two attaches at the same moment: one wins, the other is refused, the book has one file', async () => {
      const r = await Promise.allSettled([ku.vendosSkedarin(b.epub, n.skedar('epub')), ku.vendosSkedarin(b.epub, n.skedar('epub'))]);
      expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
      expect(r.filter((x) => x.status === 'rejected')).toHaveLength(1);
      expect((await ku.listoLibrat()).find((x) => x.liber.id === b.epub)?.liber.skedari).not.toBeNull();
    });
    test('shtoLiber with the same burimi attaches the file to the book that has none and returns it; nothing else is added', async () => {
      const l = await ku.shtoLiber(n.skedar('epub'), { titulli: 'Titull tjeter', autori: 'Dikush', burimi: 'gutenberg:2680' });
      expect(l).toMatchObject({ id: b.epub, titulli: 'Meditations', autori: 'Marcus Aurelius' });
      expect(l.skedari).not.toBeNull();
      expect(await ku.listoLibrat()).toHaveLength(2);
      expect((await ku.lexoSkedarin(b.epub)).length).toBeGreaterThan(100);
      // and again: the book has its file now, so it is returned as it is
      const dyta = await ku.shtoLiber(n.skedar('epub'), { titulli: 'Edhe nje', autori: null, burimi: 'gutenberg:2680' });
      expect(dyta).toEqual(l);
      expect(await ku.listoLibrat()).toHaveLength(2);
    });
    test('shtoLiber with the same burimi but a PDF for an EPUB book is refused', async () => {
      await gabimi(ku.shtoLiber(n.skedar('pdf'), { titulli: 'x', autori: null, burimi: 'gutenberg:2680' }));
      expect((await ku.listoLibrat()).find((x) => x.liber.id === b.epub)?.liber.skedari).toBeNull();
    });
    test('without a burimi, a picked file is a new book as before (no attaching by guess)', async () => {
      const l = await ku.shtoLiber(n.skedar('pdf', 'Libri im.pdf'));
      expect(l.id).not.toBe(b.pdf);
      expect(await ku.listoLibrat()).toHaveLength(3);
    });
  });
}
