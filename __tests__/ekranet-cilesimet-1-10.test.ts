// The list of errors as it is shown and as it leaves the phone (rule 139).
import { rreshtiIGabimit, tekstiPerTuDerguar, titulliIGabimeve } from '../src/ekranet/logjikaEGabimeve';

const g = { kur: new Date(2026, 11, 24, 9, 5).toISOString(), vendi: 'biblioteka', mesazhi: 'TypeError: x', rruga: ['f main.bundle:1:2'], versioni: '1.10.0', sa: 3 };

test('a row: when, where, what, how many times', () => {
  expect(rreshtiIGabimit(g, new Date(2026, 11, 24))).toBe('24 dhj 09:05 · biblioteka · TypeError: x · 3 herë');
  expect(rreshtiIGabimit({ ...g, kur: 'jo', sa: 1 }, new Date(2026, 11, 24))).toBe('biblioteka · TypeError: x');
  expect(titulliIGabimeve(3)).toBe('Gabimet e shënuara: 3');
});

test('what is sent: version, platform and the rows', () => {
  expect(tekstiPerTuDerguar([g], '1.10.0', 'android 34')).toBe(`Ngjyhja 1.10.0 · android 34\n${g.kur} · biblioteka · 1.10.0 · TypeError: x (×3)\n  f main.bundle:1:2`);
});

describe('a ready file to the phone’s share list', () => {
  const platforma = (require('react-native') as Partial<typeof import('react-native')>).Platform?.OS;
  const skedar = { uri: 'file:///c/ngjyhja.zip', emri: 'ngjyhja.zip', mime: 'application/zip' };
  const mockNdare: unknown[] = [];
  let mockKa = true;
  jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => mockKa, shareAsync: async (...a: unknown[]) => { mockNdare.push(a); } }));

  test('a phone opens its list; a browser and a phone without one say so plainly', async () => {
    const { ndajSkedarin } = require('../src/ekranet') as typeof import('../src/ekranet');
    if (platforma !== 'ios' && platforma !== 'android') { // the Node project resolves the web files too
      await expect(ndajSkedarin(skedar)).rejects.toMatchObject({ mesazhi: 'Skedari dërgohet vetëm nga telefoni.' });
      return;
    }
    await ndajSkedarin(skedar);
    expect(mockNdare).toEqual([[skedar.uri, { mimeType: 'application/zip', dialogTitle: 'ngjyhja.zip' }]]);
    mockKa = false;
    await expect(ndajSkedarin(skedar)).rejects.toMatchObject({ mesazhi: 'Ky telefon nuk e hap fletën e ndarjes.' });
  });
});
