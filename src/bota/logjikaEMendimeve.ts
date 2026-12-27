// Pure logic of the figure without a menu (the owner's choice, 22 Dec 2026): what stands under the five thoughts, which one sentence hangs
// in the sky, what lives in each place of the body, and what a touch on any of them opens. No React, no scene: unit testable.
import { PIKA_PER_DIAMANTIN, PIKA_PER_KRISTALIN, PIKA_PER_NGJYREN, guriNgaPikat } from '../kontrata/boja';
import type { IdeNeThesar, PlanNeRruge } from '../kontrata/depo';
import { UNAZAT_MAKS } from '../kontrata/figura';
import type { GjendjaBaze, NgjarjaEFigures } from '../kontrata/figura';
import { FJALI_NE_TRUP, GJATESIA_MAKS_NE_QIELL } from '../kontrata/mesazhet';
import type { EmriIMendimit, FjaliaNeQiell, HapjaNgaFigura, Mendimi, Vendi, VendiITrupit } from '../kontrata/mesazhet';
import type { Id, Pozicioni } from '../kontrata/modeli';
import { EMRAT_E_ANEVE, type LajmiPerFiguren, type Vendndodhja } from '../kontrata/navigimi';
import { VENDET, kufizo01, nePerqind } from '../kontrata/ndihmese';
import type { FundiIShkarkimit } from '../kontrata/shkarkimet';

/** The line in the sky when a new gold seam appears (also announced to screen readers). */
export const TEKSTI_I_DAMARIT = 'U ktheve. Pauza mbeti te ti si damar ari.';
/** How long a line about what has just happened stays in the sky. */
export const KOHA_E_RRESHTIT_MS = 6000;
export const TEKSTI_I_PRITJES = 'Boja nuk humbet, vetëm pret.';
/** The store did not open: without this the home would look like that of someone who has nothing. */
export const RAFTI_NUK_U_HAP = 'Rafti nuk u hap.';
/** Under the feet, the first time the thoughts come out by themselves. */
export const MESIMI = 'Rrëshqit lart kur do vendet. Drita mbi kokë bën të njëjtën gjë.';
/** Longest title of a book under its thought and in the sky; cut at a word. */
export const TITULLI_MAKS = 44;

export interface PasKremtimit { titulli: string; iRadhes: { liberId: Id; titulli: string } | null }

/** Everything the figure says comes from these; the shell reads them from the store whenever the figure is in front. */
export interface TeDhenatEFigures {
  vazhdo: { liber: { id: Id; titulli: string }; pozicioni: Pozicioni | null } | null;
  /** Books on the shelf; null until the store has answered (nothing is claimed about an unread shelf). */
  libra: number | null;
  /** Minutes read today and the daily goal; null until known. */
  sot: { minuta: number; qellimi: number } | null;
  /** The sentence waiting for review today, or null. */
  ideja: { teksti: string; vendi: Vendi } | null;
  baza: GjendjaBaze;
  pasKremtimit: PasKremtimit | null;
  /** All the reader's drops, oldest first, for the stone's words. Missing: the drops the scene draws are counted (the same up to 44). */
  pikat?: readonly Vendi[] | null;
  /** The store did not open; while it is being tried again this is false. */
  raftiNukUHap?: boolean;
}

/** What a touch opens: a book, or a place of the app. */
export type VeprimiIFigures = { lloji: 'liber'; liberId: Id } | { lloji: 'vend'; vendi: Vendndodhja };
const teVendi = (vendi: Vendndodhja): VeprimiIFigures => ({ lloji: 'vend', vendi });
const teLibri = (liberId: Id): VeprimiIFigures => ({ lloji: 'liber', liberId });

/** Cut at a word, with "…", when longer than `maks`. Whitespace becomes single spaces. */
export function prit(tekst: string, maks: number): string {
  const t = tekst.replace(/\s+/g, ' ').trim();
  if (t.length <= maks) return t;
  const c = t.slice(0, maks - 1).replace(/[\ud800-\udbff]$/, ''); // never half of a two-part character
  const fjale = c.replace(/[\s,;:.–-]+\S*$/, '');
  return `${fjale.length > maks / 2 ? fjale : c}…`;
}
const titull = (t: string) => prit(t, TITULLI_MAKS) || 'Pa titull';

