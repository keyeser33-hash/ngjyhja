// Contract: the visual tokens of the app, taken from the finished logo. Owner: orchestrator. Screens use these; no colour literals elsewhere.
export const NGJYRA = {
  nate: '#10152b', nateThelle: '#090c1b', nateLart: '#1b2347',
  vije: '#e8ecff', vijeZbehte: 'rgba(232,236,255,0.62)', vijeHolle: 'rgba(232,236,255,0.22)', xham: 'rgba(16,21,43,0.72)',
  horizont: '#f2a877',
  krem: '#f4efe6', boje: '#1c2133', bojeZbehte: 'rgba(28,33,51,0.66)', vijeKrem: 'rgba(28,33,51,0.16)',
  sepia: '#e9dcc3',
  koka: '#8ea2ff', zemra: '#ff8fa6', barku: '#ffc061', duart: '#6fd08c',
  gabim: '#ff9a8a',
  /** The polish pass: the hairline between rows of one group (never around a card and inside it at once). */
  ndarese: 'rgba(232,236,255,0.13)',
  /** The track of a progress line and the still blocks of a screen that is loading. */
  shteg: 'rgba(232,236,255,0.16)',
  /** Phase 7: the first-steps panel over the figure (night, nearly opaque, so the text reads over the scene). */
  paneliMbiFigure: 'rgba(9,12,27,0.92)',
  /** Selected text in the reading page. */
  zgjedhje: 'rgba(142,162,255,0.38)',
} as const;

export const HAPESIRA = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const RREZE = { s: 10, m: 14, l: 22, rreth: 999 } as const;
/** Smallest touch target on any control. */
export const PREKJA_MIN = 48;

export const SHKRONJA = {
  /** Phase 9: Literata (OFL), the owner's choice on 6 Dec 2026; loaded by App before the first screen (src/kontrata/shkronjat.ts).
   *  Custom fonts do not take `fontWeight`/`fontStyle` on Android: pick the family instead and leave those out. */
  /** Reading text and quiet serif lines. */
  serif: 'Literata_400Regular',
  /** Screen titles and names (size xl and up, or anything that was serif + bold). */
  serifTitull: 'Literata_600SemiBold',
  /** A serif line in italics. */
  serifPjerret: 'Literata_400Regular_Italic',
  madhesi: { xs: 12, s: 14, m: 16, p: 17, l: 19, xl: 24, xxl: 32 },
  /** Small capital labels like "SOT · E DIEL": only over the figure. Inside the places a part has a serif title (`Seksion`). */
  etikete: { fontSize: 12, letterSpacing: 2, fontWeight: '600' as const, textTransform: 'uppercase' as const },
} as const;

/** Phase 9: the look of anything pressed, under the finger (opacity only, so nothing moves). Use as
 *  `style={({ pressed }) => [s.buton, pressed && SHTYPUR]}` on every Pressable. */
export const SHTYPUR = { opacity: 0.72 } as const;

/** Phase 9: how places and sheets arrive. Nothing moves when the phone asks for less motion (rule 5). */
export const KALIMI = { ms: 240, zhvendosja: 28 } as const;

/** Phase 9: the largest text scale where the space is fixed (the buttons and the card over the figure, chips in a row). Everywhere else
 *  text follows the phone's setting without a cap, and rows wrap instead of cutting. */
export const SHKALLA_MAKS = 1.3;

/** The polish pass: on a tablet the content keeps a comfortable measure instead of stretching from edge to edge. */
export const PERMBAJTJA_MAKS = 640;

/** The colour of each place on the figure, for the ink drop that marks an idea. */
export const NGJYRA_E_VENDIT = { koka: NGJYRA.koka, zemra: NGJYRA.zemra, barku: NGJYRA.barku, duart: NGJYRA.duart } as const;
