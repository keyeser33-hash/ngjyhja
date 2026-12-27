// Libra falas, the plan and a field of it as the reader meets them in 1.21.0, with a stand-in for the store and for the web: downloads that go on when
// the place is left, "Ndalo", what is said at the end, the search on our own shelf, the way back from a book, and the sheets of a field.
import { act } from 'react';
import { AccessibilityInfo, Dimensions, Platform } from 'react-native';
import { hiqDraftin, merrDraftin, DRAFTI_U_KTHYE } from '../src/kontrata/draftet';
import { GabimDepoje } from '../src/kontrata/depo';
import { PRITJA_E_PREKJES_MS } from '../src/kontrata/pamja';
import { krijoShkarkimet } from '../src/rafti/shkarkimet';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockThene: string[] = [];
const mockZgjidh = jest.fn();
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: (...a: any[]) => mockZgjidh(...a) }));
jest.mock('../src/ekranet/skedari', () => ({ pergatitSkedarin: async (a: any) => ({ emri: a.name, madhesia: 1, base64: 'x' }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 30; j++) await Promise.resolve(); }); };
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(); };
const me = (etiketa: string) => [...kutia.querySelectorAll<HTMLElement>('[aria-label],[role="button"]')].find((x) => (x.getAttribute('aria-label') ?? x.textContent) === etiketa) ?? null;
const prek = async (etiketa: string) => { const e = me(etiketa); if (!e) throw new Error(`mungon "${etiketa}": ${kutia.textContent}`); if (/^Hiqe/.test(etiketa)) await act(async () => { jest.advanceTimersByTime(380); }); /* a button that removes answers no touch at first (rule 209) */ await act(async () => { e.click(); }); await kalo(); };
const shkruaj = async (etiketa: string, t: string) => {
  const e = me(etiketa) as HTMLInputElement;
  await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, t); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await kalo();
};
/** After the moment in which a button that took another one's place answers no touch (rule 209). */
const prekPasPak = async (etiketa: string) => { await kalo(PRITJA_E_PREKJES_MS + 20); await prek(etiketa); };
const dritare = (width: number, height: number, fontScale: number) => { jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height, scale: 2, fontScale }); };
/** Does what holds this text scroll? */
const rreshqet = (t: string) => {
  let e: Element | null = [...kutia.querySelectorAll('*')].filter((x) => x.textContent?.includes(t)).pop() ?? null;
  if (!e) throw new Error(`mungon "${t}"`);
  for (; e && e !== kutia; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) return true;
  return false;
};
const vlera = (etiketa: string) => (me(etiketa) as HTMLInputElement | null)?.value;
const teksti = () => kutia.textContent ?? '';

