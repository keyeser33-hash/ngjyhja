import { EMRAT_E_ANEVE } from '../src/kontrata/navigimi';
import { NGJYRA } from '../src/kontrata/tema';
import {
  NUMRI_I_HAPAVE, PIKAT_E_BOJES, TEKSTET_E_HAPAVE, TITUJT_E_HAPAVE, VENDET_NE_SHIRIT, etiketaEPikave, hapiMbrapa, hapiTjeter, mbrapaNeHapa, njoftimIHapit, type Hapi,
} from '../src/ekranet/logjikaEHapave';
import { PA_SKEDAR, etiketaEPaSkedar, mundetTeShkarkohetPerseri, njoftimIShkarkimitPerseri, njoftimIZgjedhjesSeSkedarit, prekjaELibrit } from '../src/ekranet/logjikaEBibliotekes';
import type { Liber } from '../src/kontrata/modeli';

const HAPAT: Hapi[] = [1, 2, 3, 4];

describe('hapat e parë', () => {
  it('has four steps and each has a title', () => {
    expect(NUMRI_I_HAPAVE).toBe(4);
    for (const h of HAPAT) expect(TITUJT_E_HAPAVE[h].length).toBeGreaterThan(0);
  });
  it('moves forward and back inside 1..4', () => {
    expect(hapiTjeter(1)).toBe(2);
    expect(hapiTjeter(4)).toBe(4);
    expect(hapiMbrapa(4)).toBe(3);
    expect(hapiMbrapa(1)).toBe(1);
  });
  it('Android back goes one step back in steps 2 to 4 and skips in step 1', () => {
    expect(mbrapaNeHapa(1)).toEqual({ lloji: 'kapercen' });
    expect(mbrapaNeHapa(2)).toEqual({ lloji: 'kthe', hapi: 1 });
    expect(mbrapaNeHapa(3)).toEqual({ lloji: 'kthe', hapi: 2 });
    expect(mbrapaNeHapa(4)).toEqual({ lloji: 'kthe', hapi: 3 });
  });
  it('says each step aloud with its number', () => {
    expect(njoftimIHapit(2)).toBe('Hapi 2 nga 4. Katër vende poshtë saj.');
    expect(etiketaEPikave(1)).toBe('Hapi 1 nga 4');
  });
  it('shows the four places of ink with the colours of the figure', () => {
    expect(PIKAT_E_BOJES.map((b) => b.emri)).toEqual(['Koka', 'Zemra', 'Barku', 'Duart']);
    expect(PIKAT_E_BOJES.map((b) => b.ngjyra)).toEqual([NGJYRA.koka, NGJYRA.zemra, NGJYRA.barku, NGJYRA.duart]);
  });
  it('names the four places in the order of the bar under the figure, as the bar names them', () => {
    expect(VENDET_NE_SHIRIT.map((v) => v.ana)).toEqual(['sot', 'thesari', 'rruga', 'biblioteka']);
    for (const v of VENDET_NE_SHIRIT) { expect(v.emri).toBe(EMRAT_E_ANEVE[v.ana]); expect(v.pershkrimi.length).toBeGreaterThan(0); }
  });
  it('no step still speaks of places around the figure (they stand in the bar)', () => {
    for (const t of [...Object.values(TITUJT_E_HAPAVE), ...Object.values(TEKSTET_E_HAPAVE)]) expect(t).not.toMatch(/rreth/);
  });
});

const liber = (o: Partial<Liber>): Liber => ({ id: 'l1', titulli: 'Meditations', autori: null, lloji: 'epub', skedari: 'x', faqeGjithsej: null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null, burimi: null, ...o });

describe('libri pa skedar te Biblioteka', () => {
  it('a book with a file opens the reader; one without opens the actions sheet', () => {
    expect(prekjaELibrit(liber({}))).toBe('lexo');
    expect(prekjaELibrit(liber({ skedari: null }))).toBe('veprime');
  });
  it('a paper book is never "without a file"', () => {
    expect(prekjaELibrit(liber({ lloji: 'leter', skedari: null }))).toBe('lexo');
  });
  it('offers "Shkarko përsëri" only for a free book without a file', () => {
    expect(mundetTeShkarkohetPerseri(liber({ skedari: null, burimi: 'gutenberg:2680' }))).toBe(true);
    expect(mundetTeShkarkohetPerseri(liber({ skedari: null }))).toBe(false);
    expect(mundetTeShkarkohetPerseri(liber({ burimi: 'gutenberg:2680' }))).toBe(false);
  });
  it('words for the label and the late results', () => {
    expect(PA_SKEDAR).toBe('Pa skedar');
    expect(etiketaEPaSkedar('Meditations')).toContain('pa skedar');
    expect(njoftimIShkarkimitPerseri('Meditations', null)).toContain('u shkarkua');
    expect(njoftimIShkarkimitPerseri('Meditations', 'Lidhja dështoi.')).toBe('«Meditations» nuk u shkarkua. Lidhja dështoi.');
    expect(njoftimIZgjedhjesSeSkedarit('Meditations', null)).toContain('Meditations');
    expect(njoftimIZgjedhjesSeSkedarit('Meditations', 'Ky libër ishte PDF. Zgjidh skedarin PDF.')).toBe('Ky libër ishte PDF. Zgjidh skedarin PDF.');
  });
});
