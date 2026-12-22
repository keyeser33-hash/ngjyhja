// Facts: the bridge's outgoing orders (urdhriPerSkenen, tekstPerFaqen, skriptPerNativ) and the scene's incoming messages (lexoNgaSkena)
// for the figure without a menu: the thoughts, the sentence in the sky, the places of the body, the safe areas and "back".
import { FJALI_NE_TRUP, GJATESIA_MAKS_NE_QIELL, MENDIMET, lexoNgaSkena } from '../src/kontrata/mesazhet';
import type { EmriIMendimit, FjaliaNeQiell, Mendimi, MesazhPerSkenen, Vendi, VendiITrupit } from '../src/kontrata/mesazhet';
import { skriptPerNativ, tekstPerFaqen, urdhriPerSkenen, zarfPerUeb } from '../src/bota/ura';
import type { Urdhri } from '../src/bota/ura';
import { SHKALLA_MAKS } from '../src/kontrata/tema';

const VENDET: Vendi[] = ['koka', 'zemra', 'barku', 'duart'];
const HAPJET = ['qielli', 'koka', 'zemra', 'barku', 'duart', 'rruga', 'biblioteka', 'libri', 'thesari', 'cilesimet'];

function emratTeRregullt(): Record<Mendimi, EmriIMendimit> {
  return {
    rruga: { emri: 'Rruga', poshte: '12 nga 20 min' },
    biblioteka: { emri: 'Biblioteka', poshte: '3 libra' },
    libri: { emri: 'Libri', poshte: '38%' },
    thesari: { emri: 'Thesari', poshte: '' },
    cilesimet: { emri: 'Cilësimet', poshte: '' },
  };
}

function mendimet(over: Record<string, unknown> = {}): MesazhPerSkenen {
  return { t: 'mendimet', emrat: emratTeRregullt(), lesho: 'Lësho për ta lexuar', mesimi: 'Rrëshqit lart kur do vendet.', ...over } as MesazhPerSkenen;
}

function fjalia(over: Partial<FjaliaNeQiell> = {}): FjaliaNeQiell {
  return { teksti: 'E mbarove «Libri».', poshte: 'Libri i radhës: «Tjetri»', vendi: null, hapet: true, etiketa: 'E mbarove', ...over };
}

function trupi(over: Partial<Record<Vendi, Partial<VendiITrupit>>> = {}): MesazhPerSkenen {
  const vendet = {} as Record<Vendi, VendiITrupit>;
  for (const v of VENDET) vendet[v] = { fjalite: [], numri: 0, poshte: 'Ende asnjë fjali.', veprimi: '', ...(over[v] ?? {}) };
  return { t: 'trupi', vendet };
}

describe('lexoNgaSkena: hap (a touch on the figure)', () => {
  test('every touchable word is accepted, as an object and as JSON text', () => {
    for (const cka of HAPJET) {
      expect(lexoNgaSkena({ t: 'hap', cka })).toEqual({ t: 'hap', cka });
      expect(lexoNgaSkena(JSON.stringify({ t: 'hap', cka }))).toEqual({ t: 'hap', cka });
    }
  });

  test('each of the five thoughts, as the scene names it, comes through as a touch', () => {
    for (const v of MENDIMET) expect(lexoNgaSkena({ t: 'hap', cka: v })).toEqual({ t: 'hap', cka: v });
  });

  test('unknown words, wrong capitals, the old menu words and an empty word are refused', () => {
    for (const cka of ['Libri', 'LIBRI', 'sot', 'Sot', 'vazhdo', 'menu', 'lib ri', 'koka ', '', 'rruga;']) {
      expect(lexoNgaSkena({ t: 'hap', cka })).toBeNull();
    }
  });

  test('prototype words are refused, not taken as a place', () => {
    for (const cka of ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__', 'isPrototypeOf']) {
      expect(lexoNgaSkena({ t: 'hap', cka })).toBeNull();
      expect(lexoNgaSkena(JSON.stringify({ t: 'hap', cka }))).toBeNull();
    }
  });

  test('a word of the wrong type is refused: numbers, null, missing, lists and objects', () => {
    for (const cka of [0, 1, -1, Number.NaN, null, undefined, true, ['koka'], { koka: true }]) {
      expect(lexoNgaSkena({ t: 'hap', cka })).toBeNull();
    }
    expect(lexoNgaSkena({ t: 'hap' })).toBeNull();
  });
});

