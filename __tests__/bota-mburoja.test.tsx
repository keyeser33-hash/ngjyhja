// When drawing the figure fails, only the figure falls (rule 139): the plain list stands there, the error is written down, and it can be tried again.
import React, { act } from 'react';
import { AccessibilityInfo, Animated, Platform } from 'react-native';
import type { PropsEkraniBota } from '../src/bota';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockPrishet = false;
let mockSkena: any = null;
jest.mock('../src/bota/SkenaBota', () => ({ SkenaBota: (p: any) => { if (mockPrishet) throw new Error('vizatimi ra'); mockSkena = p; return null; } }));
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: () => undefined }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;

ueb('the figure behind its shield', () => {
  let rrenja: any, kuti: HTMLElement;
  beforeEach(() => { mockPrishet = false; mockSkena = null; jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any); jest.spyOn(console, 'warn').mockImplementation(() => undefined); jest.spyOn(console, 'error').mockImplementation(() => undefined); });
  afterEach(async () => { await act(async () => rrenja.unmount()); kuti.remove(); jest.restoreAllMocks(); });

  async function vizato(o: Partial<PropsEkraniBota> = {}) {
    const { EkraniBota } = require('../src/bota'), { createRoot } = require('react-dom/client');
    const p: PropsEkraniBota = {
      teDhenat: { vazhdo: null, libra: 2, sot: null, ideja: null, baza: 'qetesi', pasKremtimit: null }, trupi: null, ideteGjithsej: 4,
      aktiv: true, neSkene: true, mbuluar: false, ngritja: new Animated.Value(0), figura: { pikat: ['zemra'], baza: 'qetesi', damare: 1, unaza: 2, tingulli: false },
      ngjarja: null, onNgjarja: jest.fn(), dridhjet: false, pamja: null, gjendja: null, diag: false, onHap: jest.fn(), onDrita: jest.fn(), onPaFigure: jest.fn(), onGabim: jest.fn(), ...o,
    };
    kuti = document.body.appendChild(document.createElement('div'));
    rrenja = createRoot(kuti);
    await act(async () => rrenja.render(<EkraniBota {...p} />));
    return p;
  }
  const prek = async (tekst: string) => {
    const el = Array.from(kuti.querySelectorAll('[role="button"],button')).find((x) => (x.getAttribute('aria-label') ?? x.textContent ?? '').includes(tekst)) as HTMLElement;
    expect(el).toBeTruthy();
    await act(async () => el.click());
  };

  test('the list stands in for it with everything reachable, the gold in words too, and it comes back when tried again', async () => {
    mockPrishet = true;
    const n = { id: 1, cfare: {} as any, pas: {} as any, rreshti: { teksti: 'Fjalia jote u bë pikë te Zemra.', poshte: '', vendi: null } };
    const p = await vizato({ ngjarja: n });
    expect(p.onGabim).toHaveBeenCalledWith('figura', expect.any(Error));
    expect(p.onPaFigure).toHaveBeenLastCalledWith(true);
    expect(p.onNgjarja).toHaveBeenCalledWith(n, true);
    for (const t of ['Fjalia jote u bë pikë', 'Biblioteka', 'Thesari', 'Cilësimet', 'Guri yt', '2 unaza ari', 'Damari i artë']) expect(kuti.textContent).toContain(t);
    await prek('Guri yt');
    expect(p.onHap).toHaveBeenLastCalledWith({ lloji: 'vend', vendi: { ku: 'sot' } });
    await prek('Thesari');
    expect(p.onHap).toHaveBeenLastCalledWith({ lloji: 'vend', vendi: { ku: 'thesari' } });
    mockPrishet = false;
    await prek('Provo përsëri');
    expect(mockSkena).not.toBeNull();
  });

  test('what the page reports is passed on once, and a touch on the gold opens its place', async () => {
    const p = await vizato();
    await act(async () => { mockSkena.onMesazh({ t: 'gati', varianti: 'plote' }); });
    await act(async () => { mockSkena.onMesazh({ t: 'gabim', mesazhi: 'a' }); mockSkena.onMesazh({ t: 'gabim', mesazhi: 'b' }); });
    expect((p.onGabim as jest.Mock).mock.calls).toEqual([['figura', 'a']]);
    await act(async () => { mockSkena.onMesazh({ t: 'hapAri', ku: 'historia' }); });
    expect(p.onHap).toHaveBeenLastCalledWith({ lloji: 'vend', vendi: { ku: 'historia', nga: 'bota' } });
  });
});
