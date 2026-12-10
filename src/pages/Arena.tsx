import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  Check,
  ChevronRight,
  Coins,
  Crown,
  Eye,
  FastForward,
  Flame,
  Gauge,
  Heart,
  History,
  Lock,
  Medal,
  RefreshCw,
  Search,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { Navigation } from '../components/Navigation';
import { useToast } from '../components/toastContext';
import {
  ARENA_DIVISIONS,
  getArenaDivisionById,
  getArenaDivisionName,
} from '../lib/gamification/arenaRanks';
import {
  arenaAutoResolve,
  arenaBattleAction,
  arenaSurrender,
  buyArenaShopItem,
  claimArenaQuest,
  claimArenaSeason,
  fetchArenaBattle,
  fetchArenaHistory,
  fetchArenaLeaderboard,
  fetchArenaState,
  rematchArena,
  scoutArena,
  setArenaTitle,
  startArenaBattle,
  type ArenaAction,
  type ArenaBattle,
  type ArenaBattleEvent,
  type ArenaDivisionId,
  type ArenaHistoryEntry,
  type ArenaLeaderboardEntry,
  type ArenaQuest,
  type ArenaScoutResult,
  type ArenaShopItem,
  type ArenaSnapshot,
  type ArenaState,
} from '../lib/arena';
import { useTranslation } from '../lib/translations';
import { useAuthStore } from '../store/useAuthStore';
import { getHeroColor } from '../lib/heroAppearance';
import { HeroGlyph } from '../components/HeroGlyph';

const copy = (lang: string, pl: string, en: string) => (lang === 'pl' ? pl : en);

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const opponentName = (opponent: ArenaSnapshot, lang: string) => (
  lang === 'en' ? (opponent.nameEn || opponent.name) : (opponent.namePl || opponent.name)
);

const opponentTitle = (opponent: ArenaSnapshot, lang: string) => (
  lang === 'en' ? (opponent.titleEn || '') : (opponent.titlePl || '')
);

const divisionName = (division: string, lang: string) => getArenaDivisionName(division, lang);

const mainStatLabel = (stat: string, lang: string) => {
  const labels: Record<string, [string, string]> = {
    Chest: ['Klatka', 'Chest'],
    Back: ['Plecy', 'Back'],
    Legs: ['Nogi', 'Legs'],
    Arms: ['Ramiona', 'Arms'],
    Core: ['Brzuch', 'Core'],
    Shoulders: ['Barki', 'Shoulders'],
  };
  return labels[stat]?.[lang === 'pl' ? 0 : 1] ?? stat;
};

const questLabel = (key: ArenaQuest['key'], lang: string) => {
  const labels: Record<ArenaQuest['key'], [string, string]> = {
    win3: ['Wygraj 3 walki', 'Win 3 fights'],
    streak3: ['Osiągnij serię 3 zwycięstw', 'Reach a 3-win streak'],
    play5: ['Rozegraj 5 walk', 'Play 5 fights'],
    boss: ['Pokonaj bossa tygodnia', 'Defeat the weekly boss'],
  };
  return labels[key]?.[lang === 'pl' ? 0 : 1] ?? key;
};

type FighterFx = 'idle' | 'attack' | 'hit' | 'dodge' | 'block' | 'guard' | 'focus' | 'win' | 'lose';

const fighterFx = (event: ArenaBattleEvent | undefined, side: 'player' | 'enemy', battle: ArenaBattle): FighterFx => {
  if (!event || event.action === 'start') return 'idle';
  if (event.action === 'finish') {
    if (battle.status === 'won') return side === 'player' ? 'win' : 'lose';
    if (battle.status === 'lost') return side === 'player' ? 'lose' : 'win';
    return 'idle';
  }
  if (event.actor === side) {
    if (event.action === 'block') return 'guard';
    if (event.action === 'focus') return 'focus';
    return 'attack';
  }
  if (event.actor === 'system') return 'idle';
  if (event.outcome === 'dodge') return 'dodge';
  if (event.outcome === 'block') return 'block';
  if (event.outcome === 'hit' || event.outcome === 'crit') return 'hit';
  return 'idle';
};

const formatArenaEvent = (event: ArenaBattleEvent, battle: ArenaBattle, lang: string) => {
  const actor = event.actor === 'player'
    ? battle.player.name
    : opponentName(battle.opponent, lang);
  const damage = event.damage || 0;

  if (event.action === 'start') {
    return copy(
      lang,
      `Pojedynek rozpoczęty. Modyfikator: ${battle.modifier.namePl}.`,
      `Fight started. Modifier: ${battle.modifier.nameEn}.`,
    );
  }
  if (event.action === 'finish') {
    return event.outcome === 'won'
      ? copy(lang, 'Koniec walki. Zwycięstwo!', 'Fight over. Victory!')
      : copy(lang, 'Koniec walki. Porażka.', 'Fight over. Defeat.');
  }
  if (event.action === 'block') {
    return copy(lang, `${actor} przyjmuje gardę (+20 EN).`, `${actor} raises a guard (+20 EN).`);
  }
  if (event.action === 'focus') {
    const heal = event.heal ? copy(lang, ` i leczy ${event.heal} HP`, ` and heals ${event.heal} HP`) : '';
    return copy(
      lang,
      `${actor} skupia się, ładując energię${heal}.`,
      `${actor} focuses, charging energy${heal}.`,
    );
  }
  if (event.outcome === 'dodge') {
    return copy(lang, `${actor} unika ciosu!`, `${actor} dodges the attack!`);
  }
  if (event.outcome === 'block') {
    return copy(
      lang,
      `${actor} blokuje cios — przenika ${damage} obrażeń.`,
      `${actor} blocks the hit — ${damage} damage gets through.`,
    );
  }
  if (event.outcome === 'crit') {
    return copy(
      lang,
      `${event.counter ? 'KONTRA! ' : ''}KRYT! ${actor} zadaje ${damage} obrażeń.`,
      `${event.counter ? 'COUNTER! ' : ''}CRIT! ${actor} deals ${damage} damage.`,
    );
  }
  return copy(
    lang,
    `${event.counter ? 'KONTRA! ' : ''}${actor} zadaje ${damage} obrażeń.`,
    `${event.counter ? 'COUNTER! ' : ''}${actor} deals ${damage} damage.`,
  );
};

