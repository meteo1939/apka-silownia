import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Dumbbell,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { useTranslation } from '../lib/translations';
import { useAuthStore } from '../store/useAuthStore';
import { getArenaDivisionName } from '../lib/gamification/arenaRanks';
import { getHeroColor } from '../lib/heroAppearance';
import { HeroGlyph } from './HeroGlyph';
import {
  createGuild,
  fetchGuildState,
  joinGuild,
  leaveGuild,
  type Guild,
  type GuildMember,
} from '../lib/guilds';
import { ProgressRing } from './ProgressRing';
import { useToast } from './toastContext';
import type { GameCardProps } from './DailyBonusCard';

const errorText = (message: string | null, lang: string): string => {
  if (!message) return '';
  if (message.includes('invalid_guild_name')) return lang === 'pl' ? 'Nazwa musi mieć 3–24 znaki.' : 'Name must be 3–24 characters.';
  if (message.includes('invalid_guild_tag')) return lang === 'pl' ? 'Tag musi mieć 2–5 liter/cyfr.' : 'Tag must be 2–5 letters/digits.';
  if (message.includes('already_in_guild')) return lang === 'pl' ? 'Jesteś już w gildii.' : 'You are already in a guild.';
  if (message.includes('guild_name_taken')) return lang === 'pl' ? 'Ta nazwa jest zajęta.' : 'That name is taken.';
  if (message.includes('guild_tag_taken')) return lang === 'pl' ? 'Ten tag jest zajęty.' : 'That tag is taken.';
  if (message.includes('guild_not_found')) return lang === 'pl' ? 'Nie znaleziono gildii o tym kodzie.' : 'No guild found with that code.';
  return lang === 'pl' ? 'Nie udało się wykonać akcji gildii.' : 'The guild action failed.';
};

const MemberAvatar = ({ member, size = 34 }: { member: GuildMember; size?: number }) => {
  const color = getHeroColor(member.heroColor);
  return (
    <span
      className="guild-avatar"
      style={{
        width: size,
        height: size,
        borderColor: `${color}88`,
        background: `radial-gradient(circle at 50% 30%, ${color}2b, var(--surface-2) 72%)`,
      }}
    >
      <HeroGlyph iconId={member.heroIcon} size={Math.round(size * 0.45)} color={color} />
    </span>
  );
};

