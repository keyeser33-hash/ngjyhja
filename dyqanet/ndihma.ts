// The help page the App Store asks for (support URL): the questions a reader is likely to have, in Albanian and English.
export interface Pyetja { pyetja: string; pergjigja: string }
export const NDIHMA: { sq: readonly Pyetja[]; en: readonly Pyetja[] } = {
  sq: [
    { pyetja: 'Si shtoj një libër?', pergjigja: 'Hap Bibliotekën dhe prek shenjën + lart. Zgjidh një skedar PDF ose EPUB nga telefoni. Më poshtë, te “Libra falas”, gjen libra në domen publik.' },
    { pyetja: 'Si mbaj një fjali?', pergjigja: 'Mbaj gishtin mbi fjali derisa të zgjidhet, pastaj prek një nga katër ngjyrat: Koka, Zemra, Barku ose Duart. Idetë i gjen te Thesari.' },
    { pyetja: 'Si kaloj në një telefon të ri?', pergjigja: 'Te Cilësimet prek “Ruaj një kopje” dhe ruaje skedarin ku të duash. Në telefonin e ri prek “Rikthe nga një kopje”. Skedarët e librave i shton përsëri.' },
    { pyetja: 'Ku ruhen të dhënat e mia?', pergjigja: 'Në telefonin tënd. Aplikacioni nuk ka llogari dhe nuk ka server.' },
  ],
  en: [
    { pyetja: 'How do I add a book?', pergjigja: 'Open Biblioteka (Library) and tap the + at the top. Choose a PDF or EPUB file on your phone. Lower down, “Libra falas” lists public domain books.' },
    { pyetja: 'How do I keep a sentence?', pergjigja: 'Press and hold the sentence until it is selected, then tap one of the four colours: Koka (Head), Zemra (Heart), Barku (Gut) or Duart (Hands). You find your ideas in Thesari.' },
    { pyetja: 'How do I move to a new phone?', pergjigja: 'In Cilësimet (Settings) tap “Ruaj një kopje” (Save a backup) and keep the file where you like. On the new phone tap “Rikthe nga një kopje” (Restore). Add the book files again.' },
    { pyetja: 'Where is my data?', pergjigja: 'On your phone. The app has no account and no server.' },
  ],
};
