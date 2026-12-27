// Three screens of 1.9.0 as the reader meets them, with a stand-in for the store: a file from another app (rule 123), the search and "Dërgoje" in
// Thesari (rule 124), the title in the reader's own words (rule 125).
import React, { act } from 'react';
import { AccessibilityInfo, BackHandler, Keyboard, Linking, Platform, Share } from 'react-native';
import { GabimDepoje } from '../src/kontrata/depo';
import { GABIM_JO_LIBER } from '../src/kontrata/ndihmese';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockThene: string[] = [];
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(); };
const me = (etiketa: string) => [...kutia.querySelectorAll<HTMLElement>('[aria-label]')].find((x) => x.getAttribute('aria-label') === etiketa) ?? null;
const prek = async (etiketa: string) => { const e = me(etiketa); if (!e) throw new Error(`mungon "${etiketa}": ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(); };
const shkruaj = async (etiketa: string, t: string) => {
  const e = me(etiketa) as HTMLInputElement;
  await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, t); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await kalo();
};
const vonese = () => { let zgjidh: any, hidh: any; const p = new Promise<any>((a, b) => { zgjidh = a; hidh = b; }); return { p, zgjidh, hidh }; };

ueb('1.9.0', () => {
  beforeEach(() => {
    mockThene.length = 0;
    jest.useFakeTimers({ now: new Date('2026-12-24T09:00:00.000Z') });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  describe('a file from another app', () => {
    const lidhja = (n: number) => `ngjyhja://hap-me?uri=content%3A%2F%2Fa%2F${n}&emri=Libri%20${n}.epub`;
    let dergo: (url: string) => Promise<void>, hapur: string[], hequr: number;
    const nis = (fillimi: string | null | Promise<string | null>) => {
      Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
      hapur = []; hequr = 0;
      jest.spyOn(Linking, 'getInitialURL').mockImplementation(async () => fillimi);
      jest.spyOn(Linking, 'addEventListener').mockImplementation(((_: string, f: any) => { dergo = async (url) => { await act(async () => { f({ url }); }); await kalo(); }; return { remove: () => { hequr++; } }; }) as any);
    };
    afterEach(() => { Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' }); });
    const pjesa = (depo: any, o: any = {}) => { const { MberritjaELibrit } = require('../src/ekranet/MberritjaELibrit'); return <MberritjaELibrit depo={depo} gabimiIRaftit={null} onProvoRaftin={() => undefined} onHap={(id: string) => hapur.push(id)} {...o} />; };

    test('the app starts with it: it waits for the shelf, goes in and opens; a quick one shows nothing', async () => {
      nis(lidhja(1));
      const marre: any[] = [];
      const depo = { pranoSkedarin: async (s: any) => { marre.push(s); return { liber: { id: 'L1' }, iRi: true }; } };
      await vizato(pjesa(null));
      expect(hapur).toEqual([]);
      await vizato(pjesa(depo));
      expect(marre).toEqual([{ uri: 'content://a/1', emri: 'Libri 1.epub', madhesia: null }]);
      expect(hapur).toEqual(['L1']);
      await kalo(600);
      expect(kutia.textContent).toBe('');
      expect(mockThene).toEqual([]);
      await vizato(pjesa({ ...depo })); // the shell draws again: the file is not taken a second time
      expect(marre).toHaveLength(1);
    });
    test('a slow one says so, once; then it opens', async () => {
      nis(null);
      const v = vonese();
      await vizato(pjesa({ pranoSkedarin: () => v.p }));
      await dergo(lidhja(2));
      expect(kutia.textContent).toBe('');
      await kalo(400);
      expect(kutia.textContent).toBe('Po hapet libri…');
      expect(mockThene).toEqual(['Po hapet libri…']);
      v.zgjidh({ liber: { id: 'L2' }, iRi: true });
      await kalo();
      expect(hapur).toEqual(['L2']); expect(kutia.textContent).toBe('');
    });
    test('two in a row: both are taken, only the last opens', async () => {
      nis(null);
      const v = [vonese(), vonese()]; let i = 0;
      await vizato(pjesa({ pranoSkedarin: () => v[i++].p }));
      await dergo(lidhja(1)); await dergo(lidhja(2));
      expect(i).toBe(2);
      v[1].zgjidh({ liber: { id: 'L2' }, iRi: true }); await kalo();
      v[0].zgjidh({ liber: { id: 'L1' }, iRi: true }); await kalo();
      expect(hapur).toEqual(['L2']);
    });
    test('a file that is not a book: the reason, without advice that would not help; another failure has the other way', async () => {
      nis(null);
      let gabimi: any = new GabimDepoje(GABIM_JO_LIBER);
      await vizato(pjesa({ pranoSkedarin: async () => { throw gabimi; } }));
      await dergo(lidhja(1));
      expect(kutia.textContent).toContain(GABIM_JO_LIBER); expect(kutia.textContent).not.toContain('Ruaje skedarin');
      await prek('Mbyll');
      gabimi = new Error('SecurityException');
      await dergo(lidhja(2));
      expect(kutia.textContent).toContain('Libri nuk u hap.'); expect(kutia.textContent).toContain('Ruaje skedarin në telefon, pastaj shtoje te Biblioteka.');
      expect(hapur).toEqual([]);
    });
    test('the shelf did not open: the message and both ways; another try takes the same file', async () => {
      nis(lidhja(3));
      let provuar = 0;
      await vizato(pjesa(null, { gabimiIRaftit: 'Rafti nuk u hap.', onProvoRaftin: () => { provuar++; } }));
      expect(kutia.textContent).toContain('Rafti nuk u hap.');
      await prek('Provo përsëri');
      expect(provuar).toBe(1);
      await vizato(pjesa({ pranoSkedarin: async () => ({ liber: { id: 'L3' }, iRi: true }) }));
      expect(hapur).toEqual(['L3']); expect(kutia.textContent).toBe('');
    });
    test('any other address is left alone; the listener goes with the app', async () => {
      nis('exp+ngjyhja://expo-development-client/?url=x');
      const depo = { pranoSkedarin: jest.fn() };
      await vizato(pjesa(depo));
      await dergo('ngjyhja://hap-me?uri=file%3A%2F%2F%2Fdata%2Fx');
      expect(depo.pranoSkedarin).not.toHaveBeenCalled(); expect(kutia.textContent).toBe('');
      await vizato(null);
      expect(hequr).toBe(1);
    });
  });

  describe('Thesari', () => {
    const ide = (id: string, vendi: string, teksti: string, titulli: string | null, autori: string | null, shenimi: string | null = null) => ({ titulliLibrit: titulli, autoriLibrit: autori, ide: { id, liberId: 'L', vendi, teksti, shenimi, faqja: 3, cfi: null, kapur: '2026-12-20T10:00:00.000Z' } });
    const IDETE = [ide('a', 'zemra', 'Zemra ka arsyet e veta.', 'Mendime', 'Blaise Pascal', 'vetëm për mua'), ide('b', 'koka', 'Ti Shqipëri, më ep nder.', 'Bagëti e Bujqësija', 'Naim Frashëri'), ide('c', 'koka', 'Mendja e qetë sheh larg.', 'Mendime', 'Blaise Pascal')];
    const KERKO = 'Kërko te fjalitë e tua';
    let vendet: any[], hapje: any[];
    const ekrani = (o: any = {}) => { const { EkraniThesari } = require('../src/ekranet/EkraniThesari'); return <EkraniThesari depo={{ listoIdete: async () => IDETE }} onHapTe={(...x: any[]) => hapje.push(x)} onMbrapa={() => undefined} onBiblioteka={() => undefined} onVendi={(v: any, k: string) => vendet.push([v, k])} {...o} />; };
    beforeEach(() => { vendet = []; hapje = []; });

    test('one word finds the sentence; the counts follow; closing the search brings all back', async () => {
      await vizato(ekrani());
      expect(kutia.querySelector('input')).toBeNull();
      await prek(KERKO);
      expect(me(KERKO)?.tagName).toBe('INPUT');
      await shkruaj(KERKO, 'frasheri');
      expect(kutia.textContent).toContain('Ti Shqipëri'); expect(kutia.textContent).not.toContain('Zemra ka arsyet');
      expect(me('Të gjitha, 1 fjali')).not.toBeNull(); expect(me('Zemra, 0 fjali')).not.toBeNull();
      expect(vendet.at(-1)).toEqual([null, 'frasheri']);
      await kalo(900);
      expect(mockThene).toEqual(['1 fjali.']);
      await shkruaj(KERKO, 'xyz');
      expect(kutia.textContent).toContain('Asnjë fjali me «xyz».');
      await prek('Mbyll kërkimin');
      expect(kutia.querySelector('input')).toBeNull(); expect(kutia.textContent).toContain('Zemra ka arsyet');
      expect(vendet.at(-1)).toEqual([null, '']);
    });
    test('a sheet opened from the search: the keyboard goes first', async () => {
      await vizato(ekrani());
      await prek(KERKO); await shkruaj(KERKO, 'frasheri');
      const ul = jest.spyOn(Keyboard, 'dismiss');
      await prek('Më shumë për «Ti Shqipëri, më ep nder.»');
      expect(ul).toHaveBeenCalledTimes(1); expect(kutia.textContent).toContain('Ktheje në veprim');
    });
    test('another search and another place start at the first sentence', async () => {
      const { FlatList } = require('react-native');
      const shko = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => undefined);
      await vizato(ekrani());
      await prek(KERKO); shko.mockClear();
      await shkruaj(KERKO, 'pascal'); expect(shko.mock.calls).toEqual([[{ offset: 0, animated: false }]]);
      await shkruaj(KERKO, 'pascal '); expect(shko).toHaveBeenCalledTimes(1); // the same words
      await prek('Zemra, 1 fjali'); expect(shko).toHaveBeenCalledTimes(2);
    });
    test('back from a book: the same place and the same search, without the keyboard', async () => {
      await vizato(ekrani({ vendi: 'koka', kerkimi: 'pascal' }));
      expect((me(KERKO) as HTMLInputElement).value).toBe('pascal');
      expect(document.activeElement).not.toBe(me(KERKO));
      expect(kutia.textContent).toContain('Mendja e qetë'); expect(kutia.textContent).not.toContain('Zemra ka arsyet');
      expect(vendet.at(-1)).toEqual(['koka', 'pascal']);
    });
    test('"Dërgoje": the sentence with its source goes to the phone\'s list, the note stays', async () => {
      const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as any);
      await vizato(ekrani({ vendi: 'zemra' }));
      await prek('Më shumë për «Zemra ka arsyet e veta.»');
      expect(kutia.textContent).toContain('Pa shënimin tënd');
      await prek('Dërgoje fjalinë në një aplikacion tjetër, pa shënimin tënd');
      expect(share.mock.calls).toEqual([[{ message: '«Zemra ka arsyet e veta.»\nBlaise Pascal, Mendime' }]]);
      expect(kutia.textContent).not.toContain('Ktheje në veprim'); // the sheet is closed
    });
    test('closing the list says nothing; a failure is told once', async () => {
      const share = jest.spyOn(Share, 'share').mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'AbortError' })).mockRejectedValueOnce(new Error('y'));
      await vizato(ekrani({ vendi: 'zemra' }));
      for (const po of [false, true]) {
        await prek('Më shumë për «Zemra ka arsyet e veta.»'); await prek('Dërgoje fjalinë në një aplikacion tjetër, pa shënimin tënd');
        expect(kutia.textContent!.includes('Fjalia dërgohet vetëm nga telefoni.')).toBe(po);
      }
      expect(share).toHaveBeenCalledTimes(2);
    });
  });

  describe('the title in the reader\'s own words', () => {
    const LIBRI: any = { id: 'L', titulli: 'libri_final (2)', autori: null, lloji: 'epub', skedari: 'x' };
    let ruajtur: any[], mbyllur: number, thirrje: any[];
    const fleta = (depo: any, liber = LIBRI) => { const { FletaEEmrit } = require('../src/ekranet/FletaEEmrit'); return <FletaEEmrit depo={depo} liber={liber} onMbyll={() => { mbyllur++; }} onRuajtur={(l: any) => ruajtur.push(l)} />; };
    const depo = { ndryshoLibrin: async (id: string, e: any) => { thirrje.push([id, e]); return { ...LIBRI, ...e }; } };
    beforeEach(() => { ruajtur = []; mbyllur = 0; thirrje = []; require('../src/kontrata/draftet').hiqDraftin('emri', 'L'); });

    test('both fields are saved together', async () => {
      await vizato(fleta(depo));
      expect((me('Titulli i librit') as HTMLInputElement).value).toBe('libri_final (2)');
      await shkruaj('Titulli i librit', 'Gjenerali i ushtrisë së vdekur'); await shkruaj('Autori i librit', 'Ismail Kadare');
      await prek('Ruaj');
      expect(thirrje).toEqual([['L', { titulli: 'Gjenerali i ushtrisë së vdekur', autori: 'Ismail Kadare' }]]);
      expect(ruajtur).toHaveLength(1);
    });
    test('an empty title is not saved, and says why', async () => {
      await vizato(fleta(depo));
      await shkruaj('Titulli i librit', '   '); await prek('Ruaj');
      expect(thirrje).toEqual([]); expect(kutia.textContent).toContain('Shkruaj titullin e librit.');
    });
    test('a touch beside the sheet keeps what was written; "Anulo" lets it go', async () => {
      await vizato(fleta(depo));
      await shkruaj('Autori i librit', 'Kadare');
      await vizato(null); await vizato(fleta(depo));
      expect((me('Autori i librit') as HTMLInputElement).value).toBe('Kadare'); expect(kutia.textContent).toContain('Ky tekst nuk është ruajtur ende.');
      await prek('Anulo');
      expect(mbyllur).toBe(1);
      await vizato(null); await vizato(fleta(depo));
      expect((me('Autori i librit') as HTMLInputElement).value).toBe(''); expect(kutia.textContent).not.toContain('nuk është ruajtur');
    });
    test('an emptied title beside a new author: the author is kept, the title is the stored one', async () => {
      await vizato(fleta(depo));
      await shkruaj('Autori i librit', 'Kadare'); await shkruaj('Titulli i librit', '');
      await vizato(null); await vizato(fleta(depo));
      expect([(me('Titulli i librit') as HTMLInputElement).value, (me('Autori i librit') as HTMLInputElement).value]).toEqual(['libri_final (2)', 'Kadare']);
    });
    test('the real title arrives while the sheet is open: a field nobody touched follows it, and is not written over', async () => {
      await vizato(fleta(depo));
      await shkruaj('Titulli i librit', 'Gjenerali');
      await vizato(fleta(depo, { ...LIBRI, titulli: 'Gjenerali i ushtrisë së vdekur', autori: 'Ismail Kadare' }));
      expect([(me('Titulli i librit') as HTMLInputElement).value, (me('Autori i librit') as HTMLInputElement).value]).toEqual(['Gjenerali', 'Ismail Kadare']);
      await prek('Ruaj');
      expect(thirrje).toEqual([['L', { titulli: 'Gjenerali', autori: 'Ismail Kadare' }]]);
    });
    test('the real name arrives between closing and opening again: only what was typed comes back', async () => {
      const re = { ...LIBRI, titulli: 'Gjenerali i ushtrisë së vdekur', autori: 'Ismail Kadare' };
      const fushat = () => [(me('Titulli i librit') as HTMLInputElement).value, (me('Autori i librit') as HTMLInputElement).value];
      await vizato(fleta(depo)); await shkruaj('Titulli i librit', 'Gjenerali');
      await vizato(null); await vizato(fleta(depo, re));
      expect(fushat()).toEqual(['Gjenerali', 'Ismail Kadare']);
      await prek('Anulo'); await vizato(null);
      await vizato(fleta(depo)); await shkruaj('Autori i librit', 'Kadare');
      await vizato(null); await vizato(fleta(depo, re));
      expect(fushat()).toEqual(['Gjenerali i ushtrisë së vdekur', 'Kadare']);
      await shkruaj('Autori i librit', 'Ismail Kadare'); // the stored words again: no draft
      await vizato(null); await vizato(fleta(depo, re));
      expect(kutia.textContent).not.toContain('Ky tekst nuk është ruajtur ende.');
    });
    test('Android back: free for the screen, which closes the sheet, but swallowed while it saves', async () => {
      Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
      try {
        let mbrapa: any = null, hequr = 0;
        jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((_: string, f: any) => { mbrapa = f; return { remove: () => { hequr++; } }; }) as any);
        const v = vonese();
        await vizato(fleta({ ndryshoLibrin: () => v.p }));
        expect(mbrapa()).toBe(false);
        await shkruaj('Titulli i librit', 'I ri'); await prek('Ruaj');
        expect(mbrapa()).toBe(true);
        v.hidh(new Error('x')); await kalo();
        expect(mbrapa()).toBe(false); expect(kutia.textContent).toContain('Titulli nuk u ruajt.');
        await vizato(null); expect(hequr).toBe(1);
      } finally { Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' }); }
    });
    test('a failure keeps the sheet and the words', async () => {
      await vizato(fleta({ ndryshoLibrin: async () => { throw new Error('x'); } }));
      await shkruaj('Titulli i librit', 'I ri'); await prek('Ruaj');
      expect(kutia.textContent).toContain('Titulli nuk u ruajt. Provo përsëri.'); expect((me('Titulli i librit') as HTMLInputElement).value).toBe('I ri');
      expect(ruajtur).toEqual([]);
    });
  });

  describe('Biblioteka', () => {
    const liber = (titulli: string, autori: string | null = null): any => ({ liber: { id: 'B', titulli, autori, lloji: 'epub', skedari: 'x', faqeGjithsej: null, shtuar: '2026-12-20T10:00:00.000Z', mbaruar: null, burimi: null }, pozicioni: null });
    test('books that got their real names meanwhile: the open page shows them, without the waiting sign, and so does an open sheet', async () => {
      const { EkraniBiblioteka } = require('../src/ekranet/EkraniBiblioteka');
      let librat = [liber('marcus aurelius (z lib.org)')], here = 0;
      const depo = { listoLibrat: async () => { here++; return librat; }, listoVazot: async () => [], vendetELibrave: async () => new Map() };
      const e = (zgjimi: number) => <EkraniBiblioteka depo={depo} rafti={{}} onHap={() => undefined} onMbrapa={() => undefined} onRaftiFalas={() => undefined} onPlani={() => undefined} zgjimi={zgjimi} />;
      await vizato(e(3));
      expect(here).toBe(1); expect(kutia.textContent).toContain('marcus aurelius');
      const veprime = [...kutia.querySelectorAll<HTMLElement>('[aria-label]')].map((x) => x.getAttribute('aria-label')!).find((x) => /^Më shumë/.test(x))!;
      await prek(veprime);
      librat = [liber('Meditime', 'Mark Aureli')];
      await vizato(e(4));
      expect(here).toBe(2); expect(kutia.textContent).not.toContain('marcus aurelius');
      await prek('Ndrysho titullin ose autorin e librit «Meditime»');
      expect([(me('Titulli i librit') as HTMLInputElement).value, (me('Autori i librit') as HTMLInputElement).value]).toEqual(['Meditime', 'Mark Aureli']);
      await vizato(e(4)); expect(here).toBe(2);
    });
  });
});
