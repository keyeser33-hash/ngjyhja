// The reader screen over a PDF, with a stand-in for the page: a locked file, a book of pictures, letters that cannot be read, two fingers, the
// numbers printed in the book, and the caught sentences on their page.
import React, { act } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockHost: any = null;
const mockDergesat: any[] = [];
jest.mock('../src/lexuesi/Host', () => {
  const R = require('react');
  return { Host: (p: any) => { mockHost = p; R.useImperativeHandle(p.ref, () => ({ dergo: (m: any) => mockDergesat.push(m) }), []); return null; } };
});
const mockFaqet: string[] = [];
jest.mock('../src/lexuesi/skedaret', () => ({ ngarkoFaqen: async (l: string) => { mockFaqet.push(l); return '<html></html>'; } }));
jest.mock('../src/lexuesi/zgjuar', () => ({ krijoEkraninZgjuar: () => ({ nis: () => undefined, shenje: () => undefined, ndalo: () => undefined }) }));
jest.mock('../src/kontrata/dridhja', () => ({ dridh: async () => undefined }));
const mockThene: string[] = [];
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
let mockDritare = { width: 390, height: 844, scale: 2, fontScale: 1 }; // jsdom gives no window and no text size
jest.mock('react-native-web/dist/exports/useWindowDimensions', () => ({ __esModule: true, default: () => mockDritare }));
jest.mock('react-native-web/dist/cjs/exports/useWindowDimensions', () => ({ __esModule: true, default: () => mockDritare }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
const EPUB = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.alloc(26), Buffer.from('mimetypeapplication/epub+zip')]).toString('base64');
const PDF = Buffer.from('%PDF-1.7 prova').toString('base64');
// Sizes, which jsdom does not give either: the advice beside the pill waits for both heights.
const LARTESITE: Record<string, number> = { 'shiriti-kapjes': 72, 'keshilla-vendi': 100, 'zona-librit': 510, '': 600 };
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return LARTESITE[this.dataset.testid ?? ''] ?? 0; } });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 390 });
  (window as any).ResizeObserver = class { cb: any; constructor(cb: any) { this.cb = cb; } observe(target: any) { this.cb([{ target }]); } unobserve() { /* nothing */ } disconnect() { /* nothing */ } };
}
const TANI = '2026-12-23T09:00:00.000Z';
const MESUAR = { kapjaUMesua: TANI };
const IDE = { id: 'i1', liberId: 'L', vendi: 'zemra', teksti: 'Drita që lë ndezur.', shenimi: null, cfi: null, faqja: 7, kapur: '2026-12-01T10:00:00.000Z' };

function depo(o: { lloji?: 'epub' | 'pdf'; poz?: any; idete?: any[]; pref?: any; liber?: any } = {}): any {
  const lloji = o.lloji ?? 'pdf';
  const gj: any = { poz: o.poz ?? null, idete: o.idete ?? [], pref: { tingulli: false, dridhjet: true, hapatEPare: 'x', figura: null, ...(o.pref ?? MESUAR) }, seancat: [], lexuar: [], ndryshuar: [], ideteTeGjitha: 0 };
  const liber = { id: 'L', titulli: 'Meditime', autori: null, lloji, skedari: 'x', faqeGjithsej: lloji === 'pdf' ? 200 : null, mbaruar: null, ...o.liber };
  return {
    gj, liber,
    merrPreferencat: async () => ({ ...gj.pref }), ndryshoPreferencat: async (n: any) => { gj.pref = { ...gj.pref, ...n }; return gj.pref; },
    listoLibrat: async () => [{ liber, pozicioni: gj.poz }],
    merrPozicionin: async () => gj.poz, ruajPozicionin: async (p: any) => { gj.poz = p; },
    merrCilesimet: async () => ({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 100 }), ruajCilesimet: async (c: any) => { gj.cilesimet = c; },
    lexoSkedarin: async () => (lloji === 'pdf' ? PDF : EPUB),
    listoIdete: async (f?: any) => { if (!f) gj.ideteTeGjitha += 1; return gj.idete.map((ide: any) => ({ ide, titulliLibrit: 'Meditime' })); },
    shtoIde: async (i: any) => { const ide = { id: `r${gj.idete.length + 1}`, shenimi: null, kapur: new Date().toISOString(), ...i }; gj.idete.push(ide); return ide; },
    ndryshoIden: async (id: string, n: any) => { gj.ndryshuar.push([id, n]); gj.idete = gj.idete.map((x: any) => (x.id === id ? { ...x, ...n } : x)); return gj.idete.find((x: any) => x.id === id); },
    ndryshoShenimin: async (id: string, t: string) => { gj.idete = gj.idete.map((x: any) => (x.id === id ? { ...x, shenimi: t } : x)); },
    fshiIde: async (id: string) => { gj.idete = gj.idete.filter((x: any) => x.id !== id); },
    ruajSeancen: async (s: any) => { gj.seancat.push(s); },
    shenoTeLexuar: async (id: string, kur: any) => { gj.lexuar.push([id, kur]); liber.mbaruar = kur; },
  };
}

