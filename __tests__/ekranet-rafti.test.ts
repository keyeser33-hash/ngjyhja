import { GabimDepoje } from '../src/kontrata/depo';
import type { LiberNeRaft } from '../src/kontrata/depo';
import { RAFTI_I_KURUAR, type LiberFalas } from '../src/kontrata/rafti';
import {
  MESAZHET_E_RAFTIT, eVjeter, etiketaEButonit, gjendjaEKartes, kerkimiMeRezultate, meLiberin, meShkarkim, mesazhiIGabimit,
  ndertoHartenERaftit, njoftimIKerkimit, njoftimIShkarkimit, pyetjaEPastruar, rreshtiAutorGjuhe, seksionetEShfaqura, tekstiPaRezultate,
} from '../src/ekranet/logjikaERaftit';

// These test the screen's pure helpers only. The screen itself (stale answers, abort on leaving, independent downloads) is checked in the
// web walk-through (provat/web/faza-5/f6-rafti.js), not here.

const l1: LiberFalas = { celesi: 'gutenberg:1', burimi: 'gutenberg', titulli: 'A', autori: null, gjuha: 'en', faqja: 'https://x/1' };
const l2: LiberFalas = { ...l1, celesi: 'gutenberg:2', titulli: 'B' };
const neRaft = (id: string, burimi?: string | null, skedari: string | null = 'x') => ({ liber: { id, burimi, lloji: 'epub', skedari } } as unknown as LiberNeRaft);

describe('harta e raftit', () => {
  it('ndërton celesi -> id vetëm nga librat me burim', () => {
    const h = ndertoHartenERaftit([neRaft('a', 'gutenberg:1'), neRaft('b'), neRaft('c', null), neRaft('d', '')]);
    expect([...h.entries()]).toEqual([['gutenberg:1', 'a']]);
  });
  it('një libër pa skedar nuk hyn në hartë: karta e tij thotë Shkarko', () => {
    const h = ndertoHartenERaftit([neRaft('a', 'gutenberg:1', null), neRaft('b', 'gutenberg:2')]);
    expect([...h.keys()]).toEqual(['gutenberg:2']);
    expect(gjendjaEKartes(l1, h, {})).toEqual({ lloji: 'gati' });
  });
  it('meLiberin nuk ndryshon hartën e vjetër', () => {
    const h = new Map([['x', '1']]);
    const h2 = meLiberin(h, 'y', '2');
    expect(h.size).toBe(1);
    expect(h2.get('y')).toBe('2');
  });
});

describe('gjendja e kartës', () => {
  it('Shkarko, shkarkim, gabim, Lexo', () => {
    const bosh = new Map<string, string>();
    expect(gjendjaEKartes(l1, bosh, {})).toEqual({ lloji: 'gati' });
    let r = meShkarkim({}, l1.celesi, { lloji: 'shkarkim' });
    expect(gjendjaEKartes(l1, bosh, r)).toEqual({ lloji: 'shkarkim' });
    expect(gjendjaEKartes(l2, bosh, r)).toEqual({ lloji: 'gati' });
    r = meShkarkim(r, l1.celesi, { lloji: 'gabim', mesazhi: 'm' });
    expect(gjendjaEKartes(l1, bosh, r)).toEqual({ lloji: 'gabim', mesazhi: 'm' });
    expect(gjendjaEKartes(l1, new Map([[l1.celesi, 'id1']]), r)).toEqual({ lloji: 'neRaft', liberId: 'id1' });
    expect(meShkarkim(r, l1.celesi, null)).toEqual({});
  });
  it('meShkarkim ndryshon vetëm kartën e dhënë', () => {
    const r = meShkarkim(meShkarkim({}, l1.celesi, { lloji: 'shkarkim' }), l2.celesi, { lloji: 'shkarkim' });
    expect(Object.keys(r)).toHaveLength(2);
    expect(Object.keys(meShkarkim(r, l1.celesi, null))).toEqual([l2.celesi]);
  });
  it('etiketat e butonit', () => {
    expect(etiketaEButonit({ lloji: 'gati' }, 'T')).toContain('Shkarko');
    expect(etiketaEButonit({ lloji: 'neRaft', liberId: '1' }, 'T')).toContain('Lexo');
    expect(etiketaEButonit({ lloji: 'gabim', mesazhi: 'm' }, 'T')).toBe('Provo ta shkarkosh përsëri «T»');
  });
  it('njoftimet për lexuesin e ekranit (iPhone nuk ka rajone të gjalla)', () => {
    const k = { pyetja: 'Emerson', burimi: 'gutenberg' } as const;
    expect(njoftimIKerkimit({ lloji: 'rezultate', libra: [l1] }, k)).toBe('U gjet 1 libër.');
    expect(njoftimIKerkimit({ lloji: 'rezultate', libra: [l1, l2] }, k)).toBe('U gjetën 2 libra.');
    expect(njoftimIKerkimit({ lloji: 'bosh' }, k)).toBe(tekstiPaRezultate(k));
    expect(njoftimIKerkimit({ lloji: 'gabim', mesazhi: 'm' }, k)).toBe('m');
    expect(njoftimIKerkimit({ lloji: 'ngarkim' }, k)).toBeNull();
    expect(njoftimIKerkimit({ lloji: 'kuruar' }, k)).toBeNull();
    expect(njoftimIShkarkimit('T', null)).toBe('«T» u shtua në raft.');
    expect(njoftimIShkarkimit('T', 'gabim')).toBe('gabim');
  });
});

