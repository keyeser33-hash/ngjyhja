// Version 1.21.0, the pure logic of the store: the order of the shelf and of the reviews with a wrong clock, names from file names, a restore that
// meets a book added by hand, and EPUBs that are damaged or locked by a shop.
import { TITULLI_BOSH, eshteEmriISkedarit, libriQePretSkedarin, llogaritRikujtimet, pastroTitullin, planifikoRikthimin, renditLibrat, vazoQePret, type GjendjaERikthimit, type IdeMeRikujtim, type RreshtiLiber, type RreshtiVazo } from '../src/te-dhenat/logjika';
import { lexoTeDhenatEEpub, pengesaEEpubit } from '../src/te-dhenat/titulliEpub';
import type { LiberNeRaft } from '../src/kontrata/depo';
import { LLOJI_I_KOPJES, VERSIONI_I_KOPJES } from '../src/kontrata/kopja';
import { KONTEJNERI, bejEpub, bejZip, emri } from './epub-prove';

const DITE = 86_400_000;
const TANI = '2026-12-27T10:00:00.000Z', MS = Date.parse(TANI);
const pas = (dite: number) => new Date(MS + dite * DITE).toISOString();
const rreshti = (id: string, p: Partial<RreshtiLiber> = {}): RreshtiLiber => ({ id, titulli: 'Meditime', autori: 'Mark Aureli', lloji: 'epub', skedari: null, faqe_gjithsej: null, shtuar: pas(-100), mbaruar: null, burimi: null, ...p });

describe('renditLibrat', () => {
  const libri = (id: string, shtuar: number, lexuar?: number): LiberNeRaft => ({
    liber: { id, titulli: id, autori: null, lloji: 'pdf', skedari: 's', faqeGjithsej: null, shtuar: pas(shtuar), mbaruar: null },
    pozicioni: lexuar === undefined ? null : { liberId: id, faqja: 1, cfi: null, perqind: 0.5, ndryshuar: pas(lexuar) },
  });
  const radha = (...l: LiberNeRaft[]) => renditLibrat(l, MS).map((x) => x.liber.id);
  test('a book added today stands above one read yesterday, and below one read since', () => {
    expect(radha(libri('dje', -50, -1), libri('iRi', -0.1), libri('sot', -50, 0))).toEqual(['sot', 'iRi', 'dje']);
  });
  test('a reading dated by a wrong clock does not nail its book to the top; a clock some minutes ahead is believed', () => {
    expect(radha(libri('ardhmja', -50, 300), libri('sot', -40, -0.01), libri('dje', -60, -1))).toEqual(['sot', 'dje', 'ardhmja']);
    expect(radha(libri('sot', -40, -0.01), libri('pakPara', -50, 0.01))).toEqual(['pakPara', 'sot']);
    expect(radha(libri('ngaE_ardhmja', 300), libri('dje', -60, -1))).toEqual(['dje', 'ngaE_ardhmja']);
  });
});

describe('llogaritRikujtimet', () => {
  const ide = (id: string, kapur: number, r: { hapi: number; dite: number } | null): IdeMeRikujtim => ({
    ide: { id, liberId: 'l', vendi: 'koka', teksti: 't', shenimi: null, faqja: null, cfi: null, kapur: pas(kapur) },
    titulliLibrit: null, rikujtim: r && { ide_id: id, hapi: r.hapi, radha_tjeter: pas(r.dite) },
  });
  const sot = (...i: IdeMeRikujtim[]) => llogaritRikujtimet(i, TANI);
  test('"Përsërite" of yesterday comes before a pile that has waited longer, oldest first inside each group', () => {
    const pirgu = Array.from({ length: 10 }, (_, n) => ide(`p${n}`, -60 + n, { hapi: 1, dite: -30 + n }));
    const r = sot(ide('paRresht', -90, null), ...pirgu, ide('perseritB', -20, { hapi: 0, dite: 0 }), ide('perseritA', -20, { hapi: 0, dite: -1 }));
    expect(r.sot.map((x) => x.ide.id)).toEqual(['perseritA', 'perseritB', 'paRresht', ...pirgu.map((x) => x.ide.id)]);
  });
  test('an idea never waits longer than its own step: dated by a clock that was a year ahead, it is due now', () => {
    const r = sot(ide('a', -5, { hapi: 1, dite: 370 }), ide('b', -5, { hapi: 1, dite: 7 }), ide('c', 300, null), ide('d', -5, { hapi: 3, dite: 90 }), ide('e', -5, { hapi: 4, dite: 370 }));
    expect(r.sot.map((x) => x.ide.id).sort()).toEqual(['a', 'c', 'e']);
    expect(r.tjetra).toBe(pas(7));
  });
});

