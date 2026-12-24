// The two parts that `expo prebuild` writes into the Android project (rules 122 and 123). What the phone does with them cannot run here; what
// they write can. HapMe.kt itself was compiled and run against Android 16 with Robolectric (docs/MESIMET.md, lesson 160).
import { readFileSync } from 'fs';
import { join } from 'path';
import { DOSJA_E_BAZES, VERSIONI, emriIKopjesAnash } from '../src/te-dhenat/sql';

const RRENJA = join(__dirname, '..');
const lexo = (f: string): string => readFileSync(join(RRENJA, f), 'utf8');
/* eslint-disable @typescript-eslint/no-require-imports */
const hapMe = require('../plugins/hap-me');
const kopja = require('../plugins/kopja-e-telefonit');
const app = require('../app.json').expo;

/** The parts of MainActivity that Expo SDK 58 writes and the plugin looks for. */
const SHABLLONI = `package com.keyeser33.ngjyhja

import android.os.Build
import android.os.Bundle

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Set the theme to AppTheme BEFORE onCreate to support
    setTheme(R.style.AppTheme);
    super.onCreate(null)
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "main"
}
`;

describe('"Hap me Ngjyhja"', () => {
  test('MainActivity: both ways in go through HapMe, before React Native sees them', () => {
    const k: string = hapMe.ndryshoMainActivity(SHABLLONI);
    expect(k.match(/^import android\.content\.Intent$/gm)).toHaveLength(1);
    expect(k.indexOf('HapMe.neNisje(this, savedInstanceState != null)')).toBeGreaterThan(k.indexOf('override fun onCreate'));
    expect(k.indexOf('HapMe.neNisje(')).toBeLessThan(k.indexOf('super.onCreate(null)'));
    const iRi = k.slice(k.indexOf('override fun onNewIntent'));
    expect(iRi.indexOf('setIntent(iRi)')).toBeGreaterThan(0);
    expect(iRi.indexOf('setIntent(iRi)')).toBeLessThan(iRi.indexOf('super.onNewIntent(iRi)'));
    expect(k).toContain('override fun getMainComponentName(): String = "main"');
    expect(hapMe.ndryshoMainActivity(k)).toBe(k); // a second prebuild changes nothing
    const meImport = SHABLLONI.replace('import android.os.Build\n', 'import android.content.Intent\nimport android.os.Build\n');
    expect(hapMe.ndryshoMainActivity(meImport).match(/^import android\.content\.Intent$/gm)).toHaveLength(1);
  });
  test('a template that changed stops the build, it is not passed over', () => {
    expect(() => hapMe.ndryshoMainActivity(SHABLLONI.replace('override fun onCreate(savedInstanceState: Bundle?)', 'override fun onCreate(b: Bundle?)'))).toThrow(/MainActivity/);
    expect(() => hapMe.ndryshoMainActivity(SHABLLONI.replace('Returns the name of the main component', 'x'))).toThrow(/MainActivity/);
  });
  test('the filters: PDF and EPUB to open or to receive, an unknown kind only by its name; never a page of the web', () => {
    const f = hapMe.FILTRAT as { action: string; category: string[]; data: Record<string, string>[] }[];
    expect(f.map((x) => x.action)).toEqual(['VIEW', 'SEND', 'VIEW']);
    for (const x of f) expect(x.category).toEqual(['DEFAULT']); // not BROWSABLE: a page cannot open the app with a file
    for (const x of f.slice(0, 2)) expect(x.data.map((d) => d.mimeType)).toEqual(['application/pdf', 'application/epub+zip', 'application/x-epub+zip']);
    const tretet = f[2].data;
    expect(tretet[0]).toEqual({ scheme: 'content', host: '*', mimeType: 'application/octet-stream' });
    expect(tretet.slice(1).map((d) => d.pathPattern)).toEqual(['.*\\\\.epub', '.*\\\\..*\\\\.epub', '.*\\\\..*\\\\..*\\\\.epub', '.*\\\\..*\\\\..*\\\\..*\\\\.epub']);
    expect(JSON.stringify(f)).not.toMatch(/https?|\*\/\*|text\//);
  });
  test('HapMe.kt: the address is the one JavaScript reads, and the app has its scheme', () => {
    const kt = lexo('plugins/HapMe.kt'), js = lexo('src/kontrata/mberritja.ts');
    expect(kt.match(/__PAKETA__/g)).toHaveLength(1);
    expect(kt).toContain('SKEMA = "ngjyhja"'); expect(kt).toContain('VENDI = "hap-me"');
    expect(js).toContain("KOKA = 'ngjyhja://hap-me?'");
    expect(app.scheme).toBe('ngjyhja');
  });
});

describe('the copy of the phone', () => {
  test('the cloud leaves out exactly the folder of the books and the side copies of the database; from phone to phone everything goes', () => {
    const dosja = lexo('src/te-dhenat/depo.ts').match(/const DOSJA = '([^']+)'/)?.[1];
    expect(dosja).toBeTruthy();
    const r = kopja.RREGULLAT as Record<string, string>;
    expect(Object.keys(r).sort()).toEqual(['ngjyhja_kopja_11.xml', 'ngjyhja_kopja_12.xml']);
    for (const xml of Object.values(r)) {
      const rregullat = xml.match(/<(exclude|include)[^>]*>/g) ?? []; // an include would leave out all the rest
      expect(rregullat[0]).toBe(`<exclude domain="file" path="${dosja}/" />`);
      expect(rregullat.slice(1)).toEqual(Array.from({ length: rregullat.length - 1 }, (_, i) => `<exclude domain="file" path="${DOSJA_E_BAZES}/${emriIKopjesAnash(i + 1)}" />`));
      expect(rregullat.length - 1).toBeGreaterThan(VERSIONI + 10); // room for the versions to come
      const d = new Map<string, number>();
      for (const [, mbyll, emri, vete] of xml.matchAll(/<(\/?)([a-z-]+)[^>]*?(\/?)>/g)) if (!vete) d.set(emri, (d.get(emri) ?? 0) + (mbyll ? -1 : 1));
      expect([...d.values()].every((n) => n === 0)).toBe(true);
    }
    expect(r['ngjyhja_kopja_12.xml']).toContain('<cloud-backup>');
    expect(r['ngjyhja_kopja_12.xml']).not.toContain('device-transfer');
    expect(r['ngjyhja_kopja_12.xml']).not.toContain('disableIfNoEncryptionCapabilities');
  });
  test('the manifest names both files', () => {
    const m = kopja.ndryshoManifestin({ manifest: { application: [{ $: { 'android:name': '.MainApplication', 'android:allowBackup': 'true' } }] } });
    expect(m.manifest.application[0].$).toEqual({ 'android:name': '.MainApplication', 'android:allowBackup': 'true', 'android:dataExtractionRules': '@xml/ngjyhja_kopja_12', 'android:fullBackupContent': '@xml/ngjyhja_kopja_11' });
    expect(app.android.allowBackup).not.toBe(false);
  });
});
