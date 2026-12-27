// The settings and the first steps as the reader meets them, on the web build with a stand-in for the store and for the phone.
import React, { act } from 'react';
import { AccessibilityInfo, AppState, BackHandler, Platform } from 'react-native';
import { PREFERENCAT_BAZE } from '../src/kontrata/aplikacioni';
import { GabimDepoje } from '../src/kontrata/depo';
import { shkallaEEmrit } from '../src/ekranet/EkraniPamja';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockThene: string[] = [];
const mockK = { zgjedhur: null as unknown, prishZgjedhjen: null as unknown, prishNdarjen: null as unknown };
jest.mock('../src/ekranet/kopja', () => ({
  zgjidhKopjen: async () => { if (mockK.prishZgjedhjen) throw mockK.prishZgjedhjen; return mockK.zgjedhur; },
  ndajKopjen: async () => { if (mockK.prishNdarjen) throw mockK.prishNdarjen; }, ndajSkedarin: async () => undefined,
}));
let mockPyet = true; // the phone asks "A u ruajt kopja?"; the web build does not
jest.mock('../src/ekranet/logjikaECilesimeve', () => ({ ...jest.requireActual('../src/ekranet/logjikaECilesimeve'), kopjaDuhetPyetur: () => mockPyet }));
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: string) => { mockThene.push(t); } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

