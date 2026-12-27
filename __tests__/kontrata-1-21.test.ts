// The shared pieces of 1.21.0 (rules 200 to 211): numbers, days, deadlines, spoken lines, kinds of files, and downloads that outlive a screen.
import { GabimDepoje } from '../src/kontrata/depo';
import { eshtePaVend, mesazhiPaVend } from '../src/kontrata/gabimet';
import type { Liber, Seanca } from '../src/kontrata/modeli';
import { bashkoPerZe, ditaEAfatit, ditaVendore, llojiNgaKoka, ndajSeancen, pasRikujtimit, rikujtimiFillestar, sekondatSipasDites } from '../src/kontrata/ndihmese';
import { njeHapMbrapa, thellesia } from '../src/kontrata/navigimi';
import type { LiberFalas } from '../src/kontrata/rafti';
import type { FundiIShkarkimit } from '../src/kontrata/shkarkimet';
import { krijoShkarkimet } from '../src/rafti';

const seanca = (filloi: Date | string, mbaroi: Date | string, sekonda: number): Seanca => ({
  id: 's', liberId: 'l', filloi: typeof filloi === 'string' ? filloi : filloi.toISOString(), mbaroi: typeof mbaroi === 'string' ? mbaroi : mbaroi.toISOString(), sekonda,
} as Seanca);

describe('reading across midnight (rule 202)', () => {
  test('is divided by the clock, and the sum stays the session\'s own', () => {
    const s = seanca(new Date(2026, 11, 7, 23, 40), new Date(2026, 11, 8, 0, 20), 2400);
    expect(ndajSeancen(s)).toEqual([{ dita: '2026-12-07', sekonda: 1200 }, { dita: '2026-12-08', sekonda: 1200 }]);
    expect(Object.values(sekondatSipasDites([s, s])).reduce((a, b) => a + b, 0)).toBe(4800);
  });
  test('a bedtime reader keeps every evening', () => {
    const net = [7, 8, 9, 10].map((d) => seanca(new Date(2026, 11, d, 23, 50), new Date(2026, 11, d + 1, 0, 10), 1200));
    expect(Object.keys(sekondatSipasDites(net)).sort()).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
  });
  test('a few seconds on the other side are not a day of their own', () => {
    expect(ndajSeancen(seanca(new Date(2026, 11, 7, 23, 59, 50), new Date(2026, 11, 8, 0, 20), 1210))).toEqual([{ dita: '2026-12-08', sekonda: 1210 }]);
    expect(ndajSeancen(seanca(new Date(2026, 11, 7, 23, 59, 50), new Date(2026, 11, 8, 0, 0, 12), 22))).toEqual([{ dita: '2026-12-08', sekonda: 22 }]);
  });
  test('a missing, unreadable, late or far too early beginning leaves everything on the day it ended', () => {
    const fund = new Date(2026, 11, 8, 0, 20);
    for (const f of ['', 'nuk është datë', new Date(2026, 11, 8, 3).toISOString(), new Date(2020, 0, 1).toISOString()]) expect(ndajSeancen(seanca(f, fund, 600))).toEqual([{ dita: '2026-12-08', sekonda: 600 }]);
    expect(ndajSeancen(seanca(fund, 'x', 600))).toEqual([]);
    expect(ndajSeancen({ ...seanca(new Date(2026, 11, 7, 23), fund, 0), sekonda: Number.NaN })).toEqual([{ dita: '2026-12-08', sekonda: 0 }]);
  });
  test('the night of a clock change too', () => {
    const p = ndajSeancen(seanca(new Date(2026, 9, 24, 23, 0), new Date(2026, 9, 25, 4, 0), 21600)); // 6 real hours: one before midnight, five after
    expect(p).toEqual([{ dita: '2026-10-24', sekonda: 3600 }, { dita: '2026-10-25', sekonda: 18000 }]);
  });
});

