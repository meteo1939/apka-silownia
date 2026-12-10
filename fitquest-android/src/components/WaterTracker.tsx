import { useEffect, useMemo, useState } from 'react';
import { Droplets, Minus, Plus, RotateCcw } from 'lucide-react';
import { useTranslation } from '../lib/translations';
import { ProgressRing } from './ProgressRing';

const STORAGE_PREFIX = 'fitquest_water_';

const todayKey = () => new Date().toISOString().slice(0, 10);

const readWater = (userId: string): number => {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}_${todayKey()}`);
    const value = raw ? Number(raw) : 0;
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  } catch {
    return 0;
  }
};

const writeWater = (userId: string, value: number): void => {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${userId}_${todayKey()}`, String(value));
  } catch {
    // Water stays in memory for this session.
  }
};

interface WaterTrackerProps {
  userId: string;
  weight: number;
}

export const WaterTracker = ({ userId, weight }: WaterTrackerProps) => {
  const { lang } = useTranslation();
  const goal = useMemo(() => {
    const fromWeight = Math.round((Math.max(55, weight || 70) * 35) / 250) * 250;
    return Math.max(1750, Math.min(3500, fromWeight));
  }, [weight]);
  const [water, setWater] = useState(() => readWater(userId));
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    setWater(readWater(userId));
  }, [userId]);

  const change = (delta: number) => {
    setWater(current => {
      const next = Math.max(0, Math.min(goal + 1000, current + delta));
      writeWater(userId, next);
      setPulse(value => value + 1);
      return next;
    });
  };

  const percent = Math.min(100, Math.round((water / goal) * 100));
  const remaining = Math.max(0, goal - water);

  return (
    <section className="water-card" aria-labelledby="water-title">
      <div className="water-card-head">
        <span className="water-icon" aria-hidden="true"><Droplets size={16} /></span>
        <div>
          <span className="eyebrow">{lang === 'pl' ? 'Nawodnienie' : 'Hydration'}</span>
          <h3 id="water-title">{lang === 'pl' ? 'Woda dnia' : 'Daily water'}</h3>
        </div>
        <button
          type="button"
          className="water-reset"
          onClick={() => { writeWater(userId, 0); setWater(0); }}
          aria-label={lang === 'pl' ? 'Wyzeruj wodę' : 'Reset water'}
        >
          <RotateCcw size={13} />
        </button>
      </div>

      <div className="water-card-body">
        <ProgressRing
          size={112}
          stroke={9}
          progress={percent}
          color="var(--info)"
          label={`${water} / ${goal} ml`}
          className="water-ring"
        >
          <span key={pulse} className="water-ring-value">{water}</span>
          <span className="water-ring-unit">ml</span>
        </ProgressRing>
        <div className="water-copy">
          <strong>{percent}%</strong>
          <span>
            {remaining > 0
              ? (lang === 'pl' ? `${remaining} ml do celu` : `${remaining} ml to goal`)
              : (lang === 'pl' ? 'Cel nawodnienia osiągnięty' : 'Hydration goal reached')}
          </span>
          <div className="water-actions">
            <button type="button" className="water-step" onClick={() => change(-250)} aria-label={lang === 'pl' ? 'Odejmij 250 ml' : 'Remove 250 ml'}>
              <Minus size={13} />
            </button>
            <button type="button" className="water-add" onClick={() => change(250)}>
              <Plus size={14} /> 250 ml
            </button>
            <button type="button" className="water-step" onClick={() => change(500)}>
              +500
            </button>
          </div>
          <small>{lang === 'pl' ? `Cel: ${goal} ml` : `Goal: ${goal} ml`}</small>
        </div>
      </div>
      <p className="water-hint">
        {lang === 'pl'
          ? 'Woda wspiera regenerację, trawienie i pracę mięśni.'
          : 'Water supports recovery, digestion and muscle function.'}
      </p>
    </section>
  );
};