const MEDITATIONS = 'gutenberg:2680';
let nr = 0;
/** A shelf and a plan in memory, with the rules the screens rely on: one place per book, and a pot that waits for a book can be given one. */
function depoja(o: { libra?: any[]; vazot?: any[] } = {}) {
  const libra: any[] = o.libra ?? [], vazot: any[] = o.vazot ?? [];
  const gjej = (id: string) => vazot.find((v) => v.vazo.id === id);
  const depo: any = {
    listoLibrat: jest.fn(async () => libra.map((l) => ({ ...l }))), listoVazot: jest.fn(async () => vazot.map((v) => ({ ...v, vazo: { ...v.vazo } }))), listoIdete: async () => [], listoSeancat: async () => [],
    shtoVazo: jest.fn(async (v: any) => {
      const para = v.liberId ? vazot.find((x) => x.liberId === v.liberId) : undefined;
      if (para) { Object.assign(para.vazo, { fusha: v.fusha, nendarja: v.nendarja }); return para.vazo; }
      const vazo = { id: `v${++nr}`, fusha: v.fusha, nendarja: v.nendarja, liberId: v.liberId, titulli: v.titulli ?? libra.find((l) => l.liber.id === v.liberId)?.liber.titulli, autori: v.autori ?? null, celesiFalas: null, shtuar: 'x', mbaruar: null };
      vazot.push({ vazo, liberId: v.liberId }); return vazo;
    }),
    zhvendosVazon: jest.fn(async (id: string, fusha: string, nendarja: string) => { Object.assign(gjej(id).vazo, { fusha, nendarja }); }),
    fshiVazo: jest.fn(async (id: string) => { vazot.splice(vazot.indexOf(gjej(id)), 1); }),
    lidhVazon: jest.fn(async (id: string, liberId: string) => { gjej(id).liberId = liberId; return gjej(id).vazo; }),
    ndryshoVazon: jest.fn(async (id: string, e: any) => Object.assign(gjej(id).vazo, e)),
    shenoTeLexuar: jest.fn(async (id: string, kur: any) => { libra.find((l) => l.liber.id === id).liber.mbaruar = kur; }),
    pranoSkedarin: jest.fn(async (s: any) => { const x = libri('tel', { titulli: s.emri }); libra.push(x); return { liber: x.liber, iRi: true }; }),
  };
  return { depo, libra, vazot };
}
const libri = (id: string, o: any = {}, perqind: number | null = null) => ({
  liber: { id, titulli: `Libri ${id}`, autori: null, lloji: 'epub', skedari: 'x', faqeGjithsej: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, burimi: null, ...o },
  pozicioni: perqind === null ? null : { liberId: id, faqja: null, cfi: 'x', perqind, ndryshuar: '2026-12-20T00:00:00.000Z' },
});
const vazo = (id: string, liberId: string | null, o: any = {}) => ({ vazo: { id, fusha: 'mendja', nendarja: 'qetesia', liberId, titulli: 'Titulli im', autori: null, celesiFalas: null, shtuar: 'x', mbaruar: null, ...o }, liberId });
/** The web, answered by the test. A book that arrives is on the shelf, as the real one does it. */
function rrjeti(libra: any[]) {
  const pritjet = new Map<string, { po: () => void; jo: (m: string) => void }>();
  const rafti: any = {
    kerko: jest.fn(async () => []),
    shkarko: jest.fn((l: any, sinjali: AbortSignal) => new Promise((po, jo) => {
      sinjali.addEventListener('abort', () => jo(new GabimDepoje('u ndërpre')));
      pritjet.set(l.celesi, { po: () => { const x = libri(`f-${l.celesi}`, { titulli: l.titulli, burimi: l.celesi }); libra.push(x); po(x.liber); }, jo: (m) => jo(new GabimDepoje(m)) });
    })),
  };
  return { rafti, ardhur: async (c: string) => { pritjet.get(c)!.po(); await kalo(); }, deshtoi: async (c: string, m: string) => { pritjet.get(c)!.jo(m); await kalo(); } };
}

