export interface ReminderSettings {
  enabled: boolean;
  time: string;
  rest: boolean;
}

export const REMINDER_EVENT = 'fitquest:reminders';

const key = (userId: string) => `fitquest_reminders_${userId}`;

export const readReminders = (userId: string | undefined): ReminderSettings => {
  if (!userId) return { enabled: false, time: '18:00', rest: true };
  try {
    const raw = localStorage.getItem(key(userId));
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      enabled: Boolean(parsed?.enabled),
      time: typeof parsed?.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time) ? parsed.time : '18:00',
      rest: parsed?.rest !== false,
    };
  } catch {
    return { enabled: false, time: '18:00', rest: true };
  }
};

export const saveReminders = (userId: string, settings: ReminderSettings): void => {
  try {
    localStorage.setItem(key(userId), JSON.stringify(settings));
    window.dispatchEvent(new Event(REMINDER_EVENT));
  } catch {
    // Settings stay in memory for this session.
  }
};

export const notificationSupported = (): boolean =>
  typeof window !== 'undefined' && 'Notification' in window;

export const notificationPermission = (): NotificationPermission | 'unsupported' =>
  notificationSupported() ? Notification.permission : 'unsupported';

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!notificationSupported()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
};

export const showNotification = (title: string, body: string, tag: string): void => {
  if (!notificationSupported() || Notification.permission !== 'granted') return;
  const show = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification(title, {
          body,
          tag,
          icon: '/pwa-192x192.png',
          badge: '/favicon-32x32.png',
          data: { url: '/' },
        });
        return;
      }
      new Notification(title, { body, tag, icon: '/pwa-192x192.png' });
    } catch {
      // Some browsers only allow notifications from a service worker.
    }
  };
  void show();
};

export const notifyRestFinished = (userId: string | undefined): void => {
  if (!userId) return;
  const settings = readReminders(userId);
  if (!settings.enabled || !settings.rest) return;
  showNotification('FitQuest', 'Przerwa zakończona — czas na kolejną serię.', 'fitquest-rest');
};

export const reminderDue = (userId: string, now: Date = new Date()): boolean => {
  const settings = readReminders(userId);
  if (!settings.enabled) return false;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  try {
    if (localStorage.getItem(`fitquest_reminder_sent_${userId}`) === today) return false;
  } catch {
    return false;
  }
  const [hours, minutes] = settings.time.split(':').map(Number);
  return now.getHours() * 60 + now.getMinutes() >= hours * 60 + minutes;
};

export const markReminderSent = (userId: string, now: Date = new Date()): void => {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  try {
    localStorage.setItem(`fitquest_reminder_sent_${userId}`, today);
  } catch {
    // Ignore storage errors.
  }
};
