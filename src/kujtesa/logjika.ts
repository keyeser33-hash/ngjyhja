// Pure logic of the daily reminder (phase 7): which moments, which text, and the sync that reads the store. No notification module here.
import type { Depo } from '../kontrata/depo';
import {
  DITE_KUJTESE_PERPARA, TEKSTET_E_KUJTESES, type GjendjaEKujteses, type KujtesaDitore, type Preferencat,
} from '../kontrata/aplikacioni';
import { ditaVendore } from '../kontrata/ndihmese';

/** Identifiers of this app's planned reminders start with this; only these are ever cancelled. */
export const PARAPREFIKSI_I_KUJTESES = 'kujtesa-';
export const KANALI_I_KUJTESES = 'kujtesa';
export const EMRI_I_KANALIT = 'Kujtesa ditore';

/** The moments to remind at: one a day for DITE_KUJTESE_PERPARA local days counting today, at the chosen local time. Today is left out when its
 *  time has passed or `sotMjafton`. Each moment is built from the local year, month, day and the chosen hour and minute, never by adding 24
 *  hours, so a clock change cannot move it (a time that does not exist that day, like 02:30 when the clocks jump, lands just after the gap). */
export function datatEKujtesave(k: Preferencat['kujtesa'], tani: Date, sotMjafton: boolean): Date[] {
  if (!k.ndezur) return [];
  const dalje: Date[] = [];
  for (let i = 0; i < DITE_KUJTESE_PERPARA; i++) {
    const data = new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() + i, k.ora.ora, k.ora.minuta, 0, 0);
    if (i === 0 && (sotMjafton || data.getTime() <= tani.getTime())) continue;
    dalje.push(data);
  }
  return dalje;
}

/** The text for a day: it steps through the list by calendar day (local year, month and day), so two days in a row never share one. */
export function tekstiPerDiten(data: Date): string {
  const dita = Math.floor(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()) / 86_400_000);
  return TEKSTET_E_KUJTESES[((dita % TEKSTET_E_KUJTESES.length) + TEKSTET_E_KUJTESES.length) % TEKSTET_E_KUJTESES.length];
}

/** "kujtesa-2026-12-06": one planned reminder per local day. */
export function identifikuesiPerDiten(data: Date): string { return `${PARAPREFIKSI_I_KUJTESES}${ditaVendore(data)}`; }

/** Reads the preferences, the goal and today's sessions, then asks `k` to plan. Never throws: a failure is logged and the permission state is
 *  returned when it can be read. */
export async function sinkronizoKujtesen(depo: Depo, k: KujtesaDitore, tani: Date): Promise<GjendjaEKujteses> {
  try {
    const p = await depo.merrPreferencat();
    const fillimiIDites = new Date(tani.getFullYear(), tani.getMonth(), tani.getDate()).toISOString();
    const [qellimi, seancat] = await Promise.all([depo.merrQellimin(), depo.listoSeancat(fillimiIDites)]);
    const sekonda = seancat.reduce((s, x) => s + (Number.isFinite(x.sekonda) ? x.sekonda : 0), 0);
    return await k.planifiko(p.kujtesa, tani, sekonda >= qellimi * 60);
  } catch (e) {
    console.warn('Kujtesa nuk u sinkronizua', e);
    try { return await k.gjendja(); } catch { return 'pa-mbeshtetje'; }
  }
}
