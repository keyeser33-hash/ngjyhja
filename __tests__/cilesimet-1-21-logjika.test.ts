// 1.23.0, the settings and the first steps without a screen: what is said about a copy, the hours to choose from, the steps seen again (rule 211).
import { GabimDepoje } from '../src/kontrata/depo';
import { LLOJI_I_KOPJES, type PermbledhjaERikthimit } from '../src/kontrata/kopja';
import {
  ASGJE_E_RE, KOPJA_E_PAPLOTE, KOPJA_ESHTE_BOSH, MESAZHI_I_FSHEHTE_KOPJES, dataEKopjes, fjaliaEKujteses, gabimiIDatesSeKopjes, kopjaEshteBosh, kopjaPasRikthimit, lexoKopjen, oretPerZgjedhje,
  rreshqitjaPer, rreshtatERikthimit, tekstiIKopjesSeFundit,
} from '../src/ekranet/logjikaECilesimeve';
import { TEKSTET_E_HAPAVE, etiketaEPikave, hapiTjeter, njoftimIHapit, saHapa } from '../src/ekranet/logjikaEHapave';
import { FJALIA_E_PAMJES } from '../src/ekranet/logjikaEPamjes';

const p = (o: Partial<PermbledhjaERikthimit> = {}): PermbledhjaERikthimit => ({ libra: 0, idete: 0, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0, ...o });
const TANI = new Date(2026, 11, 27, 9);
const kopje = (o: object = {}) => ({ lloji: LLOJI_I_KOPJES, versioni: 1, krijuar: '2026-12-20T08:00:00.000Z', libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [], ...o });
const mesazhi = (f: () => unknown): string => { try { f(); } catch (e) { expect(e).toBeInstanceOf(GabimDepoje); return (e as GabimDepoje).mesazhi; } return 'asnjë gabim'; };

describe('the date of the last copy', () => {
  test('a copy of last year says its year, one of this year does not', () => {
    expect(tekstiIKopjesSeFundit(new Date(2025, 11, 20, 12).toISOString(), TANI)).toBe('Kopja e fundit: 20 dhj 2025');
    expect(tekstiIKopjesSeFundit(new Date(2026, 0, 2, 12).toISOString(), TANI)).toBe('Kopja e fundit: 2 jan');
  });
  test('an answer that comes late never takes the date back, and a clock that was wrong does not hold it', () => {
    const para = '2026-12-27T07:30:41.000Z', pas = '2026-12-27T07:30:43.000Z';
    expect(dataEKopjes(null, para, TANI)).toBe(para);
    expect(dataEKopjes('2026-12-20T08:00:00.000Z', para, TANI)).toBe(para);
    expect(dataEKopjes(pas, para, TANI)).toBe(pas);
    expect(dataEKopjes('2031-01-01T00:00:00.000Z', para, TANI)).toBe(para);
  });
});

describe('what a restore says', () => {
  test('nothing added and damaged rows: not "everything was already here"', () => {
    expect(rreshtatERikthimit(p({ teAnashkaluara: 12 }))).toEqual(['Asgjë e re nuk u shtua.', '12 rreshta të dëmtuar u lanë jashtë.']);
    expect(rreshtatERikthimit(p())).toEqual([ASGJE_E_RE]);
  });
  test('a copy that holds nothing is called empty', () => {
    expect(kopjaEshteBosh(kopje())).toBe(true);
    expect(kopjaEshteBosh(kopje({ seancat: [{}] }))).toBe(false);
    expect(rreshtatERikthimit(p(), true)).toEqual([KOPJA_ESHTE_BOSH]);
  });
  test('a book whose place stayed as it is on this phone has its own line', () => {
    expect(rreshtatERikthimit(p({ idete: 2, vendetELena: 1 }))).toEqual(['U shtuan 2 ide.', '1 libër u la te vendi që ka tani në këtë telefon.']);
    expect(rreshtatERikthimit(p({ idete: 2, vendetELena: 3 }))[1]).toBe('3 libra u lanë te vendi që kanë tani në këtë telefon.');
  });
  test('an empty or a damaged file does not count as the last copy', () => {
    const ide = [{ ide: { id: 'a', kapur: '2026-12-19T08:00:00.000Z' } }];
    expect(kopjaPasRikthimit(kopje(), [], null, TANI)).toBeNull();
    expect(kopjaPasRikthimit(kopje({ idete: [{ id: 'a' }] }), ide, null, TANI, 1)).toBeNull();
    expect(kopjaPasRikthimit(kopje({ idete: [{ id: 'a' }] }), ide, null, TANI, 0)).toBe('2026-12-20T08:00:00.000Z');
  });
});