export const GuildCard = ({ className = '', order }: GameCardProps) => {
  const { lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const toast = useToast();
  const [guild, setGuild] = useState<Guild | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const state = await fetchGuildState();
      setGuild(state.guild);
      setError(null);
    } catch (err) {
      setError(errorText(err instanceof Error ? err.message : null, lang));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const percent = useMemo(() => {
    if (!guild) return 0;
    return Math.min(100, Math.round((guild.weeklyWorkouts / Math.max(1, guild.weeklyGoal)) * 100));
  }, [guild]);

  if (!user) return null;

  const handleCreate = async () => {
    setBusy(true);
    try {
      const state = await createGuild(name, tag);
      setGuild(state.guild);
      setName('');
      setTag('');
      setError(null);
      toast({ text: lang === 'pl' ? 'Gildia utworzona.' : 'Guild created.', tone: 'success' });
    } catch (err) {
      setError(errorText(err instanceof Error ? err.message : null, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async () => {
    setBusy(true);
    try {
      const state = await joinGuild(code);
      setGuild(state.guild);
      setCode('');
      setError(null);
      toast({ text: lang === 'pl' ? 'Dołączono do gildii.' : 'Joined the guild.', tone: 'success' });
    } catch (err) {
      setError(errorText(err instanceof Error ? err.message : null, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!window.confirm(lang === 'pl' ? 'Opuścić gildię?' : 'Leave the guild?')) return;
    setBusy(true);
    try {
      const state = await leaveGuild();
      setGuild(state.guild);
      toast({ text: lang === 'pl' ? 'Opuszczono gildię.' : 'Left the guild.', tone: 'info' });
    } catch (err) {
      setError(errorText(err instanceof Error ? err.message : null, lang));
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    if (!guild) return;
    try {
      await navigator.clipboard.writeText(guild.invite_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className={`card guild-card ${className}`} style={{ order }} aria-labelledby="guild-title">
      <div className="game-head">
        <div className="game-heading">
          <span className="game-icon" aria-hidden="true"><Users size={19} /></span>
          <div>
            <span className="eyebrow">{lang === 'pl' ? 'Społeczność' : 'Community'}</span>
            <h3 id="guild-title" className="game-title">{lang === 'pl' ? 'Gildia' : 'Guild'}</h3>
          </div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={() => void load()} disabled={loading || busy}>
          <RefreshCw size={14} className={loading ? 'arena-spin' : ''} />
        </button>
      </div>

      {loading ? (
        <div className="guild-loading">
          <div className="skeleton guild-skeleton" />
          <div className="skeleton guild-skeleton" />
        </div>
      ) : guild ? (
        <>
          <div className="guild-hero">
            <div>
              <span className="guild-tag">[{guild.tag}]</span>
              <strong>{guild.name}</strong>
              <span>{lang === 'pl' ? `${guild.members.length} członków` : `${guild.members.length} members`}</span>
            </div>
            <button type="button" className="guild-code" onClick={() => void copyCode()} title={lang === 'pl' ? 'Kopiuj kod zaproszenia' : 'Copy invite code'}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {guild.invite_code}
            </button>
          </div>

          <div className="guild-goal">
            <ProgressRing size={92} stroke={8} progress={percent} color="var(--accent)" label={`${guild.weeklyWorkouts}/${guild.weeklyGoal}`}>
              <strong>{guild.weeklyWorkouts}</strong>
              <span>/{guild.weeklyGoal}</span>
            </ProgressRing>
            <div>
              <span className="eyebrow">{lang === 'pl' ? 'Cel tygodnia' : 'Weekly goal'}</span>
              <strong>{lang === 'pl' ? 'Wspólne treningi' : 'Shared workouts'}</strong>
              <p>{lang === 'pl' ? 'Każdy trening członka przybliża gildię do celu.' : 'Every member workout moves the guild closer to the goal.'}</p>
            </div>
          </div>

          <div className="guild-members">
            {guild.members.map(member => (
              <div className="guild-member" key={member.userId}>
                <MemberAvatar member={member} />
                <div className="guild-member-main">
                  <div className="guild-member-name">
                    <strong>{member.username}</strong>
                    {member.role === 'owner' && <Crown size={11} color="var(--accent)" />}
                    {(member.titlePl || member.titleEn) && <em>{lang === 'en' ? member.titleEn : member.titlePl}</em>}
                  </div>
                  <span>{getArenaDivisionName(member.division, lang)} · {member.arenaRating} MMR</span>
                </div>
                <span className="guild-member-workouts"><Dumbbell size={11} /> {member.weeklyWorkouts}</span>
              </div>
            ))}
          </div>

          <div className="guild-bottom">
            <div className="guild-leaderboard-mini">
              <span className="eyebrow"><Trophy size={11} /> {lang === 'pl' ? 'Top gildii' : 'Top guilds'}</span>
              {guild.leaderboard.slice(0, 3).map((entry, index) => (
                <div className="guild-leaderboard-row" key={entry.guildId}>
                  <span>#{index + 1}</span>
                  <strong>[{entry.tag}] {entry.name}</strong>
                  <em>{entry.weeklyWorkouts}</em>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-secondary guild-leave" onClick={() => void handleLeave()} disabled={busy}>
              <LogOut size={13} /> {lang === 'pl' ? 'Opuść' : 'Leave'}
            </button>
          </div>
        </>
      ) : (
        <div className="guild-onboarding">
          <p>{lang === 'pl'
            ? 'Dołącz do gildii, aby wspólnie zbierać treningi, rywalizować z innymi grupami i dzielić się postępami.'
            : 'Join a guild to collect workouts together, compete with other groups and share progress.'}</p>
          <div className="guild-mode-tabs">
            <button type="button" className={`seg-btn${mode === 'create' ? ' is-active' : ''}`} onClick={() => setMode('create')}>
              <Plus size={13} /> {lang === 'pl' ? 'Utwórz' : 'Create'}
            </button>
            <button type="button" className={`seg-btn${mode === 'join' ? ' is-active' : ''}`} onClick={() => setMode('join')}>
              <LogIn size={13} /> {lang === 'pl' ? 'Dołącz' : 'Join'}
            </button>
          </div>

          {mode === 'create' ? (
            <div className="guild-form">
              <input className="input-field" value={name} onChange={event => setName(event.target.value)} placeholder={lang === 'pl' ? 'Nazwa gildii' : 'Guild name'} maxLength={24} />
              <input className="input-field guild-tag-input" value={tag} onChange={event => setTag(event.target.value.toUpperCase())} placeholder="TAG" maxLength={5} />
              <button className="btn btn-primary" onClick={() => void handleCreate()} disabled={busy || name.trim().length < 3 || tag.trim().length < 2}>
                <Shield size={14} /> {lang === 'pl' ? 'Utwórz gildię' : 'Create guild'}
              </button>
            </div>
          ) : (
            <div className="guild-form">
              <input className="input-field" value={code} onChange={event => setCode(event.target.value.toUpperCase())} placeholder={lang === 'pl' ? 'Kod zaproszenia' : 'Invite code'} maxLength={12} />
              <button className="btn btn-primary" onClick={() => void handleJoin()} disabled={busy || code.trim().length < 4}>
                <LogIn size={14} /> {lang === 'pl' ? 'Dołącz' : 'Join'}
              </button>
            </div>
          )}
          {error && <p className="guild-error" role="alert">{error}</p>}
        </div>
      )}
    </section>
  );
};
