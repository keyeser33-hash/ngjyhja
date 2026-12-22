// The English text of the privacy policy, for the public page only (the app itself is in Albanian). Same parts in the same order as
// src/kontrata/privatesia.ts: change the two together (contract rule 70).
import type { Botuesi, PjesaEPolitikes, Politika } from '../src/kontrata/privatesia';

export const POLICY: Politika = {
  titulli: 'Privacy policy',
  dataELexueshme: '22 December 2026',
  hyrja: 'Ngjyhja is an app for reading your own books and keeping the ideas you take from them. It has no accounts, no ads and no tracking.',
  pjeset: [
    {
      titulli: 'What is stored, and where',
      tekstet: ['Everything is stored on your phone, inside the app:'],
      pikat: ['the books you add and the page you reached', 'the ideas, notes and actions you write', 'your reading time, daily goal and plan', 'your settings'],
      pas: 'The app has no server. The developer does not receive this data and cannot see it, and so does not give it to anyone.',
    },
    {
      titulli: 'When the app goes online',
      tekstet: ['Only when you search for or download a free book. Your phone then sends the search words, or the name of the book, directly to these sites:'],
      pikat: ['gutendex.com: the catalogue of Project Gutenberg books', 'www.gutenberg.org: Project Gutenberg books', 'wikisource.org: search on Wikisource', 'ws-export.wmcloud.org: Wikisource books'],
      pas: 'Like any website, they also see your phone’s IP address and the name of the app, and they have their own privacy rules. Your name, your ideas and the books you added yourself are never sent.',
    },
    {
      titulli: 'Permissions and the daily reminder',
      tekstet: ['The app asks only for permission to show notifications, and only when you turn on the daily reminder. The phone itself shows the notification; no server is involved. You can turn it off at any time in Cilësimet (Settings). The app does not ask for your location, camera, microphone, photos or contacts.'],
    },
    {
      titulli: 'Backups',
      tekstet: [
        'A backup is made only when you ask for it, and goes only where you send it. The file is not protected by a password, so keep it somewhere safe.',
        'Your phone may include the app’s data in its own backup: iCloud on iPhone, your Google account on Android. You control this in the phone’s settings.',
      ],
    },
    {
      titulli: 'How long data is kept, and how to delete it',
      tekstet: ['Data stays on your phone until you delete it. You can remove a book, an idea or an action inside the app. Removing the app from your phone deletes everything it kept. Backups you saved elsewhere are deleted where you saved them.'],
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
      tekstet: ['The date above changes, and the new text appears here and on the app’s store page.'],
    },
  ],
};

export function contactPart(b: Botuesi): PjesaEPolitikes | null {
  return b.emri && b.kontakti ? { titulli: 'Who publishes the app and how to write', tekstet: [`Ngjyhja is published by ${b.emri}. For any question about your data, write to ${b.kontakti}.`] } : null;
}
