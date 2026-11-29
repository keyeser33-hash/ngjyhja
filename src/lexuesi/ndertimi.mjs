// Builds assets/lexuesi/lexuesi.html: one offline page with pdf.js, its worker, epub.js and our reader script inlined.
// Run: node src/lexuesi/ndertimi.mjs   (needs the dev packages pdfjs-dist and epubjs from node_modules)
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

const html = lexo('src/lexuesi/faqja/faqja.html')
  .replace('/*CSS*/', () => lexo('src/lexuesi/faqja/faqja.css'))
  .replace('/*PDFJS*/', () => pa(pdf))
  .replace('/*PDFWORKER*/', () => pa(puntori))
  .replace('/*JSZIP*/', () => pa(jszip))
  .replace('/*EPUBJS*/', () => pa(epub))
  .replace('/*FAQJA*/', () => pa(lexo('src/lexuesi/faqja/faqja.js')));

mkdirSync(join(rrenja, 'assets/lexuesi'), { recursive: true });
writeFileSync(join(rrenja, 'assets/lexuesi/lexuesi.html'), html);
console.log('assets/lexuesi/lexuesi.html', (html.length / 1024).toFixed(0) + ' KB');