describe('the name a file gives', () => {
  test.each([
    ['Vetë-shërimi 1912-1939.pdf', 'Vetë-shërimi 1912-1939'],
    ['Ismail Kadare - Kështjella.pdf', 'Ismail Kadare - Kështjella'],
    ['Libri_i parë-botimi_2.epub', 'Libri i parë-botimi 2'],
    ['marcus-aurelius-meditations.pdf', 'marcus aurelius meditations'],
    ['marcus-aurelius_meditations.pdf', 'marcus aurelius meditations'],
    [' marcus-aurelius .pdf', 'marcus aurelius'],
    ['- -.pdf', TITULLI_BOSH],
  ])('%s', (skedari, titulli) => { expect(pastroTitullin(skedari)).toBe(titulli); });

  test('a book from before 1.21.0, whose hyphens were taken away, is still known by its file', () => {
    expect(eshteEmriISkedarit('Vetë shërimi 1912 1939', 'Vetë-shërimi 1912-1939.epub')).toBe(true);
    expect(eshteEmriISkedarit('Vetë-shërimi 1912-1939 (2)', 'Vetë-shërimi 1912-1939.epub')).toBe(true);
    expect(eshteEmriISkedarit('Vetë shërimi', 'Vetë-shërimi 1912-1939.epub')).toBe(false);
    for (const titulli of ['Vetë shërimi 1912 1939', 'Vetë-shërimi 1912-1939']) {
      const pret = rreshti('p', { titulli, autori: null });
      expect(libriQePretSkedarin([pret, rreshti('t', { autori: null })], 'epub', 'Vetë-shërimi 1912-1939.epub', { titulli: null, autori: null })).toBe(pret);
    }
  });
});

