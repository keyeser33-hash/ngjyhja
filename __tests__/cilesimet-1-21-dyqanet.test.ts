// 1.23.0: the help page and the store texts against the app itself (rule 71). The labels come from the code, so a renamed one fails here.
import { readFileSync } from 'fs';
import { join } from 'path';
import { NDIHMA } from '../dyqanet/ndihma';
import { TITULLI_I_PAMJES } from '../src/ekranet/logjikaEPamjes';

const tekstet = require('../dyqanet/tekstet.js');
const { version } = require('../package.json') as { version: string };
const kodi = (f: string): string => readFileSync(join(__dirname, '../src', f), 'utf8');
const gjithe = (g: 'sq' | 'en'): string => NDIHMA[g].map((x) => `${x.pyetja}\n${x.pergjigja}`).join('\n');

test.each(['sq', 'en'] as const)('the help (%s) uses the names that stand on the buttons', (g) => {
  for (const [f, emri] of [['lexuesi/Kapja.tsx', 'Gjithë fjalinë'], ['ekranet/EkraniHapatEPare.tsx', 'Kam një kopje'], ['ekranet/EkraniCilesimet.tsx', 'Ruaj një kopje'], ['ekranet/EkraniCilesimet.tsx', 'Rikthe nga një kopje']]) {
    expect(kodi(f)).toContain(emri);
    expect(gjithe(g)).toContain(`“${emri}”`);
  }
  expect(gjithe(g)).toContain(`“${TITULLI_I_PAMJES}”`);
});

test('where the data is: the phone, and the phone’s own copy when it is on', () => {
  for (const g of ['sq', 'en'] as const) { const f = NDIHMA[g][NDIHMA[g].length - 1].pergjigja; expect(f).toContain('Google'); expect(f).toContain('iCloud'); }
});

test('the store texts say how a sentence is kept, and that sentences bring the colour', () => {
  const { apple, google } = tekstet;
  for (const t of [apple.pershkrimi, google.sq.plot]) { expect(t).toContain('Mbaj shtypur një fjalë, prek «Gjithë fjalinë»'); expect(t).not.toContain('Një prekje dhe fjalia ruhet'); }
  expect(google['en-US'].plot).not.toContain('One tap keeps');
  expect(apple.promocioni).not.toContain('ndërsa lexon');
  expect(apple.shenime).toContain('Gjithë fjalinë');
  expect(apple.shenime).toContain(TITULLI_I_PAMJES);
});

// The number comes from package.json, as in store.config.js, so a version raised without its text fails here and not while it is being sent. Until this
// round's own number stands there, its text is looked at by name.
test('what is new: the version of the app has its text, short enough for both stores', () => {
  const v = version.localeCompare('1.23.0', undefined, { numeric: true }) < 0 ? '1.23.0' : version;
  expect(Object.keys(tekstet.apple.risite)).toContain(v);
  const r: string = tekstet.apple.risite[v];
  expect(r.trim()).not.toBe('');
  expect([...r].length).toBeLessThanOrEqual(500);
  expect(r).not.toMatch(/\p{Extended_Pictographic}|falas/u);
});
