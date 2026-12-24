// "Hap me Ngjyhja" and "Dërgo te Ngjyhja" on Android (rule 123): the app offers itself for PDF and EPUB files of other apps. Three parts, all made
// at `expo prebuild` (EAS runs it): the intent filters, HapMe.kt next to MainActivity, and two calls in MainActivity. An iPhone needs its own
// list of document types; it comes with the iPhone build (docs/DYQANET.md).
const fs = require('fs');
const path = require('path');
const { AndroidConfig, withDangerousMod, withMainActivity } = require('expo/config-plugins');

const LLOJET = ['application/pdf', 'application/epub+zip', 'application/x-epub+zip'];
/** An EPUB from an app that does not know the kind: only when its address ends in .epub. The pattern `.*` is not greedy, so names with a few
 *  more dots need their own line. In the manifest `\\.` means a dot. */
const VENDET_EPUB = [1, 2, 3, 4].map((pika) => `${'.*\\\\.'.repeat(pika)}epub`);

const FILTRAT = [
  { action: 'VIEW', category: ['DEFAULT'], data: LLOJET.map((mimeType) => ({ scheme: 'content', mimeType })) },
  { action: 'SEND', category: ['DEFAULT'], data: LLOJET.map((mimeType) => ({ mimeType })) },
  { action: 'VIEW', category: ['DEFAULT'], data: [{ scheme: 'content', host: '*', mimeType: 'application/octet-stream' }, ...VENDET_EPUB.map((pathPattern) => ({ pathPattern }))] },
];

function zevendeso(kodi, ku, me) {
  if (kodi.split(ku).length !== 2) throw new Error(`plugins/hap-me: "${ku.trim()}" nuk gjendet një herë te MainActivity.kt; shablloni i Expo-s ka ndryshuar.`);
  return kodi.replace(ku, () => me);
}

/** The template of SDK 58. Fails loudly when it changes: a build without this would only look as if it worked. */
function ndryshoMainActivity(kodi) {
  if (kodi.includes('HapMe.')) return kodi;
  let k = kodi;
  if (!/^import android\.content\.Intent$/m.test(k)) k = zevendeso(k, 'import android.os.Bundle\n', 'import android.content.Intent\nimport android.os.Bundle\n');
  k = zevendeso(k, '  override fun onCreate(savedInstanceState: Bundle?) {\n', '  override fun onCreate(savedInstanceState: Bundle?) {\n    HapMe.neNisje(this, savedInstanceState != null)\n');
  return zevendeso(k, '  /**\n   * Returns the name of the main component', `  /** A file opened from another app while this one is already running (plugins/hap-me.js). */
  override fun onNewIntent(intent: Intent) {
    val iRi = HapMe.perktheje(this, intent)
    setIntent(iRi)
    super.onNewIntent(iRi)
  }

  /**
   * Returns the name of the main component`);
}

module.exports = function withHapMe(config) {
  config.android = { ...config.android, intentFilters: [...(config.android?.intentFilters ?? []), ...FILTRAT] };
  config = withMainActivity(config, (c) => {
    if (c.modResults.language !== 'kt') throw new Error('plugins/hap-me: MainActivity nuk është Kotlin.');
    c.modResults.contents = ndryshoMainActivity(c.modResults.contents);
    return c;
  });
  return withDangerousMod(config, ['android', async (c) => {
    const paketa = AndroidConfig.Package.getPackage(c);
    if (!paketa) throw new Error('plugins/hap-me: mungon android.package.');
    const dosja = path.join(c.modRequest.platformProjectRoot, 'app/src/main/java', ...paketa.split('.'));
    fs.mkdirSync(dosja, { recursive: true });
    fs.writeFileSync(path.join(dosja, 'HapMe.kt'), fs.readFileSync(path.join(__dirname, 'HapMe.kt'), 'utf8').replace('__PAKETA__', paketa));
    return c;
  }]);
};
module.exports.FILTRAT = FILTRAT;
module.exports.ndryshoMainActivity = ndryshoMainActivity;
