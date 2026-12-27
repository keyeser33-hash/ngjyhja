// What the phone's file list copied before it failed is taken away: only its own folder in the cache, and never with an error for the reader.
const mockDosja = { exists: true, list: jest.fn(), hapur: [] as unknown[][] };
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'CACHE' },
  Directory: class { constructor(...a: unknown[]) { mockDosja.hapur.push(a); } get exists() { return mockDosja.exists; } list() { return mockDosja.list(); } },
}));

// The phone's own file by its full name: the web has another one beside it.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { hiqMbetjetEZgjedhesit, pergatitSkedarin } = require('../src/ekranet/skedari.ts') as typeof import('../src/ekranet/skedari');

test('the store gets the file\'s own address as the phone gave it', async () => {
  const uri = 'content://com.android.externalstorage.documents/document/primary%3ADownload%2Fa.epub';
  expect(await pergatitSkedarin({ name: 'a.epub', uri, size: 7, lastModified: 0 } as never)).toEqual({ emri: 'a.epub', madhesia: 7, uri });
});

test('the copies go one by one; a folder that is not there, or a file that will not go, is no error', () => {
  const paralajmerimi = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const a = { delete: jest.fn() }, b = { delete: jest.fn() };
  mockDosja.list.mockReturnValue([a, b]);
  hiqMbetjetEZgjedhesit();
  expect(mockDosja.hapur).toEqual([['CACHE', 'DocumentPicker']]);
  expect([a.delete.mock.calls.length, b.delete.mock.calls.length]).toEqual([1, 1]);
  mockDosja.exists = false; mockDosja.list.mockClear();
  hiqMbetjetEZgjedhesit();
  expect(mockDosja.list).not.toHaveBeenCalled();
  mockDosja.exists = true; mockDosja.list.mockReturnValue([{ delete: () => { throw new Error('EACCES'); } }]);
  expect(() => hiqMbetjetEZgjedhesit()).not.toThrow();
  expect(paralajmerimi).toHaveBeenCalled();
  paralajmerimi.mockRestore();
});
