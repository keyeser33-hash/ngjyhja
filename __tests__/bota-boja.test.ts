// What the figure's screen sends (src/bota/logjika.ts): the ink, the state and the event, and the keys that keep the same thing from going twice.
import { celesiIBojes, celesiIFigures, mesazhiIBojes, mesazhiIFigures, mesazhiINgjarjes } from '../src/bota/logjika';
import type { NgjarjaEFigures, PamjaEFigures } from '../src/kontrata/figura';

const pamja = (o: Partial<PamjaEFigures> = {}): PamjaEFigures => ({ pikat: ['koka', 'duart'], baza: 'qetesi', damare: 0, unaza: 0, ...o });

describe('the figure sent to the scene', () => {
  test('the ink is the list of drops, and its key tells another list or another order', () => {
    expect(mesazhiIBojes(pamja())).toEqual({ t: 'boja', pikat: ['koka', 'duart'] });
    expect(celesiIBojes(pamja())).toBe(celesiIBojes(pamja({ damare: 3 })));
    expect(celesiIBojes(pamja())).not.toBe(celesiIBojes(pamja({ pikat: ['koka'] })));
    expect(celesiIBojes(pamja())).not.toBe(celesiIBojes(pamja({ pikat: ['duart', 'koka'] })));
  });
  test('the state, the gold and the sound go together; the key tells changes', () => {
    const f = { ...pamja({ baza: 'pritje', damare: 1 }), tingulli: true };
    expect(mesazhiIFigures(f)).toEqual({ t: 'figura', baza: 'pritje', damare: 1, unaza: 0, tingulli: true });
    expect(celesiIFigures(f)).toBe(celesiIFigures({ ...f }));
    for (const n of [{ damare: 2 }, { baza: 'qetesi' as const }, { tingulli: false }]) expect(celesiIFigures(f)).not.toBe(celesiIFigures({ ...f, ...n }));
  });
  test('the event: ideas lift the figure in steam, a done action does not; the gold needs a drop that lays it', () => {
    const n = (o: Partial<NgjarjaEFigures>): NgjarjaEFigures => ({ castja: null, bien: [], frymezim: false, veprim: false, damarIRi: false, ...o });
    const pas = pamja();
    expect(mesazhiINgjarjes(n({ bien: [{ vendi: 'duart', mbetet: true }], veprim: true }), pas)).toEqual({ t: 'ngjarja', bien: [{ vendi: 'duart', mbetet: true }], avull: false, ari: false, castja: null, pas });
    expect(mesazhiINgjarjes(n({ bien: [{ vendi: 'koka', mbetet: true }], frymezim: true, damarIRi: true, castja: 'frymezim' }), pas)).toMatchObject({ avull: true, ari: true, castja: 'frymezim' });
    expect(mesazhiINgjarjes(n({ damarIRi: true, castja: 'kremtim' }), pas)).toMatchObject({ bien: [], ari: false, castja: 'kremtim' });
  });
});
