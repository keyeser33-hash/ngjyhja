// The store pack: text limits, the privacy policy against what the app really does, icons, settings and pictures (contract rules 70–72).
import { existsSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { POLICY, contactPart } from '../dyqanet/privatesia-en';
import { NDIHMA } from '../dyqanet/ndihma';
import { BOTUESI, DATA_E_POLITIKES, FAQET_E_LIDHURA, POLITIKA, pjesaEKontaktit, type Politika } from '../src/kontrata/privatesia';
import { RAFTI_I_KURUAR } from '../src/kontrata/rafti';

const RRENJA = join(__dirname, '..');
const tekstet = require('../dyqanet/tekstet.js');
const { ndertoKonfigurimin } = require('../dyqanet/store.config.js');
const app = require('../app.json').expo;
const eas = require('../eas.json');
const gjatesia = (s: string): number => [...s].length;

/** Width, height and "has transparency" from the first bytes of a PNG. */
function png(shtegu: string): { w: number; h: number; alfa: boolean } {
  const b = readFileSync(join(RRENJA, shtegu));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alfa: b[25] === 4 || b[25] === 6 };
}
/** Width, height and number of colour channels of a JPEG (its start-of-frame part). */
function jpg(shtegu: string): { w: number; h: number; kanale: number } {
  const b = readFileSync(shtegu);
  let i = 2;
  while (i < b.length) {
    const shenja = b[i + 1];
    if (shenja >= 0xc0 && shenja <= 0xcf && shenja !== 0xc4 && shenja !== 0xc8 && shenja !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), kanale: b[i + 9] };
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error('JPEG pa madhësi: ' + shtegu);
}

