// Phase 7 contract: the helpers in aplikacioni.ts and kopja.ts, and the one place of the app version (rule 45).
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  DITE_KUJTESE_PERPARA, HAPI_I_ORES_MINUTA, ORA_BAZE_E_KUJTESES, PREFERENCAT_BAZE, TEKSTET_E_KUJTESES, VERSIONI_I_APLIKACIONIT,
  levizOren, oraEVlefshme, oraSiTekst,
} from '../src/kontrata/aplikacioni';
import { LLOJI_I_KOPJES, MADHESIA_MAKS_KOPJES, VERSIONI_I_KOPJES, eshtePaSkedar, emriISkedaritTeKopjes } from '../src/kontrata/kopja';
import type { Liber } from '../src/kontrata/modeli';

const lexo = (...shtegu: string[]) => JSON.parse(readFileSync(join(__dirname, '..', ...shtegu), 'utf8')) as Record<string, unknown>;

describe('versioni i aplikacionit (rregulli 45)', () => {
  test('VERSIONI_I_APLIKACIONIT equals the version in app.json and in package.json', () => {
    expect((lexo('app.json').expo as { version: string }).version).toBe(VERSIONI_I_APLIKACIONIT);
    expect(lexo('package.json').version).toBe(VERSIONI_I_APLIKACIONIT);
    expect(VERSIONI_I_APLIKACIONIT).toMatch(/^\d+\.\d+\.\d+$/);
  });
  test('the build number is raised by EAS (autoIncrement on production), not kept in the repository', () => {
    const eas = lexo('eas.json') as { build: { production: { autoIncrement?: boolean } }; cli: { appVersionSource: string } };
    expect(eas.build.production.autoIncrement).toBe(true);
    expect(eas.cli.appVersionSource).toBe('remote');
    const expo = lexo('app.json').expo as { ios?: { buildNumber?: string }; android?: { versionCode?: number } };
    expect(expo.ios?.buildNumber).toBeUndefined();
    expect(expo.android?.versionCode).toBeUndefined();
  });
});

