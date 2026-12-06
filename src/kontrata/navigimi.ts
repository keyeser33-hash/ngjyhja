// Contract: the places of the app, phases 1 and 2. Owner: orchestrator. The shell (App.tsx) owns the current place and the back button.
import type { Id } from './modeli';
import type { KodiFushes } from './plani';

/** A place inside a book: a PDF page or an EPUB CFI. */
export type VendiNeLiber = { faqja?: number; cfi?: string };

/** Version E: the figure is the centre; four sides around it. Front: Sot. Left: Thesari. Behind: Rruga. Right: Biblioteka. */
export type Ana = 'sot' | 'thesari' | 'rruga' | 'biblioteka';

export type Vendndodhja =
  | { ku: 'bota' }
  | { ku: Ana }
  /** Phase 5: the free shelf, opened from Biblioteka; back returns to Biblioteka. */
  | { ku: 'rafti' }
  /** Phase 6: the development plan (from Biblioteka), one field (from the plan), the reading history (from Sot). Back goes one step up. */
  | { ku: 'plani' }
  | { ku: 'fusha'; fusha: KodiFushes }
  | { ku: 'historia' }
  /** Phase 7: settings, from the small button on the figure; back returns to the figure. */
  | { ku: 'cilesimet' }
  /** `te`: open at a caught idea instead of the saved place (phase 2, from Thesari). Not a reading step: it never overwrites the saved place. */
  | { ku: 'lexim'; liberId: Id; te?: VendiNeLiber };

export const EMRAT_E_ANEVE: Record<Ana, string> = { sot: 'Sot', thesari: 'Thesari', rruga: 'Rruga', biblioteka: 'Biblioteka' };
/** Where each side sits around the figure, as the user sees it from the front. */
export const DREJTIMI_I_ANES: Record<Ana, 'perpara' | 'majtas' | 'pas' | 'djathtas'> = { sot: 'perpara', thesari: 'majtas', rruga: 'pas', biblioteka: 'djathtas' };
