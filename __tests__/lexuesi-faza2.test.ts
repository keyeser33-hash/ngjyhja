import {
  AFATI_NJOFTIMIT_MS, GABIM_KAPJA, GABIM_LIBER_LETRE, GABIM_PA_SKEDAR, pengesaPaSkedar, cilaMbyllet, mesazhiShko, parsoMesazhin, shenjatNgaIdete, tekstiNjoftimit, tekstiNumritTeIdeve, vendiIHapjes, vendiNgaTe,
} from '../src/lexuesi/logjika';
import { NGJYRA } from '../src/kontrata/tema';
import type { Ide, Pozicioni } from '../src/kontrata/modeli';

const ide = (p: Partial<Ide> = {}): Ide => ({ id: 'i1', liberId: 'l', vendi: 'zemra', teksti: 'T', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z', ...p });
const poz = (p: Partial<Pozicioni> = {}): Pozicioni => ({ liberId: 'l', faqja: null, cfi: null, perqind: 0.6, ndryshuar: '2026-12-01T10:00:00.000Z', ...p });

describe('mesazhi zgjedhja_hiqet', () => {
  test('parsed from a string and from an object; extra fields ignored', () => {
    expect(parsoMesazhin('{"t":"zgjedhja_hiqet"}')).toEqual({ t: 'zgjedhja_hiqet' });
    expect(parsoMesazhin({ t: 'zgjedhja_hiqet', x: 1 })).toEqual({ t: 'zgjedhja_hiqet' });
  });
  test('zgjedhja still needs text; an empty one is not a selection', () => {
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: '  a   b ', faqja: 3, cfi: null })).toEqual({ t: 'zgjedhja', teksti: 'a b', faqja: 3, cfi: null });
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: '   ', faqja: 3, cfi: null })).toBeNull();
    expect(parsoMesazhin({ t: 'zgjedhja', faqja: 3 })).toBeNull();
  });
});

describe('tekstet', () => {
  test('count: hidden at 0, "1 ide", "5 ide", bad values hidden', () => {
    expect(tekstiNumritTeIdeve(0)).toBe('');
    expect(tekstiNumritTeIdeve(1)).toBe('1 ide');
    expect(tekstiNumritTeIdeve(5)).toBe('5 ide');
    expect(tekstiNumritTeIdeve(NaN)).toBe('');
    expect(tekstiNumritTeIdeve(-2)).toBe('');
  });
  test('notice names the place', () => {
    expect(tekstiNjoftimit('zemra')).toBe('U kap te Zemra');
    expect(tekstiNjoftimit('koka')).toBe('U kap te Koka');
    expect(tekstiNjoftimit('duart')).toBe('U kap te Duart');
    expect(AFATI_NJOFTIMIT_MS).toBe(5000);
    expect(GABIM_KAPJA).toBe('Fjalia nuk u kap. Provo përsëri.');
  });
});

describe('shenjatNgaIdete', () => {
  test('only ideas with a CFI, each in the colour of its place', () => {
    const l = shenjatNgaIdete([ide({ id: 'a', vendi: 'koka', cfi: 'epubcfi(/6/2)' }), ide({ id: 'b', faqja: 4 }), ide({ id: 'c', vendi: 'duart', cfi: '' }), ide({ id: 'd', vendi: 'barku', cfi: 'epubcfi(/6/4)' })]);
    expect(l).toEqual([{ id: 'a', cfi: 'epubcfi(/6/2)', ngjyra: NGJYRA.koka }, { id: 'd', cfi: 'epubcfi(/6/4)', ngjyra: NGJYRA.barku }]);
    expect(shenjatNgaIdete([])).toEqual([]);
  });
  test('malformed entries are skipped, never thrown', () => {
    expect(() => shenjatNgaIdete([null as unknown as Ide, { id: 1, cfi: 'x', vendi: 'koka' } as unknown as Ide])).not.toThrow();
    expect(shenjatNgaIdete([null as unknown as Ide])).toEqual([]);
  });
});

