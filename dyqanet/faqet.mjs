// Builds the two public pages the stores ask for: the privacy policy and the help page, each in Albanian and English.
//   node dyqanet/faqet.mjs            -> dyqanet/faqet/ (needs the name and the contact in src/kontrata/botuesi.json)
//   node dyqanet/faqet.mjs --provo X  -> folder X, with a clearly marked sample name, only to look at
// Nothing is published by this script. Node reads the .ts files itself (22.18 or newer).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerHooks } from 'node:module';

const KETU = dirname(fileURLToPath(import.meta.url));
// privatesia.ts imports its JSON the way Metro and TypeScript want it; Node asks for the type to be said.
registerHooks({ load: (url, k, tjetri) => tjetri(url, url.endsWith('.json') ? { ...k, format: 'json', importAttributes: { type: 'json' } } : k) });
const { BOTUESI, DATA_E_POLITIKES, POLITIKA, pjesaEKontaktit } = await import('../src/kontrata/privatesia.ts');
const { POLICY, contactPart } = await import('./privatesia-en.ts');
const { NDIHMA } = await import('./ndihma.ts');

const provo = process.argv.indexOf('--provo');
const b = provo > 0 ? { ...BOTUESI, emri: BOTUESI.emri ?? '[EMRI YT]', kontakti: BOTUESI.kontakti ?? '[KONTAKTI YT]' } : BOTUESI;
if (!b.emri || !b.kontakti) {
  console.error('Mungon emri ose kontakti te src/kontrata/botuesi.json. Faqet nuk u ndërtuan.');
  process.exit(1);
}
const dalja = provo > 0 ? resolve(process.argv[provo + 1] ?? 'faqet-prove') : join(KETU, 'faqet');

const e = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kontakti = (s) => e(s).replace(e(b.kontakti), /^[^\s@]+@[^\s@]+$/.test(b.kontakti) ? `<a href="mailto:${e(b.kontakti)}">${e(b.kontakti)}</a>` : e(b.kontakti));
const pjesa = (x) => `<h2>${e(x.titulli)}</h2>${x.tekstet.map((t) => `<p>${kontakti(t)}</p>`).join('')}${x.pikat ? `<ul>${x.pikat.map((t) => `<li>${e(t)}</li>`).join('')}</ul>` : ''}${x.pas ? `<p>${e(x.pas)}</p>` : ''}`;

const STILI = `:root{color-scheme:light dark;--f:#f4efe6;--t:#1c2133;--z:#5b6072;--v:#d9d2c4;--l:#3f4fae}
@media (prefers-color-scheme:dark){:root{--f:#10152b;--t:#e8ecff;--z:#a7aecb;--v:#2a3358;--l:#a9b7ff}}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--t);font:17px/1.6 Literata,Georgia,"Times New Roman",serif}
main{max-width:40rem;margin:0 auto;padding:2.5rem 1.25rem 4rem}nav{font-size:.95rem;color:var(--z)}
section+section{margin-top:3.5rem;padding-top:2.5rem;border-top:1px solid var(--v)}
h1{font-size:1.9rem;line-height:1.2;margin:.75rem 0 .25rem;text-wrap:balance}h2{font-size:1.15rem;line-height:1.35;margin:2rem 0 .4rem}
p{margin:.5rem 0}ul{margin:.5rem 0;padding-left:1.2rem}li{margin:.3rem 0;overflow-wrap:anywhere}time{color:var(--z)}
a{color:var(--l)}a:focus-visible{outline:2px solid currentColor;outline-offset:3px}`;
const faqe = (titulli, sq, en) => `<!DOCTYPE html>
<html lang="sq"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(titulli)}</title><style>${STILI}</style></head>
<body><main><nav><a href="#sq">Shqip</a> · <a href="#en" lang="en">English</a></nav>
<section id="sq">${sq}</section>
<section id="en" lang="en">${en}</section>
</main></body></html>
`;
const politika = (p, k) => `<h1>Ngjyhja: ${e(p.titulli.toLowerCase())}</h1><time datetime="${DATA_E_POLITIKES}">${e(p.dataELexueshme)}</time><p>${e(p.hyrja)}</p>${[...p.pjeset, k].map(pjesa).join('')}`;
const ndihma = (titulli, pyetjet, fundi) => `<h1>${e(titulli)}</h1>${pyetjet.map((x) => `<h2>${e(x.pyetja)}</h2><p>${e(x.pergjigja)}</p>`).join('')}${pjesa(fundi)}<p><a href="privatesia.html">${titulli.startsWith('Ngjyhja: n') ? 'Politika e privatësisë' : 'Privacy policy'}</a></p>`;

mkdirSync(dalja, { recursive: true });
writeFileSync(join(dalja, 'privatesia.html'), faqe('Ngjyhja: politika e privatësisë', politika(POLITIKA, pjesaEKontaktit(b)), politika(POLICY, contactPart(b))));
writeFileSync(join(dalja, 'ndihma.html'), faqe('Ngjyhja: ndihmë',
  ndihma('Ngjyhja: ndihmë', NDIHMA.sq, { titulli: 'Nuk e gjete përgjigjen?', tekstet: [`Shkruaj te ${b.kontakti}.`] }),
  ndihma('Ngjyhja: help', NDIHMA.en, { titulli: 'Did not find the answer?', tekstet: [`Write to ${b.kontakti}.`] })));
console.log('U ndërtuan:', dalja);
