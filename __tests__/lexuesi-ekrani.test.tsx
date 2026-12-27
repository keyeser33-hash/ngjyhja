// The reader screen itself with a stand-in for the page: what is saved, what is sent, what stands at the bottom of the page (rules 21, 117 to 120).
import React, { act } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import { hynNeDyRreshta } from '../src/lexuesi/Poshte';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockHost: any = null;
const mockDergesat: any[] = [];
jest.mock('../src/lexuesi/Host', () => {
  const R = require('react');
  return { Host: (p: any) => { mockHost = p; R.useImperativeHandle(p.ref, () => ({ dergo: (m: any) => mockDergesat.push(m) }), []); return null; } };
});
jest.mock('../src/lexuesi/skedaret', () => ({ ngarkoFaqen: async () => '<html></html>' }));
const mockZgjuar: string[] = [];
jest.mock('../src/lexuesi/zgjuar', () => ({ krijoEkraninZgjuar: () => ({ nis: () => mockZgjuar.push('nis'), shenje: () => mockZgjuar.push('shenje'), ndalo: () => mockZgjuar.push('ndalo') }) }));
jest.mock('../src/kontrata/dridhja', () => ({ dridh: async () => undefined }));
const mockThene: string[] = [];
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
const EPUB = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.alloc(26), Buffer.from('mimetypeapplication/epub+zip')]).toString('base64');
const PDF = Buffer.from('%PDF-1.7 prova').toString('base64');
const TANI = '2026-12-23T09:00:00.000Z';

function depo(o: { lloji?: 'epub' | 'pdf'; poz?: any; idete?: any[]; pref?: any } = {}): any {
  const gj: any = { poz: o.poz ?? null, pozicionet: [], idete: o.idete ?? [], shenimet: [], pref: { tingulli: false, dridhjet: true, hapatEPare: 'x', figura: null, ...o.pref }, seancat: [] };
  const lloji = o.lloji ?? 'epub';
  return {
    gj,
    merrPreferencat: async () => ({ ...gj.pref }), ndryshoPreferencat: async (n: any) => { gj.pref = { ...gj.pref, ...n }; return gj.pref; },
    listoLibrat: async () => [{ liber: { id: 'L', titulli: 'Meditime', autori: null, lloji, skedari: 'x', faqeGjithsej: lloji === 'pdf' ? 200 : null, mbaruar: null }, pozicioni: gj.poz }],
    merrPozicionin: async () => gj.poz, ruajPozicionin: async (p: any) => { gj.poz = p; gj.pozicionet.push(p.cfi ?? p.faqja); },
    merrCilesimet: async () => ({ tema: 'letra', madhesia: 1, zmadhimi: 1 }), ruajCilesimet: async () => undefined,
    lexoSkedarin: async () => (lloji === 'pdf' ? PDF : EPUB),
    listoIdete: async () => gj.idete.map((ide: any) => ({ ide, titulli: 'Meditime' })),
    shtoIde: async (i: any) => { const ide = { id: `i${gj.idete.length + 1}`, shenimi: null, ...i }; gj.idete.push(ide); return ide; },
    ndryshoShenimin: async (id: string, t: string) => { gj.shenimet.push(t); gj.idete = gj.idete.map((x: any) => (x.id === id ? { ...x, shenimi: t } : x)); },
    fshiIde: async (id: string) => { gj.idete = gj.idete.filter((x: any) => x.id !== id); },
    ruajSeancen: async (s: any) => { gj.seancat.push(s); },
  };
}

// Sizes, which jsdom does not give: the reading area is 600 high, the pill 72, the advice 100, everything else 0; the window is 390 wide.
const matesit: (() => void)[] = []; // called again when something on the screen took or gave room
const LARTESITE: Record<string, number> = { 'shiriti-kapjes': 72, 'keshilla-vendi': 100, 'njoftimi-kapjes': 76, 'zona-librit': 510, rripi: 90 };
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const teksti = (e: HTMLElement) => e.dataset.testid ?? '';
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return teksti(this) in LARTESITE ? LARTESITE[teksti(this)] : teksti(this) === '' ? 600 : 0; } });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 390 });
  Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, get: () => 390 });
  window.dispatchEvent(new Event('resize'));
  (window as any).ResizeObserver = class { cb: any; constructor(cb: any) { this.cb = cb; } observe(target: any) { this.cb([{ target }]); matesit.push(() => this.cb([{ target }])); } unobserve() { /* nothing */ } disconnect() { /* nothing */ } };
}