const errorMessage = (error: unknown, lang: string) => {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('no_fights')) return copy(lang, 'Wykorzystano limit walk na dziś.', 'You have used all fights for today.');
  if (message.includes('battle_in_progress')) return copy(lang, 'Masz już aktywną walkę.', 'You already have an active fight.');
  if (message.includes('boss_already_defeated')) return copy(lang, 'Boss tygodnia został już pokonany.', 'The weekly boss has already been defeated.');
  if (message.includes('quest_not_complete')) return copy(lang, 'Zadanie nie jest jeszcze ukończone.', 'This quest is not complete yet.');
  if (message.includes('insufficient_coins')) return copy(lang, 'Za mało złota.', 'Not enough gold.');
  if (message.includes('division_too_low')) return copy(lang, 'Twoja dywizja jest zbyt niska.', 'Your division is too low.');
  if (message.includes('already_owned')) return copy(lang, 'Masz już ten tytuł.', 'You already own this title.');
  if (message.includes('title_not_unlocked')) return copy(lang, 'Najpierw kup ten tytuł.', 'Buy this title first.');
  if (message.includes('battle_not_active')) return copy(lang, 'Ta walka została już zakończona.', 'This fight is already over.');
  return copy(lang, 'Nie udało się wykonać akcji areny.', 'The arena action could not be completed.');
};

const estimateRewards = (opponent: ArenaSnapshot) => {
  const multiplier = opponent.rewardMultiplier || 1;
  return {
    coins: Math.round((30 + opponent.power * 1.2) * multiplier),
    prestige: Math.round((8 + opponent.power * 0.5) * multiplier),
  };
};

