// The figure's messages to the scene and the bridge (src/bota/logjika.ts, src/bota/ura.ts), the sentence in the sky and what a touch on the figure opens
// (src/bota/logjikaEMendimeve.ts), and the page script of the thoughts (src/bota/uraMendimet.ts). The old bottom card (kartaEFigures, PARA_E_PRITJES)
// went with the menu on 22 Dec 2026: its intent is in qielliIFigures and hapjaNgaFigura below; the book thought is tested in bota-logjika.test.ts.
import {
  KOHA_E_RRESHTIT_MS, TEKSTI_I_DAMARIT, TEKSTI_I_PRITJES, dritaEDites, hapjaNgaFigura, qielliIFigures, rreshtiICastit, rreshtiMeZe, trupiIFigures, type TeDhenatEFigures,
} from '../src/bota/logjikaEMendimeve';
import { skriptiIMendimeve } from '../src/bota/uraMendimet';
import { CELESAT, jsonSigurt, lexoNgaUra, urdhriPerSkenen } from '../src/bota/ura';
import type { NgjarjaEFigures } from '../src/kontrata/figura';
import type { Mendimi, EmriIMendimit } from '../src/kontrata/mesazhet';

function figura(o: Partial<TeDhenatEFigures> = {}): TeDhenatEFigures {
  return { vazhdo: null, libra: 3, sot: null, ideja: null, baza: 'qetesi', pasKremtimit: null, ...o };
}
const DAMARI = { teksti: TEKSTI_I_DAMARIT, poshte: '', vendi: null };
const VAZHDO = { liber: { id: 'L1', titulli: 'Meditime' }, pozicioni: null };

const EMRAT: Record<Mendimi, EmriIMendimit> = {
  rruga: { emri: 'Rruga', poshte: '' },
  biblioteka: { emri: 'Biblioteka', poshte: '3 libra' },
  libri: { emri: 'Meditime', poshte: '38%' },
  thesari: { emri: 'Thesari', poshte: '' },
  cilesimet: { emri: 'Cilësimet', poshte: '' },
};

describe('urdhriPerSkenen, figura', () => {
  test('maps the lasting state to the scene mood names', () => {
    expect(urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 2, unaza: 0, tingulli: false })).toEqual({ k: 'figura', baza: 'today', damare: 2, unaza: 0, tingulli: false });
    expect(urdhriPerSkenen({ t: 'figura', baza: 'pritje', damare: 0, unaza: 0, tingulli: true })).toEqual({ k: 'figura', baza: 'away', damare: 0, unaza: 0, tingulli: true });
    expect(urdhriPerSkenen({ t: 'figura', baza: 'perqendrim', damare: 0, unaza: 3, tingulli: false })).toEqual({ k: 'figura', baza: 'reading', damare: 0, unaza: 3, tingulli: false });
  });
  test('the rings of the books are whole numbers from 0 to 40, and a message without them is refused', () => {
    const unaza = (n: unknown) => urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 0, unaza: n, tingulli: false } as never);
    expect([99, -1, 2.7].map((n) => (unaza(n) as { unaza: number }).unaza)).toEqual([40, 0, 2]);
    expect([unaza(undefined), unaza('3')]).toEqual([null, null]);
  });
  test('clamps and rounds the seams to 0..4', () => {
    expect((urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 9, unaza: 0, tingulli: false }) as { damare: number }).damare).toBe(4);
    expect((urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: -3, unaza: 0, tingulli: false }) as { damare: number }).damare).toBe(0);
    expect((urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 2.9, unaza: 0, tingulli: false }) as { damare: number }).damare).toBe(2);
  });
  test('rejects bad values', () => {
    expect(urdhriPerSkenen({ t: 'figura', baza: 'x', damare: 1, unaza: 0, tingulli: false } as never)).toBeNull();
    expect(urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: NaN, unaza: 0, tingulli: false })).toBeNull();
    expect(urdhriPerSkenen({ t: 'figura', baza: 'qetesi', damare: 1, unaza: 0, tingulli: 'po' } as never)).toBeNull();
  });
  test('the scene keys are the ones the scene reads', () => {
    expect(CELESAT.gjendja).toBe('ngjyhja.bota.mood');
    expect(CELESAT.damare).toBe('ngjyhja3d.seams');
  });
});

