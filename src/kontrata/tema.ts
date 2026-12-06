// Contract: the visual tokens of the app, taken from the finished logo. Owner: orchestrator. Screens use these; no colour literals elsewhere.
export const NGJYRA = {
  nate: '#10152b', nateThelle: '#090c1b', nateLart: '#1b2347',
  vije: '#e8ecff', vijeZbehte: 'rgba(232,236,255,0.62)', vijeHolle: 'rgba(232,236,255,0.22)', xham: 'rgba(16,21,43,0.72)',
  horizont: '#f2a877',
  krem: '#f4efe6', boje: '#1c2133', bojeZbehte: 'rgba(28,33,51,0.66)', vijeKrem: 'rgba(28,33,51,0.16)',
  sepia: '#e9dcc3',
  koka: '#8ea2ff', zemra: '#ff8fa6', barku: '#ffc061', duart: '#6fd08c',
  gabim: '#ff9a8a',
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
  /** Reading and titles: the phone's serif. */
  serif: 'serif',
  madhesi: { xs: 12, s: 14, m: 16, l: 19, xl: 24, xxl: 32 },
  /** Small capital labels like "SOT · E DIEL". */
  etikete: { fontSize: 12, letterSpacing: 2, fontWeight: '600' as const, textTransform: 'uppercase' as const },
} as const;
