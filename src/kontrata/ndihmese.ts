// Contract: small pure helpers every folder needs. Owner: orchestrator. Folders import these instead of keeping their own copies.
import { HAPAT_E_RIKUJTIMIT, type Kur, type LlojiLibrit, type Rikujtim, type Seanca } from './modeli';
import type { Vendi } from './mesazhet';

/** Clamp to 0..1; anything that is not a finite number becomes 0. */
export function kufizo01(v: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** A 0..1 fraction as a whole percent, 0..100. Always cut down, never rounded up: one book has one number everywhere (rule 200), and 100 only
 *  stands at the end. The small addition gives back what the binary form of 0.29 loses. */
export function nePerqind(v: number): number { return Math.min(100, Math.floor(kufizo01(v) * 100 + 1e-9)); }

export const GABIM_SHUME_I_MADH = 'Ky libër është shumë i madh për tani (kufiri është 40 MB).';
export const GABIM_JO_LIBER = 'Ky skedar nuk është PDF ose EPUB.';

/** How many bytes from the start of a file `llojiNgaKoka` reads; a shorter file is read whole. */
export const BAJTE_PER_LLOJIN = 1100;
/** "%PDF" may stand after a few stray bytes: readers look for it in the first 1024 (rule 201). */
const PDF_BRENDA = 1024;

const EMRI_MIMETYPE = 'mimetype', LLOJI_EPUB = 'application/epub+zip';

/** PDF or EPUB from the first bytes of a file, or null.
 *  A PDF has "%PDF" in its first 1024 bytes. An EPUB is a zip whose first entry is the stored file `mimetype` with the content
 *  `application/epub+zip`: the name stands at byte 30, the content right after it, or after the extra field some programs write between them
 *  (its length is at byte 28). A plain zip (a .docx, an .apk) is not a book, also when a "%PDF" stands somewhere inside it. */
export function llojiNgaKoka(b: Uint8Array): Exclude<LlojiLibrit, 'leter'> | null {
  if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) return eshteEpub(b) ? 'epub' : null;
  for (let i = 0; i < PDF_BRENDA && i + 4 <= b.length; i++) if (b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46) return 'pdf';
  return null;
}
function eshteEpub(b: Uint8Array): boolean {
  const shtese = b.length >= 30 ? b[28] | (b[29] << 8) : 0;
  const gjendet = (tekst: string, nga: number) => b.length >= nga + tekst.length && [...tekst].every((x, i) => b[nga + i] === x.charCodeAt(0));
  return gjendet(EMRI_MIMETYPE, 30) && gjendet(LLOJI_EPUB, 30 + EMRI_MIMETYPE.length + shtese);
}

/** The four places in the order they are shown, with their names and what each holds (from the concept). */
export const VENDET: readonly { vendi: Vendi; emri: string; cilesia: string }[] = [
  { vendi: 'koka', emri: 'Koka', cilesia: 'qetësia' },
  { vendi: 'zemra', emri: 'Zemra', cilesia: 'bukuria' },
  { vendi: 'barku', emri: 'Barku', cilesia: 'disiplina' },
  { vendi: 'duart', emri: 'Duart', cilesia: 'zbatimi' },
];

// ---- Phase 3: review steps and local days

/** The same time of day `dite` calendar days later. Not hours: around a clock change a day has 23 or 25 of them, and an idea would come back the
 *  same day or skip one. */
function pasDitesh(t: Date, dite: number): string {
  return new Date(t.getFullYear(), t.getMonth(), t.getDate() + dite, t.getHours(), t.getMinutes(), t.getSeconds(), t.getMilliseconds()).toISOString();
}

/** The review state an idea has before any review: due one day after it was caught. */
export function rikujtimiFillestar(ideId: string, kapur: Kur): Rikujtim {
  const t = Date.parse(kapur);
  if (!Number.isFinite(t)) return { ideId, hapi: 0, radhaTjeter: new Date(0).toISOString() }; // an unreadable date: due now, never a crash (lesson 9)
  return { ideId, hapi: 0, radhaTjeter: pasDitesh(new Date(t), HAPAT_E_RIKUJTIMIT[0]) };
}

/** After a review at `tani`. "E mbaj mend" (true): one step on; after the fourth step the idea is learnt (radhaTjeter null).
 *  "Përsërite" (false): back to the first step, due again tomorrow. */
export function pasRikujtimit(r: Rikujtim, eMbajMend: boolean, tani: Date): Rikujtim {
  if (!eMbajMend) return { ideId: r.ideId, hapi: 0, radhaTjeter: pasDitesh(tani, HAPAT_E_RIKUJTIMIT[0]) };
  const hapi = Math.min(4, Math.max(0, Math.floor(r.hapi)) + 1) as Rikujtim['hapi'];
  if (hapi >= 4) return { ideId: r.ideId, hapi: 4, radhaTjeter: null };
  return { ideId: r.ideId, hapi, radhaTjeter: pasDitesh(tani, HAPAT_E_RIKUJTIMIT[hapi as 1 | 2 | 3]) };
}

