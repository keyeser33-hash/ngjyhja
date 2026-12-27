// Libra falas and the plan in 1.21.0, without a screen: names from the catalogue, a slow line, a phone that slept, a book that is gone, the search on
// our own shelf, and what the plan says and offers.
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import { GabimDepoje, MADHESIA_MAKS_LIBRIT, type Depo, type LiberNeRaft } from '../src/kontrata/depo';
import type { Liber } from '../src/kontrata/modeli';
import { GABIM_SHUME_I_MADH } from '../src/kontrata/ndihmese';
import type { Vazo, VazoNeFushe } from '../src/kontrata/plani';
import { KERKIMI_MAKS, RAFTI_I_KURUAR, type LiberFalas } from '../src/kontrata/rafti';
import * as P from '../src/ekranet/logjikaEPlanit';
import * as R from '../src/ekranet/logjikaERaftit';
import { emriIAutorit, gabimNukGjendet, liberaNgaGutendex, titulliNgaKatalogu } from '../src/rafti/logjika';
import { krijoRaftinMe, type Platforma } from '../src/rafti/rafti';

const EPUB = new Uint8Array(readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')));

describe('names as the catalogue writes them (te-dhenat-4)', () => {
  test.each([
    ['Peter Pan : $b [Peter and Wendy]', 'Peter Pan: Peter and Wendy'],
    ['The silent Baltic : $b or, Detained near Kiel', 'The silent Baltic: or, Detained near Kiel'],
    ['Liebe ist ewig : $b Roman', 'Liebe ist ewig: Roman'],
    ['Win $a million', 'Win $a million'],
    ['The Souls of Black Folk', 'The Souls of Black Folk'],
    ['Boston : $b ', 'Boston'],
  ])('title %s', (nga, te) => expect(titulliNgaKatalogu(nga)).toBe(te));
  test.each([
    ['Wells, H. G. (Herbert George)', 'H. G. Wells'],
    ['Du Bois, W. E. B. (William Edward Burghardt)', 'W. E. B. Du Bois'],
    ['Richmond, W. B. (William Blake), Sir', 'W. B. Richmond'],
    ['Leonardo, da Vinci', 'Leonardo da Vinci'],
    ['Augustine, of Hippo, Saint', 'Augustine of Hippo'],
    ['Thomas, à Kempis', 'Thomas à Kempis'],
    ['Marcus Aurelius, Emperor of Rome', 'Marcus Aurelius'],
    ['Sunzi, active 6th century B.C.', 'Sunzi'],
    ['Tolstoy, Leo, graf', 'Leo Tolstoy'],
    ['Polenz, Wilhelm von', 'Wilhelm von Polenz'],
    ['Brooks, Van Wyck, 1886-1963', 'Van Wyck Brooks'],
    ['Sutphen, Van Tassel', 'Van Tassel Sutphen'],
    ['Miller, De Witt Clinton', 'De Witt Clinton Miller'],
  ])('author %s', (nga, te) => expect(emriIAutorit(nga)).toBe(te));
});

describe('a download on a slow line (te-dhenat-10, biblioteka-33)', () => {
  const l: LiberFalas = { celesi: 'gutenberg:16', burimi: 'gutenberg', titulli: 'T', autori: null, gjuha: 'en', faqja: '' };
  let ora: number;
  beforeEach(() => { jest.useFakeTimers({ now: 0 }); ora = 0; });
  afterEach(() => jest.useRealTimers());
  const kalo = async (ms: number) => { ora += ms; await jest.advanceTimersByTimeAsync(ms); };

  /** An answer whose body comes in parts, each when the test says so. */
  function rrjeti(pergjigja: { status?: number; kokat?: Record<string, string> } = {}) {
    let po: ((x: { done: boolean; value?: Uint8Array }) => void) | null = null, jo: ((e: unknown) => void) | null = null;
    const radha: { done: boolean; value?: Uint8Array }[] = [];
    const g = { sinjali: undefined as AbortSignal | undefined, lexime: 0 };
    const sjell = (x: { done: boolean; value?: Uint8Array }) => { if (po) { const f = po; po = null; f(x); } else radha.push(x); };
    const f = (async (_: unknown, init?: RequestInit) => {
      g.sinjali = init?.signal ?? undefined;
      g.sinjali?.addEventListener('abort', () => jo?.(new Error('aborted')));
      const status = pergjigja.status ?? 200;
      return {
        ok: status < 400, status, headers: { get: (k: string) => pergjigja.kokat?.[k] ?? null },
        body: { getReader: () => ({ read: () => { g.lexime += 1; const x = radha.shift(); return x ? Promise.resolve(x) : new Promise((a, b) => { po = a; jo = b; }); } }) },
      };
    }) as unknown as typeof fetch;
    return { f, g, pjese: (b: Uint8Array) => sjell({ done: false, value: b }), fund: () => sjell({ done: true }) };
  }
  function rafti(f: typeof fetch, platforma: Partial<Platforma> = {}) {
    const shtoLiber = jest.fn(async (s: { base64?: string }) => ({ id: 'i-ri', titulli: 'T', bajte: s.base64 }) as unknown as Liber);
    const depo = { listoLibrat: async () => [], shtoLiber } as unknown as Depo;
    const p: Platforma = { dergoUserAgent: false, merrFetch: () => f, pergatitSkedarin: async (b, emri) => ({ skedari: { emri, madhesia: b.length, base64: String(b.length) }, pastro: () => undefined }), ...platforma };
    return { r: krijoRaftinMe(depo, p), shtoLiber };
  }
  const fundi = (p: Promise<unknown>) => { const x: { v?: unknown; e?: GabimDepoje } = {}; p.then((v) => { x.v = v; }, (e: GabimDepoje) => { x.e = e; }); return x; };

  test('goes on for as long as something comes, past two minutes', async () => {
    const n = rrjeti(), { r, shtoLiber } = rafti(n.f);
    const x = fundi(r.shkarko(l));
    const hapi = Math.ceil(EPUB.length / 10);
    for (let i = 0; i < 10; i++) { await kalo(25_000); n.pjese(EPUB.slice(i * hapi, (i + 1) * hapi)); }
    expect(ora).toBeGreaterThan(200_000);
    n.fund(); await kalo(0);
    expect(x.e).toBeUndefined();
    expect(shtoLiber).toHaveBeenCalledWith(expect.objectContaining({ madhesia: EPUB.length }), expect.anything());
  });
  test('is given up when nothing comes for half a minute, and says that the source is slow', async () => {
    const n = rrjeti(), { r } = rafti(n.f);
    const x = fundi(r.shkarko(l));
    await kalo(0); n.pjese(EPUB.slice(0, 100)); await kalo(29_000);
    expect(x.e).toBeUndefined();
    await kalo(1_500);
    expect(x.e?.message).toBe('Gutenberg po zgjat shumë. Provo përsëri më vonë.');
    expect(n.g.sinjali?.aborted).toBe(true);
  });
  test('the time the phone slept is not counted', async () => {
    const n = rrjeti(), { r } = rafti(n.f);
    const x = fundi(r.shkarko(l));
    await kalo(0); n.pjese(EPUB.slice(0, 100)); await kalo(0);
    jest.setSystemTime(ora + 10 * 60_000); // the clock went on, the timers did not
    await kalo(30_000);
    expect(x.e).toBeUndefined();
    n.pjese(EPUB.slice(100)); n.fund(); await kalo(0);
    expect(x.v).toMatchObject({ id: 'i-ri' });
  });
  test('a file over the limit is given up where it passes it, not at its end', async () => {
    const n = rrjeti(), { r } = rafti(n.f);
    const x = fundi(r.shkarko(l));
    const e = new Uint8Array(MADHESIA_MAKS_LIBRIT / 4);
    for (let i = 0; i < 20; i++) n.pjese(e);
    await kalo(0);
    expect(x.e?.message).toBe(GABIM_SHUME_I_MADH);
    expect(n.g.lexime).toBe(5);
    expect(n.g.sinjali?.aborted).toBe(true);
  });
  test.each([404, 410])('%i: the book is not there any more, so "Provo përsëri" is not offered', async (status) => {
    const x = fundi(rafti(rrjeti({ status }).f).r.shkarko(l)); await kalo(0);
    expect(x.e?.message).toBe('Ky libër nuk gjendet më te Gutenberg.');
    expect(R.mundetPerseri(x.e?.message ?? '')).toBe(false);
  });
  test('a full phone says how much to free', async () => {
    const n = rrjeti(), { r } = rafti(n.f, { pergatitSkedarin: async () => { throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' }); } });
    const x = fundi(r.shkarko(l));
    await kalo(0); n.pjese(EPUB); n.fund(); await kalo(0);
    expect(x.e?.message).toMatch(/MB/);
  });
});

describe('the search in Libra falas', () => {
  const k = { pyetja: 'Seneka', burimi: 'gutenberg' } as const;
  test('looks at our own shelf too, without accents and in any order of the words (biblioteka-10)', () => {
    const titujt = (x: string) => R.kerkoNeRaftinTone(RAFTI_I_KURUAR, x).map((l) => l.titulli);
    expect(titujt('seneka')).toContain('Minor Dialogues');
    expect(titujt('CICERONI')).toContain('On Friendship and Old Age');
    expect(titujt('frasheri naim').length).toBeGreaterThan(0);
    expect(titujt('neka')).toEqual([]); // the start of a word, not its middle
    expect(titujt('  ')).toEqual([]);
  });
  test('an empty answer names what was asked and where to try, in the same words for the ear (tekstet-12)', () => {
    expect(R.tekstiPaRezultate(k)).toBe('Asnjë libër me «Seneka» te Gutenberg. Provo mbiemrin e autorit ose titullin në anglisht.');
    expect(R.tekstiPaRezultate({ ...k, burimi: 'wikisource' })).toBe('Asnjë libër me «Seneka» te Wikisource. Provo mbiemrin e autorit ose një fjalë të titullit.');
    expect(R.njoftimIKerkimit({ lloji: 'bosh' }, k)).toBe(R.tekstiPaRezultate(k));
  });
  test('a list that was cut says so, a long one that may have been says so too, a short one does not (biblioteka-19, te-dhenat-5)', () => {
    const libra = Array.from({ length: KERKIMI_MAKS }, (_, i): LiberFalas => ({ celesi: `gutenberg:${i + 1}`, burimi: 'gutenberg', titulli: `L${i}`, autori: null, gjuha: 'en', faqja: '' }));
    expect(R.njoftimIKerkimit({ lloji: 'rezultate', libra }, k)).toBe(`U gjetën ${KERKIMI_MAKS} libra. Këta janë ${KERKIMI_MAKS} të parët. Shto një fjalë që ta ngushtosh.`);
    const nga = (o: Record<string, unknown>[]) => R.kufiriIKerkimit({ lloji: 'rezultate', libra: liberaNgaGutendex({ count: 1200, results: o }) ?? [] });
    const raw = libra.map((l, i) => ({ id: i + 1, title: l.titulli, authors: [], languages: ['en'], copyright: false, formats: { 'application/epub+zip': 'x' } }));
    expect(nga(raw)).toMatch(/^Këta janë 32 të parët/);
    // one of the 32 answers of the source is an audio book and is left out: the list is shorter, and cut all the same
    expect(nga([{ ...raw[0], formats: { 'audio/mpeg': 'x' } }, ...raw.slice(1)])).toBe('Mund të ketë edhe të tjerë. Shto një fjalë që ta ngushtosh.');
    expect(nga(raw.slice(0, 3))).toBeNull();
    expect(R.kufiriIKerkimit({ lloji: 'bosh' })).toBeNull();
    // what stands in our own shelf above is not counted twice
    expect(R.njoftimIKerkimit({ lloji: 'rezultate', libra: libra.slice(0, 3) }, k, libra.slice(0, 1))).toBe('U gjetën 2 libra te Gutenberg.');
  });
  test('"Provo përsëri" stands only where it can help (biblioteka-33)', () => {
    expect(R.mundetPerseri('Gutenberg nuk u përgjigj. Provo përsëri më vonë.')).toBe(true);
    for (const m of [gabimNukGjendet('wikisource'), GABIM_SHUME_I_MADH]) expect(R.mundetPerseri(m)).toBe(false);
  });
});

describe('the plan', () => {
  const kuruar = RAFTI_I_KURUAR.map((x) => ({ titulli: x.titulli, librat: [...x.librat] }));
  const tani = new Date(2026, 11, 27, 12);
  const libri = (id: string, o: Partial<Liber> = {}, perqind: number | null = null): LiberNeRaft => ({
    liber: { id, titulli: `Libri ${id}`, autori: null, lloji: 'epub', skedari: 'x', faqeGjithsej: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, burimi: null, ...o },
    pozicioni: perqind === null ? null : { liberId: id, faqja: null, cfi: 'x', perqind, ndryshuar: '2026-12-20T00:00:00.000Z' } as LiberNeRaft['pozicioni'],
  });
  const vazo = (liberId: string | null, o: Partial<Vazo> = {}): VazoNeFushe => ({ vazo: { id: `v-${liberId ?? o.titulli}`, fusha: 'mendja', nendarja: 'qetesia', liberId, titulli: 'T', autori: null, celesiFalas: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, ...o }, liberId });
  const kartat = (vazot: VazoNeFushe[], libra: LiberNeRaft[], seancat: unknown[] = []) => P.rekomandimet({ vazot, libra, idete: [], seancat: seancat as never, kuruar, tani });

  test('a free book found by a search comes back after it was removed, also from the plan (biblioteka-12)', () => {
    const v = vazo(null, { titulli: 'Essays', autori: 'Emerson', celesiFalas: 'wikisource:Essays' });
    const h = P.hartaELibrave([]);
    expect(P.veprimiIVazos(v, h, kuruar)).toEqual({ lloji: 'shkarko', liber: { celesi: 'wikisource:Essays', burimi: 'wikisource', titulli: 'Essays', autori: 'Emerson', gjuha: null, faqja: '' } });
    expect(P.veprimiIVazos(vazo(null, { celesiFalas: 'x:1' }), h, kuruar)).toBeNull();
    // the same for one that is on the shelf without its file
    expect(P.veprimiIVazos(vazo('a'), P.hartaELibrave([libri('a', { skedari: null as never, burimi: 'gutenberg:9999' })]), kuruar)).toMatchObject({ lloji: 'shkarko', liber: { celesi: 'gutenberg:9999' } });
  });
  test('a date of another year says its year (biblioteka-14)', () => {
    expect(P.tekstiIGjendjes({ lloji: 'lexuar', kur: '2025-12-12T10:00:00.000Z' }, tani)).toBe('I lexuar · 12 dhj 2025');
    expect(P.tekstiIGjendjes({ lloji: 'lexuar', kur: '2026-12-12T10:00:00.000Z' }, tani)).toBe('I lexuar · 12 dhj');
    const f = kartat([vazo('a')], [libri('a', {}, 0.1)], [{ id: 's', liberId: 'a', filloi: '2025-12-20T10:00:00.000Z', mbaroi: '2025-12-20T10:10:00.000Z', minuta: 10 }]);
    expect(f.find((x) => x.celesi === 'ftese')?.tekst).toContain('më 20 dhj 2025.');
  });
  test('a book at its end is offered as finished on the plan itself, and only until it is marked', () => {
    const k = kartat([vazo('a'), vazo('b')], [libri('a', {}, 0.99), libri('b', {}, 0.4)]);
    expect(k).toEqual([expect.objectContaining({ celesi: 'mbarim', tekst: 'Je te fundi i «Libri a».', veprimi: { lloji: 'mbaro', liberId: 'a', titulli: 'Libri a', etiketa: 'E mbarova' } })]);
    expect(kartat([vazo('a')], [libri('a', { mbaruar: '2026-12-21T00:00:00.000Z' }, 0.99)])).toEqual([]);
  });
  test('reading at 97.9% says 97%, as everywhere (rule 200)', () => {
    expect(P.tekstiIGjendjes({ lloji: 'lexim', perqind: 0.979 })).toBe('Në lexim · 97%');
  });
  test('only a title in the reader\'s own words can be written again (biblioteka-23)', () => {
    const h = P.hartaELibrave([libri('a')]);
    expect([vazo(null), vazo(null, { celesiFalas: 'gutenberg:1' }), vazo('a')].map((v) => P.ePerMeVone(v, h))).toEqual([true, false, false]);
  });
  test('what a download ended with, in words', () => {
    const l = { id: '1', titulli: 'X' } as Liber, vendi = { fusha: 'mendja', nendarja: 'qetesia' } as const;
    expect(P.lajmiIFundit({ lloji: 'gati', celesi: 'c', liber: l, vendosur: false })).toEqual({ teksti: '«X» u shtua në raft.', liber: { id: '1', titulli: 'X' } });
    expect(P.lajmiIFundit({ lloji: 'gati', celesi: 'c', liber: l, vendi, vendosur: true }, true)?.teksti).toBe('«X» u shtua në raft dhe te Mendja.');
    // seen coming in its field, and asked for without a place: the field says how it gets there
    expect(P.lajmiIFundit({ lloji: 'gati', celesi: 'c', liber: l, vendosur: false }, true)?.teksti).toBe('«X» u shtua në raft. Vendose këtu nga «Shto», «Nga rafti».');
    expect(P.lajmiIFundit({ lloji: 'gati', celesi: 'c', liber: l, vendi, vendosur: false })).toMatchObject({ gabim: true, teksti: expect.stringContaining('nuk u vendos te Mendja') });
    expect(P.lajmiIFundit({ lloji: 'gabim', celesi: 'c', titulli: 'X', mesazhi: 'M.' })).toEqual({ teksti: '«X» nuk u shkarkua. M.', gabim: true });
    expect(P.lajmiIFundit({ lloji: 'ndalur', celesi: 'c' })).toBeNull();
  });
  test('a file of a book that had a place says that it moved', () => {
    const q = { fusha: 'mendja', nendarja: 'qetesia' } as const, k = { fusha: 'paraja', nendarja: 'kursimi' } as const;
    expect(P.njoftimINgaTelefoni('X', q, null)).toBe(P.njoftimIShtimit('X', 'qetesia', 'mendja'));
    expect(P.njoftimINgaTelefoni('X', q, q)).toMatch(/është tashmë te Mendja/);
    expect(P.njoftimINgaTelefoni('X', q, k)).toMatch(/^«X» kaloi nga Paraja.* te Mendja/);
  });
});
