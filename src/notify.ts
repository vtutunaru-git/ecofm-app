import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { stickyPosts } from './lib/api';
import { localKey, planReminders } from './lib/reminders';
import { fmtMin, nextAiring, Slot } from './lib/schedule';
import { Alarm, getState, ready, Reminder, setState } from './store';

const native = Platform.OS !== 'web';
const TASK = 'ecofm-alerte';
const W = Notifications.SchedulableTriggerInputTypes?.WEEKLY;

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  TaskManager.defineTask(TASK, async () => {
    try {
      await checkAlerts();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function setupChannels() {
  if (Platform.OS !== 'android') return;
  const { AndroidImportance: I } = Notifications;
  await Notifications.setNotificationChannelAsync('alarma', { name: 'Alarmă', importance: I.MAX, vibrationPattern: [0, 400, 200, 400], bypassDnd: false });
  await Notifications.setNotificationChannelAsync('emisiuni', { name: 'Emisiuni urmărite', importance: I.HIGH });
  await Notifications.setNotificationChannelAsync('stiri', { name: 'Știri importante', importance: I.DEFAULT });
}

export async function allowed(): Promise<boolean> {
  if (!native) return true;
  await setupChannels();
  const p = await Notifications.getPermissionsAsync();
  return p.granted || (await Notifications.requestPermissionsAsync()).granted;
}

const cancel = (id: string) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {});

export async function applyAlarm(a: Alarm): Promise<boolean> {
  if (a.on && !(await allowed())) return false;
  if (native) {
    await Promise.all([0, 1, 2, 3, 4, 5, 6].map((d) => cancel(`alarma-${d}`)));
    if (a.on)
      for (const d of a.days)
        await Notifications.scheduleNotificationAsync({
          identifier: `alarma-${d}`,
          content: { title: 'Bună dimineața de la EcoFM', body: 'Atinge ca să pornești radioul.', sound: true, data: { kind: 'live' }, priority: 'max' },
          trigger: { type: W, channelId: 'alarma', weekday: ((d + 1) % 7) + 1, hour: a.h, minute: a.m },
        });
  }
  await setState({ alarm: a });
  return true;
}

const remind = async (id: string, r: Reminder) => {
  if (!native) return;
  const at = nextAiring(r);
  await Notifications.scheduleNotificationAsync({
    identifier: `emisiune-${id}`,
    content: { title: `Începe ${r.show}`, body: `Acum la EcoFM, ora ${fmtMin(r.start)} la Chișinău.`, data: { kind: 'live' } },
    trigger: { type: W, channelId: 'emisiuni', weekday: at.getDay() + 1, hour: at.getHours(), minute: at.getMinutes() },
  });
};

export async function toggleReminder(s: Slot): Promise<boolean> {
  const { [s.id]: had, ...rest } = getState().reminders;
  if (had) {
    if (native) await cancel(`emisiune-${s.id}`);
    await setState({ reminders: rest });
    return true;
  }
  if (!(await allowed())) return false;
  const r: Reminder = { day: s.day, start: s.start, show: s.show, at: localKey(s) };
  await remind(s.id, r);
  await setState({ reminders: { ...rest, [s.id]: r } });
  return true;
}

/** După fiecare grilă nouă, mută memento-urile la ora actuală a emisiunii. */
export async function syncReminders(slots: Slot[]) {
  await ready;
  const old = getState().reminders;
  const next = planReminders(old, slots);
  for (const id of Object.keys(old)) if (!next[id] && native) await cancel(`emisiune-${id}`);
  for (const [id, r] of Object.entries(next)) if (r.at !== old[id]?.at || r.show !== old[id]?.show) await remind(id, r);
  await setState({ reminders: next });
}

export async function setAlerts(on: boolean): Promise<boolean> {
  if (on && !(await allowed())) return false;
  if (native) {
    if (on) {
      // Ce este deja fixat pe site nu mai e noutate.
      const seen = await stickyPosts().then((p) => p.map((x) => x.id)).catch(() => []);
      await setState({ seenAlerts: [...new Set([...getState().seenAlerts, ...seen])] });
      await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
    } else await BackgroundTask.unregisterTaskAsync(TASK).catch(() => {});
  }
  await setState({ alerts: on });
  return true;
}

export async function checkAlerts() {
  await ready;
  const { alerts, seenAlerts } = getState();
  if (!alerts) return;
  const fresh = (await stickyPosts()).filter((p) => !seenAlerts.includes(p.id));
  if (!fresh.length) return;
  await setState({ seenAlerts: [...seenAlerts, ...fresh.map((p) => p.id)].slice(-50) });
  for (const p of fresh)
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.excerpt.slice(0, 140), data: { kind: 'post', id: p.id } },
      trigger: Platform.OS === 'android' ? { channelId: 'stiri' } : null,
    });
}

/** Ce se întâmplă la atingerea unei notificări, inclusiv când aplicația era închisă. */
export function listen(on: { live: () => void; post: (id: number) => void }) {
  if (!native) return () => {};
  const run = (d: any) => (d?.kind === 'live' ? on.live() : d?.kind === 'post' && on.post(Number(d.id)));
  const last = Notifications.getLastNotificationResponse();
  if (last) {
    run(last.notification.request.content.data);
    Notifications.clearLastNotificationResponse();
  }
  const a = Notifications.addNotificationResponseReceivedListener((r) => {
    run(r.notification.request.content.data);
    Notifications.clearLastNotificationResponse();
  });
  // Dacă aplicația e deschisă când sună alarma, radioul pornește singur.
  const b = Notifications.addNotificationReceivedListener((n) => {
    if (n.request.identifier.startsWith('alarma-')) on.live();
  });
  return () => (a.remove(), b.remove());
}