describe('lexoNgaSkena: dalja (what stands out, for the back button)', () => {
  test('the three states are accepted', () => {
    expect(lexoNgaSkena({ t: 'dalja', cka: 'asgje' })).toEqual({ t: 'dalja', cka: 'asgje' });
    expect(lexoNgaSkena({ t: 'dalja', cka: 'mendimet' })).toEqual({ t: 'dalja', cka: 'mendimet' });
    expect(lexoNgaSkena(JSON.stringify({ t: 'dalja', cka: 'fjalite' }))).toEqual({ t: 'dalja', cka: 'fjalite' });
  });

  test('a place or a thought is not a state of "back": refused', () => {
    for (const cka of ['koka', 'libri', 'rruga', 'Mendimet', 'FJALITE', 'qielli', '']) {
      expect(lexoNgaSkena({ t: 'dalja', cka })).toBeNull();
    }
  });

  test('prototype words and wrong types are refused', () => {
    for (const cka of ['constructor', 'toString', '__proto__', 0, null, undefined, ['asgje']]) {
      expect(lexoNgaSkena({ t: 'dalja', cka })).toBeNull();
    }
  });
});

describe('lexoNgaSkena: drita (is the sky bright)', () => {
  test('true and false are the two states', () => {
    expect(lexoNgaSkena({ t: 'drita', ndritur: true })).toEqual({ t: 'drita', ndritur: true });
    expect(lexoNgaSkena({ t: 'drita', ndritur: false })).toEqual({ t: 'drita', ndritur: false });
    expect(lexoNgaSkena(JSON.stringify({ t: 'drita', ndritur: true }))).toEqual({ t: 'drita', ndritur: true });
  });

  test('a number, a word or a missing value is not a yes or no: refused', () => {
    for (const ndritur of ['true', 'false', 1, 0, -1, Number.NaN, null, undefined, {}]) {
      expect(lexoNgaSkena({ t: 'drita', ndritur })).toBeNull();
    }
  });

  test('a message with prototype words as its kind is refused', () => {
    expect(lexoNgaSkena({ t: 'constructor', ndritur: true })).toBeNull();
    expect(lexoNgaSkena(JSON.stringify({ t: 'toString', ndritur: false }))).toBeNull();
    expect(lexoNgaSkena(JSON.stringify({ __proto__: { t: 'hap', cka: 'qielli' } }))).toBeNull();
  });
});

describe('lexoNgaSkena: prekje (a touch on one of the four places of the body)', () => {
  test('each place and an empty touch are accepted; the four thoughts are not places of the body', () => {
    for (const vendi of [...VENDET, null]) expect(lexoNgaSkena({ t: 'prekje', vendi })).toEqual({ t: 'prekje', vendi });
    for (const vendi of ['rruga', 'libri', 'qielli', 'Koka', 'constructor']) expect(lexoNgaSkena({ t: 'prekje', vendi })).toBeNull();
  });
});

describe('tekstPerFaqen (plain text for the page)', () => {
  test('control characters, DEL and runs of spaces become one space, and the ends are trimmed', () => {
    expect(tekstPerFaqen('\u0000a\u0007  b\u001b\u007fc\t\n d\r\n')).toBe('a b c d');
    expect(tekstPerFaqen('   \u0001\u0002   ')).toBe('');
  });

  test('the line and paragraph separators and the non-breaking space count as spaces', () => {
    expect(tekstPerFaqen('a\u2028b')).toBe('a b');
    expect(tekstPerFaqen('a\u2029b')).toBe('a b');
    expect(tekstPerFaqen('a\u00a0b\ufeffc')).toBe('a b c');
  });

  test('text is cut to 160 characters by default and to the given length otherwise', () => {
    expect(tekstPerFaqen('a'.repeat(400))).toHaveLength(160);
    expect(tekstPerFaqen('a'.repeat(400), 12)).toHaveLength(12);
    expect(tekstPerFaqen('abc', 0)).toBe('');
  });

  test('a value that is not a string becomes an empty text', () => {
    for (const v of [null, undefined, 0, 42, Number.NaN, true, {}, ['a'], () => 'a']) expect(tekstPerFaqen(v)).toBe('');
  });

  test('HTML-looking text stays plain text: the page writes it as text, never as markup', () => {
    expect(tekstPerFaqen('<img src=x onerror=alert(1)> & "ok"')).toBe('<img src=x onerror=alert(1)> & "ok"');
  });

  test('a cut never leaves half of a two-part character at its end', () => {
    const r = tekstPerFaqen('a'.repeat(159) + '😀', 160);
    const ult = r.charCodeAt(r.length - 1);
    expect(ult < 0xd800 || ult > 0xdbff).toBe(true);
  });
});

