// Pure logic of the daily reminder (phase 7): which moments, which text, and the sync that reads the store. No notification module here.
import type { Depo } from '../kontrata/depo';
import {
  DITE_KUJTESE_PERPARA, PREFERENCAT_BAZE, TEKSTET_E_KUJTESES, type GjendjaEKujteses, type KujtesaDitore, type Preferencat,
} from '../kontrata/aplikacioni';
import { ditaVendore, sekondatSipasDites } from '../kontrata/ndihmese';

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

interface SinkronizimNePritje { depo: Depo; tani: Date; premtimi: Promise<GjendjaEKujteses>; }
const radhaPerKujtesen = new WeakMap<KujtesaDitore, { fundi: Promise<unknown>; nePritje: SinkronizimNePritje | null }>();

/** Reads the preferences, the goal and today's sessions, then asks `k` to plan. Never throws.
 *  Syncs for the same `k` run one after another and each reads the store only when its turn comes, so two quick syncs end with the newest
 *  preferences applied (a sync that read "on" can never plan after a newer one that read "off"). At most one waits behind the one that runs: a
 *  newer call takes its place, and both callers get its answer. When the store cannot be read, this app's reminders are cancelled (planned as
 *  switched off) rather than left to fire from old settings, and the permission state is returned. */
export function sinkronizoKujtesen(depo: Depo, k: KujtesaDitore, tani: Date): Promise<GjendjaEKujteses> {
  let r = radhaPerKujtesen.get(k);
  if (!r) radhaPerKujtesen.set(k, r = { fundi: Promise.resolve(), nePritje: null });
  if (r.nePritje) { r.nePritje.depo = depo; r.nePritje.tani = tani; return r.nePritje.premtimi; }
  const radha = r, ky = { depo, tani } as SinkronizimNePritje;
  ky.premtimi = radha.fundi.then(() => { radha.nePritje = null; return sinkronizo(ky.depo, k, ky.tani); });
  radha.nePritje = ky; radha.fundi = ky.premtimi;
  return ky.premtimi;
}

async function sinkronizo(depo: Depo, k: KujtesaDitore, tani: Date): Promise<GjendjaEKujteses> {
  let p: Preferencat; let sotMjafton: boolean;
  try {
    p = await depo.merrPreferencat();
    const fillimiIDites = new Date(tani.getFullYear(), tani.getMonth(), tani.getDate()).toISOString();
    const [qellimi, seancat] = await Promise.all([depo.merrQellimin(), depo.listoSeancat(fillimiIDites)]);
    // Only today's part of a session that began before midnight, as Sot counts it (rule 202).
    sotMjafton = (sekondatSipasDites(seancat)[ditaVendore(tani)] ?? 0) >= qellimi * 60;
  } catch (e) {
    console.warn('Kujtesa nuk u sinkronizua: rafti nuk u lexua, kujtesat e planifikuara hiqen', e);
    try { return await k.planifiko({ ...PREFERENCAT_BAZE.kujtesa, ndezur: false }, tani, false); }
    catch { /* fall through to the permission state */ }
    try { return await k.gjendja(); } catch { return 'gabim'; }
  }
  try { return await k.planifiko(p.kujtesa, tani, sotMjafton); }
  catch (e) {
    console.warn('Kujtesa nuk u planifikua', e);
    try { return await k.gjendja(); } catch { return 'gabim'; }
  }
}
