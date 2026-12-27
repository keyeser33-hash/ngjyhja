// Contract: phase 7, ready for daily use. Owner: orchestrator. The app's own preferences (kept per device, apart from the reading look),
// the first-steps flag and the daily reminder.
import type { Kur } from './modeli';
import type { FiguraEPare } from './figura';
import type { PamjaEZgjedhur } from './pamjaEZgjedhur';
import type { Porcioni } from './porcioni';

/** Must equal `version` in app.json and package.json (a test checks it). Shown under Cilësimet → Rreth. */
export const VERSIONI_I_APLIKACIONIT = '1.23.0';

/** A local time of day on the phone. `ora` 0..23, `minuta` 0..59. */
export interface OraEKujteses { ora: number; minuta: number; }
export const ORA_BAZE_E_KUJTESES: OraEKujteses = { ora: 20, minuta: 0 };
/** The settings screen moves the time in steps of this many minutes (it wraps around midnight). */
export const HAPI_I_ORES_MINUTA = 15;

/** Preferences of the app (not of the reading page). `hapatEPare`: when the first steps were finished or skipped; null = never.
 *  `kopjaEFundit`: when the last backup file was made; null = never.
 *  Phase 8: `tingulli`: the figure's sound (off until the user turns it on); `dridhjet`: a light vibration when catching a sentence
 *  and when the figure celebrates a finished book (on); `figura`: what the figure last showed, null = never (figura.ts).
 *  1.8.0: `kapjaUMesua`: when the first sentence was caught, or the advice about it closed (rule 119); absent = the reader still shows it.
 *  1.9.0: `hapatPresin`: the first steps belong to this reader and were not seen yet (a book from another app may stand before them, rule 123).
 *  Without it a shelf with books means an older build, whose reader needs no first steps.
 *  1.10.0: `kopjaMeVone`: when the line in Thesari about a copy was closed (rule 128); `porcioni`: today's portion of the review (rule 134).
 *  1.11.0: `pamja`: the material and the light of the figure chosen by hand (rule 145); absent = both follow the reading and the sun. */
export interface Preferencat {
  kujtesa: { ndezur: boolean; ora: OraEKujteses };
  hapatEPare: Kur | null;
  kopjaEFundit: Kur | null;
  tingulli: boolean;
  dridhjet: boolean;
  figura: FiguraEPare | null;
  kapjaUMesua?: Kur;
  hapatPresin?: true;
  kopjaMeVone?: Kur;
  porcioni?: Porcioni;
  pamja?: PamjaEZgjedhur;
}
export const PREFERENCAT_BAZE: Preferencat = {
  kujtesa: { ndezur: false, ora: ORA_BAZE_E_KUJTESES }, hapatEPare: null, kopjaEFundit: null, tingulli: false, dridhjet: true, figura: null,
};

/** Reminders are planned for today and the next days up to this many in all, one a day, and planned again every time the app comes
 *  to the front, goes to the back, and after reading. When the app is not opened for this long they stop by themselves: an invitation,
 *  not nagging (rule 44). */
export const DITE_KUJTESE_PERPARA = 14;
/** Notification texts, picked by the day so they do not repeat two days in a row. Never a reproach. */
export const TEKSTET_E_KUJTESES = [
  'Koha për pak lexim. Figura të pret.',
  'Disa faqe sot? Libri yt është aty ku e le.',
  'Një fjali e mirë mjafton për sot.',
  'Pak minuta lexim, një ide më shumë te figura.',
] as const;
export const TITULLI_I_KUJTESES = 'Ngjyhja';

/** What happened when the reminder was switched on or planned.
 *  `pa-pyetur`: the app has not asked yet and may ask (the switch asks when turned on; no warning is shown).
 *  `pa-leje`: the phone refuses notifications for the app and will not ask again (the screen offers the phone's settings).
 *  `pa-mbeshtetje`: this platform or build has no local notifications (the web check build, a build without the module).
 *  `gabim`: the phone failed for another reason (the screen says "Kujtesa nuk u vendos. Provo përsëri."). */
export type GjendjaEKujteses = 'ok' | 'pa-pyetur' | 'pa-leje' | 'pa-mbeshtetje' | 'gabim';

/** Implemented by `src/kujtesa/` (te-dhenat). Every method resolves; failures come back as a state, never as a throw. */
export interface KujtesaDitore {
  /** Without asking: may this app show notifications now? */
  gjendja(): Promise<GjendjaEKujteses>;
  /** Asks the phone for permission (the system dialog shows at most once; after a refusal it only reports `pa-leje`). Calls to
   *  `kerkoLeje` and `planifiko` run one after another, never interleaved, so the last call always wins. */
  kerkoLeje(): Promise<GjendjaEKujteses>;
  /** When the reminder is on and allowed, plans the next DITE_KUJTESE_PERPARA days at its time, writing over its own earlier ones; cancels
   *  only the ones no longer wanted, and takes away the ones already shown. Today is skipped when the time has passed or `sotMjafton` (today's reading already reached the goal). Never asks for
   *  permission. */
  planifiko(k: Preferencat['kujtesa'], tani: Date, sotMjafton: boolean): Promise<GjendjaEKujteses>;
}

/** "20:00". */
export function oraSiTekst(o: OraEKujteses): string {
  return `${String(o.ora).padStart(2, '0')}:${String(o.minuta).padStart(2, '0')}`;
}

/** Moves a time by `hapa` steps of HAPI_I_ORES_MINUTA, wrapping around midnight; the result is always on the step grid. */
export function levizOren(o: OraEKujteses, hapa: number): OraEKujteses {
  const dita = 24 * 60;
  const tani = Math.round((o.ora * 60 + o.minuta) / HAPI_I_ORES_MINUTA) * HAPI_I_ORES_MINUTA;
  const re = (((tani + hapa * HAPI_I_ORES_MINUTA) % dita) + dita) % dita;
  return { ora: Math.floor(re / 60), minuta: re % 60 };
}

/** A stored time is used only when it is whole numbers in range; anything else falls back to ORA_BAZE_E_KUJTESES. */
export function oraEVlefshme(x: unknown): OraEKujteses {
  if (x && typeof x === 'object') {
    const { ora, minuta } = x as { ora?: unknown; minuta?: unknown };
    if (Number.isInteger(ora) && Number.isInteger(minuta) && (ora as number) >= 0 && (ora as number) <= 23 && (minuta as number) >= 0 && (minuta as number) <= 59) {
      return { ora: ora as number, minuta: minuta as number };
    }
  }
  return { ...ORA_BAZE_E_KUJTESES };
}