describe('urdhriPerSkenen: mendimet (the five thoughts)', () => {
  test('the five names and the lines under them come through cleaned', () => {
    const u = urdhriPerSkenen(mendimet({ emrat: { ...emratTeRregullt(), libri: { emri: '  Libri \n i   gjatë ', poshte: '\u000038%' } } }));
    expect(u).toEqual({
      k: 'mendimet',
      emrat: { ...emratTeRregullt(), libri: { emri: 'Libri i gjatë', poshte: '38%' } },
      lesho: 'Lësho për ta lexuar',
      mesimi: 'Rrëshqit lart kur do vendet.',
    });
  });

  test('a thought without a readable name gives no order at all (it would be a button nobody can read)', () => {
    for (const k of MENDIMET) {
      for (const emri of ['', '   ', '\u0000\u0001', undefined, null, 7]) {
        const e = emratTeRregullt();
        (e[k] as { emri: unknown }).emri = emri;
        expect(urdhriPerSkenen(mendimet({ emrat: e }))).toBeNull();
      }
    }
  });

  test('a missing thought (no entry for it at all) gives no order', () => {
    const e = emratTeRregullt() as Partial<Record<Mendimi, EmriIMendimit>>;
    delete e.thesari;
    expect(urdhriPerSkenen(mendimet({ emrat: e }))).toBeNull();
    expect(urdhriPerSkenen(mendimet({ emrat: undefined }))).toBeNull();
  });

  test('a missing line under a thought becomes an empty line, not a missing thought', () => {
    const e = emratTeRregullt();
    (e.rruga as { poshte?: string }).poshte = undefined;
    const u = urdhriPerSkenen(mendimet({ emrat: e })) as Extract<Urdhri, { k: 'mendimet' }>;
    expect(u.emrat.rruga).toEqual({ emri: 'Rruga', poshte: '' });
  });

  test('a long name is cut to 160 characters; the line for the book is cut too', () => {
    const e = emratTeRregullt();
    e.libri = { emri: 'x'.repeat(400), poshte: 'y'.repeat(400) };
    const u = urdhriPerSkenen(mendimet({ emrat: e })) as Extract<Urdhri, { k: 'mendimet' }>;
    expect(u.emrat.libri.emri).toHaveLength(160);
    expect(u.emrat.libri.poshte).toHaveLength(160);
  });

  test('the words that lead on are cleaned too, and a missing one is empty', () => {
    const u = urdhriPerSkenen(mendimet({ lesho: '  Lësho\u0000 ', mesimi: undefined })) as Extract<Urdhri, { k: 'mendimet' }>;
    expect(u.lesho).toBe('Lësho');
    expect(u.mesimi).toBe('');
  });
});

describe('urdhriPerSkenen: qielli (the one sentence in the sky)', () => {
  test('an empty sky is an order with no sentence', () => {
    expect(urdhriPerSkenen({ t: 'qielli', fjalia: null })).toEqual({ k: 'qielli', fjalia: null });
  });

  test('a sentence that is empty after cleaning shows no sentence at all', () => {
    expect(urdhriPerSkenen({ t: 'qielli', fjalia: fjalia({ teksti: '  \u0000\u2028 ' }) })).toEqual({ k: 'qielli', fjalia: null });
  });

  test('the sentence is kept, with its line, its place and its touch', () => {
    expect(urdhriPerSkenen({ t: 'qielli', fjalia: fjalia({ vendi: 'zemra', hapet: true }) })).toEqual({
      k: 'qielli',
      fjalia: { teksti: 'E mbarove «Libri».', poshte: 'Libri i radhës: «Tjetri»', vendi: 'zemra', hapet: true, etiketa: 'E mbarove' },
    });
  });

  test('a place that is not one of the four is dropped; the touch is true only for true', () => {
    const u = urdhriPerSkenen({ t: 'qielli', fjalia: fjalia({ vendi: 'rruga' as never, hapet: 'po' as never }) }) as Extract<Urdhri, { k: 'qielli' }>;
    expect(u.fjalia?.vendi).toBeNull();
    expect(u.fjalia?.hapet).toBe(false);
  });

  test('a sentence longer than the sky allows is cut (the app already cut it at a word; the bridge only makes sure)', () => {
    const u = urdhriPerSkenen({ t: 'qielli', fjalia: fjalia({ teksti: 'a'.repeat(500) }) }) as Extract<Urdhri, { k: 'qielli' }>;
    expect(u.fjalia!.teksti.length).toBeLessThanOrEqual(GJATESIA_MAKS_NE_QIELL + 4);
  });

  test('a long line and a long label are cut, not refused', () => {
    const u = urdhriPerSkenen({ t: 'qielli', fjalia: fjalia({ poshte: 'p'.repeat(900), etiketa: 'e'.repeat(900) }) }) as Extract<Urdhri, { k: 'qielli' }>;
    expect(u.fjalia!.poshte).toHaveLength(160);
    expect(u.fjalia!.etiketa).toHaveLength(400);
  });

  test('a sentence with markup-looking text keeps it as text', () => {
    const u = urdhriPerSkenen({ t: 'qielli', fjalia: fjalia({ teksti: '</script><b>x</b>' }) }) as Extract<Urdhri, { k: 'qielli' }>;
    expect(u.fjalia!.teksti).toBe('</script><b>x</b>');
  });
});