/** The book thought: the book to read next, wherever the reader stands. After a finished book it is the next one from the plan. */
export function libriIMendimit(d: TeDhenatEFigures): { emri: string; poshte: string; lesho: string; veprimi: VeprimiIFigures } {
  const teRafti = { lesho: 'Lësho për të hapur raftin', veprimi: teVendi({ ku: 'biblioteka' }) };
  if (d.pasKremtimit) {
    const r = d.pasKremtimit.iRadhes;
    if (r) return { emri: titull(r.titulli), poshte: 'libri i radhës', lesho: 'Lësho për ta lexuar', veprimi: teLibri(r.liberId) };
    return { emri: 'Zgjidh librin e radhës', poshte: '', ...teRafti };
  }
  if (d.vazhdo) {
    const p = d.vazhdo.pozicioni;
    const perqind = p && typeof p.perqind === 'number' && Number.isFinite(p.perqind) ? `${nePerqind(p.perqind)}%` : '';
    return { emri: titull(d.vazhdo.liber.titulli), poshte: perqind, lesho: 'Lësho për ta lexuar', veprimi: teLibri(d.vazhdo.liber.id) };
  }
  if (d.libra === 0) return { emri: 'Shto librin e parë', poshte: '', ...teRafti };
  return { emri: 'Hap një libër', poshte: '', ...teRafti };
}

const sa = (n: number, nje: string, shume: string) => `${n} ${n === 1 ? nje : shume}`;

/** The five names and the small line under each: a number the reader would open the place for, never a label. */
export function emratEMendimeve(d: TeDhenatEFigures, ideteGjithsej: number | null): Record<Mendimi, EmriIMendimit> {
  const libri = libriIMendimit(d);
  return {
    rruga: { emri: EMRAT_E_ANEVE.rruga, poshte: d.sot && d.sot.qellimi > 0 ? (d.sot.minuta >= d.sot.qellimi ? `${d.sot.minuta} min` : `${d.sot.minuta} nga ${d.sot.qellimi} min`) : '' },
    biblioteka: { emri: EMRAT_E_ANEVE.biblioteka, poshte: d.libra ? sa(d.libra, 'libër', 'libra') : '' },
    libri: { emri: libri.emri, poshte: libri.poshte },
    thesari: { emri: EMRAT_E_ANEVE.thesari, poshte: ideteGjithsej ? sa(ideteGjithsej, 'ide', 'ide') : '' },
    cilesimet: { emri: 'Cilësimet', poshte: '' },
  };
}

const NGA: Record<Vendi, string> = { koka: 'nga koka', zemra: 'nga zemra', barku: 'nga barku', duart: 'nga duart' };

export interface QielliIFigures { fjalia: FjaliaNeQiell; veprimi: VeprimiIFigures | null }

/** What the sky says for a few seconds about something that happens to the figure now. */
export interface RreshtiICastit { teksti: string; poshte: string; vendi: Vendi | null }

/** The line that goes with an event, or null: none when a book was finished (its own sentence stands in the sky); the new gold; the very first
 *  drop (`ePara`: the figure had none before); otherwise what was done, in the reader's own words, when its drop falls. `bere`: the actions done
 *  since the figure was last seen, newest first. */
export function rreshtiICastit(n: NgjarjaEFigures, bere: readonly string[], ePara?: boolean): RreshtiICastit | null {
  if (n.castja === 'kremtim') return null;
  if (n.damarIRi) return { teksti: TEKSTI_I_DAMARIT, poshte: '', vendi: null };
  if (ePara && n.frymezim && n.bien.length > 0) {
    const nje = n.bien.length === 1 && !n.veprim;
    return { teksti: nje ? `Fjalia jote u bë pikë ${TE[n.bien[0].vendi]}.` : 'Fjalitë e tua u bënë pika te figura.', poshte: '', vendi: null };
  }
  if (!n.veprim || bere.length === 0) return null;
  return bere.length === 1
    ? { teksti: prit(bere[0], GJATESIA_MAKS_NE_QIELL), poshte: 'E bëre. Boja ra te Duart.', vendi: 'duart' }
    : { teksti: `${bere.length} veprime të bëra.`, poshte: 'Boja ra te Duart.', vendi: 'duart' };
}

/** Something that ended after its place was closed (rule 204). `liber`: a downloaded book, so several of them are said as one number. */
export interface LajmiIFigures extends LajmiPerFiguren { liber?: true }