describe('planifikoRikthimin: the same own EPUB on both phones', () => {
  const bosh = { libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] };
  const libriKopje = (id: string, p: object = {}) => ({ id, titulli: 'Meditime', autori: 'Mark Aureli', lloji: 'epub', faqeGjithsej: null, shtuar: pas(-200), mbaruar: null, burimi: null, ...p });
  const kopje = (libra: object[], p: object = {}) => ({ lloji: LLOJI_I_KOPJES, versioni: VERSIONI_I_KOPJES, krijuar: TANI, aplikacioni: '1', ...bosh, libra,
    idete: [{ id: 'i1', liberId: (libra[0] as { id: string }).id, vendi: 'koka', teksti: 'Fjali.', shenimi: null, faqja: null, cfi: null, kapur: pas(-150) }], ...p }) as never;
  const ketu = (libra: RreshtiLiber[], p: Partial<GjendjaERikthimit> = {}): GjendjaERikthimit => ({
    libra: libra.map((l) => [l.id, l.burimi ?? null, l] as const), pozicionet: [], ideteId: [], rikujtimet: [], seancatId: [], planetId: [], vazot: [], tehequrit: [], ...p });

  test('one here and one in the copy: no second book, and its sentences, sessions, actions and pot go to the book here', () => {
    const p = planifikoRikthimin(kopje([libriKopje('K', { titulli: ' meditime ' })], {
      seancat: [{ id: 's1', liberId: 'K', filloi: pas(-150), mbaroi: pas(-150), sekonda: 60, ngaPerqind: 0, deriPerqind: 0.1, ide: 0 }],
      planet: [{ plan: { id: 'p1', ideId: 'i1', veprimi: 'Bëje', afati: null, kryer: null, siShkoi: null }, liberId: 'K', krijuar: pas(-150) }],
      vazot: [{ id: 'v1', fusha: 'mendja', nendarja: 'qetesia', liberId: 'K', titulli: 'Meditime', autori: 'Mark Aureli', celesiFalas: null, shtuar: pas(-150), mbaruar: null }],
      pozicionet: [{ liberId: 'K', faqja: null, cfi: 'x', perqind: 0.4, ndryshuar: pas(-150) }],
    }), ketu([rreshti('A', { skedari: 'librat/a.bin' })]));
    expect(p.libra).toEqual([]);
    for (const r of [p.idete[0], p.seancat[0], p.planet[0], p.vazot[0], p.pozicionet[0]]) expect(r.liber_id).toBe('A');
    expect(p.permbledhja).toMatchObject({ libra: 0, libraPaSkedar: 0, idete: 1, seancat: 1, planet: 1, vazot: 1 });
  });
  test.each([
    ['two here', [libriKopje('K')], [rreshti('A'), rreshti('B')], {}],
    ['two in the copy', [libriKopje('K'), libriKopje('L')], [rreshti('A')], {}],
    ['the one here stands in the copy too, under another name', [libriKopje('K'), libriKopje('A', { titulli: 'Tjetër' })], [rreshti('A')], {}],
    ['another author', [libriKopje('K', { autori: 'Tjetër' })], [rreshti('A')], {}],
    ['no author on either', [libriKopje('K', { autori: null })], [rreshti('A', { autori: null })], {}],
    ['a PDF', [libriKopje('K', { lloji: 'pdf' })], [rreshti('A', { lloji: 'pdf' })], {}],
    ['an EPUB here, a PDF in the copy', [libriKopje('K', { lloji: 'pdf' })], [rreshti('A')], {}],
    ['a free book here', [libriKopje('K')], [rreshti('A', { burimi: 'gutenberg:1' })], {}],
    ['a book without a title', [libriKopje('K', { titulli: TITULLI_BOSH })], [rreshti('A', { titulli: TITULLI_BOSH })], {}],
    ['sentences here still point at the book of the copy', [libriKopje('K')], [rreshti('A')], { lidhjet: ['K'] }],
  ] as [string, object[], RreshtiLiber[], Partial<GjendjaERikthimit>][])('%s: both stay', (_e, libra, raft, g) => {
    const p = planifikoRikthimin(kopje(libra), ketu(raft, g));
    expect(p.libra.map((l) => l.id)).toContain('K');
    expect(p.idete[0].liber_id).toBe('K');
  });
  test('a place or a read mark that was further in the copy is left, and counted once for each book', () => {
    const libra = [libriKopje('A', { mbaruar: pas(-120) }), libriKopje('B'), libriKopje('C'), libriKopje('D', { mbaruar: pas(-120) }), libriKopje('E')];
    const vendi = (liberId: string, perqind: number) => ({ liberId, faqja: 1, cfi: null, perqind, ndryshuar: pas(-150) });
    const raft = [rreshti('A'), rreshti('B'), rreshti('C'), rreshti('D', { mbaruar: pas(-1) }), rreshti('E')];
    const p = planifikoRikthimin(kopje(libra, { pozicionet: [vendi('A', 1), vendi('B', 0.72), vendi('C', 0.3), vendi('E', 0.5)] }), ketu(raft, { pozicionet: [['A', 0.01], ['B', 0.01], ['C', 0.302]] }));
    expect(p.permbledhja.vendetELena).toBe(2); // A and B; C stands at the same 30%, D is read here too, E had no place and gets one
    expect(p.pozicionet.map((r) => r.liber_id)).toEqual(['E']);
  });
  describe('the read mark of the copy, when its book stands here as another row', () => {
    const KUR = pas(-7);
    const vendi = (liberId: string, perqind: number) => ({ liberId, faqja: null, cfi: 'x', perqind, ndryshuar: pas(-150) });
    const plani = (burimi: string | null, p: Partial<GjendjaERikthimit> = {}, ketuP: Partial<RreshtiLiber> = {}) =>
      planifikoRikthimin(kopje([libriKopje('K', { burimi, mbaruar: KUR })], { pozicionet: [vendi('K', 1)] }), ketu([rreshti('A', { burimi, ...ketuP })], p));
    test.each([['by its name', null], ['by its key', 'gutenberg:2680']])('%s, never opened here: it takes the mark together with the place, and nothing was left', (_e, burimi) => {
      const p = plani(burimi);
      expect([p.libra, p.mbaruar, p.pozicionet.map((r) => [r.liber_id, r.perqind]), p.tehequrit]).toEqual([[], [{ id: 'A', kur: KUR }], [['A', 1]], null]);
      expect(p.permbledhja).not.toHaveProperty('vendetELena');
    });
    test.each([['by its name', null, {}], ['by its key', 'gutenberg:2680', { burimi: 'gutenberg:2680' }]])('%s, opened here: it goes on unread from its own place, and its ring is kept beside it', (_e, burimi, celesi) => {
      const p = plani(burimi, { pozicionet: [['A', 0.01]] });
      expect([p.mbaruar, p.pozicionet, p.tehequrit]).toEqual([[], [], [{ id: 'A', mbaruar: KUR, ...celesi }]]);
      expect(p.permbledhja.vendetELena).toBe(1);
      const perseri = plani(burimi, { pozicionet: [['A', 0.01]], tehequrit: p.tehequrit as never });
      expect([perseri.mbaruar, perseri.tehequrit]).toEqual([[], null]); // the same copy again
    });
    test('a mark or a ring that is here already stays the one there is', () => {
      const ketuMbaruar = plani(null, {}, { mbaruar: pas(-1) });
      expect([ketuMbaruar.mbaruar, ketuMbaruar.tehequrit]).toEqual([[], null]);
      const meUnaze = plani(null, { tehequrit: [{ id: 'A', mbaruar: pas(-30) }] });
      expect([meUnaze.mbaruar, meUnaze.tehequrit]).toEqual([[], null]);
    });
    test('the very book of the copy speaks for itself: marked unread here after the copy was made, it stays unread', () => {
      for (const pozicionet of [[], [['K', 1]]] as [string, number][][]) {
        const p = planifikoRikthimin(kopje([libriKopje('K', { mbaruar: KUR })], { pozicionet: [vendi('K', 1)] }), ketu([rreshti('K')], { pozicionet }));
        expect([p.mbaruar, p.tehequrit]).toEqual([[], null]);
        expect(p.permbledhja.vendetELena).toBe(pozicionet.length ? 1 : undefined); // without a place here there is none that stayed
      }
    });
  });
  test('nothing left behind: the summary does not speak of it', () => {
    expect(planifikoRikthimin(kopje([libriKopje('A')]), ketu([rreshti('A')])).permbledhja).not.toHaveProperty('vendetELena');
  });
  test('the name of a removed book stays for its place in the plan alone', () => {
    const p = planifikoRikthimin(kopje([libriKopje('X')], { idete: [], vazot: [{ id: 'v1', fusha: 'mendja', nendarja: 'qetesia', liberId: 'H', titulli: 'I hequr', autori: null, celesiFalas: null, shtuar: pas(-150), mbaruar: null }],
      titujtEHequr: [{ id: 'H', titulli: 'I hequr', autori: null, lloji: 'pdf' }] }), ketu([]));
    expect(p.titujtEHequr).toEqual([{ id: 'H', titulli: 'I hequr', autori: null, lloji: 'pdf' }]);
  });
});

