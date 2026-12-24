// Phase 7, the pure part of the store (logjika.ts): the envelope check, preference parsing and merging, the restore plan.
import { GabimDepoje } from '../src/kontrata/depo';
import { PREFERENCAT_BAZE } from '../src/kontrata/aplikacioni';
import { LLOJI_I_KOPJES, VERSIONI_I_KOPJES } from '../src/kontrata/kopja';
import {
  GABIM_KOPJA_E_RE, GABIM_NUK_ESHTE_KOPJE, bashkoPreferencat, gabimLlojiTjeter, kontrolloKopjen, parePreferencat, planifikoRikthimin, type GjendjaERikthimit,
} from '../src/te-dhenat/logjika';

const bosh = { libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] };
const zbrazet: GjendjaERikthimit = { libra: [], pozicionet: [], ideteId: [], rikujtimet: [], seancatId: [], planetId: [], vazot: [], tehequrit: [] };
const kopje = (p: object = {}) => ({ lloji: LLOJI_I_KOPJES, versioni: VERSIONI_I_KOPJES, krijuar: 'x', aplikacioni: '1.0.0', ...bosh, ...p });
const liber = (id: string, p: object = {}) => ({ id, titulli: 'T', autori: null, lloji: 'epub', faqeGjithsej: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, burimi: null, ...p });

describe('kontrolloKopjen', () => {
  test('refuses what is not a backup and a newer version, each with its own message', () => {
    for (const x of [null, undefined, 5, 'x', [], {}, kopje({ lloji: 'tjeter' }), kopje({ versioni: 'një' }), kopje({ versioni: NaN }), { ...kopje(), idete: undefined }]) {
      expect(() => kontrolloKopjen(x)).toThrow(GabimDepoje);
      expect(() => kontrolloKopjen(x)).toThrow(GABIM_NUK_ESHTE_KOPJE);
    }
    expect(() => kontrolloKopjen(kopje({ versioni: VERSIONI_I_KOPJES + 1 }))).toThrow(GABIM_KOPJA_E_RE);
    // a newer file is called newer even when it keeps its lists elsewhere
    expect(() => kontrolloKopjen({ lloji: LLOJI_I_KOPJES, versioni: 2, tabelat: {} })).toThrow(GABIM_KOPJA_E_RE);
  });
  test('accepts a backup of this version and older', () => {
    expect(kontrolloKopjen(kopje())).toBeTruthy();
    expect(kontrolloKopjen(kopje({ versioni: 0 }))).toBeTruthy();
  });
});

describe('preferencat', () => {
  test('parePreferencat: part by part, never a throw', () => {
    expect(parePreferencat(undefined)).toEqual(PREFERENCAT_BAZE);
    expect(parePreferencat(null)).toEqual(PREFERENCAT_BAZE);
    expect(parePreferencat('{')).toEqual(PREFERENCAT_BAZE);
    expect(parePreferencat('{"kujtesa":{"ndezur":"po","ora":{"ora":8,"minuta":15}},"hapatEPare":"2026-12-06T10:00:00.000Z","kopjaEFundit":"jo"}'))
      .toEqual({ ...PREFERENCAT_BAZE, kujtesa: { ndezur: false, ora: { ora: 8, minuta: 15 } }, hapatEPare: '2026-12-06T10:00:00.000Z', kopjaEFundit: null });
  });
  test('hapatPresin (rule 123): absent until the first steps are decided, kept by every other change, only true', () => {
    expect(parePreferencat(null)).not.toHaveProperty('hapatPresin');
    expect(parePreferencat('{"hapatPresin":"po"}')).not.toHaveProperty('hapatPresin');
    const pas = bashkoPreferencat(bashkoPreferencat(parePreferencat(null), { hapatPresin: true }), { tingulli: true });
    expect(parePreferencat(JSON.stringify(pas))).toMatchObject({ hapatPresin: true, tingulli: true });
    expect(bashkoPreferencat(parePreferencat(null), { tingulli: true })).not.toHaveProperty('hapatPresin');
  });
  test('kapjaUMesua (rule 119): absent until the first sentence is caught, kept by every other change, only a real time', () => {
    expect(parePreferencat(null)).not.toHaveProperty('kapjaUMesua');
    expect(parePreferencat('{"kapjaUMesua":"dje"}')).not.toHaveProperty('kapjaUMesua');
    const pas = bashkoPreferencat(parePreferencat(null), { kapjaUMesua: '2026-12-23T10:00:00.000Z' });
    expect(parePreferencat(JSON.stringify(pas)).kapjaUMesua).toBe('2026-12-23T10:00:00.000Z');
    expect(bashkoPreferencat(pas, { tingulli: false }).kapjaUMesua).toBe('2026-12-23T10:00:00.000Z');
    expect(() => bashkoPreferencat(pas, { kapjaUMesua: 'dje' })).toThrow();
  });
  test('bashkoPreferencat changes only what is given, does not mutate, and refuses an unreadable time', () => {
    const para = parePreferencat(null);
    const re = bashkoPreferencat(para, { hapatEPare: '2026-12-06T10:00:00.000Z' });
    expect(re).toEqual({ ...PREFERENCAT_BAZE, hapatEPare: '2026-12-06T10:00:00.000Z' });
    expect(para).toEqual(PREFERENCAT_BAZE);
    expect(bashkoPreferencat(re, { hapatEPare: undefined, kujtesa: undefined })).toEqual(re);
    expect(() => bashkoPreferencat(re, { kopjaEFundit: 'dje' })).toThrow(GabimDepoje);
  });
});

