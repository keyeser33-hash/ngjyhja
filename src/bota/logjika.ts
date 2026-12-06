// Pure logic of the home screen (no React, no native modules): weekday label, percent text, button labels.
import { nePerqind } from '../kontrata/ndihmese';
import type { Ana } from '../kontrata/navigimi';
import type { Id, Pozicioni } from '../kontrata/modeli';
import type { Castja, GjendjaBaze } from '../kontrata/figura';
import { pastroBojen } from '../kontrata/mesazhet';
import type { Boja, MesazhPerSkenen } from '../kontrata/mesazhet';

const DITET = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'] as const;

/** The weekday in Albanian, from a real date (Date#getDay: 0 is Sunday). An invalid date gives an empty string. */
export function emriIDites(d: Date): string {
  const n = d.getDay();
  return Number.isInteger(n) ? DITET[n] ?? '' : '';
}

/** "SOT · e diel". The style turns it into capitals; the text stays as written so a screen reader reads words. */
export function etiketaESotme(d: Date): string {
  const dita = emriIDites(d);
  return dita ? `SOT · ${dita}` : 'SOT';
}

/** Rounded whole percent 0..100 from a position (its `perqind` is 0..1), or null when there is none to show. */
export function perqindjaERrumbullakosur(p: Pozicioni | null): number | null {
  if (!p || typeof p.perqind !== 'number' || !Number.isFinite(p.perqind)) return null;
  return nePerqind(p.perqind);
}

/** The second line of the "Vazhdo" card: "Meditime · 38%". A book never opened has no percent, so only its title. */
export function rreshtiIKartes(titulli: string, p: Pozicioni | null): string {
  const t = titulli.trim() || 'Pa titull';
  const q = perqindjaERrumbullakosur(p);
  return q === null ? t : `${t} · ${q}%`;
}

export function etiketaPerGjuajtesin(titulli: string, p: Pozicioni | null): string {
  const t = titulli.trim() || 'Pa titull';
  const q = perqindjaERrumbullakosur(p);
  return q === null ? `Vazhdo leximin: ${t}` : `Vazhdo leximin: ${t}, ${q} përqind`;
}

/** What a screen reader says for each side button. */
export const ETIKETAT_E_ANEVE: Record<Ana, string> = {
  sot: 'Hap Sot',
  thesari: 'Hap Thesarin',
  rruga: 'Hap Rrugën',
  biblioteka: 'Hap Bibliotekën',
};

/** Screen-reader label of the "Sot" button: it says how many ideas wait when some do. */
export function etiketaEButonitSot(sotPret: number): string {
  const n = typeof sotPret === 'number' && Number.isFinite(sotPret) ? Math.floor(sotPret) : 0;
  if (n <= 0) return ETIKETAT_E_ANEVE.sot;
  return n === 1 ? 'Sot, 1 ide të pret' : `Sot, ${n} ide të presin`;
}

export type KartaPerfundimi =
  | { lloji: 'vazhdo'; para: string; titulli: string; etiketa: string }
  | { lloji: 'hap'; para: string | null; titulli: string; etiketa: string }
  | { lloji: 'shto'; para: string | null; titulli: string; etiketa: string };

/**
 * The bottom card has three cases: a book to continue ("Vazhdo", title and percent), a shelf with books but nothing
 * started ("Hap një libër", goes to the shelf), and an empty shelf ("Shto librin e parë").
 */
export function karta(vazhdo: { liber: { titulli: string }; pozicioni: Pozicioni | null } | null, kaLibra: boolean): KartaPerfundimi {
  if (vazhdo) {
    return { lloji: 'vazhdo', para: 'Vazhdo', titulli: rreshtiIKartes(vazhdo.liber.titulli, vazhdo.pozicioni), etiketa: etiketaPerGjuajtesin(vazhdo.liber.titulli, vazhdo.pozicioni) };
  }
  if (kaLibra) return { lloji: 'hap', para: 'Rafti yt të pret', titulli: 'Hap një libër', etiketa: 'Hap një libër. Rafti yt të pret' };
  return { lloji: 'shto', para: null, titulli: 'Shto librin e parë', etiketa: 'Shto librin e parë' };
}

/** The `boja` message for the scene, or null while the scene is not ready (nothing is ever sent before `gati`).
 *  Always all four places (lesson 8), cleaned so a bad value cannot reach the scene. Hidden is fine: the scene keeps the state. */
