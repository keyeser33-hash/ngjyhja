import type { Ref } from 'react';
import type { Boja, MesazhNgaSkena, MesazhPerSkenen } from '../kontrata/mesazhet';

export interface SkenaRef {
  /** Send a typed message to the scene. Invalid messages are dropped. */
  dergo(m: MesazhPerSkenen): void;
}

export interface SkenaProps {
  ref?: Ref<SkenaRef>;
  onMesazh(m: MesazhNgaSkena): void;
  /** Internal: the ink the scene's storage really holds (the bridge's own ideas), sent just before `gati`. */
  onBoja(b: Boja): void;
  /** The page asked to be restarted (material, hour or quality changed: the scene reads those only at start). */
  onRinis(): void;
  /** A restart is on its way: called before `onRinis`, while the old page still stands. */
  onRinisPret(): void;
  /** The scene could not be loaded or the page crashed. */
  onGabim(mesazhi: string): void;
}