describe('planifikoRikthimin', () => {
  test('the names of the kinds', () => {
    expect(gabimLlojiTjeter('pdf')).toBe('Ky libër ishte PDF. Zgjidh skedarin PDF.');
    expect(gabimLlojiTjeter('epub')).toBe('Ky libër ishte EPUB. Zgjidh skedarin EPUB.');
  });
  test('an empty backup adds nothing', () => {
    expect(planifikoRikthimin(kopje() as never, zbrazet).permbledhja).toEqual({ libra: 0, idete: 0, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0 });
  });
  test('it only decides: a book that is here is not added and its rows are not touched; the state given is not changed', () => {
    const gjendja: GjendjaERikthimit = { ...zbrazet, libra: [['A', 'gutenberg:1']] };
    const p = planifikoRikthimin(kopje({
      libra: [liber('A'), liber('B', { burimi: 'gutenberg:1' }), liber('C', { lloji: 'leter' }), liber('D', { lloji: 'pdf', burimi: 'gutenberg:9' })],
      idete: [{ id: 'I1', liberId: 'B', vendi: 'koka', teksti: 'x', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T00:00:00.000Z' }],
    }) as never, gjendja);
    expect(p.libra.map((l) => l.id)).toEqual(['C', 'D']);
    expect(p.permbledhja).toMatchObject({ libra: 2, libraPaSkedar: 1, idete: 1, teAnashkaluara: 0 });
    expect(p.idete[0].liber_id).toBe('A'); // B has the key of A
    expect(p.libra.every((l) => l.skedari === null)).toBe(true);
    expect(p.libra[1].burimi).toBe('gutenberg:9');
  });
  test('a pot that would give a book a second place is counted in vazotMeVend, a damaged pot in teAnashkaluara, never both', () => {
    const vazo = (id: string, o: Record<string, unknown> = {}) => ({ id, fusha: 'bota', nendarja: 'natyra', liberId: 'A', titulli: 'T', autori: null, celesiFalas: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, ...o });
    const p = planifikoRikthimin(kopje({
      libra: [liber('A')],
      vazot: [vazo('V1'), vazo('V2', { nendarja: 'historia' }), vazo('V3', { liberId: null, celesiFalas: 'k:1' }), vazo('V4', { liberId: null, celesiFalas: 'k:1' }), vazo('V5', { fusha: 'nuk-ekziston' }), vazo('V6', { titulli: '' })],
    }) as never, zbrazet);
    expect(p.vazot.map((v) => v.id)).toEqual(['V1', 'V3']);
    expect(p.permbledhja).toMatchObject({ vazot: 2, vazotMeVend: 2, teAnashkaluara: 2 });
  });
});
