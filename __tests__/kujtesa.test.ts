// Phase 7, the daily reminder: the pure logic (moments, texts, daylight-saving, sync) and the phone side against a fake expo-notifications.
// The files are taken by their full name so every jest project (ios, android, web, node) tests both twins.
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  DITE_KUJTESE_PERPARA, TEKSTET_E_KUJTESES, TITULLI_I_KUJTESES, type GjendjaEKujteses, type KujtesaDitore, type Preferencat,
} from '../src/kontrata/aplikacioni';
import type { Depo } from '../src/kontrata/depo';
import type { Seanca } from '../src/kontrata/modeli';
import { ditaVendore } from '../src/kontrata/ndihmese';
import { datatEKujtesave, identifikuesiPerDiten, sinkronizoKujtesen, tekstiPerDiten } from '../src/kujtesa/logjika';

const ndezur = (ora = 20, minuta = 0): Preferencat['kujtesa'] => ({ ndezur: true, ora: { ora, minuta } });
const dita = (d: Date) => ditaVendore(d);

describe('kujtesa: momentet', () => {
  test('the tests run in the owner\'s time zone (a UTC machine would hide local-time mistakes)', () => {
    expect(new Date(2026, 0, 1, 12).getTimezoneOffset()).toBe(-60);
    expect(new Date(2026, 6, 1, 12).getTimezoneOffset()).toBe(-120);
  });
  test('before the time: today and 13 more days, all at the chosen local time', () => {
    const d = datatEKujtesave(ndezur(20, 15), new Date(2026, 11, 6, 9, 0), false);
    expect(d).toHaveLength(DITE_KUJTESE_PERPARA);
    expect(dita(d[0])).toBe('2026-12-06');
    expect(dita(d[DITE_KUJTESE_PERPARA - 1])).toBe('2026-12-19');
    for (const x of d) { expect(x.getHours()).toBe(20); expect(x.getMinutes()).toBe(15); expect(x.getSeconds()).toBe(0); expect(x.getMilliseconds()).toBe(0); }
  });
  test('after the time, or exactly at it: today is skipped', () => {
    for (const tani of [new Date(2026, 11, 6, 20, 1), new Date(2026, 11, 6, 20, 0, 0, 0), new Date(2026, 11, 6, 23, 59)]) {
      const d = datatEKujtesave(ndezur(20, 0), tani, false);
      expect(d).toHaveLength(DITE_KUJTESE_PERPARA - 1);
      expect(dita(d[0])).toBe('2026-12-07');
    }
  });
  test('the goal of today reached: today is skipped even when the time is ahead; tomorrow is not', () => {
    const d = datatEKujtesave(ndezur(), new Date(2026, 11, 6, 9, 0), true);
    expect(dita(d[0])).toBe('2026-12-07');
    expect(d).toHaveLength(DITE_KUJTESE_PERPARA - 1);
  });
  test('switched off: nothing; never more than DITE_KUJTESE_PERPARA days ahead (rule 44)', () => {
    expect(datatEKujtesave({ ndezur: false, ora: { ora: 20, minuta: 0 } }, new Date(2026, 11, 6, 9), false)).toEqual([]);
    const d = datatEKujtesave(ndezur(), new Date(2026, 11, 6, 9), false);
    expect(d[d.length - 1].getTime() - new Date(2026, 11, 6, 9).getTime()).toBeLessThan(DITE_KUJTESE_PERPARA * 24 * 3600 * 1000);
  });
  test('a clock change does not move the time: spring forward and fall back keep 20:00 and one reminder per local day', () => {
    for (const fillimi of [new Date(2027, 2, 24, 9, 0), new Date(2027, 9, 27, 9, 0), new Date(2026, 2, 25, 9, 0), new Date(2026, 9, 24, 9, 0)]) {
      const d = datatEKujtesave(ndezur(20, 0), fillimi, false);
      expect(d).toHaveLength(DITE_KUJTESE_PERPARA);
      expect(d.every((x) => x.getHours() === 20 && x.getMinutes() === 0)).toBe(true);
      expect(new Set(d.map(dita)).size).toBe(DITE_KUJTESE_PERPARA);
      const ndryshimet = d.slice(1).map((x, i) => Math.round((x.getTime() - d[i].getTime()) / 60000));
      expect(ndryshimet.filter((m) => m !== 1440)).toHaveLength(1); // exactly one 23 or 25 hour day
      expect([1380, 1500]).toContain(ndryshimet.find((m) => m !== 1440));
    }
  });
  test('a time that does not exist on the day the clocks jump (02:30) still gives one reminder that day, and the next day is back at 02:30', () => {
    const d = datatEKujtesave(ndezur(2, 30), new Date(2027, 2, 26, 9), false); // 28 March 2027: 02:00 -> 03:00
    expect(d.map(dita)).toContain('2027-03-28');
    expect(new Set(d.map(dita)).size).toBe(d.length);
    const pas = d.find((x) => dita(x) === '2027-03-29')!;
    expect([pas.getHours(), pas.getMinutes()]).toEqual([2, 30]);
  });
  test('the local day, not UTC: 00:30 local on the 7th is the 7th', () => {
    const d = datatEKujtesave(ndezur(7, 0), new Date(2026, 11, 7, 0, 30), false);
    expect(dita(d[0])).toBe('2026-12-07');
  });
});