export function mesazhiIBojes(gati: boolean, aktiv: boolean, boja: Partial<Boja> | null): MesazhPerSkenen | null {
  // Not before ready; not while hidden (the new ink is the reward of coming back to the figure, so it drops in while the user watches);
  // not before the real counts are known (null), or the bridge would first empty the figure and then fill it again.
  return gati && aktiv && boja ? { t: 'boja', boja: pastroBojen(boja) } : null;
}

/** A stable key of the four values, so a new object with the same numbers does not resend. */
export function celesiIBojes(boja: Partial<Boja>): string {
  const b = pastroBojen(boja);
  return `${b.koka}|${b.zemra}|${b.barku}|${b.duart}`;
}

/** Phase 8: the line above the card when a new gold seam appears (also announced to screen readers), and how long it stays. */
export const TEKSTI_I_DAMARIT = 'U ktheve. Pauza mbeti te ti si damar ari.';
export const KOHA_E_DAMARIT_MS = 5000;
export const PARA_E_PRITJES = 'Boja nuk humbet, vetëm pret.';

export interface PasKremtimit { titulli: string; iRadhes: { liberId: Id; titulli: string } | null }

/** What a tap on the card does. */
export type VeprimiIKartes = { lloji: 'liber'; liberId: Id } | { lloji: 'biblioteka' };

export interface KartaEFigures { para: string | null; titulli: string; etiketa: string; veprimi: VeprimiIKartes }

const pa = (t: string) => t.trim() || 'Pa titull';

/**
 * The bottom card with the figure's state (phase 8):
 * - after a finished book (`pasKremtimit`): "E mbarove «X»" and "Libri i radhës: «Y»" (opens Y), or "Zgjidh librin e radhës" (the shelf);
 * - in `pritje` with a book to continue: the eyebrow "Boja nuk humbet, vetëm pret." instead of "Vazhdo", the same book;
 * - otherwise the card of `karta`. Nothing here scolds.
 */
export function kartaEFigures(
  vazhdo: { liber: { id: Id; titulli: string }; pozicioni: Pozicioni | null } | null,
  kaLibra: boolean,
  baza: GjendjaBaze,
  pasKremtimit: PasKremtimit | null,
): KartaEFigures {
  if (pasKremtimit) {
    const para = `E mbarove «${pa(pasKremtimit.titulli)}»`;
    const r = pasKremtimit.iRadhes;
    if (r) {
      const titulli = `Libri i radhës: «${pa(r.titulli)}»`;
      return { para, titulli, etiketa: `${para}. ${titulli}`, veprimi: { lloji: 'liber', liberId: r.liberId } };
    }
    return { para, titulli: 'Zgjidh librin e radhës', etiketa: `${para}. Zgjidh librin e radhës`, veprimi: { lloji: 'biblioteka' } };
  }
  const k = karta(vazhdo, kaLibra);
  if (vazhdo) {
    const para = baza === 'pritje' ? PARA_E_PRITJES : k.para;
    return { para, titulli: k.titulli, etiketa: baza === 'pritje' ? `${PARA_E_PRITJES} ${k.etiketa}` : k.etiketa, veprimi: { lloji: 'liber', liberId: vazhdo.liber.id } };
  }
  return { para: k.para, titulli: k.titulli, etiketa: k.etiketa, veprimi: { lloji: 'biblioteka' } };
}

export interface NgjarjaEFigures { id: number; castja: Castja | null; damarIRi: boolean }
export interface PerNgjarjen { castja: Castja | null; dridh: boolean; damar: boolean }

/** What to do with a new event once the figure is shown and ready: play the moment once (a finished book wins: the contract gives one
 *  `castja`), vibrate only for a Kremtim and only when vibrations are on, and show the seam line. */
export function perNgjarjen(n: NgjarjaEFigures, dridhjet: boolean): PerNgjarjen {
  return { castja: n.castja, dridh: dridhjet && n.castja === 'kremtim', damar: n.damarIRi };
}

/** The `figura` message for the scene, or null while it is not ready. */
export function mesazhiIFigures(gati: boolean, f: { baza: GjendjaBaze; damare: number; tingulli: boolean }): MesazhPerSkenen | null {
  return gati ? { t: 'figura', baza: f.baza, damare: f.damare, tingulli: f.tingulli } : null;
}
export function celesiIFigures(f: { baza: GjendjaBaze; damare: number; tingulli: boolean }): string {
  return `${f.baza}|${f.damare}|${f.tingulli ? 1 : 0}`;
}
