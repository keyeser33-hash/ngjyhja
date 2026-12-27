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

/** granted, or iOS "provisional" / "ephemeral" (delivered quietly): `ok`. Not granted and the phone may still be asked (never asked, or Android
 *  allows one more ask): `pa-pyetur`. Refused and the phone will not ask again: `pa-leje`. */
function nga(p: Njoftimet.NotificationPermissionsStatus): GjendjaEKujteses {
  const ios = p.ios?.status;
  if (p.granted || ios === 3 || ios === 4) return 'ok';
  if (p.status === 'undetermined' || p.canAskAgain) return 'pa-pyetur';
  return 'pa-leje';
}

/** Cancels this app's planned reminders, except those in `mbahen`. Notifications of anything else are left alone. */
async function hiqTePlanifikuarat(n: Moduli, mbahen: ReadonlySet<string>): Promise<void> {
  for (const { identifier } of await n.getAllScheduledNotificationsAsync()) {
    if (identifier.startsWith(PARAPREFIKSI_I_KUJTESES) && !mbahen.has(identifier)) await n.cancelScheduledNotificationAsync(identifier);
  }
}

/** The person is in the app: a reminder still lying among the phone's notifications has done its work. A failure is a warning only. */
async function hiqTeShfaqurat(n: Moduli): Promise<void> {
  try {
    for (const { request } of await n.getPresentedNotificationsAsync()) {
      if (request.identifier.startsWith(PARAPREFIKSI_I_KUJTESES)) await n.dismissNotificationAsync(request.identifier);
    }
  } catch (e) { console.warn('Kujtesa e shfaqur nuk u hoq', e); }
}

async function gjendja(n: Moduli): Promise<GjendjaEKujteses> { return nga(await n.getPermissionsAsync()); }

export function krijoKujtesen(): KujtesaDitore { return krijoKujtesenMe(Platform.OS); }

/** The same with the system named (`'android'`, `'ios'`); tests use this to try both without a real phone. */
export function krijoKujtesenMe(sistemi: string): KujtesaDitore {
  // The handler goes on at start-up, before any notification can arrive; a failure here is not fatal.
  try { const n = ngarko(); if (n) vendosDriten(n); } catch (e) { console.warn('Dëgjuesi i njoftimeve nuk u vendos', e); }

  /** Runs `pune` with the module; the module missing is `pa-mbeshtetje`, any other failure is logged and is `gabim` (never a throw). */
  async function mbroj(pune: (n: Moduli) => Promise<GjendjaEKujteses>): Promise<GjendjaEKujteses> {
    const n = ngarko();
    if (!n) return 'pa-mbeshtetje';
    try { vendosDriten(n); return await pune(n); } catch (e) { console.warn('Kujtesa dështoi', e); return 'gabim'; }
  }

  /** `kerkoLeje` and `planifiko` run one after another: a later call starts only when the earlier one has finished, so the last call wins. */
  let radha: Promise<unknown> = Promise.resolve();
  function neRadhe(pune: () => Promise<GjendjaEKujteses>): Promise<GjendjaEKujteses> {
    const rezultati = radha.then(pune, pune);
    radha = rezultati;
    return rezultati;
  }

  return {
    gjendja: () => mbroj((n) => gjendja(n)),

    kerkoLeje: () => neRadhe(() => mbroj(async (n) => {
      await krijoKanalin(n, sistemi);
      const gj = nga(await n.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
      return gj === 'pa-pyetur' ? 'pa-leje' : gj; // the phone was just asked: an answer that is not "yes" is a refusal
    })),

    planifiko: (k: Preferencat['kujtesa'], tani: Date, sotMjafton: boolean) => neRadhe(() => mbroj(async (n) => {
      // Never asks: asking belongs to kerkoLeje, when the person switches the reminder on. Switched off, the old ones go whatever the phone answers.
      const gj = k.ndezur ? await gjendja(n) : null;
      const datat = gj === 'ok' ? datatEKujtesave(k, tani, sotMjafton) : [];
      // A day that stays planned is not cancelled first: planning it again under its own name replaces it, so an app closed halfway through
      // still leaves the reminders that were there. It is always planned again: after a forced stop the phone lists alarms it has forgotten.
      await hiqTePlanifikuarat(n, new Set(datat.map(identifikuesiPerDiten)));
      if (datat.length > 0) await krijoKanalin(n, sistemi);
      for (const data of datat) {
        await n.scheduleNotificationAsync({
          identifier: identifikuesiPerDiten(data),
          content: { title: TITULLI_I_KUJTESES, body: tekstiPerDiten(data), sound: 'default' },
          trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: data, channelId: KANALI_I_KUJTESES },
        });
      }
      await hiqTeShfaqurat(n);
      return gj ?? await gjendja(n);
    })),
  };
}
