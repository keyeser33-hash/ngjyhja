import { GabimDepoje, type IdeNeThesar, type LiberNeRaft } from '../src/kontrata/depo';
import type { Seanca } from '../src/kontrata/modeli';
import { FUSHAT, type KodiFushes, type VazoNeFushe } from '../src/kontrata/plani';
import { RAFTI_I_KURUAR, type LiberFalas } from '../src/kontrata/rafti';
import {
  celesiNePlan, diteMidis, etiketaEFushes, etiketaEVendit, etiketaEVeprimitTeFusha, falasPerFushe, fushaEHapur, gjendjaEVazos, hartaEBurimeve,
  hartaELibrave, idetePerFushe, leximiIFundPerFushe, libraPaVend, mesazhiIGabimit, numratPerFushe, pjesaELexuarEFushes, rekomandimet,
  sugjeroMbarimin, tekstiIGjendjes, tekstiINumrave, vazotENendarjes, veprimiIVazos, titulliIVazos, konfirmimiIHeqjesSeVazos, njoftimIHeqjes,
  kaKuruarPerFushe, tekstiBoshFalas, kaLiberNeRaft, gjendjaPaSkedar, eLexueshme, PA_SKEDAR_TEKST,
} from '../src/ekranet/logjikaEPlanit';

// Local-time dates, so the tests hold in any time zone (rule 24).
const d = (v: number, m: number, dita: number, ore = 12) => new Date(v, m - 1, dita, ore, 0, 0, 0);
const TANI = d(2026, 12, 6);

