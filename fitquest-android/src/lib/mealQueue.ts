import type { Macros } from './nutrition';

export type PendingMealOp =
  | {
      type: 'add';
      localId: string;
      name: string;
      calories: number;
      macros: Macros;
      date: string;
      createdAt: string;
    }
  | {
      type: 'remove';
      remoteId: string;
      date: string;
      createdAt: string;
    };

const queueKey = (userId: string) => `fitquest_meal_queue_${userId}`;

const read = (userId: string): PendingMealOp[] => {
  try {
    const raw = localStorage.getItem(queueKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((op): op is PendingMealOp => (
      op && typeof op === 'object'
      && (op.type === 'add' || op.type === 'remove')
    )) : [];
  } catch {
    return [];
  }
};

const write = (userId: string, ops: PendingMealOp[]): void => {
  try {
    localStorage.setItem(queueKey(userId), JSON.stringify(ops));
  } catch {
    // Queue remains in memory only; the caller still updates local state.
  }
};

export const getPendingMealOps = (userId: string): PendingMealOp[] => read(userId);

export const enqueueMealAdd = (
  userId: string,
  meal: { localId: string; name: string; calories: number; macros: Macros; date: string }
): void => {
  write(userId, [...read(userId), {
    type: 'add',
    ...meal,
    createdAt: new Date().toISOString(),
  }]);
};

export const enqueueMealRemove = (userId: string, remoteId: string, date: string): void => {
  write(userId, [...read(userId), {
    type: 'remove',
    remoteId,
    date,
    createdAt: new Date().toISOString(),
  }]);
};

export const removeQueuedAdd = (userId: string, localId: string): void => {
  write(userId, read(userId).filter(op => !(op.type === 'add' && op.localId === localId)));
};

export const removeQueuedOp = (userId: string, op: PendingMealOp): void => {
  write(userId, read(userId).filter(entry => {
    if (entry.type !== op.type) return true;
    if (entry.type === 'add' && op.type === 'add') return entry.localId !== op.localId;
    if (entry.type === 'remove' && op.type === 'remove') return entry.remoteId !== op.remoteId;
    return true;
  }));
};

export const clearPendingMeals = (userId: string): void => {
  write(userId, []);
};
