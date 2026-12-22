// The scene's page as the phone opens it: the width of the phone, no request to the web, the scene's own typefaces (contract rule 69).
import { readFileSync } from 'fs';
import { join } from 'path';
import { PAMJA_E_TELEFONIT, STILI_I_HOSTIT, meSkriptNeKrye, pergatitSkenen } from '../src/bota/parapergatitja';
import { skriptiIFillimit } from '../src/bota/ura';

const lexo = (emri: string): string => readFileSync(join(__dirname, '../assets/skena', emri), 'utf8');
const SKENA = lexo('ngjyhja-bota.html');
const SHKRONJAT = lexo('shkronjat.html');
/** Addresses the page could load; the SVG namespace is a name, not a request. */
const adresat = (html: string): string[] =>
  (html.match(/https?:\/\/[^\s"'()<>\\]+/g) ?? []).filter((a) => !a.startsWith('http://www.w3.org/'));

describe('skena në telefon', () => {
  const gati = pergatitSkenen(SKENA, SHKRONJAT);

  test('skedari i skenës vetë nuk e ka gjerësinë e telefonit dhe kërkon shkronja nga rrjeti', () => {
    // When the scene itself gains these, the host's patch must go: two viewport tags or two sets of typefaces.
    expect(SKENA).not.toMatch(/name=["']?viewport/i);
    expect(SKENA.match(/<link\b/gi)).toHaveLength(1);
    expect(adresat(SKENA).every((a) => a.startsWith('https://fonts.googleapis.com/'))).toBe(true);
  });

  test('hapet me gjerësinë e telefonit, para stileve të skenës', () => {
    expect(gati.split(PAMJA_E_TELEFONIT)).toHaveLength(2);
    expect(gati.indexOf(PAMJA_E_TELEFONIT)).toBeLessThan(gati.indexOf('@media'));
    expect(gati).toContain(STILI_I_HOSTIT);
  });

  test('arrin skajet e ekranit: rregulli i hostit peshon më shumë se kufiri i skenës', () => {
    expect(SKENA).toMatch(/\n\.app\{[^}]*max-width:430px/);
    expect(STILI_I_HOSTIT).toMatch(/body \.app\{[^}]*max-width:none/);
    expect(STILI_I_HOSTIT).toContain('body{margin:0}');
  });

  test('nga 900 pikë hiqet pamja e tavolinës: as shënime anash, as figurë në kartë', () => {
    const gjere = SKENA.match(/@media \(min-width:900px\)\{([\s\S]*?)\n\}/)![1]; // what the scene changes there, rule by rule
    expect([...gjere.matchAll(/^\s*(\.\w+)\{/gm)].map((m) => m[1])).toEqual(['.wrap', '.app', '.map']);
    expect(STILI_I_HOSTIT).toContain('body .map{display:none}');
    expect(STILI_I_HOSTIT).toMatch(/body \.app\{width:100%;[^}]*height:100%;border:0;border-radius:0\}/);
    expect(STILI_I_HOSTIT).toMatch(/body \.wrap\{grid-template-columns:minmax\(0,1fr\);[^}]*padding:0\}/);
  });

  test('nuk kërkon asgjë nga rrjeti', () => {
    expect(gati).not.toMatch(/<link\b/i);
    expect(adresat(gati)).toEqual([]);
  });

  test('i mban tri shkronjat e skenës', () => {
    const kerkuar = [...decodeURIComponent(SKENA.match(/<link\b[^>]*>/i)![0]).matchAll(/family=([^:&"]+)/g)].map((m) => m[1].replace(/\+/g, ' '));
    expect(kerkuar.sort()).toEqual(['Bodoni Moda', 'EB Garamond', 'Manrope']);
    for (const f of kerkuar) expect(gati).toMatch(new RegExp(`font-family:\\s*['"]?${f}`));
  });

  test('pjesa tjetër e skenës mbetet shkronjë për shkronjë', () => {
    const pas = SKENA.slice(SKENA.indexOf('<style'));
    expect(gati.endsWith(pas)).toBe(true);
  });

  test('pa shkronjat hapet prapë, pa rrjet', () => {
    const pa = pergatitSkenen(SKENA, null);
    expect(adresat(pa)).toEqual([]);
    expect(pa).toContain(PAMJA_E_TELEFONIT);
  });

  test('$ te teksti nuk lexohet si shenjë e zëvendësimit', () => {
    expect(pergatitSkenen('<title>a</title><p>b</p>', '<style>/*$&$1*/</style>')).toContain('/*$&$1*/');
  });

  test('faqe pa titull', () => {
    expect(pergatitSkenen('<p>b</p>', null)).toMatch(/viewport.*[\s\S]*<p>b<\/p>$/);
  });
});

describe('meSkriptNeKrye', () => {
  const skripti = skriptiIFillimit({ boja: { koka: 1, zemra: 0, barku: 0, duart: 0 }, figura: { baza: 'pritje', damare: 1 } }, true);
  test('the script stands before every script of the scene, whole, and nothing in it ends it early', () => {
    const f = meSkriptNeKrye(pergatitSkenen(SKENA, null), skripti);
    expect(f.indexOf('<script>')).toBe(f.indexOf(skripti) - '<script>'.length);
    expect(skripti).not.toMatch(/<\/script|<!--/i);
    expect(f.length).toBeGreaterThan(SKENA.length);
  });
  test('a page without a title still gets it first', () => {
    expect(meSkriptNeKrye('<p>b</p>', 'var a = "$&";')).toBe('<script>var a = "$&";</script><p>b</p>');
  });
});
