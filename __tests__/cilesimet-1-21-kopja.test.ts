// The copy as a file on a phone: a full phone is told as such and keeps no half-written file, and what the picker copied is always removed.
import { GabimDepoje } from '../src/kontrata/depo';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const platforma = (require('react-native') as Partial<typeof import('react-native')>).Platform?.OS;
const telefon = platforma === 'ios' || platforma === 'android' ? describe : describe.skip;

const mockD = { fshire: [] as string[], shkruar: [] as string[], prish: null as Error | null, lire: 10 * 1024 * 1024 * 1024, teksti: '', zgjedhur: null as any, ndare: [] as string[] };
jest.mock('expo-file-system', () => {
  class File {
    uri: string; exists = true;
    constructor(...p: any[]) { this.uri = p.map((x) => x.uri ?? x).join('/'); }
    get name() { return this.uri.split('/').pop(); }
    create() { /* made */ }
    async write(t: string) { if (mockD.prish) throw mockD.prish; mockD.shkruar.push(t); }
    async text() { return mockD.teksti; }
    delete() { this.exists = false; mockD.fshire.push(this.uri); }
  }
  return { File, Paths: { cache: { uri: 'cache', list: () => [] }, get availableDiskSpace() { return mockD.lire; } } };
});
jest.mock('expo-document-picker', () => ({ getDocumentAsync: async () => mockD.zgjedhur }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => true, shareAsync: async (u: string) => { mockD.ndare.push(u); } }));

telefon(`kopja (${platforma})`, () => {
  const kopja = () => require('../src/ekranet/kopja') as typeof import('../src/ekranet/kopja');
  const gabimi = async (f: () => Promise<unknown>): Promise<unknown> => { try { await f(); return null; } catch (e) { return e; } };
  beforeEach(() => { mockD.fshire = []; mockD.shkruar = []; mockD.ndare = []; mockD.prish = null; mockD.lire = 10 * 1024 * 1024 * 1024; mockD.zgjedhur = null; mockD.teksti = ''; });

  test('no room: the sentence says how much to free, the half-written file goes, and nothing is shared', async () => {
    mockD.prish = new Error('ENOSPC: no space left on device'); mockD.lire = 0;
    const e = await gabimi(() => kopja().ndajKopjen({ lloji: 'ngjyhja-kopje' } as any));
    expect(e).toBeInstanceOf(GabimDepoje);
    expect((e as GabimDepoje).mesazhi).toBe('S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.');
    expect(mockD.fshire).toHaveLength(1);
    expect(mockD.fshire[0]).toMatch(/ngjyhja-kopje-.*\.json$/);
    expect(mockD.ndare).toEqual([]);
  });
  test('another failure keeps its own error, so the screen says that the copy was not saved', async () => {
    mockD.prish = new Error('EACCES');
    expect(await gabimi(() => kopja().ndajKopjen({} as any))).toBe(mockD.prish);
    expect(mockD.fshire).toHaveLength(1);
  });
  test('with room the file is written and handed over', async () => {
    await kopja().ndajKopjen({ lloji: 'ngjyhja-kopje' } as any);
    expect(mockD.shkruar).toEqual(['{"lloji":"ngjyhja-kopje"}']);
    expect(mockD.ndare).toHaveLength(1);
    expect(mockD.fshire).toEqual([]);
  });
  test('a chosen file that is too large is refused, and the picker’s copy of it is removed', async () => {
    mockD.zgjedhur = { canceled: false, assets: [{ uri: 'cache/video.mp4', size: 900 * 1024 * 1024 }] };
    expect((await gabimi(() => kopja().zgjidhKopjen()) as GabimDepoje).mesazhi).toMatch(/shumë i madh/);
    expect(mockD.fshire).toEqual(['cache/video.mp4']);
  });
  test('a cut copy, and a file that holds only null, are answered; cancelling is null', async () => {
    mockD.zgjedhur = { canceled: false, assets: [{ uri: 'cache/k.json', size: 40 }] };
    mockD.teksti = '{"lloji":"ngjyhja-kopje","versioni":1,"li';
    expect((await gabimi(() => kopja().zgjidhKopjen()) as GabimDepoje).mesazhi).toMatch(/^Kjo kopje është e paplotë/);
    mockD.teksti = 'null';
    expect((await gabimi(() => kopja().zgjidhKopjen()) as GabimDepoje).mesazhi).toMatch(/^Ky skedar nuk është kopje/);
    mockD.teksti = '{"lloji":"ngjyhja-kopje"}';
    expect(await kopja().zgjidhKopjen()).toEqual({ lloji: 'ngjyhja-kopje' });
    expect(mockD.fshire).toHaveLength(3);
    mockD.zgjedhur = { canceled: true, assets: null };
    expect(await kopja().zgjidhKopjen()).toBeNull();
  });
});
