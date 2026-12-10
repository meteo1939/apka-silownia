import { describe, expect, it } from 'vitest';
import { initWebVitals, readTelemetryEvents, trackError, trackEvent } from './telemetry';

describe('telemetry', () => {
  it('is safe without browser storage', () => {
    expect(() => trackEvent('test_event', { source: 'unit' })).not.toThrow();
    expect(() => trackError(new Error('boom'), 'unit')).not.toThrow();
    expect(() => initWebVitals()).not.toThrow();
    expect(Array.isArray(readTelemetryEvents())).toBe(true);
  });
});