describe('urdhriPerSkenen: trupi (the four places of the body)', () => {
  test('a body with all four places gives the four places back, cleaned', () => {
    const u = urdhriPerSkenen(trupi({ zemra: { fjalite: ['Dua\u0000 ta\nlexoj'], numri: 1, poshte: '1 fjali te Zemra.', veprimi: 'Hapi te Thesari' } })) as Extract<Urdhri, { k: 'trupi' }>;
    expect(Object.keys(u.vendet).sort()).toEqual([...VENDET].sort());
    expect(u.vendet.zemra).toEqual({ fjalite: ['Dua ta lexoj'], numri: 1, poshte: '1 fjali te Zemra.', veprimi: 'Hapi te Thesari' });
  });

  test('a body with a missing place gives no order', () => {
    const m = trupi() as { vendet: Partial<Record<Vendi, VendiITrupit>> };
    delete m.vendet.duart;
    expect(urdhriPerSkenen(m as MesazhPerSkenen)).toBeNull();
    expect(urdhriPerSkenen({ t: 'trupi', vendet: undefined } as unknown as MesazhPerSkenen)).toBeNull();
  });

  test('more than four sentences: only the first four go, and the count stays the true count', () => {
    const nFjali = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
    const u = urdhriPerSkenen(trupi({ koka: { fjalite: nFjali, numri: 9, poshte: '9 fjali te Koka.' } })) as Extract<Urdhri, { k: 'trupi' }>;
    expect(u.vendet.koka.fjalite).toEqual(nFjali.slice(0, FJALI_NE_TRUP));
    expect(u.vendet.koka.numri).toBe(9);
  });

  test('a sentences list that is not a list is empty; a count that is not a finite number is 0 (NaN, Infinity, negative, text)', () => {
    const u = urdhriPerSkenen(trupi({ koka: { fjalite: 'nuk-eshte-liste' as never, numri: Number.NaN }, zemra: { numri: Number.POSITIVE_INFINITY }, barku: { numri: -3 }, duart: { numri: '5' as never } })) as Extract<Urdhri, { k: 'trupi' }>;
    expect(u.vendet.koka.fjalite).toEqual([]);
    expect(u.vendet.koka.numri).toBe(0);
    expect(u.vendet.zemra.numri).toBe(0);
    expect(u.vendet.barku.numri).toBe(0);
    expect(u.vendet.duart.numri).toBe(0);
  });

  test('a fraction in the count is rounded down, never up', () => {
    const u = urdhriPerSkenen(trupi({ koka: { numri: 2.9 } })) as Extract<Urdhri, { k: 'trupi' }>;
    expect(u.vendet.koka.numri).toBe(2);
  });

  test('a sentence that is empty after cleaning stays a slot, so the places keep their order', () => {
    const u = urdhriPerSkenen(trupi({ barku: { fjalite: ['\u0000', 'dytja'], numri: 2 } })) as Extract<Urdhri, { k: 'trupi' }>;
    expect(u.vendet.barku.fjalite).toEqual(['', 'dytja']);
  });
});

