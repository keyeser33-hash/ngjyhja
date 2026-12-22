// Contract: small pure helpers every folder needs. Owner: orchestrator. Folders import these instead of keeping their own copies.
import { HAPAT_E_RIKUJTIMIT, type Kur, type LlojiLibrit, type Rikujtim, type Seanca } from './modeli';
import type { Boja, Vendi } from './mesazhet';

/** Clamp to 0..1; anything that is not a finite number becomes 0. */
export function kufizo01(v: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** A 0..1 fraction as a whole percent, 0..100. */
export function nePerqind(v: number): number { return Math.round(kufizo01(v) * 100); }

export const GABIM_SHUME_I_MADH = 'Ky libër është shumë i madh për tani (kufiri është 40 MB).';
export const GABIM_JO_LIBER = 'Ky skedar nuk është PDF ose EPUB.';

/** How many bytes of a file `llojiNgaKoka` needs. */
export const BAJTE_PER_LLOJIN = 58;

const MIMETYPE_EPUB = 'mimetypeapplication/epub+zip';

/** PDF or EPUB from the first bytes of a file, or null.
 *  PDF starts with "%PDF". An EPUB is a zip whose first entry is the stored file `mimetype` with the content
 *  `application/epub+zip`, which puts that text at byte 30. A plain zip (a .docx, an .apk) is not a book. */
export function llojiNgaKoka(b: Uint8Array): Exclude<LlojiLibrit, 'leter'> | null {
  if (b.length >= 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'pdf';
  if (b.length < 30 + MIMETYPE_EPUB.length) return null;
  if (!(b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04)) return null;
  for (let i = 0; i < MIMETYPE_EPUB.length; i++) if (b[30 + i] !== MIMETYPE_EPUB.charCodeAt(i)) return null;
  return 'epub';
}

/** How many own ideas the scene draws for a place at full ink (the bridge turns ink back into this count). */
export const IDE_NE_BOJE_PLOTE = 12;
/** How slowly a place fills: after this many ideas a place is about 63% full, after three times as many about 95%. */
export const RITMI_I_BOJES = 20;

/** Ideas caught per place -> ink 0..1 per place for the figure. It grows quickly at first and slowly later, so the figure keeps changing
 *  for months instead of being full after a dozen ideas. One idea is always visible (at least one drawn idea in that place). */
export function bojaNgaIdete(n: Partial<Record<Vendi, number>>): Boja {
  const nje = (v: unknown): number => {
    const x = typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    if (x === 0) return 0;
    return Math.min(1, Math.max(1 / IDE_NE_BOJE_PLOTE, 1 - Math.exp(-x / RITMI_I_BOJES)));
  };
  return { koka: nje(n.koka), zemra: nje(n.zemra), barku: nje(n.barku), duart: nje(n.duart) };
}

/** The four places in the order they are shown, with their names and what each holds (from the concept). */
export const VENDET: readonly { vendi: Vendi; emri: string; cilesia: string }[] = [
  { vendi: 'koka', emri: 'Koka', cilesia: 'qetësia' },
  { vendi: 'zemra', emri: 'Zemra', cilesia: 'bukuria' },
  { vendi: 'barku', emri: 'Barku', cilesia: 'disiplina' },
  { vendi: 'duart', emri: 'Duart', cilesia: 'zbatimi' },
];

// ---- Phase 3: review steps and local days

const DITA_MS = 24 * 60 * 60 * 1000;

/** The review state an idea has before any review: due one day after it was caught. */
export function rikujtimiFillestar(ideId: string, kapur: Kur): Rikujtim {
  const t = Date.parse(kapur);
  if (!Number.isFinite(t)) return { ideId, hapi: 0, radhaTjeter: new Date(0).toISOString() }; // an unreadable date: due now, never a crash (lesson 9)
  return { ideId, hapi: 0, radhaTjeter: new Date(t + HAPAT_E_RIKUJTIMIT[0] * DITA_MS).toISOString() };
}

/** After a review at `tani`. "E mbaj mend" (true): one step on; after the fourth step the idea is learnt (radhaTjeter null).
 *  "Përsërite" (false): back to the first step, due again tomorrow. */
export function pasRikujtimit(r: Rikujtim, eMbajMend: boolean, tani: Date): Rikujtim {
  if (!eMbajMend) return { ideId: r.ideId, hapi: 0, radhaTjeter: new Date(tani.getTime() + HAPAT_E_RIKUJTIMIT[0] * DITA_MS).toISOString() };
  const hapi = Math.min(4, Math.max(0, Math.floor(r.hapi)) + 1) as Rikujtim['hapi'];
  if (hapi >= 4) return { ideId: r.ideId, hapi: 4, radhaTjeter: null };
  return { ideId: r.ideId, hapi, radhaTjeter: new Date(tani.getTime() + HAPAT_E_RIKUJTIMIT[hapi as 1 | 2 | 3] * DITA_MS).toISOString() };
}

/** The phone's local calendar day of a moment, as "YYYY-MM-DD". Days, streaks and "today" are always local, never UTC. */
export function ditaVendore(kur: Date | Kur): string {
  const d = typeof kur === 'string' ? new Date(kur) : kur;
  const m = d.getMonth() + 1, dd = d.getDate();
  return `${d.getFullYear()}-${m < 10 ? '0' : ''}${m}-${dd < 10 ? '0' : ''}${dd}`;
}

// ---- Reading time from the stored sessions (Sot, Historia and the thought "Rruga" say the same number)

/** Active seconds per local day ("YYYY-MM-DD"), by the day a session ended. Bad numbers and bad dates are skipped. */
export function sekondatSipasDites(seancat: readonly Seanca[]): Record<string, number> {
  const r: Record<string, number> = {};
  for (const s of seancat) {
    const t = new Date(s.mbaroi);
    if (!Number.isFinite(t.getTime())) continue;
    const sek = typeof s.sekonda === 'number' && Number.isFinite(s.sekonda) && s.sekonda > 0 ? s.sekonda : 0;
    const d = ditaVendore(t);
    r[d] = (r[d] ?? 0) + sek;
  }
  return r;
}

/** Whole minutes (rounded down) from seconds. */
export function minutatNgaSekondat(sek: number): number {
  return typeof sek === 'number' && Number.isFinite(sek) && sek > 0 ? Math.floor(sek / 60) : 0;
}

/** Minutes read on the local day of `tani`. */
export function minutatESotme(seancat: readonly Seanca[], tani: Date): number {
  return minutatNgaSekondat(sekondatSipasDites(seancat)[ditaVendore(tani)] ?? 0);
}

// ---- Phase 4: soft deadlines, always the end of a local day

/** The four deadline choices, from `tani`: today, tomorrow, this week (Sunday; on Sunday itself, that day), none. As ISO text of 23:59:59.999 local time. */
export type ZgjedhjaEAfatit = 'sot' | 'neser' | 'javen' | 'pa';
export function afatiNga(z: ZgjedhjaEAfatit, tani: Date): Kur | null {
  if (z === 'pa') return null;
  const shtese = z === 'sot' ? 0 : z === 'neser' ? 1 : (7 - tani.getDay()) % 7; // getDay: 0 = Sunday
  return new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() + shtese, 23, 59, 59, 999).toISOString();
}

/** For a message that stands above a "Provo përsëri" button: the button already says "Provo përsëri", so a sentence that ends with it does not say it twice. */
export function paProvoPerseri(tekst: string): string {
  return tekst.replace(/ Provo përsëri\.$/, '');
}

// ---- Large text

/** Room one letter of a title takes, as a part of its size: a little over the widest of our words (measured in Literata SemiBold: "Ekonomia" 0,63). */
const GJERESIA_E_SHKRONJES = 0.63;
/** From this text size on, what stands beside a text goes under it: side by side both would be crushed. */
export const SHKALLA_E_RRESHTIT_TE_THYER = 1.4;

/** The largest text scale at which the longest word of `teksti` still fits in `gjeresia` points (never under 1), for a title that has no more
 *  room: over it, the phone would break the word in the middle ("Bibliotek-a"). Use as `maxFontSizeMultiplier`. */
export function shkallaPerFjalen(teksti: string, madhesia: number, gjeresia: number): number {
  const gjate = Math.max(1, ...teksti.split(/[\s-]+/).map((f) => f.length));
  const k = gjeresia / (gjate * madhesia * GJERESIA_E_SHKRONJES);
  return Number.isFinite(k) ? Math.max(1, Math.floor(k * 100) / 100) : 1;
}