describe('mesazhet dhe tekstet', () => {
  it('mesazhi nga GabimDepoje, përndryshe rezerva', () => {
    expect(mesazhiIGabimit(new GabimDepoje('Wikisource nuk e dha librin.'))).toBe('Wikisource nuk e dha librin.');
    expect(mesazhiIGabimit(new GabimDepoje('  '))).toBe(MESAZHET_E_RAFTIT.gabimLidhjeje);
    expect(mesazhiIGabimit(new Error('boom'))).toBe('Nuk u lidh dot. Provo përsëri.');
    expect(mesazhiIGabimit(null, 'r')).toBe('r');
  });
  it('rreshti autor · gjuha lë jashtë pjesët që mungojnë', () => {
    expect(rreshtiAutorGjuhe('Marcus Aurelius', 'anglisht')).toBe('Marcus Aurelius · anglisht');
    expect(rreshtiAutorGjuhe(null, 'shqip')).toBe('shqip');
    expect(rreshtiAutorGjuhe('X', null)).toBe('X');
    expect(rreshtiAutorGjuhe(null, null)).toBeNull();
  });
});

describe('kërkimi', () => {
  it('pyetja e pastruar; bosh kthen te rafti', () => {
    expect(pyetjaEPastruar('  stoik ')).toBe('stoik');
    expect(pyetjaEPastruar('   ')).toBe('');
  });
  it('rezultatet bosh bëhen "bosh"', () => {
    expect(kerkimiMeRezultate([])).toEqual({ lloji: 'bosh' });
    expect(kerkimiMeRezultate([l1])).toEqual({ lloji: 'rezultate', libra: [l1] });
  });
  it('eVjeter: vetëm numri i kërkimit të fundit vlen', () => {
    expect(eVjeter(2, 3)).toBe(true);
    expect(eVjeter(3, 3)).toBe(false);
  });
  it('rafti i kuruar ka seksione me libra', () => {
    const x = seksionetEShfaqura(RAFTI_I_KURUAR);
    expect(x.map((s) => s.titulli)).toEqual(['Në shqip', 'Mendja e qetë', 'Koha dhe puna', 'Trupi dhe pushimi', 'Njerëzit afër', 'Paraja dhe tregtia', 'Pushteti dhe qyteti', 'Shqipëria dhe bota']);
    expect(seksionetEShfaqura([{ titulli: 'bosh', librat: [] }])).toEqual([]);
  });
  it('rafti i kuruar: çelësa të ndryshëm, burime të njohura, të gjithë me autor, gjuhë, përshkrim dhe faqe', () => {
    const t = RAFTI_I_KURUAR.flatMap((x) => x.librat);
    expect(new Set(t.map((l) => l.celesi)).size).toBe(t.length);
    for (const l of t) {
      expect(l.celesi).toMatch(/^(gutenberg:[1-9][0-9]*|wikisource:mul:[^/]+)$/);
      expect(l.autori && l.gjuha && l.pershkrimi).toBeTruthy();
      expect(l.faqja).toMatch(/^https:\/\/(www\.gutenberg\.org\/ebooks\/[0-9]+|wikisource\.org\/wiki\/.+)$/);
    }
    // left out on purpose: still under copyright in Albania (Hesse d. 1962; Giles' translation, d. 1958)
    expect(t.map((l) => l.celesi)).not.toEqual(expect.arrayContaining(['gutenberg:2500']));
    expect(t.map((l) => l.celesi)).not.toEqual(expect.arrayContaining(['gutenberg:132']));
  });
});
