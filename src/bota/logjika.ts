// Pure logic of the home screen (no React, no native modules): weekday label, percent text, button labels.
import { nePerqind } from '../kontrata/ndihmese';
import type { Ana } from '../kontrata/navigimi';
import type { Pozicioni } from '../kontrata/modeli';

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
