// Contract: the privacy policy. Owner: orchestrator. The one source for the sheet under Cilësimet and for the public page the stores
// ask for (dyqanet/politika.mjs, with the English text of dyqanet/privatesia-en.ts). A test checks that every host the app contacts is
// named here: a new host, a new permission or anything that leaves the phone changes this text first (contract rule 70).
import botuesi from './botuesi.json';

/** One part of the policy: a title, sentences, and a list with what follows it. */
export interface PjesaEPolitikes { titulli: string; tekstet: readonly string[]; pikat?: readonly string[]; pas?: string }
export interface Politika { titulli: string; dataELexueshme: string; hyrja: string; pjeset: readonly PjesaEPolitikes[] }

/** Who publishes the app and where to write. Null until the owner gives them (botuesi.json); the public page is not built without them. */
export interface Botuesi { emri: string | null; kontakti: string | null; faqjaEPolitikes: string | null; faqjaENdihmes: string | null }
export const BOTUESI: Botuesi = botuesi;

/** Bumped with every change of the text. */
export const DATA_E_POLITIKES = '2026-12-22';

/** Every host the app contacts, in the order the policy names them. */
export const FAQET_E_LIDHURA = ['gutendex.com', 'www.gutenberg.org', 'wikisource.org', 'ws-export.wmcloud.org'] as const;

export const POLITIKA: Politika = {
  titulli: 'Politika e privatësisë',
  dataELexueshme: '22 dhjetor 2026',
  hyrja: 'Ngjyhja është një aplikacion për të lexuar librat e tu dhe për të mbajtur idetë që merr prej tyre. Nuk ka llogari, nuk ka reklama dhe nuk ndjek askënd.',
  pjeset: [
    {
      titulli: 'Çfarë ruhet dhe ku',
      tekstet: ['Gjithçka ruhet në telefonin tënd, brenda aplikacionit:'],
      pikat: ['librat që shton dhe faqja ku ke mbetur', 'idetë, shënimet dhe veprimet që shkruan', 'koha e leximit, qëllimi i ditës dhe plani', 'cilësimet'],
      pas: 'Aplikacioni nuk ka server. Zhvilluesi nuk i merr dhe nuk i sheh dot këto të dhëna, prandaj as nuk ia jep kujt.',
    },
    {
      titulli: 'Kur lidhet me internetin',
      tekstet: ['Vetëm kur ti kërkon ose shkarkon një libër falas. Atëherë telefoni ua dërgon fjalët e kërkimit, ose emrin e librit, drejtpërdrejt këtyre faqeve:'],
      pikat: ['gutendex.com: katalogu i librave të Project Gutenberg', 'www.gutenberg.org: librat e Project Gutenberg', 'wikisource.org: kërkimi te Wikisource', 'ws-export.wmcloud.org: librat e Wikisource'],
      pas: 'Si çdo faqe interneti, ato shohin edhe adresën IP të telefonit dhe emrin e aplikacionit, dhe kanë rregullat e tyre të privatësisë. Emri yt, idetë dhe librat që ke shtuar vetë nuk dërgohen kurrë.',
    },
    {
      titulli: 'Lejet dhe kujtesa ditore',
      tekstet: ['Aplikacioni kërkon vetëm lejen e njoftimeve, dhe vetëm kur ti ndez kujtesën ditore. Njoftimin e nxjerr vetë telefoni, pa kaluar nga asnjë server. E fik kur të duash te Cilësimet. Vendndodhja, kamera, mikrofoni, fotografitë dhe kontaktet nuk kërkohen.'],
    },
    {
      titulli: 'Kopjet rezervë',
      tekstet: [
        'Kopja bëhet vetëm kur e kërkon ti, dhe shkon vetëm aty ku e dërgon ti. Skedari nuk mbyllet me fjalëkalim, ndaj ruaje në një vend të sigurt.',
        'Vetë telefoni mund t’i përfshijë të dhënat e aplikacionit në kopjen e tij: te iCloud në iPhone, te llogaria Google në Android. Kjo ndizet dhe fiket te cilësimet e telefonit.',
      ],
    },
    {
      titulli: 'Sa mbahen dhe si fshihen',
      tekstet: ['Të dhënat qëndrojnë në telefon derisa t’i fshish ti. Një libër, një ide ose një veprim hiqet brenda aplikacionit. Kur heq aplikacionin nga telefoni, fshihet gjithçka që mbante. Kopjet që ke ruajtur diku tjetër i fshin aty ku i ruajte.'],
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
      tekstet: ['Data lart ndryshon dhe teksti i ri del këtu dhe te faqja e aplikacionit në dyqan.'],
    },
  ],
};

/** The last part, with who publishes the app and where to write. Null while the owner has not given them: nothing is made up. */
export function pjesaEKontaktit(b: Botuesi): PjesaEPolitikes | null {
  return b.emri && b.kontakti ? { titulli: 'Kush e boton dhe si të shkruash', tekstet: [`Ngjyhja botohet nga ${b.emri}. Për çdo pyetje mbi të dhënat e tua shkruaj te ${b.kontakti}.`] } : null;
}
