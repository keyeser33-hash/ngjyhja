// Rule 139: an error of the drawing closes only its own place, and what is written down about it holds nothing the reader read or wrote.
import React, { act } from 'react';
import { Platform, Text } from 'react-native';
import { GabimDepoje } from '../src/kontrata/depo';
import { pastroMesazhin, rrugaEGabimit } from '../src/kontrata/gabimet';
import { Mburoja } from '../src/kontrata/pamja';

describe('what is kept of an error', () => {
  test('no sentence, no title, no address and no path of a file', () => {
    const t = pastroMesazhin(new SyntaxError('Unexpected token \'Ë\', "Është një fjali e imja" is not valid JSON at file:///data/user/0/app.ngjyhja/files/librat/Letra%20nga%20Ana.epub'));
    expect(t).toMatch(/^SyntaxError: Unexpected token/);
    expect(t).not.toMatch(/fjali|imja|Letra|librat|file:/);
    expect(pastroMesazhin(new Error('ENOENT: no such file, open \'/data/user/0/app/files/librat/Dashuria.pdf\''))).not.toMatch(/Dashuria|librat/);
    expect(pastroMesazhin(new Error('Libri «Meditime» nuk u hap'))).toBe('Error: Libri «…» nuk u hap');
    expect(pastroMesazhin(new Error('u ndërpre "në mes të fjalisë sime'))).not.toMatch(/fjalisë/);
    expect(pastroMesazhin(new Error('content://com.whatsapp.provider.media/item/Ditari im.pdf'))).not.toMatch(/whatsapp|Ditari|im\.pdf/);
  });
  test('a name of a file goes whole, also with spaces, an apostrophe or a bracket in it', () => {
    const m = (t: string) => pastroMesazhin(new Error(t));
    expect(m("open '/storage/emulated/0/Download/Mjeshtri dhe Margarita.epub'")).not.toMatch(/Mjeshtri|Margarita|Download/);
    expect(m("open /storage/emulated/0/S'ka diell (1967) sot.epub: jo")).not.toMatch(/diell|1967|sot/);
    expect(m('file:///data/user/0/a/Era me mbi male.pdf mungon')).not.toMatch(/Era|male/);
    expect(m('Libri ‘Kush e solli’ dhe ‹Doruntinën› u hap')).toBe('Error: Libri «…» dhe «…» u hap');
    expect(m("Unexpected token in 'S'ka ditë pa diell' at 3")).toBe('Error: Unexpected token in «…» at 3');
    expect(m("Can't read 'titulli', don't ask")).toBe("Error: Can't read 'titulli', don't ask");
  });
  test('what the system said under a sentence of our own is kept too, cleaned the same way', () => {
    const e = new GabimDepoje('Rafti nuk u hap.', 'Error code 11: database disk image is malformed, open /data/user/0/app/files/SQLite/ngjyhja.db');
    expect(pastroMesazhin(e)).toMatch(/Rafti nuk u hap\. \(Error code 11: database disk image is malformed, open <shteg>/);
  });
  test('the part that helps stays: which value was missing, and where in the code', () => {
    const e = new TypeError("Cannot read property 'titulli' of undefined");
    expect(pastroMesazhin(e)).toBe("TypeError: Cannot read property 'titulli' of undefined");
    e.stack = 'TypeError: x\n    at NeDore (address at /data/app/~~x==/app.ngjyhja/base.apk/index.android.bundle:1:123456)\n    at anonymous (address at index.android.bundle:1:9)';
    expect(rrugaEGabimit(e)).toEqual(['NeDore index.android.bundle:1:123456', 'anonymous index.android.bundle:1:9']);
  });
  test('anything can be thrown, and a very long message is cut', () => {
    expect(pastroMesazhin(undefined)).toBe('undefined');
    expect(pastroMesazhin('')).toBe('gabim pa tekst');
    expect(pastroMesazhin({ toString() { throw new Error('x'); } })).toBe('gabim pa tekst');
    expect(pastroMesazhin(new Error('a'.repeat(5000))).length).toBeLessThanOrEqual(200);
    expect(rrugaEGabimit(null)).toEqual([]);
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip; // react-dom draws it
ueb('Mburoja', () => {
  let ra = true, rrenja: any, kutia: HTMLElement;
  const Vendi = () => { if (ra) throw new Error('u prish'); return <Text>Rafti</Text>; };
  const vizato = (e: any) => act(async () => { rrenja.render(e); });
  beforeEach(() => {
    ra = true;
    jest.spyOn(console, 'error').mockImplementation(() => undefined); jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia, { onCaughtError: () => undefined });
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.restoreAllMocks(); });

  test('what stands beside the broken place stays, the error is written down once, and "Provo përsëri" draws it again', async () => {
    const onGabim = jest.fn();
    let provo: () => void = () => undefined;
    await vizato(<><Text>Figura</Text><Mburoja vendi="biblioteka" onGabim={onGabim} rezerva={(p) => { provo = p; return <Text>Nuk u hap</Text>; }}><Vendi /></Mburoja></>);
    expect(kutia.textContent).toBe('FiguraNuk u hap');
    expect(onGabim).toHaveBeenCalledTimes(1);
    expect(onGabim).toHaveBeenCalledWith('biblioteka', expect.objectContaining({ message: 'u prish' }));
    ra = false;
    await act(async () => { provo(); });
    expect(kutia.textContent).toBe('FiguraRafti');
  });
  test('a list of errors that fails itself does not break the shield', async () => {
    await vizato(<Mburoja vendi="x" onGabim={() => { throw new Error('disku'); }} rezerva={() => <Text>Kthehu</Text>}><Vendi /></Mburoja>);
    expect(kutia.textContent).toBe('Kthehu');
  });
});
