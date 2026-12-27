// The empty place (rule 55) opens in half a screen: its picture gives way before the button that leads forward does.
import React, { act } from 'react';
import { Dimensions, Platform, Text } from 'react-native';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
jest.setTimeout(20_000);

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
ueb('the empty place', () => {
  let rrenja: any, kutia: HTMLElement;
  beforeEach(() => { kutia = document.body.appendChild(document.createElement('div')); rrenja = require('react-dom/client').createRoot(kutia); });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.restoreAllMocks(); });
  /** The width of the picture: 128 whole, 72 small, null none. */
  const pamja = async (height: number, fontScale: number) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 390, height, scale: 2, fontScale });
    const { Bosh } = require('../src/ekranet/Bosh');
    await act(async () => { rrenja.render(<Bosh key={`${height}-${fontScale}`} titulli="T" teksti="t" veprimi={{ etiketa: 'Hap', onPress: () => undefined }} pas={<Text>poshtë</Text>} />); });
    expect(kutia.textContent).toBe('TtHapposhtë');
    const f = [...kutia.querySelectorAll<HTMLElement>('*')].map((x) => getComputedStyle(x).width).find((w) => w === '128px' || w === '72px');
    return f === undefined ? null : parseInt(f, 10);
  };
  test('whole on a tall phone, small on the usual ones, none there with larger text or on a very low phone', async () => {
    expect(await pamja(915, 1)).toBe(128);
    for (const h of [844, 800, 640]) expect([h, await pamja(h, 1)]).toEqual([h, 72]);
    expect(await pamja(844, 1.1)).toBe(72);
    for (const k of [1.15, 1.3, 2]) expect([k, await pamja(800, k)]).toEqual([k, null]);
    expect(await pamja(568, 1)).toBeNull();
  });
});
