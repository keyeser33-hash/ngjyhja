// The screens of 1.10.0 as the reader meets them, with a stand-in for the store: the line about a copy (rule 128), the correction of a sentence
// (rule 133), the books after a restore (rule 137), "Shto librin tim" (rule 141) and the list of errors (rule 139).
import React, { act } from 'react';
import { AccessibilityInfo, Share, Platform } from 'react-native';
import { hiqDraftin, merrDraftin } from '../src/kontrata/draftet';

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
const me = (etiketa: string) => [...kutia.querySelectorAll<HTMLElement>('[aria-label]')].find((x) => x.getAttribute('aria-label') === etiketa) ?? null;
const prek = async (etiketa: string) => { const e = me(etiketa); if (!e) throw new Error(`mungon "${etiketa}": ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(); };
const shkruaj = async (etiketa: string, t: string) => {
  const e = me(etiketa) as HTMLInputElement;
  await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, t); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await kalo();
};
const teksti = () => kutia.textContent ?? '';
const vonese = () => { let zgjidh: any, hidh: any; const p = new Promise<any>((a, b) => { zgjidh = a; hidh = b; }); return { p, zgjidh, hidh }; };

ueb('1.10.0', () => {
  beforeEach(() => {
    mockThene.length = 0; mockZgjidh.mockReset();
    jest.useFakeTimers({ now: new Date('2026-12-24T09:00:00.000Z') });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  describe('Thesari', () => {
    const ide = (id: string, o: any = {}) => ({ ide: { id, liberId: 'L', vendi: 'koka', teksti: `Fjalia ${id}`, shenimi: null, faqja: 3, cfi: null, kapur: '2026-12-01T10:00:00.000Z', ...o }, titulliLibrit: 'Meditime', autoriLibrit: 'Mark Aureli' });
    const depoja = (idete: any[], prefs: any = { kopjaEFundit: null }) => {
      const ruajtur: any[] = [];
      return { ruajtur, depo: {
        listoIdete: async () => idete.map((x) => ({ ...x })), merrPreferencat: async () => prefs,
        ndryshoPreferencat: jest.fn(async () => { throw new Error('plot'); }),
        ndryshoIden: jest.fn(async (id: string, n: any) => { const i = idete.findIndex((x) => x.ide.id === id); idete[i] = { ...idete[i], ide: { ...idete[i].ide, ...n } }; ruajtur.push([id, n]); return idete[i].ide; }),
      } as any };
    };
    const shume = () => Array.from({ length: 20 }, (_, i) => ide(`i${i}`));
    const ekrani = (depo: any, o: any = {}) => { const { EkraniThesari } = require('../src/ekranet/EkraniThesari'); return <EkraniThesari depo={depo} onHapTe={() => undefined} onMbrapa={() => undefined} onBiblioteka={() => undefined} onKopja={() => undefined} {...o} />; };

    test('the line: it opens the copy, and closing it holds also when the write fails', async () => {
      const onKopja = jest.fn();
      const { depo } = depoja(shume());
      await vizato(ekrani(depo, { onKopja }));
      expect(teksti()).toContain('Ke 20 fjali dhe asnjë kopje.');
      await prek('Ruaj një kopje');
      expect(onKopja).toHaveBeenCalled();
      await prek('Mbylle rreshtin për kopjen');
      expect(depo.ndryshoPreferencat).toHaveBeenCalledWith({ kopjaMeVone: expect.any(String) });
      expect(teksti()).not.toContain('asnjë kopje');
    });
    test('not at one place of the body, not with a search; preferences that fail leave the sentences', async () => {
      await vizato(ekrani(depoja(shume()).depo, { vendi: 'koka' }));
      expect(teksti()).not.toContain('asnjë kopje');
      await vizato(<></>);
      await vizato(ekrani(depoja(shume()).depo, { kerkimi: 'Fjalia' }));
      expect(teksti()).not.toContain('asnjë kopje');
      await vizato(<></>);
      const { depo } = depoja(shume());
      depo.merrPreferencat = async () => { throw new Error('x'); };
      await vizato(ekrani(depo));
      expect(teksti()).toContain('Fjalia i0');
      expect(teksti()).not.toContain('asnjë kopje');
    });
    test('a sentence is corrected: new words and place; it leaves the chosen filter with a spoken word', async () => {
      const { depo, ruajtur } = depoja([ide('a'), ide('b')]);
      await vizato(ekrani(depo));
      await prek('Koka, 2 fjali');
      await prek('Më shumë për «Fjalia a»');
      await prek('Ndrysho fjalinë');
      await shkruaj('Fjalia', 'Fjalia a e plotë');
      await prek('Vendi: Zemra');
      await prek('Ruaj');
      expect(ruajtur).toEqual([['a', { teksti: 'Fjalia a e plotë', vendi: 'zemra' }]]);
      expect(mockThene).toContain('U ruajt. Tani është te Zemra.');
      expect(teksti()).toContain('U ruajt. Tani është te Zemra.');
      expect(teksti()).not.toContain('Fjalia a');
      expect(me('Zemra, 1 fjali')).not.toBeNull();
      expect(merrDraftin('ideja', 'a')).toBeNull();
    });
    test('a new place alone is kept as a draft; a failed save keeps the sheet; an empty sentence is not sent', async () => {
      const { depo } = depoja([ide('a')]);
      depo.ndryshoIden = jest.fn(async () => { throw new Error('plot'); });
      await vizato(ekrani(depo));
      await prek('Më shumë për «Fjalia a»'); await prek('Ndrysho fjalinë');
      await prek('Vendi: Duart');
      expect(merrDraftin('ideja', 'a')).toEqual({ teksti: 'Fjalia a', vendi: 'duart' });
      await prek('Ruaj');
      expect(teksti()).toContain('Fjalia nuk u ruajt. Provo përsëri.');
      await shkruaj('Fjalia', '   ');
      await prek('Ruaj');
      expect(teksti()).toContain('Shkruaj fjalinë.');
      expect(depo.ndryshoIden).toHaveBeenCalledTimes(1);
      hiqDraftin('ideja', 'a');
    });
    test('a sentence of a removed book: its name stays, no "Hap te libri", and it is sent with the name', async () => {
      const dergo = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as any);
      await vizato(ekrani(depoja([{ ...ide('a'), hequr: true }]).depo));
      expect(teksti()).toContain('Meditime · jo më në raft');
      await prek('Më shumë për «Fjalia a»');
      expect(me('Hap te libri')).toBeNull();
      expect(teksti()).not.toContain('Hap te libri');
      await prek('Dërgoje fjalinë në një aplikacion tjetër');
      expect(dergo).toHaveBeenCalledWith({ message: '«Fjalia a»\nMark Aureli, Meditime' });
    });
  });

  describe('Biblioteka', () => {
    const liber = (id: string, o: any = {}) => ({ liber: { id, titulli: id, autori: null, lloji: 'epub', skedari: 's', faqeGjithsej: null, shtuar: '2026-12-01T10:00:00.000Z', mbaruar: null, ...o }, pozicioni: null });
    const depoja = (libra: any[], o: any = {}) => ({ listoLibrat: async () => libra.map((x) => ({ ...x })), listoVazot: async () => [], vendetELibrave: async () => new Map(), ...o }) as any;
    const skedar = (name: string) => ({ canceled: false, assets: [{ name, uri: 'u', size: 1 }] });
    const ekrani = (depo: any, o: any = {}) => { const { EkraniBiblioteka } = require('../src/ekranet/EkraniBiblioteka'); return <EkraniBiblioteka depo={depo} rafti={{}} onHap={() => undefined} onMbrapa={() => undefined} onRaftiFalas={() => undefined} onPlani={() => undefined} {...o} />; };

    test('"Shto librin tim" opens the file list once, also after a cancel', async () => {
      mockZgjidh.mockResolvedValue({ canceled: true, assets: null });
      const depo = depoja([]);
      await vizato(ekrani(depo, { shto: true }));
      expect(mockZgjidh).toHaveBeenCalledTimes(1);
      await vizato(ekrani(depo, { shto: true, zgjimi: 2 }));
      expect(mockZgjidh).toHaveBeenCalledTimes(1);
    });
    test('the notice after adding opens that book', async () => {
      mockZgjidh.mockResolvedValue(skedar('a.epub'));
      const libra: any[] = [];
      const hapur: string[] = [];
      const depo = depoja(libra, { pranoSkedarin: async () => { const x = liber('Meditime'); libra.push(x); return { liber: x.liber, iRi: true }; } });
      await vizato(ekrani(depo, { shto: true, onHap: (id: string) => hapur.push(id) }));
      expect(teksti()).toContain('«Meditime» u shtua në raft.');
      await prek('Lexo «Meditime»');
      expect(hapur).toEqual(['Meditime']);
    });
    const tre = () => ['A', 'B', 'C'].map((id) => liber(id, { skedari: '', burimi: `gutenberg:${id}` }));
    test('all free books one after another; one that fails is named at the end', async () => {
      const libra = tre();
      const v = libra.map(() => vonese()); let i = 0;
      const rafti = { shkarkoPerseri: () => v[i++].p };
      await vizato(ekrani(depoja(libra), { rafti }));
      await prek('Shkarko përsëri librat falas (3)');
      expect(teksti()).toContain('1 nga 3');
      libra[0] = liber('A', { burimi: 'gutenberg:A' }); v[0].zgjidh(); await kalo();
      expect(teksti()).toContain('2 nga 3');
      v[1].hidh(new Error('lidhja')); await kalo();
      libra[2] = liber('C', { burimi: 'gutenberg:C' }); v[2].zgjidh(); await kalo();
      expect(teksti()).toContain('2 libra u shkarkuan dhe janë gati. Nuk u shkarkua: «B».');
      expect(me('Shkarko përsëri librat falas (1)')).not.toBeNull();
    });
    test('it can be stopped, and leaving the page stops it', async () => {
      const sinjalet: AbortSignal[] = [];
      const rafti = { shkarkoPerseri: (_: any, s: AbortSignal) => { sinjalet.push(s); return new Promise((_a, jo) => s.addEventListener('abort', () => jo(new Error('abort')))); } };
      const depo = depoja(tre());
      await vizato(ekrani(depo, { rafti }));
      await prek('Shkarko përsëri librat falas (3)');
      await prek('Ndalo shkarkimin');
      expect(teksti()).toContain('Shkarkimi u ndal.');
      await prek('Shkarko përsëri librat falas (3)');
      await vizato(<></>);
      expect(sinjalet.map((s) => s.aborted)).toEqual([true, true]);
    });
    test('a file that calls itself something else: asked, and another one can be chosen', async () => {
      const libra = [liber('Meditime', { skedari: '' })];
      mockZgjidh.mockResolvedValue(skedar('tjeter.epub'));
      const emrat = ['Walden', 'Meditime'];
      const zevendeso = jest.fn(async () => libra[0].liber);
      const depo = depoja(libra, { vendosSkedarin: async () => { libra[0] = liber('Meditime'); return libra[0].liber; }, zevendesoSkedarin: zevendeso, titulliNeSkedar: async () => emrat.shift() ?? null });
      await vizato(ekrani(depo));
      await prek('«Meditime», pa skedar, ende pa ide. Prek për të shtuar skedarin.');
      await prek('Zgjidh skedarin');
      expect(teksti()).toContain('Ky skedar e quan veten «Walden». Nëse nuk është ky, zgjidh tjetrin.');
      await prek('Zgjidh tjetrin');
      expect(zevendeso).toHaveBeenCalledTimes(1);
      expect(teksti()).not.toContain('e quan veten');
    });
    test('an own book with a file may get another one; a free book may not', async () => {
      await vizato(ekrani(depoja([liber('Imi'), liber('Falas', { burimi: 'gutenberg:1' })])));
      await prek('Më shumë për «Imi»');
      expect(me('Zgjidh një skedar tjetër')).not.toBeNull();
      await prek('Anulo');
      await prek('Më shumë për «Falas»');
      expect(me('Zgjidh një skedar tjetër')).toBeNull();
    });
  });

  describe('Cilësimet', () => {
    const depo = { merrPreferencat: async () => ({ kujtesa: { ndezur: false, ora: { ora: 20, minuta: 0 } }, kopjaEFundit: null, tingulli: false, dridhjet: true }), merrQellimin: async () => 20 } as any;
    const kujtesa = { gjendja: async () => 'ok', kerkoLeje: async () => 'ok', planifiko: async () => 'ok' } as any;
    const ekrani = (gabimet: any, o: any = {}) => { const { EkraniCilesimet } = require('../src/ekranet/EkraniCilesimet'); return <EkraniCilesimet depo={depo} kujtesa={kujtesa} onKujtesa={async () => 'ok'} diag={false} onDiag={() => undefined} onHapatEPare={() => undefined} onMbrapa={() => undefined} gabimet={gabimet} {...o} />; };

    test('the copy stands before the figure; opened for it, the way back is to Thesari', async () => {
      await vizato(ekrani({ lista: async () => [] }, { teKopja: 'thesari' }));
      expect(teksti().indexOf('Kopja rezervë')).toBeLessThan(teksti().indexOf('Figura'));
      expect(me('Kthehu te Thesari')).not.toBeNull();
    });
    test('the list of errors: shown, sent and cleared; empty is one quiet line', async () => {
      const dergo = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as any);
      let lista = [{ kur: '2026-12-24T08:00:00.000Z', vendi: 'figura', mesazhi: 'Error: ra', rruga: [], versioni: '1.10.0', sa: 1 }];
      await vizato(ekrani({ lista: async () => lista, pastro: async () => { lista = []; } }));
      await prek('Për provën');
      expect(teksti()).toContain('Gabimet e shënuara: 1');
      await prek('Dërgo listën');
      expect((dergo.mock.calls[0][0] as any).message).toContain('figura · 1.10.0 · Error: ra');
      await prek('Fshi listën');
      expect(teksti()).toContain('Asnjë gabim i shënuar.');
      expect(mockThene).toContain('Lista u fshi.');
    });
  });
});