describe('review days are calendar days', () => {
  test('across the clock changes of 2026 an idea comes back on the next day, at the same hour', () => {
    const t = new Date(2026, 9, 25, 0, 10);
    expect(ditaVendore(rikujtimiFillestar('i', t.toISOString()).radhaTjeter as string)).toBe('2026-10-26');
    expect(ditaVendore(pasRikujtimit({ ideId: 'i', hapi: 2, radhaTjeter: null }, false, t).radhaTjeter as string)).toBe('2026-10-26');
    expect(ditaVendore(rikujtimiFillestar('i', new Date(2026, 2, 28, 23, 30).toISOString()).radhaTjeter as string)).toBe('2026-03-29');
  });
});

describe('the day of a deadline (rule 203)', () => {
  test('is the day it was made for, also read in a zone one or two hours further east', () => {
    for (const [v, m, d] of [[2026, 11, 20], [2026, 6, 20], [2026, 2, 29], [2026, 9, 25]]) {
      const afati = new Date(v, m, d, 23, 59, 59, 999).toISOString();
      const dite = ditaEAfatit(afati);
      expect(ditaVendore(dite)).toBe(ditaVendore(new Date(v, m, d)));
      for (const ore of [-3, 1, 2, 3]) expect(new Date(dite.getTime() + ore * 3600_000).getDate()).toBe(d); // the same moment on a clock that many hours away
    }
    expect(Number.isNaN(ditaEAfatit('x').getTime())).toBe(true);
  });
});

test('a spoken line has no doubled full stop and no middle dot', () => {
  expect(bashkoPerZe('Ajo që qëndron në rrugë bëhet rruga.', 'Koka', 'Meditime · 25 dhj')).toBe('Ajo që qëndron në rrugë bëhet rruga. Koka. Meditime, 25 dhj');
  expect(bashkoPerZe('«Kush je ti?»', null, '', 'Zemra')).toBe('«Kush je ti?» Zemra');
  expect(bashkoPerZe('vetë-mbështetja', false, '2 fjali')).toBe('vetë-mbështetja. 2 fjali');
  expect(bashkoPerZe()).toBe('');
});

describe('kinds of files (rule 201)', () => {
  const B = (s: string) => Uint8Array.from(Buffer.from(s, 'latin1'));
  test('a PDF may have a few stray bytes before its head, inside the first 1024', () => {
    expect(llojiNgaKoka(B(`\r\n\u00ef\u00bb\u00bf%PDF-1.7`))).toBe('pdf');
    expect(llojiNgaKoka(B(`${' '.repeat(1023)}%PDF-1.7`))).toBe('pdf');
    expect(llojiNgaKoka(B(`${' '.repeat(1024)}%PDF-1.7`))).toBeNull();
  });
  const zip = (shtese: string, emri = 'mimetype', brenda = 'application/epub+zip') => {
    const k = Buffer.alloc(30); k.set([0x50, 0x4b, 3, 4]); k.writeUInt16LE(emri.length, 26); k.writeUInt16LE(shtese.length, 28);
    return Uint8Array.from(Buffer.concat([k, Buffer.from(emri + shtese + brenda, 'latin1')]));
  };
  test('an EPUB may have an extra field after the name of its first entry', () => {
    expect(llojiNgaKoka(zip(''))).toBe('epub');
    expect(llojiNgaKoka(zip('UT\u0009abcdefghij'))).toBe('epub');
    expect(llojiNgaKoka(zip('', 'mimetype', 'application/zip     '))).toBeNull();
  });
  test('a zip that holds a PDF is still not a book', () => {
    expect(llojiNgaKoka(zip('', 'libri.pdf', '%PDF-1.7 brenda'))).toBeNull();
  });
});

test('a full phone says how much to free, whichever part of the app was writing', () => {
  expect(mesazhiPaVend(50 * 1024 * 1024, 0)).toBe('S’ka vend në telefon. Liro rreth 50 MB dhe provo përsëri.');
  expect(eshtePaVend(new GabimDepoje('x', 'write failed: ENOSPC (No space left on device)'), 0, null)).toBe(true);
  expect(eshtePaVend(new Error('something else'), 10, 100)).toBe(false);
});

test('back from the copy: to Thesari when it asked, to the figure when the first steps did', () => {
  expect(njeHapMbrapa({ ku: 'cilesimet', nga: 'thesari' })).toEqual({ ku: 'thesari' });
  expect(njeHapMbrapa({ ku: 'cilesimet', nga: 'hapat' })).toEqual({ ku: 'bota' });
  expect(thellesia({ ku: 'cilesimet', nga: 'hapat' })).toBe(1);
});