describe('urdhriPerSkenen: perpara (safe areas and whether the figure stands in front)', () => {
  test('a normal phone: the safe areas are whole points, the figure is in front when aktiv is true', () => {
    expect(urdhriPerSkenen({ t: 'perpara', aktiv: true, siper: 47.6, poshte: 34.2, shkalla: 1 })).toEqual({ k: 'perpara', aktiv: true, siper: 48, poshte: 34, shkalla: 1 });
  });

  test('only a true touch makes the figure active; anything else is not in front', () => {
    expect(urdhriPerSkenen({ t: 'perpara', aktiv: 'po' as never, siper: 0, poshte: 0, shkalla: 1 })).toEqual({ k: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
    expect(urdhriPerSkenen({ t: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 })).toMatchObject({ aktiv: false });
  });

  test('the text size has a floor and a ceiling, and anything that is not a number is the usual size', () => {
    const sh = (v: unknown) => urdhriPerSkenen({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: v as number });
    expect(sh(1.2)).toMatchObject({ shkalla: 1.2 });
    expect(sh(3)).toMatchObject({ shkalla: SHKALLA_MAKS });
    expect(sh(0.2)).toMatchObject({ shkalla: 0.85 });
    for (const v of [Number.NaN, Number.POSITIVE_INFINITY, undefined, '2']) expect(sh(v)).toMatchObject({ shkalla: 1 });
  });

  test('a negative safe area becomes 0, never a value above the screen', () => {
    expect(urdhriPerSkenen({ t: 'perpara', aktiv: true, siper: -12, poshte: -0.4, shkalla: 1 })).toMatchObject({ siper: 0, poshte: 0 });
  });

  test('a safe area that is NaN or infinite becomes 0', () => {
    for (const v of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(urdhriPerSkenen({ t: 'perpara', aktiv: true, siper: v, poshte: v, shkalla: 1 })).toMatchObject({ siper: 0, poshte: 0 });
    }
  });

  test('a safe area that is not a number at all becomes 0', () => {
    expect(urdhriPerSkenen({ t: 'perpara', aktiv: true, siper: '20' as never, poshte: undefined as never, shkalla: 1 })).toMatchObject({ siper: 0, poshte: 0 });
  });

  test('a huge safe area is capped at 200 points', () => {
    expect(urdhriPerSkenen({ t: 'perpara', aktiv: true, siper: 5000, poshte: 201, shkalla: 1 })).toMatchObject({ siper: 200, poshte: 200 });
  });
});

describe('urdhriPerSkenen: pusho (back)', () => {
  test('back is one order with no words in it', () => {
    expect(urdhriPerSkenen({ t: 'pusho' })).toEqual({ k: 'pusho' });
  });
});

describe('skriptPerNativ and zarfPerUeb (delivering an order)', () => {
  // Runs the injected script as the page would, with a fake page window, and returns what the bridge received.
  function merrNeFaqe(script: string): unknown {
    const got: unknown[] = [];
    const fake = { __ngjyhjaUra: { merr: (u: unknown) => got.push(u) } };
    // eslint-disable-next-line no-new-func
    new Function('window', script)(fake);
    return got[0];
  }

  test('a sentence with </script> in it cannot end the script: the text stays whole and the bridge gets it back', () => {
    const u: Urdhri = { k: 'qielli', fjalia: { teksti: 'a </script><script>alert(1)</script>', poshte: '', vendi: null, hapet: false, etiketa: '' } as FjaliaNeQiell };
    const s = skriptPerNativ(u);
    expect(s).not.toContain('</script');
    expect(merrNeFaqe(s)).toEqual(u);
  });

  test('U+2028 and U+2029 that reach the script as text are escaped, and the bridge still gets the same text', () => {
    const u: Urdhri = { k: 'qielli', fjalia: { teksti: 'para\u2028mes\u2029fund', poshte: '', vendi: null, hapet: false, etiketa: '' } as FjaliaNeQiell };
    const s = skriptPerNativ(u);
    expect(s).not.toContain('\u2028');
    expect(s).not.toContain('\u2029');
    expect(merrNeFaqe(s)).toEqual(u);
  });

  test('the script ends with true, as the native WebView asks, and never throws when the bridge is not there', () => {
    const s = skriptPerNativ({ k: 'pusho' });
    expect(s.endsWith('true;')).toBe(true);
    expect(() => new Function('window', s)({})).not.toThrow();
  });

  test('a mendimet order keeps its five names through the script', () => {
    const u = urdhriPerSkenen(mendimet()) as Urdhri;
    expect(merrNeFaqe(skriptPerNativ(u))).toEqual(u);
  });

  test('zarfPerUeb wraps the order for the web iframe, unchanged', () => {
    const u: Urdhri = { k: 'perpara', aktiv: true, siper: 20, poshte: 10, shkalla: 1 };
    expect(zarfPerUeb(u)).toEqual({ ngjyhjaUra: u });
  });
});
