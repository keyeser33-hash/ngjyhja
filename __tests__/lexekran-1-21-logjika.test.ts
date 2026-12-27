// The reader's own words and decisions of 1.21.0: a selection that is too long, a bad file, the end of a book, the same sentence twice.
import {
  GABIM_EPUB_I_PAVLEFSHEM, GABIM_FALAS_I_DEMTUAR, GABIM_FJALEKALIM, GABIM_I_DEMTUAR, GABIM_JO_LIBER, GABIM_PA_SKEDAR, GABIM_PERGJITHSHEM, GABIM_SHUME_I_MADH, GJATESIA_MAKS_ZGJEDHJES, ZGJEDHJA_U_PRE,
  cilaMbyllet, eshteEKapur, fillimiIFjalise, gabimiPerLibrin, mesazhiGabimit, mundetProvohet, ofrohetMbarimi, parsoMesazhin, pastroZgjedhjen, pyetjaEHeqjes, tekstetENjoftimit, tekstetESeances, tekstiIVazhdimit,
  zgjidhetNeBiblioteke,
} from '../src/lexuesi/logjika';
import { GABIM_PA_SKEDAR as GABIM_PA_SKEDAR_I_DEPOS } from '../src/te-dhenat/logjika';

describe('a selection over the limit', () => {
  const fjalet = Array.from({ length: 300 }, (_, i) => `fjala${i}`).join(' ');
  test('it ends after a whole word, within the limit, and the message says that it was cut', () => {
    const t = pastroZgjedhjen(fjalet);
    expect(t.length).toBeLessThanOrEqual(GJATESIA_MAKS_ZGJEDHJES);
    expect(fjalet[t.length]).toBe(' ');
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: fjalet, cfi: 'k' })).toMatchObject({ teksti: t, prere: true });
    expect(ZGJEDHJA_U_PRE).toContain('1000');
  });
  test('exactly the limit, and one word that ends on it, stay whole and unmarked', () => {
    const plot = `${'a'.repeat(GJATESIA_MAKS_ZGJEDHJES - 2)} b`;
    expect(pastroZgjedhjen(plot)).toBe(plot);
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: `  ${plot} \n` })).not.toHaveProperty('prere'); // the spaces around it do not count
    expect(pastroZgjedhjen(`${'a'.repeat(GJATESIA_MAKS_ZGJEDHJES)} b`)).toBe('a'.repeat(GJATESIA_MAKS_ZGJEDHJES));
  });
});

describe('a bad file says the way out', () => {
  test('a reader\'s own file: another file, not another book; no second try', () => {
    for (const m of [GABIM_EPUB_I_PAVLEFSHEM, GABIM_I_DEMTUAR]) { expect(m).toContain('«Zgjidh një skedar tjetër»'); expect(m).not.toContain('Hiqe'); }
    expect(GABIM_FJALEKALIM).toContain('Ruaje pa fjalëkalim');
    for (const m of [GABIM_EPUB_I_PAVLEFSHEM, GABIM_I_DEMTUAR, GABIM_FJALEKALIM, GABIM_FALAS_I_DEMTUAR]) {
      expect([mundetProvohet(m), zgjidhetNeBiblioteke(m), mesazhiGabimit(new Error(m))]).toEqual([false, true, m]); // each sentence comes through as itself
    }
  });
  test('short memory and an unknown failure keep their second try; a file of no known kind has neither', () => {
    expect([GABIM_SHUME_I_MADH, GABIM_PERGJITHSHEM].map(mundetProvohet)).toEqual([true, true]);
    expect([mundetProvohet(GABIM_JO_LIBER), zgjidhetNeBiblioteke(GABIM_JO_LIBER)]).toEqual([false, false]);
  });
  test('a free book has no file to choose: it is downloaded again', () => {
    expect(gabimiPerLibrin(GABIM_I_DEMTUAR, true)).toBe(GABIM_FALAS_I_DEMTUAR);
    expect(gabimiPerLibrin(GABIM_EPUB_I_PAVLEFSHEM, true)).toContain('shkarkoje përsëri');
    expect([gabimiPerLibrin(GABIM_I_DEMTUAR, false), gabimiPerLibrin(GABIM_PERGJITHSHEM, true)]).toEqual([GABIM_I_DEMTUAR, GABIM_PERGJITHSHEM]);
  });
  test('the store and the reader say the same sentence for a missing file: the button to Biblioteka depends on it', () => {
    expect(GABIM_PA_SKEDAR_I_DEPOS).toBe(GABIM_PA_SKEDAR);
  });
});

