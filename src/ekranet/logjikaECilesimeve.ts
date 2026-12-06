// Pure logic of the settings screen and the first steps (phase 7): no React, no I/O. Tested in __tests__/ekranet-cilesimet.test.ts and ekranet-hapat.test.ts.
import { oraSiTekst, type GjendjaEKujteses, type OraEKujteses } from '../kontrata/aplikacioni';
import type { PermbledhjaERikthimit } from '../kontrata/kopja';
import type { Kur } from '../kontrata/modeli';
import { dataShkurter } from './logjika';

/** "1 libër" / "3 libra". Albanian nouns differ only for one; the count is whole. */
export function numriMeEmrin(n: number, njejes: string, shumes: string): string {
  return `${n} ${n === 1 ? njejes : shumes}`;
}

/** The counts of a restore, in the order the design lists them; zero counts are left out. */
export function pjeset(p: PermbledhjaERikthimit): string[] {
  const te: [number, string, string][] = [
    [p.libra, 'libër', 'libra'],
    [p.idete, 'ide', 'ide'],
    [p.planet, 'veprim', 'veprime'],
    [p.seancat, 'seancë', 'seanca'],
    [p.vazot, 'vazo', 'vazo'],
  ];
  return te.filter(([n]) => n > 0).map(([n, nj, sh]) => numriMeEmrin(n, nj, sh));
}

export const ASGJE_E_RE = 'Asgjë e re: gjithçka ishte tashmë në telefon.';

/** The lines shown after a restore: what was added (or that nothing was), then, only when books came back without their file, where to put it. */
export function rreshtatERikthimit(p: PermbledhjaERikthimit): string[] {
  const lista = pjeset(p);
  const rreshtat: string[] = [lista.length === 0 ? ASGJE_E_RE : `U shtuan ${lista.join(', ')}.`];
  if (p.libraPaSkedar > 0) {
    rreshtat.push(p.libraPaSkedar === 1
      ? '1 libër është pa skedar: hapi te Biblioteka për ta shtuar.'
      : `${p.libraPaSkedar} libra janë pa skedar: hapi te Biblioteka për t'i shtuar.`);
  }
  if (p.teAnashkaluara > 0) {
    rreshtat.push(p.teAnashkaluara === 1 ? '1 rresht i dëmtuar u la jashtë.' : `${p.teAnashkaluara} rreshta të dëmtuar u lanë jashtë.`);
  }
  return rreshtat;
}

/** "Kopja e fundit: 6 dhj" or "Ende pa kopje". */
export function tekstiIKopjesSeFundit(kur: Kur | null): string {
  if (!kur) return 'Ende pa kopje';
  const d = dataShkurter(kur);
  return d === '' ? 'Ende pa kopje' : `Kopja e fundit: ${d}`;
}

/** "Çdo ditë në 20:00. Kur e ke arritur qëllimin e ditës, s'të kujton." */
export function fjaliaEKujteses(ora: OraEKujteses): string {
  return `Çdo ditë në ${oraSiTekst(ora)}. Kur e ke arritur qëllimin e ditës, s'të kujton.`;
}

export const PA_LEJE_TITULLI = 'Njoftimet janë të fikura për Ngjyhjen';
export const PA_LEJE_BUTONI = 'Hap cilësimet e telefonit';
export const KUJTESA_VETEM_NE_TELEFON = 'Kujtesa punon vetëm në telefon.';
export const LEJA_E_REFUZUAR = 'Pa problem. Mund ta ndezësh më vonë te Cilësimet.';
export const MESAZHI_I_FSHEHTE_KOPJES = 'Ky skedar nuk është kopje e Ngjyhjes.';

/** What the switch does after the user turned it on and the phone answered: only `ok` leaves it on; a refusal says so plainly. */
export function pasKerkeses(g: GjendjaEKujteses): { ndezur: boolean; mesazhi: string | null } {
  if (g === 'ok') return { ndezur: true, mesazhi: null };
  if (g === 'pa-leje') return { ndezur: false, mesazhi: LEJA_E_REFUZUAR };
  return { ndezur: false, mesazhi: KUJTESA_VETEM_NE_TELEFON };
}

/** Settings screen: what the reminder section shows. A stored "on" with the permission gone shows `pa-leje`. */
export type ShfaqjaEKujteses = 'pa-mbeshtetje' | 'pa-leje' | 'normale';
export function shfaqjaEKujteses(g: GjendjaEKujteses | null): ShfaqjaEKujteses {
  if (g === 'pa-mbeshtetje') return 'pa-mbeshtetje';
  if (g === 'pa-leje') return 'pa-leje';
  return 'normale';
}
/** The switch is shown on only when it is stored on and the phone still allows it. */
export function ndezurNeFakt(ruajtur: boolean, g: GjendjaEKujteses | null): boolean {
  return ruajtur && g !== 'pa-leje' && g !== 'pa-mbeshtetje';
}
