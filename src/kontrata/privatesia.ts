// Contract: the privacy policy. Owner: orchestrator. The one source for the sheet under Cilësimet and for the public page the stores
// ask for (dyqanet/faqet.mjs, with the English text of dyqanet/privatesia-en.ts). A test checks that every host the app contacts is
// named here: a new host, a new permission or anything that leaves the phone changes this text first (contract rule 70).
import botuesi from './botuesi.json';

/** One part of the policy: a title, sentences, and a list with what follows it. */
export interface PjesaEPolitikes { titulli: string; tekstet: readonly string[]; pikat?: readonly string[]; pas?: string }
export interface Politika { titulli: string; dataELexueshme: string; hyrja: string; pjeset: readonly PjesaEPolitikes[] }

/** Who publishes the app and where to write. Null until the owner gives them (botuesi.json); the public page is not built without them. */
export interface Botuesi { emri: string | null; kontakti: string | null; faqjaEPolitikes: string | null; faqjaENdihmes: string | null }
export const BOTUESI: Botuesi = botuesi;

/** Bumped with every change of the text. */
export const DATA_E_POLITIKES = '2026-12-27';

/** Every host the app contacts, in the order the policy names them. */
export const FAQET_E_LIDHURA = ['gutendex.com', 'www.gutenberg.org', 'wikisource.org', 'ws-export.wmcloud.org'] as const;

