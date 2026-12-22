// The help page the App Store asks for (support URL): the questions a reader is likely to have, in Albanian and English.
export interface Pyetja { pyetja: string; pergjigja: string }
export const NDIHMA: { sq: readonly Pyetja[]; en: readonly Pyetja[] } = {
  sq: [
    { pyetja: 'Ku janë vendet e aplikacionit?', pergjigja: 'Dalin nga figura. Rrëshqit lart mbi të, ose prek dritën e vogël mbi kokë, dhe dalin Rruga, Biblioteka, libri që po lexon, Thesari dhe Cilësimet. Një rrëshqitje e gjatë, deri sa del “Lësho për ta lexuar”, e hap librin menjëherë. Për t’u kthyer prek figurën ose shenjën ✕.' },
    { pyetja: 'Si shtoj një libër?', pergjigja: 'Hap Bibliotekën dhe prek shenjën + lart. Zgjidh një skedar PDF ose EPUB nga telefoni. Më poshtë, te “Libra falas”, gjen libra në domen publik. Kufiri është 40 MB për libër. Te një PDF i skanuar fjalitë nuk zgjidhen dot, sepse faqja është një fotografi.' },
    { pyetja: 'Si kap një fjali?', pergjigja: 'Mbaj gishtin mbi një fjalë, zgjate zgjedhjen deri në fund të fjalisë, pastaj prek një nga katër ngjyrat: Koka, Zemra, Barku ose Duart. Idetë i gjen te Thesari.' },
    { pyetja: 'Si kaloj në një telefon të ri?', pergjigja: 'Te Cilësimet prek “Ruaj një kopje” dhe ruaje skedarin ku të duash. Në telefonin e ri prek “Rikthe nga një kopje”. Pastaj, te Biblioteka, prek çdo libër ku shkruan “Pa skedar” dhe zgjidh skedarin e tij; librat falas i shkarkon përsëri. Qëllimin e ditës dhe kujtesën i vendos sërish.' },
    { pyetja: 'Ku ruhen të dhënat e mia?', pergjigja: 'Në telefonin tënd. Aplikacioni nuk ka llogari dhe nuk ka server.' },
  ],
  en: [
    { pyetja: 'Where are the places of the app?', pergjigja: 'They come out of the figure. Swipe up on it, or tap the small light above its head, and you see Rruga (your path), Biblioteka (Library), the book you are reading, Thesari (your ideas) and Cilësimet (Settings). A long swipe, held until “Lësho për ta lexuar” appears, opens the book at once. To return, tap the figure or the ✕.' },
    { pyetja: 'How do I add a book?', pergjigja: 'Open Biblioteka (Library) and tap the + at the top. Choose a PDF or EPUB file on your phone. Lower down, “Libra falas” lists public domain books. The limit is 40 MB per book. In a scanned PDF sentences cannot be selected, because the page is a photograph.' },
    { pyetja: 'How do I keep a sentence?', pergjigja: 'Press and hold a word, drag the handles to cover the sentence, then tap one of the four colours: Koka (Head), Zemra (Heart), Barku (Gut) or Duart (Hands). You find your ideas in Thesari.' },
    { pyetja: 'How do I move to a new phone?', pergjigja: 'In Cilësimet (Settings) tap “Ruaj një kopje” (Save a backup) and keep the file where you like. On the new phone tap “Rikthe nga një kopje” (Restore). Then, in Biblioteka, tap each book marked “Pa skedar” (no file) and choose its file, or download it again if it is a free book. Set your daily goal and reminder again.' },
    { pyetja: 'Where is my data?', pergjigja: 'On your phone. The app has no account and no server.' },
  ],
};