describe('vazoQePret', () => {
  const vazo = (id: string, p: Partial<RreshtiVazo> = {}): RreshtiVazo => ({ id, fusha: 'mendja', nendarja: 'psikologjia', liber_id: null, titulli: 'meditime', autori: null, celesi_falas: null, shtuar: pas(-9), mbaruar: null, ...p });
  const ku = { liberId: 'L', fusha: 'mendja', nendarja: 'qetesia' };
  const L = rreshti('L');
  test('the one title for later of that field, with its author or none, gets the book', () => {
    for (const autori of [null, ' MARK  Aureli ']) {
      expect(vazoQePret(ku, [vazo('v', { autori }), vazo('t', { titulli: 'Tjetër' })], [L])).toEqual({ ...vazo('v'), nendarja: 'qetesia', liber_id: 'L', titulli: 'Meditime', autori: 'Mark Aureli' });
    }
    expect(vazoQePret(ku, [vazo('v', { liber_id: 'zhdukur' })], [L])).toMatchObject({ id: 'v', liber_id: 'L' }); // its book left the shelf
  });
  test.each([
    ['two fit', [vazo('v'), vazo('w')]],
    ['another field', [vazo('v', { fusha: 'trupi', nendarja: 'gjumi' })]],
    ['another author', [vazo('v', { autori: 'Seneka' })]],
    ['a free book', [vazo('v', { celesi_falas: 'gutenberg:1' })]],
    ['a book of the shelf', [vazo('v', { liber_id: 'T' })]],
    ['the book has its place already', [vazo('v'), vazo('w', { fusha: 'trupi', nendarja: 'gjumi', liber_id: 'L' })]],
  ])('%s: none', (_e, vazot) => { expect(vazoQePret(ku, vazot, [L, rreshti('T')])).toBeNull(); });
});

