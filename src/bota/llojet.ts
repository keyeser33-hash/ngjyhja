import type { Ref } from 'react';
import type { Boja, MesazhNgaSkena, MesazhPerSkenen } from '../kontrata/mesazhet';
import type { FillimiISkenes } from './ura';

export interface SkenaRef {
  /** Send a typed message to the scene. Invalid messages are dropped. */
  dergo(m: MesazhPerSkenen): void;
}

export interface SkenaProps {
  ref?: Ref<SkenaRef>;
  /** What the app knows now; asked each time a page is about to start, so the page starts from it (rule 95). */
  fillimi(): FillimiISkenes;
  onMesazh(m: MesazhNgaSkena): void;
  /** Internal: the ink the scene's storage really holds (the bridge's own ideas), sent just before `gati`. */
  onBoja(b: Boja): void;
  /** The page asked to be restarted (material, hour or quality changed: the scene reads those only at start). */
  onRinis(): void;
  /** A restart is on its way: called before `onRinis`, while the old page still stands. */
  onRinisPret(): void;
  /** The scene could not be loaded, or its page crashed and did not come back. */
  onGabim(): void;
}
