import { useMemo, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Dumbbell, Heart, Shield, Swords, Target, Wind, Zap, type LucideIcon } from 'lucide-react';
import type { ArenaSnapshot } from '../lib/arena';
import { useTranslation } from '../lib/translations';
import { EXP_TO_NEXT_LEVEL, type MuscleStat } from '../store/useAuthStore';

interface MuscleRow {
  key: string;
  labelKey: string;
  icon: LucideIcon;
  color: string;
  value: (snapshot: ArenaSnapshot) => string;
}

const MUSCLES: MuscleRow[] = [
  { key: 'Core', labelKey: 'core', icon: Heart, color: '#b08a9e', value: snapshot => `${snapshot.maxHp} HP` },
  { key: 'Arms', labelKey: 'arms', icon: Swords, color: '#c2a05a', value: snapshot => `${snapshot.damage} DMG` },
  { key: 'Chest', labelKey: 'chest', icon: Shield, color: '#8fa7c4', value: snapshot => `${snapshot.armor} ARM` },
  { key: 'Legs', labelKey: 'legs', icon: Wind, color: '#7fa88b', value: snapshot => `${Math.round(snapshot.dodge)}%` },
  { key: 'Back', labelKey: 'back', icon: Zap, color: '#9aa3ad', value: snapshot => `${snapshot.maxEnergy} EN` },
  { key: 'Shoulders', labelKey: 'shoulders', icon: Target, color: '#cf6f6f', value: snapshot => `${Math.round(snapshot.crit)}%` },
];

interface ArenaMuscleStatsProps {
  snapshot: ArenaSnapshot;
  muscleStats: Record<string, MuscleStat>;
}

export const ArenaMuscleStats = ({ snapshot, muscleStats }: ArenaMuscleStatsProps) => {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();

  const levels = MUSCLES.map(row => muscleStats[row.key]?.level ?? 1);
  const weakestIndex = levels.indexOf(Math.min(...levels));
  const strongestIndex = levels.indexOf(Math.max(...levels));
  const weakest = MUSCLES[weakestIndex];
  const weakestLevel = levels[weakestIndex];

  const totalPower = useMemo(() => (
    MUSCLES.reduce((sum, row) => sum + (muscleStats[row.key]?.level ?? 1), 0)
  ), [muscleStats]);

  return (
    <section className="card arena-muscles" aria-labelledby="arena-muscles-title">
      <div className="arena-muscles-head">
        <div>
          <span className="eyebrow">{lang === 'pl' ? 'Twój silnik walki' : 'Your combat engine'}</span>
          <h3 id="arena-muscles-title">{lang === 'pl' ? 'Statystyki mięśni' : 'Muscle stats'}</h3>
          <p>
            {lang === 'pl'
              ? 'Każda partia daje inny bonus bojowy. Wartości poniżej zawierają także bonus z założonego ekwipunku.'
              : 'Each muscle group grants a different combat bonus. Values below include equipped item bonuses.'}
          </p>
        </div>
        <div className="arena-muscles-power">
          <span className="eyebrow">{lang === 'pl' ? 'Moc' : 'Power'}</span>
          <strong className="stat-display">{snapshot.power}</strong>
          <small>{lang === 'pl' ? `${totalPower} poziomów` : `${totalPower} levels`}</small>
        </div>
      </div>

      <div className="arena-muscle-grid">
        {MUSCLES.map((row, index) => {
          const Icon = row.icon;
          const stat = muscleStats[row.key];
          const level = stat?.level ?? 1;
          const exp = stat?.exp ?? 0;
          const nextExp = level >= 1000 ? 1 : EXP_TO_NEXT_LEVEL(level);
          const percent = level >= 1000 ? 100 : Math.min(100, Math.round((exp / nextExp) * 100));
          const isFocus = index === weakestIndex;
          const isStrongest = index === strongestIndex && levels[weakestIndex] !== levels[strongestIndex];
          return (
            <article
              key={row.key}
              className={`arena-muscle${isFocus ? ' is-focus' : ''}`}
              style={{ '--muscle-color': row.color } as CSSProperties}
            >
              <div className="arena-muscle-top">
                <span className="arena-muscle-icon"><Icon size={16} /></span>
                <span className="arena-muscle-name">{t(`dashboard.${row.labelKey}`)}</span>
                <span className="arena-muscle-level">Lv. {level}</span>
              </div>
              <strong className="arena-muscle-value">{row.value(snapshot)}</strong>
              <span className="arena-muscle-effect">{t(`dashboard.muscleDesc.${row.key}`)}</span>
              <div className="arena-muscle-bar" role="progressbar" aria-valuemin={0} aria-valuemax={nextExp} aria-valuenow={exp} aria-label={`${t(`dashboard.${row.labelKey}`)} EXP`}>
                <span style={{ width: `${percent}%` }} />
              </div>
              <div className="arena-muscle-meta">
                <span>{exp} / {nextExp} EXP</span>
                {isFocus && <em>{lang === 'pl' ? 'Sugerowany focus' : 'Suggested focus'}</em>}
                {isStrongest && <em className="is-strongest">{lang === 'pl' ? 'Najmocniejsza' : 'Strongest'}</em>}
              </div>
            </article>
          );
        })}
      </div>

      <div className="arena-muscles-footer">
        <div>
          <span className="eyebrow">{lang === 'pl' ? 'Rekomendacja' : 'Recommendation'}</span>
          <strong>
            {lang === 'pl'
              ? `Najniższy poziom ma ${t(`dashboard.${weakest.labelKey}`)} (Lv. ${weakestLevel}).`
              : `${t(`dashboard.${weakest.labelKey}`)} is your lowest stat (Lv. ${weakestLevel}).`}
          </strong>
          <p>
            {lang === 'pl'
              ? `Trening tej partii poprawi: ${t(`dashboard.muscleDesc.${weakest.key}`)}.`
              : `Training it improves: ${t(`dashboard.muscleDesc.${weakest.key}`)}.`}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/workout', { state: { muscle: weakest.key } })}>
          <Dumbbell size={15} /> {lang === 'pl' ? 'Trenuj sugerowaną partię' : 'Train suggested group'}
          <ArrowUpRight size={14} />
        </button>
      </div>
    </section>
  );
};
