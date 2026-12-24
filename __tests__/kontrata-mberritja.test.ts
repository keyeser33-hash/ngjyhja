// The address that plugins/HapMe.kt writes for a file of another app (rule 123): only a `content://` file is believed.
import { skedariNgaLidhja } from '../src/kontrata/mberritja';

const LIDHJA = 'ngjyhja://hap-me?uri=content%3A%2F%2Fcom.whatsapp.provider.media%2Fitem%2F7%3Fa%3D1%26b%3D2&emri=Kadare%20%26%20K%C3%ABshtjella%20(1)%2B100%25%20%232.epub'; // as Android itself wrote it

describe('skedariNgaLidhja', () => {
  test('the address as Android writes it: the file and its name', () => {
    expect(skedariNgaLidhja(LIDHJA)).toEqual({ uri: 'content://com.whatsapp.provider.media/item/7?a=1&b=2', emri: 'Kadare & Kështjella (1)+100% #2.epub', madhesia: null });
  });
  test('without a name the file is still a file; a very long name is cut', () => {
    expect(skedariNgaLidhja('ngjyhja://hap-me?uri=content%3A%2F%2Fa%2F1')).toEqual({ uri: 'content://a/1', emri: '', madhesia: null });
    expect(skedariNgaLidhja(`ngjyhja://hap-me?uri=content%3A%2F%2Fa%2F1&emri=${'x'.repeat(5000)}`)?.emri).toHaveLength(300);
  });
  test('only a content:// file, and only from our own address', () => {
    for (const uri of ['file:///data/data/com.keyeser33.ngjyhja/databases/x', '/data/x', 'https://x.y/z.epub', 'content://', 'content:///x', 'data:text/plain,x', '']) {
      expect(skedariNgaLidhja(`ngjyhja://hap-me?uri=${encodeURIComponent(uri)}&emri=x`)).toBeNull();
    }
    for (const url of [null, undefined, '', 'ngjyhja://', 'ngjyhja://hap-me', 'ngjyhja://hap-me?emri=x', 'ngjyhja://tjeter?uri=content%3A%2F%2Fa%2F1', 'content://a/1', 'https://hap-me?uri=content%3A%2F%2Fa%2F1']) expect(skedariNgaLidhja(url)).toBeNull();
  });
  test('broken codes and repeated parts do not break the start', () => {
    expect(skedariNgaLidhja('ngjyhja://hap-me?uri=content%3A%2F%2Fa%2F%E0%A4%A')).toBeNull();
    expect(skedariNgaLidhja('ngjyhja://hap-me?uri=content%3A%2F%2Fa%2F1&uri=content%3A%2F%2Fb%2F2&emri=nje&emri=dy&x')).toEqual({ uri: 'content://a/1', emri: 'nje', madhesia: null });
  });
});