describe('urdhriPerSkenen, the thoughts, the sky, the body and the clock line', () => {
  test('a thought with no name is refused, so no empty button reaches the page', () => {
    expect(urdhriPerSkenen({ t: 'mendimet', emrat: { ...EMRAT, rruga: { emri: '  ', poshte: '' } }, lesho: '', mesimi: '' })).toBeNull();
  });

  test('the thoughts reach the page with their names cleaned of control characters and runs of space', () => {
    const u = urdhriPerSkenen({ t: 'mendimet', emrat: { ...EMRAT, libri: { emri: '  Meditime \n mbi natyrën ', poshte: '38%\t' } }, lesho: 'Lësho', mesimi: '' });
    expect(u).toMatchObject({ k: 'mendimet', emrat: { libri: { emri: 'Meditime mbi natyrën', poshte: '38%' } }, lesho: 'Lësho' });
  });

  test('the sky sentence reaches the page as the text the reader sees, with markup kept as plain text and cut to 124 characters', () => {
    const u = urdhriPerSkenen({ t: 'qielli', fjalia: { teksti: `<img src=x onerror=alert(1)> ${'a'.repeat(300)}`, poshte: '', vendi: 'koka', hapet: true, etiketa: 'x' } });
    expect(u).toMatchObject({ k: 'qielli', fjalia: { vendi: 'koka', hapet: true } });
    const teksti = (u as { fjalia: { teksti: string } }).fjalia.teksti;
    expect(teksti.startsWith('<img src=x onerror=alert(1)>')).toBe(true);
    expect(teksti.length).toBeLessThanOrEqual(124);
  });

  test('an empty sky is sent as null, and a sentence with an unknown place loses its colour but keeps its words', () => {
    expect(urdhriPerSkenen({ t: 'qielli', fjalia: null })).toEqual({ k: 'qielli', fjalia: null });
    const u = urdhriPerSkenen({ t: 'qielli', fjalia: { teksti: 'Kapa', poshte: '', vendi: 'tjeter' as never, hapet: 1 as never, etiketa: 'Kapa' } });
    expect(u).toMatchObject({ k: 'qielli', fjalia: { teksti: 'Kapa', vendi: null, hapet: false } });
  });

  test('a body that lacks one of its four places is refused', () => {
    const trupi = trupiIFigures([], []).vendet;
    const { duart: _duart, ...pa } = trupi;
    expect(urdhriPerSkenen({ t: 'trupi', vendet: pa as never })).toBeNull();
    expect(urdhriPerSkenen({ t: 'trupi', vendet: trupi })).toMatchObject({ k: 'trupi' });
  });

  test('the clock line is cut to 0..200 points, and a value that is not a number counts as 0', () => {
    expect(urdhriPerSkenen({ t: 'perpara', aktiv: true, siper: Number.NaN, poshte: 300, shkalla: 1 })).toEqual({ k: 'perpara', aktiv: true, siper: 0, poshte: 200, shkalla: 1 });
  });

  test('a sheet over the figure sets the figure as not in front (aktiv false), however the value came', () => {
    expect(urdhriPerSkenen({ t: 'perpara', aktiv: 'po' as never, siper: 47, poshte: 34, shkalla: 1 })).toEqual({ k: 'perpara', aktiv: false, siper: 47, poshte: 34, shkalla: 1 });
  });

  test('"pusho" (Android back, put the thoughts away) passes through', () => {
    expect(urdhriPerSkenen({ t: 'pusho' })).toEqual({ k: 'pusho' });
  });

  test('the page script has every value filled in: no placeholder is left', () => {
    const s = skriptiIMendimeve(jsonSigurt);
    expect(s).not.toMatch(/__[A-Z]+__/);
    expect(s).toContain('"ngjyhja.ura.mendimet"');
  });
});

