// Which reader page a book gets: an EPUB the one without pdf.js, everything else (and a kind nobody knows) the one that opens every book.
import { ngarkoFaqen } from '../src/lexuesi/skedaret';
import { ngarkoFaqen as ngarkoWeb } from '../src/lexuesi/skedaret.web';

jest.mock('../assets/lexuesi/lexuesi.html', () => 'plote', { virtual: true });
jest.mock('../assets/lexuesi/lexuesi-epub.html', () => 'epub', { virtual: true });
jest.mock('expo-asset', () => ({ Asset: { fromModule: (m: unknown) => ({ uri: String(m), localUri: null, downloadAsync: async () => undefined }) } }));
jest.mock('expo-file-system/legacy', () => ({ readAsStringAsync: async (u: string) => `faqja ${u}` }));

test('phone and web choose the same page', async () => {
  const para = globalThis.fetch;
  globalThis.fetch = (async (u: string) => ({ ok: true, text: async () => `faqja ${u}` })) as unknown as typeof fetch;
  try {
    for (const f of [ngarkoFaqen, ngarkoWeb]) expect([await f('epub'), await f('pdf'), await f()]).toEqual(['faqja epub', 'faqja plote', 'faqja plote']);
  } finally { globalThis.fetch = para; }
});