describe('downloads that outlive the screen (rule 204)', () => {
  const L = (n: number): LiberFalas => ({ celesi: `gutenberg:${n}`, burimi: 'gutenberg', titulli: `L${n}`, autori: null, gjuha: 'en', faqja: '' });
  const liber = (n: number) => ({ id: `id${n}`, titulli: `L${n}` }) as Liber;
  function ndertimi() {
    const pritjet: { l: LiberFalas; sinjali?: AbortSignal; po: (x: Liber) => void; jo: (e: unknown) => void }[] = [];
    const vazot: unknown[] = [];
    const shtoVazo = jest.fn(async (v: unknown) => { vazot.push(v); return {} as never; });
    const m = krijoShkarkimet({ shkarko: (l, sinjali) => new Promise((po, jo) => { pritjet.push({ l, sinjali, po, jo }); sinjali?.addEventListener('abort', () => jo(new GabimDepoje('u ndërpre'))); }) }, { shtoVazo });
    const thene: (FundiIShkarkimit | null)[] = [];
    const hiq = m.degjo((f) => thene.push(f));
    return { m, pritjet, vazot, shtoVazo, thene, hiq };
  }
  test('a second touch joins the running one, and the end is told to every listener', async () => {
    const { m, pritjet, thene } = ndertimi();
    const a = m.nis(L(1)), b = m.nis(L(1));
    expect(pritjet).toHaveLength(1);
    expect(m.neVazhdim('gutenberg:1')).toBe(true);
    pritjet[0].po(liber(1));
    expect(await a).toEqual({ lloji: 'gati', celesi: 'gutenberg:1', liber: liber(1), vendosur: false });
    expect(await b).toBe(await a);
    expect(m.neVazhdim('gutenberg:1')).toBe(false);
    expect(thene).toEqual([null, await a]);
  });
  test('the place asked for is written before the end is told, also when it was asked while running; a failure there is said apart', async () => {
    const { m, pritjet, vazot, shtoVazo } = ndertimi();
    const a = m.nis(L(1));
    void m.nis(L(1), { fusha: 'mendja', nendarja: 'qetesia' });
    pritjet[0].po(liber(1));
    expect(await a).toMatchObject({ lloji: 'gati', vendosur: true, vendi: { fusha: 'mendja' } });
    expect(vazot).toEqual([{ fusha: 'mendja', nendarja: 'qetesia', liberId: 'id1' }]);
    shtoVazo.mockRejectedValueOnce(new Error('x'));
    jest.spyOn(console, 'warn').mockImplementationOnce(() => undefined);
    const c = m.nis(L(2), { fusha: 'mendja', nendarja: 'qetesia' });
    pritjet[1].po(liber(2));
    expect(await c).toMatchObject({ lloji: 'gati', vendosur: false });
  });
  test('stopping it is not a failure; a failure carries its sentence; one can start again after both', async () => {
    const { m, pritjet } = ndertimi();
    const a = m.nis(L(1));
    m.ndalo('gutenberg:1');
    expect(await a).toEqual({ lloji: 'ndalur', celesi: 'gutenberg:1' });
    const b = m.nis(L(1));
    pritjet[1].jo(new GabimDepoje('Gutenberg nuk u përgjigj.'));
    expect(await b).toEqual({ lloji: 'gabim', celesi: 'gutenberg:1', titulli: 'L1', mesazhi: 'Gutenberg nuk u përgjigj.' });
    m.ndalo('asgjë');
    expect(m.neVazhdim('gutenberg:1')).toBe(false);
  });
  test('a listener that fails or has left does not silence the others', async () => {
    const { m, pritjet, thene, hiq } = ndertimi();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    m.degjo(() => { throw new Error('ekrani'); });
    const tjeter = jest.fn();
    m.degjo(tjeter);
    hiq();
    const a = m.nis(L(1));
    pritjet[0].po(liber(1));
    await a;
    expect(thene).toEqual([]);
    expect(tjeter).toHaveBeenCalledTimes(2);
  });
});
