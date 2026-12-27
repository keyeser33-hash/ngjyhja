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
      expect(onHapTe).toHaveBeenCalledWith('L', { faqja: 3 }, 'i1');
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
    await prek('Hiqe');
    expect(depo.fshiIde).toHaveBeenCalledWith('a'); expect(mockThene).toContain('Fjalia u hoq.');
    mbajDraftin('shenimi', 'b', { teksti: 'i paruajtur' }, null);
    await prek('Më shumë për «Fjalia b»'); await prek('Hiqe fjalinë');
    expect(teksti()).toContain('bashkë me shënimin tënd');
    hiqDraftin('shenimi', 'b');
    await act(async () => { [...kutia.querySelectorAll<HTMLElement>('[role=button]')].find((x) => x.textContent === 'Anulo')!.click(); }); await kalo();
    await prek('Më shumë për «Fjalia c»'); await prek('Hiqe fjalinë');
    expect(teksti()).toContain('Ta heq këtë fjali nga Thesari? Nuk kthehet më.');
  });

  test('large text: only the way out stands under what scrolls, the other button ends the text (rule 209)', () => {
    const { ndajButonat } = require('../src/ekranet/FletaENdryshimit');
    expect(ndajButonat(1, <i />, <b />).brenda).toBeNull();
    expect(ndajButonat(1.6, <i />, <b />, 'Gabim').fundi).toEqual(<i />);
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