/** How a download that nobody was looking at ended, or null when the reader stopped it. The title is what gets shorter, never what happened. */
export function lajmiIShkarkimit(f: FundiIShkarkimit): LajmiIFigures | null {
  switch (f.lloji) {
    case 'ndalur': return null;
    case 'gabim': return { teksti: `«${titull(f.titulli)}» nuk u shkarkua. ${f.mesazhi}`, gabim: true };
    case 'gati': return f.vendi && !f.vendosur
      ? { teksti: `«${titull(f.liber.titulli)}» u shtua në raft, por nuk u vendos në plan.`, gabim: true }
      : { teksti: `«${titull(f.liber.titulli)}» u shtua në raft.`, gabim: false, liber: true };
  }
}

/** The next line for the sky among those that wait, and which of them it says: one by one, except the downloaded books, which are counted together.
 *  A long one has its first sentence large and the rest under it, and the titles in it are shortened, so what happened is never what is cut. */
export function rreshtiILajmeve(lajmet: readonly LajmiIFigures[]): { rreshti: RreshtiICastit; marre: readonly LajmiIFigures[] } | null {
  if (lajmet.length === 0) return null;
  const librat = lajmet[0].liber ? lajmet.filter((l) => l.liber) : [];
  if (librat.length > 1) return { rreshti: { teksti: `${librat.length} libra u shtuan në raft.`, poshte: '', vendi: null }, marre: librat };
  const t = lajmet[0].teksti.replace(/«([^«»]+)»/g, (_, titulli: string) => `«${titull(titulli)}»`);
  const pjeset = t.length > LAJMI_I_GJATE ? /^((?:«[^»]*»|[^«])+?[.!?…:])\s+(.+)$/s.exec(t) : null; // never inside a title
  return { rreshti: { teksti: prit(pjeset?.[1] ?? t, GJATESIA_MAKS_NE_QIELL), poshte: pjeset?.[2] ?? '', vendi: null }, marre: [lajmet[0]] };
}
const LAJMI_I_GJATE = 60;

/** The same line for the ear: every part ends as a sentence. */
export function rreshtiMeZe(r: RreshtiICastit): string { return [r.teksti, r.poshte].filter(Boolean).map((t) => (/[.!?…:]$/.test(t) ? t : `${t}.`)).join(' '); }

/** Today's reading as the light over the head holds it: how much of the goal, 0 to 1, and the same in words for the screen reader. */
export function dritaEDites(sot: TeDhenatEFigures['sot']): { pjesa: number; etiketa: string } | null {
  if (!sot || sot.qellimi <= 0) return null;
  return { pjesa: kufizo01(sot.minuta / sot.qellimi), etiketa: sot.minuta >= sot.qellimi ? `Sot ${sot.minuta} minuta, qëllimi u arrit.` : `Sot ${sot.minuta} nga ${sot.qellimi} minuta.` };
}

/**
 * The one sentence in the sky, or null for an empty one. The most important wins:
 * `casti`, what happens to the figure now (for a few seconds, not a button); a store that did not open, with the way to try again; a book just finished; the idea waiting today; after a long pause, the ink that waits;
 * an empty shelf; a shelf where nothing was started. Nothing here scolds, and a normal day without an idea has an empty sky.
 */
export function qielliIFigures(d: TeDhenatEFigures, casti: RreshtiICastit | null): QielliIFigures | null {
  const bej = (teksti: string, poshte: string, veprimi: VeprimiIFigures | null, vendi: Vendi | null = null, etiketa = [teksti, poshte].filter(Boolean).join(' ')): QielliIFigures =>
    ({ fjalia: { teksti, poshte, vendi, hapet: veprimi !== null, etiketa }, veprimi });
  if (casti) return bej(casti.teksti, casti.poshte, null, casti.vendi, rreshtiMeZe(casti));
  if (d.raftiNukUHap) return bej(RAFTI_NUK_U_HAP, 'Provo përsëri', teVendi({ ku: 'biblioteka' }));
  if (d.pasKremtimit) {
    const teksti = `E mbarove «${titull(d.pasKremtimit.titulli)}».`;
    const r = d.pasKremtimit.iRadhes;
    return r
      ? bej(teksti, `Libri i radhës: «${titull(r.titulli)}»`, teLibri(r.liberId))
      : bej(teksti, 'Zgjidh librin e radhës', teVendi({ ku: 'biblioteka' }));
  }
  if (d.ideja) {
    const teksti = prit(d.ideja.teksti, GJATESIA_MAKS_NE_QIELL);
    const poshte = d.baza === 'pritje' ? TEKSTI_I_PRITJES : `Ideja e ditës, ${NGA[d.ideja.vendi]}`;
    return bej(teksti, poshte, teVendi({ ku: 'sot' }), d.ideja.vendi,
      `Ideja e ditës, ${NGA[d.ideja.vendi]}: ${/[.!?…]$/.test(teksti) ? teksti : `${teksti}.`} ${d.baza === 'pritje' ? `${TEKSTI_I_PRITJES} ` : ''}Hap Sot.`);
  }
  if (d.libra === null) return null;
  if (d.vazhdo) return d.baza === 'pritje' ? bej(TEKSTI_I_PRITJES, `Vazhdo «${titull(d.vazhdo.liber.titulli)}»`, teLibri(d.vazhdo.liber.id)) : null;
  if (d.libra === 0) return bej('Figura pret librin e parë.', 'Shto një libër', teVendi({ ku: 'biblioteka' }));
  return bej('Rafti yt të pret.', 'Hap një libër', teVendi({ ku: 'biblioteka' }));
}

