// 1.21.0, the screen of Thesari as the reader meets it, with a stand-in for the store: the way back from a book, a tap on a sentence, what is
// said after a correction, the question before a sentence goes, and the empty place.
import React, { act } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { hiqDraftin, mbajDraftin } from '../src/kontrata/draftet';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockThene: string[] = [];
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 30; j++) await Promise.resolve(); }); };
const vizato = async (e: any, ms?: number) => { await act(async () => { rrenja.render(e); }); await kalo(ms); };
const me = (etiketa: string) => [...kutia.querySelectorAll<HTMLElement>('[aria-label]')].find((x) => x.getAttribute('aria-label') === etiketa) ?? null;
const prek = async (etiketa: string) => { const e = me(etiketa); if (!e) throw new Error(`mungon "${etiketa}": ${kutia.textContent}`); if (/^Hiqe/.test(etiketa)) await act(async () => { jest.advanceTimersByTime(380); }); /* a button that removes answers no touch at first (rule 209) */ await act(async () => { e.click(); }); await kalo(); };
const shkruaj = async (etiketa: string, t: string) => {
  const e = me(etiketa) as HTMLInputElement;
  await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, t); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await kalo();
};
const teksti = () => kutia.textContent ?? '';

const ide = (id: string, o: any = {}) => ({ ide: { id, liberId: 'L', vendi: 'koka', teksti: `Fjalia ${id}`, shenimi: null, faqja: 3, cfi: null, kapur: '2026-12-01T10:00:00.000Z', ...o }, titulliLibrit: 'Meditime', autoriLibrit: 'Mark Aureli' });
const depoja = (idete: any[]) => ({
  listoIdete: async () => idete.map((x) => ({ ...x })), merrPreferencat: async () => ({ kopjaEFundit: '2026-12-24T08:00:00.000Z' }),
  ndryshoIden: jest.fn(async (id: string, n: any) => { const i = idete.findIndex((x) => x.ide.id === id); idete[i] = { ...idete[i], ide: { ...idete[i].ide, ...n } }; return idete[i].ide; }),
  ndryshoShenimin: jest.fn(async (id: string, shenimi: string | null) => { const i = idete.findIndex((x) => x.ide.id === id); idete[i] = { ...idete[i], ide: { ...idete[i].ide, shenimi } }; }),
  fshiIde: jest.fn(async (id: string) => { idete.splice(idete.findIndex((x) => x.ide.id === id), 1); }),
}) as any;
const ekrani = (depo: any, o: any = {}) => { const { EkraniThesari } = require('../src/ekranet/EkraniThesari'); return <EkraniThesari depo={depo} onHapTe={() => undefined} onMbrapa={() => undefined} onBiblioteka={() => undefined} onKopja={() => undefined} {...o} />; };
const KERKO = 'Kërko te fjalitë e tua';