describe('kujtesa: tekstet', () => {
  test('every text is from the list; two days in a row never share one (400 days over two clock changes)', () => {
    const fillimi = new Date(2026, 8, 1, 20, 0);
    let para = '';
    for (let i = 0; i < 400; i++) {
      const t = tekstiPerDiten(new Date(fillimi.getFullYear(), fillimi.getMonth(), fillimi.getDate() + i, 20, 0));
      expect(TEKSTET_E_KUJTESES as readonly string[]).toContain(t);
      expect(t).not.toBe(para);
      para = t;
    }
  });
  test('the text depends only on the local day: the same day at any hour gives the same text', () => {
    expect(tekstiPerDiten(new Date(2026, 11, 6, 0, 1))).toBe(tekstiPerDiten(new Date(2026, 11, 6, 23, 59)));
  });
  test('all the texts are used, none is a reproach (no "mungon", "humbur", "harrove")', () => {
    const perdorur = new Set(Array.from({ length: 30 }, (_, i) => tekstiPerDiten(new Date(2026, 11, 1 + i))));
    expect(perdorur.size).toBe(TEKSTET_E_KUJTESES.length);
    for (const t of TEKSTET_E_KUJTESES) expect(t).not.toMatch(/mungon|humb|harro|vonë|nuk ke/i);
  });
  test('the identifier is per local day and starts with the prefix this app cancels', () => {
    expect(identifikuesiPerDiten(new Date(2026, 11, 6, 20))).toBe('kujtesa-2026-12-06');
  });
});

