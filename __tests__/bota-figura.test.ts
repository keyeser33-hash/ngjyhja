import {
  KOHA_E_DAMARIT_MS, PARA_E_PRITJES, TEKSTI_I_DAMARIT, celesiIFigures, kartaEFigures, mesazhiIFigures, perNgjarjen,
} from '../src/bota/logjika';
import { CELESAT, lexoNgaUra, urdhriPerSkenen } from '../src/bota/ura';

const vazhdo = { liber: { id: 'L1', titulli: 'Meditime' }, pozicioni: { perqind: 0.38 } as never };

describe('urdhriPerSkenen, figura and castja', () => {
  test('maps the lasting state to the scene mood names', () => {
    expect(urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 2, tingulli: false })).toEqual({ k: 'figura', baza: 'today', damare: 2, tingulli: false });
    expect(urdhriPerSkenen({ t: 'figura', baza: 'pritje', damare: 0, tingulli: true })).toEqual({ k: 'figura', baza: 'away', damare: 0, tingulli: true });
  });
  test('clamps and rounds the seams to 0..4', () => {
    expect((urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 9, tingulli: false }) as { damare: number }).damare).toBe(4);
    expect((urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: -3, tingulli: false }) as { damare: number }).damare).toBe(0);
    expect((urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 2.9, tingulli: false }) as { damare: number }).damare).toBe(2);
  });
  test('rejects bad values', () => {
    expect(urdhriPerSkenen({ t: 'figura', baza: 'x', damare: 1, tingulli: false } as never)).toBeNull();
    expect(urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: NaN, tingulli: false })).toBeNull();
    expect(urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 1, tingulli: 'po' } as never)).toBeNull();
    expect(urdhriPerSkenen({ t: 'castja', lloji: 'tjeter' } as never)).toBeNull();
  });
  test('moments map to idea and done', () => {
    expect(urdhriPerSkenen({ t: 'castja', lloji: 'frymezim' })).toEqual({ k: 'castja', v: 'idea' });
    expect(urdhriPerSkenen({ t: 'castja', lloji: 'kremtim' })).toEqual({ k: 'castja', v: 'done' });
  });
  test('the scene keys are the ones the scene reads', () => {
    expect(CELESAT.gjendja).toBe('ngjyhja.bota.mood');
    expect(CELESAT.damare).toBe('ngjyhja3d.seams');
  });
  test('a guri message from the page is cleaned and typed', () => {
    expect(lexoNgaUra(JSON.stringify({ t: 'guri', emri: '  Ujë   dhe safir. ', pershkrimi: 'Sepse\nKoka kryeson' }))).toEqual({ lloji: 'mesazh', m: { t: 'guri', emri: 'Ujë dhe safir.', pershkrimi: 'Sepse Koka kryeson' } });
    expect(lexoNgaUra(JSON.stringify({ t: 'guri', emri: '   ', pershkrimi: 'x' }))).toBeNull();
  });
});

describe('kartaEFigures', () => {
  test('qetesi keeps the old card', () => {
    const k = kartaEFigures(vazhdo, true, 'qetesi', null);
    expect(k.para).toBe('Vazhdo aty ku e le');
    expect(k.titulli).toBe('Meditime');
    expect(k.veprimi).toEqual({ lloji: 'liber', liberId: 'L1' });
    expect(k.butoni).toBe('Lexo');
  });
  test('the button word follows what the card opens', () => {
    expect(kartaEFigures(null, true, 'qetesi', null).butoni).toBe('Hap');
    expect(kartaEFigures(null, false, 'qetesi', null).butoni).toBe('Shto');
    expect(kartaEFigures(null, false, 'qetesi', { titulli: 'Kanuni', iRadhes: { liberId: 'L2', titulli: 'Rruga' } }).butoni).toBe('Lexo');
    expect(kartaEFigures(null, false, 'qetesi', { titulli: 'Kanuni', iRadhes: null }).butoni).toBe('Hap');
  });
  test('pritje: the gentle eyebrow, the same book', () => {
    const k = kartaEFigures(vazhdo, true, 'pritje', null);
    expect(k.para).toBe(PARA_E_PRITJES);
    expect(k.para).toBe('Boja nuk humbet, vetëm pret.');
    expect(k.titulli).toBe('Meditime');
    expect(k.etiketa).toContain(PARA_E_PRITJES);
    expect(k.veprimi).toEqual({ lloji: 'liber', liberId: 'L1' });
  });
  test('pritje without a book to continue is the plain card', () => {
    expect(kartaEFigures(null, true, 'pritje', null).titulli).toBe('Hap një libër');
    expect(kartaEFigures(null, false, 'pritje', null).veprimi).toEqual({ lloji: 'biblioteka' });
  });
  test('after a finished book: next book opens it', () => {
    const k = kartaEFigures(vazhdo, true, 'qetesi', { titulli: 'Kanuni', iRadhes: { liberId: 'L2', titulli: 'Rruga' } });
    expect(k.para).toBe('E mbarove «Kanuni»');
    expect(k.titulli).toBe('Libri i radhës: «Rruga»');
    expect(k.veprimi).toEqual({ lloji: 'liber', liberId: 'L2' });
  });
  test('after a finished book with no next one: choose, goes to the shelf', () => {
    const k = kartaEFigures(null, false, 'pritje', { titulli: 'Kanuni', iRadhes: null });
    expect(k.titulli).toBe('Zgjidh librin e radhës');
    expect(k.veprimi).toEqual({ lloji: 'biblioteka' });
    expect(k.para).toBe('E mbarove «Kanuni»');
  });
  test('an empty title is not an empty quote', () => {
    expect(kartaEFigures(null, true, 'qetesi', { titulli: ' ', iRadhes: null }).para).toBe('E mbarove «Pa titull»');
  });
});

describe('perNgjarjen and the figure message', () => {
  test('vibrates only for a Kremtim and only when vibrations are on', () => {
    expect(perNgjarjen({ id: 1, castja: 'kremtim', damarIRi: false }, true)).toEqual({ castja: 'kremtim', dridh: true, damar: false });
    expect(perNgjarjen({ id: 1, castja: 'kremtim', damarIRi: false }, false).dridh).toBe(false);
    expect(perNgjarjen({ id: 2, castja: 'frymezim', damarIRi: true }, true)).toEqual({ castja: 'frymezim', dridh: false, damar: true });
    expect(perNgjarjen({ id: 3, castja: null, damarIRi: false }, true)).toEqual({ castja: null, dridh: false, damar: false });
  });
  test('the seam line text and time are the design\'s', () => {
    expect(TEKSTI_I_DAMARIT).toBe('U ktheve. Pauza mbeti te ti si damar ari.');
    expect(KOHA_E_DAMARIT_MS).toBe(5000);
  });
  test('figura goes only when the scene is ready; the key tells changes', () => {
    const f = { baza: 'pritje' as const, damare: 1, tingulli: true };
    expect(mesazhiIFigures(false, f)).toBeNull();
    expect(mesazhiIFigures(true, f)).toEqual({ t: 'figura', ...f });
    expect(celesiIFigures(f)).not.toBe(celesiIFigures({ ...f, damare: 2 }));
    expect(celesiIFigures(f)).toBe(celesiIFigures({ ...f }));
  });
});
