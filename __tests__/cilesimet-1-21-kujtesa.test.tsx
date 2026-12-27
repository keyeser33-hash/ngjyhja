// The goal and the reminder as one hook (perdorCilesimet), on both phones and on the web: a refusal, the way back from the phone's settings, the hour.
import React, { act } from 'react';
import { AppState, Platform } from 'react-native';
import { PREFERENCAT_BAZE, type GjendjaEKujteses, type OraEKujteses } from '../src/kontrata/aplikacioni';
import { LEJA_E_REFUZUAR_NE_CILESIME } from '../src/ekranet/logjikaECilesimeve';
import type { Cilesimet } from '../src/ekranet/perdorCilesimet';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockThene: string[] = [];
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: string) => { mockThene.push(t); } }));

const telefon = Platform?.OS === 'ios' || Platform?.OS === 'android';
const mundet = telefon || (Platform?.OS === 'web' && typeof document !== 'undefined');
const kalo = async (n = 4) => { for (let i = 0; i < n; i++) await act(async () => { await new Promise((z) => setTimeout(z, 2)); }); };

(mundet ? describe : describe.skip)(`perdorCilesimet (${Platform?.OS})`, () => {
  let c: Cilesimet, rrenja: any, telefoni: GjendjaEKujteses, pergjigjja: GjendjaEKujteses, kerkuar: number, planifikuar: number, shkrime: any[], prefs: any, degjuesit: Set<(g: string) => void>, prish: boolean;
  const active = async () => { await act(async () => { for (const f of [...degjuesit]) f('active'); }); await kalo(); };
  const bej = async (f: () => void) => { await act(async () => { f(); }); await kalo(); };
  const g = () => { if (c.gjendja.lloji !== 'gati') throw new Error('jo gati'); return c.gjendja; };

  beforeEach(async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockThene.length = 0; telefoni = 'pa-pyetur'; pergjigjja = 'pa-leje'; kerkuar = 0; planifikuar = 0; shkrime = []; prish = false; degjuesit = new Set();
    prefs = { ...PREFERENCAT_BAZE };
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, f: any) => { degjuesit.add(f); return { remove: () => { degjuesit.delete(f); } }; }) as any);
    const depo = {
      merrPreferencat: async () => prefs, merrQellimin: async () => 20, ruajQellimin: async () => undefined,
      ndryshoPreferencat: async (x: any) => { if (prish) throw new Error('disku'); shkrime.push(x); prefs = { ...prefs, ...x }; return prefs; },
    } as any;
    const kujtesa = { gjendja: async () => telefoni, kerkoLeje: async () => { kerkuar += 1; telefoni = pergjigjja; return pergjigjja; }, planifiko: async () => 'ok' as const } as any;
    const { perdorCilesimet } = require('../src/ekranet/perdorCilesimet') as typeof import('../src/ekranet/perdorCilesimet');
    const planifiko = async () => { planifikuar += 1; return 'ok' as const; };
    const Prove = () => { c = perdorCilesimet(depo, kujtesa, planifiko); return null; };
    rrenja = telefon ? require('test-renderer').createRoot() : require('react-dom/client').createRoot(document.createElement('div'));
    await act(async () => { rrenja.render(<Prove />); });
    await kalo();
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); jest.restoreAllMocks(); });

  test('refused, then allowed in the phone’s settings: the refusal goes and the reminder that was asked for is on, without asking again', async () => {
    await bej(() => c.ndezKujtesen(true));
    expect(c.mesazhi).toBe(LEJA_E_REFUZUAR_NE_CILESIME);
    expect(c.ndezur).toBe(false);
    expect(shkrime).toEqual([]);
    telefoni = 'ok';
    await active();
    expect(c.mesazhi).toBeNull();
    expect(c.leja).toBe('ok');
    expect(c.ndezur).toBe(true);
    expect(shkrime).toEqual([{ kujtesa: { ndezur: true, ora: { ora: 20, minuta: 0 } } }]);
    expect(planifikuar).toBe(1);
    expect(kerkuar).toBe(1);
    expect(mockThene[mockThene.length - 1]).toMatch(/^Kujtesa u ndez\. Çdo ditë rreth orës 20:00\./);
    await active();
    expect(shkrime).toHaveLength(1); // the wish is carried out once
  });

  test('still refused, or only "may ask again": the line stays', async () => {
    await bej(() => c.ndezKujtesen(true));
    await active();
    expect(c.mesazhi).toBe(LEJA_E_REFUZUAR_NE_CILESIME);
    telefoni = 'pa-pyetur';
    await active();
    expect(c.mesazhi).toBe(LEJA_E_REFUZUAR_NE_CILESIME);
    expect(shkrime).toEqual([]);
  });

  test('something else was done after the refusal: being allowed turns nothing on by itself', async () => {
    await bej(() => c.ndezKujtesen(true));
    await bej(() => c.zgjidhQellimin(30));
    telefoni = 'ok';
    await active();
    expect(c.ndezur).toBe(false);
    expect(shkrime).toEqual([]);
  });

  test('from 20:00 to 07:00 with one choice: one write, one plan', async () => {
    pergjigjja = 'ok';
    await bej(() => c.ndezKujtesen(true));
    planifikuar = 0; shkrime.length = 0;
    const shtate: OraEKujteses = { ora: 7, minuta: 0 };
    await bej(() => c.zgjidhOren(shtate));
    expect(g().prefs.kujtesa).toEqual({ ndezur: true, ora: shtate });
    expect(shkrime).toHaveLength(1);
    expect(planifikuar).toBe(1);
    expect(mockThene).toContain('Ora e kujtesës 07:00');
    await bej(() => c.zgjidhOren(shtate)); // the hour that is set already
    expect(shkrime).toHaveLength(1);
    await bej(() => c.levizOra(-1));
    expect(g().prefs.kujtesa.ora).toEqual({ ora: 6, minuta: 45 });
    prish = true;
    await bej(() => c.zgjidhOren({ ora: 9, minuta: 0 }));
    expect(c.gabimi).toBe('Nuk u ruajt. Provo përsëri.');
    expect(g().prefs.kujtesa.ora).toEqual({ ora: 6, minuta: 45 });
  });
});