describe('cilaMbyllet', () => {
  const s = { shenimi: false, idete: false, shiriti: false, paneli: false };
  test('order: note, ideas, bar, panel; nothing open gives null', () => {
    expect(cilaMbyllet({ shenimi: true, idete: true, shiriti: true, paneli: true })).toBe('shenimi');
    expect(cilaMbyllet({ ...s, idete: true, shiriti: true, paneli: true })).toBe('idete');
    expect(cilaMbyllet({ ...s, shiriti: true, paneli: true })).toBe('shiriti');
    expect(cilaMbyllet({ ...s, paneli: true })).toBe('paneli');
    expect(cilaMbyllet(s)).toBeNull();
  });
});

describe('mesazhiShko', () => {
  test('page for PDF, CFI for EPUB, null without a place', () => {
    expect(mesazhiShko({ faqja: 7, cfi: null })).toEqual({ t: 'shko', si: 'shiko', faqja: 7 });
    expect(mesazhiShko({ faqja: null, cfi: 'epubcfi(/6/2)' })).toEqual({ t: 'shko', si: 'shiko', cfi: 'epubcfi(/6/2)' });
    expect(mesazhiShko({ faqja: null, cfi: null })).toBeNull();
    expect(mesazhiShko({ faqja: 0, cfi: '' })).toBeNull();
  });
});

describe('hapja te `te` (rregulli 21, mësimi 23, 31)', () => {
  test('te fits the book: page or CFI, never a percent', () => {
    expect(vendiNgaTe({ faqja: 12 }, 'pdf')).toEqual({ faqja: 12, ide: true });
    expect(vendiNgaTe({ cfi: 'epubcfi(/6/2)' }, 'epub')).toEqual({ cfi: 'epubcfi(/6/2)' });
  });
  test('te that does not fit the book is ignored', () => {
    expect(vendiNgaTe({ cfi: 'x' }, 'pdf')).toBeUndefined();
    expect(vendiNgaTe({ faqja: 3 }, 'epub')).toBeUndefined();
    expect(vendiNgaTe({}, 'pdf')).toBeUndefined();
    expect(vendiNgaTe(undefined, 'epub')).toBeUndefined();
  });
  test('with te, the saved percent is not sent (no calibration); without te the saved place keeps it', () => {
    const p = poz({ cfi: 'epubcfi(/6/20)', perqind: 0.6 });
    expect(vendiIHapjes({ cfi: 'epubcfi(/6/2)' }, p, 'epub')).toEqual({ cfi: 'epubcfi(/6/2)' });
    expect(vendiIHapjes(undefined, p, 'epub')).toEqual({ cfi: 'epubcfi(/6/20)', perqind: 0.6 });
    expect(vendiIHapjes({ faqja: 9 }, poz({ faqja: 2 }), 'pdf')).toEqual({ faqja: 9, ide: true });
    expect(vendiIHapjes(undefined, null, 'pdf')).toBeUndefined();
  });
});

describe('vendiIKercimit (a jump to an idea is compared without the percent)', () => {
  const { vendiIKercimit } = require('../src/lexuesi/logjika') as typeof import('../src/lexuesi/logjika');
  test('the same CFI or page with another percent is the same place', () => {
    expect(vendiIKercimit({ faqja: null, cfi: 'epubcfi(/6/4!/4/2)' })).toBe(vendiIKercimit({ faqja: null, cfi: 'epubcfi(/6/4!/4/2)' }));
    expect(vendiIKercimit({ faqja: 7, cfi: null })).toBe('7|');
  });
  test('another page is another place', () => {
    expect(vendiIKercimit({ faqja: 7, cfi: null })).not.toBe(vendiIKercimit({ faqja: 8, cfi: null }));
  });
});

describe('libri pa skedar (kopje e rikthyer)', () => {
  test('paper book keeps the paper message; restored PDF/EPUB gets the no-file message; a book with a file opens', () => {
    expect(pengesaPaSkedar({ lloji: 'leter', skedari: null })).toBe(GABIM_LIBER_LETRE);
    expect(pengesaPaSkedar({ lloji: 'pdf', skedari: null })).toBe(GABIM_PA_SKEDAR);
    expect(pengesaPaSkedar({ lloji: 'epub', skedari: null })).toBe(GABIM_PA_SKEDAR);
    expect(GABIM_PA_SKEDAR).toBe('Ky libër nuk ka skedar në këtë telefon. Hape te Biblioteka dhe zgjidh skedarin.');
    expect(pengesaPaSkedar({ lloji: 'pdf', skedari: 'a.pdf' })).toBeNull();
  });
});