let rrenja: any, kutia: HTMLElement;
let degjues: ((s: string) => void)[] = [];
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const thote = async (m: any) => { await act(async () => { mockHost.onMesazh(JSON.stringify(m)); }); await kalo(); };
const gjej = (id: string) => kutia.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const prek = async (id: string) => { const e = gjej(id); if (!e) throw new Error(`mungon ${id}: ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(); };
const shkruaj = async (id: string, t: string) => {
  const e = gjej(id) as HTMLTextAreaElement;
  await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, t); e.dispatchEvent(new Event('input', { bubbles: true })); });
};
const vendi = (cfi: string, perqind: number, o: any = {}) => ({ t: 'pozicioni', lloji: 'epub', faqja: null, cfi, perqind, faqeGjithsej: null, ...o });
const faqe = (n: number, o: any = {}) => ({ t: 'pozicioni', lloji: 'pdf', faqja: n, cfi: null, perqind: (n - 1) / 199, faqeGjithsej: 200, ...o });
const zgjedhja = { t: 'zgjedhja', teksti: 'Drita që lë ndezur.', faqja: null, cfi: 'z', kuti: { x: 30, y: 200, w: 120, h: 44 } };

async function hap(d: any, te?: any) {
  mockDergesat.length = 0; mockThene.length = 0; mockZgjuar.length = 0; degjues = [];
  const { EkraniLexuesi } = require('../src/lexuesi/EkraniLexuesi'), { createRoot } = require('react-dom/client');
  kutia = document.body.appendChild(document.createElement('div'));
  rrenja = createRoot(kutia);
  await act(async () => { rrenja.render(<EkraniLexuesi depo={d} liberId="L" te={te} onMbyll={() => undefined} />); });
  await kalo(60);
  await thote({ t: 'faqja_gati' });
  await thote({ t: 'gati', lloji: 'epub', faqeGjithsej: null });
  mockDergesat.length = 0;
  return d;
}

ueb('ekrani i leximit', () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, f: any) => { degjues.push(f); return { remove: () => { degjues = degjues.filter((x) => x !== f); } }; }) as any);
    jest.useFakeTimers({ now: new Date(TANI) });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); });
  const POZ = { liberId: 'L', faqja: null, cfi: 'k1', perqind: 0.07, ndryshuar: TANI };

  test('a note of the book: the place stays saved, "Kthehu te 7%" leads back, and then the button is gone', async () => {
    const d = await hap(depo({ poz: POZ, idete: [{ id: 'i1', vendi: 'koka', teksti: 'x', shenimi: null, cfi: 'c', faqja: null }] }));
    await thote(vendi('k1', 0.07, { fillestar: true }));
    await thote(vendi('k1+', 0.071)); // one page read
    await thote(vendi('shenimi', 0.94, { kercim: 'shiko' }));
    expect(gjej('btn-kthimi')?.textContent).toBe('Kthehu te 7%');
    expect(mockThene.at(-1)).toBe('94%. Kthehu te 7%: butoni poshtë');
    await kalo(5000);
    expect(d.gj.poz.cfi).toBe('k1+');
    await prek('btn-kthimi');
    expect(mockDergesat).toEqual([{ t: 'shko', si: 'kthim', cfi: 'k1+' }]);
    await thote(vendi('k1+', 0.071, { kercim: 'kthim' }));
    expect(gjej('kthimi')).toBeNull();
    await kalo(5000);
    expect(d.gj.pozicionet).toEqual(['k1+']);
  });

  test('leaving the book from the note: the next opening is at the place they read, not at the note', async () => {
    const d = await hap(depo({ poz: POZ }));
    await thote(vendi('k1', 0.07, { fillestar: true })); await thote(vendi('k1+', 0.071)); await thote(vendi('shenimi', 0.94, { kercim: 'shiko' }));
    await prek('btn-mbaro');
    expect(d.gj.poz.cfi).toBe('k1+');
    expect(d.gj.seancat.at(-1)).toMatchObject({ ngaPerqind: 0.07, deriPerqind: 0.071 });
  });

  test('"Qëndro këtu": this page is the place at once', async () => {
    const d = await hap(depo({ poz: POZ }));
    await thote(vendi('k1', 0.07, { fillestar: true })); await thote(vendi('k5', 0.5, { kercim: 'shiko' }));
    await prek('btn-qendro');
    expect(gjej('kthimi')).toBeNull();
    expect(d.gj.poz).toMatchObject({ cfi: 'k5', perqind: 0.5 });
  });

  test('opened at an old idea from the Thesari: the saved place is one touch away, and is not overwritten by looking', async () => {
    const d = await hap(depo({ poz: POZ }), { cfi: 'ideja' });
    await thote(vendi('ideja', 0.6, { fillestar: true }));
    expect(gjej('btn-kthimi')?.textContent).toBe('Kthehu te 7%');
    await thote(vendi('ideja+', 0.605));
    await kalo(5000);
    expect(d.gj.poz.cfi).toBe('k1');
    await thote(vendi('ideja++', 0.61)); await thote(vendi('ideja+++', 0.615)); // three pages: they read here now
    await kalo(5000);
    expect(d.gj.poz.cfi).toBe('ideja+++');
    expect(gjej('kthimi')).toBeNull();
  });

  test('opened at an idea on the page where they stopped: no button, and the next jump still knows the way back', async () => {
    const d = await hap(depo({ poz: POZ }), { cfi: 'k1' });
    await thote(vendi('k1', 0.07, { fillestar: true }));
    expect(gjej('kthimi')).toBeNull();
    await thote(vendi('shenimi', 0.94, { kercim: 'shiko' }));
    expect(gjej('btn-kthimi')?.textContent).toBe('Kthehu te 7%');
    await kalo(5000);
    expect(d.gj.poz.cfi).toBe('k1');
  });
  test('a place that is not in the file is said, on the page and aloud, and the line goes by itself; a way back that leads nowhere is taken away', async () => {
    const d = await hap(depo({ poz: POZ }));
    await thote(vendi('k1', 0.07, { fillestar: true })); await thote(vendi('k1+', 0.071));
    await thote({ t: 'pa_vend', si: 'shko' });
    expect(gjej('njoftimi-vogel-teksti')?.textContent).toBe('Ky vend nuk u gjet në këtë skedar.');
    expect(mockThene.at(-1)).toBe('Ky vend nuk u gjet në këtë skedar.');
    await kalo(9000);
    expect(gjej('njoftimi-vogel-teksti')).toBeNull();
    await thote(vendi('shenimi', 0.94, { kercim: 'shiko' }));
    expect(gjej('btn-kthimi')?.textContent).toBe('Kthehu te 7%');
    await thote({ t: 'pa_vend', si: 'kthim' });
    expect(gjej('btn-kthimi')).toBeNull();
    expect(d.gj.poz.cfi).toBe('k1+');
  });
  test('the way back stands in the row under the page, between the two page buttons, which keep their names', async () => {
    await hap(depo({ poz: POZ }));
    await thote(vendi('k1', 0.07, { fillestar: true }));
    const rreshti = () => [...gjej('btn-mbrapa')!.parentElement!.children].map((e) => (e as HTMLElement).dataset.testid);
    expect([rreshti(), gjej('btn-mbrapa')?.textContent, gjej('btn-para')?.textContent]).toEqual([['btn-mbrapa', 'btn-aa', 'btn-para'], 'Mbrapa', 'Para']);
    await thote(vendi('shenimi', 0.94, { kercim: 'shiko' }));
    expect([rreshti(), gjej('btn-mbrapa')?.getAttribute('aria-label'), gjej('btn-para')?.getAttribute('aria-label')]).toEqual([['btn-mbrapa', 'btn-aa', 'kthimi', 'btn-para'], 'Mbrapa, faqja e mëparshme', 'Para, faqja tjetër']);
    await prek('btn-qendro');
    expect(rreshti()).toEqual(['btn-mbrapa', 'btn-aa', 'btn-para']);
  });

  test('beside "Aa" only when the words stand in two lines: three would make the row taller and lay the book out again', () => {
    const vend = (w: number) => w - 2 * 12 - 3 * (48 + 8); // the row without its edges, the two page buttons and "Aa"
    expect([390, 360, 320].map((w) => hynNeDyRreshta('Kthehu te faqja 142', vend(w), 1.3))).toEqual([true, true, false]);
    expect(hynNeDyRreshta('Kthehu te 60%', vend(320), 1)).toBe(true);
    expect(hynNeDyRreshta('Kthehu te faqja 142', vend(320) + 48 + 8, 1.3)).toBe(true); // alone in the row it always does
  });

  test('the chapters: asked for, shown with the present one, and a chapter chosen is a move', async () => {
    const d = await hap(depo({ lloji: 'pdf', poz: { ...POZ, faqja: 7, cfi: null } }));
    await thote(faqe(7, { fillestar: true }));
    await prek('btn-permbajtja');
    expect(mockDergesat).toEqual([{ t: 'permbajtja' }]);
    await thote({ t: 'permbajtja', lista: [{ t: 'Një', n: 0, f: 1 }, { t: 'Dy', n: 0, f: 50 }], tani: 0 });
    expect(gjej('kapitulli-0')?.getAttribute('aria-label') ?? '').toContain('je këtu');
    await prek('kapitulli-1');
    expect(gjej('fleta-permbajtjes')).toBeNull();
    expect(mockDergesat.at(-1)).toEqual({ t: 'shko', si: 'shko', kapitulli: 1 });
    await thote(faqe(50, { kercim: 'shko' }));
    expect(gjej('btn-kthimi')?.textContent).toBe('Kthehu te faqja 7');
    await kalo(5000);
    expect(d.gj.pozicionet).toEqual([]);
    await thote(faqe(51)); await kalo(5000);
    expect(d.gj.poz.faqja).toBe(51);
  });

  test('a page by its number; a book without chapters says so; a page that never answers does not leave the sheet waiting', async () => {
    await hap(depo({ lloji: 'pdf' }));
    await thote(faqe(1, { fillestar: true }));
    await prek('btn-permbajtja');
    await thote({ t: 'permbajtja', lista: [], tani: -1 });
    expect(gjej('fleta-permbajtjes')?.textContent).toContain('Ky libër nuk ka listë kapitujsh.');
    await shkruaj('fusha-numri', '120'); await prek('btn-shko-numri');
    expect(mockDergesat.at(-1)).toEqual({ t: 'shko', si: 'shko', faqja: 120 });
    await prek('btn-permbajtja'); await kalo(11_000);
    expect(gjej('fleta-permbajtjes')?.textContent).toContain('Ky libër nuk ka listë kapitujsh.');
  });

  test('the first book teaches how a sentence is caught, until one is caught', async () => {
    const d = await hap(depo());
    await thote(vendi('k0', 0, { fillestar: true }));
    expect(gjej('rripi')?.textContent).toContain('Mbaj shtypur një fjalë');
    await act(async () => { matesit.forEach((f) => f()); }); await kalo(); // the strip took its room from the page
    await thote(zgjedhja);
    expect([gjej('keshilla-fjalia'), gjej('rripi') !== null]).toEqual([null, true]); // the strip stays: the page is not laid out again under the finger
    expect(gjej('keshilla-vendi')?.textContent).toContain('Koka: qetësia');
    await thote({ ...zgjedhja, kuti: { x: 30, y: 60, w: 120, h: 460 } }); // a long selection: the advice would cover it, so the pill stays alone
    expect([gjej('keshilla-vendi'), gjej('shiriti-kapjes') !== null]).toEqual([null, true]);
    await prek('kap-zemra');
    expect(d.gj.idete).toHaveLength(1);
    expect([gjej('zona-librit')!.style.flexBasis, gjej('rripi')!.style.flexBasis, gjej('rripi')!.style.flexShrink]).toEqual(['510px', '90px', '100000']); // empty, it gives the header its new line
    expect(d.gj.pref.kapjaUMesua).toBe(new Date(d.gj.pref.kapjaUMesua).toISOString());
    await kalo(20_000);
    expect(gjej('keshilla-fjalia')).toBeNull();
  });
  test('the advice closed by hand, or a reader who already has ideas: it is not shown', async () => {
    const d = await hap(depo());
    await thote(vendi('k0', 0, { fillestar: true }));
    await prek('btn-mbyll-keshillen');
    expect([gjej('rripi'), typeof d.gj.pref.kapjaUMesua]).toEqual([null, 'string']);
    await act(async () => { rrenja.unmount(); });
    await hap(depo({ idete: [{ id: 'i1', vendi: 'koka', teksti: 'x', shenimi: null, cfi: 'c', faqja: null }] }));
    await thote(vendi('k0', 0, { fillestar: true }));
    expect(gjej('rripi')).toBeNull();
  });

  test('a note half written: closed by a touch beside the sheet, it is there again; "Anulo" lets it go; saved, it is no draft', async () => {
    const d = await hap(depo({ pref: { kapjaUMesua: TANI } }));
    await thote(vendi('k0', 0, { fillestar: true })); await thote(zgjedhja); await prek('kap-koka'); await kalo(2000);
    await prek('btn-shenim'); await shkruaj('fusha-shenimit', 'gjysma e një mendimi');
    await kalo(60_000); // a long thought: the notice waits under the sheet
    const perdja = kutia.querySelector<HTMLElement>('[data-testid="fleta-shenimit"] [aria-label="Mbyll shënimin"]')!;
    await act(async () => { perdja.click(); }); await kalo(2000);
    expect(gjej('fleta-shenimit')).toBeNull();
    await prek('btn-shenim');
    expect((gjej('fusha-shenimit') as HTMLTextAreaElement).value).toBe('gjysma e një mendimi');
    expect(gjej('fleta-shenimit')?.textContent).toContain('Vazhdo ku e le.');
    await prek('btn-ruaj-shenimin');
    expect(d.gj.shenimet).toEqual(['gjysma e një mendimi']);
    await kalo(2000); await prek('btn-shenim');
    expect(gjej('fleta-shenimit')?.textContent).not.toContain('Vazhdo ku e le.');
    await shkruaj('fusha-shenimit', 'tjetër'); await prek('btn-anulo-shenimin'); await kalo(2000); await prek('btn-shenim');
    expect((gjej('fusha-shenimit') as HTMLTextAreaElement).value).toBe('gjysma e një mendimi');
  });

  test('the screen stays on over an open book in front, and a finger on the page keeps it; the closing card does not', async () => {
    const d = await hap(depo());
    expect(mockZgjuar).toContain('nis');
    await thote(vendi('k0', 0, { fillestar: true }));
    mockZgjuar.length = 0;
    await thote({ t: 'prekje' });
    expect(mockZgjuar).toEqual(['shenje']);
    await act(async () => { degjues.forEach((f) => f('background')); }); expect(mockZgjuar.at(-1)).toBe('ndalo');
    await act(async () => { degjues.forEach((f) => f('active')); }); expect(mockZgjuar.at(-1)).toBe('nis');
    await kalo(5000);
    for (let i = 0; i < 6; i++) { await thote({ t: 'prekje' }); await kalo(20_000); }
    await prek('btn-mbaro');
    expect(gjej('karta-seances')).not.toBeNull();
    expect(mockZgjuar.at(-1)).toBe('ndalo');
    expect(d.gj.seancat.at(-1).sekonda).toBeGreaterThanOrEqual(120);
  });

  test('another app opens this same book again: an open page stays; the closing card and an error give way to the page', async () => {
    const d = await hap(depo({ poz: POZ }));
    const { EkraniLexuesi } = require('../src/lexuesi/EkraniLexuesi');
    const hera = async (n: number) => { await act(async () => { rrenja.render(<EkraniLexuesi depo={d} liberId="L" hera={n} onMbyll={() => undefined} />); }); await kalo(60); };
    const lexime = jest.spyOn(d, 'lexoSkedarin');
    await thote(vendi('k1', 0.07, { fillestar: true })); await thote(vendi('k2', 0.09));
    await hera(1);
    expect(lexime).not.toHaveBeenCalled();
    for (let i = 0; i < 6; i++) { await thote({ t: 'prekje' }); await kalo(20_000); }
    await prek('btn-mbaro'); expect(gjej('karta-seances')).not.toBeNull();
    await hera(1); expect(gjej('karta-seances')).not.toBeNull(); // drawn again, not opened again
    await hera(2);
    expect(gjej('karta-seances')).toBeNull(); expect(lexime).toHaveBeenCalledTimes(1);
    await thote({ t: 'faqja_gati' });
    expect(mockDergesat.at(-1)).toMatchObject({ t: 'hap', nga: { cfi: 'k2' } }); // where they stopped
    await act(async () => { mockHost.onGabim(); }); await kalo(); expect(gjej('btn-provo')).not.toBeNull();
    await hera(3); expect(gjej('btn-provo')).toBeNull(); expect(lexime).toHaveBeenCalledTimes(2);
  });

  test('sent again over the card of a book opened at a sentence: at the place where they stopped; a reading that is not stored keeps its card', async () => {
    const te = { cfi: 'k60' };
    const d = await hap(depo({ poz: POZ }), te);
    const { EkraniLexuesi } = require('../src/lexuesi/EkraniLexuesi');
    const hera = async (n: number) => { await act(async () => { rrenja.render(<EkraniLexuesi depo={d} liberId="L" te={te} hera={n} onMbyll={() => undefined} />); }); await kalo(60); };
    await thote(vendi('k60', 0.6, { fillestar: true })); await thote(vendi('k65', 0.65)); await thote(vendi('k70', 0.7));
    for (let i = 0; i < 6; i++) { await thote({ t: 'prekje' }); await kalo(20_000); }
    await thote(vendi('k80', 0.8));
    const { ruajPozicionin } = d;
    d.ruajPozicionin = async () => { throw new Error('plot'); };
    await prek('btn-mbaro');
    await hera(1);
    expect(gjej('karta-seances')).not.toBeNull(); expect(kutia.textContent).toContain('Leximi nuk u ruajt');
    d.ruajPozicionin = ruajPozicionin;
    await hera(2);
    expect(gjej('karta-seances')).toBeNull(); expect(d.gj.poz.cfi).toBe('k80');
    await thote({ t: 'faqja_gati' });
    expect(mockDergesat.at(-1)).toMatchObject({ t: 'hap', nga: { cfi: 'k80' } });
  });
});

ueb('1.10.0: gjithë fjalia, prit anët, pika te figura, telefoni plot', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date(TANI) }));
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); });
  const pjese = { ...zgjedhja, teksti: 'Drita', fjalia: true };
  const plot = 'Telefoni është plot. Liro 20 MB dhe provo përsëri.';
  const gabimi = () => { const { GabimDepoje } = require('../src/kontrata/depo'); return new GabimDepoje(plot); };

  test('a selection shorter than its sentence offers "Gjithë fjalinë"; the page is asked, and the whole sentence is what gets caught', async () => {
    const d = depo();
    await hap(d);
    await thote(zgjedhja);
    expect(gjej('btn-gjithe-fjalia')).toBeNull();
    await thote(pjese);
    await prek('btn-gjithe-fjalia');
    expect(mockDergesat).toContainEqual({ t: 'gjithFjalia' });
    await thote({ ...zgjedhja, teksti: 'Drita që lë ndezur.', cfi: 'gjithe' });
    expect(gjej('btn-gjithe-fjalia')).toBeNull();
    expect(mockThene).toContain('U zgjodh e gjithë fjalia.');
    await prek('kap-zemra');
    expect(d.gj.idete).toEqual([expect.objectContaining({ teksti: 'Drita që lë ndezur.', cfi: 'gjithe', vendi: 'zemra' })]);
    expect(gjej('btn-gjithe-fjalia')).toBeNull(); // the pill after a capture has no such choice
  });
  test('a sentence that goes on to the next page is said to', async () => {
    await hap(depo({ lloji: 'pdf' }));
    await thote({ ...pjese, cfi: null, faqja: 3, vazhdon: 'pas' });
    expect(gjej('vazhdon-fjalia')!.textContent).toBe('Vazhdon te faqja tjetër, merret e tëra.');
  });
  test('"Hiq anët e bardha" is offered for a PDF only, is sent to the page and stored, and off leaves nothing behind', async () => {
    const d = depo({ lloji: 'pdf' });
    const ruajtje: any[] = []; d.ruajCilesimet = async (c: any) => { ruajtje.push(c); };
    await hap(d);
    await prek('btn-aa');
    const celesi = () => gjej('paneli-pamjes')!.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    await act(async () => { celesi().click(); }); await kalo();
    expect(ruajtje.at(-1).pritAnet).toBe(true);
    expect(mockDergesat.filter((m) => m.t === 'pamja').at(-1).pritAnet).toBe(true);
    await prek('rreshti-prit-anet'); // the name toggles it too
    expect(ruajtje.at(-1)).not.toHaveProperty('pritAnet');
  });
  test('an EPUB has no "Hiq anët e bardha"', async () => {
    await hap(depo());
    await prek('btn-aa');
    expect(gjej('paneli-pamjes')!.textContent).not.toContain('Hiq anët');
  });

  async function deriTeKarta(d: any, kap: number, onFigura?: () => void, onMbyll: () => void = () => undefined, ms = 70_000) {
    mockDergesat.length = 0; mockThene.length = 0;
    const { EkraniLexuesi } = require('../src/lexuesi/EkraniLexuesi'), { createRoot } = require('react-dom/client');
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = createRoot(kutia);
    await act(async () => { rrenja.render(<EkraniLexuesi depo={d} liberId="L" onMbyll={onMbyll} onFigura={onFigura} />); });
    await kalo(60);
    await thote({ t: 'faqja_gati' });
    await thote({ t: 'gati', lloji: 'epub', faqeGjithsej: null });
    for (let i = 0; i < kap; i++) { await thote({ ...zgjedhja, cfi: `z${i}` }); await prek('kap-zemra'); }
    await act(async () => { jest.advanceTimersByTime(ms); });
    await thote(vendi('b', 0.2));
    await prek('btn-mbaro');
  }
  test.each([[1, 'Shiko pikën te figura'], [2, 'Shiko pikat te figura']])('after %i caught the closing card leads to the figure, once, with the reading saved once', async (sa, tekst) => {
    const d = depo(), onFigura = jest.fn(), onMbyll = jest.fn();
    await deriTeKarta(d, sa, onFigura, onMbyll);
    expect(gjej('btn-shiko-piken')!.textContent).toBe(tekst);
    await prek('btn-shiko-piken'); await prek('btn-shiko-piken'); await prek('btn-kthehu-seance');
    expect(onFigura).toHaveBeenCalledTimes(1);
    expect(onMbyll).not.toHaveBeenCalled();
    expect(d.gj.seancat).toHaveLength(1);
  });
  test('the very first caught sentence has its card also after a short reading; later ones do not', async () => {
    const onMbyll = jest.fn();
    await deriTeKarta(depo(), 1, () => undefined, onMbyll, 5_000);
    expect(gjej('seanca-koha')!.textContent).toBe('Lexove nën 1 min');
    expect(gjej('btn-shiko-piken')).not.toBeNull();
    await act(async () => { rrenja.unmount(); }); kutia.remove();
    const d = depo();
    d.merrPreferencat = async () => ({ kapjaUMesua: '2026-12-01T10:00:00.000Z' });
    await deriTeKarta(d, 1, () => undefined, onMbyll, 5_000);
    expect(gjej('seanca-koha')).toBeNull();
    expect(onMbyll).toHaveBeenCalledTimes(1);
  });
  test('no second button with nothing caught, or when the book was opened from the figure', async () => {
    await deriTeKarta(depo(), 0, () => undefined);
    expect(gjej('btn-shiko-piken')).toBeNull();
    await act(async () => { rrenja.unmount(); }); kutia.remove();
    await deriTeKarta(depo(), 1);
    expect(gjej('btn-shiko-piken')).toBeNull();
  });
  test('a full phone is said in the store\'s words: a capture, and the reading on the closing card', async () => {
    const d = depo();
    d.shtoIde = async () => { throw gabimi(); };
    d.ruajSeancen = async () => { throw gabimi(); };
    await hap(d);
    await thote(zgjedhja);
    await prek('kap-zemra');
    expect(gjej('gabim-kapjes')!.textContent).toBe(plot);
    await act(async () => { jest.advanceTimersByTime(70_000); });
    await thote(vendi('b', 0.2));
    await prek('btn-mbaro');
    expect(gjej('karta-seances')!.textContent).toContain('Liro 20 MB');
  });
});