test('a long name on a tile of the figure stops growing before it breaks', () => {
  expect(shkallaEEmrit('Përqendrim')).toBeLessThan(1.3);
  expect(shkallaEEmrit('Përqendrim')).toBeGreaterThanOrEqual(1);
  expect(shkallaEEmrit('Qetësi')).toBe(1.3);
});

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (n = 6) => { for (let i = 0; i < n; i++) await act(async () => { await new Promise((z) => setTimeout(z, 5)); }); };
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(); };
const gjithe = (etiketa: RegExp) => [...kutia.querySelectorAll<HTMLElement>('[aria-label], [role="button"], button')].filter((x) => etiketa.test(x.getAttribute('aria-label') ?? x.textContent ?? ''));
const prek = async (etiketa: RegExp) => { const e = gjithe(etiketa)[0]; if (!e) throw new Error(`mungon ${etiketa}: ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(); };
const sheh = (t: string) => kutia.textContent!.includes(t);

ueb('in the page', () => {
  let shkrime: any[], prefs: any, prishRuajtjen: unknown, degjuesit: Set<(g: string) => void>, telefoni: string, riktheu: any;
  const depo: any = {
    merrPreferencat: async () => prefs, merrQellimin: async () => 20, eksporto: async () => ({}), listoIdete: async () => [],
    ndryshoPreferencat: async (x: any) => { if (prishRuajtjen) throw prishRuajtjen; shkrime.push(x); prefs = { ...prefs, ...x }; return prefs; },
    rikthe: async () => riktheu,
  };
  const kujtesa: any = { gjendja: async () => telefoni, kerkoLeje: async () => { telefoni = 'pa-leje'; return telefoni; } };
  const cilesimet = (o: any = {}) => {
    const { EkraniCilesimet } = require('../src/ekranet/EkraniCilesimet');
    return <EkraniCilesimet depo={depo} kujtesa={kujtesa} onKujtesa={async () => 'ok'} gabimet={{ shto: () => undefined, lista: async () => [], pastro: async () => undefined }} diag={false} onDiag={() => undefined} rreshtiIPamjes="" onPamja={() => undefined} onHapatEPare={() => undefined} onMbrapa={() => undefined} {...o} />;
  };
  const mbyll = async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); hap(); };
  const hap = () => { kutia = document.body.appendChild(document.createElement('div')); rrenja = require('react-dom/client').createRoot(kutia); };
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    degjuesit = new Set();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, f: any) => { degjuesit.add(f); return { remove: () => { degjuesit.delete(f); } }; }) as any);
    mockThene.length = 0; mockPyet = true; mockK.zgjedhur = null; mockK.prishZgjedhjen = null; mockK.prishNdarjen = null;
    shkrime = []; prefs = { ...PREFERENCAT_BAZE }; prishRuajtjen = null; telefoni = 'ok';
    riktheu = { libra: 0, idete: 0, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0 };
    hap();
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.restoreAllMocks(); });

  test('a refusal is said once, with the button that helps; allowed there, both go and the switch is on', async () => {
    telefoni = 'pa-pyetur';
    await vizato(cilesimet());
    await prek(/^Më kujto çdo ditë/);
    expect(sheh('Njoftimet janë të fikura për Ngjyhjen')).toBe(true);
    expect(sheh('Njoftimet nuk u lejuan')).toBe(false);
    telefoni = 'ok';
    await act(async () => { for (const f of [...degjuesit]) f('active'); }); await kalo();
    expect(sheh('Njoftimet janë të fikura')).toBe(false);
    expect(sheh('Njoftimet nuk u lejuan')).toBe(false);
    expect(sheh('Çdo ditë rreth orës 20:00.')).toBe(true);
  });

  test('07:00 is two touches away, and "Anulo" changes nothing', async () => {
    prefs = { ...prefs, kujtesa: { ndezur: true, ora: { ora: 20, minuta: 0 } } };
    await vizato(cilesimet());
    await prek(/^Ora e kujtesës 20:00/);
    expect(gjithe(/^\d\d:00$/)).toHaveLength(24);
    await prek(/^Anulo$/);
    expect(shkrime).toEqual([]);
    await prek(/^Ora e kujtesës 20:00/); await prek(/^07:00$/);
    expect(shkrime).toEqual([{ kujtesa: { ndezur: true, ora: { ora: 7, minuta: 0 } } }]);
    expect(gjithe(/^\d\d:00$/)).toHaveLength(0);
    expect(gjithe(/^Ora e kujtesës 07:00/)).toHaveLength(1);
  });

  test('"A u ruajt kopja?" waits for an answer, also when the settings were closed in between', async () => {
    await vizato(cilesimet());
    await prek(/^Ruaj një kopje/);
    expect(sheh('A u ruajt kopja?')).toBe(true);
    await mbyll(); await vizato(cilesimet());
    expect(sheh('A u ruajt kopja?')).toBe(true);
    // The store cannot write: the question stays, the date is what is spoken of, and the second press works.
    prishRuajtjen = new GabimDepoje('Preferencat nuk u ruajtën. Provo përsëri.');
    await prek(/^Po, kopja u ruajt/);
    expect(sheh('Data e kopjes nuk u shënua. Provo përsëri.')).toBe(true);
    expect(sheh('A u ruajt kopja?')).toBe(true);
    prishRuajtjen = null;
    await prek(/^Po, kopja u ruajt/);
    expect(sheh('Data e kopjes nuk u shënua')).toBe(false);
    expect(sheh('A u ruajt kopja?')).toBe(false);
    expect(shkrime).toHaveLength(1);
    expect(sheh('Kopja e fundit: ')).toBe(true);
    await mbyll(); await vizato(cilesimet());
    expect(sheh('A u ruajt kopja?')).toBe(false);
  });

  test('"Jo" is an answer too, and a copy that failed asks nothing', async () => {
    await vizato(cilesimet());
    await prek(/^Ruaj një kopje/); await prek(/^Jo, kopja/);
    await mbyll(); await vizato(cilesimet());
    expect(sheh('A u ruajt kopja?')).toBe(false);
    mockK.prishNdarjen = new GabimDepoje('S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.');
    await prek(/^Ruaj një kopje/);
    expect(sheh('S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.')).toBe(true);
    expect(sheh('A u ruajt kopja?')).toBe(false);
    expect(shkrime).toEqual([]);
  });

  test('a wrong file is told above what scrolls, and the next thing done clears it', async () => {
    mockK.prishZgjedhjen = new GabimDepoje('Ky skedar nuk është kopje e Ngjyhjes.');
    await vizato(cilesimet());
    await prek(/^Rikthe nga një kopje/); await prek(/^Zgjidh skedarin/);
    const g = [...kutia.querySelectorAll('[role="alert"]')].find((x) => x.textContent === 'Ky skedar nuk është kopje e Ngjyhjes.')!;
    expect(g).toBeTruthy();
    // In the page before the first section, not inside the list with the rows about the copy.
    const para = kutia.textContent!;
    expect(para.indexOf('Ky skedar nuk është')).toBeLessThan(para.indexOf('Sa minuta lexim në ditë'));
    await prek(/^30 minuta në ditë/);
    expect(sheh('Ky skedar nuk është kopje')).toBe(false);
  });

  test('an empty copy is called empty and is not the last copy', async () => {
    mockK.zgjedhur = { krijuar: '2026-12-20T08:00:00.000Z', libra: [], idete: [], seancat: [] };
    await vizato(cilesimet());
    await prek(/^Rikthe nga një kopje/); await prek(/^Zgjidh skedarin/);
    expect(sheh('Kjo kopje është bosh.')).toBe(true);
    expect(sheh('Ende pa kopje')).toBe(true);
    expect(mockThene).toContain('Kjo kopje është bosh.');
  });

  test('what the copy leaves out, and where the data is, are said as they are', async () => {
    await vizato(cilesimet());
    expect(sheh('As qëllimi i ditës, kujtesa dhe pamja nuk hyjnë: i vendos përsëri.')).toBe(true);
    expect(sheh('mbeten në këtë telefon')).toBe(false);
    expect(sheh('te kopja që bën vetë telefoni (Google ose iCloud)')).toBe(true);
  });

  test('opened from the first steps it starts at the copy, and the way back is the figure', async () => {
    await vizato(cilesimet({ teKopja: 'hapat' }));
    expect(gjithe(/^Kthehu te Thesari/)).toHaveLength(0);
    await vizato(cilesimet({ teKopja: 'thesari' }));
    expect(gjithe(/^Kthehu te Thesari/)).toHaveLength(1);
  });

  describe('the first steps', () => {
    const thirrjet: string[] = [];
    const hapat = (o: any = {}) => {
      const { EkraniHapatEPare } = require('../src/ekranet/EkraniHapatEPare');
      const shto = (t: string) => () => { thirrjet.push(t); };
      return <EkraniHapatEPare depo={depo} kujtesa={kujtesa} onKujtesa={async () => 'ok'} paFigure={false} onLibraFalas={shto('falas')} onBiblioteka={shto('biblioteka')} onMbaro={shto('mbaro')} {...o} />;
    };
    beforeEach(() => { thirrjet.length = 0; });

    test('the last one has a way for whoever has a copy, once', async () => {
      await vizato(hapat({ onKopja: () => { thirrjet.push('kopja'); } }));
      for (let i = 0; i < 3; i++) { expect(gjithe(/^Kam një kopje/)).toHaveLength(0); await prek(/^Vazhdo/); }
      await prek(/^Kam një kopje/);
      expect(thirrjet).toEqual(['kopja']);
      expect(shkrime.map((x) => Object.keys(x))).toEqual([['hapatEPare']]);
    });
    test('seen again: three steps, and the last ends with "Mbyll", with no question about a first book', async () => {
      await vizato(hapat({ perseri: true, onKopja: () => undefined }));
      expect(gjithe(/^Hapi 1 nga 3$/)).toHaveLength(1);
      await prek(/^Vazhdo/); await prek(/^Vazhdo/);
      expect(sheh('Pak çdo ditë.')).toBe(true);
      expect(gjithe(/^Vazhdo/)).toHaveLength(0);
      expect(gjithe(/^Kapërce/)).toHaveLength(0);
      await prek(/^Mbyll$/);
      expect(sheh('Libri i parë.')).toBe(false);
      expect(thirrjet).toEqual(['mbaro']);
    });
    test('the list of hours opens over the steps, and the phone’s back button closes it first', async () => {
      prefs = { ...prefs, kujtesa: { ndezur: true, ora: { ora: 20, minuta: 0 } } };
      let mbrapa: () => boolean = () => false;
      jest.replaceProperty(Platform, 'OS', 'android' as any);
      jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((_: string, f: any) => { mbrapa = f; return { remove() {} }; }) as any);
      await vizato(hapat());
      await prek(/^Vazhdo/); await prek(/^Vazhdo/); await prek(/^Ora e kujtesës 20:00/);
      expect(gjithe(/^07:00$/)).toHaveLength(1);
      await act(async () => { mbrapa(); }); await kalo();
      expect(gjithe(/^07:00$/)).toHaveLength(0);
      expect(sheh('Pak çdo ditë.')).toBe(true);
      await prek(/^Ora e kujtesës 20:00/); await prek(/^07:00$/);
      expect(prefs.kujtesa.ora).toEqual({ ora: 7, minuta: 0 });
    });
  });
});