let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const kaloShpejt = async (ms: number) => { await act(async () => { jest.advanceTimersByTime(ms); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const thote = async (m: any) => { await act(async () => { mockHost.onMesazh(JSON.stringify(m)); }); await kalo(); };
const gjej = (id: string) => kutia.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const kliko = async (e: HTMLElement | null, cfare: string) => { if (!e) throw new Error(`mungon ${cfare}: ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(); };
const prek = (id: string) => kliko(gjej(id), id);
const faqe = (n: number, o: any = {}) => ({ t: 'pozicioni', lloji: 'pdf', faqja: n, cfi: null, perqind: (n - 1) / 199, faqeGjithsej: 200, ...o });
const zgjedhja = { t: 'zgjedhja', teksti: IDE.teksti, faqja: 7, cfi: null, kuti: { x: 30, y: 200, w: 120, h: 44 } };

async function vizato(d: any, o: any = {}) {
  mockDergesat.length = 0; mockThene.length = 0; mockFaqet.length = 0;
  const { EkraniLexuesi } = require('../src/lexuesi/EkraniLexuesi'), { createRoot } = require('react-dom/client');
  kutia = document.body.appendChild(document.createElement('div'));
  rrenja = createRoot(kutia);
  await act(async () => { rrenja.render(<EkraniLexuesi depo={d} liberId="L" onMbyll={() => undefined} {...o} />); });
  await kalo(60);
}
async function hap(d: any, o: any = {}, gati: any = {}) {
  await vizato(d, o);
  await thote({ t: 'faqja_gati' });
  await thote({ t: 'gati', lloji: d.liber.lloji, faqeGjithsej: 200, ...gati });
  mockDergesat.length = 0;
  return d;
}

const shkruaj = async (id: string, v: string) => { const e = gjej(id) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); };
const dergesa = (t: string) => mockDergesat.filter((m) => m.t === t);

ueb('a PDF in the reader', () => {
  beforeEach(() => {
    mockDritare = { width: 390, height: 844, scale: 2, fontScale: 1 };
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.spyOn(AppState, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.useFakeTimers({ now: new Date(TANI) });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); });

  describe('a locked file', () => {
    test('asks, says when the password was wrong, opens with the right one, and keeps it nowhere', async () => {
      const mbyllur = jest.fn(), d = depo();
      await vizato(d, { onMbyll: mbyllur }); await thote({ t: 'faqja_gati' });
      expect(dergesa('hap')[0]).toMatchObject({ fjalekalim: true });
      await thote({ t: 'fjalekalim', gabuar: false });
      expect([gjej('gjendje-ngarkim'), kutia.textContent?.includes('Po hapet')]).toEqual([null, false]); // nothing opens until they answer, also for who only listens
      const f = gjej('fusha-fjalekalimit') as HTMLInputElement; expect(f.getAttribute('aria-label')).toBe('Fjalëkalimi i këtij PDF-i'); expect(f.type).toBe('password'); expect(gjej('gabim-fjalekalimi')).toBeNull();
      expect(gjej('btn-hape')!.getAttribute('aria-disabled')).toBe('true');
      await kaloShpejt(200_000); expect([gjej('gjendje-gabim'), gjej('fusha-fjalekalimit') !== null]).toEqual([null, true]); // looking for the password is no failure to open
      await shkruaj('fusha-fjalekalimit', 'gabim'); await prek('btn-hape'); expect(dergesa('fjalekalimi')).toEqual([{ t: 'fjalekalimi', v: 'gabim' }]);
      expect(gjej('btn-hape')!.getAttribute('aria-disabled')).toBe('true'); // being tried
      await thote({ t: 'fjalekalim', gabuar: true });
      expect(gjej('gabim-fjalekalimi')!.textContent).toBe('Fjalëkalimi nuk është i saktë. Provo përsëri.'); expect((gjej('fusha-fjalekalimit') as HTMLInputElement).value).toBe('');
      await shkruaj('fusha-fjalekalimit', 'sekret'); await prek('btn-hape'); expect(dergesa('fjalekalimi').at(-1)).toEqual({ t: 'fjalekalimi', v: 'sekret' });
      await thote({ t: 'gati', lloji: 'pdf', faqeGjithsej: 200 }); await thote(faqe(1, { fillestar: true }));
      expect([gjej('gjendje-fjalekalim'), gjej('gjendje-ngarkim'), gjej('vendi')?.textContent]).toEqual([null, null, '1 / 200']);
      expect(JSON.stringify([d.gj, mockThene, (console.warn as jest.Mock).mock.calls])).not.toMatch(/sekret/); expect(mbyllur).not.toHaveBeenCalled();
    });
    test('the opening has its time again after the answer, and «Kthehu» leaves', async () => {
      const mbyllur = jest.fn();
      await vizato(depo(), { onMbyll: mbyllur }); await thote({ t: 'faqja_gati' }); await thote({ t: 'fjalekalim', gabuar: false });
      await kaloShpejt(400_000); await shkruaj('fusha-fjalekalimit', 'x'); await prek('btn-hape'); await kaloShpejt(20_000); expect(gjej('gjendje-gabim')).toBeNull();
      await kaloShpejt(15_000); expect(gjej('gjendje-gabim')).not.toBeNull(); // the page never answered
      await prek('btn-kthehu'); expect(mbyllur).toHaveBeenCalledTimes(1);
    });
  });

  describe('a book of pictures', () => {
    test('says why no sentence can be chosen instead of teaching the gesture, which stays for the next book', async () => {
      const d = await hap(depo({ pref: { kapjaUMesua: undefined } })); await thote(faqe(1, { fillestar: true }));
      expect(gjej('keshilla-fjalia')).not.toBeNull(); await thote({ t: 'skanuar' });
      expect(gjej('keshilla-fjalia')).toBeNull(); expect(gjej('keshilla-skanuar')!.textContent).toBe('Ky libër është i skanuar.Faqet janë fotografi, ndaj fjalitë nuk zgjidhen dot këtu.');
      expect(mockThene.at(-1)).toMatch(/skanuar.*fotografi/);
      await prek('btn-mbyll-keshillen'); expect([gjej('keshilla-skanuar'), gjej('keshilla-fjalia'), gjej('rripi')]).toEqual([null, null, null]); expect(d.gj.pref.kapjaUMesua).toBeUndefined();
    });
    test('is said also to someone who knows the gesture', async () => { await hap(depo()); expect(gjej('rripi')).toBeNull(); await thote({ t: 'skanuar' }); expect(gjej('keshilla-skanuar')).not.toBeNull(); });
  });

  test('letters that cannot be read: the pill says so and catches nothing', async () => {
    const d = await hap(depo({ pref: { kapjaUMesua: undefined } })); await thote({ ...zgjedhja, teksti: 'JM VKL LP PH', palexueshme: true });
    expect(gjej('fjalia-e-palexueshme')!.textContent).toBe('Shkronjat e këtij PDF-i nuk lexohen dot, ndaj fjalia nuk kapet.');
    expect(gjej('kap-zemra')).toBeNull(); expect(d.gj.idete).toEqual([]);
    expect(gjej('keshilla-vendi')).toBeNull();
    await prek('btn-hiq-zgjedhjen'); expect(gjej('shiriti-kapjes')).toBeNull(); expect(dergesa('pastroZgjedhjen')).toHaveLength(1);
    await thote(zgjedhja); expect(gjej('keshilla-vendi')).not.toBeNull(); await prek('kap-zemra'); expect(d.gj.idete).toHaveLength(1); // the next one is an ordinary one, with its advice
  });

  test('two fingers: the zoom is stored, shown in "Aa", and stays for the next book', async () => {
    const d = await hap(depo()); await thote({ t: 'zmadhimi', v: 175 });
    expect(d.gj.cilesimet).toMatchObject({ zmadhimiPdf: 175 }); expect(mockDergesat.at(-1)).toMatchObject({ t: 'pamja', zmadhimi: 1.75 });
    await prek('btn-aa'); expect(gjej('vlera-madhesise')!.textContent).toBe('175%');
    mockDergesat.length = 0; await thote({ t: 'zmadhimi', v: 175 }); expect(mockDergesat).toEqual([]);
  });

  test('the numbers printed in the book: in the bar, in the list, in the field and on the way back', async () => {
    const etiketat = Array.from({ length: 200 }, (_, i) => (i < 8 ? ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'][i] : String(i - 7)));
    await hap(depo({ poz: { liberId: 'L', faqja: 20, cfi: null, perqind: 19 / 199, ndryshuar: TANI } }), {}, { etiketat }); await thote(faqe(20, { fillestar: true }));
    expect(gjej('vendi')!.textContent).toBe('12 (20 / 200)');
    await prek('btn-permbajtja'); await thote({ t: 'permbajtja', lista: [{ t: 'Hyrje', n: 0, f: 3 }, { t: 'Lumi', n: 0, f: 14 }], tani: 1 });
    expect([gjej('kapitulli-0')!.textContent, gjej('kapitulli-1')!.textContent]).toEqual(['Hyrjeiii', 'Lumi6']);
    expect(gjej('fusha-numri')!.getAttribute('placeholder')).toBe('Faqja, i deri 192'); expect(gjej('fusha-numri')!.getAttribute('inputmode')).toBe('text');
    await shkruaj('fusha-numri', '30'); await prek('btn-shko-numri'); expect(dergesa('shko')).toEqual([{ t: 'shko', si: 'shko', faqja: 38 }]);
    await thote(faqe(38, { kercim: 'shko' })); expect(gjej('btn-kthimi')!.textContent).toBe('Kthehu te faqja 12');
    await prek('btn-kthimi'); expect(dergesa('shko').at(-1)).toMatchObject({ si: 'kthim', faqja: 20 }); // the place itself is the sheet
    await thote(faqe(20, { kercim: 'kthim' })); await kaloShpejt(70_000); await thote(faqe(21)); await prek('btn-mbaro'); // and the closing card
    expect(gjej('karta-seances')!.textContent).toContain('nga f. 12 në f. 13');
  });

  describe('one tall page', () => {
    const nje = (sa: number, o: any = {}) => ({ t: 'pozicioni', lloji: 'pdf', faqja: 1, cfi: null, perqind: sa, faqeGjithsej: 1, ekrani: 0.1, ...o });
    const ruajtur = { liberId: 'L', faqja: 1, cfi: null, perqind: 0.6, ndryshuar: TANI }, ide = { ...IDE, faqja: 1 };
    test('an idea looked at from 60%: 60% stays stored, and «Kthehu ku ishe» leads there', async () => {
      const d = await hap(depo({ poz: ruajtur, idete: [ide] }), {}, { faqeGjithsej: 1 }); await thote(nje(0.6, { fillestar: true }));
      await prek('btn-idete'); await prek('ide-i1'); await thote(nje(0.02, { kercim: 'shiko' })); await thote(nje(0.05)); await kalo(1100);
      expect([d.gj.poz.perqind, gjej('btn-kthimi')?.textContent]).toEqual([0.6, 'Kthehu ku ishe']);
      await prek('btn-kthimi'); expect(dergesa('shko').at(-1)).toEqual({ t: 'shko', si: 'kthim', faqja: 1, perqind: 0.6 });
      await thote(nje(0.6, { kercim: 'kthim' })); expect(gjej('btn-kthimi')).toBeNull(); await thote(nje(0.64)); await kalo(1100); expect(d.gj.poz.perqind).toBe(0.64);
    });
    test('opened at an idea from Thesari: a little scrolling there stores nothing', async () => {
      const d = depo({ poz: ruajtur, idete: [ide] }); await hap(d, { te: { faqja: 1, ide: 'i1' } }, { faqeGjithsej: 1 });
      await thote(nje(0.02, { fillestar: true })); await thote(nje(0.035)); await kalo(1100); expect([d.gj.poz.perqind, gjej('btn-kthimi')?.textContent]).toEqual([0.6, 'Kthehu ku ishe']);
      for (const x of [0.12, 0.2, 0.28]) await thote(nje(x)); await kalo(1100); expect(d.gj.poz.perqind).toBe(0.28); // read on there
    });
  });

  test('the caught sentences go to the page, a tap in the list names the one to show, and from Thesari the book opens at it', async () => {
    const d = depo({ idete: [IDE] }); await vizato(d, { te: { faqja: 7, ide: 'i1' } }); await thote({ t: 'faqja_gati' });
    expect(dergesa('hap')[0].nga).toEqual({ faqja: 7, ide: 'i1' }); await thote({ t: 'gati', lloji: 'pdf', faqeGjithsej: 200 });
    expect(dergesa('shenjat').at(-1).lista).toEqual([{ id: 'i1', faqja: 7, teksti: IDE.teksti, ngjyra: expect.any(String) }]);
    await prek('btn-idete'); await prek('ide-i1'); expect(dergesa('shko')).toEqual([{ t: 'shko', si: 'shiko', faqja: 7, ide: 'i1' }]);
  });

  test('the page is the one for the kind the file really is', async () => {
    await vizato(depo()); expect(mockFaqet).toEqual(['pdf']);
    await act(async () => { rrenja.unmount(); }); kutia.remove();
    const d = depo({ lloji: 'epub' }); await vizato(d); expect(mockFaqet).toEqual(['epub']);
    await act(async () => { rrenja.unmount(); }); kutia.remove();
    d.lexoSkedarin = async () => PDF; await vizato(d); expect(mockFaqet).toEqual(['pdf']); // the shelf says EPUB, the file is a PDF
  });
});