/** The phone's local calendar day of a moment, as "YYYY-MM-DD". Days, streaks and "today" are always local, never UTC. */
export function ditaVendore(kur: Date | Kur): string {
  const d = typeof kur === 'string' ? new Date(kur) : kur;
  const m = d.getMonth() + 1, dd = d.getDate();
  return `${d.getFullYear()}-${m < 10 ? '0' : ''}${m}-${dd < 10 ? '0' : ''}${dd}`;
}

// ---- Reading time from the stored sessions (Sot, Historia and the thought "Rruga" say the same number)

/** A part of a day shorter than this is not a day of reading by itself: it goes to the day beside it (the shortest session that is stored). */
const PJESA_ME_E_VOGEL = 20;
/** The longest stretch that is divided over its days; a session never lasts this long, only a wrong clock says so. */
const SEANCA_ME_E_GJATE_MS = 36 * 60 * 60 * 1000;

/** The seconds of one session over the local days it touched (rule 202): someone who reads from 23:40 to 00:20 has read on both. Divided by the
 *  clock, so an estimate where the reader paused; the sum is always the session's own. A beginning that is missing, unreadable, after the end or
 *  more than a day and a half before it leaves everything on the day it ended. Empty for a bad number or a bad end. */
export function ndajSeancen(s: Seanca): { dita: string; sekonda: number }[] {
  const mbaroi = new Date(s.mbaroi), filloi = new Date(s.filloi);
  const sek = typeof s.sekonda === 'number' && Number.isFinite(s.sekonda) && s.sekonda > 0 ? s.sekonda : 0;
  if (!Number.isFinite(mbaroi.getTime())) return [];
  const fundi = { dita: ditaVendore(mbaroi), sekonda: sek };
  const gjatesia = mbaroi.getTime() - filloi.getTime();
  if (!(gjatesia > 0) || gjatesia > SEANCA_ME_E_GJATE_MS || ditaVendore(filloi) === fundi.dita) return [fundi];
  const pjeset: { dita: string; sekonda: number }[] = [];
  let nga = filloi;
  let dhene = 0;
  while (nga < mbaroi) {
    const mesnata = new Date(nga.getFullYear(), nga.getMonth(), nga.getDate() + 1);
    const deri = mesnata < mbaroi ? mesnata : mbaroi;
    const pjesa = deri === mbaroi ? sek - dhene : Math.round((sek * (deri.getTime() - nga.getTime())) / gjatesia);
    dhene += pjesa;
    pjeset.push({ dita: ditaVendore(nga), sekonda: pjesa });
    nga = deri;
  }
  const mjaft = pjeset.filter((p) => p.sekonda >= PJESA_ME_E_VOGEL);
  if (mjaft.length === 0) return [fundi];
  const mbetja = sek - mjaft.reduce((a, p) => a + p.sekonda, 0);
  mjaft.reduce((a, p) => (p.sekonda > a.sekonda ? p : a)).sekonda += mbetja;
  return mjaft;
}

/** Active seconds per local day ("YYYY-MM-DD"). Bad numbers and bad dates are skipped. */
export function sekondatSipasDites(seancat: readonly Seanca[]): Record<string, number> {
  const r: Record<string, number> = {};
  for (const s of seancat) for (const p of ndajSeancen(s)) r[p.dita] = (r[p.dita] ?? 0) + p.sekonda;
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

/** The four deadline choices, from `tani`: today, tomorrow, this week (the coming Sunday; on a Sunday, the next one: rule 203), none. As ISO text
 *  of 23:59:59.999 local time. */
export type ZgjedhjaEAfatit = 'sot' | 'neser' | 'javen' | 'pa';
export function afatiNga(z: ZgjedhjaEAfatit, tani: Date): Kur | null {
  if (z === 'pa') return null;
  const shtese = z === 'sot' ? 0 : z === 'neser' ? 1 : 7 - tani.getDay(); // getDay: 0 = Sunday
  return new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() + shtese, 23, 59, 59, 999).toISOString();
}

/** The local day a deadline belongs to, as its noon. A deadline is stored as the last moment of a day where it was made; read in a zone further
 *  east that moment is already the next day. Twelve hours earlier it is the same day from Lisbon to Istanbul and beyond (rule 203). Every
 *  comparison and every printed date of a deadline asks this, never the stored moment. An unreadable text gives an invalid Date. */
export function ditaEAfatit(afati: Kur): Date { return new Date(Date.parse(afati) - 12 * 60 * 60 * 1000); }

// ---- What the screen reader hears

/** Parts of one spoken line. A part that already ends a sentence gets no second full stop, and the middle dot of the screen, which some voices
 *  read aloud, becomes a comma. Empty parts are left out. Only for spoken labels, never for what is seen. */
export function bashkoPerZe(...pjeset: readonly (string | null | undefined | false)[]): string {
  return pjeset.map((p) => (p || '').replace(/\s+·\s+/g, ', ').trim()).filter((p) => p !== '')
    .reduce((a, p) => (a === '' ? p : `${a}${/[.!?…:][»”"’')\]]*$/.test(a) ? '' : '.'} ${p}`), '');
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