const TE: Record<Vendi, string> = { koka: 'te Koka', zemra: 'te Zemra', barku: 'te Barku', duart: 'te Duart' };

/** What one of the gold things says (rule 140): `rreshti` under the feet after a touch, `titulli` and `teksti` as a row of the list; `ku` it leads. */
export interface FjalaEArit { rreshti: string; titulli: string; teksti: string; ku: 'sot' | 'historia' }
/** Where a gold thing leads. From the figure's rings the history is one step from the figure, not from Sot. */
export function vendiIArit(ku: FjalaEArit['ku']): VeprimiIFigures { return teVendi(ku === 'historia' ? { ku, nga: 'bota' } : { ku }); }
export interface AriIFigures { guri: FjalaEArit; unaza: FjalaEArit; damari: FjalaEArit | null }

const EMRI_I_GURIT: Record<Vendi, string> = { koka: 'safir', zemra: 'rubin', barku: 'topaz', duart: 'smerald' };
const EMRI: Record<Vendi, string> = { koka: 'Koka', zemra: 'Zemra', barku: 'Barku', duart: 'Duart' };

/** The stone under the water and what it needs next, from the scene's own rule (boja.ts). Only the crystal comes by number alone; the colour and
 *  the diamond also ask for a balance, so their lines say what they need and how much there is, and never count down to a drop that may bring
 *  nothing. The same words as "Guri yt" on Sot. */
function fjaliaEGurit(pikat: readonly Vendi[]): string {
  const n = pikat.length, g = guriNgaPikat(pikat);
  const diamanti = () => {
    if (n < PIKA_PER_DIAMANTIN) return `Diamanti kërkon të paktën ${PIKA_PER_DIAMANTIN} pika, afërsisht njësoj te katër vendet. Ke ${n}.`;
    const sa = (v: Vendi) => pikat.filter((x) => x === v).length;
    const pak = VENDET.map((v) => v.vendi).reduce((a, b) => (sa(b) < sa(a) ? b : a));
    return `Diamanti vjen kur të katër vendet të jenë në ekuilibër. Më pak bojë ka te ${EMRI[pak]}.`;
  };
  const mungojne = PIKA_PER_KRISTALIN - n;
  switch (g.lloji) {
    case 'pa': return `Ende ujë. Kristali vjen me pikën e ${PIKA_PER_KRISTALIN}-të: ${mungojne === 1 ? 'duhet edhe 1 pikë' : `duhen edhe ${mungojne} pika`}.`;
    case 'kristal': return `Kristal. ${n < PIKA_PER_NGJYREN ? `Guri merr ngjyrë pas ${PIKA_PER_NGJYREN} pikash, kur një vend kryeson. Ke ${n}.` : 'Guri merr ngjyrë kur një vend kryeson.'}`;
    case 'ngjyre': return `${EMRI_I_GURIT[g.vendi].replace(/^./, (c) => c.toUpperCase())}. ${diamanti()}`;
    case 'diamant': return 'Diamant. Të katër vendet arritën ekuilibrin.';
  }
}

