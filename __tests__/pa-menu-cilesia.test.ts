// The quality check of the app without a menu (1.5.1): sentences that must agree, and the small rules behind what a page says or does when
// something is missing.
import { RINISJA_PAS_RENIES_MS, rinisetVete } from '../src/bota/logjika';
import { ideaESotme, njoftimiPasRikujtimit } from '../src/ekranet/logjika';
import { TITULLI_I_LISTES, TITUJT_E_HAPAVE, njoftimIHapit, titulliIHapit } from '../src/ekranet/logjikaEHapave';
import type { IdePerRikujtim, RikujtimetESotme } from '../src/kontrata/depo';
import {
  AFATI_NJOFTIMIT_ME_ZE_MS, AFATI_NJOFTIMIT_MS, GABIM_EPUB_I_PAVLEFSHEM, GABIM_LIBER_LETRE, GABIM_PA_SKEDAR, GABIM_PERGJITHSHEM, mundetProvohet, parsoMesazhin, tekstiISkajit,
  cilesimetEHapjes, cilesimetPasNdryshimit, nisTani,
} from '../src/lexuesi/logjika';
import { kufizoCilesimet, pareCilesimet } from '../src/te-dhenat/logjika';

const idePerSot = (id: string, teksti: string): IdePerRikujtim => ({
  ide: { id, liberId: 'l', vendi: 'koka', teksti, shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z' }, titulliLibrit: 'Meditime',
  rikujtim: { ideId: id, hapi: 0, radhaTjeter: '2026-12-02T10:00:00.000Z' },
});

describe('pas «E mbaj mend» dëgjohet fjalia tjetër', () => {
  test('another sentence waits: which one it is, then its words', () => {
    const r: RikujtimetESotme = { sot: [idePerSot('a', 'Qetësia është zgjedhje.'), idePerSot('b', 'Bëj një gjë sot.')], tjetra: null, kaIde: true };
    const t = njoftimiPasRikujtimit(r);
    expect(t).toMatch(/^Ideja tjetër/);
    expect(t).toContain(ideaESotme(r)!.numri!);
    expect(t).toMatch(/Qetësia është zgjedhje\.$/);
  });
  test('none left: the sentence of the empty page', () => {
    expect(njoftimiPasRikujtimit({ sot: [], tjetra: '2026-12-24T10:00:00.000Z', kaIde: true })).toMatch(/Asnjë ide për sot/);
  });
});

describe('hapat e parë ku ekrani i parë është listë', () => {
  test('step 2 does not teach a gesture there; the other steps are the same', () => {
    expect(titulliIHapit(2, true)).toBe(TITULLI_I_LISTES);
    expect(titulliIHapit(2)).toBe(TITUJT_E_HAPAVE[2]);
    for (const h of [1, 3, 4] as const) expect(titulliIHapit(h, true)).toBe(TITUJT_E_HAPAVE[h]);
    expect(njoftimIHapit(2, true)).toBe('Hapi 2 nga 4. Vendet janë një listë.');
  });
});

describe('faqja e figurës që telefoni e mbyll vetë', () => {
  test('one that had opened starts again by itself; one that never opened, or that keeps dying, is an error', () => {
    expect(rinisetVete(true, null, 5_000)).toBe(true);
    expect(rinisetVete(false, null, 5_000)).toBe(false);
    expect(rinisetVete(true, 5_000, 5_000 + RINISJA_PAS_RENIES_MS)).toBe(false);
    expect(rinisetVete(true, 5_000, 5_001 + RINISJA_PAS_RENIES_MS)).toBe(true);
  });
});

describe('lexuesi', () => {
  test('no page that way is said, and only for a way that exists', () => {
    expect(parsoMesazhin('{"t":"skaj","drejt":"para"}')).toEqual({ t: 'skaj', drejt: 'para' });
    expect(parsoMesazhin({ t: 'skaj', drejt: 'lart' })).toBeNull();
    expect(tekstiISkajit('para')).toBe('Je te fundi i librit.');
    expect(tekstiISkajit('mbrapa')).toBe('Je te fillimi i librit.');
  });
  test('trying again is offered only where it can help', () => {
    expect(mundetProvohet(GABIM_PERGJITHSHEM)).toBe(true);
    for (const m of [GABIM_PA_SKEDAR, GABIM_LIBER_LETRE, GABIM_EPUB_I_PAVLEFSHEM]) expect(mundetProvohet(m)).toBe(false);
  });
  test('the notice of a capture waits much longer for someone who has to find its button by ear', () => {
    expect(AFATI_NJOFTIMIT_ME_ZE_MS).toBeGreaterThanOrEqual(30_000);
    expect(AFATI_NJOFTIMIT_MS).toBe(5_000);
  });
});

describe('the letters of the book follow the phone until the reader chooses', () => {
  const BAZE = { tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 100 } as const;
  test('nothing chosen yet: the phone\'s text size, in the steps of the panel and within its bounds, never smaller than the base', () => {
    const me = (k: number) => cilesimetEHapjes({ ...BAZE, paZgjedhur: true }, k).madhesiaShkronjave;
    expect([0.85, 1, 1.3, 1.5, 2].map(me)).toEqual([100, 100, 130, 150, 160]);
    expect(me(Number.NaN)).toBe(100);
  });
  test('once something was chosen, the choice counts, also when it is the base', () => {
    expect(cilesimetEHapjes({ ...BAZE }, 2).madhesiaShkronjave).toBe(100);
    expect(cilesimetEHapjes({ ...BAZE, madhesiaShkronjave: 80 }, 1.5).madhesiaShkronjave).toBe(80);
  });
  test('a new theme or PDF zoom leaves the letters unchosen; their own buttons choose them', () => {
    const hapur = cilesimetEHapjes({ ...BAZE, paZgjedhur: true }, 1.5);
    expect(hapur).toEqual({ ...BAZE, madhesiaShkronjave: 150, paZgjedhur: true });
    const erret = cilesimetPasNdryshimit(hapur, { tema: 'erret' });
    expect(erret).toEqual({ ...hapur, tema: 'erret' });
    // stored and read again on a phone that has gone back to its normal size: the 150 does not stay
    const lexuar = pareCilesimet(JSON.stringify(kufizoCilesimet(erret)));
    expect(cilesimetEHapjes(lexuar, 1)).toEqual({ ...BAZE, tema: 'erret', paZgjedhur: true });
    expect(cilesimetEHapjes(lexuar, 1.3).madhesiaShkronjave).toBe(130);
    const zgjedhur = cilesimetPasNdryshimit(hapur, { madhesiaShkronjave: 120 });
    expect(zgjedhur).toEqual({ ...BAZE, madhesiaShkronjave: 120 });
    expect(pareCilesimet(JSON.stringify(kufizoCilesimet(zgjedhur)))).toEqual(zgjedhur);
  });
});

describe('the session reaches the store before the next screen reads', () => {
  test('the write starts at once, and a store that throws is a refusal, not a crash', async () => {
    const radha: string[] = [];
    const p = nisTani(() => { radha.push('shkruan'); return Promise.resolve(1); });
    radha.push('lexon');
    expect(radha).toEqual(['shkruan', 'lexon']);
    await expect(p).resolves.toBe(1);
    await expect(nisTani(() => { throw new Error('mbyllur'); })).rejects.toThrow('mbyllur');
  });
});