const formatDate = (value: string | null, lang: string) => {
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

export const Arena = () => {
  const { t, lang } = useTranslation();
  const toast = useToast();
  const user = useAuthStore(state => state.user);
  const duels = useAuthStore(state => state.duels);
  const loadUserData = useAuthStore(state => state.loadUserData);

  const [state, setState] = useState<ArenaState | null>(null);
  const [history, setHistory] = useState<ArenaHistoryEntry[]>([]);
  const [scout, setScout] = useState<ArenaScoutResult | null>(null);
  const [selected, setSelected] = useState<ArenaSnapshot | null>(null);
  const [battle, setBattle] = useState<ArenaBattle | null>(null);
  const [cursor, setCursor] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [reduceMotion, setReduceMotion] = useState(() => {
    try {
      return localStorage.getItem('fitquest_arena_reduce_motion') === '1'
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [tab, setTab] = useState<'lobby' | 'history' | 'ranking' | 'shop'>('lobby');
  const [board, setBoard] = useState<ArenaLeaderboardEntry[]>([]);
  const [boardDivision, setBoardDivision] = useState<ArenaDivisionId | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [scouting, setScouting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replayMode, setReplayMode] = useState(false);
  const [showLog, setShowLog] = useState(true);
  const [autoMode, setAutoMode] = useState(false);
  const [fightRequestKey, setFightRequestKey] = useState<string | null>(null);
  const finishedBattleRef = useRef<string | null>(null);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [nextState, nextHistory] = await Promise.all([
        fetchArenaState(),
        fetchArenaHistory(10),
      ]);
      setState(nextState);
      setHistory(nextHistory);
      setBoard(nextState.leaderboard);
      setBoardDivision(nextState.profile.division);
      if (nextState.activeBattle) {
        setBattle(nextState.activeBattle);
        setCursor(nextState.activeBattle.events.length);
      }
      setError(null);
    } catch (err) {
      setError(errorMessage(err, 'pl'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadScout = useCallback(async () => {
    setScouting(true);
    try {
      const result = await scoutArena();
      setScout(result);
      setSelected(null);
    } catch (err) {
      setError(errorMessage(err, 'pl'));
    } finally {
      setScouting(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
    void loadScout();
  }, [refreshAll, loadScout]);

  useEffect(() => {
    if (!battle) return;
    if (cursor >= battle.events.length) return;
    if (reduceMotion) {
      setCursor(battle.events.length);
      return;
    }
    const delay = speed === 2 ? 260 : 650;
    const timer = window.setTimeout(() => {
      setCursor(current => Math.min(current + 1, battle.events.length));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [battle, cursor, speed, reduceMotion]);

  useEffect(() => {
    if (!autoMode || !battle || replayMode) return;
    if (battle.status !== 'active') {
      setAutoMode(false);
      return;
    }
    if (busy || cursor < battle.events.length) return;

    const timer = window.setTimeout(() => {
      const action: ArenaAction = battle.playerEnergy >= 35 && battle.enemyHp > battle.playerHp * 0.35
        ? 'heavy'
        : battle.playerHp < battle.playerMaxHp * 0.35 && battle.playerEnergy >= 20
          ? 'block'
          : battle.playerEnergy < 20
            ? 'focus'
            : 'strike';

      setBusy(true);
      void arenaBattleAction(battle.id, action)
        .then(next => setBattle(next))
        .catch(err => {
          setAutoMode(false);
          toast({ text: errorMessage(err, lang), tone: 'error' });
        })
        .finally(() => setBusy(false));
    }, 650);

    return () => window.clearTimeout(timer);
  }, [autoMode, battle, busy, cursor, lang, replayMode, toast]);

  useEffect(() => {
    if (!battle || !user) return;
    if (battle.status === 'active') return;
    if (cursor < battle.events.length) return;
    if (finishedBattleRef.current === battle.id) return;
    finishedBattleRef.current = battle.id;
    void loadUserData(user.id);
    void refreshAll();
    void fetchArenaHistory(10).then(setHistory).catch(() => undefined);
  }, [battle, cursor, loadUserData, refreshAll, user]);

  const updateBattle = (next: ArenaBattle, resetCursor = false) => {
    setBattle(next);
    if (resetCursor) setCursor(0);
  };

  const handleStart = async (opponent: ArenaSnapshot) => {
    if (!state || state.profile.fightsLeft <= 0) {
      toast({ text: t('arena.errNoFights'), tone: 'error' });
      return;
    }
    const requestKey = fightRequestKey ?? crypto.randomUUID();
    setFightRequestKey(requestKey);
    setBusy(true);
    try {
      const next = await startArenaBattle({
        opponentUser: opponent.kind === 'player' ? opponent.userId : null,
        botKey: opponent.kind === 'bot' ? opponent.botKey : null,
        boss: opponent.kind === 'boss',
        requestKey,
      });
      setFightRequestKey(null);
      setSelected(null);
      setReplayMode(false);
      setAutoMode(false);
      setTab('lobby');
      updateBattle(next, true);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (action: ArenaAction) => {
    if (!battle || busy || replayMode) return;
    if (cursor < battle.events.length) return;
    setAutoMode(false);
    setBusy(true);
    try {
      const next = await arenaBattleAction(battle.id, action);
      updateBattle(next);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleSkipBattle = async () => {
    if (!battle || busy || replayMode) return;
    setAutoMode(false);
    setBusy(true);
    try {
      const next = await arenaAutoResolve(battle.id);
      setBattle(next);
      setCursor(next.events.length);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const toggleAuto = () => {
    if (!battle || battle.status !== 'active' || replayMode) return;
    setAutoMode(current => !current);
  };

  const handleSurrender = async () => {
    if (!battle || busy || replayMode) return;
    if (!window.confirm(t('arena.confirmSurrender'))) return;
    setAutoMode(false);
    setBusy(true);
    try {
      const next = await arenaSurrender(battle.id);
      updateBattle(next);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleReturnLobby = () => {
    setBattle(null);
    setCursor(0);
    setReplayMode(false);
    setAutoMode(false);
    setTab('lobby');
    void refreshAll();
    void loadScout();
  };

  const handleRematch = async (battleId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const next = await rematchArena(battleId);
      setReplayMode(false);
      setAutoMode(false);
      updateBattle(next, true);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleReplay = async (battleId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const next = await fetchArenaBattle(battleId);
      setReplayMode(true);
      setAutoMode(false);
      updateBattle(next, true);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleClaimQuest = async (key: ArenaQuest['key']) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await claimArenaQuest(key);
      if (result.alreadyClaimed) {
        toast({ text: t('arena.claimed'), tone: 'info' });
      } else {
        toast({
          text: `${t('arena.claim')}: +${result.coins ?? 0} ${t('arena.coins')}${result.item ? ` · ${result.item.name}` : ''}`,
          tone: 'success',
        });
      }
      await refreshAll();
      if (user) await loadUserData(user.id);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleBuy = async (item: ArenaShopItem) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await buyArenaShopItem(item.key);
      toast({
        text: `${t('arena.buy')}: ${lang === 'pl' ? item.titlePl : item.titleEn}`,
        tone: 'success',
      });
      await refreshAll();
      if (user) await loadUserData(user.id);
      setState(current => current ? { ...current, profile: { ...current.profile, coins: result.coins } } : current);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleEquipTitle = async (titleKey: string | null) => {
    if (busy) return;
    setBusy(true);
    try {
      await setArenaTitle(titleKey);
      await refreshAll();
      toast({ text: t('arena.equipped'), tone: 'success' });
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleClaimSeason = async (seasonId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await claimArenaSeason(seasonId);
      toast({
        text: result.alreadyClaimed
          ? t('arena.claimed')
          : `${t('arena.claimSeason')}: +${result.coins ?? 0} ${t('arena.coins')}${result.item ? ` · ${result.item.name}` : ''}`,
        tone: result.alreadyClaimed ? 'info' : 'success',
      });
      await refreshAll();
      if (user) await loadUserData(user.id);
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleLeaderboard = async (division: ArenaDivisionId) => {
    setBoardDivision(division);
    try {
      setBoard(await fetchArenaLeaderboard(division));
    } catch (err) {
      toast({ text: errorMessage(err, lang), tone: 'error' });
    }
  };

  const toggleReduceMotion = () => {
    setReduceMotion(current => {
      const next = !current;
      try {
        localStorage.setItem('fitquest_arena_reduce_motion', next ? '1' : '0');
      } catch {
        // Ignore storage failures in private mode.
      }
      return next;
    });
  };

  if (!user) return null;

  if (loading && !state) {
    return (
      <>
        <div className="container app-page page-arena page-transition">
          <div className="card arena-loading">
            <RefreshCw size={26} className="arena-spin" />
            <p>{t('common.loading')}</p>
          </div>
        </div>
        <Navigation />
      </>
    );
  }

  if (!state) {
    return (
      <>
        <div className="container app-page page-arena page-transition">
          <div className="card arena-loading">
            <Skull size={28} color="var(--danger)" />
            <p>{error ?? t('arena.errGeneric')}</p>
            <button className="btn btn-primary" onClick={() => void refreshAll()}>{t('common.save')}</button>
          </div>
        </div>
        <Navigation />
      </>
    );
  }

  const profile = state.profile;
  const division = getArenaDivisionById(profile.division);
  const heroColor = getHeroColor(user.heroColor);
  const weeklyNet = profile.weeklyWins - profile.weeklyLosses;
  const weeklyProgress = clamp(((weeklyNet + 3) / 6) * 100, 0, 100);
  const activeDuels = duels.filter(duel => duel.status === 'accepted').length;
  const visibleEvents = battle ? battle.events.slice(0, cursor) : [];
  const lastEvent = visibleEvents[visibleEvents.length - 1];
  const playerHp = lastEvent?.playerHp ?? battle?.player.maxHp ?? 0;
  const enemyHp = lastEvent?.enemyHp ?? battle?.opponent.maxHp ?? 0;
  const playerEnergy = lastEvent?.playerEnergy ?? battle?.player.maxEnergy ?? 0;
  const enemyEnergy = lastEvent?.enemyEnergy ?? battle?.opponent.maxEnergy ?? 0;
  const battleDone = Boolean(battle && cursor >= battle.events.length);
  const canAct = Boolean(battle && battle.status === 'active' && battleDone && !busy && !replayMode);
  const showSummary = Boolean(battle && battle.status !== 'active' && battleDone);
  const hpPercent = (value: number, max: number) => clamp((value / Math.max(1, max)) * 100, 0, 100);

  const renderOpponentCard = (opponent: ArenaSnapshot) => {
    const selectedCard = selected?.kind === opponent.kind
      && selected?.botKey === opponent.botKey
      && selected?.userId === opponent.userId;
    const rewards = estimateRewards(opponent);
    const title = opponentTitle(opponent, lang);
    return (
      <button
        type="button"
        key={`${opponent.kind}-${opponent.userId ?? opponent.botKey ?? opponent.name}`}
        onClick={() => setSelected(opponent)}
        aria-pressed={selectedCard}
        className={`arena-opponent${selectedCard ? ' is-selected' : ''}${opponent.kind === 'boss' ? ' is-boss' : ''}`}
      >
        <span className="arena-opponent-main">
          <span className="arena-opponent-name">
            {opponentName(opponent, lang)}
            {title && <em className="arena-opponent-title">{title}</em>}
          </span>
          <span className="arena-opponent-meta">
            <span className={`arena-diff${opponent.difficulty === 'stronger' ? ' is-hard' : opponent.difficulty === 'weaker' ? ' is-easy' : ''}`}>
              {opponent.kind === 'player' ? copy(lang, 'Gracz', 'Player') : opponent.kind === 'boss' ? copy(lang, 'Boss', 'Boss') : copy(lang, 'Trening', 'Training')}
            </span>
            <span className="meta-chip">{divisionName(opponent.division, lang)}</span>
            <span className="meta-chip">
              {t('arena.mainStat')} <strong>{mainStatLabel(opponent.mainStat, lang)}</strong>
            </span>
          </span>
          <span className="arena-opponent-rewards">
            <span><Trophy size={11} /> +{rewards.prestige}</span>
            <span><Coins size={11} /> +{rewards.coins}</span>
            {opponent.recent.length > 0 && (
              <span className="arena-recent">
                {opponent.recent.map((recent, index) => (
                  <em key={`${recent.at}-${index}`} className={recent.result === 'won' ? 'is-win' : 'is-loss'}>
                    {recent.result === 'won' ? 'W' : 'L'}
                  </em>
                ))}
              </span>
            )}
          </span>
        </span>
        <span className="arena-opponent-side">
          <span className="arena-opponent-hp"><Heart size={11} fill="currentColor" /> {opponent.maxHp} HP</span>
          <span className="arena-opponent-power stat-display">{opponent.power}</span>
          <span className="arena-opponent-power-label">{t('arena.power')}</span>
        </span>
      </button>
    );
  };

  const renderLobby = () => (
    <div className="arena-lobby-stack">
      <div className="arena-top-grid">
        <section className="card arena-modifier-card">
          <div className="arena-card-head">
            <Sparkles size={16} color="var(--accent)" />
            <span className="eyebrow">{t('arena.modifier')}</span>
          </div>
          <strong>{lang === 'pl' ? state.modifier.namePl : state.modifier.nameEn}</strong>
          <p>{lang === 'pl' ? state.modifier.descPl : state.modifier.descEn}</p>
        </section>

        <section className="card arena-boss-card">
          <div className="arena-card-head">
            <Skull size={16} color="var(--danger)" />
            <span className="eyebrow">{t('arena.boss')}</span>
          </div>
          {scout?.boss ? (
            <>
              <strong>{opponentName(scout.boss, lang)}</strong>
              <p>{t('arena.bossDesc')}</p>
              <div className="arena-boss-meta">
                <span>{t('arena.power')} {scout.boss.power}</span>
                <span><Heart size={11} /> {scout.boss.maxHp}</span>
                <span><Trophy size={11} /> +{estimateRewards(scout.boss).prestige}</span>
              </div>
              <button
                className="btn btn-primary"
                disabled={busy || profile.fightsLeft <= 0}
                onClick={() => void handleStart(scout.boss!)}
              >
                <Skull size={15} /> {t('arena.challengeBoss')}
              </button>
            </>
          ) : scout?.bossDefeated ? (
            <p className="arena-boss-defeated"><Check size={15} /> {t('arena.bossDefeated')}</p>
          ) : (
            <button className="btn btn-secondary" onClick={() => void loadScout()} disabled={scouting}>
              <RefreshCw size={14} className={scouting ? 'arena-spin' : ''} /> {t('arena.scanBtn')}
            </button>
          )}
        </section>
      </div>

      <section className="card arena-duel-link">
        <div>
          <span className="eyebrow">{t('arena.duels')}</span>
          <strong>{activeDuels > 0
            ? copy(lang, `${activeDuels} aktywnych sparingów`, `${activeDuels} active sparring duels`)
            : t('arena.duelsDesc')}</strong>
        </div>
        <Link className="btn btn-secondary" to="/">
          <Users size={14} /> {t('arena.openDuels')}
        </Link>
      </section>

      <section className="card arena-targets">
        <div className="arena-targets-head">
          <Target size={16} color="var(--accent)" />
          <div>
            <h3>{t('arena.selectTarget')}</h3>
            <p>{t('arena.scoutDesc')}</p>
          </div>
          <button className="btn btn-secondary arena-scan-small" onClick={() => void loadScout()} disabled={scouting}>
            <RefreshCw size={13} className={scouting ? 'arena-spin' : ''} /> {t('arena.scanAgain')}
          </button>
        </div>

        {scouting && !scout ? (
          <div className="arena-radar-box">
            <div className="arena-radar"><CpuIcon /></div>
            <p>{t('arena.searching')}</p>
          </div>
        ) : scout ? (
          <>
            <div className="arena-opponent-list">
              {scout.players.map(renderOpponentCard)}
            </div>
            <button
              className="btn btn-primary arena-start-btn"
              disabled={!selected || busy || profile.fightsLeft <= 0}
              onClick={() => selected && void handleStart(selected)}
            >
              <Swords size={18} />
              {profile.fightsLeft > 0 ? t('arena.startFight') : t('arena.noFightsLeft')}
            </button>
          </>
        ) : (
          <button className="btn btn-primary arena-start-btn" onClick={() => void loadScout()}>
            <Search size={16} /> {t('arena.scanBtn')}
          </button>
        )}
      </section>

      <section className="card arena-quests-card">
        <div className="arena-card-head">
          <Medal size={16} color="var(--accent)" />
          <span className="eyebrow">{t('arena.quests')}</span>
        </div>
        <div className="arena-quest-grid">
          {state.quests.map(quest => {
            const complete = quest.progress >= quest.target;
            return (
              <article className={`arena-quest${quest.claimed ? ' is-claimed' : complete ? ' is-ready' : ''}`} key={quest.key}>
                <div className="arena-quest-head">
                  <strong>{questLabel(quest.key, lang)}</strong>
                  <span>{quest.progress}/{quest.target}</span>
                </div>
                <div className="arena-quest-bar" role="progressbar" aria-valuemin={0} aria-valuemax={quest.target} aria-valuenow={quest.progress}>
                  <span style={{ width: `${clamp((quest.progress / quest.target) * 100, 0, 100)}%` }} />
                </div>
                <div className="arena-quest-foot">
                  <span><Coins size={11} /> {quest.rewardCoins} · +{quest.rewardXp} XP</span>
                  {quest.claimed ? (
                    <span className="arena-claimed"><Check size={12} /> {t('arena.claimed')}</span>
                  ) : (
                    <button
                      className="btn btn-secondary arena-quest-claim"
                      disabled={!complete || busy}
                      onClick={() => void handleClaimQuest(quest.key)}
                    >
                      {t('arena.claim')}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {state.season.claimable.length > 0 && (
        <section className="card arena-season-claim">
          <div className="arena-card-head">
            <Crown size={16} color="var(--accent)" />
            <span className="eyebrow">{t('arena.previousSeasons')}</span>
          </div>
          {state.season.claimable.map(season => (
            <div className="arena-season-row" key={season.seasonId}>
              <div>
                <strong>{season.seasonId}</strong>
                <span>{divisionName(season.division, lang)} · #{season.rank ?? '—'} · {season.wins}W-{season.losses}L</span>
              </div>
              <button className="btn btn-primary" disabled={busy} onClick={() => void handleClaimSeason(season.seasonId)}>
                {t('arena.claimSeason')}
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );

  const renderBattle = () => {
    if (!battle) return null;
    const enemyName = opponentName(battle.opponent, lang);
    const playerFx = fighterFx(lastEvent, 'player', battle);
    const enemyFx = fighterFx(lastEvent, 'enemy', battle);
    const hitFx = lastEvent?.outcome === 'hit' || lastEvent?.outcome === 'crit';
    return (
      <div className="arena-battle-stack">
        <div className={`arena-stage is-${profile.division}`}>
          <div className="arena-stage-top">
            <span>{battle.isBoss ? 'ARENA // BOSS' : 'ARENA // 07'}</span>
            <span>{battle.isBoss ? copy(lang, 'Pojedynek z bossem', 'Boss fight') : copy(lang, 'Pojedynek', 'Duel')}</span>
          </div>

          {lastEvent && lastEvent.turn > 0 && (
            <div key={`turn-${cursor}`} className="arena-turn-flash">
              {t('arena.turn')} {lastEvent.turn}
            </div>
          )}

          {lastEvent && hitFx && (
            <div
              key={`slash-${cursor}`}
              className={`arena-slash${lastEvent.outcome === 'crit' ? ' is-crit' : ''}${lastEvent.actor === 'player' ? ' is-right' : ' is-left'}`}
            />
          )}

          {lastEvent && (lastEvent.outcome === 'block' || lastEvent.outcome === 'dodge') && (
            <div key={`impact-${cursor}`} className={`arena-impact-ring is-${lastEvent.outcome}`} />
          )}

          <div className={`arena-fighter is-player fx-${playerFx}`} key={`${battle.id}-${cursor}-player`}>
            <div
              className="arena-portrait is-player"
              style={{
                borderColor: heroColor,
                background: `radial-gradient(circle at 50% 35%, ${heroColor}22, var(--surface) 72%)`,
              }}
            >
              <HeroGlyph iconId={user.heroIcon} size={32} color={heroColor} />
              <div className="arena-fighter-tag">{copy(lang, 'TY', 'YOU')}</div>
            </div>
            <strong className="arena-fighter-name">{battle.player.name}</strong>
            <div className="arena-fighter-power">{t('arena.power')} {battle.player.power}</div>
            <div className="arena-status-chips">
              {battle.playerGuard && <span className="arena-status-chip is-guard"><Shield size={10} /> {copy(lang, 'Garda', 'Guard')}</span>}
              {battle.playerFocus > 0 && <span className="arena-status-chip is-focus"><Zap size={10} /> {copy(lang, 'Skupienie', 'Focus')} ×{battle.playerFocus}</span>}
            </div>
          </div>

          <div className="arena-vs">
            <div className="arena-vs-badge">VS</div>
            <span className="arena-vs-round">{t('arena.turn')} {battle.turn}</span>
          </div>

          <div className={`arena-fighter is-enemy fx-${enemyFx}`} key={`${battle.id}-${cursor}-enemy`}>
            <div className={`arena-portrait ${battle.isBoss ? 'is-boss' : 'is-enemy'}`}>
              {battle.isBoss ? <Skull size={30} color="var(--danger)" /> : <Swords size={30} color="var(--danger)" />}
              <div className="arena-fighter-tag">{battle.isBoss ? 'BOSS' : copy(lang, 'RYWAL', 'RIVAL')}</div>
            </div>
            <strong className="arena-fighter-name">{enemyName}</strong>
            <div className="arena-fighter-power">{t('arena.power')} {battle.opponent.power}</div>
            <div className="arena-status-chips">
              {battle.enemyGuard && <span className="arena-status-chip is-guard"><Shield size={10} /> {copy(lang, 'Garda', 'Guard')}</span>}
              {battle.enemyFocus > 0 && <span className="arena-status-chip is-focus"><Zap size={10} /> {copy(lang, 'Skupienie', 'Focus')} ×{battle.enemyFocus}</span>}
            </div>
          </div>

          {lastEvent && lastEvent.damage > 0 && (
            <div
              key={`${battle.id}-${cursor}-${lastEvent.damage}`}
              className={`arena-hit-float${lastEvent.outcome === 'crit' ? ' is-crit' : ''} ${lastEvent.actor === 'player' ? 'is-on-enemy' : 'is-on-player'}`}
            >
              -{lastEvent.damage}
            </div>
          )}
        </div>

        <div className="arena-combat-bars card">
          <div className="arena-status-block">
            <div className="arena-status-head">
              <span className="arena-status-role">{copy(lang, 'Ty', 'You')}</span>
              <span className="arena-status-name">{battle.player.name}</span>
              <span className="arena-status-hp"><Heart size={13} fill="currentColor" /> {playerHp} / {battle.playerMaxHp}</span>
            </div>
            <div className="arena-bar-row">
              <span className="arena-bar-label">HP</span>
              <div className="arena-bar-track" role="progressbar" aria-valuemin={0} aria-valuemax={battle.playerMaxHp} aria-valuenow={playerHp} aria-label={`${battle.player.name} HP`}>
                <div className="arena-bar-fill hp" style={{ width: `${hpPercent(playerHp, battle.playerMaxHp)}%` }} />
              </div>
            </div>
            <div className="arena-bar-row">
              <span className="arena-bar-label">EN</span>
              <div className="arena-bar-track is-energy" role="progressbar" aria-valuemin={0} aria-valuemax={battle.playerMaxEnergy} aria-valuenow={playerEnergy} aria-label={`${battle.player.name} energy`}>
                <div className="arena-bar-fill energy" style={{ width: `${hpPercent(playerEnergy, battle.playerMaxEnergy)}%` }} />
              </div>
            </div>
          </div>

          <div className="arena-status-divider" />

          <div className="arena-status-block">
            <div className="arena-status-head">
              <span className="arena-status-role">{t('arena.enemy')}</span>
              <span className="arena-status-name">{enemyName}</span>
              <span className="arena-status-hp"><Heart size={13} fill="currentColor" /> {enemyHp} / {battle.enemyMaxHp}</span>
            </div>
            <div className="arena-bar-row">
              <span className="arena-bar-label">HP</span>
              <div className="arena-bar-track" role="progressbar" aria-valuemin={0} aria-valuemax={battle.enemyMaxHp} aria-valuenow={enemyHp} aria-label={`${enemyName} HP`}>
                <div className="arena-bar-fill hp" style={{ width: `${hpPercent(enemyHp, battle.enemyMaxHp)}%` }} />
              </div>
            </div>
            <div className="arena-bar-row">
              <span className="arena-bar-label">EN</span>
              <div className="arena-bar-track is-energy" role="progressbar" aria-valuemin={0} aria-valuemax={battle.enemyMaxEnergy} aria-valuenow={enemyEnergy} aria-label={`${enemyName} energy`}>
                <div className="arena-bar-fill energy" style={{ width: `${hpPercent(enemyEnergy, battle.enemyMaxEnergy)}%` }} />
              </div>
            </div>
          </div>
        </div>

        {!replayMode && battle.status === 'active' && (
          <div className="arena-actions" aria-label={t('arena.actions')}>
            <button className="arena-action" disabled={!canAct} onClick={() => void handleAction('strike')}>
              <Swords size={18} />
              <strong>{t('arena.strike')}</strong>
              <span>{t('arena.strikeDesc')}</span>
            </button>
            <button className="arena-action" disabled={!canAct || playerEnergy < 35} onClick={() => void handleAction('heavy')}>
              <Flame size={18} />
              <strong>{t('arena.heavy')}</strong>
              <span>{t('arena.heavyDesc')}</span>
            </button>
            <button className="arena-action" disabled={!canAct} onClick={() => void handleAction('block')}>
              <Shield size={18} />
              <strong>{t('arena.actionBlock')}</strong>
              <span>{t('arena.blockDesc')}</span>
            </button>
            <button className="arena-action" disabled={!canAct} onClick={() => void handleAction('focus')}>
              <Zap size={18} />
              <strong>{t('arena.focus')}</strong>
              <span>{t('arena.focusDesc')}</span>
            </button>
          </div>
        )}

        <div className="arena-battle-controls">
          <span className="arena-speed-label"><Gauge size={14} /> {t('arena.speed')}</span>
          <button className={`seg-btn${speed === 1 ? ' is-active' : ''}`} onClick={() => setSpeed(1)} aria-pressed={speed === 1}>{t('arena.speed1')}</button>
          <button className={`seg-btn${speed === 2 ? ' is-active' : ''}`} onClick={() => setSpeed(2)} aria-pressed={speed === 2}>{t('arena.speed2')}</button>
          <button className="seg-btn" onClick={() => void handleSkipBattle()} disabled={busy || replayMode}>
            {t('arena.skip')}
          </button>
          <button
            className={`seg-btn${autoMode ? ' is-active' : ''}`}
            disabled={!battle || battle.status !== 'active' || replayMode}
            onClick={toggleAuto}
            aria-pressed={autoMode}
          >
            <FastForward size={13} /> {autoMode ? t('arena.autoStop') : t('arena.auto')}
          </button>
          <button className="seg-btn" onClick={toggleReduceMotion} aria-pressed={reduceMotion}>
            <Accessibility size={13} /> {reduceMotion ? t('arena.reduceMotionOn') : t('arena.reduceMotion')}
          </button>
          {!replayMode && battle.status === 'active' && (
            <button className="seg-btn is-danger" disabled={busy} onClick={() => void handleSurrender()}>{t('arena.surrender')}</button>
          )}
          {replayMode && (
            <button className="seg-btn" onClick={handleReturnLobby}><ArrowLeft size={13} /> {t('arena.returnLobby')}</button>
          )}
        </div>

        <div className="arena-log-wrap">
          <button className="arena-log-toggle" onClick={() => setShowLog(current => !current)} aria-expanded={showLog}>
            <Eye size={14} /> {showLog ? copy(lang, 'Schowaj transmisję', 'Hide feed') : copy(lang, 'Pokaż transmisję', 'Show feed')}
          </button>
          {showLog && (
            <div className="arena-log" role="log" aria-live="polite" aria-label={t('arena.log')}>
              {visibleEvents.map((event, index) => (
                <div className={`arena-log-line is-${event.actor} is-${event.outcome}`} key={`${battle.id}-${index}`}>
                  <span className="arena-log-turn">T{event.turn}</span>
                  <span>{formatArenaEvent(event, battle, lang)}</span>
                </div>
              ))}
              {battle.status === 'active' && battleDone && !autoMode && (
                <div className="arena-log-hint">{t('arena.waiting')}</div>
              )}
              {battle.status === 'active' && autoMode && (
                <div className="arena-log-hint">{t('arena.autoOn')}</div>
              )}
            </div>
          )}
        </div>

        {showSummary && (
          <div className={`card arena-summary arena-reward-pop${battle.status === 'won' ? ' is-win' : ' is-loss'}`}>
            <div className="arena-summary-icon">
              {battle.status === 'won' ? <Trophy size={30} color="var(--accent)" /> : <Flame size={30} color="var(--danger)" />}
            </div>
            <span className="eyebrow">{t('arena.combatReport')}</span>
            <h2>{battle.status === 'won' ? t('arena.victory') : t('arena.defeat')}</h2>
            <p>
              {battle.status === 'won'
                ? copy(lang, 'Walka rozstrzygnięta po Twojej myśli. Nagrody zostały zapisane po stronie serwera.', 'The fight went your way. Rewards were saved server-side.')
                : copy(lang, 'Rywal okazał się lepszy. Przeanalizuj log i wróć silniejszy.', 'The rival was better. Review the log and return stronger.')}
            </p>
            <div className="arena-summary-grid">
              <div>
                <strong className="stat-display">+{battle.reward.coins}</strong>
                <span>{t('arena.goldReward')}</span>
              </div>
              <div>
                <strong className="stat-display">+{battle.reward.prestige}</strong>
                <span>{t('arena.prestigeReward')}</span>
              </div>
              <div>
                <strong className={`stat-display${battle.ratingDelta < 0 ? ' is-negative' : ''}`}>
                  {battle.ratingDelta > 0 ? '+' : ''}{battle.ratingDelta}
                </strong>
                <span>{t('arena.ratingChange')}</span>
              </div>
            </div>
            {battle.reward.firstWin && <div className="arena-summary-note"><Sparkles size={13} /> {t('arena.firstWinBonus')} +50 {t('arena.coins')}</div>}
            {battle.reward.streak >= 3 && <div className="arena-summary-note"><Flame size={13} /> {t('arena.streakReward')}: {battle.reward.streak}</div>}
            {battle.reward.item && (
              <div className="arena-summary-item">
                <Sparkles size={15} color="var(--accent)" />
                <div>
                  <span className="eyebrow">{t('arena.itemReward')}</span>
                  <strong>{battle.reward.item.name}</strong>
                  <em>{battle.reward.item.rarity} · +{battle.reward.item.statBoost.value} {battle.reward.item.statBoost.stat}</em>
                </div>
              </div>
            )}
            <div className="arena-summary-actions">
              {battle.canRematch && (
                <button className="btn btn-secondary" disabled={busy || profile.fightsLeft <= 0} onClick={() => void handleRematch(battle.id)}>
                  <RefreshCw size={14} /> {t('arena.rematch')}
                </button>
              )}
              <button className="btn btn-primary" onClick={handleReturnLobby}>
                <ArrowLeft size={14} /> {t('arena.returnLobby')}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderHistory = () => (
    <section className="card arena-history">
      <div className="arena-card-head">
        <History size={16} color="var(--accent)" />
        <span className="eyebrow">{t('arena.tabHistory')}</span>
      </div>
      {history.length === 0 ? (
        <p className="arena-empty">{t('arena.noHistory')}</p>
      ) : (
        <div className="arena-history-list">
          {history.map(entry => (
            <article className={`arena-history-row${entry.won ? ' is-win' : ' is-loss'}`} key={entry.id}>
              <div className="arena-history-result">{entry.won ? 'W' : 'L'}</div>
              <div className="arena-history-main">
                <strong>
                  {entry.opponentName}
                  {entry.isBoss && <em className="arena-boss-tag">BOSS</em>}
                </strong>
                <span>{formatDate(entry.finishedAt ?? entry.createdAt, lang)} · {entry.turn} {copy(lang, 'tur', 'turns')}</span>
                <div className="arena-history-rewards">
                  <span><Coins size={11} /> +{entry.rewardCoins}</span>
                  <span><Trophy size={11} /> +{entry.rewardPrestige}</span>
                  <span className={entry.ratingDelta < 0 ? 'is-negative' : ''}>{entry.ratingDelta > 0 ? '+' : ''}{entry.ratingDelta} MMR</span>
                  {entry.rewardItem && <span><Sparkles size={11} /> {entry.rewardItem.name}</span>}
                </div>
              </div>
              <div className="arena-history-actions">
                <button className="btn btn-secondary" onClick={() => void handleReplay(entry.id)} disabled={busy}>
                  <Eye size={13} /> {t('arena.replay')}
                </button>
                <button className="btn btn-secondary" onClick={() => void handleRematch(entry.id)} disabled={busy || profile.fightsLeft <= 0}>
                  <RefreshCw size={13} /> {t('arena.rematch')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );

  const renderRanking = () => {
    const activeDivision = boardDivision ?? profile.division;
    return (
      <section className="card arena-ranking">
        <div className="arena-card-head">
          <Trophy size={16} color="var(--accent)" />
          <span className="eyebrow">{t('arena.divisionRanking')}</span>
        </div>
        <div className="arena-division-tabs">
          {ARENA_DIVISIONS.map(item => (
            <button
              key={item.id}
              className={`seg-btn${activeDivision === item.id ? ' is-active' : ''}`}
              onClick={() => void handleLeaderboard(item.id as ArenaDivisionId)}
              aria-pressed={activeDivision === item.id}
            >
              {item.name[lang === 'en' ? 'en' : 'pl']}
            </button>
          ))}
        </div>
        {board.length === 0 ? (
          <p className="arena-empty">{t('arena.noRanking')}</p>
        ) : (
          <div className="arena-rank-list">
            {board.map(entry => (
              <div className={`arena-rank-row${entry.isMe ? ' is-me' : ''}`} key={entry.userId}>
                <span className="arena-rank-number">#{entry.rank}</span>
                <div className="arena-rank-name">
                  <strong>{entry.username}</strong>
                  {entry.titlePl && <em>{lang === 'en' ? entry.titleEn : entry.titlePl}</em>}
                </div>
                <span className="arena-rank-record">{entry.seasonWins}W-{entry.seasonLosses}L</span>
                <strong className="arena-rank-rating">{entry.rating}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  const renderShop = () => (
    <section className="card arena-shop">
      <div className="arena-card-head">
        <ShoppingBag size={16} color="var(--accent)" />
        <div>
          <span className="eyebrow">{t('arena.shopTitle')}</span>
          <p>{t('arena.shopDesc')}</p>
        </div>
        <strong className="arena-shop-coins"><Coins size={14} /> {profile.coins}</strong>
      </div>
      {profile.titleKey && (
        <div className="arena-current-title">
          <Crown size={16} color="var(--accent)" />
          <span>{t('arena.equipped')}: <strong>{lang === 'en' ? profile.titleEn : profile.titlePl}</strong></span>
          <button className="btn btn-secondary" onClick={() => void handleEquipTitle(null)} disabled={busy}>
            {copy(lang, 'Zdejmij', 'Remove')}
          </button>
        </div>
      )}
      <div className="arena-shop-grid">
        {state.shop.map(item => {
          const isEquipped = profile.titleKey === item.key;
          return (
            <article className={`arena-shop-item${item.owned ? ' is-owned' : ''}${isEquipped ? ' is-equipped' : ''}`} key={item.key}>
              <div className="arena-shop-item-head">
                <Crown size={18} color={item.owned ? 'var(--accent)' : 'var(--muted)'} />
                <strong>{lang === 'en' ? item.titleEn : item.titlePl}</strong>
              </div>
              <p>{lang === 'en' ? item.descriptionEn : item.descriptionPl}</p>
              <div className="arena-shop-item-foot">
                <span><Coins size={12} /> {item.cost}</span>
                {isEquipped ? (
                  <span className="arena-owned"><Check size={12} /> {t('arena.equipped')}</span>
                ) : item.owned ? (
                  <button className="btn btn-secondary" onClick={() => void handleEquipTitle(item.key)} disabled={busy}>{t('arena.equip')}</button>
                ) : !item.divisionOk ? (
                  <span className="arena-locked"><Lock size={12} /> {t('arena.divisionLocked').replace('{division}', divisionName(item.minDivision, lang))}</span>
                ) : !item.canAfford ? (
                  <span className="arena-locked">{t('arena.insufficient')}</span>
                ) : (
                  <button className="btn btn-primary" onClick={() => void handleBuy(item)} disabled={busy}>{t('arena.buy')}</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );

  return (
    <>
      <div className={`container app-page page-arena page-transition${reduceMotion ? ' arena-reduce-motion' : ''}`}>
        <header className="arena-head">
          <div>
            <span className="eyebrow">{t('arena.sector')}</span>
            <h1 className="arena-title">{t('arena.title')}</h1>
            {(profile.titlePl || profile.titleEn) && (
              <span className="arena-header-title">
                <Crown size={13} /> {lang === 'en' ? profile.titleEn : profile.titlePl}
              </span>
            )}
          </div>
          <div className="arena-hud">
            <div className="arena-chip">
              <span className="arena-chip-label">{t('arena.division')}</span>
              <strong className="arena-chip-value is-rank" style={{ color: division.color }}>{divisionName(profile.division, lang)}</strong>
            </div>
            <div className="arena-chip">
              <span className="arena-chip-label">{t('arena.rating')}</span>
              <strong className="arena-chip-value stat-display">{profile.rating}</strong>
            </div>
            <div className={`arena-chip${profile.fightsLeft <= 0 ? ' is-empty' : ''}`}>
              <span className="arena-chip-label">{t('arena.fights')}</span>
              <div className="arena-pips" role="img" aria-label={`${profile.fightsLeft}/${profile.maxFights}`}>
                {Array.from({ length: profile.maxFights }, (_, index) => (
                  <span key={index} className={`arena-pip${index < profile.fightsLeft ? ' is-on' : ''}`} />
                ))}
              </div>
            </div>
            <div className="arena-chip">
              <span className="arena-chip-label">{t('arena.coins')}</span>
              <strong className="arena-chip-value"><Coins size={13} /> {profile.coins}</strong>
            </div>
            <button
              type="button"
              className="arena-motion-toggle"
              onClick={toggleReduceMotion}
              aria-pressed={reduceMotion}
              title={reduceMotion ? t('arena.reduceMotionOn') : t('arena.reduceMotion')}
            >
              <Accessibility size={15} />
            </button>
          </div>
        </header>

        <section className="arena-division" aria-label={t('arena.division')}>
          <div className="arena-division-head">
            <span className="eyebrow">{t('arena.weeklyRecord')}</span>
            <strong style={{ color: division.color }}>{profile.weeklyWins}W — {profile.weeklyLosses}L</strong>
            <span className="arena-division-next">
              {weeklyNet >= 3
                ? copy(lang, 'Awans po zakończeniu tygodnia', 'Promotion at the end of the week')
                : weeklyNet <= -3
                  ? copy(lang, 'Strefa spadkowa', 'Relegation zone')
                  : t('arena.promoteHint')}
            </span>
          </div>
          <div
            className="arena-division-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(weeklyProgress)}
            aria-label={t('arena.promotionZone')}
          >
            <span style={{ width: `${weeklyProgress}%`, background: division.color }} />
          </div>
          <div className="arena-division-meta">
            <span>{t('arena.season')}: <strong>{state.season.id}</strong></span>
            <span>{t('arena.seasonEnds')}: <strong>{formatDate(state.season.endsAt, lang)}</strong></span>
            <span>{t('arena.seasonWins')}: <strong>{state.season.wins}W-{state.season.losses}L</strong></span>
          </div>
          {profile.divisionChange && (
            <div className={`arena-division-change is-${profile.divisionChange}`}>
              {profile.divisionChange === 'promoted' ? <Trophy size={14} /> : <ChevronRight size={14} />}
              {profile.divisionChange === 'promoted' ? t('arena.promoted') : t('arena.demoted')}
            </div>
          )}
        </section>

        {battle ? renderBattle() : (
          <>
            <div className="arena-tabs" role="tablist" aria-label={t('arena.title')}>
              {([
                ['lobby', t('arena.tabLobby'), Swords],
                ['history', t('arena.tabHistory'), History],
                ['ranking', t('arena.tabRanking'), Trophy],
                ['shop', t('arena.tabShop'), ShoppingBag],
              ] as const).map(([key, label, Icon]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  className={`arena-tab${tab === key ? ' is-active' : ''}`}
                  onClick={() => setTab(key)}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
            {error && <div className="card arena-error">{error}</div>}
            {tab === 'lobby' && renderLobby()}
            {tab === 'history' && renderHistory()}
            {tab === 'ranking' && renderRanking()}
            {tab === 'shop' && renderShop()}
          </>
        )}
      </div>
      <Navigation />
    </>
  );
};

const CpuIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <rect x="9" y="9" width="6" height="6" />
    <path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3" />
  </svg>
);
