// Version 1.21.0, the daily reminder: today's part of a session over midnight, one sync waiting at the most, days that are never cancelled before they
// are planned again, and the reminder of an earlier day that goes away once the person is in the app.
import { DITE_KUJTESE_PERPARA, type GjendjaEKujteses, type KujtesaDitore, type Preferencat } from '../src/kontrata/aplikacioni';
import type { Depo } from '../src/kontrata/depo';
import { datatEKujtesave, identifikuesiPerDiten, sinkronizoKujtesen } from '../src/kujtesa/logjika';

const ndezur: Preferencat['kujtesa'] = { ndezur: true, ora: { ora: 20, minuta: 0 } };
const fikur: Preferencat['kujtesa'] = { ...ndezur, ndezur: false };
const tani = new Date(2026, 11, 6, 9, 0);

describe('sinkronizoKujtesen', () => {
  const depoMe = (qellimi: number, seancat: object[] = []) => {
    const lexo = jest.fn(async () => ({ kujtesa: ndezur }));
    return { depo: { merrPreferencat: lexo, merrQellimin: async () => qellimi, listoSeancat: async () => seancat } as unknown as Depo, lexo };
  };
  const kujtesaMe = (planifiko: (...a: Parameters<KujtesaDitore['planifiko']>) => Promise<GjendjaEKujteses>) => ({ gjendja: async () => 'ok', kerkoLeje: async () => 'ok', planifiko: jest.fn(planifiko) }) as unknown as KujtesaDitore & { planifiko: jest.Mock };

  test('reading from 23:40 to 00:20 gives the new day only its own twenty minutes (rule 202)', async () => {
    const seanca = { id: 's', liberId: 'l', filloi: new Date(2026, 11, 5, 23, 40).toISOString(), mbaroi: new Date(2026, 11, 6, 0, 20).toISOString(), sekonda: 2400, ngaPerqind: 0, deriPerqind: 0.1, ide: 0 };
    for (const [qellimi, mjafton] of [[30, false], [20, true]] as const) {
      const k = kujtesaMe(async () => 'ok');
      await sinkronizoKujtesen(depoMe(qellimi, [seanca]).depo, k, tani);
      expect(k.planifiko).toHaveBeenCalledWith(ndezur, tani, mjafton);
    }
  });
  test('while one sync runs, any number of others make one more, with the newest moment; all of them get an answer', async () => {
    let liro!: () => void;
    const mban = new Promise<void>((z) => { liro = z; });
    const { depo, lexo } = depoMe(20), k = kujtesaMe(async () => { await mban; return 'ok'; });
    const pari = sinkronizoKujtesen(depo, k, tani);
    while (k.planifiko.mock.calls.length === 0) await new Promise((z) => setTimeout(z, 1));
    const teTjerat = [10, 11, 12].map((ora) => sinkronizoKujtesen(depo, k, new Date(2026, 11, 6, ora)));
    liro();
    expect(await Promise.all([pari, ...teTjerat])).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(k.planifiko.mock.calls.map((c) => (c[1] as Date).getHours())).toEqual([9, 12]);
    expect(lexo).toHaveBeenCalledTimes(2);
    await sinkronizoKujtesen(depo, k, tani); // and the queue goes on after that
    expect(k.planifiko).toHaveBeenCalledTimes(3);
  });
});

// ---- the phone side, over a stand-in that keeps what is planned and what is shown
const mockGjendja = { planifikuar: new Set<string>(), shfaqur: new Set<string>(), leje: true, deshtonTek: null as number | null, thirrje: [] as string[] };
jest.mock('expo-notifications', () => ({
  setNotificationHandler: () => undefined, setNotificationChannelAsync: async () => null, AndroidImportance: { DEFAULT: 5 }, SchedulableTriggerInputTypes: { DATE: 'date' },
  getPermissionsAsync: async () => ({ granted: mockGjendja.leje, status: mockGjendja.leje ? 'granted' : 'denied', canAskAgain: false }),
  getAllScheduledNotificationsAsync: async () => [...mockGjendja.planifikuar].map((identifier) => ({ identifier })),
  cancelScheduledNotificationAsync: async (i: string) => { mockGjendja.thirrje.push(`hiq ${i}`); mockGjendja.planifikuar.delete(i); },
  scheduleNotificationAsync: async (r: { identifier: string }) => {
    if (mockGjendja.deshtonTek !== null && mockGjendja.deshtonTek-- === 0) throw new Error('u ndal');
    mockGjendja.thirrje.push(`vendos ${r.identifier}`); mockGjendja.planifikuar.add(r.identifier);
  },
  getPresentedNotificationsAsync: async () => [...mockGjendja.shfaqur].map((identifier) => ({ request: { identifier }, date: 0 })),
  dismissNotificationAsync: async (i: string) => { if (i.endsWith('prish')) throw new Error('prish'); mockGjendja.shfaqur.delete(i); },
}));

describe.each(['android', 'ios'])('kujtesa e telefonit (%s)', (sistemi) => {
  const ditet = datatEKujtesave(ndezur, tani, false).map(identifikuesiPerDiten);
  let k: KujtesaDitore;
  beforeEach(() => {
    Object.assign(mockGjendja, { planifikuar: new Set(ditet), shfaqur: new Set(), leje: true, deshtonTek: null, thirrje: [] });
    k = (require('../src/kujtesa/index.ts') as typeof import('../src/kujtesa/index')).krijoKujtesenMe(sistemi);
  });
  afterEach(() => { jest.restoreAllMocks(); });

  test('the same days again: none is cancelled, each is planned once more', async () => {
    expect(await k.planifiko(ndezur, tani, false)).toBe('ok');
    expect(mockGjendja.thirrje).toEqual(ditet.map((d) => `vendos ${d}`));
  });
  test('stopped halfway, the reminders that were there are still there', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockGjendja.deshtonTek = 3;
    expect(await k.planifiko(ndezur, tani, false)).toBe('gabim');
    expect(mockGjendja.planifikuar.size).toBe(DITE_KUJTESE_PERPARA);
  });
  test('the goal of today reached, switched off, or not allowed any more: only what is wanted stays', async () => {
    await k.planifiko(ndezur, tani, true);
    expect([...mockGjendja.planifikuar]).toEqual(ditet.slice(1));
    mockGjendja.planifikuar.add('tjeter');
    mockGjendja.leje = false;
    expect(await k.planifiko(ndezur, tani, false)).toBe('pa-leje');
    expect([...mockGjendja.planifikuar]).toEqual(['tjeter']);
    mockGjendja.planifikuar.add(ditet[3]);
    await k.planifiko(fikur, tani, false);
    expect([...mockGjendja.planifikuar]).toEqual(['tjeter']);
  });
  test('a reminder still shown by the phone goes away, other notifications stay', async () => {
    mockGjendja.shfaqur = new Set(['kujtesa-2026-12-04', 'tjeter', 'kujtesa-2026-12-05']);
    await k.planifiko(ndezur, tani, false);
    expect([...mockGjendja.shfaqur]).toEqual(['tjeter']);
    mockGjendja.shfaqur.add('kujtesa-2026-12-06');
    await k.planifiko(fikur, tani, false);
    expect([...mockGjendja.shfaqur]).toEqual(['tjeter']);
  });
  test('when it cannot be taken away, the days are planned all the same', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockGjendja.shfaqur = new Set(['kujtesa-prish']);
    mockGjendja.planifikuar.clear();
    expect(await k.planifiko(ndezur, tani, false)).toBe('ok');
    expect(mockGjendja.planifikuar.size).toBe(DITE_KUJTESE_PERPARA);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