describe('kujtesa: sinkronizoKujtesen', () => {
  const seanca = (sekonda: number, mbaroi = '2026-12-06T09:00:00.000Z'): Seanca => ({ id: String(Math.random()), liberId: 'l', filloi: mbaroi, mbaroi, sekonda, ngaPerqind: 0, deriPerqind: 0.1, ide: 0 });
  function bej(o: { kujtesa?: Preferencat['kujtesa']; qellimi?: number; seancat?: Seanca[]; gabim?: 'preferencat' | 'qellimi' | 'seancat' } = {}) {
    const depo = {
      merrPreferencat: jest.fn(async () => { if (o.gabim === 'preferencat') throw new Error('prish'); return { kujtesa: o.kujtesa ?? ndezur(), hapatEPare: null, kopjaEFundit: null }; }),
      merrQellimin: jest.fn(async () => { if (o.gabim === 'qellimi') throw new Error('prish'); return o.qellimi ?? 20; }),
      listoSeancat: jest.fn(async () => { if (o.gabim === 'seancat') throw new Error('prish'); return o.seancat ?? []; }),
    };
    const k = {
      gjendja: jest.fn(async (): Promise<GjendjaEKujteses> => 'ok'),
      kerkoLeje: jest.fn(async (): Promise<GjendjaEKujteses> => 'ok'),
      planifiko: jest.fn(async (_k: Preferencat['kujtesa'], _t: Date, _s: boolean): Promise<GjendjaEKujteses> => 'ok'),
    };
    return { depo: depo as unknown as Depo, k: k as KujtesaDitore & typeof k, mock: depo };
  }
  const tani = new Date(2026, 11, 6, 9, 30);

  test('reads the preferences and plans with them; sessions are read from the start of the local day', async () => {
    const { depo, k, mock } = bej({ kujtesa: ndezur(19, 45) });
    expect(await sinkronizoKujtesen(depo, k, tani)).toBe('ok');
    expect(k.planifiko).toHaveBeenCalledWith(ndezur(19, 45), tani, false);
    expect(mock.listoSeancat).toHaveBeenCalledWith(new Date(2026, 11, 6, 0, 0, 0, 0).toISOString());
    expect(k.kerkoLeje).not.toHaveBeenCalled();
  });
  test('the goal in minutes: reached exactly or passed is true; one second short is false (the sessions of several books add up)', async () => {
    for (const [seancat, pritet] of [[[seanca(1200)], true], [[seanca(1199)], false], [[seanca(600), seanca(600)], true], [[seanca(900), seanca(299)], false], [[], false]] as const) {
      const { depo, k } = bej({ qellimi: 20, seancat: [...seancat] });
      await sinkronizoKujtesen(depo, k, tani);
      expect(k.planifiko.mock.calls[0][2]).toBe(pritet);
    }
    const { depo, k } = bej({ qellimi: 10, seancat: [seanca(600)] });
    await sinkronizoKujtesen(depo, k, tani);
    expect(k.planifiko.mock.calls[0][2]).toBe(true);
  });
  test('a store that cannot be read: this app\'s reminders are cancelled (planned as switched off) and the permission state is returned; never a throw', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    for (const gabim of ['preferencat', 'qellimi', 'seancat'] as const) {
      const { depo, k } = bej({ gabim });
      k.planifiko.mockResolvedValueOnce('pa-leje');
      expect(await sinkronizoKujtesen(depo, k, tani)).toBe('pa-leje');
      expect(k.planifiko).toHaveBeenCalledTimes(1);
      expect(k.planifiko.mock.calls[0][0].ndezur).toBe(false);
    }
    const { depo: d1, k: k1 } = bej({ gabim: 'preferencat' });
    k1.planifiko.mockRejectedValueOnce(new Error('prish'));
    k1.gjendja.mockResolvedValueOnce('pa-pyetur');
    expect(await sinkronizoKujtesen(d1, k1, tani)).toBe('pa-pyetur');
    const { depo, k } = bej();
    k.planifiko.mockRejectedValueOnce(new Error('prish'));
    expect(await sinkronizoKujtesen(depo, k, tani)).toBe('ok');
    const { depo: d2, k: k2 } = bej({ gabim: 'preferencat' });
    k2.planifiko.mockRejectedValueOnce(new Error('edhe ky'));
    k2.gjendja.mockRejectedValueOnce(new Error('edhe ky'));
    expect(await sinkronizoKujtesen(d2, k2, tani)).toBe('gabim');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
  test('two quick syncs: the second reads the store only after the first has planned, so the newest preferences are planned last', async () => {
    let ndezurTani = true;
    const ngjarjet: string[] = [];
    const depo = {
      merrPreferencat: jest.fn(async () => { const v = ndezurTani; ngjarjet.push(`lexo:${v}`); await new Promise((z) => setTimeout(z, 5)); return { kujtesa: { ndezur: v, ora: { ora: 20, minuta: 0 } }, hapatEPare: null, kopjaEFundit: null }; }),
      merrQellimin: async () => 20, listoSeancat: async () => [],
    } as unknown as Depo;
    const k = {
      gjendja: async () => 'ok', kerkoLeje: async () => 'ok',
      planifiko: jest.fn(async (p: Preferencat['kujtesa']) => { await new Promise((z) => setTimeout(z, 20)); ngjarjet.push(`planifiko:${p.ndezur}`); return 'ok'; }),
    } as unknown as KujtesaDitore;
    const e1 = sinkronizoKujtesen(depo, k, tani);
    while (ngjarjet.length === 0) await new Promise((z) => setTimeout(z, 1)); // the first sync has read "on"
    ndezurTani = false; // the person switches it off while the first sync is still running
    const e2 = sinkronizoKujtesen(depo, k, tani);
    await Promise.all([e1, e2]);
    expect(ngjarjet).toEqual(['lexo:true', 'planifiko:true', 'lexo:false', 'planifiko:false']);
  });
});

// ---- the phone side, with a fake expo-notifications
const mockN = {
  setNotificationHandler: jest.fn((_h: unknown) => undefined),
  setNotificationChannelAsync: jest.fn(async (_i: string, _c: unknown) => null),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(async (_i: string) => undefined),
  scheduleNotificationAsync: jest.fn(async (_r: unknown) => 'id'),
  getPresentedNotificationsAsync: jest.fn(async (): Promise<unknown[]> => []),
  dismissNotificationAsync: jest.fn(async (_i: string) => undefined),
  AndroidImportance: { DEFAULT: 5 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
};
jest.mock('expo-notifications', () => mockN);

/* eslint-disable @typescript-eslint/no-require-imports */
const native = () => require('../src/kujtesa/index.ts') as typeof import('../src/kujtesa/index');
const uebi = () => require('../src/kujtesa/index.web.ts') as typeof import('../src/kujtesa/index.web');
/* eslint-enable @typescript-eslint/no-require-imports */
const lejuar = { granted: true, status: 'granted', canAskAgain: true, expires: 'never' };
const refuzuar = { granted: false, status: 'denied', canAskAgain: false, expires: 'never' };
const paPyetur = { granted: false, status: 'undetermined', canAskAgain: true, expires: 'never' };
const nePune = (id: string) => ({ identifier: id, content: {}, trigger: null });

describe.each(['android', 'ios'] as const)('kujtesa e telefonit (%s)', (sistemi) => {
  let k: KujtesaDitore;
  const tani = new Date(2026, 11, 6, 9, 0);
  const asnjeKerkese = () => expect(mockN.requestPermissionsAsync).not.toHaveBeenCalled();
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules(); // the handler is set once per loaded module
    mockN.getPermissionsAsync.mockResolvedValue(lejuar);
    mockN.requestPermissionsAsync.mockResolvedValue(lejuar);
    mockN.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    k = native().krijoKujtesenMe(sistemi);
  });

  test('a reminder that arrives while the app is open shows nothing', async () => {
    expect(mockN.setNotificationHandler).toHaveBeenCalledTimes(1);
    const mbajtesi = mockN.setNotificationHandler.mock.calls[0][0] as { handleNotification: () => Promise<Record<string, boolean>> };
    expect(await mbajtesi.handleNotification()).toEqual({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false });
  });

  test('gjendja reads the permission and never asks', async () => {
    expect(await k.gjendja()).toBe('ok');
    mockN.getPermissionsAsync.mockResolvedValue(refuzuar);
    expect(await k.gjendja()).toBe('pa-leje');
    mockN.getPermissionsAsync.mockResolvedValue({ ...refuzuar, ios: { status: 3 } }); // provisional: delivered quietly, allowed
    expect(await k.gjendja()).toBe('ok');
    mockN.getPermissionsAsync.mockResolvedValue({ ...refuzuar, ios: { status: 4 } }); // ephemeral: allowed
    expect(await k.gjendja()).toBe('ok');
    mockN.getPermissionsAsync.mockResolvedValue(paPyetur); // never asked: the switch will ask, nothing is warned about
    expect(await k.gjendja()).toBe('pa-pyetur');
    mockN.getPermissionsAsync.mockResolvedValue({ granted: false, status: 'denied', canAskAgain: true, expires: 'never' }); // Android: one more ask allowed
    expect(await k.gjendja()).toBe('pa-pyetur');
    asnjeKerkese();
  });

  test('kerkoLeje asks the phone; on Android the channel exists first; the answer is a state', async () => {
    expect(await k.kerkoLeje()).toBe('ok');
    expect(mockN.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockN.requestPermissionsAsync).toHaveBeenCalledWith({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
    if (sistemi === 'android') {
      expect(mockN.setNotificationChannelAsync).toHaveBeenCalledWith('kujtesa', { name: 'Kujtesa ditore', importance: 5 });
      expect(mockN.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(mockN.requestPermissionsAsync.mock.invocationCallOrder[0]);
    } else expect(mockN.setNotificationChannelAsync).not.toHaveBeenCalled();
    mockN.requestPermissionsAsync.mockResolvedValue(refuzuar);
    expect(await k.kerkoLeje()).toBe('pa-leje');
    mockN.requestPermissionsAsync.mockResolvedValue({ ...paPyetur, status: 'denied' }); // asked just now and not granted: a refusal, never "not asked"
    expect(await k.kerkoLeje()).toBe('pa-leje');
  });

  test('planifiko when the phone was never asked plans nothing, cancels the old ones, says pa-pyetur and never asks', async () => {
    mockN.getPermissionsAsync.mockResolvedValue(paPyetur);
    mockN.getAllScheduledNotificationsAsync.mockResolvedValue([nePune('kujtesa-2026-12-07')]);
    expect(await k.planifiko(ndezur(), tani, false)).toBe('pa-pyetur');
    expect(mockN.cancelScheduledNotificationAsync).toHaveBeenCalledWith('kujtesa-2026-12-07');
    expect(mockN.scheduleNotificationAsync).not.toHaveBeenCalled();
    asnjeKerkese();
  });

  test('kerkoLeje and planifiko run one after another: a planifiko(off) called after a slow planifiko(on) finishes last and leaves nothing planned', async () => {
    const planifikuar = new Set<string>();
    mockN.scheduleNotificationAsync.mockImplementation(async (r: unknown) => { await new Promise((z) => setTimeout(z, 2)); planifikuar.add((r as { identifier: string }).identifier); return 'id'; });
    mockN.getAllScheduledNotificationsAsync.mockImplementation(async () => [...planifikuar].map(nePune));
    mockN.cancelScheduledNotificationAsync.mockImplementation(async (i: string) => { planifikuar.delete(i); });
    const para = k.planifiko(ndezur(), tani, false);
    const pas = k.planifiko({ ndezur: false, ora: { ora: 20, minuta: 0 } }, tani, false);
    const leje = k.kerkoLeje();
    await Promise.all([para, pas, leje]);
    expect(planifikuar.size).toBe(0);
    // the asking came after both plans
    expect(mockN.requestPermissionsAsync.mock.invocationCallOrder[0]).toBeGreaterThan(mockN.cancelScheduledNotificationAsync.mock.invocationCallOrder.at(-1)!);
    mockN.scheduleNotificationAsync.mockImplementation(async () => 'id');
  });

  test('planifiko: cancels only this app\'s reminders that are not wanted any more, then plans one DATE notification per day with the channel, title and a text', async () => {
    mockN.getAllScheduledNotificationsAsync.mockResolvedValue([nePune('kujtesa-2026-12-05'), nePune('nje-tjeter'), nePune('kujtesa-2026-12-06')]);
    expect(await k.planifiko(ndezur(20, 0), tani, false)).toBe('ok');
    expect(mockN.cancelScheduledNotificationAsync.mock.calls.map((c) => c[0] as string).sort()).toEqual(['kujtesa-2026-12-05']); // the 6th is planned again under its own name, never cancelled first
    const thirrjet = mockN.scheduleNotificationAsync.mock.calls.map((c) => c[0] as unknown as { identifier: string; content: { title: string; body: string }; trigger: { type: string; date: Date; channelId: string } });
    expect(thirrjet).toHaveLength(DITE_KUJTESE_PERPARA);
    expect(thirrjet.map((t) => t.identifier)).toEqual(Array.from({ length: DITE_KUJTESE_PERPARA }, (_, i) => identifikuesiPerDiten(new Date(2026, 11, 6 + i))));
    for (const t of thirrjet) {
      expect(t.content.title).toBe(TITULLI_I_KUJTESES);
      expect(TEKSTET_E_KUJTESES as readonly string[]).toContain(t.content.body);
      expect(t.trigger).toEqual({ type: 'date', date: expect.any(Date), channelId: 'kujtesa' });
      expect(t.trigger.date.getHours()).toBe(20);
    }
    expect(thirrjet[0].content.body).not.toBe(thirrjet[1].content.body);
    asnjeKerkese();
  });

  test('planifiko with the goal reached skips today; the time passed skips today', async () => {
    await k.planifiko(ndezur(20, 0), tani, true);
    expect(mockN.scheduleNotificationAsync).toHaveBeenCalledTimes(DITE_KUJTESE_PERPARA - 1);
    mockN.scheduleNotificationAsync.mockClear();
    await k.planifiko(ndezur(8, 0), tani, false);
    expect(mockN.scheduleNotificationAsync).toHaveBeenCalledTimes(DITE_KUJTESE_PERPARA - 1);
  });

  test('planifiko switched off cancels this app\'s reminders and plans nothing', async () => {
    mockN.getAllScheduledNotificationsAsync.mockResolvedValue([nePune('kujtesa-2026-12-07')]);
    expect(await k.planifiko({ ndezur: false, ora: { ora: 20, minuta: 0 } }, tani, false)).toBe('ok');
    expect(mockN.cancelScheduledNotificationAsync).toHaveBeenCalledWith('kujtesa-2026-12-07');
    expect(mockN.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  test('planifiko without permission plans nothing, says pa-leje and never asks', async () => {
    mockN.getPermissionsAsync.mockResolvedValue(refuzuar);
    mockN.getAllScheduledNotificationsAsync.mockResolvedValue([nePune('kujtesa-2026-12-07')]);
    expect(await k.planifiko(ndezur(), tani, false)).toBe('pa-leje');
    expect(mockN.cancelScheduledNotificationAsync).toHaveBeenCalledWith('kujtesa-2026-12-07');
    expect(mockN.scheduleNotificationAsync).not.toHaveBeenCalled();
    asnjeKerkese();
  });

  test('every method resolves when the module fails: the error becomes `gabim` (not pa-mbeshtetje) and is logged; the chain goes on', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockN.getPermissionsAsync.mockRejectedValue(new Error('prish'));
    expect(await k.gjendja()).toBe('gabim');
    expect(await k.planifiko(ndezur(), tani, false)).toBe('gabim');
    mockN.requestPermissionsAsync.mockRejectedValue(new Error('prish'));
    expect(await k.kerkoLeje()).toBe('gabim');
    mockN.getPermissionsAsync.mockResolvedValue(lejuar);
    mockN.scheduleNotificationAsync.mockRejectedValueOnce(new Error('prish'));
    expect(await k.planifiko(ndezur(), tani, false)).toBe('gabim');
    expect(await k.planifiko(ndezur(), tani, false)).toBe('ok');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('kujtesa: pa modul amtar dhe në ueb', () => {
  test('a build without the native module: pa-mbeshtetje, no throw, the app is not stopped at import', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.resetModules();
    jest.doMock('expo-notifications', () => { throw new Error('modul amtar mungon'); });
    try {
      const m = require('../src/kujtesa/index.ts') as typeof import('../src/kujtesa/index');
      const k = m.krijoKujtesen();
      expect(await k.gjendja()).toBe('pa-mbeshtetje');
      expect(await k.kerkoLeje()).toBe('pa-mbeshtetje');
      expect(await k.planifiko(ndezur(), new Date(), false)).toBe('pa-mbeshtetje');
    } finally { jest.resetModules(); jest.doMock('expo-notifications', () => mockN); }
    warn.mockRestore();
  });
  test('the web twin says pa-mbeshtetje everywhere, and its source does not mention expo-notifications', async () => {
    const k = uebi().krijoKujtesen();
    expect(await k.gjendja()).toBe('pa-mbeshtetje');
    expect(await k.kerkoLeje()).toBe('pa-mbeshtetje');
    expect(await k.planifiko(ndezur(), new Date(), false)).toBe('pa-mbeshtetje');
    expect(readFileSync(join(__dirname, '..', 'src', 'kujtesa', 'index.web.ts'), 'utf8')).not.toMatch(/expo-notifications|react-native/);
  });
  test('the web twin still has sinkronizoKujtesen: it reads the store and gets pa-mbeshtetje', async () => {
    const depo = { merrPreferencat: async () => ({ kujtesa: ndezur(), hapatEPare: null, kopjaEFundit: null }), merrQellimin: async () => 20, listoSeancat: async () => [] } as unknown as Depo;
    expect(await uebi().sinkronizoKujtesen(depo, uebi().krijoKujtesen(), new Date())).toBe('pa-mbeshtetje');
  });
  test('krijoKujtesen takes the system from react-native: the channel is made on Android only', async () => {
    jest.resetModules();
    jest.clearAllMocks();
    mockN.requestPermissionsAsync.mockResolvedValue(lejuar);
    const { Platform } = require('react-native') as { Platform?: { OS: string } };
    await native().krijoKujtesen().kerkoLeje();
    expect(mockN.setNotificationChannelAsync).toHaveBeenCalledTimes(Platform?.OS === 'android' ? 1 : 0);
  });
});
