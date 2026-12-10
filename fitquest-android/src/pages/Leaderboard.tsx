import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Dumbbell,
  Flame,
  Medal,
  Search,
  Swords,
  Trophy,
  User,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { Navigation } from '../components/Navigation';
import { useTranslation } from '../lib/translations';
import { useAuthStore, getPrestigeRank } from '../store/useAuthStore';
import { getArenaDivisionName } from '../lib/gamification/arenaRanks';
import { getHeroColor } from '../lib/heroAppearance';
import { HeroGlyph } from '../components/HeroGlyph';
import {
  fetchFriendActivity,
  fetchLeaderboard,
  searchPlayers,
  type FriendActivityEntry,
  type LeaderboardPlayer,
} from '../lib/social';

type LeaderboardTab = 'prestige' | 'streak' | 'muscle' | 'arena';

const formatWhen = (value: string | null | undefined, lang: string): string => {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  } catch {
    return value;
  }
};

const scoreOf = (entry: LeaderboardPlayer, tab: LeaderboardTab): number => {
  if (tab === 'streak') return entry.streak;
  if (tab === 'muscle') return entry.muscleTotal;
  if (tab === 'arena') return entry.arenaRating;
  return entry.prestige;
};

const PlayerAvatar = ({ entry, size = 38 }: { entry: LeaderboardPlayer | FriendActivityEntry; size?: number }) => {
  const color = getHeroColor(entry.heroColor);
  return (
    <span
      className="social-avatar"
      style={{
        width: size,
        height: size,
        borderColor: `${color}88`,
        background: `radial-gradient(circle at 50% 30%, ${color}2b, var(--surface-2) 72%)`,
      }}
    >
      <HeroGlyph iconId={entry.heroIcon} size={Math.round(size * 0.45)} color={color} />
    </span>
  );
};

