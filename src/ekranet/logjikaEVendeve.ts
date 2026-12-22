// The names of the four places on the figure, said beside their colour (a colour alone does not say it to everyone).
import type { Vendi } from '../kontrata/mesazhet';
import { VENDET } from '../kontrata/ndihmese';

export function emriIVendit(v: Vendi): string { return VENDET.find((x) => x.vendi === v)?.emri ?? ''; }
