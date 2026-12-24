// Contract: a book that another app opens with Ngjyhja or sends to it (rule 123). Owner: orchestrator. On Android the file arrives as one address
// that plugins/HapMe.kt writes: `ngjyhja://hap-me?uri=<content://…>&emri=<name>`. Everything in it comes from another app, so nothing here is
// believed: only a `content://` address is a file, and the name is only ever a title (the copy gets a name of our own, src/te-dhenat/depo.ts).
import type { SkedarIZgjedhur } from './depo';

const KOKA = 'ngjyhja://hap-me?';
const EMRI_MAKS = 300;

export function skedariNgaLidhja(url: string | null | undefined): SkedarIZgjedhur | null {
  if (typeof url !== 'string' || !url.startsWith(KOKA)) return null;
  let uri = '', emri = '';
  try {
    for (const pjesa of url.slice(KOKA.length).split('&')) {
      const i = pjesa.indexOf('=');
      if (i < 0) continue;
      const vlera = decodeURIComponent(pjesa.slice(i + 1));
      if (pjesa.slice(0, i) === 'uri' && uri === '') uri = vlera;
      else if (pjesa.slice(0, i) === 'emri' && emri === '') emri = vlera;
    }
  } catch { return null; } // a broken percent code
  if (!/^content:\/\/[^/]/.test(uri)) return null;
  return { emri: emri.slice(0, EMRI_MAKS), madhesia: null, uri };
}