test('"E mbarova": from 95% of the place that counts, for a book that is not marked', () => {
  const v = (perqind: number) => ({ perqind });
  expect([ofrohetMbarimi(v(0.94), false), ofrohetMbarimi(v(0.95), false), ofrohetMbarimi(v(1), true), ofrohetMbarimi(null, false)]).toEqual([false, true, false, false]);
});

test('the same sentence: the same words at the same place of the book', () => {
  const i = { teksti: 'Drita.', faqja: null, cfi: 'k1' };
  expect(eshteEKapur(i, { teksti: 'Drita.', faqja: null, cfi: 'k1' })).toBe(true);
  expect(eshteEKapur(i, { teksti: 'Drita.', faqja: null, cfi: 'k2' })).toBe(false); // the same words further on in the book
  expect(eshteEKapur(i, { teksti: 'Drita', faqja: null, cfi: 'k1' })).toBe(false);
  const pdf = { teksti: 'Drita.', faqja: 3, cfi: null };
  expect([eshteEKapur(pdf, { ...pdf }), eshteEKapur(pdf, { ...pdf, faqja: 4 }), eshteEKapur({ ...pdf, faqja: null }, { ...pdf, faqja: null })]).toEqual([true, false, false]);
});

test('the notice: ink only for what is new', () => {
  expect(tekstetENjoftimit('zemra')).toEqual({ titulli: 'U kap te Zemra', nentitulli: 'Bukuria mori një pikë bojë' });
  expect(tekstetENjoftimit('zemra', null)).toEqual({ titulli: 'Është tashmë te Zemra', nentitulli: 'Këtë fjali e ke kapur më parë.' });
  expect(tekstetENjoftimit('koka', 'zemra')).toEqual({ titulli: 'Kaloi te Koka', nentitulli: 'Më parë ishte te Zemra.' });
});

test('one word, one meaning on the screen: "Para" is the next page, never the one before', () => {
  for (const v of ['para', 'pas', 'dyja'] as const) expect(tekstiIVazhdimit(v)).not.toContain('faqja para');
  expect(tekstiIVazhdimit('para')).toBe('Nis te faqja e mëparshme, merret e tëra.');
});

test('the question before a sentence goes says what goes with it', () => {
  expect(pyetjaEHeqjes({ shenimi: null })).toBe('Ta heq këtë fjali nga Thesari? Nuk kthehet më.');
  expect(pyetjaEHeqjes({ shenimi: 'fjala ime' })).toContain('bashkë me shënimin tënd');
});

test('the name of a button carries the beginning of its sentence, cut after a word', () => {
  expect(fillimiIFjalise('E shkurtër.')).toBe('E shkurtër.');
  expect(fillimiIFjalise('një dy tre katër', 11)).toBe('një dy tre…');
  expect(fillimiIFjalise('një dy, tre katër', 9)).toBe('një dy…');
});

test('back closes the sheet of one idea before the list under it, and the note before both', () => {
  const s = { shenimi: false, veprimet: true, idete: true, shiriti: false, paneli: false };
  expect([cilaMbyllet(s), cilaMbyllet({ ...s, shenimi: true }), cilaMbyllet({ ...s, veprimet: false })]).toEqual(['veprimet', 'shenimi', 'idete']);
});

test('the closing card says the percent of the bar over the page: cut down, never rounded up (rule 200)', () => {
  expect(tekstetESeances({ sekonda: 120, lloji: 'epub', udhetimi: { nga: 0.376, deri: 0.996, ngaFaqja: null, deriFaqja: null }, ide: 0 }).rruga).toBe('nga 37% në 99%');
});
