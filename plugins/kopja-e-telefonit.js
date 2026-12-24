// The copy that Android makes by itself (rule 122). Google keeps up to 25 MB per app and past that saves nothing at all, so one heavy book would
// stop the copy of the sentences. The books' folder stays out of the cloud copy; everything else goes in. Phone to phone (Android 12 and later,
// `device-transfer`) has no such limit: without a section of its own it takes everything, the books too.
const fs = require('fs');
const path = require('path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

/** src/te-dhenat/depo.ts keeps the books in `librat`, inside the app's files folder: that is domain "file". The side copy of the database from
 *  before an upgrade (rule 138) is the same sentences a second time; its name ends with the old version and the rules take no wildcards. */
const VERSIONE_TE_BAZES = 40;
const SHTIGJET = ['librat/', ...Array.from({ length: VERSIONE_TE_BAZES }, (_, i) => `SQLite/ngjyhja-anash-v${i + 1}.db`)];
const perjashtimet = (para) => SHTIGJET.map((s) => `${para}<exclude domain="file" path="${s}" />`).join('\n');
const KOKA = '<?xml version="1.0" encoding="utf-8"?>\n';
const RREGULLAT = {
  'ngjyhja_kopja_12.xml': `${KOKA}<data-extraction-rules>\n  <cloud-backup>\n${perjashtimet('    ')}\n  </cloud-backup>\n</data-extraction-rules>\n`,
  'ngjyhja_kopja_11.xml': `${KOKA}<full-backup-content>\n${perjashtimet('  ')}\n</full-backup-content>\n`,
};

function ndryshoManifestin(manifesti) {
  const a = AndroidConfig.Manifest.getMainApplicationOrThrow(manifesti);
  a.$['android:dataExtractionRules'] = '@xml/ngjyhja_kopja_12';
  a.$['android:fullBackupContent'] = '@xml/ngjyhja_kopja_11';
  return manifesti;
}

module.exports = function withKopjaETelefonit(config) {
  config = withAndroidManifest(config, (c) => { c.modResults = ndryshoManifestin(c.modResults); return c; });
  return withDangerousMod(config, ['android', async (c) => {
    const dosja = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    fs.mkdirSync(dosja, { recursive: true });
    for (const [emri, xml] of Object.entries(RREGULLAT)) fs.writeFileSync(path.join(dosja, emri), xml);
    return c;
  }]);
};
module.exports.RREGULLAT = RREGULLAT;
module.exports.ndryshoManifestin = ndryshoManifestin;