const liber = (id: string, o: { burimi?: string; mbaruar?: string | null; perqind?: number | null; ndryshuar?: string; titulli?: string; paSkedar?: boolean; lloji?: 'pdf' | 'epub' | 'leter' } = {}): LiberNeRaft => ({
  liber: { id, titulli: o.titulli ?? `Libri ${id}`, autori: null, lloji: o.lloji ?? 'epub', skedari: o.paSkedar ? null : 'x', faqeGjithsej: null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: o.mbaruar ?? null, burimi: o.burimi ?? null },
  pozicioni: o.perqind == null ? null : { liberId: id, faqja: null, cfi: null, perqind: o.perqind, ndryshuar: o.ndryshuar ?? '2026-12-01T10:00:00.000Z' },
});
let n = 0;
const vazo = (fusha: KodiFushes, nendarja: string, liberId: string | null, o: { titulli?: string; celesiFalas?: string | null; mbaruar?: string | null } = {}): VazoNeFushe => ({
  vazo: { id: `v${++n}`, fusha, nendarja, liberId, titulli: o.titulli ?? `Titull ${n}`, autori: null, celesiFalas: o.celesiFalas ?? null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: o.mbaruar ?? null },
  liberId,
});
const ide = (id: string, liberId: string): IdeNeThesar => ({ ide: { id, liberId, vendi: 'koka', teksti: 't', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z' }, titulliLibrit: null, autoriLibrit: null });
const seanca = (liberId: string, mbaroi: Date): Seanca => ({ id: `s${++n}`, liberId, filloi: mbaroi.toISOString(), mbaroi: mbaroi.toISOString(), sekonda: 600, ngaPerqind: 0, deriPerqind: 0.1, ide: 0 });
const kuruar = RAFTI_I_KURUAR.map((x) => ({ titulli: x.titulli, librat: [...x.librat] }));
const meditations = kuruar.flatMap((x) => x.librat).find((l) => l.celesi === 'gutenberg:2680') as LiberFalas;

describe('gjendja dhe etiketat e vazos', () => {
  it('radhë, lexim, lexuar nga libri dhe pozicioni', () => {
    const h = hartaELibrave([liber('a', { perqind: 0.38 }), liber('b', { mbaruar: '2026-12-04T09:00:00.000Z', perqind: 1 }), liber('c')]);
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', 'a'), h))).toBe('Në lexim · 38%');
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', 'b'), h))).toBe(`I lexuar · ${d(2026, 12, 4, 9).getDate()} dhj`);
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', 'c'), h))).toBe('Në radhë');
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', null), h))).toBe('Në radhë');
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', 'zzz'), h))).toBe('Në radhë');
  });
  it('libri i hequr nga rafti mbetet "I lexuar" nga kopja në vazo; libri në raft vendos vetë', () => {
    const h = hartaELibrave([liber('a', { perqind: 0.4 })]);
    const e = d(2026, 12, 4).toISOString();
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', null, { mbaruar: e }), h))).toBe('I lexuar · 4 dhj');
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', 'zzz', { mbaruar: e }), h))).toBe('I lexuar · 4 dhj');
    // The book is on the shelf: its own mark rules, the pot's copy is ignored.
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', 'a', { mbaruar: e }), h))).toBe('Në lexim · 40%');
  });
  it('përqindja në lexim priret poshtë: 99,5% nuk thotë 100%', () => {
    expect(tekstiIGjendjes({ lloji: 'lexim', perqind: 0.995 })).toBe('Në lexim · 99%');
    expect(tekstiIGjendjes({ lloji: 'lexim', perqind: 0.29 })).toBe('Në lexim · 29%');
    expect(tekstiIGjendjes({ lloji: 'lexim', perqind: 1 })).toBe('Në lexim · 100%');
    expect(tekstiIGjendjes({ lloji: 'lexim', perqind: 0 })).toBe('Në lexim · 0%');
  });
  it('"I lexuar" ka datën vendore në shqip', () => {
    const h = hartaELibrave([liber('b', { mbaruar: d(2026, 12, 4).toISOString() })]);
    expect(tekstiIGjendjes(gjendjaEVazos(vazo('mendja', 'qetesia', 'b'), h))).toBe('I lexuar · 4 dhj');
  });
  it('sugjeron mbarimin vetëm nga 95% dhe jo për të lexuarin', () => {
    expect(sugjeroMbarimin({ lloji: 'lexim', perqind: 0.94 })).toBe(false);
    expect(sugjeroMbarimin({ lloji: 'lexim', perqind: 0.95 })).toBe(true);
    expect(sugjeroMbarimin({ lloji: 'lexuar', kur: 'x' })).toBe(false);
    expect(sugjeroMbarimin({ lloji: 'radhe' })).toBe(false);
  });
  it('vetëm një prekje: Lexo, Shkarko ose asgjë', () => {
    const h = hartaELibrave([liber('a')]);
    expect(veprimiIVazos(vazo('mendja', 'qetesia', 'a'), h, kuruar)).toEqual({ lloji: 'lexo', liberId: 'a' });
    expect(veprimiIVazos(vazo('mendja', 'qetesia', null, { celesiFalas: 'gutenberg:2680' }), h, kuruar)).toEqual({ lloji: 'shkarko', liber: meditations });
    expect(veprimiIVazos(vazo('mendja', 'qetesia', null, { celesiFalas: 'gutenberg:99999' }), h, kuruar)).toMatchObject({ lloji: 'shkarko', liber: { celesi: 'gutenberg:99999', burimi: 'gutenberg' } });
    expect(veprimiIVazos(vazo('mendja', 'qetesia', null), h, kuruar)).toBeNull();
  });
  it('titulli vjen nga libri në raft, ndryshe nga kopja në vazo', () => {
    const h = hartaELibrave([liber('a', { titulli: 'Nga libri' })]);
    expect(titulliIVazos(vazo('mendja', 'qetesia', 'a', { titulli: 'Kopje' }), h)).toBe('Nga libri');
    expect(titulliIVazos(vazo('mendja', 'qetesia', null, { titulli: 'Kopje' }), h)).toBe('Kopje');
  });
  it('etiketat e vendit', () => {
    expect(etiketaEVendit('mendja', 'qetesia')).toBe('Mendja · Qetësia');
    expect(etiketaEVeprimitTeFusha(vazo('mendja', 'qetesia', 'a'))).toBe('Fusha: Mendja · Qetësia');
    expect(etiketaEVeprimitTeFusha(undefined)).toBe('Vendose në një fushë');
  });
  it('etiketa për lexuesin e ekranit ka presje, jo "·"', () => {
    expect(etiketaEVeprimitTeFusha(vazo('mendja', 'qetesia', 'a'), true)).toBe('Fusha: Mendja, Qetësia');
  });
  it('konfirmimi i heqjes nga fusha: "Libri mbetet në raft" vetëm kur ka libër në raft', () => {
    const h = hartaELibrave([liber('a')]);
    const meLiber = vazo('mendja', 'qetesia', 'a'), paLiber = vazo('mendja', 'qetesia', null);
    expect(kaLiberNeRaft(meLiber, h)).toBe(true);
    expect(kaLiberNeRaft(paLiber, h)).toBe(false);
    expect(kaLiberNeRaft(vazo('mendja', 'qetesia', 'zzz'), h)).toBe(false);
    expect(konfirmimiIHeqjesSeVazos('X', true)).toBe('Ta heq «X» nga fusha? Libri mbetet në raft.');
    expect(konfirmimiIHeqjesSeVazos('X', false)).toBe('Ta heq «X» nga fusha?');
    expect(njoftimIHeqjes('X', true)).toBe('«X» u hoq nga fusha. Libri mbetet në raft.');
    expect(njoftimIHeqjes('X', false)).toBe('«X» u hoq nga fusha.');
  });
  it('vazot e nënndarjes dhe librat pa vend', () => {
    const a = vazo('mendja', 'qetesia', 'a'), b = vazo('mendja', 'kuptimi', 'b'), c = vazo('trupi', 'gjumi', null);
    expect(vazotENendarjes([a, b, c], 'mendja', 'qetesia')).toEqual([a]);
    expect(libraPaVend([liber('a'), liber('b'), liber('z')], [a, b, c]).map((l) => l.liber.id)).toEqual(['z']);
  });
});

describe('numrat dhe rregulli i hapjes', () => {
  const h = hartaELibrave([liber('a', { perqind: 0.4 }), liber('b', { mbaruar: '2026-12-01T10:00:00.000Z' }), liber('c', { mbaruar: '2026-12-02T10:00:00.000Z' }), liber('e')]);
  const vazot = [vazo('mendja', 'qetesia', 'a'), vazo('mendja', 'qetesia', 'b'), vazo('mendja', 'kuptimi', 'c'), vazo('mendja', 'kuptimi', 'e'), vazo('njerezit', 'familja', null)];
  const numrat = numratPerFushe(vazot, h);
  it('numëron libra, në lexim dhe të lexuar', () => {
    expect(numrat.mendja).toEqual({ gjithsej: 4, neLexim: 1, teLexuara: 2 });
    expect(numrat.njerezit).toEqual({ gjithsej: 1, neLexim: 0, teLexuara: 0 });
    expect(numrat.trupi).toEqual({ gjithsej: 0, neLexim: 0, teLexuara: 0 });
    expect(Object.keys(numrat)).toHaveLength(7);
  });
  it('një vazo e lexuar pa libër në raft numërohet si e lexuar (kopja në vazo)', () => {
    const r = numratPerFushe([vazo('trupi', 'gjumi', null, { mbaruar: '2026-12-01T10:00:00.000Z' }), vazo('trupi', 'gjumi', 'a')], h);
    expect(r.trupi).toEqual({ gjithsej: 2, neLexim: 1, teLexuara: 1 });
  });
  it('tekstet e numrave', () => {
    expect(tekstiINumrave(numrat.mendja)).toBe('4 libra · 1 në lexim · 2 të lexuar');
    expect(tekstiINumrave({ gjithsej: 1, neLexim: 0, teLexuara: 1 })).toBe('1 libër · 1 i lexuar');
    expect(tekstiINumrave({ gjithsej: 0, neLexim: 0, teLexuara: 0 })).toBe('Ende pa libra');
  });
  it('shiriti është pjesa e librave të lexuar', () => {
    expect(pjesaELexuarEFushes(numrat.mendja)).toBe(0.5);
    expect(pjesaELexuarEFushes(numrat.trupi)).toBe(0);
  });
  it('katër fusha janë të hapura që në fillim; tri në mjegull hapen me vazon e parë', () => {
    const bosh = numratPerFushe([], h);
    expect(FUSHAT.filter((f) => fushaEHapur(f.kodi, bosh)).map((f) => f.kodi)).toEqual(['mendja', 'produktiviteti', 'trupi', 'biznesi']);
    expect(fushaEHapur('njerezit', numrat)).toBe(true);
    expect(fushaEHapur('paraja', numrat)).toBe(false);
    expect(fushaEHapur('bota', numrat)).toBe(false);
  });
  it('etiketa e fushës në mjegull dhe e hapur', () => {
    expect(etiketaEFushes('paraja', numrat)).toBe('Paraja. Në mjegull, kthjellohet me librin e parë.');
    expect(etiketaEFushes('mendja', numrat)).toBe('Mendja. 4 libra, 1 në lexim, 2 të lexuar.');
    expect(etiketaEFushes('mendja', numrat)).not.toContain('·');
  });
});

describe('libra falas', () => {
  it('vetëm me vendi.fusha të njëjtë, jo ata që janë në plan, nënndarja e kërkuar e para', () => {
    const mendja = falasPerFushe(kuruar, 'mendja', [], new Map());
    expect(mendja.length).toBeGreaterThan(2);
    expect(mendja.every((l) => l.vendi?.fusha === 'mendja')).toBe(true);
    const meKuptim = falasPerFushe(kuruar, 'mendja', [], new Map(), 'kuptimi');
    expect(meKuptim[0].vendi?.nendarja).toBe('kuptimi');
    expect(meKuptim).toHaveLength(mendja.length);
  });
  it('një libër me pot (me celesiFalas ose me librin e shkarkuar) nuk ofrohet më', () => {
    const v1 = vazo('mendja', 'qetesia', null, { celesiFalas: 'gutenberg:2680' });
    expect(falasPerFushe(kuruar, 'mendja', [v1], new Map()).some((l) => l.celesi === 'gutenberg:2680')).toBe(false);
    const h = hartaELibrave([liber('x', { burimi: 'gutenberg:10661' })]);
    const v2 = vazo('mendja', 'qetesia', 'x');
    expect([...celesiNePlan([v2], h)]).toEqual(['gutenberg:10661']);
    expect(falasPerFushe(kuruar, 'mendja', [v2], h).some((l) => l.celesi === 'gutenberg:10661')).toBe(false);
  });
  it('një fushë pa libra të kuruar jep listë bosh', () => {
    const vetemMendja = kuruar.map((x) => ({ ...x, librat: x.librat.filter((l) => l.vendi?.fusha === 'mendja') }));
    expect(falasPerFushe(vetemMendja, 'paraja', [], new Map())).toEqual([]);
  });
  it('"Libra falas për këtë fushë" ofrohet vetëm kur fusha ka libra të kuruar; teksti bosh pa "të tjerë" kur s\'ka pasur kurrë', () => {
    expect(kaKuruarPerFushe(kuruar, 'mendja')).toBe(true);
    expect(kaKuruarPerFushe([{ titulli: 'x', librat: [meditations] }], 'paraja')).toBe(false);
    expect(tekstiBoshFalas(true)).toBe('Nuk ka libra falas të tjerë për këtë fushë.');
    expect(tekstiBoshFalas(false)).toBe('Nuk ka libra falas për këtë fushë.');
  });
  it('hartaEBurimeve', () => {
    expect([...hartaEBurimeve([liber('a', { burimi: 'gutenberg:1' }), liber('b')]).entries()]).toEqual([['gutenberg:1', 'a']]);
  });
});

describe('idetë sipas fushës', () => {
  it('ideja -> libri -> vazoja; libri pa vazo nuk numërohet', () => {
    const vazot = [vazo('mendja', 'qetesia', 'a'), vazo('trupi', 'gjumi', 'b')];
    const r = idetePerFushe([ide('1', 'a'), ide('2', 'a'), ide('3', 'b'), ide('4', 'pa-vazo')], vazot);
    expect(r.mendja).toBe(2);
    expect(r.trupi).toBe(1);
    expect(r.bota).toBe(0);
  });
});

describe('ditët vendore', () => {
  it('diteMidis numëron datat vendore, jo orët', () => {
    expect(diteMidis(d(2026, 11, 15, 23), d(2026, 11, 16, 1))).toBe(1);
    expect(diteMidis(d(2026, 11, 15, 1), d(2026, 11, 15, 23))).toBe(0);
    expect(diteMidis(d(2026, 11, 15), d(2026, 12, 6))).toBe(21);
    expect(diteMidis(d(2026, 10, 20), d(2026, 11, 2))).toBe(13); // across the autumn clock change
  });
  it('leximi i fundit sipas fushës', () => {
    const vazot = [vazo('trupi', 'gjumi', 'a'), vazo('mendja', 'qetesia', 'b')];
    const r = leximiIFundPerFushe([seanca('a', d(2026, 11, 3)), seanca('a', d(2026, 11, 10)), seanca('zzz', d(2026, 12, 1))], vazot);
    expect(r.trupi?.getTime()).toBe(d(2026, 11, 10).getTime());
    expect(r.mendja).toBeUndefined();
  });
});

describe('rekomandimet', () => {
  const baza = { kuruar, tani: TANI, idete: [] as IdeNeThesar[], seancat: [] as Seanca[] };

  it('plani bosh: "Fillo me një fushë" me një libër falas për Mendjen, që hyn në vendin e kuruar', () => {
    const r = rekomandimet({ ...baza, vazot: [], libra: [] });
    expect(r).toHaveLength(1);
    expect(r[0].celesi).toBe('fillim');
    expect(r[0].tekst).toBe('Fillo me një fushë.');
    expect(r[0].rreshti2).toBe('Një libër falas për Mendjen: «Meditations»');
    expect(r[0].veprimi).toMatchObject({ lloji: 'shkarko', shtoNe: { fusha: 'mendja', nendarja: 'qetesia' } });
  });
  it('plani bosh me Meditations në raft pa vazo: e vë në vendin e kuruar, pastaj e hap (jo "Lexo" i thjeshtë)', () => {
    const r = rekomandimet({ ...baza, vazot: [], libra: [liber('m', { burimi: 'gutenberg:2680' })] });
    expect(r[0].veprimi).toEqual({ lloji: 'vendos', liberId: 'm', titulli: 'Meditations', shtoNe: { fusha: 'mendja', nendarja: 'qetesia' }, etiketa: 'Lexo' });
  });
  it('libri falas i fushës që ndodhet në raft pa vazo vihet në vendin e vet', () => {
    const a = liber('a', { mbaruar: '2026-12-01T10:00:00.000Z' });
    const r = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a')], libra: [a, liber('m', { burimi: 'gutenberg:2680' })], idete: [ide('1', 'a')] });
    expect(r[0].veprimi).toMatchObject({ lloji: 'vendos', liberId: 'm', shtoNe: { fusha: 'mendja' } });
  });
  it('"Vazhdo" nuk merr libër nga PRAGU_I_MBARIMIT; kalon te libri i radhës', () => {
    const libra = [liber('a', { perqind: 0.97, titulli: 'Pothuaj mbaruar' }), liber('b', { titulli: 'Tjetri' })];
    const vazot = [vazo('mendja', 'qetesia', 'a'), vazo('mendja', 'kuptimi', 'b')];
    const r = rekomandimet({ ...baza, vazot, libra, idete: [ide('1', 'a')] });
    expect(r[0].rreshti2).toBe('Libri i radhës: «Tjetri»');
    expect(r[0].veprimi).toMatchObject({ lloji: 'lexo', liberId: 'b', titulli: 'Tjetri' });
  });
  it('një vazo e lexuar nga kopja (libri i hequr) nuk është "e radhës" dhe nuk merr "Vazhdo"', () => {
    const vazot = [vazo('mendja', 'qetesia', null, { titulli: 'I hequr', mbaruar: '2026-12-01T10:00:00.000Z' }), vazo('mendja', 'kuptimi', 'b')];
    const r = rekomandimet({ ...baza, vazot, libra: [liber('b', { titulli: 'Tjetri' })], idete: [ide('1', 'b')] });
    expect(r[0].rreshti2).toBe('Libri i radhës: «Tjetri»');
  });
  it('karta e ideve: fusha me më shumë ide, libri në lexim ("Vazhdo")', () => {
    const libra = [liber('a', { perqind: 0.3, titulli: 'Zakonet' }), liber('b', { perqind: 0.5 })];
    const vazot = [vazo('mendja', 'qetesia', 'a'), vazo('trupi', 'gjumi', 'b')];
    const r = rekomandimet({ ...baza, vazot, libra, idete: [ide('1', 'a'), ide('2', 'a'), ide('3', 'b')] });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ celesi: 'ide', fusha: 'mendja', tekst: 'Te Mendja ke 2 ide nga librat e tu.', rreshti2: 'Vazhdo «Zakonet»', veprimi: { lloji: 'lexo', liberId: 'a', titulli: 'Zakonet', etiketa: 'Vazhdo' } });
  });
  it('barazim ideje: fusha e parë në FUSHAT', () => {
    const libra = [liber('a'), liber('b')];
    const r = rekomandimet({ ...baza, vazot: [vazo('trupi', 'gjumi', 'b'), vazo('mendja', 'qetesia', 'a')], libra, idete: [ide('1', 'b'), ide('2', 'a')] });
    expect(r[0].fusha).toBe('mendja');
  });
  it('me disa libra në lexim merret ai i lexuar së fundi', () => {
    const libra = [liber('a', { perqind: 0.2, ndryshuar: '2026-11-01T10:00:00.000Z' }), liber('b', { perqind: 0.2, ndryshuar: '2026-12-02T10:00:00.000Z' })];
    const vazot = [vazo('mendja', 'qetesia', 'a'), vazo('mendja', 'kuptimi', 'b')];
    const r = rekomandimet({ ...baza, vazot, libra, idete: [ide('1', 'a')] });
    expect(r[0].veprimi).toMatchObject({ lloji: 'lexo', liberId: 'b' });
  });
  it('pa libër në lexim: libri i radhës (Lexo kur është në raft, Shkarko kur është falas jashtë raftit, asgjë për titull)', () => {
    const a = liber('a', { mbaruar: '2026-12-01T10:00:00.000Z' }), b = liber('b', { titulli: 'Tjetri' });
    const r1 = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a'), vazo('mendja', 'kuptimi', 'b')], libra: [a, b], idete: [ide('1', 'a')] });
    expect(r1[0].rreshti2).toBe('Libri i radhës: «Tjetri»');
    expect(r1[0].veprimi).toMatchObject({ lloji: 'lexo', liberId: 'b' });
    const r2 = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a'), vazo('mendja', 'kuptimi', null, { titulli: 'Meditations', celesiFalas: 'gutenberg:2680' })], libra: [a], idete: [ide('1', 'a')] });
    expect(r2[0].veprimi).toMatchObject({ lloji: 'shkarko', shtoNe: null });
    const r3 = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a'), vazo('mendja', 'kuptimi', null, { titulli: 'Për më vonë' })], libra: [a], idete: [ide('1', 'a')] });
    expect(r3[0].rreshti2).toBe('Libri i radhës: «Për më vonë»');
    expect(r3[0].veprimi).toBeNull();
  });
  it('libri i radhës: më parë ai që hapet tani, pastaj ai falas, pastaj titulli (edhe kur titulli u shtua më herët)', () => {
    const a = liber('a', { mbaruar: '2026-12-01T10:00:00.000Z' }), m = liber('m', { titulli: 'Meditations' });
    const titull = vazo('mendja', 'psikologjia', null, { titulli: 'Për më vonë' });
    const falas = vazo('mendja', 'kuptimi', null, { titulli: 'The Republic', celesiFalas: 'gutenberg:1497' });
    const r1 = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a'), titull, falas, vazo('mendja', 'qetesia', 'm')], libra: [a, m], idete: [ide('1', 'a')] });
    expect(r1[0]).toMatchObject({ rreshti2: 'Libri i radhës: «Meditations»', veprimi: { lloji: 'lexo', liberId: 'm' } });
    const r2 = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a'), titull, falas], libra: [a], idete: [ide('1', 'a')] });
    expect(r2[0]).toMatchObject({ rreshti2: 'Libri i radhës: «The Republic»', veprimi: { lloji: 'shkarko' } });
  });
  it('gjithçka e lexuar: një libër falas i fushës që s\'është në plan', () => {
    const a = liber('a', { mbaruar: '2026-12-01T10:00:00.000Z' });
    const r = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a')], libra: [a], idete: [ide('1', 'a')] });
    expect(r[0].rreshti2).toMatch(/^Një libër falas për Mendjen: «/);
    expect(r[0].veprimi?.lloji).toBe('shkarko');
  });
  it('fushë pa libër falas të mbetur: vetëm fjalia, pa veprim', () => {
    const a = liber('a', { mbaruar: '2026-12-01T10:00:00.000Z' });
    const r = rekomandimet({ ...baza, kuruar: [{ titulli: 'x', librat: [meditations] }], vazot: [vazo('paraja', 'kursimi', 'a')], libra: [a], idete: [ide('1', 'a')] });
    expect(r[0]).toMatchObject({ fusha: 'paraja', tekst: 'Te Paraja ke 1 ide nga librat e tu.', rreshti2: null, veprimi: null });
  });
  it('ftesa vjen në 21 ditë e jo në 20, pa fjalë faji', () => {
    const vazot = [vazo('trupi', 'gjumi', 'a')];
    const libra = [liber('a')];
    const dite21 = rekomandimet({ ...baza, vazot, libra, seancat: [seanca('a', d(2026, 11, 15))] });
    expect(dite21).toHaveLength(1);
    expect(dite21[0]).toMatchObject({ celesi: 'ftese', fusha: 'trupi', tekst: 'Fusha Trupi të pret. Ke lexuar aty për herë të fundit më 15 nën.', veprimi: null });
    expect(rekomandimet({ ...baza, vazot, libra, seancat: [seanca('a', d(2026, 11, 16))] })).toEqual([]);
  });
  it('ftesa zgjedh fushën e lënë më gjatë; fusha pa vazo ose pa seancë nuk ftohet', () => {
    const vazot = [vazo('trupi', 'gjumi', 'a'), vazo('biznesi', 'shitja', 'b'), vazo('mendja', 'qetesia', 'c')];
    const libra = [liber('a'), liber('b'), liber('c')];
    const r = rekomandimet({ ...baza, vazot, libra, seancat: [seanca('a', d(2026, 10, 20)), seanca('b', d(2026, 9, 1))] });
    expect(r.map((x) => x.fusha)).toEqual(['biznesi']);
    expect(r[0].tekst).toBe('Fusha Biznesi të pret. Ke lexuar aty për herë të fundit më 1 sht.');
  });
  it('një seancë e një libri pa vazo nuk bën ftesë', () => {
    expect(rekomandimet({ ...baza, vazot: [vazo('trupi', 'gjumi', 'a')], libra: [liber('a')], seancat: [seanca('zzz', d(2026, 1, 1))] })).toEqual([]);
  });
  it('radha ide, ftesë; "Fillo me një fushë" vetëm kur plani nuk ka asnjë vazo (pra kurrë bashkë me dy të parat)', () => {
    const me = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a'), vazo('trupi', 'gjumi', 'b')], libra: [liber('a', { perqind: 0.2 }), liber('b')], idete: [ide('1', 'a')], seancat: [seanca('b', d(2026, 10, 1))] });
    expect(me.map((x) => x.celesi)).toEqual(['ide', 'ftese']);
    // An empty plan: ideas and sessions of books with no pot count nowhere, so only the start card is left.
    const bosh = rekomandimet({ ...baza, vazot: [], libra: [liber('x')], idete: [ide('1', 'x')], seancat: [seanca('x', d(2020, 1, 1))] });
    expect(bosh.map((x) => x.celesi)).toEqual(['fillim']);
  });
  it('asnjë ide, asnjë seancë, por plan me libra: asnjë kartë (nuk shpikim)', () => {
    expect(rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'a')], libra: [liber('a')] })).toEqual([]);
  });
});

