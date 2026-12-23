import { SEANCA_IDLE_MS } from '../src/lexuesi/logjika';
import { krijoEkraninZgjuar, type ModuliZgjuar } from '../src/lexuesi/zgjuar';

function telefoni() {
  const t = { ndezur: false, thirrjet: [] as string[] };
  const moduli: ModuliZgjuar = {
    activateKeepAwakeAsync: async (e?: string) => { t.thirrjet.push(`ndiz ${e}`); t.ndezur = true; },
    deactivateKeepAwake: async (e?: string) => { t.thirrjet.push(`fik ${e}`); t.ndezur = false; },
  };
  return { t, moduli };
}

describe('ekrani zgjuar gjatë leximit', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });
  const kalo = (ms: number) => jest.advanceTimersByTimeAsync(ms);

  test('on with the book, off after the five minutes of the session clock, on again at the next page', async () => {
    const { t, moduli } = telefoni();
    const e = krijoEkraninZgjuar(() => moduli);
    e.nis(); await kalo(0);
    expect(t.ndezur).toBe(true);
    await kalo(SEANCA_IDLE_MS - 1); expect(t.ndezur).toBe(true);
    await kalo(1); expect(t.ndezur).toBe(false);
    e.shenje(); await kalo(0); expect(t.ndezur).toBe(true);
  });

  test('every page gives five more minutes, and the phone is asked once', async () => {
    const { t, moduli } = telefoni();
    const e = krijoEkraninZgjuar(() => moduli);
    e.nis();
    for (let i = 0; i < 5; i++) { await kalo(SEANCA_IDLE_MS - 1000); e.shenje(); }
    await kalo(SEANCA_IDLE_MS - 1000);
    expect(t.ndezur).toBe(true);
    expect(t.thirrjet).toEqual(['ndiz ngjyhja-leximi']);
  });

  test('closing the book lets the screen go at once, and a late sign does not turn it on again', async () => {
    const { t, moduli } = telefoni();
    const e = krijoEkraninZgjuar(() => moduli);
    e.nis(); e.ndalo(); await kalo(0);
    expect(t.thirrjet).toEqual(['ndiz ngjyhja-leximi', 'fik ngjyhja-leximi']); // in this order, never the other way round
    e.shenje(); await kalo(SEANCA_IDLE_MS); expect(t.ndezur).toBe(false);
    expect(jest.getTimerCount()).toBe(0);
  });

  test('a build without the module, and a phone that refuses, only read on', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const pa = krijoEkraninZgjuar(() => null);
    pa.nis(); pa.ndalo(); await kalo(0);
    const jo = krijoEkraninZgjuar(() => ({ activateKeepAwakeAsync: () => Promise.reject(new Error('jo')), deactivateKeepAwake: () => { throw new Error('jo'); } }));
    jo.nis(); await kalo(0); jo.ndalo(); await kalo(0);
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
