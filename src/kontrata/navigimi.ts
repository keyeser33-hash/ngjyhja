// Contract: the places of the app, phase 1. Owner: orchestrator. The shell (App.tsx) owns the current place and the back button.
import type { Id } from './modeli';

/** Version E: the figure is the centre; four sides around it. Front: Sot. Left: Thesari. Behind: Rruga. Right: Biblioteka. */
export type Ana = 'sot' | 'thesari' | 'rruga' | 'biblioteka';

export type Vendndodhja =
  | { ku: 'bota' }
  | { ku: Ana }
  | { ku: 'lexim'; liberId: Id };

export const EMRAT_E_ANEVE: Record<Ana, string> = { sot: 'Sot', thesari: 'Thesari', rruga: 'Rruga', biblioteka: 'Biblioteka' };
/** Where each side sits around the figure, as the user sees it from the front. */
export const DREJTIMI_I_ANES: Record<Ana, 'perpara' | 'majtas' | 'pas' | 'djathtas'> = { sot: 'perpara', thesari: 'majtas', rruga: 'pas', biblioteka: 'djathtas' };
