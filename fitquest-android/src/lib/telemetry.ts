interface TelemetryEvent {
  name: string;
  at: string;
  data?: Record<string, unknown>;
}

const STORAGE_KEY = 'fitquest_telemetry_events';
const MAX_EVENTS = 60;

const readEvents = (): TelemetryEvent[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeEvents = (events: TelemetryEvent[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
  } catch {
    // Telemetry is best-effort only.
  }
};

const send = (event: TelemetryEvent): void => {
  const endpoint = import.meta.env.VITE_TELEMETRY_URL;
  if (!endpoint || typeof fetch !== 'function') return;
  try {
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Never let telemetry break the app.
  }
};

export const trackEvent = (name: string, data?: Record<string, unknown>): void => {
  const event: TelemetryEvent = {
    name,
    at: new Date().toISOString(),
    data,
  };
  writeEvents([...readEvents(), event]);
  send(event);
};

export const trackError = (error: unknown, context?: string): void => {
  trackEvent('error', {
    context,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack?.slice(0, 1200) : undefined,
  });
};

export const readTelemetryEvents = (): TelemetryEvent[] => readEvents();

export const initWebVitals = (): void => {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
  try {
    const lcpObserver = new PerformanceObserver(list => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1] as PerformanceEntry & { startTime: number };
      if (last) trackEvent('web_vital_lcp', { ms: Math.round(last.startTime) });
    });
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });

    let cls = 0;
    const clsObserver = new PerformanceObserver(list => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { value?: number; hadRecentInput?: boolean }>) {
        if (!entry.hadRecentInput) cls += entry.value ?? 0;
      }
    });
    clsObserver.observe({ type: 'layout-shift', buffered: true });
    window.addEventListener('pagehide', () => {
      if (cls > 0) trackEvent('web_vital_cls', { value: Math.round(cls * 1000) / 1000 });
    }, { once: true });
  } catch {
    // PerformanceObserver support varies by browser.
  }
};