export const Leaderboard = () => {
  const { t, lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const addFriend = useAuthStore(state => state.addFriend);
  const removeFriend = useAuthStore(state => state.removeFriend);

  const [players, setPlayers] = useState<LeaderboardPlayer[]>([]);
  const [friendFeed, setFriendFeed] = useState<FriendActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('prestige');
  const [viewMode, setViewMode] = useState<'global' | 'friends'>('global');
  const [showAll, setShowAll] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [searchResults, setSearchResults] = useState<LeaderboardPlayer[]>([]);
  const [searching, setSearching] = useState(false);
  const [friendMessage, setFriendMessage] = useState('');

  const loadSocial = async () => {
    setLoading(true);
    try {
      const [nextPlayers, nextFeed] = await Promise.all([
        fetchLeaderboard(),
        fetchFriendActivity(),
      ]);
      setPlayers(nextPlayers);
      setFriendFeed(nextFeed);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'social_error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSocial();
  }, []);

  const friends = useMemo(() => user?.friends || [], [user?.friends]);
  const fullBoard = useMemo(() => {
    const filtered = players.filter(entry => (
      viewMode === 'global' || friends.includes(entry.username) || entry.isMe
    ));
    return filtered
      .sort((a, b) => scoreOf(b, activeTab) - scoreOf(a, activeTab) || b.level - a.level)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));
  }, [players, viewMode, friends, activeTab]);

  const myEntry = fullBoard.find(entry => entry.isMe);
  const tabLabels: Record<LeaderboardTab, { label: string; unit: string; icon: typeof Trophy }> = {
    prestige: { label: t('leaderboard.prestigePoints'), unit: lang === 'pl' ? 'PRESTIŻ' : 'PRESTIGE', icon: Trophy },
    streak: { label: lang === 'pl' ? 'Seria' : 'Streak', unit: lang === 'pl' ? 'DNI' : 'DAYS', icon: Flame },
    muscle: { label: lang === 'pl' ? 'Mięśnie' : 'Muscles', unit: lang === 'pl' ? 'POZ.' : 'LVL', icon: Dumbbell },
    arena: { label: lang === 'pl' ? 'Arena' : 'Arena', unit: 'MMR', icon: Swords },
  };

  const runSearch = async () => {
    const query = friendName.trim();
    if (query.length < 2) {
      setSearchResults([]);
      setFriendMessage(lang === 'pl' ? 'Wpisz co najmniej 2 znaki.' : 'Type at least 2 characters.');
      return;
    }
    setSearching(true);
    try {
      const result = await searchPlayers(query);
      setSearchResults(result);
      setFriendMessage(result.length === 0
        ? (lang === 'pl' ? 'Brak graczy o tym nicku.' : 'No players with that nickname.')
        : '');
    } catch {
      setFriendMessage(lang === 'pl' ? 'Nie udało się wyszukać graczy.' : 'Could not search players.');
    } finally {
      setSearching(false);
    }
  };

  const handleAddFriend = async (username: string) => {
    await addFriend(username);
    setFriendName('');
    setSearchResults([]);
    setFriendMessage(lang === 'pl' ? 'Dodano do znajomych.' : 'Added to friends.');
    await loadSocial();
  };

  const handleRemoveFriend = async (username: string) => {
    await removeFriend(username);
    setFriendMessage(lang === 'pl' ? 'Usunięto ze znajomych.' : 'Removed from friends.');
    await loadSocial();
  };

  if (!user) return null;

  return (
    <>
      <div className="container app-page page-leaderboard page-transition">
        <header className="page-head">
          <div>
            <span className="eyebrow">{lang === 'pl' ? 'Ranking globalny' : 'Global ranking'}</span>
            <h1 className="page-title">{lang === 'pl' ? 'Hall of Sławy' : 'Hall of Fame'}</h1>
            <p className="page-subtitle">
              {lang === 'pl'
                ? 'Prawdziwe profile, dywizje areny i aktywność Twoich znajomych.'
                : 'Real profiles, arena divisions and your friends’ activity.'}
            </p>
          </div>
          {myEntry && (
            <div className="rank-badge">
              <span className="eyebrow">{lang === 'pl' ? 'Twoja pozycja' : 'Your position'}</span>
              <div className="rank-badge-row">
                <strong className="stat-display">#{myEntry.rank}</strong>
                <span>{lang === 'pl' ? `z ${fullBoard.length} graczy` : `of ${fullBoard.length} players`}</span>
              </div>
            </div>
          )}
        </header>

        <div className="leaderboard-controls">
          <div className="seg-control" role="group" aria-label={lang === 'pl' ? 'Zakres rankingu' : 'Ranking scope'}>
            <button type="button" className={`seg-btn${viewMode === 'global' ? ' is-active' : ''}`} onClick={() => setViewMode('global')} aria-pressed={viewMode === 'global'}>
              <Trophy size={13} /> {lang === 'pl' ? 'Globalny' : 'Global'}
            </button>
            <button type="button" className={`seg-btn${viewMode === 'friends' ? ' is-active' : ''}`} onClick={() => setViewMode('friends')} aria-pressed={viewMode === 'friends'}>
              <Users size={13} /> {lang === 'pl' ? 'Znajomi' : 'Friends'} {friends.length > 0 ? `(${friends.length})` : ''}
            </button>
          </div>

          <div className="seg-control seg-control-grow" role="group" aria-label={lang === 'pl' ? 'Kategoria rankingu' : 'Ranking category'}>
            {(Object.keys(tabLabels) as LeaderboardTab[]).map(tab => {
              const Icon = tabLabels[tab].icon;
              return (
                <button
                  key={tab}
                  type="button"
                  className={`seg-btn${activeTab === tab ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab)}
                  aria-pressed={activeTab === tab}
                >
                  <Icon size={13} /> {tabLabels[tab].label}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="card social-error">
            <span>{lang === 'pl' ? 'Nie udało się pobrać rankingu.' : 'Could not load the ranking.'}</span>
            <button className="btn btn-secondary" onClick={() => void loadSocial()}>{lang === 'pl' ? 'Spróbuj ponownie' : 'Retry'}</button>
          </div>
        )}

        {viewMode === 'friends' && (
          <section className="card friend-feed" aria-labelledby="friend-feed-title">
            <div className="social-section-head">
              <div>
                <span className="eyebrow">{lang === 'pl' ? 'Feed aktywności' : 'Activity feed'}</span>
                <h2 id="friend-feed-title">{lang === 'pl' ? 'Co robią Twoi znajomi' : 'What your friends are doing'}</h2>
              </div>
              <span className="count-chip"><Activity size={12} /> {friendFeed.length}</span>
            </div>
            {friendFeed.length === 0 ? (
              <p className="social-empty">
                {lang === 'pl'
                  ? 'Dodaj znajomych poniżej, aby zobaczyć ich ostatnie treningi.'
                  : 'Add friends below to see their recent workouts.'}
              </p>
            ) : (
              <div className="friend-feed-list">
                {friendFeed.map(friend => (
                  <article className="friend-feed-row" key={friend.userId}>
                    <PlayerAvatar entry={friend} size={40} />
                    <div className="friend-feed-main">
                      <div className="friend-feed-name">
                        <strong>{friend.username}</strong>
                        {(friend.titlePl || friend.titleEn) && (
                          <em>{lang === 'en' ? friend.titleEn : friend.titlePl}</em>
                        )}
                      </div>
                      <span className="friend-feed-meta">
                        {getArenaDivisionName(friend.division, lang)} · {friend.arenaRating} MMR · {friend.streak} {lang === 'pl' ? 'dni serii' : 'day streak'}
                      </span>
                      <div className="friend-workouts">
                        {friend.lastWorkouts.length === 0 ? (
                          <span className="friend-workout is-empty">{lang === 'pl' ? 'Brak treningów' : 'No workouts yet'}</span>
                        ) : friend.lastWorkouts.map(workout => (
                          <span className="friend-workout" key={`${friend.userId}-${workout.completedAt}-${workout.name}`}>
                            <Dumbbell size={11} /> {workout.name}
                            <small>{formatWhen(workout.completedAt, lang)}</small>
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="friend-remove"
                      onClick={() => void handleRemoveFriend(friend.username)}
                      aria-label={lang === 'pl' ? `Usuń ${friend.username}` : `Remove ${friend.username}`}
                    >
                      <UserMinus size={14} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {loading ? (
          <div className="social-skeleton-grid">
            <div className="skeleton social-skeleton" />
            <div className="skeleton social-skeleton" />
            <div className="skeleton social-skeleton" />
          </div>
        ) : fullBoard.length >= 3 && (
          <div className="podium-row">
            <div className="card podium-card podium-second">
              <Medal size={22} color="var(--text-secondary)" />
              <span>#2</span>
              <strong>{fullBoard[1].username}</strong>
              <small>{scoreOf(fullBoard[1], activeTab).toLocaleString()} {tabLabels[activeTab].unit}</small>
            </div>
            <div className="card podium-card podium-first">
              <Medal size={28} color="var(--accent)" />
              <span>#1</span>
              <strong>{fullBoard[0].username}</strong>
              <small>{scoreOf(fullBoard[0], activeTab).toLocaleString()} {tabLabels[activeTab].unit}</small>
            </div>
            <div className="card podium-card podium-third">
              <Medal size={22} color="var(--muted)" />
              <span>#3</span>
              <strong>{fullBoard[2].username}</strong>
              <small>{scoreOf(fullBoard[2], activeTab).toLocaleString()} {tabLabels[activeTab].unit}</small>
            </div>
          </div>
        )}

        <div className="social-list">
          {(showAll ? fullBoard : fullBoard.slice(0, 25)).map(entry => {
            const color = getHeroColor(entry.heroColor);
            const prestigeRank = getPrestigeRank(entry.prestige);
            const localizedRank = t(`dashboard.prestigeRanks.${prestigeRank.name}`, prestigeRank.name);
            return (
              <article className={`social-row${entry.isMe ? ' is-me' : ''}${friends.includes(entry.username) ? ' is-friend' : ''}`} key={entry.userId}>
                <span className="social-rank">#{entry.rank}</span>
                <span className="social-avatar" style={{ borderColor: `${color}88`, background: `radial-gradient(circle at 50% 30%, ${color}2b, var(--surface-2) 72%)` }}>
                  <HeroGlyph iconId={entry.heroIcon} size={18} color={color} />
                </span>
                <div className="social-main">
                  <div className="social-name">
                    <strong>{entry.username}</strong>
                    {entry.isMe && <span className="social-you">{lang === 'pl' ? 'Ty' : 'You'}</span>}
                    {(entry.titlePl || entry.titleEn) && (
                      <em>{lang === 'en' ? entry.titleEn : entry.titlePl}</em>
                    )}
                  </div>
                  <div className="social-meta">
                    <span>{localizedRank}</span>
                    <span>{lang === 'pl' ? `Poz. ${entry.level}` : `Lvl ${entry.level}`}</span>
                    <span>{getArenaDivisionName(entry.division, lang)}</span>
                  </div>
                </div>
                <div className="social-score">
                  <strong>{scoreOf(entry, activeTab).toLocaleString()}</strong>
                  <span>{tabLabels[activeTab].unit}</span>
                </div>
              </article>
            );
          })}
        </div>

        {!loading && fullBoard.length === 0 && (
          <div className="card social-empty">
            <User size={26} color="var(--muted)" />
            <p>{viewMode === 'friends' ? t('leaderboard.friendsEmpty') : t('leaderboard.noPlayers')}</p>
          </div>
        )}

        {fullBoard.length > 25 && (
          <button className="btn btn-secondary social-show-all" onClick={() => setShowAll(current => !current)}>
            {showAll
              ? (lang === 'pl' ? 'Zwiń ranking' : 'Collapse ranking')
              : (lang === 'pl' ? `Pokaż wszystkich (+${fullBoard.length - 25})` : `Show all (+${fullBoard.length - 25})`)}
          </button>
        )}

        <section className="card friend-search">
          <div className="social-section-head">
            <div>
              <span className="eyebrow">{t('leaderboard.addFriend')}</span>
              <h2>{lang === 'pl' ? 'Znajdź gladiatora' : 'Find a gladiator'}</h2>
            </div>
            <UserPlus size={18} color="var(--accent)" />
          </div>
          <div className="friend-search-row">
            <div className="friend-search-input">
              <Search size={16} />
              <input
                type="search"
                className="input-field"
                placeholder={lang === 'pl' ? 'Nick gracza...' : 'Player nickname...'}
                value={friendName}
                onChange={event => setFriendName(event.target.value)}
                onKeyDown={event => event.key === 'Enter' && void runSearch()}
              />
            </div>
            <button className="btn btn-primary" onClick={() => void runSearch()} disabled={searching}>
              {searching ? '...' : (lang === 'pl' ? 'Szukaj' : 'Search')}
            </button>
          </div>
          {friendMessage && <p className="friend-search-message">{friendMessage}</p>}
          {searchResults.length > 0 && (
            <div className="friend-search-results">
              {searchResults.map(result => (
                <div className="friend-search-result" key={result.userId}>
                  <PlayerAvatar entry={result} size={34} />
                  <div>
                    <strong>{result.username}</strong>
                    <span>{getArenaDivisionName(result.division, lang)} · {result.arenaRating} MMR</span>
                  </div>
                  <button className="btn btn-secondary" onClick={() => void handleAddFriend(result.username)}>
                    <UserPlus size={13} /> {lang === 'pl' ? 'Dodaj' : 'Add'}
                  </button>
                </div>
              ))}
            </div>
          )}
          {friends.length > 0 && (
            <div className="friend-chip-row">
              {friends.map(friend => (
                <span className="meta-chip" key={friend}>{friend}</span>
              ))}
            </div>
          )}
        </section>
      </div>
      <Navigation />
    </>
  );
};
