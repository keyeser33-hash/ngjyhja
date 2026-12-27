// The store texts, one source for both stores: dyqanet/store.config.js sends the Apple ones, the Google ones are pasted in Play Console.
// The limits are checked by __tests__/dyqanet.test.ts. Nothing here promises what the app does not do: a feature that goes, goes from
// here too (contract rule 71). No prices and no "free": both stores refuse them in these fields.

const PERSHKRIMI_SQ = `Ngjyhja është për ata që duan t’u mbetet diçka nga librat që lexojnë.

Hap librin tënd dhe lexo. Kur një fjali të prek, zgjidhe dhe vendose te Koka, Zemra, Barku ose Duart. Çdo fjali lëshon një pikë bojë në figurën tënde, që rri ulur mbi ujë. Sa më shumë ide kap, aq më shumë ngjyrë merr figura.

Nuk ka menu. Rrëshqit lart mbi figurë dhe vendet dalin nga koka e saj: rruga, biblioteka, libri që po lexon, thesari i ideve.

KATËR VENDE PËR IDETË
• Koka: qetësia
• Zemra: bukuria
• Barku: disiplina
• Duart: çfarë zbaton

LEXO LIBRAT E TU
• Hap skedarët PDF dhe EPUB që ke në telefon.
• Zgjidh ngjyrën e faqes (krem, sepia ose e errët) dhe madhësinë e shkronjave te librat EPUB.
• Vazhdo gjithmonë aty ku e le.

KAP ATË QË TË PREK
• Mbaj shtypur një fjalë, prek «Gjithë fjalinë» dhe zgjidh vendin, pa e lënë faqen.
• Idetë kthehen pas 1, 7, 30 dhe 90 ditësh, që të mos harrohen.
• Një fjalë mjafton për të gjetur përsëri një fjali, dhe mund t’ia dërgosh kujt të duash.
• Nga një ide bëhet një veprim, me afat nëse do.

SHIH RRUGËN TËNDE
• Një qëllim i vogël për çdo ditë, nga 10 deri në 60 minuta.
• Historia e leximit dhe e ideve.
• Një plan me shtatë fusha, nga Mendja te Bota.

LIBRA NË DOMEN PUBLIK
• Naim Frashëri në shqip, nga Wikisource.
• Klasikë në anglisht, nga Project Gutenberg.

GJITHÇKA MBETET TE TI
• Pa llogari, pa reklama dhe pa gjurmim.
• Librat dhe idetë ruhen në telefonin tënd.
• Kopja rezervë është një skedar që e ruan ku të duash.

Kujtesa ditore dhe tingulli i figurës janë të fikur derisa t’i ndezësh ti.`;

const PERSHKRIMI_EN = `Ngjyhja is a reading companion for people who want something to stay with them from the books they read. The app is in Albanian.

Open your own book and read. When a sentence moves you, select it and place it in one of four places: Head, Heart, Gut or Hands. Each sentence releases a drop of ink into your figure, seated above the water. The more ideas you keep, the more colour it takes on.

There is no menu. Swipe up on the figure and the places come out of its head: your path, the library, the book you are reading, your treasury of ideas.

FOUR PLACES FOR IDEAS
• Koka (Head): calm
• Zemra (Heart): beauty
• Barku (Gut): discipline
• Duart (Hands): what you will put into practice

READ YOUR OWN BOOKS
• Open the PDF and EPUB files on your phone.
• Choose the page colour (cream, sepia or dark) and, in EPUB books, the text size.
• Pick up where you left off.

KEEP WHAT MOVES YOU
• Hold a word, take the whole sentence and choose its place, without leaving the page.
• Ideas come back after 1, 7, 30 and 90 days, so they are not forgotten.
• One word is enough to find a sentence again, and you can send it to anyone.
• An idea can become an action, with a deadline if you want one.

SEE YOUR PATH
• A small goal for each day, from 10 to 60 minutes.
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
const SHENIME_PER_RISHIKIMIN = `The app is in Albanian. No account or sign-in is needed, and nothing is locked.

A short tour:
1. First launch shows four short steps. "Kapërce" skips them.
2. The first screen is the figure alone; it has no menu. Swipe up on it, or tap the small light above its head, and five names appear: "Rruga", "Biblioteka", the current book, "Thesari" and "Cilësimet". The book opens the reader; the others open as a sheet, closed with the X or a tap on the figure. On an empty shelf the middle name is "Shto librin e parë" (add the first book) and opens the library.
3. "Biblioteka" is the library. The + at the top adds a PDF or EPUB from the phone; "Libra falas" lists public domain books, for example "Bagëti e Bujqësija" by Naim Frashëri. "Shkarko" downloads one.
4. In a book, press and hold a word. A small bar appears: "Gjithë fjalinë" takes the whole sentence (or drag the handles), and four colours stand for four places: Koka (Head), Zemra (Heart), Barku (Gut), Duart (Hands). A tap on one keeps the sentence there.
5. Go back: the figure takes that colour, and a tap on that part of its body shows the sentence. "Thesari" lists the kept ideas; the three dots beside one offer "Ktheje në veprim" (turn it into an action), and "Rruga" lists those actions by book. Its first row, "Sot", is today: a kept idea comes back there from the next day, and stands in the sky above the figure.
6. "Cilësimet" is Settings: the look of the figure ("Pamja e figurës"), reading goal, daily reminder, backup, privacy policy.

The 3D figure is drawn on the device from files inside the app and works offline. The app goes online only when the person searches for or downloads a public domain book (gutendex.com, www.gutenberg.org, wikisource.org, ws-export.wmcloud.org). Notifications are local; there are no push notifications, purchases, ads or analytics.`;

module.exports = {
  apple: {
    // The App Store has no Albanian texts. Albania's store shows English (U.K.) first, so the Albanian text goes in that place.
    gjuha: 'en-GB',
    emri: 'Ngjyhja',
    nentitulli: 'Lexo, kap idetë, vepro',
    promocioni: 'Kap një fjali dhe zgjidh ku jeton: Koka, Zemra, Barku ose Duart. Figura jote merr ngjyrë me çdo fjali që kap.',
    fjaletKyce: ['libra', 'lexim', 'lexues', 'epub', 'pdf', 'ide', 'shenime', 'biblioteke', 'zakon', 'book', 'reader', 'notes', 'highlights'],
    pershkrimi: `${PERSHKRIMI_SQ}\n\n${NE_ANGLISHT_SHKURT}`,
    kategorite: ['BOOKS', 'EDUCATION'],
    // What is new, by version sent to the store. Apple does not show it for the very first one. Under 500 letters, so it can be pasted in
    // Play Console too.
    risite: {
      '1.5.0': 'Versioni i parë i Ngjyhjes.',
      '1.23.0': `• Shëno një libër me «E mbarova», nga Biblioteka ose në fund të tij.
• PDF-të e skanuara hapen, dhe faqja zmadhohet me dy gishta.
• Shto disa libra njëherësh. Shkarkimi vazhdon edhe kur largohesh.
• Pas librit, lista të pret aty ku e le.
• Leximi mbi mesnatë u takon të dyja ditëve.
• Te Sot, çdo përgjigje thotë kur kthehet fjalia.
• Ora e kujtesës zgjidhet nga një listë.
• Kush vjen nga një telefon tjetër e gjen «Kam një kopje» te hapat e parë.`,
    },
    shenime: SHENIME_PER_RISHIKIMIN,
  },
  google: {
    sq: {
      titulli: 'Ngjyhja: libra dhe ide',
      shkurt: 'Lexo librat e tu, kap fjalitë që të prekin dhe ktheji në veprime.',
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