describe('mesazhet', () => {
  it('mesazhi i depos ose rezerva', () => {
    expect(mesazhiIGabimit(new GabimDepoje('Titulli mungon.'), 'rezervë')).toBe('Titulli mungon.');
    expect(mesazhiIGabimit(new Error('x'), 'rezervë')).toBe('rezervë');
  });
});

describe('libra pa skedar (rikthyer nga kopja)', () => {
  const pa = liber('p', { paSkedar: true, burimi: 'gutenberg:2680', perqind: 0.4 });
  const paPaBurim = liber('q', { paSkedar: true, perqind: 0.4 });
  const leter = liber('l', { lloji: 'leter', paSkedar: true });

  it('një libër pa skedar nuk lexohet; ai prej letre lexohet', () => {
    const h = hartaELibrave([pa, leter, liber('a')]);
    expect(eLexueshme(vazo('mendja', 'qetesia', 'p'), h)).toBe(false);
    expect(eLexueshme(vazo('mendja', 'qetesia', 'l'), h)).toBe(true);
    expect(eLexueshme(vazo('mendja', 'qetesia', 'a'), h)).toBe(true);
    expect(eLexueshme(vazo('mendja', 'qetesia', null), h)).toBe(false);
  });
  it('vazoja: libri falas pa skedar merr Shkarko, ai i zgjedhur nuk merr veprim dhe thotë pse', () => {
    const h = hartaELibrave([pa, paPaBurim]);
    expect(veprimiIVazos(vazo('mendja', 'qetesia', 'p'), h, kuruar)).toEqual({ lloji: 'shkarko', liber: meditations });
    expect(veprimiIVazos(vazo('mendja', 'qetesia', 'q'), h, kuruar)).toBeNull();
    expect(gjendjaPaSkedar(vazo('mendja', 'qetesia', 'q'), h)).toBe(PA_SKEDAR_TEKST);
    expect(PA_SKEDAR_TEKST).toBe('Pa skedar · zgjidhe te Biblioteka');
    expect(gjendjaPaSkedar(vazo('mendja', 'qetesia', 'p'), h)).toBe(PA_SKEDAR_TEKST);
    expect(gjendjaPaSkedar(vazo('mendja', 'qetesia', null), h)).toBeNull();
    expect(gjendjaPaSkedar(vazo('mendja', 'qetesia', 'zzz'), h)).toBeNull();
  });
  it('harta e burimeve nuk e ka librin pa skedar: karta falas thotë Shkarko, jo Lexo', () => {
    expect(hartaEBurimeve([pa]).size).toBe(0);
    const r = rekomandimet({ ...{ vazot: [], idete: [], seancat: [], kuruar, tani: TANI }, libra: [pa] });
    expect(r[0].veprimi).toMatchObject({ lloji: 'shkarko', etiketa: 'Shkarko' });
  });
  it('karta e ideve nuk thotë "Vazhdo" për një libër që nuk hapet', () => {
    const baza = { idete: [ide('1', 'q')], seancat: [], kuruar, tani: TANI };
    const r = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'q')], libra: [paPaBurim] });
    expect(r[0].rreshti2).not.toContain('Vazhdo');
    expect(r[0].veprimi?.lloji).not.toBe('lexo');
    // A readable second book wins over the file-less one in line.
    const r2 = rekomandimet({ ...baza, vazot: [vazo('mendja', 'qetesia', 'q'), vazo('mendja', 'kuptimi', 'a')], libra: [paPaBurim, liber('a')] });
    expect(r2[0].veprimi).toMatchObject({ lloji: 'lexo', liberId: 'a' });
    // A file-less book in reading with a curated source is offered the download, never "Vazhdo".
    const r3 = rekomandimet({ ...baza, idete: [ide('1', 'p')], vazot: [vazo('mendja', 'qetesia', 'p')], libra: [pa] });
    expect(r3[0].rreshti2).not.toContain('Vazhdo');
    expect(r3[0].veprimi).toMatchObject({ lloji: 'shkarko' });
  });
});
