// The English text of the privacy policy, for the public page only (the app itself is in Albanian). Same parts in the same order as
// src/kontrata/privatesia.ts: change the two together (contract rule 70).
import type { Botuesi, PjesaEPolitikes, Politika } from '../src/kontrata/privatesia';

export const POLICY: Politika = {
  titulli: 'Privacy policy',
  dataELexueshme: '27 December 2026',
  hyrja: 'Ngjyhja is an app for reading your own books and keeping the ideas you take from them. It has no accounts, no ads and no tracking.',
  pjeset: [
    {
      titulli: 'What is stored, and where',
      tekstet: ['Everything is stored on your phone, inside the app:'],
      pikat: ['the books you add and the page you reached', 'the ideas, notes and actions you write', 'your reading time, daily goal and plan', 'your settings', 'the last 20 errors of the app itself: when and where they happened, without your sentences and titles'],
      pas: 'The app has no server. The developer does not receive this data and cannot see it, and so does not give it to anyone.',
    },
    {
      titulli: 'When the app goes online',
      tekstet: ['Only when you search for or download a free book. Your phone then sends the search words, or the title or number of the book, directly to these sites:'],
      pikat: ['gutendex.com: an independent service for searching Project Gutenberg books', 'www.gutenberg.org: Project Gutenberg books', 'wikisource.org: search on Wikisource', 'ws-export.wmcloud.org: Wikisource books'],
      pas: 'Like any website, they also see your phone’s IP address and the name of the app, and they have their own privacy rules. Your ideas and the books you added yourself are never sent to these sites.',
    },
    {
      titulli: 'When you send a sentence or open a file',
      tekstet: [
        'When you tap “Dërgoje” (Send), the sentence goes to the app you choose. The author and title of the book go with it; your note does not. Text you select inside a book can also be copied or shared from the phone’s own menu. After that, the rules of the app you chose apply.',
        'When you open a file from another app with Ngjyhja (on Android), a copy of it joins your books on the phone and is not sent anywhere.',
        'The password of a locked PDF is used only to open it that time. It is not stored and not sent anywhere.',
        'The app never sends the list of errors, at the end of Cilësimet (Settings), by itself: you send it, when you tap “Dërgo listën” (Send the list).',
      ],
    },
    {
      titulli: 'Permissions and the daily reminder',
      tekstet: ['The app asks only for permission to show notifications, and only when you turn on the daily reminder. The phone itself shows the notification; no server is involved. You can turn it off at any time in Cilësimet (Settings). The app does not ask for your location, camera, microphone, photos or contacts.'],
    },
    {
      titulli: 'Backups',
      tekstet: [
        'A backup is made only when you ask for it, and goes only where you send it. The file is not protected by a password, so keep it somewhere safe. The same goes for the data file you can save when the library does not open.',
        'When a new version changes how data is stored, the app keeps inside itself a copy of what was there before. It deletes that copy by itself the first time it opens normally after 30 days have passed.',
        'Your phone may include the app’s data in its own backup: iCloud on iPhone, your Google account on Android. The book files are left out of the Google copy. You control this backup in the phone’s settings.',
      ],
    },
    {
      titulli: 'How long data is kept, and how to delete it',
      tekstet: [
        'Data stays on your phone until you delete it. You can remove a book, an idea or an action inside the app. Removing a book does not remove the ideas, actions and reading time that came from it. The book’s title and author stay with those ideas and actions and with its place in the plan, together with a fingerprint of its file that recognises it if you add it again; they go when you remove the last of them. If you had finished the book, the time you finished it stays too, for its ring on the figure (for a free book, also its number on the free shelf). Reading time and that finishing time cannot be deleted separately; they go when you remove the app.',
        'Removing the app from your phone deletes everything it kept. Backups you saved elsewhere stay there until you delete them yourself. A copy the phone itself may have made is deleted in your iCloud or Google account settings.',
      ],
    },
    {
      titulli: 'App stores and children',
      tekstet: [
        'Apple and Google may themselves collect data about downloads and technical errors, under their own rules and your phone’s settings.',
        'The app does not ask anyone, including children, for a name, age or contact details.',
      ],
    },
    {
      titulli: 'When this policy changes',
      tekstet: ['The date at the top changes, and the new text appears in the app and on the public page linked from the app stores.'],
    },
  ],
};

export function contactPart(b: Botuesi): PjesaEPolitikes | null {
  return b.emri && b.kontakti ? { titulli: 'Who publishes the app and how to contact them', tekstet: [`Ngjyhja is developed and published by ${b.emri}. For any question about your data, write to ${b.kontakti}.`] } : null;
}