export const POLITIKA: Politika = {
  titulli: 'Politika e privatësisë',
  dataELexueshme: '27 dhjetor 2026',
  hyrja: 'Ngjyhja është një aplikacion për të lexuar librat e tu dhe për të mbajtur idetë që merr prej tyre. Nuk ka llogari, nuk ka reklama dhe nuk gjurmon askënd.',
  pjeset: [
    {
      titulli: 'Çfarë ruhet dhe ku',
      tekstet: ['Gjithçka ruhet në telefonin tënd, brenda aplikacionit:'],
      pikat: ['librat që shton dhe faqja ku ke mbetur', 'idetë, shënimet dhe veprimet që shkruan', 'koha e leximit, qëllimi i ditës dhe plani', 'cilësimet', '20 gabimet e fundit të vetë aplikacionit: kur dhe ku ndodhën, pa fjalitë dhe titujt e tu'],
      pas: 'Aplikacioni nuk ka server. Zhvilluesi nuk i merr dhe nuk i sheh dot këto të dhëna, prandaj as nuk ia jep kujt.',
    },
    {
      titulli: 'Kur lidhet me internetin',
      tekstet: ['Vetëm kur ti kërkon ose shkarkon një libër falas. Atëherë telefoni ua dërgon fjalët e kërkimit, ose titullin apo numrin e librit, drejtpërdrejt këtyre faqeve:'],
      pikat: ['gutendex.com: një shërbim i pavarur për kërkimin e librave të Project Gutenberg', 'www.gutenberg.org: librat e Project Gutenberg', 'wikisource.org: kërkimi te Wikisource', 'ws-export.wmcloud.org: librat e Wikisource'],
      pas: 'Si çdo faqe interneti, ato shohin edhe adresën IP të telefonit dhe emrin e aplikacionit, dhe kanë rregullat e tyre të privatësisë. Këtyre faqeve nuk u dërgohen kurrë idetë e tua dhe librat që ke shtuar vetë.',
    },
    {
      titulli: 'Kur dërgon një fjali ose hap një skedar',
      tekstet: [
        'Kur prek “Dërgoje”, fjalia shkon tek aplikacioni që zgjedh vetë. Bashkë me të shkojnë autori dhe titulli i librit, jo shënimi yt. Edhe teksti që zgjedh brenda një libri mund të kopjohet ose të ndahet nga menyja e vetë telefonit. Pas kësaj vlejnë rregullat e aplikacionit që zgjodhe.',
        'Kur hap me Ngjyhjen një skedar nga një aplikacion tjetër (te Android-i), një kopje e tij hyn te librat e tu në telefon dhe nuk dërgohet askund.',
        'Fjalëkalimi i një PDF-je të kyçur përdoret vetëm për ta hapur atë herë. Nuk ruhet dhe nuk dërgohet askund.',
        'Listën e gabimeve, te fundi i Cilësimeve, aplikacioni nuk e dërgon vetë: e dërgon ti, kur prek “Dërgo listën”.',
      ],
    },
    {
      titulli: 'Lejet dhe kujtesa ditore',
      tekstet: ['Aplikacioni kërkon vetëm lejen e njoftimeve, dhe vetëm kur ti ndez kujtesën ditore. Njoftimin e nxjerr vetë telefoni, pa kaluar nga asnjë server. E fik kur të duash te Cilësimet. Vendndodhja, kamera, mikrofoni, fotografitë dhe kontaktet nuk kërkohen.'],
    },
    {
      titulli: 'Kopjet rezervë',
      tekstet: [
        'Kopja bëhet vetëm kur e kërkon ti, dhe shkon vetëm aty ku e dërgon ti. Skedari nuk mbrohet me fjalëkalim, ndaj ruaje në një vend të sigurt. E njëjta gjë vlen për skedarin e të dhënave që mund të ruash kur rafti nuk hapet.',
        'Kur një version i ri ndryshon mënyrën si ruhen të dhënat, aplikacioni mban brenda vetes një kopje të atyre që ishin. E fshin vetë herën e parë që hapet si zakonisht pasi kanë kaluar 30 ditë.',
        'Vetë telefoni mund t’i përfshijë të dhënat e aplikacionit në kopjen e tij: te iCloud në iPhone, te llogaria Google në Android. Te Google nuk shkojnë skedarët e librave. Kjo kopje ndizet dhe fiket te cilësimet e telefonit.',
      ],
    },
    {
      titulli: 'Sa kohë mbahen të dhënat dhe si fshihen',
      tekstet: [
        'Të dhënat qëndrojnë në telefon derisa t’i fshish ti. Një libër, një ide ose një veprim hiqet brenda aplikacionit. Kur heq një libër, idetë, veprimet dhe koha e leximit që lidhen me të mbeten. Bashkë me idetë, veprimet dhe vendin në plan mbeten titulli dhe autori i librit, dhe një gjurmë e skedarit të tij që e njeh nëse e shton përsëri; ikin kur heq të fundit prej tyre. Nëse e kishe mbaruar, mbetet edhe koha kur e mbarove, për unazën e tij te figura (te librat falas edhe numri i librit te rafti falas). Koha e leximit dhe koha e mbarimit nuk fshihen veçmas: ikin bashkë me aplikacionin.',
        'Kur heq aplikacionin nga telefoni, fshihet gjithçka që mbante. Kopjet që ke ruajtur diku tjetër mbeten aty derisa t’i fshish vetë. Kopjen që mund të ketë bërë vetë telefoni e fshin te cilësimet e iCloud ose të llogarisë Google.',
      ],
    },
    {
      titulli: 'Dyqanet dhe fëmijët',
      tekstet: [
        'Apple dhe Google mund të mbledhin vetë të dhëna për shkarkimin dhe për gabimet teknike, sipas rregullave të tyre dhe cilësimeve të telefonit tënd.',
        'Aplikacioni nuk kërkon emër, moshë apo kontakt nga askush, as nga fëmijët.',
      ],
    },
    {
      titulli: 'Kur ndryshon kjo politikë',
      tekstet: ['Ndryshon data në krye, dhe teksti i ri del në aplikacion dhe te faqja publike që hapet nga dyqanet.'],
    },
  ],
};

/** The last part, with who publishes the app and where to write. Null while the owner has not given them: nothing is made up. */
export function pjesaEKontaktit(b: Botuesi): PjesaEPolitikes | null {
  return b.emri && b.kontakti ? { titulli: 'Kush e boton dhe ku mund t’i shkruash', tekstet: [`Ngjyhja zhvillohet dhe botohet nga ${b.emri}. Për çdo pyetje mbi të dhënat e tua shkruaj te ${b.kontakti}.`] } : null;
}
