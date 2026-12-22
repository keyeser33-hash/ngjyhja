// What `eas metadata:push` sends to App Store Connect: texts, age rating and screenshots (eas.json, submit.production.ios.metadataPath).
// It refuses to run until the owner's name, policy page and help page are in src/kontrata/botuesi.json. The reviewer's contact (name,
// email, phone) is never kept here, because the repository is public: it is typed in App Store Connect, together with the notes for the
// reviewer (tekstet.js, `shenime`), which Apple's tool only takes with that contact.
const { existsSync, readdirSync } = require('fs');
const { join } = require('path');
const botuesi = require('../src/kontrata/botuesi.json');
const { version } = require('../package.json');
const { apple } = require('./tekstet.js');

const PAMJET = { APP_IPHONE_67: 'apple-6.9', APP_IPHONE_61: 'apple-6.3' };
const pamjet = (dosja) => {
  const d = join(__dirname, 'pamjet', dosja);
  const skedaret = existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.jpg')).sort() : [];
  if (skedaret.length === 0) throw new Error(`Mungojnë pamjet te dyqanet/pamjet/${dosja}. Asgjë nuk u dërgua.`); // EAS would skip an empty list without a word
  return skedaret.map((f) => `./dyqanet/pamjet/${dosja}/${f}`);
};

/** The shape EAS expects. `b`: who publishes the app (botuesi.json). `risite`: what is new in this version. */
function ndertoKonfigurimin(b, viti, risite = apple.risite[version]) {
  const mungon = ['emri', 'faqjaEPolitikes', 'faqjaENdihmes'].filter((k) => !b[k]);
  if (mungon.length > 0) throw new Error(`Mungon te src/kontrata/botuesi.json: ${mungon.join(', ')}. Asgjë nuk u dërgua.`);
  // Without these EAS writes "Bug fixes and improved stability" from the second version on.
  if (!risite) throw new Error(`Mungojnë risitë e versionit ${version} te dyqanet/tekstet.js. Asgjë nuk u dërgua.`);
  return {
    configVersion: 0,
    apple: {
      version,
      copyright: `${viti} ${b.emri}`,
      categories: apple.kategorite,
      info: {
        [apple.gjuha]: {
          title: apple.emri,
          subtitle: apple.nentitulli,
          promoText: apple.promocioni,
          description: apple.pershkrimi,
          keywords: apple.fjaletKyce,
          releaseNotes: risite,
          supportUrl: b.faqjaENdihmes,
          privacyPolicyUrl: b.faqjaEPolitikes,
          screenshots: Object.fromEntries(Object.entries(PAMJET).map(([lloji, dosja]) => [lloji, pamjet(dosja)])),
        },
      },
      // The answers and why: docs/DYQANET.md. The app shows no such content itself, but its search reaches every public domain classic.
      advisory: {
        alcoholTobaccoOrDrugUseOrReferences: 'INFREQUENT_OR_MILD',
        contests: 'NONE',
        gambling: false,
        gamblingSimulated: 'NONE',
        gunsOrOtherWeapons: 'INFREQUENT_OR_MILD',
        horrorOrFearThemes: 'INFREQUENT_OR_MILD',
        matureOrSuggestiveThemes: 'INFREQUENT_OR_MILD',
        medicalOrTreatmentInformation: 'NONE',
        profanityOrCrudeHumor: 'INFREQUENT_OR_MILD',
        sexualContentGraphicAndNudity: 'NONE',
        sexualContentOrNudity: 'INFREQUENT_OR_MILD',
        violenceCartoonOrFantasy: 'INFREQUENT_OR_MILD',
        violenceRealistic: 'INFREQUENT_OR_MILD',
        violenceRealisticProlongedGraphicOrSadistic: 'NONE',
        unrestrictedWebAccess: false,
        advertising: false,
        ageAssurance: false,
        healthOrWellnessTopics: false,
        lootBox: false,
        messagingAndChat: false,
        parentalControls: false,
        userGeneratedContent: false,
        kidsAgeBand: null,
        ageRatingOverride: 'NONE',
        koreaAgeRatingOverride: 'NONE',
      },
      release: { automaticRelease: false },
    },
  };
}

module.exports = () => ndertoKonfigurimin(botuesi, new Date().getFullYear());
module.exports.ndertoKonfigurimin = ndertoKonfigurimin;
