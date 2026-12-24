// "Ruaj një kopje" without a screen, for the shield around the whole app (rule 139).
import type { Depo } from '../kontrata/depo';
import { ndajKopjen } from './kopja';

export async function ruajNjeKopje(depo: Depo): Promise<void> {
  await ndajKopjen(await depo.eksporto(new Date().toISOString()));
}
