// Biblioteka of 1.21.0 as the reader meets it, with a stand-in for the store: "E mbarova" for any book, the + button with one file or many and with
// the place closed meanwhile (rules 204 and 207), the sheet of a book without a file (rule 206), and a book from another app that was let go.
import React, { act } from 'react';
import { AccessibilityInfo, BackHandler, Linking, Platform } from 'react-native';
import { GabimDepoje } from '../src/kontrata/depo';
import { GABIM_JO_LIBER } from '../src/kontrata/ndihmese';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
jest.setTimeout(20_000); // the first test loads the whole screen
const mockThene: string[] = [];
const mockZgjidh = jest.fn(), mockPastro = jest.fn(), mockPoshte = { bottom: 0 };
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); }, useTheksi: () => ({ current: null }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, ...mockPoshte }) }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: (...a: any[]) => mockZgjidh(...a) }));
jest.mock('../src/ekranet/skedari', () => ({ pergatitSkedarin: async (a: any) => ({ emri: a.name, madhesia: 1, base64: 'x' }), hiqMbetjetEZgjedhesit: () => mockPastro() }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 40; j++) await Promise.resolve(); }); };
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(); };
const me = (etiketa: string) => [...kutia.querySelectorAll<HTMLElement>('[aria-label]')].find((x) => x.getAttribute('aria-label') === etiketa) ?? null;
const prek = async (etiketa: string) => { const e = me(etiketa); if (!e) throw new Error(`mungon "${etiketa}": ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(500); };
const teksti = () => kutia.textContent ?? '';
const vonese = () => { let zgjidh: any, hidh: any; const p = new Promise<any>((a, b) => { zgjidh = a; hidh = b; }); return { p, zgjidh, hidh }; };

ueb('1.21.0', () => {
  beforeEach(() => {
    mockThene.length = 0; mockZgjidh.mockReset(); mockPastro.mockReset(); mockPoshte.bottom = 0;
    jest.useFakeTimers({ now: new Date('2026-12-27T09:00:00.000Z') });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  const liber = (id: string, o: any = {}, perqind: number | null = null) => ({
    liber: { id, titulli: id, autori: null, lloji: 'epub', skedari: 's', faqeGjithsej: null, shtuar: '2026-12-01T10:00:00.000Z', mbaruar: null, ...o },
    pozicioni: perqind === null ? null : { liberId: id, faqja: null, cfi: null, perqind, ndryshuar: '2026-12-26T10:00:00.000Z' },
  });
  const depoja = (libra: any[], o: any = {}) => ({
    listoLibrat: async () => libra.map((x) => ({ ...x })), listoVazot: async () => [], vendetELibrave: async () => new Map(),
    shenoTeLexuar: jest.fn(async (id: string, kur: string | null) => { const x = libra.find((l) => l.liber.id === id); x.liber = { ...x.liber, mbaruar: kur }; }), ...o,
  }) as any;
  const skedaret = (...emrat: string[]) => ({ canceled: false, assets: emrat.map((name) => ({ name, uri: name, size: 1 })) });
  const ekrani = (depo: any, o: any = {}) => { const { EkraniBiblioteka } = require('../src/ekranet/EkraniBiblioteka'); return <EkraniBiblioteka depo={depo} rafti={{}} onHap={() => undefined} onMbrapa={() => undefined} onRaftiFalas={() => undefined} onPlani={() => undefined} {...o} />; };

  describe('"E mbarova"', () => {
    test('the book in hand at 97%, outside the plan: one touch, and the shelf says it; back again from the sheet', async () => {
      const depo = depoja([liber('Meditime', {}, 0.97), liber('Hija')]);
      await vizato(ekrani(depo));
      expect(teksti()).toContain('1 tjetër');
      await prek('E mbarova «Meditime»');
      expect(depo.shenoTeLexuar).toHaveBeenCalledWith('Meditime', '2026-12-27T09:00:00.020Z');
      expect(teksti()).toContain('I lexuar');
      expect(teksti()).toContain('«Meditime» u shënua si i lexuar.');
      expect(teksti()).toContain('2 libra');
      expect(mockThene).toContain('«Meditime» u shënua si i lexuar.');
      expect(me('E mbarova «Meditime»')).toBeNull();
      await prek('Më shumë për «Meditime»');
      await prek('Nuk e kam mbaruar');
      expect(depo.shenoTeLexuar).toHaveBeenLastCalledWith('Meditime', null);
      expect(teksti()).toContain('«Meditime» u shënua si i palexuar.');
      expect(me('Anulo')).toBeNull();
    });
    test('below 95% the card does not ask, the sheet of any book has it; a failure keeps the sheet and says so', async () => {
      const depo = depoja([liber('Meditime', {}, 0.94)], { shenoTeLexuar: jest.fn(async () => { throw new GabimDepoje('Libri nuk u shënua. Provo përsëri.'); }) });
      await vizato(ekrani(depo));
      expect(me('E mbarova «Meditime»')).toBeNull();
      await prek('Më shumë për «Meditime»');
      await prek('E mbarova');
      expect(teksti()).toContain('Libri nuk u shënua. Provo përsëri.');
      expect(me('Anulo')).not.toBeNull();
    });
    test('two quick touches write once', async () => {
      const v = vonese();
      const depo = depoja([liber('Meditime', {}, 1)], { shenoTeLexuar: jest.fn(() => v.p) });
      await vizato(ekrani(depo));
      const b = me('E mbarova «Meditime»')!;
      await act(async () => { b.click(); b.click(); }); await kalo();
      expect(depo.shenoTeLexuar).toHaveBeenCalledTimes(1);
      v.zgjidh(); await kalo();
    });
  });

  describe('the + button', () => {
    test('the file a book was waiting for: said so, and "Lexo" opens that book', async () => {
      const libra = [liber('Meditime', { skedari: null }, 0.38)];
      const hapur: string[] = [];
      mockZgjidh.mockResolvedValue(skedaret('m.epub'));
      const depo = depoja(libra, { pranoSkedarin: async () => { libra[0] = liber('Meditime', {}, 0.38); return { liber: libra[0].liber, iRi: false }; } });
      await vizato(ekrani(depo, { onHap: (id: string) => hapur.push(id) }));
      expect(teksti()).toContain('Pa skedar');
      await prek('Shto një libër');
      expect(mockZgjidh.mock.calls[0][0]).toMatchObject({ multiple: true });
      expect(teksti()).toContain('Skedari u shtua te «Meditime».'); expect(teksti()).not.toContain('Pa skedar');
      await prek('Lexo «Meditime»');
      expect(hapur).toEqual(['Meditime']);
      await prek('Shto një libër');
      expect(teksti()).toContain('«Meditime» është tashmë në raft.');
    });
    test('several files: the sign counts them, one that is no book is named, the rest are on the shelf', async () => {
      const libra: any[] = [liber('Hija')];
      const v = [vonese(), vonese(), vonese()]; let i = 0;
      mockZgjidh.mockResolvedValue(skedaret('a.epub', 'raport.docx', 'c.pdf'));
      await vizato(ekrani(depoja(libra, { pranoSkedarin: () => v[i++].p })));
      await prek('Shto një libër');
      expect(teksti()).toContain('Po shtohet skedari 1 nga 3…');
      libra.push(liber('A')); v[0].zgjidh({ liber: libra[1].liber, iRi: true }); await kalo();
      expect(teksti()).toContain('Po shtohet skedari 2 nga 3…');
      v[1].hidh(new GabimDepoje(GABIM_JO_LIBER)); await kalo();
      libra.push(liber('C')); v[2].zgjidh({ liber: libra[2].liber, iRi: true }); await kalo();
      const u = '2 libra u shtuan në raft. Nuk u shtua «raport.docx»: ky skedar nuk është PDF ose EPUB.';
      expect(teksti()).toContain(u);
      expect(me('Hap «A», pa nisur, ende pa ide')).not.toBeNull(); expect(me('Hap «C», pa nisur, ende pa ide')).not.toBeNull();
      expect(teksti()).not.toContain('Po shtohet');
      expect(mockThene.filter((t) => /Po shtohet|u shtuan/.test(t))).toEqual(['Po shtohet skedari 1 nga 3…', u]);
    });
    test('the place is closed while files go in: all go in, and the shell hears the end, good or bad', async () => {
      const lajme: any[] = [], pranuar: string[] = [];
      let v = vonese();
      mockZgjidh.mockResolvedValue(skedaret('a.epub', 'b.epub'));
      const depo = depoja([liber('Hija')], { pranoSkedarin: (s: any) => { pranuar.push(s.emri); return s.emri === 'a.epub' ? v.p : Promise.resolve({ liber: { id: 'B', titulli: 'B' }, iRi: true }); } });
      await vizato(ekrani(depo, { onLajmi: (l: any) => lajme.push(l) }));
      await prek('Shto një libër');
      await vizato(<></>);
      expect(lajme).toEqual([]);
      v.zgjidh({ liber: { id: 'A', titulli: 'A' }, iRi: true }); await kalo();
      expect(pranuar).toEqual(['a.epub', 'b.epub']);
      expect(lajme).toEqual([{ teksti: '2 libra u shtuan në raft.', gabim: false }]);

      v = vonese(); mockZgjidh.mockResolvedValue(skedaret('a.epub'));
      await vizato(ekrani(depo, { onLajmi: (l: any) => lajme.push(l) }));
      await prek('Shto një libër');
      await vizato(<></>);
      v.hidh(new GabimDepoje(GABIM_JO_LIBER)); await kalo();
      expect(lajme[1]).toEqual({ teksti: 'Nuk u shtua «a.epub»: ky skedar nuk është PDF ose EPUB.', gabim: true });
    });
    test('still open, the place says it itself and the shell hears nothing; a red line goes when a sheet is opened', async () => {
      const onLajmi = jest.fn();
      mockZgjidh.mockResolvedValue(skedaret('zip.zip'));
      await vizato(ekrani(depoja([liber('Hija')], { pranoSkedarin: async () => { throw new GabimDepoje(GABIM_JO_LIBER); } }), { onLajmi }));
      await prek('Shto një libër');
      expect(teksti()).toContain(GABIM_JO_LIBER);
      await prek('Më shumë për «Hija»'); await prek('Anulo');
      expect(teksti()).not.toContain(GABIM_JO_LIBER);
      expect(onLajmi).not.toHaveBeenCalled();
    });
    test('a full phone: the file list fails, its half copies go, and the line says how much to free', async () => {
      mockZgjidh.mockRejectedValue(new Error('IOException: write failed: ENOSPC (No space left on device)'));
      await vizato(ekrani(depoja([liber('Hija')])));
      await prek('Shto një libër');
      expect(teksti()).toContain('S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.');
      expect(mockPastro).toHaveBeenCalledTimes(1);
    });
  });

  describe('sheets', () => {
    test('sent here for a book without a file: its sheet opens once, also when the shelf is read again', async () => {
      const depo = depoja([liber('Hija'), liber('Meditime', { skedari: null }, 0.38)]);
      await vizato(ekrani(depo, { libri: 'Meditime' }));
      expect(teksti()).toContain('Ky libër nuk ka skedar në këtë telefon.');
      await prek('Anulo');
      await vizato(ekrani(depo, { libri: 'Meditime', zgjimi: 2 }));
      expect(teksti()).not.toContain('Ky libër nuk ka skedar');
      await vizato(<></>);
      await vizato(ekrani(depo, { libri: 'iku' }));
      expect(me('Anulo')).toBeNull();
    });
    test('"Anulo" of the removal question closes the sheet; the question says what this book loses', async () => {
      await vizato(ekrani(depoja([liber('Imi', {}, 0.38), liber('Falas', { burimi: 'gutenberg:1' })], { vendetELibrave: async () => new Map([['Imi', 'koka']]) })));
      await prek('Më shumë për «Falas»'); await prek('Hiqe «Falas» nga rafti');
      expect(teksti()).toContain('Ta heq «Falas» nga rafti? Mund ta shkarkosh përsëri te «Libra falas».');
      await prek('Anulo');
      expect(me('Anulo')).toBeNull();
      await prek('Më shumë për «Imi»'); await prek('Hiqe «Imi» nga rafti');
      expect(teksti()).toContain('Vendi ku e le (38%) nuk ruhet. Fjalitë e kapura mbeten te Thesari, me titullin e librit. Skedari yt në telefon nuk preket.');
    });
    test('a place in the plan is said on the page too, and an older error does not cover it', async () => {
      mockZgjidh.mockRejectedValue(new Error('x'));
      const depo = depoja([liber('Hija')], { shtoVazo: async () => ({}) });
      await vizato(ekrani(depo));
      await prek('Shto një libër');
      expect(teksti()).toContain('Libri nuk u shtua.');
      await prek('Më shumë për «Hija»'); await prek('Vendose në një fushë'); await prek('Mendja, Qetësia');
      expect(teksti()).toContain('«Hija» u vendos te Mendja · Qetësia.');
      expect(mockThene.filter((t) => t.includes('u vendos'))).toHaveLength(1);
    });
  });

  describe('a file from another app that was let go', () => {
    const nis = () => {
      Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
      let dergo: any, mbrapa: any = null;
      jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
      jest.spyOn(Linking, 'addEventListener').mockImplementation(((_: string, f: any) => { dergo = async (n: number) => { await act(async () => { f({ url: `ngjyhja://hap-me?uri=content%3A%2F%2Fa%2F${n}&emri=Libri%20${n}.epub` }); }); await kalo(500); }; return { remove() {} }; }) as any);
      jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((_: string, f: any) => { mbrapa = f; return { remove: () => { mbrapa = null; } }; }) as any);
      return { dergo: (n: number) => dergo(n), mbrapa: async () => { await act(async () => { mbrapa(); }); await kalo(); } };
    };
    afterEach(() => { Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' }); });
    const pjesa = (depo: any, o: any) => { const { MberritjaELibrit } = require('../src/ekranet/MberritjaELibrit'); return <MberritjaELibrit depo={depo} gabimiIRaftit={null} onProvoRaftin={() => undefined} {...o} />; };

    test('back while it goes in: it does not open later, the shell says how it ended', async () => {
      const { dergo, mbrapa } = nis();
      const hapur: string[] = [], lajme: any[] = [];
      const v = [vonese(), vonese(), vonese()]; let i = 0;
      await vizato(pjesa({ pranoSkedarin: () => v[i++].p }, { onHap: (id: string) => hapur.push(id), onLajmi: (l: any) => lajme.push(l) }));
      await dergo(1); await mbrapa();
      expect(teksti()).toBe('');
      v[0].zgjidh({ liber: { id: 'L1', titulli: 'Meditime' }, iRi: true }); await kalo();
      await dergo(2); await mbrapa(); v[1].hidh(new GabimDepoje(GABIM_JO_LIBER)); await kalo();
      expect(hapur).toEqual([]);
      expect(lajme).toEqual([{ teksti: '«Meditime» u shtua në raft.', gabim: false }, { teksti: 'Nuk u shtua «Libri 2.epub»: ky skedar nuk është PDF ose EPUB.', gabim: true }]);
      await dergo(3); v[2].zgjidh({ liber: { id: 'L3', titulli: 'Hija' }, iRi: true }); await kalo();
      expect(hapur).toEqual(['L3']); expect(lajme).toHaveLength(2);
    });
    test('the same file sent twice while it goes in is taken once', async () => {
      const { dergo } = nis();
      const v = vonese(), depo = { pranoSkedarin: jest.fn(() => v.p) }, hapur: string[] = [], onLajmi = jest.fn();
      await vizato(pjesa(depo, { onHap: (id: string) => hapur.push(id), onLajmi }));
      await dergo(1); await dergo(1);
      v.zgjidh({ liber: { id: 'L1', titulli: 'Meditime' }, iRi: true }); await kalo();
      expect(depo.pranoSkedarin).toHaveBeenCalledTimes(1); expect(hapur).toEqual(['L1']); expect(onLajmi).not.toHaveBeenCalled();
    });
    test('"save it to the phone" is said only when the other app did not let the file go', async () => {
      const { dergo } = nis();
      let mesazhi = 'Ky libër është i kyçur nga dyqani ku u ble dhe nuk hapet këtu.';
      await vizato(pjesa({ pranoSkedarin: async () => { throw new GabimDepoje(mesazhi); } }, { onHap: () => undefined }));
      await dergo(1);
      expect(teksti()).toContain(mesazhi); expect(teksti()).not.toContain('Ruaje skedarin');
      await prek('Mbyll'); mesazhi = 'Ky skedar nuk mund të hapet.';
      await dergo(2);
      expect(teksti()).toContain('Ruaje skedarin në telefon, pastaj shtoje te Biblioteka.');
    });
    test('the sign stands clear of the bar of the phone', async () => {
      const { dergo } = nis();
      mockPoshte.bottom = 48;
      await vizato(pjesa({ pranoSkedarin: () => new Promise(() => undefined) }, { onHap: () => undefined }));
      await dergo(1);
      const shenja = [...kutia.querySelectorAll<HTMLElement>('*')].find((x) => x.style.paddingBottom !== '');
      expect(shenja?.style.paddingBottom).toBe('80px');
      expect(teksti()).toContain('Po hapet libri…');
    });
  });
});