describe('the text of a picked file', () => {
  const e = JSON.stringify(kopje({ idete: [{ id: 'a', teksti: 'Ajo që qëndron në rrugë bëhet rruga.' }] }));
  test('a copy that was cut on its way is the right file, only not whole', () => {
    expect(mesazhi(() => lexoKopjen(e.slice(0, e.length / 2)))).toBe(KOPJA_E_PAPLOTE);
    expect(KOPJA_E_PAPLOTE).toContain('Merre përsëri nga vendi ku e ruajte.');
  });
  test('another file, an empty one, null and a bare number are not a copy', () => {
    for (const t of ['PK\u0003\u0004mimetypeapplication/epub+zip', '', 'null', '7', '{"x":']) expect(mesazhi(() => lexoKopjen(t))).toBe(MESAZHI_I_FSHEHTE_KOPJES);
  });
  test('a whole copy is read', () => { expect(lexoKopjen(e)).toEqual(JSON.parse(e)); });
});

test('the date that could not be written: the file is not blamed, and a full phone is named', () => {
  expect(gabimiIDatesSeKopjes(new GabimDepoje('Preferencat nuk u ruajtën. Provo përsëri.'))).toBe('Data e kopjes nuk u shënua. Provo përsëri.');
  expect(gabimiIDatesSeKopjes(new GabimDepoje('S’ka vend', 'Error: SQLITE_FULL: database or disk is full'))).toBe('Data e kopjes nuk u shënua. S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.');
});

describe('the reminder', () => {
  test('the hour is said as it is on Android 12 and later: around it', () => { expect(fjaliaEKujteses({ ora: 7, minuta: 0 })).toMatch(/^Çdo ditë rreth orës 07:00\./); });
  test('24 hours, each with the minutes set now', () => {
    const o = oretPerZgjedhje({ ora: 20, minuta: 15 });
    expect(o).toHaveLength(24);
    expect(o[0]).toEqual({ ora: 0, minuta: 15 });
    expect(o[7]).toEqual({ ora: 7, minuta: 15 });
  });
});

describe('how far the page moves to show a part of it', () => {
  test('what shows already does not move it', () => { expect(rreshqitjaPer(300, 50, 200, 400)).toBeNull(); expect(rreshqitjaPer(300, 50, 0, 0)).toBeNull(); });
  test('below: just enough to see its end; higher than the page: its beginning', () => {
    expect(rreshqitjaPer(826, 45, 300, 400)).toBe(826 + 45 + 12 - 400);
    expect(rreshqitjaPer(826, 600, 300, 400)).toBe(826);
  });
  test('above: its beginning', () => { expect(rreshqitjaPer(100, 50, 300, 400)).toBe(100); expect(rreshqitjaPer(-5, 50, 300, 400)).toBe(0); });
});

describe('the first steps', () => {
  test('seen again there are three, and the numbers say so', () => {
    expect(saHapa()).toBe(4); expect(saHapa(true)).toBe(3);
    expect(hapiTjeter(3, saHapa(true))).toBe(3);
    expect(etiketaEPikave(2, 3)).toBe('Hapi 2 nga 3');
    expect(njoftimIHapit(3, false, 3)).toBe('Hapi 3 nga 3. Pak çdo ditë.');
  });
  test('the first catch is taught as it is done: a word is held, then the whole sentence', () => {
    expect(TEKSTET_E_HAPAVE[1]).toContain('mbaj shtypur një fjalë të saj, prek «Gjithë fjalinë» dhe zgjidh ku jeton: Koka');
    expect(TEKSTET_E_HAPAVE[1]).not.toMatch(/mbaje? shtypur (një fjali|dhe)/);
  });
});

test('one kind of apostrophe', () => {
  for (const t of [...rreshtatERikthimit(p({ libraPaSkedar: 2 })), fjaliaEKujteses({ ora: 1, minuta: 0 }), FJALIA_E_PAMJES]) expect(t).not.toMatch(/\p{L}'\p{L}/u);
});