ueb('1.21.0: Libra falas and the plan', () => {
  const onLexo = jest.fn();
  beforeEach(() => {
    mockThene.length = 0; mockZgjidh.mockReset(); onLexo.mockReset();
    jest.useFakeTimers({ now: new Date('2026-12-27T09:00:00.000Z') });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  const ndertimi = (o: Parameters<typeof depoja>[0] = {}) => {
    const d = depoja(o), w = rrjeti(d.libra), shkarkimet = krijoShkarkimet(w.rafti, d.depo);
    const e = { depo: d.depo, rafti: w.rafti, shkarkimet, onLexo, onMbrapa: () => undefined };
    const rafti = (x: any = {}) => { const { EkraniRaftiFalas } = require('../src/ekranet/EkraniRaftiFalas'); return <EkraniRaftiFalas key="r" {...e} {...x} />; };
    const plani = (x: any = {}) => { const { EkraniPlani } = require('../src/ekranet/EkraniPlani'); return <EkraniPlani key="p" {...e} onFusha={() => undefined} {...x} />; };
    const fusha = (f = 'mendja', x: any = {}) => { const { EkraniFusha } = require('../src/ekranet/EkraniFusha'); return <EkraniFusha key="f" {...e} fusha={f} {...x} />; };
    return { ...d, ...w, shkarkimet, rafti, plani, fusha, rrjeti: w.rafti };
  };

  describe('Libra falas', () => {
    test('our own shelf answers at once, and an empty answer leads to the other source', async () => {
      const n = ndertimi();
      await vizato(n.rafti());
      await shkruaj('Kërko titull ose autor', 'Seneka'); await prek('Kërko');
      expect(teksti()).toContain('Nga rafti ynë');
      expect(teksti()).toContain('Minor Dialogues');
      expect(teksti()).toContain('Asnjë libër me «Seneka» te Gutenberg. Provo mbiemrin e autorit ose titullin në anglisht.');
      await prek('Kërko te Wikisource');
      expect(n.rrjeti.kerko).toHaveBeenLastCalledWith('wikisource', 'Seneka', expect.anything());
      expect(teksti()).toContain('Kërko te Gutenberg');
    });
    test('back from a book: the search and its results stand, nothing is asked again, and the book says "Lexo"', async () => {
      const n = ndertimi();
      const gjetur = [{ celesi: 'gutenberg:9', burimi: 'gutenberg', titulli: 'Essays Nine', autori: 'Emerson', gjuha: 'en', faqja: '' }];
      n.rrjeti.kerko.mockResolvedValue(gjetur);
      let kthimi: any = null;
      await vizato(n.rafti({ onKthimi: (k: any) => { kthimi = k; } }));
      await shkruaj('Kërko titull ose autor', 'Emerson'); await prek('Kërko');
      await prek('Shkarko «Essays Nine»'); await n.ardhur('gutenberg:9');
      await prekPasPak('Lexo «Essays Nine»');
      expect(onLexo).toHaveBeenCalledWith('f-gutenberg:9');
      expect(kthimi).toMatchObject({ teksti: 'Emerson', burimi: 'gutenberg', kerkuar: { pyetja: 'Emerson', libra: gjetur } });
      await vizato(<></>);
      await vizato(n.rafti({ kthimi }));
      expect(vlera('Kërko titull ose autor')).toBe('Emerson');
      expect(me('Lexo «Essays Nine»')).not.toBeNull();
      expect(n.rrjeti.kerko).toHaveBeenCalledTimes(1);
    });
    test('a search that had not answered is not kept as an answer', async () => {
      const n = ndertimi();
      n.rrjeti.kerko.mockReturnValue(new Promise(() => undefined));
      let kthimi: any = null;
      await vizato(n.rafti({ onKthimi: (k: any) => { kthimi = k; } }));
      await shkruaj('Kërko titull ose autor', 'Emerson'); await prek('Kërko');
      expect(kthimi).toMatchObject({ teksti: 'Emerson', kerkuar: null });
    });
    test.each([['failed', 'Nuk u lidh dot me Gutenberg. Kontrollo internetin.'], ['was still running', 'Kërkimi te Gutenberg nuk mbaroi.']])('back from a book of our own shelf when the search %s: our hits, the word and the reason stand, and only a touch asks again', async (si, arsyeja) => {
      const n = ndertimi({ libra: [libri('m', { titulli: 'Meditations', burimi: MEDITATIONS })] });
      n.rrjeti.kerko.mockImplementation(() => (si === 'failed' ? Promise.reject(new GabimDepoje(arsyeja)) : new Promise(() => undefined)));
      let kthimi: any = null;
      await vizato(n.rafti({ onKthimi: (k: any) => { kthimi = k; } }));
      await shkruaj('Kërko titull ose autor', 'Marcus'); await prek('Kërko');
      await prek('Lexo «Meditations»');
      await vizato(<></>);
      await vizato(n.rafti({ kthimi, onKthimi: (k: any) => { kthimi = k; } }));
      expect(vlera('Kërko titull ose autor')).toBe('Marcus');
      expect(teksti()).toContain('Nga rafti ynë');
      expect(me('Lexo «Meditations»')).not.toBeNull();
      expect(teksti()).not.toContain('Parajsa');
      expect(teksti()).toContain(arsyeja);
      expect(n.rrjeti.kerko).toHaveBeenCalledTimes(1);
      // a second book from there comes back the same
      await prek('Lexo «Meditations»'); await vizato(<></>); await vizato(n.rafti({ kthimi }));
      expect(teksti()).toContain(arsyeja);
      n.rrjeti.kerko.mockResolvedValue([]);
      await prek('Provo përsëri');
      expect(n.rrjeti.kerko).toHaveBeenLastCalledWith('gutenberg', 'Marcus', expect.anything());
      expect(teksti()).toContain('Asnjë libër me «Marcus» te Gutenberg.');
    });
    test('what the source is doing stands over our own hits and does not scroll away; with little room it is first in the list', async () => {
      const para = (a: string, b: string) => { const t = teksti(); expect(t).toContain(a); expect(t.indexOf(a)).toBeLessThan(t.indexOf(b)); };
      for (const [lart, k, brenda] of [[844, 1, false], [568, 1, true], [844, 1.6, true]] as const) {
        dritare(390, lart, k);
        const n = ndertimi();
        let po: any, jo: any;
        n.rrjeti.kerko.mockImplementation(() => new Promise((a, b) => { po = a; jo = b; }));
        await vizato(<></>); await vizato(n.rafti());
        await shkruaj('Kërko titull ose autor', 'Naim'); await prek('Kërko');
        para('Po kërkohet te Gutenberg…', 'Nga rafti ynë');
        expect(rreshqet('Po kërkohet te Gutenberg…')).toBe(brenda);
        jo(new GabimDepoje('Gutenberg nuk u përgjigj. Provo përsëri më vonë.')); await kalo();
        para('Gutenberg nuk u përgjigj.', 'Nga rafti ynë'); para('Provo përsëri', 'Nga rafti ynë');
        await prek('Provo përsëri'); po([]); await kalo();
        para('Asnjë libër me «Naim» te Gutenberg.', 'Nga rafti ynë'); para('Kërko te Wikisource', 'Nga rafti ynë');
        expect(rreshqet('Asnjë libër me «Naim»')).toBe(brenda);
        await prek('Kërko te Wikisource'); po([{ celesi: 'wikisource:mul:X', burimi: 'wikisource', titulli: 'X', autori: null, gjuha: null, faqja: '' }]); await kalo();
        para('U gjet 1 libër te Wikisource.', 'Nga rafti ynë');
        expect(mockThene.at(-1)).toBe('U gjet 1 libër te Wikisource.');
      }
    });
    test('a double touch on "Shkarko" does not stop the download it started, nor does one on "Ndalo" start it again', async () => {
      const n = ndertimi();
      await vizato(n.rafti());
      await prek('Shkarko «Meditations»'); await prek('Ndalo shkarkimin e «Meditations»'); await kalo(300); await prek('Ndalo shkarkimin e «Meditations»');
      expect(teksti()).toContain('Po shkarkohet…');
      await kalo(100); await prek('Ndalo shkarkimin e «Meditations»');
      expect(teksti()).not.toContain('Po shkarkohet…');
      await prek('Shkarko «Meditations»');
      expect(n.rrjeti.shkarko).toHaveBeenCalledTimes(1);
      await prekPasPak('Shkarko «Meditations»');
      expect(n.rrjeti.shkarko).toHaveBeenCalledTimes(2);
      await n.ardhur(MEDITATIONS); await prek('Lexo «Meditations»'); // the touch was for "Ndalo"
      expect(onLexo).not.toHaveBeenCalled();
      await prekPasPak('Lexo «Meditations»');
      expect(onLexo).toHaveBeenCalledTimes(1);
    });
    test('the notice leaves the list its room: under the header on a tall screen, first in the list on a small one or with large text', async () => {
      for (const [w, h, k, brenda] of [[390, 844, 1, false], [320, 568, 1, true], [320, 568, 2, true], [360, 800, 2, true]] as const) {
        dritare(w, h, k);
        const n = ndertimi();
        await vizato(<></>); await vizato(n.rafti());
        await prek('Shkarko «Meditations»');
        await shkruaj('Kërko titull ose autor', 'Emerson'); await prek('Kërko');
        await n.ardhur(MEDITATIONS);
        expect(teksti().match(/«Meditations» u shtua në raft\./g)).toHaveLength(1);
        expect(rreshqet('«Meditations» u shtua në raft.')).toBe(brenda);
        expect(me('Lexo «Meditations»')).not.toBeNull();
      }
    });
    test('a download goes on when the place is left, shows as on the way when one comes back, and can be stopped alone', async () => {
      const n = ndertimi();
      await vizato(n.rafti());
      await prek('Shkarko «Meditations»'); await prek('Shkarko «Minor Dialogues»');
      expect(teksti().match(/Po shkarkohet…/g)).toHaveLength(2);
      await vizato(<></>);
      await vizato(n.rafti());
      expect(teksti().match(/Po shkarkohet…/g)).toHaveLength(2);
      await prekPasPak('Ndalo shkarkimin e «Minor Dialogues»');
      expect(mockThene).toContain('Shkarkimi u ndal.');
      expect(me('Shkarko «Minor Dialogues»')).not.toBeNull();
      await n.ardhur(MEDITATIONS);
      expect(me('Lexo «Meditations»')).not.toBeNull();
      expect(n.libra).toHaveLength(1);
    });
    test('the end of a book whose card is not in the list is told under the header, with "Lexo"', async () => {
      const n = ndertimi();
      await vizato(n.rafti());
      await prek('Shkarko «Meditations»');
      await shkruaj('Kërko titull ose autor', 'Emerson'); await prek('Kërko');
      await n.ardhur(MEDITATIONS);
      expect(teksti()).toContain('«Meditations» u shtua në raft.');
      await prek('Lexo «Meditations»');
      expect(onLexo).toHaveBeenCalledWith(`f-${MEDITATIONS}`);
    });
    test('a book that is gone has no "Provo përsëri"', async () => {
      const n = ndertimi();
      await vizato(n.rafti());
      await prek('Shkarko «Meditations»'); await n.deshtoi(MEDITATIONS, 'Ky libër nuk gjendet më te Gutenberg.');
      expect(teksti()).toContain('Ky libër nuk gjendet më te Gutenberg.');
      expect(teksti()).not.toContain('Provo përsëri');
      expect(mockThene).toContain('Ky libër nuk gjendet më te Gutenberg.');
    });
  });

  describe('Plani', () => {
    test('the first book: the word and "Lexo" stay when its card goes, also when it was stopped once', async () => {
      const n = ndertimi();
      await vizato(n.plani());
      await prek('Shkarko «Meditations»');
      expect(teksti()).toContain('Po shkarkohet…');
      await prekPasPak('Ndalo shkarkimin e «Meditations»');
      expect(n.vazot).toHaveLength(0);
      await prekPasPak('Shkarko «Meditations»'); await n.ardhur(MEDITATIONS);
      expect(teksti()).not.toContain('Fillo me një fushë.');
      expect(teksti()).toContain('«Meditations» u shtua në raft dhe te Mendja.');
      expect(mockThene).toContain('«Meditations» u shtua në raft dhe te Mendja.');
      expect(n.vazot).toEqual([expect.objectContaining({ liberId: `f-${MEDITATIONS}` })]);
      await prek('Lexo «Meditations»');
      expect(onLexo).toHaveBeenCalledWith(`f-${MEDITATIONS}`);
    });
    test('"Shkarko", then "Hape fushën": the field says that the book is coming, and it lands there', async () => {
      const n = ndertimi();
      await vizato(n.plani());
      await prek('Shkarko «Meditations»');
      await vizato(n.fusha());
      expect(teksti()).toContain('Meditations');
      expect(teksti()).toContain('Po shkarkohet…');
      await n.ardhur(MEDITATIONS);
      expect(teksti()).not.toContain('Po shkarkohet…');
      expect(n.vazot).toEqual([expect.objectContaining({ liberId: `f-${MEDITATIONS}` })]);
      expect(me('Më shumë për «Meditations»')).not.toBeNull();
    });
    test('a failure stands in its card; a full shelf is no place for "Provo përsëri"', async () => {
      const n = ndertimi();
      await vizato(n.plani());
      await prek('Shkarko «Meditations»'); await n.deshtoi(MEDITATIONS, 'Gutenberg nuk u përgjigj. Provo përsëri më vonë.');
      expect(me('Provo ta shkarkosh përsëri «Meditations»')).not.toBeNull();
      await prekPasPak('Provo ta shkarkosh përsëri «Meditations»'); await n.deshtoi(MEDITATIONS, 'Ky libër është shumë i madh për tani (kufiri është 40 MB).');
      expect(me('Shkarko «Meditations»')).not.toBeNull();
      expect(teksti()).not.toContain('Provo përsëri');
    });
    test('a double touch does not stop the download of a card; the notice goes with the page when there is little room', async () => {
      for (const [h, k, brenda] of [[844, 1, false], [568, 2, true]] as const) {
        dritare(390, h, k);
        const n = ndertimi();
        await vizato(<></>); await vizato(n.plani());
        await prek('Shkarko «Meditations»'); await prek('Ndalo shkarkimin e «Meditations»');
        expect(teksti()).toContain('Po shkarkohet…');
        await n.ardhur(MEDITATIONS);
        expect(teksti().match(/u shtua në raft dhe te Mendja\./g)).toHaveLength(1);
        expect(rreshqet('u shtua në raft dhe te Mendja.')).toBe(brenda);
        await vizato(n.fusha());
        await prek('Më shumë për «Meditations»'); await prek('Hiqe nga fusha'); await prek('Hiqe nga fusha');
        expect(rreshqet('u hoq nga fusha')).toBe(brenda);
      }
    });
    test('the second touch of a double one on "E mbarova" opens nothing that comes in its place; after a failure the button says that it is another try', async () => {
      const n = ndertimi({ libra: [libri('a', {}, 0.98)], vazot: [vazo('v', 'a')] }), onFusha = jest.fn();
      await vizato(n.plani({ onFusha }));
      n.depo.shenoTeLexuar.mockRejectedValueOnce(new GabimDepoje('Nuk u ruajt. Provo përsëri.'));
      await prek('E mbarova «Libri a»');
      await prekPasPak('Provo përsëri: E mbarova «Libri a»');
      expect(teksti()).not.toContain('Je te fundi');
      const mendja = [...kutia.querySelectorAll<HTMLElement>('[aria-label]')].find((x) => x.getAttribute('aria-label')?.startsWith('Mendja.'))!;
      await act(async () => { mendja.click(); });
      expect(onFusha).not.toHaveBeenCalled();
      await kalo(400); await act(async () => { mendja.click(); });
      expect(onFusha).toHaveBeenCalledWith('mendja');
    });
    test('"E mbarova" from the plan marks the book, says it, and the card goes', async () => {
      const n = ndertimi({ libra: [libri('a', {}, 0.98)], vazot: [vazo('v', 'a')] });
      await vizato(n.plani());
      expect(teksti()).toContain('Je te fundi i «Libri a».');
      await prek('E mbarova «Libri a»');
      expect(n.depo.shenoTeLexuar).toHaveBeenCalledWith('a', expect.stringMatching(/^2026-12-27T09:00/));
      expect(teksti()).not.toContain('Je te fundi');
      expect(teksti()).toContain('«Libri a» u shënua si i lexuar.');
    });
  });

  describe('a field', () => {
    const vone = 'mendja|qetesia';
    afterEach(() => { hiqDraftin('vone', vone); hiqDraftin('emri', 'v'); });
    const shto = async (hapi: string) => { await prek('Shto një libër te Qetësia'); await prek(hapi); };

    test('a title being written waits when the sheet goes away, and "Mbrapa" gives it up', async () => {
      const n = ndertimi();
      await vizato(n.fusha());
      await shto('Libër për më vonë');
      expect(teksti()).toContain('Autori mund të mbetet bosh.');
      await shkruaj('Titulli i librit', 'Udhëtimi'); await shkruaj('Autori, nuk është i detyrueshëm', 'Dikush');
      await prek('Mbyll'); // a touch beside the sheet
      await shto('Libër për më vonë');
      expect([vlera('Titulli i librit'), vlera('Autori, nuk është i detyrueshëm')]).toEqual(['Udhëtimi', 'Dikush']);
      expect(teksti()).toContain(DRAFTI_U_KTHYE);
      await prek('Mbrapa');
      expect(merrDraftin('vone', vone)).toBeNull();
      await prek('Libër për më vonë');
      expect(vlera('Titulli i librit')).toBe('');
    });
    test('an author alone waits too; a saved title leaves no draft', async () => {
      const n = ndertimi();
      await vizato(n.fusha());
      await shto('Libër për më vonë'); await shkruaj('Autori, nuk është i detyrueshëm', 'Dikush'); await prek('Mbyll');
      await shto('Libër për më vonë');
      expect([vlera('Titulli i librit'), vlera('Autori, nuk është i detyrueshëm')]).toEqual(['', 'Dikush']);
      await prek('Ruaj');
      expect(teksti()).toContain('Shkruaj titullin e librit.');
      await shkruaj('Titulli i librit', 'Udhëtimi'); await prek('Ruaj');
      expect(n.vazot[0].vazo).toMatchObject({ titulli: 'Udhëtimi', autori: 'Dikush' });
      expect(merrDraftin('vone', vone)).toBeNull();
    });
    test('an empty shelf is no dead end: a file of the phone comes to this very place', async () => {
      const n = ndertimi();
      await vizato(n.fusha());
      await shto('Nga rafti');
      expect(teksti()).toContain('Rafti është ende bosh.');
      mockZgjidh.mockResolvedValueOnce({ canceled: true });
      await prek('Shto nga telefoni');
      expect(n.depo.pranoSkedarin).not.toHaveBeenCalled();
      mockZgjidh.mockResolvedValueOnce({ canceled: false, assets: [{ name: 'Im' }] });
      await prek('Shto nga telefoni');
      expect(n.vazot[0]).toMatchObject({ liberId: 'tel', vazo: { fusha: 'mendja', nendarja: 'qetesia' } });
      expect(teksti()).toContain('«Im» u shtua te Mendja · Qetësia.');
      await prek('Lexo «Im»');
      expect(onLexo).toHaveBeenCalledWith('tel');
    });
    test('the file came and its place did not: said in the sheet, and the book can be picked there', async () => {
      const n = ndertimi();
      await vizato(n.fusha());
      await shto('Nga rafti');
      n.depo.shtoVazo.mockRejectedValueOnce(new GabimDepoje('Nuk u ruajt. Provo përsëri.'));
      mockZgjidh.mockResolvedValueOnce({ canceled: false, assets: [{ name: 'Im' }] });
      await prek('Shto nga telefoni');
      expect(teksti()).toContain('«Im» është në raft, por nuk u vendos në plan.');
      await prek('Shto «Im»');
      expect(n.vazot).toHaveLength(1);
    });
    test('the place is left while the file is being added: it still lands there, and the figure says it', async () => {
      const n = ndertimi(), onLajmi = jest.fn();
      let po: any; const prano = n.depo.pranoSkedarin.getMockImplementation();
      n.depo.pranoSkedarin.mockImplementationOnce((s: any) => new Promise((f) => { po = async () => f(await prano(s)); }));
      await vizato(n.fusha('mendja', { onLajmi }));
      await shto('Nga rafti');
      mockZgjidh.mockResolvedValueOnce({ canceled: false, assets: [{ name: 'Im' }] });
      await prek('Shto nga telefoni');
      expect(teksti()).toContain('Po shtohet…');
      await vizato(<></>);
      await po(); await kalo();
      expect(n.vazot[0]).toMatchObject({ liberId: 'tel', vazo: { fusha: 'mendja', nendarja: 'qetesia' } });
      expect(onLajmi).toHaveBeenCalledWith({ teksti: '«Im» u shtua te Mendja · Qetësia.', gabim: false });
    });
    test('a title for later gets its book from the shelf, in its place', async () => {
      const n = ndertimi({ libra: [libri('a')], vazot: [vazo('v', null)] });
      await vizato(n.fusha());
      await prek('Më shumë për «Titulli im»'); await prek('Zgjidh librin nga rafti'); await prek('Zgjidh «Libri a»');
      expect(n.depo.lidhVazon).toHaveBeenCalledWith('v', 'a');
      expect(teksti()).toContain('«Titulli im» u lidh me «Libri a».');
      expect(me('Lexo «Libri a»')).not.toBeNull();
    });
    test('a file chosen for a title for later whose book has its own place: the sheet says where it stands, and nothing moves', async () => {
      const n = ndertimi({ libra: [libri('a', { titulli: 'Meditime' })], vazot: [vazo('w', 'a', { fusha: 'paraja', nendarja: 'kursimi' }), vazo('v', null)] });
      n.depo.pranoSkedarin.mockImplementation(async () => ({ liber: n.libra[0].liber, iRi: false }));
      await vizato(n.fusha());
      await prek('Më shumë për «Titulli im»'); await prek('Zgjidh librin nga rafti');
      mockZgjidh.mockResolvedValueOnce({ canceled: false, assets: [{ name: 'Im' }] });
      await prek('Shto nga telefoni');
      expect(teksti()).toContain('«Meditime» ka tashmë një vend te Paraja · Kursimi.');
      expect(teksti()).not.toContain('nuk u vendos');
      expect(n.depo.lidhVazon).not.toHaveBeenCalled();
      expect(n.vazot.map((v: any) => [v.liberId, v.vazo.fusha])).toEqual([['a', 'paraja'], [null, 'mendja']]);
    });
    test('a book asked for in Libra falas has no place: its field says so at the end, and how to put it there', async () => {
      const n = ndertimi();
      await vizato(n.rafti()); await prek('Shkarko «Minor Dialogues»');
      await vizato(n.fusha());
      expect(teksti()).toContain('Po shkarkohet…');
      await n.ardhur(n.rrjeti.shkarko.mock.calls[0][0].celesi);
      expect(n.vazot).toHaveLength(0);
      expect(teksti()).toContain('«Minor Dialogues» u shtua në raft. Vendose këtu nga «Shto», «Nga rafti».');
      await shto('Nga rafti'); await prek('Shto «Minor Dialogues»');
      expect(n.vazot).toHaveLength(1);
    });
    test('another try in the sheet is called so', async () => {
      const n = ndertimi();
      await vizato(n.fusha());
      await shto('Libra falas për këtë fushë'); await prek('Shkarko dhe shto «Meditations»');
      await n.deshtoi(MEDITATIONS, 'Gutenberg nuk u përgjigj. Provo përsëri më vonë.');
      expect(me('Provo ta shkarkosh përsëri «Meditations»')?.textContent).toBe('Provo përsëri');
    });
    test('its words can be written again, and wait when the sheet goes away', async () => {
      const n = ndertimi({ vazot: [vazo('v', null)] });
      await vizato(n.fusha());
      await prek('Më shumë për «Titulli im»'); await prek('Ndrysho titullin');
      expect(vlera('Titulli i librit')).toBe('Titulli im');
      await shkruaj('Titulli i librit', 'Titulli i ri'); await prek('Mbyll');
      await prek('Më shumë për «Titulli im»'); await prek('Ndrysho titullin');
      expect(vlera('Titulli i librit')).toBe('Titulli i ri');
      await prek('Ruaj');
      expect(n.depo.ndryshoVazon).toHaveBeenCalledWith('v', { titulli: 'Titulli i ri', autori: null });
      expect(merrDraftin('emri', 'v')).toBeNull();
      expect(me('Më shumë për «Titulli i ri»')).not.toBeNull();
    });
    test('what leaves the field is said on the page too, until the next action', async () => {
      const n = ndertimi({ libra: [libri('a')], vazot: [vazo('v', 'a'), vazo('w', null)] });
      await vizato(n.fusha());
      await prek('Më shumë për «Libri a»'); await prek('Hiqe nga fusha'); await prek('Hiqe nga fusha');
      expect(teksti()).toContain('«Libri a» u hoq nga fusha. Libri mbetet në raft.');
      await prek('Më shumë për «Titulli im»'); await prek('Zhvendose'); await prek('Paraja, Kursimi');
      expect(teksti()).not.toContain('u hoq nga fusha');
      expect(teksti()).toContain('«Titulli im» u vendos te Paraja · Kursimi.');
    });
    test('"E mbarova" and its way back stand in the sheet of a book', async () => {
      const n = ndertimi({ libra: [libri('a', {}, 0.3)], vazot: [vazo('v', 'a')] });
      await vizato(n.fusha());
      await prek('Më shumë për «Libri a»'); await prek('E mbarova');
      expect(n.libra[0].liber.mbaruar).toEqual(expect.any(String));
      await prek('Më shumë për «Libri a»'); await prek('Nuk e kam mbaruar');
      expect(n.libra[0].liber.mbaruar).toBeNull();
    });
    test('a free book that is on the shelf already is placed, not downloaded again', async () => {
      const n = ndertimi({ libra: [libri('a', { titulli: 'Meditations', burimi: MEDITATIONS })] });
      await vizato(n.fusha());
      await shto('Libra falas për këtë fushë');
      await prek('Vendose këtu «Meditations»');
      expect(n.rrjeti.shkarko).not.toHaveBeenCalled();
      expect(n.vazot[0].liberId).toBe('a');
    });
    test('a download from the sheet closes only that sheet; its failure after the sheet closed is told by the page', async () => {
      const n = ndertimi();
      await vizato(n.fusha());
      await shto('Libra falas për këtë fushë'); await prek('Shkarko dhe shto «Meditations»');
      await prek('Mbyll'); await shto('Libër për më vonë');
      await n.ardhur(MEDITATIONS);
      expect(me('Titulli i librit')).not.toBeNull(); // the other opening stays
      expect(teksti()).toContain('«Meditations» u shtua në raft dhe te Mendja.');
      await prek('Mbyll'); await shto('Libra falas për këtë fushë'); await prek('Shkarko dhe shto «The Tao Teh King»');
      await prek('Mbrapa'); await prek('Libër për më vonë');
      await n.ardhur(n.rrjeti.shkarko.mock.calls.at(-1)[0].celesi);
      expect(me('Titulli i librit')).not.toBeNull(); // nor is the same sheet closed under someone who writes
      await prek('Mbrapa'); await prek('Libra falas për këtë fushë'); await prek('Shkarko dhe shto «Minor Dialogues»');
      const celesi = n.rrjeti.shkarko.mock.calls.at(-1)[0].celesi;
      await prek('Mbyll'); await n.deshtoi(celesi, 'Gutenberg nuk u përgjigj. Provo përsëri më vonë.');
      expect(teksti()).toContain('«Minor Dialogues» nuk u shkarkua. Gutenberg nuk u përgjigj. Provo përsëri më vonë.');
    });
  });
});