describe('tekstet e dyqaneve', () => {
  test('App Store: brenda kufijve të Apple', () => {
    const a = tekstet.apple;
    expect(gjatesia(a.emri)).toBeLessThanOrEqual(30);
    expect(gjatesia(a.nentitulli)).toBeLessThanOrEqual(30);
    expect(gjatesia(a.promocioni)).toBeLessThanOrEqual(170);
    expect(Buffer.byteLength(a.fjaletKyce.join(','), 'utf8')).toBeLessThanOrEqual(100); // bytes, not letters
    expect(new Set(a.fjaletKyce).size).toBe(a.fjaletKyce.length);
    expect(gjatesia(a.pershkrimi)).toBeLessThanOrEqual(4000);
    expect(Buffer.byteLength(a.shenime, 'utf8')).toBeLessThanOrEqual(4000);
  });

  test('Google Play: brenda kufijve, pa emoji dhe pa fjalë reklame', () => {
    for (const g of [tekstet.google.sq, tekstet.google['en-US']]) {
      expect(gjatesia(g.titulli)).toBeLessThanOrEqual(30);
      expect(gjatesia(g.shkurt)).toBeLessThanOrEqual(80);
      expect(gjatesia(g.plot)).toBeLessThanOrEqual(4000);
      expect(`${g.titulli} ${g.shkurt}`).not.toMatch(/falas|\bfree\b|\bbest\b|#1|\btop\b|\bnew\b/i);
      expect(g.titulli + g.shkurt + g.plot).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  test('nuk dërgohet asgjë pa emrin dhe faqet e pronarit', () => {
    expect(() => ndertoKonfigurimin({ emri: null, kontakti: null, faqjaEPolitikes: null, faqjaENdihmes: null }, 2026)).toThrow(/Mungon/);
    const PRONARI = { emri: 'Emri Mbiemri', kontakti: null, faqjaEPolitikes: 'https://example.org/p', faqjaENdihmes: 'https://example.org/n' };
    const k = ndertoKonfigurimin(PRONARI, 2026, 'Risi.');
    expect(() => ndertoKonfigurimin(PRONARI, 2026, null)).toThrow(/risitë/);
    expect(eas.submit.production.ios.language).toBe(tekstet.apple.gjuha); // the app record starts in the one language that has texts
    expect(k.apple.info[tekstet.apple.gjuha].releaseNotes).toBe('Risi.');
    expect(k.apple.version).toBe(app.version);
    expect(k.apple.copyright).toBe('2026 Emri Mbiemri');
    expect(k.apple.release.automaticRelease).toBe(false); // going on sale is the owner's own press of a button
    for (const [lloji, madhesia] of [['APP_IPHONE_67', { w: 1320, h: 2868 }], ['APP_IPHONE_61', { w: 1206, h: 2622 }]] as const) {
      const foto: string[] = k.apple.info[tekstet.apple.gjuha].screenshots[lloji];
      expect(foto).toHaveLength(7);
      for (const f of foto) expect(jpg(join(RRENJA, f))).toEqual({ ...madhesia, kanale: 3 });
    }
    expect(k.apple.review).toBeUndefined(); // a phone number and an email never go in a public repository
  });
});

describe('politika e privatësisë', () => {
  const teksti = (p: Politika): string => JSON.stringify(p);

  test('i përmend të gjitha faqet që kontakton kodi, dhe asnjë tjetër', () => {
    const src = (readdirSync(join(RRENJA, 'src'), { recursive: true }) as string[]).filter((f) => /\.(tsx?|jsx?|html)$/.test(f)).map((f) => join('src', f));
    const kodi = [...src, 'App.tsx'].map((f) => readFileSync(join(RRENJA, f), 'utf8')).join('\n').replace(/^\s*\/\/.*$/gm, '')
      .replaceAll("createElementNS('http://www.w3.org/1999/xhtml'", '').replaceAll('xmlns="http://www.w3.org/1999/xhtml"', ''); // the name of a language, not a page that is asked for anything
    const ne = new Set([...kodi.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1]).filter((h) => !h.endsWith('.invalid'))); // .invalid: the made-up base address of the pages inside the app
    expect([...ne].sort()).toEqual([...FAQET_E_LIDHURA].sort());
    for (const p of [POLITIKA, POLICY]) {
      const pikat = p.pjeset[1].pikat ?? [];
      expect(pikat.map((x) => x.split(':')[0])).toEqual([...FAQET_E_LIDHURA]);
    }
    for (const l of RAFTI_I_KURUAR.flatMap((s) => s.librat)) expect(FAQET_E_LIDHURA as readonly string[]).toContain(new URL(l.faqja).host);
  });

  test('shqip dhe anglisht kanë të njëjtat pjesë', () => {
    const forma = (p: Politika) => p.pjeset.map((x) => [x.tekstet.length, x.pikat?.length ?? 0, x.pas !== undefined]);
    expect(forma(POLICY)).toEqual(forma(POLITIKA));
    expect(NDIHMA.en).toHaveLength(NDIHMA.sq.length);
    const [viti, , dita] = DATA_E_POLITIKES.split('-');
    for (const p of [POLITIKA, POLICY]) { expect(p.dataELexueshme).toContain(viti); expect(p.dataELexueshme).toContain(String(Number(dita))); }
  });

  test('lejet: asnjë leje përveç njoftimeve, siç thotë politika', () => {
    expect(teksti(POLITIKA)).toContain('kërkon vetëm lejen e njoftimeve');
    expect(app.android.permissions ?? []).toEqual([]);
    // The template and expo-file-system ask for these three; the app needs none of them.
    expect([...app.android.blockedPermissions].sort()).toEqual(['READ_EXTERNAL_STORAGE', 'SYSTEM_ALERT_WINDOW', 'WRITE_EXTERNAL_STORAGE'].map((l) => `android.permission.${l}`));
    // A plugin can add a permission without a word in app.json: a new one is read against the policy first, then added here.
    expect(app.plugins.map((p: unknown) => (Array.isArray(p) ? p[0] : p)).sort()).toEqual(['./plugins/hap-me', './plugins/kopja-e-telefonit', 'expo-asset', 'expo-font', 'expo-notifications', 'expo-sharing', 'expo-splash-screen', 'expo-sqlite']);
    // What the installed packages ask for on Android, without the blocked ones: the network, and what a local notification needs.
    const M = join(RRENJA, 'node_modules');
    const paketat = Object.keys(require('../package.json').dependencies).map((p) => join(M, p, 'android/src/main/AndroidManifest.xml')).filter((f) => existsSync(f));
    const lejet = paketat.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)].map((m) => m[1])).filter((l) => !app.android.blockedPermissions.includes(l));
    expect(paketat.length).toBeGreaterThan(5);
    expect([...new Set(lejet)].sort()).toEqual(['INTERNET', 'POST_NOTIFICATIONS', 'RECEIVE_BOOT_COMPLETED', 'VIBRATE'].map((l) => `android.permission.${l}`));
    expect(Object.keys(app.ios.infoPlist).filter((k) => /UsageDescription$/.test(k))).toEqual([]);
  });

  test('kontakti del vetëm kur e ka dhënë pronari; asgjë nuk shpiket', () => {
    const pa = { emri: null, kontakti: null, faqjaEPolitikes: null, faqjaENdihmes: null };
    expect(pjesaEKontaktit(pa)).toBeNull();
    expect(contactPart(pa)).toBeNull();
    const me = { ...pa, emri: 'Emri Mbiemri', kontakti: 'x@example.org' };
    expect(pjesaEKontaktit(me)?.tekstet[0]).toContain('x@example.org');
    expect(contactPart(me)?.tekstet[0]).toContain('Emri Mbiemri');
    if (BOTUESI.faqjaEPolitikes !== null) expect(BOTUESI.faqjaEPolitikes).toMatch(/^https:\/\//);
  });
});

describe('cilësimet për dyqanet', () => {
  test('ikonat e iPhone: 1024 pikë; e çelëta dhe me tint pa tejdukshmëri, e errëta me sfond të tejdukshëm', () => {
    expect(png(app.ios.icon.light)).toEqual({ w: 1024, h: 1024, alfa: false });
    expect(png(app.ios.icon.tinted)).toEqual({ w: 1024, h: 1024, alfa: false });
    expect(png(app.ios.icon.dark)).toEqual({ w: 1024, h: 1024, alfa: true });
  });

  test('iPhone: vetëm telefon, vetëm shqip, njoftime vendore, pa gjurmim', () => {
    expect(app.ios.supportsTablet).toBe(false); // the figure has no tablet layout; adding iPad later is possible, taking it away is not
    expect(app.ios.config.usesNonExemptEncryption).toBe(false);
    expect(app.ios.infoPlist.CFBundleLocalizations).toEqual(['sq']);
    expect(app.ios.privacyManifests.NSPrivacyTracking).toBe(false);
    expect(app.ios.privacyManifests.NSPrivacyCollectedDataTypes).toEqual([]);
    const njoftimet = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-notifications')[1];
    expect(njoftimet.enableRemoteNotifications).toBe(false);
  });

  test('ndërtimi: imazhi i këtij SDK, jo "latest"; asnjë çelës te eas.json', () => {
    const sdk = require('../package.json').dependencies.expo.match(/(\d+)\./)[1];
    for (const profili of ['preview', 'production']) for (const sistemi of ['android', 'ios']) expect(eas.build[profili][sistemi].image).toBe(`sdk-${sdk}`);
    expect(eas.submit.production.android).toEqual({ track: 'internal', releaseStatus: 'draft' });
    expect(existsSync(join(RRENJA, eas.submit.production.ios.metadataPath))).toBe(true);
    expect(JSON.stringify(eas)).not.toMatch(/@|password|serviceAccountKeyPath|appleId|\.p8/i);
  });
});

describe('pamjet e dyqaneve', () => {
  const D = join(RRENJA, 'dyqanet/pamjet');
  const MADHESITE: Record<string, [number, number]> = { 'apple-6.9': [1320, 2868], 'apple-6.3': [1206, 2622], google: [1080, 1920] };

  test.each(Object.entries(MADHESITE))('%s: shtatë pamje në madhësinë e kërkuar, pa tejdukshmëri', (dosja, [w, h]) => {
    const skedaret = readdirSync(join(D, dosja)).sort();
    expect(skedaret.map((f) => f[0])).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    for (const f of skedaret) expect({ f, ...jpg(join(D, dosja, f)) }).toEqual({ f, w, h, kanale: 3 });
  });

  test('ikona dhe pamja kryesore e Google Play', () => {
    expect(png('dyqanet/pamjet/google-ikona-512.png')).toEqual({ w: 512, h: 512, alfa: true }); // Google asks for 32 bits
    expect(jpg(join(D, 'google-pamja-kryesore.jpg'))).toEqual({ w: 1024, h: 500, kanale: 3 });
  });
});
