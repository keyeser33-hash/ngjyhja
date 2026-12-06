// Daily reminder on phones: local notifications with expo-notifications (SDK 58). The module is loaded lazily, inside the methods
// (lesson 17): a build without the native part must not stop the app, the reminder just says `pa-mbeshtetje`.
import { Platform } from 'react-native';
import type * as Njoftimet from 'expo-notifications';
import { TITULLI_I_KUJTESES, type GjendjaEKujteses, type KujtesaDitore, type Preferencat } from '../kontrata/aplikacioni';
import {
  EMRI_I_KANALIT, KANALI_I_KUJTESES, PARAPREFIKSI_I_KUJTESES, datatEKujtesave, identifikuesiPerDiten, tekstiPerDiten,
} from './logjika';

export { sinkronizoKujtesen } from './logjika';

type Moduli = typeof Njoftimet;

function ngarko(): Moduli | null {
  try { return require('expo-notifications') as Moduli; } catch (e) { console.warn('expo-notifications mungon në këtë ndërtim', e); return null; }
}

let driteza = false;
/** A reminder that arrives while the app is open shows nothing (the person is already here). Set once. */
function vendosDriten(n: Moduli): void {
  if (driteza) return;
  n.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
  });
  driteza = true;
}

/** Android 8+: the channel must exist before a notification is posted and before the permission is asked. Safe to repeat. */
async function krijoKanalin(n: Moduli, sistemi: string): Promise<void> {
  if (sistemi !== 'android') return;
  await n.setNotificationChannelAsync(KANALI_I_KUJTESES, { name: EMRI_I_KANALIT, importance: n.AndroidImportance.DEFAULT });
}

/** granted, or iOS "provisional" / "ephemeral" (delivered quietly): allowed. Anything else: refused or not asked. */
function nga(p: Njoftimet.NotificationPermissionsStatus): GjendjaEKujteses {
  const ios = p.ios?.status;
  return p.granted || ios === 3 || ios === 4 ? 'ok' : 'pa-leje';
}

async function gjendja(n: Moduli): Promise<GjendjaEKujteses> { return nga(await n.getPermissionsAsync()); }

export function krijoKujtesen(): KujtesaDitore { return krijoKujtesenMe(Platform.OS); }

/** The same with the system named (`'android'`, `'ios'`); tests use this to try both without a real phone. */
export function krijoKujtesenMe(sistemi: string): KujtesaDitore {
  // The handler goes on at start-up, before any notification can arrive; a failure here is not fatal.
  try { const n = ngarko(); if (n) vendosDriten(n); } catch (e) { console.warn('Dëgjuesi i njoftimeve nuk u vendos', e); }

  /** Runs `pune` with the module; the module missing is `pa-mbeshtetje`, any other failure is logged and also `pa-mbeshtetje` (never a throw). */
  async function mbroj(pune: (n: Moduli) => Promise<GjendjaEKujteses>): Promise<GjendjaEKujteses> {
    const n = ngarko();
    if (!n) return 'pa-mbeshtetje';
    try { vendosDriten(n); return await pune(n); } catch (e) { console.warn('Kujtesa dështoi', e); return 'pa-mbeshtetje'; }
  }

  return {
    gjendja: () => mbroj((n) => gjendja(n)),

    kerkoLeje: () => mbroj(async (n) => {
      await krijoKanalin(n, sistemi);
      return nga(await n.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
    }),

    planifiko: (k: Preferencat['kujtesa'], tani: Date, sotMjafton: boolean) => mbroj(async (n) => {
      // Always clear this app's own reminders first (the person may have switched it off); other notifications are left alone.
      for (const x of await n.getAllScheduledNotificationsAsync()) {
        if (x.identifier.startsWith(PARAPREFIKSI_I_KUJTESES)) await n.cancelScheduledNotificationAsync(x.identifier);
      }
      const gj = await gjendja(n); // never asks: asking belongs to kerkoLeje, when the person switches the reminder on
      if (!k.ndezur || gj !== 'ok') return gj;
      await krijoKanalin(n, sistemi);
      for (const data of datatEKujtesave(k, tani, sotMjafton)) {
        await n.scheduleNotificationAsync({
          identifier: identifikuesiPerDiten(data),
          content: { title: TITULLI_I_KUJTESES, body: tekstiPerDiten(data), sound: 'default' },
          trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: data, channelId: KANALI_I_KUJTESES },
        });
      }
      return 'ok';
    }),
  };
}
