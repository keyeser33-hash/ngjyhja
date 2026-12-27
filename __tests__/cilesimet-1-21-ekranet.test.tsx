// The settings and the first steps as the reader meets them, on the web build with a stand-in for the store and for the phone.
import { readFileSync } from 'fs';
import { join } from 'path';
import React, { act } from 'react';
import { AccessibilityInfo, AppState, BackHandler, Platform } from 'react-native';
import { PREFERENCAT_BAZE } from '../src/kontrata/aplikacioni';
import { GabimDepoje } from '../src/kontrata/depo';
import { PRITJA_E_PREKJES_MS } from '../src/kontrata/pamja';
import { KOHA_E_MBERRITJES_MS } from '../src/kontrata/zeri';
import { shkallaEEmrit } from '../src/ekranet/EkraniPamja';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockThene: string[] = [], mockTheksi: unknown[] = [];
const mockK = { zgjedhur: null as unknown, prishZgjedhjen: null as unknown, prishNdarjen: null as unknown };
jest.mock('../src/ekranet/kopja', () => ({
  zgjidhKopjen: async () => { if (mockK.prishZgjedhjen) throw mockK.prishZgjedhjen; return mockK.zgjedhur; },
  ndajKopjen: async () => { if (mockK.prishNdarjen) throw mockK.prishNdarjen; }, ndajSkedarin: async () => undefined,
}));
let mockPyet = true; // the phone asks "A u ruajt kopja?"; the web build does not
jest.mock('../src/ekranet/logjikaECilesimeve', () => ({ ...jest.requireActual('../src/ekranet/logjikaECilesimeve'), kopjaDuhetPyetur: () => mockPyet }));
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: string) => { mockThene.push(t); }, perqendro: (x: unknown) => { mockTheksi.push(x); } }));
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
const ngaTesti = (id: string) => kutia.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const prit = async (ms: number) => { await act(async () => { await new Promise((z) => setTimeout(z, ms)); }); };
// jsdom draws nothing: the layout of a part is told to its own onLayout by hand, and what the page is scrolled to is written down.
const LAYOUT = '__reactLayoutHandler';
const vendos = async (e: Element | null, layout: { y?: number; height: number }) => {
  const f = (e as any)?.[LAYOUT];
  if (!f) throw new Error('kjo pjesë nuk e pyet vendin e vet');
  await act(async () => { f({ nativeEvent: { layout: { x: 0, y: 0, width: 300, ...layout } } }); });
};
/** The nearest part around the text that asks where it stands. */
const rreth = (t: string): Element => {
  const e = [...kutia.querySelectorAll('[dir="auto"]')].find((x) => x.textContent === t);
  if (!e) throw new Error(`mungon teksti ${t}`);
  let x: Element | null = e;
  while (x && !(x as any)[LAYOUT]) x = x.parentElement;
  return x!;
};
/** What scrolls: the part whose touch handlers are a ScrollView's. */
const rrjedha = (): HTMLElement => [...kutia.querySelectorAll<HTMLElement>('div')].find((x) => getComputedStyle(x).overflowY === 'auto')!;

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
  /** How far the page was asked to scroll, each time. */
  const rreshqitjet: number[] = [];
  const rreshqit = async (y: number) => { const r = rrjedha(); await act(async () => { r.scrollTop = y; r.dispatchEvent(new Event('scroll')); }); };
  const mbyll = async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); hap(); };
  const hap = () => { kutia = document.body.appendChild(document.createElement('div')); rrenja = require('react-dom/client').createRoot(kutia); };
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    degjuesit = new Set();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, f: any) => { degjuesit.add(f); return { remove: () => { degjuesit.delete(f); } }; }) as any);
    (Element.prototype as any).scroll = (o: { top: number }) => { rreshqitjet.push(o.top); };
    rreshqitjet.length = 0; mockTheksi.length = 0;
    mockThene.length = 0; mockPyet = true; mockK.zgjedhur = null; mockK.prishZgjedhjen = null; mockK.prishNdarjen = null;
    shkrime = []; prefs = { ...PREFERENCAT_BAZE }; prishRuajtjen = null; telefoni = 'ok';
    riktheu = { libra: 0, idete: 0, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0 };
    hap();
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); delete (Element.prototype as any).scroll; jest.restoreAllMocks(); });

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

  test('a first refusal on Android, which may still be asked again, keeps the button that helps', async () => {
    telefoni = 'pa-pyetur';
    await vizato(cilesimet({ kujtesa: { ...kujtesa, kerkoLeje: async () => 'pa-leje' } }));
    await prek(/^Më kujto çdo ditë/);
    await act(async () => { for (const f of [...degjuesit]) f('active'); }); await kalo(); // the phone's window closed
    expect(sheh('Njoftimet janë të fikura për Ngjyhjen')).toBe(true);
    expect(gjithe(/^Hap cilësimet e telefonit$/)).toHaveLength(1);
    expect(sheh('Njoftimet nuk u lejuan')).toBe(false);
  });

  test('the box with that button is brought into view, at each touch of the switch', async () => {
    telefoni = 'pa-pyetur';
    await vizato(cilesimet());
    await vendos(rrjedha(), { height: 400 });
    await vendos(rreth('Kujtesa ditore'), { y: 250, height: 260 });
    await prek(/^Më kujto çdo ditë/);
    await vendos(rreth('Njoftimet janë të fikura për Ngjyhjen'), { y: 150, height: 110 });
    expect(rreshqitjet).toEqual([250 + 150 + 110 + 12 - 400]);
    await prek(/^Më kujto çdo ditë/); // the page has not moved here: it is still out of sight
    expect(rreshqitjet).toHaveLength(2);
  });

  // The guard is what a finger meets: it lies over everything, so it is the last thing drawn.
  const rojaSiper = (): boolean => { const r = ngaTesti('roja-e-prekjes'); return r !== null && r.parentElement!.lastElementChild === r; };
  test('the second of two quick touches on an hour, or on "Anulo", lands on nothing', async () => {
    prefs = { ...prefs, kujtesa: { ndezur: true, ora: { ora: 20, minuta: 0 } } };
    await vizato(cilesimet());
    expect(ngaTesti('roja-e-prekjes')).toBeNull();
    for (const e of [/^21:00$/, /^Anulo$/]) {
      await prek(/^Ora e kujtesës/);
      expect(rojaSiper()).toBe(true); // nor does the touch that opened the list choose an hour in it
      await prit(PRITJA_E_PREKJES_MS);
      expect(ngaTesti('roja-e-prekjes')).toBeNull();
      await prek(e);
      expect(gjithe(/^\d\d:00$/)).toHaveLength(0);
      expect(rojaSiper()).toBe(true);
      await prit(PRITJA_E_PREKJES_MS);
      expect(ngaTesti('roja-e-prekjes')).toBeNull();
    }
  });

  test('07:00 is two touches away, and "Anulo" changes nothing', async () => {
    prefs = { ...prefs, kujtesa: { ndezur: true, ora: { ora: 20, minuta: 0 } } };
    await vizato(cilesimet());
    await prek(/^Ora e kujtesës 20:00/);
    expect(gjithe(/^\d\d:00$/)).toHaveLength(24);
    expect(sheh('Ora e zgjedhur: 20:00')).toBe(true); // its row can be below the edge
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

  test('the question is brought into view, once, and again when an error above it pushes the page down', async () => {
    await vizato(cilesimet());
    await vendos(rrjedha(), { height: 400 });
    await vendos(rreth('Kopja rezervë'), { y: 900, height: 420 });
    await prek(/^Ruaj një kopje/);
    await vendos(rreth('A u ruajt kopja?'), { y: 200, height: 110 });
    expect(rreshqitjet).toEqual([822]); // 900 + 200 + 110, a little room, and the 400 that show
    await rreshqit(822);
    await vendos(rreth('A u ruajt kopja?'), { y: 200, height: 110 });
    await vendos(rrjedha(), { height: 390 }); // the reader makes the place a little smaller: the page is left where it is
    expect(rreshqitjet).toHaveLength(1);
    prishRuajtjen = new Error('disku');
    await prek(/^Po, kopja u ruajt/);
    await vendos(rrjedha(), { height: 310 });
    expect(rreshqitjet).toEqual([822, 912]);
  });

  test('a restore that settles the question ends it, and a late answer never takes the date back', async () => {
    await vizato(cilesimet());
    await prek(/^Ruaj një kopje/);
    mockK.zgjedhur = { krijuar: '2020-01-01T08:00:00.000Z', libra: [{}] }; // older than the copy that is asked about
    await prek(/^Rikthe nga një kopje/); await prek(/^Zgjidh skedarin/);
    await mbyll(); await vizato(cilesimet());
    expect(sheh('A u ruajt kopja?')).toBe(true);
    const eRe = new Date().toISOString();
    mockK.zgjedhur = { krijuar: eRe, libra: [{}] };
    await prek(/^Rikthe nga një kopje/); await prek(/^Zgjidh skedarin/);
    expect(prefs.kopjaEFundit).toBe(eRe);
    await mbyll(); await vizato(cilesimet());
    expect(sheh('A u ruajt kopja?')).toBe(false);
    // The question stands, and a newer date came into the store meanwhile.
    await prek(/^Ruaj një kopje/);
    const mePas = new Date().toISOString(); prefs = { ...prefs, kopjaEFundit: mePas };
    await prek(/^Po, kopja u ruajt/);
    expect(shkrime.at(-1)).toEqual({ kopjaEFundit: mePas });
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

  test.each([['hapat', 0, 'Rikthe nga një kopje'], ['thesari', 1, 'Ruaj një kopje']])('opened for the copy from %s: the page and the screen reader start there, and the way back is named', async (nga, sa, rreshti) => {
    await vizato(cilesimet({ teKopja: nga }));
    expect(gjithe(/^Kthehu te Thesari/)).toHaveLength(sa);
    expect(gjithe(/^Kthehu te figura/)).toHaveLength(1);
    expect(rreshqitjet).toEqual([]);
    await vendos(rreth('Kopja rezervë'), { y: 480, height: 420 });
    expect(rreshqitjet).toEqual([480]);
    await prit(KOHA_E_MBERRITJES_MS + 150);
    expect(mockTheksi.map((x) => (x as HTMLElement).textContent)).toEqual([expect.stringContaining(rreshti)]);
    await vendos(rreth('Kopja rezervë'), { y: 700, height: 420 }); // later the page belongs to the reader
    expect(rreshqitjet).toEqual([480, 480]);
  });
  // `true` says only that it was opened for the copy, and is taken as Thesari: the shell must say from where, as soon as the steps lead here too.
  test('the shell names the place the copy was opened from', () => {
    const app = readFileSync(join(__dirname, '../App.tsx'), 'utf8');
    if (/ku: 'cilesimet', nga: 'hapat'/.test(app)) expect(app.match(/teKopja=\{[^}]*\}/)![0]).toBe('teKopja={vendi.nga}');
    expect(app).toContain('teKopja={');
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
    test('what goes on under the edge is told by an arrow, until the end of it', async () => {
      await vizato(hapat());
      const mat = async (duket: number, gjithe: number) => { await vendos(rrjedha(), { height: duket }); await vendos(rrjedha().firstElementChild, { height: gjithe }); };
      await mat(300, 300);
      expect(ngaTesti('ka-me-shume')).toBeNull();
      await mat(300, 420);
      expect(ngaTesti('ka-me-shume')).not.toBeNull();
      await rreshqit(120);
      expect(ngaTesti('ka-me-shume')).toBeNull();
      await prek(/^Vazhdo/); await mat(300, 420); // the next step starts at its top
      await prit(150); // and the end of the scroll before it, told only now, says nothing about it
      expect(ngaTesti('ka-me-shume')).not.toBeNull();
    });
    test('the second of two quick touches on an hour does not change the goal under the list', async () => {
      prefs = { ...prefs, kujtesa: { ndezur: true, ora: { ora: 20, minuta: 0 } } };
      await vizato(hapat());
      await prek(/^Vazhdo/); await prek(/^Vazhdo/); await prek(/^Ora e kujtesës 20:00/);
      expect(rojaSiper()).toBe(true);
      await prit(PRITJA_E_PREKJES_MS); await prek(/^08:00$/);
      expect(prefs.kujtesa.ora).toEqual({ ora: 8, minuta: 0 });
      expect(rojaSiper()).toBe(true);
      await prit(PRITJA_E_PREKJES_MS);
      expect(ngaTesti('roja-e-prekjes')).toBeNull();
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