describe('pengesaEEpubit', () => {
  beforeEach(() => { jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
  afterEach(() => { jest.restoreAllMocks(); });
  const lexues = (b: Uint8Array) => ({ madhesia: b.length, lexo: async (nga: number, sa: number) => b.subarray(nga, nga + sa) });
  const MIMETYPE = { emri: 'mimetype', bajtat: 'application/epub+zip', paNgjeshje: true };
  const mbrojtur = (...h: [string | null, string][]) => bejZip([MIMETYPE, { emri: 'META-INF/container.xml', bajtat: KONTEJNERI() }, { emri: 'META-INF/encryption.xml', bajtat:
    `<?xml version="1.0"?><encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">${h.map(([a, uri]) =>
      `<enc:EncryptedData>${a === null ? '' : `<enc:EncryptionMethod Algorithm="${a}"/>`}<enc:CipherData><enc:CipherReference URI="${uri}"/></enc:CipherData></enc:EncryptedData>`).join('')}</encryption>` }]);
  const AES = 'http://www.w3.org/2001/04/xmlenc#aes128-cbc', IDPF = 'http://www.idpf.org/2008/embedding', ADOBE = 'http://ns.adobe.com/pdf/enc#RC';

  test('a whole book has none', async () => { expect(await pengesaEEpubit(lexues(bejEpub(emri('Meditime'))))).toBeNull(); });
  test('cut short, or without the file that says where the book begins: damaged', async () => {
    const b = bejEpub(emri('Meditime'));
    for (const x of [b.subarray(0, b.length >> 1), b.subarray(0, b.length - 30), bejZip([MIMETYPE])]) expect(await pengesaEEpubit(lexues(x))).toBe('demtuar');
  });
  test('bytes after the end of the archive, few or many: a whole book, as the reader itself finds; cut in half it is damaged all the same', async () => {
    const b = bejEpub(emri('Meditime', 'Mark Aureli'));
    const meBisht = (sa: number, pjesa = b) => { const x = new Uint8Array(pjesa.length + sa); x.set(pjesa); return x; };
    const FUNDI = 65_557, HAPI = 1024 * 1024; // what is read first, and each step back after it: the end record also stands across a border
    for (const sa of [1_000, 70_000, FUNDI - 22, FUNDI - 21, FUNDI - 10, FUNDI, FUNDI + HAPI - 40, FUNDI + HAPI - 21, FUNDI + HAPI - 5, 3 * HAPI]) {
      expect([sa, await pengesaEEpubit(lexues(meBisht(sa)))]).toEqual([sa, null]);
      expect(await lexoTeDhenatEEpub(lexues(meBisht(sa)))).toEqual({ titulli: 'Meditime', autori: 'Mark Aureli' });
    }
    for (const sa of [0, 70_000, 2 * HAPI]) expect(await pengesaEEpubit(lexues(meBisht(sa, b.subarray(0, b.length >> 1))))).toBe('demtuar');
    let here = 0;
    expect(await pengesaEEpubit({ madhesia: b.length + 200_000, lexo: async (_nga, sa) => { if (here++) throw new Error('EIO'); return new Uint8Array(sa); } })).toBeNull();
  });
  test('chapters locked by a shop: locked; scrambled fonts, or a picture alone: an open book', async () => {
    expect(await pengesaEEpubit(lexues(mbrojtur([IDPF, 'OEBPS/f.otf'], [AES, 'OEBPS/k1.xhtml'])))).toBe('kycur');
    expect(await pengesaEEpubit(lexues(mbrojtur([null, 'OEBPS/k1.html'])))).toBe('kycur');
    for (const h of [[IDPF, 'OEBPS/f.otf'], [ADOBE, 'OEBPS/f.ttf'], [AES, 'OEBPS/kopertina.jpg']] as [string, string][]) expect(await pengesaEEpubit(lexues(mbrojtur(h)))).toBeNull();
  });
  test('what cannot be known is not called damage: a read that fails or stops, a size that is not given, a list kept in the large form', async () => {
    const b = bejEpub(emri('Meditime'));
    expect(await pengesaEEpubit({ madhesia: b.length, lexo: async () => { throw new Error('EIO'); } })).toBeNull();
    expect(await pengesaEEpubit({ madhesia: b.length, lexo: async () => new Uint8Array(0) })).toBeNull();
    expect(await pengesaEEpubit({ ...lexues(b), madhesia: 0 })).toBeNull();
    const zip64 = Uint8Array.from(b);
    zip64.fill(0xff, b.length - 6, b.length - 2);
    expect(await pengesaEEpubit(lexues(zip64))).toBeNull();
  });
});
