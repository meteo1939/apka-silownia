import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, RefreshCw, Shield, Swords, UserPlus, Users, Zap } from 'lucide-react';
import { fetchArenaFriends, type ArenaSnapshot } from '../lib/arena';
import { getArenaDivisionName } from '../lib/gamification/arenaRanks';
import { getHeroColor } from '../lib/heroAppearance';
import { useTranslation } from '../lib/translations';
import { useAuthStore } from '../store/useAuthStore';
import { HeroGlyph } from './HeroGlyph';

interface ArenaFriendBattleProps {
  fightsLeft: number;
  busy?: boolean;
  onFight: (opponent: ArenaSnapshot) => void;
}

const mainStatKey = (stat: string): string => ({
  Chest: 'chest',
  Back: 'back',
  Legs: 'legs',
  Arms: 'arms',
  Core: 'core',
  Shoulders: 'shoulders',
}[stat] ?? 'core');

export const ArenaFriendBattle = ({ fightsLeft, busy = false, onFight }: ArenaFriendBattleProps) => {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const [friends, setFriends] = useState<ArenaSnapshot[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const result = await fetchArenaFriends();
      setFriends(result);
      setSelectedId(current => (
        current && result.some(friend => friend.userId === current) ? current : result[0]?.userId ?? null
      ));
      setError(null);
    } catch {
      setError(lang === 'pl' ? 'Nie udało się pobrać znajomych.' : 'Could not load friends.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.friends?.join('|')]);

  const selected = friends.find(friend => friend.userId === selectedId) ?? null;
  const name = (friend: ArenaSnapshot) => (lang === 'en' ? friend.nameEn || friend.name : friend.namePl || friend.name);

  return (
    <section className="card arena-friend-battle" aria-labelledby="arena-friend-title">
      <div className="arena-friend-head">
        <div className="arena-friend-heading">
          <span className="arena-friend-icon"><Swords size={18} /></span>
          <div>
            <span className="eyebrow">{lang === 'pl' ? 'Prawdziwa walka 1 na 1' : 'Real 1v1 battle'}</span>
            <h3 id="arena-friend-title">{lang === 'pl' ? 'Wyzwij znajomego' : 'Challenge a friend'}</h3>
            <p>
              {lang === 'pl'
                ? 'Wybierz znajomego i rozpocznij prawdziwy pojedynek na arenie. Wynik, MMR i nagrody liczy serwer.'
                : 'Pick a friend and start a real arena duel. The server calculates the result, MMR and rewards.'}
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-ghost arena-friend-refresh" onClick={() => void load()} disabled={loading} aria-label={lang === 'pl' ? 'Odśwież znajomych' : 'Refresh friends'}>
          <RefreshCw size={14} className={loading ? 'arena-spin' : ''} />
        </button>
      </div>

      {loading ? (
        <div className="arena-friend-skeleton">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : error ? (
        <div className="arena-friend-empty">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary" onClick={() => void load()}>{lang === 'pl' ? 'Spróbuj ponownie' : 'Retry'}</button>
        </div>
      ) : friends.length === 0 ? (
        <div className="arena-friend-empty">
          <span className="arena-friend-empty-icon"><Users size={22} /></span>
          <strong>{lang === 'pl' ? 'Brak znajomych z kontem FitQuest' : 'No friends with a FitQuest account'}</strong>
          <p>
            {lang === 'pl'
              ? 'Dodaj znajomego w rankingu. Potem będzie można wyzwać go na prawdziwą walkę arenym.'
              : 'Add a friend in the ranking. Then you can challenge them to a real arena fight.'}
          </p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/leaderboard')}>
            <UserPlus size={14} /> {lang === 'pl' ? 'Dodaj znajomego' : 'Add a friend'}
          </button>
        </div>
      ) : (
        <>
          <div className="arena-friend-list" role="listbox" aria-label={lang === 'pl' ? 'Wybierz znajomego' : 'Choose a friend'}>
            {friends.map(friend => {
              const isSelected = friend.userId === selectedId;
              const color = getHeroColor(friend.heroColor);
              return (
                <button
                  key={friend.userId}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`arena-friend-option${isSelected ? ' is-selected' : ''}`}
                  onClick={() => setSelectedId(friend.userId)}
                >
                  <span className="arena-friend-avatar" style={{ borderColor: `${color}88`, background: `radial-gradient(circle at 50% 30%, ${color}2b, var(--surface-2) 72%)` }}>
                    <HeroGlyph iconId={friend.heroIcon} size={19} color={color} />
                  </span>
                  <span className="arena-friend-copy">
                    <strong>{name(friend)}</strong>
                    <small>{getArenaDivisionName(friend.division, lang)} · {friend.rating} MMR</small>
                  </span>
                  <span className="arena-friend-power"><strong>{friend.power}</strong><small>{lang === 'pl' ? 'MOC' : 'PWR'}</small></span>
                  <span className="arena-friend-recent">
                    {friend.recent.slice(0, 3).map((recent, index) => (
                      <em key={`${recent.at}-${index}`} className={recent.result === 'won' ? 'is-win' : 'is-loss'}>
                        {recent.result === 'won' ? 'W' : 'L'}
                      </em>
                    ))}
                  </span>
                  {isSelected && <ChevronRight size={14} color="var(--accent)" />}
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="arena-friend-details">
              <span><Shield size={12} /> {getArenaDivisionName(selected.division, lang)}</span>
              <span><Zap size={12} /> {t(`dashboard.${mainStatKey(selected.mainStat)}`)}</span>
              <span>{lang === 'pl' ? 'Atak' : 'Attack'}: {selected.damage}</span>
              <span>{lang === 'pl' ? 'Pancerz' : 'Armor'}: {selected.armor}</span>
              <span>{lang === 'pl' ? 'HP' : 'HP'}: {selected.maxHp}</span>
            </div>
          )}

          <div className="arena-friend-actions">
            <span>
              {fightsLeft > 0
                ? (lang === 'pl' ? `Masz ${fightsLeft} ${fightsLeft === 1 ? 'walkę' : 'walk'} na dziś` : `${fightsLeft} fights left today`)
                : (lang === 'pl' ? 'Brak walk na dziś' : 'No fights left today')}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!selected || fightsLeft <= 0 || busy}
              onClick={() => selected && onFight(selected)}
            >
              <Swords size={16} /> {lang === 'pl' ? 'Rozpocznij walkę' : 'Start fight'}
            </button>
          </div>
        </>
      )}
    </section>
  );
};
