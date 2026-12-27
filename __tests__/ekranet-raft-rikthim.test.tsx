// The shelf while files are fetched, the settings after a restore, and a file from another app, as the reader meets them (rules 123, 128, 137), on the
// web build with a stand-in for the store.
import React, { act } from 'react';
import { AccessibilityInfo, Linking, Platform } from 'react-native';
import { PREFERENCAT_BAZE } from '../src/kontrata/aplikacioni';
import { kopjaPasRikthimit } from '../src/ekranet/logjikaECilesimeve';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockKopja: unknown = null;
jest.mock('../src/ekranet/kopja', () => ({ zgjidhKopjen: async () => mockKopja, ndajKopjen: async () => undefined, ndajSkedarin: async () => undefined }));
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: () => undefined }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const TANI = new Date('2026-12-24T09:00:00.000Z');
const KRIJUAR = '2026-12-20T08:00:00.000Z';
const ide = (id: string, kapur = '2026-12-19T08:00:00.000Z') => ({ ide: { id, liberId: 'l', vendi: 'koka', teksti: 'x', shenimi: null, faqja: null, cfi: null, kapur } });

describe('the file that was restored is a copy too', () => {
  const k = { krijuar: KRIJUAR, idete: [{ id: 'a' }, { id: 'b' }, null] };
  test('its date counts when every sentence here is in it or came later', () => {
    expect(kopjaPasRikthimit(k, [ide('a'), ide('b')], null, TANI)).toBe(KRIJUAR);
    expect(kopjaPasRikthimit(k, [ide('a'), ide('e-re', '2026-12-21T08:00:00.000Z')], '2026-11-01T08:00:00.000Z', TANI)).toBe(KRIJUAR);
  });
  test('not when a sentence of this phone is in no copy, nor when the stored date is newer, nor from the future or unreadable', () => {
    expect(kopjaPasRikthimit(k, [ide('a'), ide('vetem-ketu')], null, TANI)).toBeNull();
    expect(kopjaPasRikthimit(k, [ide('a')], '2026-12-22T08:00:00.000Z', TANI)).toBeNull();
    expect(kopjaPasRikthimit({ ...k, krijuar: '2027-01-20T08:00:00.000Z' }, [ide('a')], null, TANI)).toBeNull();
    for (const x of [null, 'x', {}, { krijuar: 'dje', idete: [] }, { krijuar: KRIJUAR, idete: 4 }]) expect(kopjaPasRikthimit(x, [ide('a')], null, TANI)).toBeNull();
  });
});

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (n = 6) => { for (let i = 0; i < n; i++) await act(async () => { await new Promise((z) => setTimeout(z, 5)); }); };
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(); };
const gjithe = (etiketa: RegExp) => [...kutia.querySelectorAll<HTMLElement>('[aria-label], [role="button"]')].filter((x) => etiketa.test(x.getAttribute('aria-label') ?? x.textContent ?? ''));
const prek = async (etiketa: RegExp) => { if (etiketa.source === '^Hiqe$') await kalo(80); /* a red button rests 350 ms first (rule 99) */ const e = gjithe(etiketa)[0]; if (!e) throw new Error(`mungon ${etiketa}: ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(); };
const sheh = (t: string) => kutia.textContent!.includes(t);

ueb('in the page', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.restoreAllMocks(); });

  /** A shelf of free books without files; `lesho` lets the download in hand come (or fail). */
  function rafti() {
    const libra = new Map(['A', 'B', 'C'].map((t, i) => [t, { liber: { id: t, titulli: t, autori: null, lloji: 'epub', skedari: '', burimi: `gutenberg:${i + 1}`, shtuar: KRIJUAR, mbaruar: null, faqet: null }, pozicioni: null } as any]));
    const gj = { libra, presin: new Map<string, (ok: boolean) => void>(), kerkuar: [] as string[], fshirja: null as null | (() => void), ngadale: false };
    const depo = {
      listoLibrat: async () => [...libra.values()], listoVazot: async () => [], vendetELibrave: async () => new Map(),
      fshiLiber: async (id: string) => { if (gj.ngadale) await new Promise<void>((z) => { gj.fshirja = z; }); libra.delete(id); },
    };
    const falas = { shkarkoPerseri: (l: any) => { gj.kerkuar.push(l.id); return new Promise<void>((z, jo) => { gj.presin.set(l.id, (ok) => { if (!ok) { jo(new Error('rrjeti')); return; } libra.set(l.id, { liber: { ...l, skedari: `${l.id}.epub` }, pozicioni: null }); z(); }); }); } };
    const { EkraniBiblioteka } = require('../src/ekranet/EkraniBiblioteka');
    return { gj, ekrani: <EkraniBiblioteka depo={depo} rafti={falas} onHap={() => undefined} onMbrapa={() => undefined} onRaftiFalas={() => undefined} onPlani={() => undefined} /> };
  }
  const lesho = async (gj: any, id: string, ok = true) => { await act(async () => { gj.presin.get(id)(ok); }); await kalo(); };

  test('a book cannot be taken off while its own file is on the way: it would come back', async () => {
    const { gj, ekrani } = rafti();
    await vizato(ekrani);
    await prek(/^Më shumë.*«?B»?/); await prek(/^Hiqe «B» nga rafti/); // the question is open before the download reaches B
    await prek(/^Shkarko përsëri librat falas/);
    await lesho(gj, 'A');
    expect(gj.kerkuar).toEqual(['A', 'B']);
    await prek(/^Hiqe$/);
    expect(gj.libra.has('B')).toBe(true);
    await lesho(gj, 'B');
    await prek(/^Hiqe$/);
    await lesho(gj, 'C');
    expect([...gj.libra.keys()]).toEqual(['A', 'C']);
  });

  test('a book that is being taken off when the download reaches it is passed over', async () => {
    const { gj, ekrani } = rafti();
    gj.ngadale = true;
    await vizato(ekrani);
    await prek(/^Më shumë.*«?B»?/); await prek(/^Hiqe «B» nga rafti/);
    await prek(/^Shkarko përsëri librat falas/);
    await prek(/^Hiqe$/);
    await lesho(gj, 'A');
    expect(gj.kerkuar).toEqual(['A', 'C']);
    await act(async () => { gj.fshirja!(); }); await kalo();
    await lesho(gj, 'C');
    expect([...gj.libra.keys()]).toEqual(['A', 'C']);
  });

  test('"Nuk u shkarkua: «B»" leaves the page when B has come', async () => {
    const { gj, ekrani } = rafti();
    await vizato(ekrani);
    await prek(/^Shkarko përsëri librat falas/);
    await lesho(gj, 'A'); await lesho(gj, 'B', false); await lesho(gj, 'C');
    expect(sheh('Nuk u shkarkua: «B»')).toBe(true);
    await prek(/^Më shumë.*«?B»?/); await prek(/^Shkarko përsëri$/);
    await lesho(gj, 'B', false);
    expect(sheh('Nuk u shkarkua: «B»')).toBe(true); // it is still true
    await prek(/^Shkarko përsëri$/); await lesho(gj, 'B');
    expect(sheh('Nuk u shkarkua: «B»')).toBe(false);
  });

  test('after a restore on a new phone the settings name the date of the file, and the figure takes the present as seen', async () => {
    mockKopja = { krijuar: KRIJUAR, idete: [{ id: 'a' }] };
    const shkrime: any[] = [], ide1: any[] = [];
    const depo = {
      merrPreferencat: async () => ({ ...PREFERENCAT_BAZE }), merrQellimin: async () => 20, listoIdete: async () => ide1,
      ndryshoPreferencat: async (x: any) => { shkrime.push(x); return { ...PREFERENCAT_BAZE, ...x }; },
      rikthe: async () => { ide1.push(ide('a')); return { libra: 1, idete: 1, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0 }; },
    };
    const { EkraniCilesimet } = require('../src/ekranet/EkraniCilesimet');
    await vizato(<EkraniCilesimet depo={depo} kujtesa={{ gjendja: async () => 'ok' }} onKujtesa={async () => 'ok'} gabimet={{ shto: () => undefined, lista: async () => [], pastro: async () => undefined }} diag={false} onDiag={() => undefined} onHapatEPare={() => undefined} onMbrapa={() => undefined} />);
    expect(sheh('Ende pa kopje')).toBe(true);
    await prek(/^Rikthe nga një kopje/); await prek(/^Zgjidh/);
    expect(shkrime).toEqual([{ figura: null, kopjaEFundit: KRIJUAR }]);
    expect(sheh('Kopja e fundit: 20 dhj')).toBe(true);
  });

  describe('a file from another app, and "Provo përsëri" of the whole app (the piece is mounted again)', () => {
    const adresa = (n: number) => `ngjyhja://hap-me?uri=${encodeURIComponent(`content://x/${n}`)}&emri=a.epub`;
    let degjuesi: any, fillimi: string | null, pranuar: string[], hapur: number, nisja: { marre: string | null }, depo: any;
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'android' as any);
      jest.spyOn(Linking, 'addEventListener').mockImplementation(((_: string, f: any) => { degjuesi = f; return { remove() {} }; }) as any);
      jest.spyOn(Linking, 'getInitialURL').mockImplementation(async () => fillimi);
      fillimi = adresa(1); pranuar = []; hapur = 0; nisja = { marre: null };
      depo = { pranoSkedarin: async (s: any) => { pranuar.push(s.uri); return { liber: { id: 'L' } }; } };
    });
    const e = (k: string, d: any = depo) => { const { MberritjaELibrit } = require('../src/ekranet/MberritjaELibrit'); return <MberritjaELibrit key={k} nisja={nisja} depo={d} gabimiIRaftit={null} onProvoRaftin={() => undefined} onHap={() => { hapur++; }} />; };
    const vjen = async (n: number) => { fillimi = adresa(n); await act(async () => { degjuesi({ url: adresa(n) }); }); await kalo(); }; // Android remembers the newest

    test('what was opened is not opened again; a new file still comes, and is not opened again either', async () => {
      await vizato(e('1')); await vizato(e('2'));
      expect(pranuar).toEqual(['content://x/1']);
      await vjen(2); await vizato(e('3'));
      expect(pranuar).toEqual(['content://x/1', 'content://x/2']); expect(hapur).toBe(2);
      await vjen(2); // chosen once more in the other app
      expect(hapur).toBe(3);
    });
    test('what never reached the shelf is taken: the shelf had not opened yet, or the file came while the app was down', async () => {
      await vizato(e('1', null)); await vizato(e('2'));
      expect(pranuar).toEqual(['content://x/1']);
      fillimi = adresa(5); await vizato(e('3'));
      expect(pranuar).toEqual(['content://x/1', 'content://x/5']); expect(hapur).toBe(2);
    });
    test('an older file that answers late does not cover the newer one', async () => {
      const presin: ((x: any) => void)[] = [];
      depo = { pranoSkedarin: (s: any) => { pranuar.push(s.uri); return new Promise((z) => { presin.push(z); }); } };
      await vizato(e('1', depo)); await vjen(2);
      await act(async () => { presin[1]({ liber: { id: 'L2' } }); }); await kalo();
      await act(async () => { presin[0]({ liber: { id: 'L1' } }); }); await kalo();
      expect(nisja.marre).toBe('content://x/2');
    });
  });
});
