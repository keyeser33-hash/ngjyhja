// What the gold says (rule 140), the very first drop (rule 129), the sky on a day whose portion is done (rule 134) and the two bridge messages
// of the gold.
import { lexoNgaUra, urdhriPerSkenen } from '../src/bota/ura';
import { ariIFigures, qielliIFigures, rreshtiICastit } from '../src/bota/logjikaEMendimeve';
import type { TeDhenatEFigures } from '../src/bota/logjikaEMendimeve';
import type { NgjarjaEFigures } from '../src/kontrata/figura';
import type { Vendi } from '../src/kontrata/mesazhet';

const pika = (n: number, v: Vendi = 'zemra') => Array<Vendi>(n).fill(v);
const barazi = (n: number) => Array.from({ length: n }, (_, i) => (['koka', 'zemra', 'barku', 'duart'] as const)[i % 4]);
const guri = (pikat: Vendi[]) => ariIFigures({ pikat, unaza: 0, damare: 0 })!.guri;

describe('ariIFigures: the stone, the rings and the seams in words', () => {
  test('nothing is claimed before the store has answered', () => {
    expect(ariIFigures(null)).toBeNull();
  });

  test('the stone at every step says what it is and what comes next', () => {
    expect(guri(pika(9)).rreshti).toBe('Guri yt: ende ujë. Kristali vjen me pikën e 17-të: duhen edhe 8 pika.');
    expect(guri([]).teksti).toBe('Ende ujë. Kristali vjen me pikën e 17-të: duhen edhe 17 pika.');
    expect(guri(pika(19)).rreshti).toBe('Guri yt: kristal. Guri merr ngjyrë pas 24 pikash, kur një vend kryeson. Ke 19.');
    expect(guri(barazi(28)).rreshti).toBe('Guri yt: kristal. Guri merr ngjyrë kur një vend kryeson.');
    expect(guri(pika(30)).rreshti).toBe('Guri yt: rubin. Diamanti kërkon të paktën 44 pika, afërsisht njësoj te katër vendet. Ke 30.');
    expect(guri(pika(50, 'duart')).rreshti).toBe('Guri yt: smerald. Diamanti vjen kur të katër vendet të jenë në ekuilibër. Më pak bojë ka te Koka.');
    expect(guri(barazi(44)).rreshti).toBe('Guri yt: diamant. Të katër vendet arritën ekuilibrin.');
    expect(guri(pika(9)).ku).toBe('sot');
  });

  test("all the reader's drops count, when given, not only those the scene draws", () => {
    const f = { pikat: pika(3), unaza: 0, damare: 0 };
    expect(ariIFigures(f, pika(9))!.guri.teksti).toContain('edhe 8');
    expect(ariIFigures(f, null)!.guri.teksti).toContain('edhe 14');
  });

  test('the rings: none, one, several; they lead to Historia', () => {
    const unaza = (n: number) => ariIFigures({ pikat: [], unaza: n, damare: 0 })!.unaza;
    expect(unaza(0).rreshti).toBe('Çdo libër që mbaron lë një unazë ari mbi ujë.');
    expect(unaza(1).rreshti).toBe('1 unazë ari: 1 libër që mbarove.');
    expect(unaza(3).rreshti).toBe('3 unaza ari: 3 libra që mbarove.');
    expect(unaza(3).ku).toBe('historia');
    expect(unaza(39).rreshti).toBe('39 unaza ari: 39 libra që mbarove.');
    // the scene stops at 40 rings: how many books there are is then not said
    expect(unaza(40)).toMatchObject({ rreshti: '40 unaza ari: çdo unazë është një libër që mbarove.', titulli: '40 unaza ari', teksti: 'Çdo unazë është një libër që mbarove.' });
  });

  test('the seam is named only when there is one', () => {
    expect(ariIFigures({ pikat: [], unaza: 0, damare: 0 })!.damari).toBeNull();
    expect(ariIFigures({ pikat: [], unaza: 0, damare: 2 })!.damari!.rreshti).toBe('Damari i artë: u ktheve pas një pauze.');
  });
});

describe('the very first drop', () => {
  const n = (o: Partial<NgjarjaEFigures> = {}): NgjarjaEFigures => ({ castja: 'frymezim', bien: [{ vendi: 'zemra', mbetet: true }], frymezim: true, veprim: false, damarIRi: false, ...o });

  test('one sentence says where it went, several say the figure', () => {
    for (const [vendi, emri] of [['koka', 'Koka'], ['zemra', 'Zemra'], ['barku', 'Barku'], ['duart', 'Duart']] as const) {
      expect(rreshtiICastit(n({ bien: [{ vendi, mbetet: true }] }), [], true)!.teksti).toBe(`Fjalia jote u bë pikë te ${emri}.`);
    }
    expect(rreshtiICastit(n({ bien: [{ vendi: 'koka', mbetet: true }, { vendi: 'zemra', mbetet: true }] }), [], true)!.teksti).toBe('Fjalitë e tua u bënë pika te figura.');
  });

  test('the gold and a finished book still win; without ePara nothing changes', () => {
    expect(rreshtiICastit(n({ damarIRi: true }), [], true)!.teksti).toContain('damar ari');
    expect(rreshtiICastit(n({ castja: 'kremtim' }), [], true)).toBeNull();
    expect(rreshtiICastit(n(), [])).toBeNull();
    expect(rreshtiICastit(n(), [], false)).toBeNull();
    expect(rreshtiICastit(n({ frymezim: false, veprim: true, castja: null }), ['Ec'], true)!.teksti).toBe('Ec');
  });
});

test('with the day\'s portion done (no idea given) the sky says nothing about ideas that wait', () => {
  const d: TeDhenatEFigures = { vazhdo: null, libra: 3, sot: null, ideja: null, baza: 'qetesi', pasKremtimit: null };
  const q = qielliIFigures(d, null)!;
  expect(`${q.fjalia.etiketa} ${q.fjalia.teksti}`).not.toMatch(/ide|pret.*ide/i);
  expect(qielliIFigures({ ...d, vazhdo: { liber: { id: 'L', titulli: 'A' }, pozicioni: null } }, null)).toBeNull();
});

describe('the bridge and the gold', () => {
  test('the message is cleaned, and refused without its two lines', () => {
    const r = { teksti: ' Guri\n yt ', veprimi: 'Hape te Sot' };
    expect(urdhriPerSkenen({ t: 'ari', guri: r, unaza: r, damari: null })).toEqual({ k: 'ari', guri: { teksti: 'Guri yt', veprimi: 'Hape te Sot' }, unaza: { teksti: 'Guri yt', veprimi: 'Hape te Sot' }, damari: null });
    expect(urdhriPerSkenen({ t: 'ari', guri: { teksti: '', veprimi: '' }, unaza: r, damari: null })).toBeNull();
  });

  test('only the two places the gold leads to are taken from the page', () => {
    expect(lexoNgaUra('{"t":"hapAri","ku":"sot"}')).toEqual({ lloji: 'mesazh', m: { t: 'hapAri', ku: 'sot' } });
    expect(lexoNgaUra({ t: 'hapAri', ku: 'historia' })).toEqual({ lloji: 'mesazh', m: { t: 'hapAri', ku: 'historia' } });
    expect(lexoNgaUra({ t: 'hapAri', ku: 'cilesimet' })).toBeNull();
  });
});