describe('qielliIFigures: the one sentence in the sky', () => {
  test('a new gold seam says so for a few seconds, and a touch on it does nothing', () => {
    const q = qielliIFigures(figura({ ideja: { teksti: 'Kapa', vendi: 'koka' } }), DAMARI);
    expect(q).toEqual({ fjalia: { teksti: TEKSTI_I_DAMARIT, poshte: '', vendi: null, hapet: false, etiketa: TEKSTI_I_DAMARIT }, veprimi: null });
  });

  test('a normal day with a book to continue has an empty sky', () => {
    expect(qielliIFigures(figura({ vazhdo: VAZHDO }), null)).toBeNull();
  });

  test('after a finished book the sky names it, and the next book is the touch', () => {
    const q = qielliIFigures(figura({ pasKremtimit: { titulli: 'Kanuni', iRadhes: { liberId: 'L2', titulli: 'Rruga' } } }), null);
    expect(q?.fjalia).toMatchObject({ teksti: 'E mbarove «Kanuni».', poshte: 'Libri i radhës: «Rruga»', hapet: true });
    expect(q?.veprimi).toEqual({ lloji: 'liber', liberId: 'L2' });
  });

  test('after a finished book with no next one, the sky asks to choose, and a touch goes to the shelf', () => {
    const q = qielliIFigures(figura({ pasKremtimit: { titulli: 'Kanuni', iRadhes: null } }), null);
    expect(q?.fjalia.poshte).toBe('Zgjidh librin e radhës');
    expect(q?.veprimi).toEqual({ lloji: 'vend', vendi: { ku: 'biblioteka' } });
  });

  test('an empty title is not an empty quote', () => {
    expect(qielliIFigures(figura({ pasKremtimit: { titulli: ' ', iRadhes: null } }), null)?.fjalia.teksti).toBe('E mbarove «Pa titull».');
  });

  test('the idea waiting today is the sentence, with its place and a touch that opens Sot', () => {
    const q = qielliIFigures(figura({ ideja: { teksti: 'Kapa e parë', vendi: 'zemra' } }), null);
    expect(q).toEqual({
      fjalia: { teksti: 'Kapa e parë', poshte: 'Ideja e ditës, nga zemra', vendi: 'zemra', hapet: true, etiketa: 'Ideja e ditës, nga zemra: Kapa e parë. Hap Sot.' },
      veprimi: { lloji: 'vend', vendi: { ku: 'sot' } },
    });
  });

  test('in a pause the idea of the day says that the ink waits, not where it came from', () => {
    const q = qielliIFigures(figura({ ideja: { teksti: 'Kapa', vendi: 'zemra' }, baza: 'pritje' }), null);
    expect(q?.fjalia.poshte).toBe(TEKSTI_I_PRITJES);
  });

  test('a very long idea is cut to 120 characters at a word, with "…"', () => {
    const q = qielliIFigures(figura({ ideja: { teksti: 'fjali '.repeat(80), vendi: 'koka' } }), null);
    expect(q?.fjalia.teksti.length).toBeLessThanOrEqual(120);
    expect(q?.fjalia.teksti.endsWith('…')).toBe(true);
  });

  test('the idea keeps the reader\'s own words: markup in it is shown as the text it is', () => {
    const q = qielliIFigures(figura({ ideja: { teksti: '<b>Kapa</b> & "çdo"', vendi: 'barku' } }), null);
    expect(q?.fjalia.teksti).toBe('<b>Kapa</b> & "çdo"');
  });

  test('a book in progress in a pause: the sky waits for it', () => {
    const q = qielliIFigures(figura({ vazhdo: VAZHDO, baza: 'pritje' }), null);
    expect(q?.fjalia).toMatchObject({ teksti: TEKSTI_I_PRITJES, poshte: 'Vazhdo «Meditime»', hapet: true });
    expect(q?.veprimi).toEqual({ lloji: 'liber', liberId: 'L1' });
  });

  test('a shelf with books and nothing started: the sky invites the first book', () => {
    expect(qielliIFigures(figura({ libra: 3 }), null)?.fjalia).toMatchObject({ teksti: 'Rafti yt të pret.', poshte: 'Hap një libër' });
  });

  test('an empty shelf: the figure waits for the first book', () => {
    const q = qielliIFigures(figura({ libra: 0 }), null);
    expect(q?.fjalia.teksti).toBe('Figura pret librin e parë.');
    expect(q?.veprimi).toEqual({ lloji: 'vend', vendi: { ku: 'biblioteka' } });
  });

  test('until the store has answered, the sky is empty (nothing is claimed about an unread shelf)', () => {
    expect(qielliIFigures(figura({ libra: null, baza: 'pritje' }), null)).toBeNull();
  });

  test('a finished book comes before the idea of the day, and the gold seam before everything', () => {
    const d = figura({ ideja: { teksti: 'Kapa', vendi: 'koka' }, pasKremtimit: { titulli: 'Kanuni', iRadhes: null } });
    expect(qielliIFigures(d, null)?.fjalia.teksti).toBe('E mbarove «Kanuni».');
    expect(qielliIFigures(d, DAMARI)?.fjalia.teksti).toBe(TEKSTI_I_DAMARIT);
  });
});

