import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const rrenja = join(__dirname, '..');
const faqja = readFileSync(join(rrenja, 'assets/lexuesi/lexuesi.html'), 'utf8');
const burimi = readFileSync(join(rrenja, 'src/lexuesi/faqja/faqja.js'), 'utf8');

describe('Literata te faqet EPUB (faza 9)', () => {
  const PESHAT: [string, number, string][] = [['Literata_400Regular', 400, 'normal'], ['Literata_400Regular_Italic', 400, 'italic'], ['Literata_700Bold', 700, 'normal'], ['Literata_700Bold_Italic', 700, 'italic']];
  // the CSS is embedded as one JSON string (SHKRONJAT_CSS): decode it as the page does
  const css = (() => {
    const m = /var SHKRONJAT_CSS=("(?:[^"\\]|\\.)*");/.exec(faqja);
    return m ? (JSON.parse(m[1]) as string) : '';
  })();

  test.each(PESHAT)('%s is embedded as base64 @font-face', (skedari, pesha, stili) => {
    const b64 = readFileSync(join(rrenja, 'src/lexuesi/faqja/shkronjat', skedari + '.woff2')).toString('base64');
    const rregulla = css.split('\n').filter((r) => r.includes(b64));
    expect(rregulla).toHaveLength(1);
    expect(rregulla[0]).toContain("font-family:'Literata'");
    expect(rregulla[0]).toContain(`font-weight:${pesha}`);
    expect(rregulla[0]).toContain(`font-style:${stili}`);
    expect(rregulla[0]).toContain('data:font/woff2;base64,');
  });
  test('no network url in the font css', () => expect(css).not.toMatch(/url\((?!data:)/));
  test('the fonts reach every content document through the content hook', () => {
    expect(burimi).toMatch(/hooks\.content\.register\(function \(contents\) \{ futShkronjat\(contents\)/);
    expect(burimi).toContain('contents.addStylesheetCss(SHKRONJAT_CSS');
  });
  test('the EPUB theme names Literata first, then Georgia', () => {
    expect(burimi).toContain("'font-family': 'Literata, Georgia, serif'");
    expect(faqja).toContain("'font-family': 'Literata, Georgia, serif'");
  });
  test('the page CSP allows data: fonts only', () => expect(faqja).toContain("font-src blob: data:"));
});