ueb('Thesari 1.21.0', () => {
  beforeEach(() => {
    mockThene.length = 0;
    jest.useFakeTimers({ now: new Date('2026-12-24T09:00:00.000Z') });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  describe('back from a book (idete-3, hapat-9, guaska-5)', () => {
    const shume = (n: number) => Array.from({ length: n }, (_, i) => ide(`i${i}`, { vendi: i % 2 ? 'zemra' : 'koka' }));
    const shko = () => { const { FlatList } = require('react-native'); return jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => undefined); };
    // jsdom has no window size; a phone does, and a short list is told from a long one by it.
    beforeEach(() => { for (const [k, value] of [['clientWidth', 390], ['clientHeight', 844]] as const) Object.defineProperty(document.documentElement, k, { value, configurable: true }); window.dispatchEvent(new Event('resize')); });

    test('the way to the book says which sentence it was', async () => {
      const onHapTe = jest.fn();
      await vizato(ekrani(depoja(shume(3)), { onHapTe }));
      await prek('Më shumë për «Fjalia i1»'); await prek('Hap te libri');
      expect(onHapTe).toHaveBeenCalledWith('L', { faqja: 3, ide: 'i1' }, 'i1');
    });
    test('the list is drawn from that sentence on, in the place and the search that were kept', async () => {
      shko();
      await vizato(ekrani(depoja(shume(400)), { ideja: 'i300' }));
      expect(teksti()).toContain('Fjalia i300'); expect(teksti()).toContain('Fjalia i307'); expect(teksti()).not.toMatch(/Fjalia i1(?!\d)/);
      await vizato(<></>);
      await vizato(ekrani(depoja(shume(60)), { ideja: 'i41', vendi: 'zemra', kerkimi: 'fjalia' }));
      expect(teksti()).toContain('Fjalia i41'); expect(teksti()).not.toContain('Fjalia i3Meditime');
    });
    test('another search or another place starts at the top again', async () => {
      const s = shko();
      await vizato(ekrani(depoja(shume(400)), { ideja: 'i300' }));
      s.mockClear();
      await prek('Zemra, 200 fjali');
      expect(s.mock.calls).toEqual([[{ offset: 0, animated: false }]]);
      expect(teksti()).toContain('Fjalia i1Zemra');
    });
    test('a sentence that is gone, filtered out or the first one: the top, as always', async () => {
      for (const o of [{ ideja: 'xx' }, { ideja: 'i41', vendi: 'koka' }, { ideja: 'i0' }, {}]) {
        await vizato(ekrani(depoja(shume(60)), o)); expect(teksti()).toContain('Fjalia i0Koka'); await vizato(<></>);
      }
    });
    describe('the list stands at the sentence, also with new ones above it (a phone does not hold the place by itself)', () => {
      const rreshti = (fillimi: string) => { let e: any = [...kutia.querySelectorAll<HTMLElement>('[role=button]')].find((x) => x.getAttribute('aria-label')?.startsWith(fillimi)) ?? null; while (e && !e.__reactLayoutHandler) e = e.parentElement; return e; };
      const lista = () => { let e: any = rreshti('Rreshti k'); while (!/auto|scroll/.test(getComputedStyle(e).overflowY)) e = e.parentElement; return e; };
      const matet = async (e: any, height: number) => { await act(async () => { e.__reactLayoutHandler({ nativeEvent: { layout: { x: 0, y: 0, width: 358, height } } }); }); await kalo(200); };
      const permbajtjaU = (height: number) => matet(lista().firstElementChild, height); // as a phone does: the whole first, then the rows in it
      const leviz = async (y: number) => { Object.entries({ scrollTop: y, scrollHeight: 9000, offsetHeight: 700 }).forEach(([k, value]) => Object.defineProperty(lista(), k, { value, configurable: true })); await act(async () => { lista().dispatchEvent(new Event('scroll')); }); await kalo(200); };
      /** Rows of 100, a line of 1 between them. The reader opens a book from `ideja`, catches two long sentences there, and is back. */
      let here = 0; // the heights are remembered by the sentence: each test has its own
      const kthehu = async (ideja: number) => {
        const v = `v${here++}-`, idete = Array.from({ length: 60 }, (_, k) => ide(`${v}${k}`, { teksti: `Rreshti k${k}` })), depo = depoja(idete), s = shko();
        await vizato(ekrani(depo));
        for (let k = 0; k < 8; k++) await matet(rreshti(`Rreshti k${k}.`), 100);
        await vizato(<></>);
        idete.unshift(ide(`${v}r0`, { teksti: 'E re r0' }), ide(`${v}r1`, { teksti: 'E re r1' }));
        await vizato(ekrani(depo, { ideja: `${v}${ideja}` })); s.mockClear();
        return () => s.mock.calls.map((x: any) => x[0].offset);
      };
      test('each change above it, of the whole or of one row, places it again', async () => {
        const ku = await kthehu(3);
        await permbajtjaU(6200); expect(ku()).toEqual([5 * 101 - 64]);
        await matet(lista(), 700); await leviz(5 * 101 - 64);
        expect(teksti()).toContain('E re r0'); // the window reaches the new ones: only now is their height known
        await matet(rreshti('E re r0'), 600); await matet(rreshti('E re r1'), 400);
        expect(ku().at(-1)).toBe(601 + 401 + 3 * 101 - 64);
        const sa = ku().length; await matet(rreshti('E re r1'), 400); expect(ku()).toHaveLength(sa); // nothing new, nothing asked
      });
      test('moved by anything else (a finger, a wheel, the screen reader), it is left alone', async () => {
        const ku = await kthehu(3);
        await permbajtjaU(6200); await matet(lista(), 700); await leviz(5 * 101); await leviz(5 * 101 - 64); // where the list itself goes, and where it was asked to
        await matet(rreshti('E re r0'), 600); const sa = ku().length; expect(sa).toBeGreaterThan(1);
        await leviz(200); await matet(rreshti('E re r1'), 400); await permbajtjaU(7000);
        expect(ku()).toHaveLength(sa);
      });
      test('and the rows on top are not drawn all at once when it is let go of: they would push it away', async () => {
        const ku = await kthehu(50);
        await permbajtjaU(6200); expect(ku()).toEqual([52 * 101 - 64]);
        await matet(lista(), 700); await leviz(52 * 101 - 64); await leviz(52 * 101 - 300);
        expect(teksti()).toContain('Rreshti k50'); expect(teksti()).not.toContain('E re r0');
      });
    });
    test('a short list is drawn whole: one that cannot move would never draw what is above', async () => {
      await vizato(ekrani(depoja(shume(4)), { ideja: 'i3' }));
      for (const i of [0, 1, 2, 3]) expect(teksti()).toContain(`Fjalia i${i}`);
    });
  });

  test('a tap on the sentence opens its choices, and it is a button (hapat-13)', async () => {
    await vizato(ekrani(depoja([ide('a')])));
    const e = me('Fjalia a. Koka. Meditime, f. 3, 1 dhj');
    expect(e?.getAttribute('role')).toBe('button');
    await prek('Fjalia a. Koka. Meditime, f. 3, 1 dhj');
    expect(teksti()).toContain('Ktheje në veprim');
  });

  test('the search says what it looks at (hapat-25)', async () => {
    await vizato(ekrani(depoja([ide('a')])));
    await prek(KERKO);
    expect(me(KERKO)?.getAttribute('placeholder')).toBe('Fjali, libër ose autor');
  });

  describe('a saved sentence that leaves the list (idete-5)', () => {
    test('the searched word was corrected: told in sight and aloud, until another search', async () => {
      await vizato(ekrani(depoja([ide('a', { teksti: 'Rruge e gjatë' }), ide('b')])));
      await prek(KERKO); await shkruaj(KERKO, 'rruge');
      await prek('Më shumë për «Rruge e gjatë»'); await prek('Ndrysho fjalinë');
      await shkruaj('Fjalia', 'Udhë e gjatë'); await prek('Ruaj');
      expect(teksti()).toContain('U ruajt. Nuk ka më fjalën që kërkove.');
      expect(mockThene).toContain('U ruajt. Nuk ka më fjalën që kërkove.');
      await shkruaj(KERKO, 'udhë');
      expect(teksti()).not.toContain('U ruajt.'); expect(teksti()).toContain('Udhë e gjatë');
    });
    test('its only sentence moved to another place; the line goes when that place is opened', async () => {
      await vizato(ekrani(depoja([ide('a', { vendi: 'zemra' }), ide('b')])));
      await prek('Zemra, 1 fjali'); await prek('Më shumë për «Fjalia a»'); await prek('Ndrysho fjalinë');
      await prek('Vendi: Duart'); await prek('Ruaj');
      expect(teksti()).toContain('U ruajt. Tani është te Duart.'); expect(teksti()).toContain('Ende asnjë fjali te Zemra.');
      await prek('Duart, 1 fjali');
      expect(teksti()).not.toContain('U ruajt.');
    });
    test('found by its note, and the note was changed', async () => {
      const depo = depoja([ide('a', { shenimi: 'për gjyshin' }), ide('b')]);
      await vizato(ekrani(depo));
      await prek(KERKO); await shkruaj(KERKO, 'gjyshin');
      await prek('Më shumë për «Fjalia a»'); await act(async () => { [...kutia.querySelectorAll<HTMLElement>('[role=button]')].find((x) => x.textContent === 'Ndrysho shënimin')!.click(); }); await kalo();
      await shkruaj('Shënimi për fjalinë', ''); await prek('Ruaj');
      expect(depo.ndryshoShenimin).toHaveBeenCalledWith('a', null);
      expect(teksti()).toContain('U ruajt. Nuk ka më fjalën që kërkove.');
    });
    test('a sentence that stays in sight says nothing more', async () => {
      await vizato(ekrani(depoja([ide('a')])));
      await prek('Më shumë për «Fjalia a»'); await prek('Ndrysho fjalinë'); await shkruaj('Fjalia', 'Fjalia a e plotë'); await prek('Ruaj');
      expect(teksti()).toContain('Fjalia a e plotë'); expect(teksti()).not.toContain('U ruajt.');
    });
  });

  test('before a sentence goes: its note is named, saved or not, and it is said when it is gone (tekstet-20)', async () => {
    const depo = depoja([ide('a', { shenimi: 'Gjyshi' }), ide('b'), ide('c')]);
    await vizato(ekrani(depo));
    await prek('Më shumë për «Fjalia a»'); await prek('Hiqe fjalinë');
    expect(teksti()).toContain('Ta heq këtë fjali bashkë me shënimin tënd? Nuk kthehen më.');
    const titulli = [...kutia.querySelectorAll<HTMLElement>('[role=heading]')].find((x) => x.textContent === 'Fjalia a')!;
    expect(titulli.getAttribute('style')).toContain('-webkit-line-clamp: 4'); // who removes a sentence sees which one (pamja-14)
    await kalo(400); await prek('Hiqe'); // a button that removes takes no touch at first (rule 209)
    expect(depo.fshiIde).toHaveBeenCalledWith('a'); expect(mockThene).toContain('Fjalia u hoq.');
    mbajDraftin('shenimi', 'b', { teksti: 'i paruajtur' }, null);
    await prek('Më shumë për «Fjalia b»'); await prek('Hiqe fjalinë');
    expect(teksti()).toContain('bashkë me shënimin tënd');
    hiqDraftin('shenimi', 'b');
    await act(async () => { [...kutia.querySelectorAll<HTMLElement>('[role=button]')].find((x) => x.textContent === 'Anulo')!.click(); }); await kalo();
    await prek('Më shumë për «Fjalia c»'); await prek('Hiqe fjalinë');
    expect(teksti()).toContain('Ta heq këtë fjali nga Thesari? Nuk kthehet më.');
  });

  test('both buttons stand under what scrolls at every text size, the one that keeps the words too (rule 209)', async () => {
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 320, configurable: true });
    const { Dimensions } = require('react-native');
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 320, height: 568, scale: 2, fontScale: 2 });
    const rrjedh = (e: Element | null) => { for (let x = e; x && x !== kutia; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowY)) return true; return false; };
    const buton = (t: string) => [...kutia.querySelectorAll<HTMLElement>('[role=button]')].find((x) => x.textContent === t)!;
    await vizato(ekrani(depoja([ide('a', { shenimi: 'Gjyshi' })])));
    for (const [hapi, dyti] of [['Ndrysho fjalinë', 'Ruaj'], ['Ndrysho shënimin', 'Ruaj'], ['Hiqe fjalinë', 'Hiqe']]) {
      await prek('Më shumë për «Fjalia a»');
      expect(rrjedh(me('Hiqe fjalinë'))).toBe(true);
      await act(async () => { (me(hapi) ?? buton(hapi)).click(); }); await kalo();
      for (const t of [dyti, 'Anulo']) expect([hapi, t, rrjedh(buton(t))]).toEqual([hapi, t, false]);
      await act(async () => { buton('Anulo').click(); }); await kalo();
    }
  });

  test('a second quick touch belongs to what stood there: a sheet, each of its steps and the list behind it take none at first', async () => {
    const roja = () => kutia.querySelector('[data-testid=roja-e-prekjes]');
    await vizato(ekrani(depoja([ide('a')])));
    expect(roja()).toBeNull();
    await prek('Më shumë për «Fjalia a»');
    expect(roja()).not.toBeNull(); expect(roja()!.parentElement!.lastElementChild).toBe(roja()); // over everything the page shows
    await kalo(400); expect(roja()).toBeNull();
    await prek('Hiqe fjalinë'); expect(roja()).not.toBeNull(); await kalo(400); expect(roja()).toBeNull();
    await act(async () => { [...kutia.querySelectorAll<HTMLElement>('[role=button]')].find((x) => x.textContent === 'Anulo')!.click(); }); await kalo();
    expect(roja()).not.toBeNull(); await kalo(400); expect(roja()).toBeNull(); // nor does the sentence behind "Anulo"
    await prek('Më shumë për «Fjalia a»'); await kalo(400); await prek('Ndrysho fjalinë'); expect(roja()).not.toBeNull();
  });

  test('empty: the book in hand is the way forward, otherwise Biblioteka (rule 210)', async () => {
    const onVazhdo = jest.fn(), onBiblioteka = jest.fn();
    const buton = (t: string) => [...kutia.querySelectorAll<HTMLElement>('[role=button]')].find((x) => x.textContent === t) ?? null;
    await vizato(ekrani(depoja([]), { vazhdo: { liber: { id: 'L', titulli: 'Meditime' }, pozicioni: null }, onVazhdo, onBiblioteka }));
    expect(buton('Hap Bibliotekën')).toBeNull();
    await act(async () => { buton('Vazhdo «Meditime»')!.click(); });
    expect(onVazhdo).toHaveBeenCalledWith('L');
    await vizato(<></>);
    await vizato(ekrani(depoja([]), { vazhdo: null, onVazhdo, onBiblioteka }));
    await act(async () => { buton('Hap Bibliotekën')!.click(); });
    expect(onBiblioteka).toHaveBeenCalledTimes(1);
  });
});