describe('ora e kujtesës', () => {
  test('oraSiTekst pads with zeros', () => {
    expect(oraSiTekst({ ora: 20, minuta: 0 })).toBe('20:00');
    expect(oraSiTekst({ ora: 7, minuta: 5 })).toBe('07:05');
    expect(oraSiTekst({ ora: 0, minuta: 0 })).toBe('00:00');
    expect(oraSiTekst(ORA_BAZE_E_KUJTESES)).toBe('20:00');
  });
  test('levizOren moves in steps of HAPI_I_ORES_MINUTA and wraps around midnight both ways', () => {
    expect(HAPI_I_ORES_MINUTA).toBe(15);
    expect(levizOren({ ora: 20, minuta: 0 }, 1)).toEqual({ ora: 20, minuta: 15 });
    expect(levizOren({ ora: 20, minuta: 45 }, 1)).toEqual({ ora: 21, minuta: 0 });
    expect(levizOren({ ora: 20, minuta: 0 }, -1)).toEqual({ ora: 19, minuta: 45 });
    expect(levizOren({ ora: 23, minuta: 45 }, 1)).toEqual({ ora: 0, minuta: 0 });
    expect(levizOren({ ora: 0, minuta: 0 }, -1)).toEqual({ ora: 23, minuta: 45 });
    expect(levizOren({ ora: 20, minuta: 0 }, 96)).toEqual({ ora: 20, minuta: 0 }); // a whole day
    expect(levizOren({ ora: 20, minuta: 0 }, -97)).toEqual({ ora: 19, minuta: 45 });
    expect(levizOren({ ora: 20, minuta: 0 }, 0)).toEqual({ ora: 20, minuta: 0 });
  });
  test('levizOren puts a time that is off the grid back on it', () => {
    expect(levizOren({ ora: 20, minuta: 7 }, 0)).toEqual({ ora: 20, minuta: 0 });
    expect(levizOren({ ora: 20, minuta: 8 }, 0)).toEqual({ ora: 20, minuta: 15 });
    for (let m = 0; m < 24 * 60; m += 7) {
      const r = levizOren({ ora: Math.floor(m / 60), minuta: m % 60 }, 3);
      expect(r.ora).toBeGreaterThanOrEqual(0); expect(r.ora).toBeLessThanOrEqual(23);
      expect(r.minuta % HAPI_I_ORES_MINUTA).toBe(0);
    }
  });
  test('oraEVlefshme keeps whole numbers in range and falls back to 20:00 for anything else', () => {
    expect(oraEVlefshme({ ora: 7, minuta: 30 })).toEqual({ ora: 7, minuta: 30 });
    expect(oraEVlefshme({ ora: 0, minuta: 0 })).toEqual({ ora: 0, minuta: 0 });
    expect(oraEVlefshme({ ora: 23, minuta: 59 })).toEqual({ ora: 23, minuta: 59 });
    for (const x of [null, undefined, 5, 'ora', [], {}, { ora: 24, minuta: 0 }, { ora: -1, minuta: 0 }, { ora: 7, minuta: 60 }, { ora: 7.5, minuta: 0 }, { ora: '7', minuta: '30' }, { ora: NaN, minuta: 0 }, { ora: 7 }]) {
      expect(oraEVlefshme(x)).toEqual(ORA_BAZE_E_KUJTESES);
    }
    expect(oraEVlefshme(null)).not.toBe(ORA_BAZE_E_KUJTESES); // a copy, so a caller cannot change the default
  });
  test('the defaults and the texts', () => {
    expect(PREFERENCAT_BAZE).toEqual({ kujtesa: { ndezur: false, ora: { ora: 20, minuta: 0 } }, hapatEPare: null, kopjaEFundit: null, tingulli: false, dridhjet: true, figura: null });
    expect(DITE_KUJTESE_PERPARA).toBe(14);
    expect(TEKSTET_E_KUJTESES.length).toBeGreaterThanOrEqual(2);
    expect(new Set(TEKSTET_E_KUJTESES).size).toBe(TEKSTET_E_KUJTESES.length);
  });
});

describe('kopja', () => {
  const liber = (p: Partial<Liber>): Liber => ({ id: 'a', titulli: 'T', autori: null, lloji: 'epub', skedari: null, faqeGjithsej: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, ...p });
  test('the file name comes from the phone\'s local date', () => {
    expect(emriISkedaritTeKopjes(new Date(2026, 11, 6, 10, 0))).toBe('ngjyhja-kopje-2026-12-06.json');
    expect(emriISkedaritTeKopjes(new Date(2027, 0, 5, 0, 5))).toBe('ngjyhja-kopje-2027-01-05.json');
    // 00:30 local on 7 December is still the 7th in the file name, although in UTC it is the 6th
    const afer = new Date(2026, 11, 7, 0, 30);
    expect(afer.toISOString().slice(0, 10)).toBe('2026-12-06');
    expect(emriISkedaritTeKopjes(afer)).toBe('ngjyhja-kopje-2026-12-07.json');
  });
  test('eshtePaSkedar: a PDF or EPUB without a file; a paper book never', () => {
    expect(eshtePaSkedar(liber({ lloji: 'epub', skedari: null }))).toBe(true);
    expect(eshtePaSkedar(liber({ lloji: 'pdf', skedari: null }))).toBe(true);
    expect(eshtePaSkedar(liber({ lloji: 'epub', skedari: 'librat/a.bin' }))).toBe(false);
    expect(eshtePaSkedar(liber({ lloji: 'leter', skedari: null }))).toBe(false);
    expect(eshtePaSkedar(liber({ lloji: 'pdf', skedari: '' }))).toBe(true);
  });
  test('the constants', () => {
    expect(LLOJI_I_KOPJES).toBe('ngjyhja-kopje');
    expect(VERSIONI_I_KOPJES).toBe(1);
    expect(MADHESIA_MAKS_KOPJES).toBe(20 * 1024 * 1024);
  });
});