/** The stone, the rings and the seams of the figure as it stands on the screen; null until the store has answered (no number is made up). */
export function ariIFigures(f: { pikat: readonly Vendi[]; unaza: number; damare: number } | null, pikat?: readonly Vendi[] | null): AriIFigures | null {
  if (!f) return null;
  const guri = fjaliaEGurit(pikat ?? f.pikat);
  const n = f.unaza, unazat = `${n} ${n === 1 ? 'unazë' : 'unaza'} ari`, librat = n >= UNAZAT_MAKS ? 'Çdo unazë është një libër që mbarove.' : `${sa(n, 'libër', 'libra')} që mbarove.`;
  const rreshtiIUnazave = `${unazat}: ${librat.charAt(0).toLowerCase()}${librat.slice(1)}`; // the scene stops at 40 rings, the books do not
  const PA_UNAZA = 'Çdo libër që mbaron lë një unazë ari mbi ujë.';
  return {
    // The line goes on after the colon, so its first word is small; a stone's own name keeps the same shape.
    guri: { rreshti: `Guri yt: ${guri.charAt(0).toLowerCase()}${guri.slice(1)}`, titulli: 'Guri yt', teksti: guri, ku: 'sot' },
    unaza: n > 0 ? { rreshti: rreshtiIUnazave, titulli: unazat, teksti: librat, ku: 'historia' } : { rreshti: PA_UNAZA, titulli: 'Unazat e arit', teksti: PA_UNAZA, ku: 'historia' },
    damari: f.damare > 0 ? { rreshti: 'Damari i artë: u ktheve pas një pauze.', titulli: 'Damari i artë', teksti: 'U ktheve pas një pauze.', ku: 'historia' } : null,
  };
}

/** What a place of the body opens: its sentences in Thesari; Duart with only done actions, Rruga; an empty place, nothing. */
export function veprimiITrupit(vendi: Vendi, ide: number, veprime: number): VeprimiIFigures | null {
  if (ide > 0) return teVendi({ ku: 'thesari', vendi });
  return vendi === 'duart' && veprime > 0 ? teVendi({ ku: 'rruga' }) : null;
}

/** The body: what the page shows for each place, and what a second touch on it opens. */
export interface TrupiIFigures { vendet: Record<Vendi, VendiITrupit>; hapjet: Record<Vendi, VeprimiIFigures | null> }

/** The reader's own words for the four places: the newest sentences (for Duart also what was done), how many there are, and what leads on. */
export function trupiIFigures(idete: readonly IdeNeThesar[], planet: readonly PlanNeRruge[]): TrupiIFigures {
  const o = { vendet: {}, hapjet: {} } as TrupiIFigures;
  for (const { vendi } of VENDET) {
    const ide = idete.filter((i) => i.ide.vendi === vendi).map((i) => ({ kur: i.ide.kapur, teksti: i.ide.teksti }));
    const bere = vendi === 'duart' ? planet.flatMap((p) => (p.plan.kryer ? [{ kur: p.plan.kryer, teksti: p.plan.veprimi }] : [])) : [];
    const gjitha = [...ide, ...bere].sort((a, b) => (a.kur < b.kur ? 1 : a.kur > b.kur ? -1 : 0));
    const cfare = [
      ide.length > 0 ? sa(ide.length, 'fjali', 'fjali') : '',
      bere.length > 0 ? sa(bere.length, 'veprim i bërë', 'veprime të bëra') : '',
    ].filter(Boolean).join(' dhe ');
    const v = veprimiITrupit(vendi, ide.length, bere.length);
    o.hapjet[vendi] = v;
    o.vendet[vendi] = {
      fjalite: gjitha.slice(0, FJALI_NE_TRUP).map((x) => prit(x.teksti, 92)),
      numri: gjitha.length,
      poshte: cfare ? `${cfare} ${TE[vendi]}.` : `Ende asnjë fjali ${TE[vendi]}.`,
      // "Hape" for one, "Hapi" for more; when Duart holds sentences and done actions, the words name what opens.
      veprimi: v === null ? '' : ide.length === 0 ? `${bere.length === 1 ? 'Hape' : 'Hapi'} te Rruga`
        : `${ide.length === 1 ? 'Hape' : 'Hapi'}${bere.length === 0 ? '' : ide.length === 1 ? ' fjalinë' : ' fjalitë'} te Thesari`,
    };
  }
  return o;
}

/** What a touch on the figure opens, from the page's word for it; null when there is nothing behind it (any more). */
export function hapjaNgaFigura(cka: HapjaNgaFigura, d: TeDhenatEFigures, casti: RreshtiICastit | null, trupi: TrupiIFigures | null): VeprimiIFigures | null {
  switch (cka) {
    case 'rruga': case 'biblioteka': case 'cilesimet': case 'thesari': return teVendi({ ku: cka });
    case 'libri': return libriIMendimit(d).veprimi;
    case 'qielli': return qielliIFigures(d, casti)?.veprimi ?? null;
    case 'koka': case 'zemra': case 'barku': case 'duart': return trupi ? trupi.hapjet[cka] : teVendi({ ku: 'thesari', vendi: cka }); // the store has not answered: Thesari says so, and tries again
    default: return null;
  }
}
