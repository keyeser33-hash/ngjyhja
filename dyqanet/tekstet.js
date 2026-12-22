// The store texts, one source for both stores: dyqanet/store.config.js sends the Apple ones, the Google ones are pasted in Play Console.
// The limits are checked by __tests__/dyqanet.test.ts. Nothing here promises what the app does not do: a feature that goes, goes from
// here too (contract rule 71). No prices and no "free": both stores refuse them in these fields.

const PERSHKRIMI_SQ = `Ngjyhja është për ata që duan t’u mbetet diçka nga librat që lexojnë.

Hap librin tënd dhe lexo. Kur një fjali të prek, zgjidhe dhe vendose te Koka, Zemra, Barku ose Duart. Çdo fjali lëshon një pikë bojë në figurën tënde, që rri ulur mbi ujë. Sa më shumë ide mban, aq më shumë ngjyrë merr.

KATËR VENDE PËR IDETË
• Koka: qetësia
• Zemra: bukuria
• Barku: disiplina
• Duart: çfarë zbaton

LEXO LIBRAT E TU
• Hap skedarët PDF dhe EPUB që ke në telefon.
• Zgjidh madhësinë e shkronjave dhe ngjyrën e faqes: krem, sepia ose e errët.
• Vazhdo gjithmonë aty ku e le.

MBAJ ÇFARË TË PREK
• Një prekje dhe fjalia ruhet, pa e lënë faqen.
• Idetë kthehen pas 1, 7, 30 dhe 90 ditësh, që të mos harrohen.
• Nga një ide bëhet një veprim, me afat nëse do.

SHIH RRUGËN TËNDE
• Një qëllim i vogël për çdo ditë, sa minuta të duash.
• Historia e leximit dhe e ideve.
• Një plan me shtatë fusha, nga Mendja te Bota.

LIBRA NË DOMEN PUBLIK
• Naim Frashëri në shqip, nga Wikisource.
• Klasikë në anglisht, nga Project Gutenberg.

GJITHÇKA MBETET TE TI
• Pa llogari, pa reklama dhe pa ndjekje.
• Librat dhe idetë ruhen në telefonin tënd.
• Kopja rezervë është një skedar që e ruan ku të duash.

Kujtesa ditore dhe tingulli i figurës janë të fikura derisa t’i ndezësh ti.`;

const PERSHKRIMI_EN = `Ngjyhja is a reading companion for people who want something to stay with them from the books they read. The app is in Albanian.

Open your own book and read. When a sentence moves you, select it and place it in one of four places: Head, Heart, Gut or Hands. Each sentence releases a drop of ink into your figure, seated above the water. The more ideas you keep, the more colour it takes on.

FOUR PLACES FOR IDEAS
• Koka (Head): calm
• Zemra (Heart): beauty
• Barku (Gut): discipline
• Duart (Hands): what you will put into practice

READ YOUR OWN BOOKS
• Open the PDF and EPUB files on your phone.
• Choose the text size and the page colour: cream, sepia or dark.
• Always continue where you stopped.

KEEP WHAT MOVES YOU
• One tap keeps the sentence, without leaving the page.
• Ideas come back after 1, 7, 30 and 90 days, so they are not forgotten.
• An idea can become an action, with a date if you want one.

SEE YOUR WAY
• A small goal for each day, as many minutes as you like.
• The history of your reading and ideas.
• A plan with seven fields, from the mind to the world.

PUBLIC DOMAIN BOOKS
• Naim Frashëri in Albanian, from Wikisource.
• Classics in English, from Project Gutenberg.

EVERYTHING STAYS WITH YOU
• No account, no ads and no tracking.
• Books and ideas are stored on your phone.
• The backup is one file that you keep where you like.

The daily reminder and the sound of the figure are off until you turn them on.`;

const NE_ANGLISHT_SHKURT = `IN ENGLISH
Ngjyhja is a reading companion in Albanian. Open your own PDF and EPUB books, keep the sentences that move you in one of four places (Head, Heart, Gut, Hands) and watch a figure take on colour. Ideas come back after 1, 7, 30 and 90 days and can become actions. No account, no ads, no tracking.`;

/** For Apple's reviewer, in English. */
const SHENIME_PER_RISHIKIMIN = `The app is in Albanian. No account or sign-in is needed, and every feature is available at once.

A short tour:
1. First launch shows four short steps. "Kapërce" skips them.
2. "Biblioteka", in the bar at the bottom, is the library. The + at the top adds a PDF or EPUB from the phone; "Libra falas" lists public domain books, for example "Bagëti e Bujqësija" by Naim Frashëri. "Shkarko" downloads one.
3. In a book, press and hold to select a sentence. A small bar appears with four colours: Koka (Head), Zemra (Heart), Barku (Gut), Duart (Hands). One tap keeps the sentence there.
4. Go back: the figure on the first screen takes that colour. "Thesari" lists the kept ideas, "Sot" is today, "Rruga" shows what came from each book.
5. The gear opens "Cilësimet" (Settings): reading goal, daily reminder, backup, privacy policy.

The 3D figure is drawn on the device from files inside the app and works offline. The app goes online only when the person searches for or downloads a public domain book (gutendex.com, www.gutenberg.org, wikisource.org, ws-export.wmcloud.org). Notifications are local; there are no push notifications, purchases, ads or analytics.`;

module.exports = {
  apple: {
    // The App Store has no Albanian texts. Albania's store shows English (U.K.) first, so the Albanian text goes in that place.
    gjuha: 'en-GB',
    emri: 'Ngjyhja',
    nentitulli: 'Lexo, mbaj idetë, vepro',
    promocioni: 'Çdo fjali që mban zë një vend: Koka, Zemra, Barku ose Duart. Figura jote merr ngjyrë ndërsa lexon.',
    fjaletKyce: ['libra', 'lexim', 'lexues', 'epub', 'pdf', 'ide', 'shenime', 'biblioteke', 'zakon', 'book', 'reader', 'notes', 'highlights'],
    pershkrimi: `${PERSHKRIMI_SQ}\n\n${NE_ANGLISHT_SHKURT}`,
    kategorite: ['BOOKS', 'EDUCATION'],
    shenime: SHENIME_PER_RISHIKIMIN,
  },
  google: {
    sq: {
      titulli: 'Ngjyhja: libra dhe ide',
      shkurt: 'Lexo librat e tu, mbaj fjalitë që të prekin dhe ktheji në veprime.',
      plot: PERSHKRIMI_SQ,
    },
    'en-US': {
      titulli: 'Ngjyhja: books and ideas',
      shkurt: 'Read your books, keep the sentences that move you, turn them into action.',
      plot: PERSHKRIMI_EN,
    },
    kategoria: 'Books & Reference',
  },
};
