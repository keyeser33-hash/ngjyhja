// Builds the offline reader pages: assets/lexuesi/lexuesi.html with pdf.js, its worker, epub.js and our reader script inlined, and lexuesi-epub.html,
// the same page without what only a PDF needs. Always both together.
// Run: node src/lexuesi/ndertimi.mjs   (needs the dev packages pdfjs-dist and epubjs from node_modules)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rrenja = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lexo = (p) => readFileSync(join(rrenja, p), 'utf8');

/** Turns a minified ES module ending in `export{a as B,c}` into a classic script that sets globalThis[emri]. */
function ngaModuli(burimi, emri) {
  const hyrja = burimi.lastIndexOf('export{');
  if (hyrja < 0) throw new Error('no export list in ' + emri);
  const fundi = burimi.indexOf('}', hyrja);
  const lista = burimi.slice(hyrja + 7, fundi).split(',').filter(Boolean).map((p) => {
    const [vjeter, , ri] = p.split(' ');
    return ri ? `${ri}:${vjeter}` : vjeter;
  });
  const trupi = burimi.slice(0, hyrja) + burimi.slice(fundi + 1);
  return `(function(){${trupi.replace(/import\.meta\.url/g, 'location.href')}\n;globalThis.${emri}={${lista.join(',')}};})();`;
}
const pa = (s) => s.replace(/<\/script/gi, '<\\/script');

const pdf = ngaModuli(lexo('node_modules/pdfjs-dist/legacy/build/pdf.min.mjs'), 'pdfjsLib');
// the worker file already sets globalThis.pdfjsWorker; pdf.js then runs it on the main thread (no Worker, no blob)
const puntori = ngaModuli(lexo('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs'), 'pdfjsWorkerModule');
const jszip = lexo('node_modules/jszip/dist/jszip.min.js');
const epub = lexo('node_modules/epubjs/dist/epub.min.js').replace(/\/\/# sourceMappingURL=.*$/m, '');

// Literata (OFL) as base64 @font-face rules, injected into every EPUB content document by faqja.js (futShkronjat).
const SHKRONJAT = [['Literata_400Regular', 400, 'normal'], ['Literata_400Regular_Italic', 400, 'italic'], ['Literata_700Bold', 700, 'normal'], ['Literata_700Bold_Italic', 700, 'italic']];
const shkronjatCss = SHKRONJAT.map(([skedari, pesha, stili]) => {
  const b64 = readFileSync(join(rrenja, 'src/lexuesi/faqja/shkronjat', skedari + '.woff2')).toString('base64');
  return `@font-face{font-family:'Literata';font-weight:${pesha};font-style:${stili};font-display:block;src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
}).join('\n');

const PJESET = ['fjalia', 'anet', 'stilet', 'arkivi', 'pdf', 'pdfFaqe', 'faqja']; // our own parts, in src/lexuesi/faqja/; faqja last, it uses the others
const VETEM_PDF = ['anet', 'pdf', 'pdfFaqe']; // the ones that only a PDF needs
// The decoders of scanned pages, for pdf.js to find in the page itself (pdf.js in faqja/, dekoderat), with the licences they come under.
const wasm = (p) => 'node_modules/pdfjs-dist/wasm/' + p;
const dekoderat = `/*!\n${['LICENSE_PDFJS_JBIG2', 'LICENSE_JBIG2', 'LICENSE_PDFJS_OPENJPEG', 'LICENSE_OPENJPEG'].map((l) => `${l}\n${lexo(wasm(l)).replaceAll('*/', '* /')}`).join('\n')}\n*/\nvar NGJ_DEKODERAT=${JSON.stringify(Object.fromEntries(['jbig2.wasm', 'openjpeg.wasm'].map((d) => [d, readFileSync(join(rrenja, wasm(d))).toString('base64')])))};`;
/** One page out of the parts. The page for an EPUB leaves out pdf.js, its worker and what only a PDF needs: three quarters of the text, read again at every opening. */
function faqja(skedari, vetemEpub) {
  let paGjurma = lexo('src/lexuesi/faqja/faqja.html');
  if (vetemEpub) paGjurma = paGjurma.replace('<script>/*PDFJS*/</script>\n', '').replace('<script>/*PDFWORKER*/</script>\n', '').replace(" 'wasm-unsafe-eval'", ''); // WebAssembly is pdf.js's alone
  paGjurma = paGjurma
    .replace('/*SHKRONJAT*/', () => JSON.stringify(shkronjatCss))
    .replace('/*CSS*/', () => (vetemEpub ? ['faqja'] : ['faqja', 'pdf']).map((e) => lexo(`src/lexuesi/faqja/${e}.css`)).join('\n'))
    .replace('/*PDFJS*/', () => pa(pdf))
    .replace('/*PDFWORKER*/', () => pa(puntori))
    .replace('/*JSZIP*/', () => pa(jszip))
    .replace('/*EPUBJS*/', () => pa(epub))
    .replace('/*FAQJA*/', () => pa([...(vetemEpub ? [] : [dekoderat]), ...PJESET.filter((e) => !(vetemEpub && VETEM_PDF.includes(e))).map((e) => lexo(`src/lexuesi/faqja/${e}.js`))].join('\n')))
    .replace(/\r\n?/g, '\n'); // as the browser reads it, or the hashes would not match

  // Only these scripts may run, each named by its hash. A script inside a book has no hash here, so it is refused (faqja.js, renderTo).
  const gjurmat = [...paGjurma.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  const html = paGjurma.replace('/*GJURMAT*/', () => gjurmat.join(' '));

  mkdirSync(join(rrenja, 'assets/lexuesi'), { recursive: true });
  writeFileSync(join(rrenja, 'assets/lexuesi', skedari), html);
  console.log('assets/lexuesi/' + skedari, (html.length / 1024).toFixed(0) + ' KB');
}
faqja('lexuesi.html', false); // every kind of book
faqja('lexuesi-epub.html', true);
