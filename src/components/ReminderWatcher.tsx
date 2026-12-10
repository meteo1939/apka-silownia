import { useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { markReminderSent, reminderDue, showNotification } from '../lib/reminders';

export const ReminderWatcher = () => {
  const user = useAuthStore(state => state.user);
  const workoutLogs = useAuthStore(state => state.workoutLogs);

  useEffect(() => {
    if (!user) return;

    const check = () => {
      if (!reminderDue(user.id)) return;
      const today = new Date().toDateString();
      const trainedToday = workoutLogs.some(log => new Date(log.completedAt).toDateString() === today);
      if (trainedToday) {
        markReminderSent(user.id);
        return;
      }
      showNotification('FitQuest', 'Czas na trening. Twoja postać czeka na EXP.', 'fitquest-workout');
      markReminderSent(user.id);
    };

    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
  }, [user, workoutLogs]);

  return null;
};
