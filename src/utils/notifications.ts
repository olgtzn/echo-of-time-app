const REMINDER_KEY = 'echo_of_time_daily_reminder_v1';
const REMINDER_NOTIF_ID = 7001;

export function isDailyReminderEnabled(): boolean {
  try {
    return localStorage.getItem(REMINDER_KEY) === '1';
  } catch {
    return false;
  }
}

export async function setDailyReminder(
  enable: boolean,
  streakDays: number
): Promise<{ enabled: boolean; message: string }> {
  const capLocal = (window as any)?.Capacitor?.Plugins?.LocalNotifications;

  if (!enable) {
    try {
      localStorage.setItem(REMINDER_KEY, '0');
      if (capLocal) {
        await capLocal.cancel({ notifications: [{ id: REMINDER_NOTIF_ID }] });
      }
    } catch {}
    return { enabled: false, message: 'Daily streak reminder turned off.' };
  }

  // 1. Native Android / iOS Capacitor LocalNotifications
  if (capLocal) {
    try {
      const perm = await capLocal.requestPermissions();
      if (perm?.display !== 'granted') {
        return { enabled: false, message: 'Notification permission denied in system settings.' };
      }
      await capLocal.cancel({ notifications: [{ id: REMINDER_NOTIF_ID }] }).catch(() => {});
      await capLocal.schedule({
        notifications: [
          {
            id: REMINDER_NOTIF_ID,
            title: '⏳ Today’s Mystery Empire is Waiting!',
            body: `Keep your 🔥 ${streakDays}-day Imperial Streak alive & conquer a new realm in Echo Of Time!`,
            schedule: {
              on: { hour: 19, minute: 30 },
              allowWhileIdle: true,
            },
          },
        ],
      });
      localStorage.setItem(REMINDER_KEY, '1');
      return { enabled: true, message: 'Daily 19:30 streak reminder activated!' };
    } catch {
      // Fall back to Web Notification below
    }
  }

  // 2. Web / PWA Notification fallback
  if (typeof window !== 'undefined' && 'Notification' in window) {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      return { enabled: false, message: 'Please allow notifications in browser settings.' };
    }
    localStorage.setItem(REMINDER_KEY, '1');
    try {
      new Notification('⏳ Echo Of Time — Daily Reminder Active!', {
        body: `We’ll remind you to keep your 🔥 ${streakDays}-day streak alive!`,
        icon: '/icon-192.png',
      });
    } catch {}
    return { enabled: true, message: 'Daily streak reminder enabled!' };
  }

  localStorage.setItem(REMINDER_KEY, '1');
  return { enabled: true, message: 'Daily streak reminder saved!' };
}
