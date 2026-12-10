import { supabase } from '../supabaseClient';
import type { CoachContext, CoachInsight } from '../coach/types';

const TIMEOUT_MS = 15_000;
const FORBIDDEN = /(diagnoz|chorob|chorobę|lek\b|gwarantuj|100\s*%|głodówk|starvation|diagnos|disease|guarantee)/i;

export type CoachAiFailure = 'consent' | 'quota' | 'unavailable' | 'invalid' | 'network';

export type CoachAiResult =
  | {
      ok: true;
      insight: CoachInsight;
      cached: boolean;
      remaining?: number;
    }
  | {
      ok: false;
      reason: CoachAiFailure;
      remaining?: number;
    };

const isString = (value: unknown, min: number, max: number): value is string => (
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max
);

const parseInsight = (value: unknown): CoachInsight | null => {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (!isString(raw.headline, 1, 100)) return null;
  if (!isString(raw.summary, 1, 700)) return null;
  if (!Array.isArray(raw.actions)) return null;
  const actions = raw.actions
    .filter((action): action is string => typeof action === 'string')
    .map(action => action.trim())
    .filter(action => action.length > 0 && action.length <= 160);
  if (actions.length < 1 || actions.length > 3) return null;
  if (raw.warning !== undefined && raw.warning !== null && !isString(raw.warning, 1, 240)) return null;
  if (FORBIDDEN.test([raw.headline, raw.summary, ...actions].join(' '))) return null;

  return {
    headline: raw.headline.trim(),
    summary: raw.summary.trim(),
    actions,
    warning: typeof raw.warning === 'string' ? raw.warning.trim() : undefined,
    source: 'llm',
    generatedAt: new Date().toISOString(),
    model: typeof raw.model === 'string' ? raw.model : undefined,
  };
};

const readErrorStatus = (error: unknown): number | undefined => {
  if (!error || typeof error !== 'object') return undefined;
  const context = (error as { context?: unknown }).context;
  if (context instanceof Response) return context.status;
  if (context && typeof context === 'object' && 'status' in context) {
    const status = (context as { status?: unknown }).status;
    return typeof status === 'number' ? status : undefined;
  }
  return undefined;
};

const readErrorBody = async (error: unknown): Promise<Record<string, unknown> | null> => {
  if (!error || typeof error !== 'object') return null;
  const context = (error as { context?: unknown }).context;
  if (!(context instanceof Response)) return null;
  try {
    const body = await context.clone().json();
    return body && typeof body === 'object' ? body as Record<string, unknown> : null;
  } catch {
    return null;
  }
};

const invokeWithTimeout = async (
  context: CoachContext
): Promise<{ data: unknown; error: unknown }> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('AI request timed out')), TIMEOUT_MS);
  });

  try {
    return await Promise.race([
      supabase.functions.invoke('ai-coach', {
        body: {
          kind: 'weekly_review',
          context,
          force: false,
        },
      }),
      timeout,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export const requestCoachInsight = async (context: CoachContext): Promise<CoachAiResult> => {
  try {
    const { data, error } = await invokeWithTimeout(context);

    if (error) {
      const status = readErrorStatus(error);
      const body = await readErrorBody(error);
      const remaining = typeof body?.remaining === 'number' ? body.remaining : undefined;

      if (status === 403) return { ok: false, reason: 'consent', remaining };
      if (status === 429) return { ok: false, reason: 'quota', remaining: remaining ?? 0 };
      if (status === 400) return { ok: false, reason: 'invalid', remaining };
      return { ok: false, reason: 'unavailable', remaining };
    }

    if (!data || typeof data !== 'object') return { ok: false, reason: 'invalid' };
    const payload = data as Record<string, unknown>;
    const insight = parseInsight(payload.insight);
    if (!insight) return { ok: false, reason: 'invalid' };

    return {
      ok: true,
      insight,
      cached: payload.cached === true,
      remaining: typeof payload.remaining === 'number' ? payload.remaining : undefined,
    };
  } catch {
    return { ok: false, reason: 'network' };
  }
};
