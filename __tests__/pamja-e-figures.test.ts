// 1.11.0: the look of the figure chosen by hand (rules 144 and 145): the contract against the scene itself, what is stored, and the words of the sheet.
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { LENDET, oraNeTeme, urdhriPerSkenen } from '../src/bota/ura';
import { fillimiIRreshtit, oretEPamjes, pllakatEGjendjes, pllakatELendes } from '../src/ekranet/logjikaEPamjes';
import { PREFERENCAT_BAZE } from '../src/kontrata/aplikacioni';
import { njeHapMbrapa, thellesia } from '../src/kontrata/navigimi';
import { DRITAT, GJENDJET, LENDET_E_FIGURES, PAMJA_SIPAS_LEXIMIT, pamjaEVlefshme, rreshtiIPamjes } from '../src/kontrata/pamjaEZgjedhur';
import { bashkoPreferencat, parePreferencat } from '../src/te-dhenat/logjika';

const skena = readFileSync(join(__dirname, '../assets/skena/ngjyhja-bota.html'), 'utf8');

describe('against the scene', () => {
  test('every material of the scene is offered once, under the scene\'s own name', () => {
    const mat = skena.slice(skena.indexOf("q: { name: 'Qelq'") - 4, skena.indexOf('const MOODS'));
    const teSkenes = Object.fromEntries([...mat.matchAll(/^\s*([a-z]): \{ name: '([^']+)'/gm)].map((m) => [m[1], m[2]]));
    expect(Object.fromEntries(LENDET_E_FIGURES.map((l) => [l.celesi, l.emri]))).toEqual(teSkenes);
    expect([...LENDET].sort()).toEqual(LENDET_E_FIGURES.map((l) => l.celesi).sort());
  });
  test('the scene has a button for each, reached by data-m, and one for "sipas leximit"', () => {
    expect(skena).toContain("b.dataset.m = 'auto'");
    expect(skena).toContain('b.dataset.m = k; b.title = MAT[k].name');
    expect(skena).toContain("b.addEventListener('click', () => setMaterial(k)); $('#mats').appendChild(b);");
  });
  test('each hour is another light, and each is one the scene knows', () => {
    const temat = DRITAT.map((d) => oraNeTeme(d.ore));
    expect(new Set(temat).size).toBe(DRITAT.length);
    const teSkenes = /const THEMES = (\[\[.*?\]\]);/.exec(skena)![1];
    for (const t of temat) expect(teSkenes).toContain(`['${t}',`);
  });
  test('the states carry the scene\'s own names', () => {
    for (const g of GJENDJET) expect(skena).toContain(`name: '${g.emri}'`);
  });
  test('every state and every material has its picture', () => {
    const skedaret = readdirSync(join(__dirname, '../assets/pamja')).sort();
    expect(skedaret).toEqual([...GJENDJET.map((g) => `${g.celesi}.jpg`), ...LENDET_E_FIGURES.map((l) => `lenda-${l.celesi}.jpg`)].sort());
  });
});

describe('the message', () => {
  test('a state goes under the scene\'s own name; none means the reading; anything else is refused', () => {
    expect(GJENDJET.map((g) => urdhriPerSkenen({ t: 'gjendja', gjendja: g.celesi }))).toEqual(['today', 'reading', 'idea', 'away', 'done'].map((v) => ({ k: 'gjendja', v })));
    expect(urdhriPerSkenen({ t: 'gjendja', gjendja: null })).toEqual({ k: 'gjendja', v: '' });
    expect(urdhriPerSkenen({ t: 'gjendja', gjendja: 'tjeter' as never })).toBeNull();
  });
});

describe('what is stored', () => {
  test('a choice is read back; a part that is not known falls back to the reading', () => {
    expect(pamjaEVlefshme({ lenda: 's', ora: 19 })).toEqual({ lenda: 's', ora: 19 });
    expect(pamjaEVlefshme({ lenda: 'z', ora: 19 })).toEqual({ lenda: null, ora: 19 });
    expect(pamjaEVlefshme({ lenda: 's', ora: 18.2 })).toEqual({ lenda: 's', ora: null });
    for (const x of [null, undefined, 's', 7, []]) expect(pamjaEVlefshme(x)).toBeNull();
  });
  test('it stays through other changes, and choosing nothing leaves nothing behind', () => {
    const me = bashkoPreferencat(PREFERENCAT_BAZE, { pamja: { lenda: 'r', ora: null } });
    expect(me.pamja).toEqual({ lenda: 'r', ora: null });
    expect(bashkoPreferencat(me, { tingulli: true }).pamja).toEqual({ lenda: 'r', ora: null });
    expect(parePreferencat(JSON.stringify(me)).pamja).toEqual({ lenda: 'r', ora: null });
    const pa = bashkoPreferencat(me, { pamja: PAMJA_SIPAS_LEXIMIT });
    expect('pamja' in pa).toBe(false);
    expect('pamja' in parePreferencat('{"pamja":{"lenda":"zz"}}')).toBe(false);
    expect(() => bashkoPreferencat(me, { pamja: 'r' as never })).toThrow();
  });
});

describe('the sheet', () => {
  test('it stands inside the settings', () => {
    expect(njeHapMbrapa({ ku: 'pamja' })).toEqual({ ku: 'cilesimet' });
    expect(thellesia({ ku: 'pamja' })).toBe(2);
  });
  test('each row begins with leaving it to the reading, and every choice says what it is', () => {
    expect(pllakatEGjendjes().map((p) => p.celesi)).toEqual([null, 'qetesi', 'perqendrim', 'frymezim', 'pritje', 'kremtim']);
    expect(pllakatELendes()).toHaveLength(19);
    expect(pllakatELendes()[0].celesi).toBeNull();
    expect(oretEPamjes().map((o) => o.emri)).toEqual(['Sipas diellit', 'Mëngjes', 'Ditë', 'Muzg', 'Natë']);
    for (const p of [...pllakatEGjendjes(), ...pllakatELendes()]) expect(p.etiketa.startsWith(p.emri)).toBe(true);
  });
  test('the row in the settings says what is chosen', () => {
    expect(rreshtiIPamjes(PAMJA_SIPAS_LEXIMIT, null)).toBe('Zgjidh gjendjen, lëndën dhe orën');
    expect(rreshtiIPamjes({ lenda: 's', ora: 19 }, 'pritje')).toBe('Pritje · Smerald · Muzg');
    expect(rreshtiIPamjes({ lenda: null, ora: 12 }, null)).toBe('Ditë');
  });
  test('a row opens where its choice stands', () => {
    expect(fillimiIRreshtit(0, 88)).toBe(0);
    expect(fillimiIRreshtit(9, 88)).toBe(748);
  });
});