describe('hapjaNgaFigura: what a touch on the figure opens', () => {
  test('the four thoughts that are places of the app open their place', () => {
    for (const cka of ['rruga', 'biblioteka', 'cilesimet', 'thesari'] as const) {
      expect(hapjaNgaFigura(cka, figura(), null, null)).toEqual({ lloji: 'vend', vendi: { ku: cka } });
    }
  });

  test('the book thought opens the book to continue, or the shelf when there is none', () => {
    expect(hapjaNgaFigura('libri', figura({ vazhdo: VAZHDO }), null, null)).toEqual({ lloji: 'liber', liberId: 'L1' });
    expect(hapjaNgaFigura('libri', figura({ libra: 0 }), null, null)).toEqual({ lloji: 'vend', vendi: { ku: 'biblioteka' } });
  });

  test('the sky opens its sentence\'s place, and a gold seam (no place) opens nothing', () => {
    expect(hapjaNgaFigura('qielli', figura({ ideja: { teksti: 'Kapa', vendi: 'koka' } }), null, null)).toEqual({ lloji: 'vend', vendi: { ku: 'sot' } });
    expect(hapjaNgaFigura('qielli', figura({ ideja: { teksti: 'Kapa', vendi: 'koka' } }), DAMARI, null)).toBeNull();
    expect(hapjaNgaFigura('qielli', figura({ libra: null }), null, null)).toBeNull();
  });

  test('a place of the body opens Thesari at that place once it has sentences; an empty place opens nothing; without the body known Thesari says why', () => {
    const trupi = trupiIFigures([{ ide: { id: 'I1', liberId: 'L1', vendi: 'koka', teksti: 'Heshtja', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z' }, titulliLibrit: null, autoriLibrit: null }], []);
    expect(hapjaNgaFigura('koka', figura(), null, trupi)).toEqual({ lloji: 'vend', vendi: { ku: 'thesari', vendi: 'koka' } });
    expect(hapjaNgaFigura('zemra', figura(), null, trupi)).toBeNull();
    expect(hapjaNgaFigura('koka', figura(), null, null)).toEqual({ lloji: 'vend', vendi: { ku: 'thesari', vendi: 'koka' } });
  });
});

describe('rreshtiICastit: what the sky says while something happens to the figure', () => {
  const n = (o: Partial<NgjarjaEFigures> = {}): NgjarjaEFigures => ({ castja: null, bien: [{ vendi: 'duart', mbetet: true }], frymezim: false, veprim: true, damarIRi: false, ...o });
  test('a done action in the reader\'s own words, with the drop of its place; it is announced and opens nothing', () => {
    const r = rreshtiICastit(n(), ['Shkruaj hapin e parë']);
    expect(r).toEqual({ teksti: 'Shkruaj hapin e parë', poshte: 'E bëre. Boja ra te Duart.', vendi: 'duart' });
    expect(qielliIFigures(figura({ ideja: { teksti: 'Kapa', vendi: 'koka' } }), r)).toEqual({
      fjalia: { teksti: 'Shkruaj hapin e parë', poshte: 'E bëre. Boja ra te Duart.', vendi: 'duart', hapet: false, etiketa: 'Shkruaj hapin e parë. E bëre. Boja ra te Duart.' }, veprimi: null });
  });
  test('several are counted; a long one is cut at a word', () => {
    expect(rreshtiICastit(n(), ['a', 'b', 'c'])).toEqual({ teksti: '3 veprime të bëra.', poshte: 'Boja ra te Duart.', vendi: 'duart' });
    expect(rreshtiICastit(n(), ['fjalë '.repeat(60)])?.teksti.length).toBeLessThanOrEqual(120);
  });
  test('new gold comes before a done action; a finished book keeps its own line; an idea alone has none', () => {
    expect(rreshtiICastit(n({ damarIRi: true, frymezim: true }), ['a'])).toEqual(DAMARI);
    expect(rreshtiICastit(n({ castja: 'kremtim' }), ['a'])).toBeNull();
    expect(rreshtiICastit(n({ castja: 'kremtim', damarIRi: true }), ['a'])).toBeNull(); // the finished book has its own sentence in the sky
    expect(rreshtiMeZe({ teksti: 'Ec 20 minuta', poshte: 'E bëre. Boja ra te Duart.', vendi: 'duart' })).toBe('Ec 20 minuta. E bëre. Boja ra te Duart.');
    expect(rreshtiMeZe(DAMARI)).toBe(TEKSTI_I_DAMARIT);
    expect(rreshtiICastit(n({ veprim: false, frymezim: true, castja: 'frymezim' }), [])).toBeNull();
    expect(rreshtiICastit(n(), [])).toBeNull(); // done, then removed before the figure was seen
  });
  test('the seam line and its time are the design\'s', () => {
    expect(TEKSTI_I_DAMARIT).toBe('U ktheve. Pauza mbeti te ti si damar ari.');
    expect(KOHA_E_RRESHTIT_MS).toBe(6000);
  });
});

describe('dritaEDites: today in the light over the head', () => {
  test('the part of the goal, never more than all of it, and the same in words', () => {
    expect(dritaEDites({ minuta: 5, qellimi: 20 })).toEqual({ pjesa: 0.25, etiketa: 'Sot 5 nga 20 minuta.' });
    expect(dritaEDites({ minuta: 28, qellimi: 20 })).toEqual({ pjesa: 1, etiketa: 'Sot 28 nga 20 minuta, qëllimi u arrit.' });
    expect(dritaEDites({ minuta: 0, qellimi: 20 })?.pjesa).toBe(0);
  });
  test('nothing is said before the store has answered, or without a goal', () => {
    expect(dritaEDites(null)).toBeNull();
    expect(dritaEDites({ minuta: 5, qellimi: 0 })).toBeNull();
  });
});
