import { useState, useEffect, useMemo, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, EXP_TO_NEXT_LEVEL, generateRandomItem, getPrestigeRank } from '../store/useAuthStore';
import { Navigation } from '../components/Navigation';
import { WorkoutHeatmap } from '../components/WorkoutHeatmap';
import { Onboarding } from '../components/Onboarding';
import { CoachCard } from '../components/CoachCard';
import { DailyBonusCard } from '../components/DailyBonusCard';
import { QuestCard } from '../components/QuestCard';
import { SeasonPassCard } from '../components/SeasonPassCard';
import { ChallengeCard } from '../components/ChallengeCard';
import { GuildCard } from '../components/GuildCard';
import { TodayOverview } from '../components/TodayOverview';
import { Modal } from '../components/Modal';
import { useToast } from '../components/toastContext';
import { buildCoachContext, coachLocaleFromLanguage } from '../lib/coach/context';
import {
  DEFAULT_DASHBOARD_LAYOUT,
  getSectionOrder,
  getVisibleSections,
  getWideSections,
  moveSection,
  normalizeDashboardLayout,
  toggleSection,
  type DashboardSectionId,
} from '../lib/dashboardLayout';
import { LogOut, Flame, Award, Edit2, Check, Shield, Sword, Crown, Zap, Ghost, Star, Skull, Package, Crosshair, Coins, ShoppingBag, X, AlertTriangle, Gift, ChevronRight, Settings, TrendingUp, Target, CalendarDays, Dumbbell, Apple, Swords, SlidersHorizontal, GripVertical, ArrowUp, ArrowDown, Eye, EyeOff, RotateCcw, Sparkles } from 'lucide-react';
import { useTranslation, translateItemName } from '../lib/translations';
import { LegalLinks } from '../components/LegalLinks';
import { openCookieSettings } from '../lib/legal';
import {
  notificationPermission,
  notificationSupported,
  readReminders,
  requestNotificationPermission,
  saveReminders,
  type ReminderSettings,
} from '../lib/reminders';
import {
  ACHIEVEMENTS,
  achievementRarityColor,
  getAchievement,
  getAchievementTitle,
  getDefaultTitle,
  sortAchievements,
} from '../lib/gamification/achievements';
import { getEquipmentBonus } from '../lib/gamification/equipmentBonuses';

// ——— Avatars ———
const AVATARS = [
  { id: 'Shield', icon: Shield },
  { id: 'Sword', icon: Sword },
  { id: 'Crown', icon: Crown },
  { id: 'Zap', icon: Zap },
  { id: 'Ghost', icon: Ghost },
  { id: 'Star', icon: Star },
  { id: 'Skull', icon: Skull },
];

// ——— Avatar border colours ———
const AVATAR_COLORS = [
  { id: 'magma',    value: '#9aa3ad', label: 'Stal' },
  { id: 'silver',   value: '#cccccc', label: 'Srebro' },
  { id: 'white',    value: '#ffffff', label: 'Biel' },
  { id: 'graphite', value: '#5a5a5a', label: 'Grafit' },
];

const SLOT_ICONS = {
  weapon: Sword,
  armor: Shield,
  accessory: Sparkles,
} as const;

const RARITY_ORDER: Record<string, number> = {
  Common: 0,
  Rare: 1,
  Epic: 2,
  Legendary: 3,
};

const getChestConfig = (type: 'basic' | 'gladiator' | 'mythic') => {
  if (type === 'basic') return { cost: 50, minRarity: undefined as 'Common' | 'Rare' | 'Epic' | 'Legendary' | undefined };
  if (type === 'gladiator') {
    return { cost: 200, minRarity: (Math.random() > 0.5 ? 'Epic' : 'Rare') as 'Rare' | 'Epic' };
  }
  return { cost: 1000, minRarity: (Math.random() > 0.3 ? 'Legendary' : 'Epic') as 'Epic' | 'Legendary' };
};

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 365];

const LAYOUT_PRESETS: { id: string; labelKey: string; icon: typeof Dumbbell; hidden: DashboardSectionId[] }[] = [
  { id: 'all', labelKey: 'dashboard.presetAll', icon: SlidersHorizontal, hidden: [] },
  {
    id: 'training',
    labelKey: 'dashboard.presetTraining',
    icon: Dumbbell,
    hidden: ['daily', 'vitals', 'heatmap', 'achievements', 'muscles', 'guild'],
  },
  {
    id: 'diet',
    labelKey: 'dashboard.presetDiet',
    icon: Apple,
    hidden: ['quests', 'season', 'challenge', 'equipment', 'muscles', 'guild'],
  },
  {
    id: 'minimal',
    labelKey: 'dashboard.presetMinimal',
    icon: Target,
    hidden: ['daily', 'vitals', 'heatmap', 'achievements', 'equipment', 'muscles', 'guild'],
  },
];

const HERO_SHORTCUTS = [
  { path: '/calories', key: 'dashboard.quickMeal', icon: Apple },
  { path: '/progress', key: 'dashboard.quickProgress', icon: TrendingUp },
  { path: '/arena', key: 'dashboard.quickArena', icon: Swords },
] as const;

const SECTION_LABELS: Record<DashboardSectionId, string> = {
  streak: 'dashboard.sectionStreak',
  daily: 'gamification.sectionDaily',
  quests: 'gamification.sectionQuests',
  season: 'gamification.sectionSeason',
  challenge: 'gamification.sectionChallenge',
  vitals: 'dashboard.sectionVitals',
  heatmap: 'dashboard.sectionHeatmap',
  achievements: 'dashboard.sectionAchievements',
  equipment: 'dashboard.sectionEquipment',
  muscles: 'dashboard.sectionMuscles',
  guild: 'dashboard.sectionGuild',
};

const ACHIEVEMENT_LABELS: Record<string, { pl: string; en: string }> = {
  'First Steps': { pl: 'Pierwsze kroki', en: 'First Steps' },
  'Heavy Lifter': { pl: 'Ciężki zawodnik', en: 'Heavy Lifter' },
  'PR Hunter': { pl: 'Łowca rekordów', en: 'PR Hunter' },
};

const getNextMilestone = (streak: number) => {
  return STREAK_MILESTONES.find(m => m > streak) ?? null;
};

// ——— Rarity helpers ———
const getRarityColor = (rarity: string) => {
  switch (rarity) {
    case 'Legendary': return '#c0a878';
    case 'Epic': return '#c2c7ce';
    case 'Rare': return '#8b9bab';
    default: return '#6f767e';
  }
};


export const Dashboard = () => {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const workoutLogs = useAuthStore(state => state.workoutLogs);
  const onboarding = useAuthStore(state => state.onboarding);
  const bodyWeightLog = useAuthStore(state => state.bodyWeightLog);
  const dashboardLayout = useAuthStore(state => state.dashboardLayout);
  const gamification = useAuthStore(state => state.gamification);
  const setPlayerTitle = useAuthStore(state => state.setPlayerTitle);
  const syncAchievements = useAuthStore(state => state.syncAchievements);
  const logout = useAuthStore(state => state.logout);
  const deleteAccount = useAuthStore(state => state.deleteAccount);
  const updateProfile = useAuthStore(state => state.updateProfile);
  const checkStreak = useAuthStore(state => state.checkStreak);
  const equipItem = useAuthStore(state => state.equipItem);
  const unequipItem = useAuthStore(state => state.unequipItem);
  const deductCoins = useAuthStore(state => state.deductCoins);
  const lootItem = useAuthStore(state => state.lootItem);
  const saveDashboardLayout = useAuthStore(state => state.saveDashboardLayout);
  const toast = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [editWeight, setEditWeight] = useState(user?.weight?.toString() || '70');
  const [editHeight, setEditHeight] = useState(user?.height?.toString() || '175');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'weapon' | 'armor' | 'accessory'>('all');
  const [reminders, setReminders] = useState<ReminderSettings>(() => readReminders(user?.id));
  const [notifyPermission, setNotifyPermission] = useState(() => notificationPermission());

  // Confirm unequip modal
  const [unequipConfirm, setUnequipConfirm] = useState<'weapon' | 'armor' | 'accessory' | null>(null);

  // Loot / shop result modal
  const [lootModal, setLootModal] = useState<{ name: string; stat: string; value: number; rarity: string } | null>(null);

  // Modals state for logout confirmation and chest opening animation
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [openingBox, setOpeningBox] = useState<'basic' | 'gladiator' | 'mythic' | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [onboardingRequired] = useState(() => {
    try {
      return sessionStorage.getItem('fitquest_new_signup') === '1';
    } catch {
      return false;
    }
  });
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      if (sessionStorage.getItem('fitquest_new_signup') === '1') return true;
      if (user && !onboarding) {
        return localStorage.getItem(`fitquest_onboarding_dismissed_${user.id}`) !== '1';
      }
    } catch {
      // Storage may be unavailable; onboarding remains available from the dashboard card.
    }
    return false;
  });

  const coachContext = useMemo(() => (
    user
      ? buildCoachContext({
          user,
          workoutLogs,
          onboarding,
          bodyWeightLog,
          locale: coachLocaleFromLanguage(lang),
        })
      : null
  ), [user, workoutLogs, onboarding, bodyWeightLog, lang]);

  useEffect(() => {
    if (!showAvatarPicker) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowAvatarPicker(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAvatarPicker]);

  const handleOnboardingClose = () => {
    setShowOnboarding(false);
    try {
      sessionStorage.removeItem('fitquest_new_signup');
      if (user) localStorage.setItem(`fitquest_onboarding_dismissed_${user.id}`, '1');
    } catch {
      // Ignore storage errors.
    }
  };

  const currentIconId = user?.heroIcon || 'Shield';
  const CurrentIconNode = AVATARS.find(a => a.id === currentIconId)?.icon || Shield;
  const currentAvatarColor = AVATAR_COLORS.find(c => c.id === (user?.heroColor || 'magma'))?.value || '#9aa3ad';
  const selectedTitle = getAchievementTitle(gamification.title, lang === 'en' ? 'en' : 'pl')
    ?? getDefaultTitle(user?.achievements || [], lang === 'en' ? 'en' : 'pl');

  useEffect(() => { checkStreak(); }, [checkStreak]);

  useEffect(() => {
    if (!user?.id) return;
    void syncAchievements();
  }, [syncAchievements, user?.id, workoutLogs.length]);

  if (!user) return null;

  const layout = normalizeDashboardLayout(dashboardLayout);
  const visibleSections = getVisibleSections(layout);
  const wideSections = getWideSections(layout);
  const sectionOrder = (id: DashboardSectionId) => getSectionOrder(layout, id);
  const sectionClass = (id: DashboardSectionId) => `card dashboard-card${wideSections.has(id) ? ' dashboard-full' : ''}`;

  const handleToggleSection = (id: DashboardSectionId) => {
    if (!layout.hidden.includes(id) && visibleSections.length <= 1) {
      toast({ text: t('dashboard.layoutMinOne'), tone: 'error' });
      return;
    }
    void saveDashboardLayout(toggleSection(layout, id));
  };

  const updateReminders = (patch: Partial<ReminderSettings>) => {
    if (!user) return;
    const next = { ...reminders, ...patch };
    setReminders(next);
    saveReminders(user.id, next);
  };

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotifyPermission(notificationPermission());
    if (granted) {
      updateReminders({ enabled: true });
      toast({ text: t('dashboard.remindersOn'), tone: 'success' });
    } else {
      toast({ text: t('dashboard.remindersDenied'), tone: 'error' });
    }
  };

  const nextLevelExp = user.level >= 1000 ? 1 : EXP_TO_NEXT_LEVEL(user.level);
  const progressPercent = user.level >= 1000 ? 100 : Math.min(100, Math.round((user.totalExp / nextLevelExp) * 100));

  const handleSaveProfile = () => {
    if (editWeight && editHeight) {
      updateProfile({ weight: Number(editWeight), height: Number(editHeight) });
      setIsEditing(false);
      toast({ text: t('dashboard.profileUpdated'), tone: 'success' });
    }
  };

  const inventory = user.inventory || [];
  const equipped = user.equipped || { weapon: null, armor: null, accessory: null };
  const equipmentBonus = getEquipmentBonus(equipped);
  const equippedItems = [equipped.weapon, equipped.armor, equipped.accessory].filter(Boolean);
  const equippedCount = equippedItems.length;
  const equippedPower = equippedItems.reduce((sum, item) => sum + (item?.statBoost.value ?? 0), 0);
  const bestRarity = equippedItems.reduce((best, item) => (
    item && (RARITY_ORDER[item.rarity] ?? 0) > (RARITY_ORDER[best] ?? 0) ? item.rarity : best
  ), 'Common');
  const sortedInventory = [...inventory].sort((a, b) => (
    (RARITY_ORDER[b.rarity] ?? 0) - (RARITY_ORDER[a.rarity] ?? 0)
    || b.statBoost.value - a.statBoost.value
    || a.name.localeCompare(b.name)
  ));
  const filteredInventory = sortedInventory.filter(item => inventoryFilter === 'all' || item.type === inventoryFilter);

  // ——— Streak progress ———
  const streak = user.streak || 0;
  const nextMilestone = getNextMilestone(streak);
  const prevMilestone = STREAK_MILESTONES.slice().reverse().find(m => m <= streak) ?? 1;
  const streakProgressPct = nextMilestone
    ? Math.round(((streak - prevMilestone) / (nextMilestone - prevMilestone)) * 100)
    : 100;

  // ——— Shop handler ———
  const handleBuyBox = async (type: 'basic' | 'gladiator' | 'mythic') => {
    const { cost, minRarity } = getChestConfig(type);

    if (await deductCoins(cost)) {
      setOpeningBox(type);
      const item = generateRandomItem(minRarity);
      lootItem(item);
      setTimeout(() => {
        setOpeningBox(null);
        setLootModal({ name: item.name, stat: item.statBoost.stat, value: item.statBoost.value, rarity: item.rarity });
      }, 1500);
    } else {
      toast({ text: t('dashboard.lootBoxOpenError'), tone: 'error' });
    }
  };

  // ——— Unequip confirm ———
  const handleUnequipConfirmed = () => {
    if (unequipConfirm) {
      unequipItem(unequipConfirm);
      setUnequipConfirm(null);
      toast({ text: t('dashboard.unequipToast'), tone: 'info' });
    }
  };

  const prestige = getPrestigeRank(user.prestige || 0);

  return (
    <>
    <style dangerouslySetInnerHTML={{__html: `
      @keyframes chest-shake {
        0% { transform: scale(1) rotate(0deg); }
        12.5% { transform: scale(1.12) rotate(-8deg); }
        25% { transform: scale(1.12) rotate(8deg); }
        37.5% { transform: scale(1.16) rotate(-5deg); }
        50% { transform: scale(1.16) rotate(5deg); }
        62.5% { transform: scale(1.16) rotate(-3deg); }
        75% { transform: scale(1.12) rotate(3deg); }
        87.5% { transform: scale(1.08) rotate(-1deg); }
        100% { transform: scale(1) rotate(0deg); }
      }
      .animate-chest-shake {
        animation: chest-shake 1.2s infinite ease-in-out;
        display: inline-block;
      }
    `}} />

    {/* ——— CHEST OPENING ANIMATION OVERLAY ——— */}
    <Modal
      open={Boolean(openingBox)}
      onClose={() => undefined}
      label={t('dashboard.openingBoxTitle')}
      closeOnOverlay={false}
      closeOnEscape={false}
      cardStyle={{ padding: '40px 24px', width: '100%', maxWidth: '340px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
    >
      <div className="animate-chest-shake" style={{ marginBottom: '24px', cursor: 'default', display: 'flex', justifyContent: 'center' }}>
        <Gift size={56} color="var(--accent)" strokeWidth={1.5} />
      </div>
      <h3 style={{ fontSize: '18px', marginBottom: '8px', color: 'var(--text-primary)', fontWeight: 'bold' }}>
        {t('dashboard.openingBoxTitle')}
      </h3>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
        {t('dashboard.openingBoxDesc')}
      </p>
    </Modal>

    {/* ——— DELETE ACCOUNT MODAL ——— */}
    <Modal
      open={showDeleteConfirm}
      onClose={() => { if (!isDeleting) { setShowDeleteConfirm(false); setDeleteError(''); } }}
      label={t('dashboard.deleteAccountConfirm')}
      cardStyle={{ padding: '24px', width: '100%', maxWidth: '380px', border: '1px solid rgba(239, 68, 68, 0.45)', textAlign: 'center' }}
    >
      <AlertTriangle size={28} color="var(--danger)" style={{ margin: '0 auto 12px' }} />
      <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>{t('dashboard.deleteAccountConfirm')}</h3>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.5' }}>
        {t('dashboard.deleteAccountConfirmDesc')}
      </p>
      {deleteError && (
        <p role="alert" style={{ fontSize: '12px', color: 'var(--danger)', marginBottom: '16px' }}>{deleteError}</p>
      )}
      <div style={{ display: 'flex', gap: '10px' }}>
        <button className="btn btn-secondary" disabled={isDeleting} onClick={() => { setShowDeleteConfirm(false); setDeleteError(''); }} style={{ flex: 1 }}>{t('common.cancel')}</button>
        <button
          className="btn btn-primary"
          disabled={isDeleting}
          onClick={async () => {
            setIsDeleting(true);
            setDeleteError('');
            const result = await deleteAccount();
            setIsDeleting(false);
            if (!result.success) {
              setDeleteError(result.error || t('dashboard.deleteAccountError'));
              return;
            }
            setShowDeleteConfirm(false);
          }}
          style={{ flex: 1, background: 'var(--danger)', borderColor: 'var(--danger)' }}
        >
          {isDeleting ? t('common.loading') : t('dashboard.deleteAccountBtn')}
        </button>
      </div>
    </Modal>

    {/* ——— LOGOUT CONFIRM MODAL ——— */}
    <Modal
      open={showLogoutConfirm}
      onClose={() => setShowLogoutConfirm(false)}
      label={t('dashboard.logoutConfirm')}
      cardStyle={{ padding: '24px', width: '100%', maxWidth: '360px', textAlign: 'center' }}
    >
      <AlertTriangle size={28} color="var(--danger)" style={{ margin: '0 auto 12px' }} />
      <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>{t('dashboard.logoutConfirm')}</h3>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.5' }}>
        {t('dashboard.logoutConfirmDesc')}
      </p>
      <div style={{ display: 'flex', gap: '10px' }}>
        <button className="btn btn-secondary" onClick={() => setShowLogoutConfirm(false)} style={{ flex: 1 }}>{t('common.cancel')}</button>
        <button className="btn btn-primary" onClick={() => { setShowLogoutConfirm(false); logout(); }} style={{ flex: 1 }}>{t('dashboard.logout')}</button>
      </div>
    </Modal>

    {/* ——— UNEQUIP CONFIRM MODAL ——— */}
    <Modal
      open={Boolean(unequipConfirm)}
      onClose={() => setUnequipConfirm(null)}
      label={t('dashboard.unequipConfirm')}
      cardStyle={{ padding: '24px', width: '100%', maxWidth: '360px', border: '1px solid rgba(239, 68, 68, 0.45)', textAlign: 'center' }}
    >
      <AlertTriangle size={28} color="var(--danger)" style={{ margin: '0 auto 12px' }} />
      <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>{t('dashboard.unequipConfirm')}</h3>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.5' }}>
        {t('dashboard.unequipConfirmDesc')}
      </p>
      <div style={{ display: 'flex', gap: '10px' }}>
        <button className="btn btn-secondary" onClick={() => setUnequipConfirm(null)} style={{ flex: 1 }}>{t('common.cancel')}</button>
        <button className="btn btn-primary" onClick={handleUnequipConfirmed} style={{ flex: 1, background: 'var(--danger)', borderColor: 'var(--danger)' }}>{t('dashboard.emptySlot')}</button>
      </div>
    </Modal>

    {/* ——— LOOT RESULT MODAL ——— */}
    <Modal
      open={Boolean(lootModal)}
      onClose={() => setLootModal(null)}
      label={t('dashboard.lootReward')}
      cardStyle={lootModal ? { padding: '32px 24px', width: '100%', maxWidth: '360px', border: `1px solid ${getRarityColor(lootModal.rarity)}`, textAlign: 'center', position: 'relative' } : undefined}
    >
      {lootModal && (
        <>
          <button aria-label={t('common.close')} onClick={() => setLootModal(null)} style={{ position: 'absolute', top: '12px', right: '12px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={18} />
          </button>

          {/* Animated gift icon */}
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: `${getRarityColor(lootModal.rarity)}18`, border: `1px solid ${getRarityColor(lootModal.rarity)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Gift size={30} color={getRarityColor(lootModal.rarity)} />
          </div>

          <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '2px', color: getRarityColor(lootModal.rarity), textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
            {t(`dashboard.rarity.${lootModal.rarity}`)}
          </span>
          <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '6px', color: 'var(--text-primary)' }}>{translateItemName(lootModal.name, lang)}</h2>
          <p style={{ fontSize: '16px', color: getRarityColor(lootModal.rarity), fontWeight: 700, marginBottom: '24px' }}>
            +{lootModal.value} {t('dashboard.itemStats.' + lootModal.stat)}
          </p>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
            {t('dashboard.lootFoundDesc')}
          </p>
          <button className="btn btn-primary" onClick={() => setLootModal(null)} style={{ width: '100%' }}>
            {t('dashboard.lootReward')}
          </button>
        </>
      )}
    </Modal>

    <div className="container app-page page-dashboard page-transition">

      {/* ——— HERO ——— */}
      <header className="dashboard-hero dashboard-full">
        <div className="hero-top">
          <button
            type="button"
            className="hero-avatar"
            onClick={() => setShowAvatarPicker(!showAvatarPicker)}
            aria-label={t('dashboard.heroIcon')}
            aria-expanded={showAvatarPicker}
            style={{ borderColor: currentAvatarColor }}
          >
            <CurrentIconNode size={30} color="var(--text)" />
          </button>

          <div className="hero-identity">
            <span className="eyebrow hero-eyebrow">
              {t('dashboard.heroToday')}
              <span className="hero-date"> · {new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            </span>
            <h1 className="hero-name">{user.username}</h1>
            {selectedTitle && (
              <span className="hero-title">
                <Sparkles size={12} /> {selectedTitle}
              </span>
            )}
            <div className="hero-badges">
              <span className="hero-badge">{t('dashboard.prestigeRanks.' + prestige.name, prestige.name)}</span>
              {(user.achievements || []).length > 0 && (
                <span className="hero-badge hero-badge-muted">
                  <Award size={11} /> {(user.achievements || []).length}
                </span>
              )}
            </div>
          </div>

          <div className="hero-tools">
            <button type="button" className="hero-tool" onClick={() => setShowCustomize(true)} title={t('dashboard.personalization')} aria-label={t('dashboard.personalization')}>
              <SlidersHorizontal size={16} />
            </button>
            <button type="button" className={`hero-tool${showSettings ? ' is-active' : ''}`} onClick={() => setShowSettings(!showSettings)} title={t('dashboard.settingsTitle')} aria-label={t('dashboard.settingsTitle')}>
              <Settings size={16} />
            </button>
            <button type="button" className="hero-tool" onClick={() => setShowLogoutConfirm(true)} title={t('dashboard.logout')} aria-label={t('dashboard.logout')}>
              <LogOut size={16} />
            </button>
          </div>
        </div>

        <div className="hero-metrics">
          <div className="hero-metric hero-level">
            <span className="eyebrow hero-metric-label">{t('dashboard.level')}</span>
            <div className="hero-level-row">
              <span className="stat-display hero-level-number">{user.level >= 1000 ? 'MAX' : user.level}</span>
            </div>
            <div
              className="hero-exp-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label="EXP"
            >
              <span style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="hero-exp-meta">
              <span>{user.level >= 1000 ? t('dashboard.levelMax') : `${user.totalExp} / ${nextLevelExp} EXP`}</span>
              <span>{progressPercent}%</span>
            </div>
          </div>

          <div className="hero-metric">
            <span className="eyebrow hero-metric-label"><Flame size={12} /> {t('dashboard.streak')}</span>
            <div className="hero-metric-row">
              <span className="stat-display hero-metric-value">{streak}</span>
              <span className="hero-metric-unit">{t('dashboard.streakDays')}</span>
            </div>
          </div>

          <div className="hero-metric">
            <span className="eyebrow hero-metric-label"><Coins size={12} /> {t('dashboard.coins')}</span>
            <div className="hero-metric-row">
              <span className="stat-display hero-metric-value">{(user.coins || 0).toLocaleString()}</span>
            </div>
          </div>

          <div className="hero-metric">
            <span className="eyebrow hero-metric-label"><Award size={12} /> {t('dashboard.prestige')}</span>
            <div className="hero-metric-row">
              <span className="stat-display hero-metric-value">{(user.prestige || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="hero-actions">
          <button type="button" className="btn btn-primary hero-cta" onClick={() => navigate('/workout')}>
            <Dumbbell size={18} /> {t('dashboard.startWorkout')}
          </button>
          <nav className="hero-shortcuts" aria-label={t('dashboard.quickActions')}>
            {HERO_SHORTCUTS.map(action => {
              const Icon = action.icon;
              return (
                <button key={action.path} type="button" className="hero-shortcut" onClick={() => navigate(action.path)}>
                  <Icon size={16} /> {t(action.key)}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <TodayOverview className="dashboard-full" />

      {coachContext && <CoachCard context={coachContext} />}

      <Modal
        open={showAvatarPicker}
        onClose={() => setShowAvatarPicker(false)}
        label={t('dashboard.heroIcon')}
        cardStyle={{ padding: '22px', width: '100%', maxWidth: '430px' }}
      >
        <div className="avatar-modal-head">
          <div>
            <span className="eyebrow">{t('dashboard.personalization')}</span>
            <h3>{t('dashboard.heroIcon')}</h3>
          </div>
          <button type="button" className="avatar-modal-close" onClick={() => setShowAvatarPicker(false)} aria-label={t('common.close')}>
            <X size={17} />
          </button>
        </div>

        <div className="avatar-preview" style={{ borderColor: currentAvatarColor }}>
          <CurrentIconNode size={44} color={currentAvatarColor} />
          <span>{user.username}</span>
          {selectedTitle && <em>{selectedTitle}</em>}
        </div>

        <div className="avatar-grid">
          {AVATARS.map(avatar => {
            const Icon = avatar.icon;
            const isSelected = avatar.id === currentIconId;
            return (
              <button
                key={avatar.id}
                type="button"
                className={`avatar-choice${isSelected ? ' is-selected' : ''}`}
                aria-pressed={isSelected}
                onClick={async () => {
                  await updateProfile({ heroIcon: avatar.id });
                  toast({ text: t('dashboard.avatarChanged'), tone: 'success' });
                }}
              >
                <Icon size={24} color={isSelected ? 'var(--accent)' : 'var(--text-muted)'} />
                {isSelected && <span className="avatar-choice-check"><Check size={12} /></span>}
              </button>
            );
          })}
        </div>

        <span className="label avatar-color-label">{t('dashboard.borderColor')}</span>
        <div className="avatar-colors">
          {AVATAR_COLORS.map(col => {
            const isSelected = (user.heroColor || 'magma') === col.id;
            return (
              <button
                key={col.id}
                type="button"
                className={`avatar-color${isSelected ? ' is-selected' : ''}`}
                title={t('dashboard.colorNames.' + col.id, col.label)}
                aria-pressed={isSelected}
                onClick={async () => {
                  await updateProfile({ heroColor: col.id });
                  toast({ text: t('dashboard.colorChanged'), tone: 'success' });
                }}
                style={{ background: col.value }}
              >
                {isSelected && <Check size={14} />}
              </button>
            );
          })}
        </div>

        <button type="button" className="btn btn-primary avatar-done" onClick={() => setShowAvatarPicker(false)}>
          {t('dashboard.closeBtn')}
        </button>
      </Modal>

      {!onboarding && (
        <section className="card dashboard-full animate-fade-in" style={{ padding: '18px', marginBottom: '20px', border: '1px solid var(--accent-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '11px', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Target size={21} color="var(--accent)" />
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 650 }}>{t('onboarding.newUserTitle')}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-2)' }}>{t('onboarding.newUserDesc')}</div>
              </div>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setShowOnboarding(true)} style={{ padding: '9px 16px' }}>
              <TrendingUp size={15} /> {t('onboarding.title')}
            </button>
          </div>
        </section>
      )}

      {/* ——— STREAK SECTION ——— */}
      {!layout.hidden.includes('streak') && (
      <section className={sectionClass('streak')} style={{ padding: '20px', marginBottom: '20px', border: streak >= 7 ? '1px solid var(--accent-border)' : '1px solid var(--border-color)', order: sectionOrder('streak') }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Flame size={20} color="var(--accent)" />
            <h3 style={{ fontSize: '16px', margin: 0 }}>{t('dashboard.streakTitle')}</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="stat-display" style={{ fontSize: '32px', color: 'var(--accent)', lineHeight: 1 }}>{streak}</span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.3 }}>{t('dashboard.streakDaysLabel')}</span>
          </div>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--accent-base)', fontWeight: 600, marginBottom: '10px', fontStyle: 'italic' }}>
          {(() => {
            let key = 1;
            for (const milestone of STREAK_MILESTONES) {
              if (streak >= milestone) key = milestone;
            }
            return t(`dashboard.streakMsg.${key}`);
          })()}
        </p>

        {nextMilestone && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
              <span>{t('dashboard.streakGoal')} {nextMilestone} {t('dashboard.streakDays')}</span>
              <span>{streak}/{nextMilestone}</span>
            </div>
            <div style={{ width: '100%', height: '6px', background: 'var(--surface-hover)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${streakProgressPct}%`, height: '100%', background: 'var(--accent-base)', transition: '0.4s ease-out', borderRadius: '4px' }} />
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
              {t('dashboard.streakGoalRemaining').replace('{days}', (nextMilestone - streak).toString())}
            </p>
          </>
        )}
        {!nextMilestone && <p style={{ fontSize: '12px', color: 'var(--accent)', marginTop: '4px' }}>{t('dashboard.streakGoalAllDone')}</p>}
      </section>
      )}

      {/* ——— DAILY BONUS ——— */}
      {!layout.hidden.includes('daily') && (
        <DailyBonusCard
          className={wideSections.has('daily') ? 'dashboard-full' : ''}
          order={sectionOrder('daily')}
        />
      )}

      {/* ——— WEEKLY QUESTS ——— */}
      {!layout.hidden.includes('quests') && (
        <QuestCard
          className={wideSections.has('quests') ? 'dashboard-full' : ''}
          order={sectionOrder('quests')}
        />
      )}

      {/* ——— SEASON PASS ——— */}
      {!layout.hidden.includes('season') && (
        <SeasonPassCard
          className={wideSections.has('season') ? 'dashboard-full' : ''}
          order={sectionOrder('season')}
        />
      )}

      {/* ——— FRIEND CHALLENGE ——— */}
      {!layout.hidden.includes('challenge') && (
        <ChallengeCard
          className={wideSections.has('challenge') ? 'dashboard-full' : ''}
          order={sectionOrder('challenge')}
        />
      )}

      {/* ——— GUILD ——— */}
      {!layout.hidden.includes('guild') && (
        <GuildCard
          className={wideSections.has('guild') ? 'dashboard-full' : ''}
          order={sectionOrder('guild')}
        />
      )}

      {/* ——— VITAL STATS ——— */}
      {!layout.hidden.includes('vitals') && (
      <section className={sectionClass('vitals')} style={{ padding: '20px', marginBottom: '20px', order: sectionOrder('vitals') }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '17px', margin: 0 }}>{t('dashboard.physicalData')}</h3>
          <button onClick={() => isEditing ? handleSaveProfile() : setIsEditing(true)} style={{ background: 'transparent', border: 'none', color: 'var(--accent-base)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
            {isEditing ? <><Check size={16} /> {t('common.save')}</> : <><Edit2 size={16} /> {t('dashboard.editBtn')}</>}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
          <div>
            <span className="label">{t('dashboard.weight')}</span>
            {isEditing ? (
              <input type="number" className="input-field" value={editWeight} onChange={e => setEditWeight(e.target.value)} style={{ padding: '8px' }} />
            ) : (
              <div className="stat-display" style={{ fontSize: '26px' }}>{user.weight || 70} kg</div>
            )}
          </div>
          <div>
            <span className="label">{t('dashboard.height')}</span>
            {isEditing ? (
              <input type="number" className="input-field" value={editHeight} onChange={e => setEditHeight(e.target.value)} style={{ padding: '8px' }} />
            ) : (
              <div className="stat-display" style={{ fontSize: '26px' }}>{user.height || 175} cm</div>
            )}
          </div>
        </div>

        {/* BMI + PPM display (only in view mode) */}
        {!isEditing && (() => {
          const w = user.weight || 70;
          const h = user.height || 175;
          const bmi = w / ((h / 100) ** 2);
          const bmiRounded = Math.round(bmi * 10) / 10;
          const ppm = Math.round(10 * w + 6.25 * h - 5 * 25 + 5); // Mifflin-St Jeor (wiek 25)
          const tdee = Math.round(ppm * 1.55); // umiarkowana aktywność
          const bmiLabel = bmi < 18.5 ? t('dashboard.underweight') : bmi < 25 ? t('dashboard.normal') : bmi < 30 ? t('dashboard.overweight') : t('dashboard.obese');
          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(86px, 1fr))', gap: '8px', marginTop: '4px' }}>
              <div style={{ background: 'var(--surface-2)', borderRadius: '10px', padding: '10px 8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <div className="stat-display" style={{ fontSize: '22px', color: 'var(--text-primary)' }}>{bmiRounded}</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '1px' }}>{t('dashboard.bmiLabel', 'BMI')}</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{bmiLabel}</div>
              </div>
              <div style={{ background: 'var(--surface-2)', borderRadius: '10px', padding: '10px 8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <div className="stat-display" style={{ fontSize: '22px', color: 'var(--text-primary)' }}>{ppm}</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginBottom: '1px' }}>PPM (kcal)</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{t('dashboard.bmrRest')}</div>
              </div>
              <div style={{ background: 'var(--surface-2)', borderRadius: '10px', padding: '10px 8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <div className="stat-display" style={{ fontSize: '22px', color: 'var(--text-primary)' }}>{tdee}</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginBottom: '1px' }}>TDEE (kcal)</div>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{t('dashboard.tdeeActive')}</div>
              </div>
            </div>
          );
        })()}
      </section>
      )}

      {/* ——— WORKOUT HEATMAP ——— */}
      {!layout.hidden.includes('heatmap') && (
      <section className={sectionClass('heatmap')} style={{ padding: '20px', marginBottom: '20px', order: sectionOrder('heatmap') }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalendarDays size={19} color="var(--accent)" />
            <h3 style={{ fontSize: '16px', margin: 0 }}>{t('progress.heatmapTitle')}</h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('/progress')}
            style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: '11px', fontWeight: 600, padding: 0 }}
          >
            {t('progress.openProgress')} <ChevronRight size={14} />
          </button>
        </div>
        <WorkoutHeatmap history={workoutLogs} compact />
      </section>
      )}

      {/* ——— SETTINGS MODAL OVERLAY ——— */}
      <Modal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        label={t('dashboard.settingsTitle')}
        overlayStyle={{ alignItems: 'flex-start', padding: '70px 24px 24px' }}
        cardStyle={{ padding: '24px', width: '100%', maxWidth: '380px', position: 'relative' }}
      >
            <button
              onClick={() => setShowSettings(false)}
              aria-label={t('common.close')}
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>

            <h3 style={{ fontSize: '17px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Settings size={18} color="var(--accent-base)" /> {t('dashboard.settingsTitle')}
            </h3>

            <div>
              <span className="label" style={{ marginBottom: '8px' }}>{t('dashboard.selectLang')}</span>
              <div style={{ display: 'flex', gap: '10px' }}>
                {[
                  { id: 'pl', label: 'Polski' },
                  { id: 'en', label: 'English' }
                ].map(langItem => {
                  const isSelected = (user.language || 'pl') === langItem.id;
                  return (
                    <button
                      key={langItem.id}
                      onClick={() => {
                        updateProfile({ language: langItem.id });
                        toast({ text: langItem.id === 'pl' ? 'Zmieniono język!' : 'Language changed!', tone: 'success' });
                      }}
                      className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                      style={{
                        flex: 1,
                        padding: '8px 16px',
                        fontSize: '14px',
                        borderRadius: '8px',
                        border: isSelected ? 'none' : '1px solid var(--border-color)',
                      }}
                    >
                      {langItem.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
              <span className="label" style={{ marginBottom: '8px' }}>{t('legal.documents')}</span>
              <LegalLinks compact />
              <button
                type="button"
                className="btn btn-ghost"
                style={{ marginTop: '10px', padding: '6px 0', fontSize: '11px' }}
                onClick={() => { setShowSettings(false); openCookieSettings(); }}
              >
                {t('legal.manageCookies')}
              </button>
            </div>

            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
              <span className="label" style={{ marginBottom: '8px' }}>{t('dashboard.remindersTitle')}</span>
              <label className="settings-check">
                <input
                  type="checkbox"
                  checked={reminders.enabled}
                  onChange={event => {
                    if (event.target.checked && notifyPermission !== 'granted') {
                      void enableNotifications();
                    } else {
                      updateReminders({ enabled: event.target.checked });
                    }
                  }}
                />
                <span>{t('dashboard.remindersEnable')}</span>
              </label>
              <div className="settings-reminder-row">
                <label htmlFor="reminder-time">{t('dashboard.reminderTime')}</label>
                <input
                  id="reminder-time"
                  type="time"
                  value={reminders.time}
                  onChange={event => updateReminders({ time: event.target.value })}
                />
              </div>
              <label className="settings-check">
                <input
                  type="checkbox"
                  checked={reminders.rest}
                  onChange={event => updateReminders({ rest: event.target.checked })}
                />
                <span>{t('dashboard.reminderRest')}</span>
              </label>
              <p className="settings-note">
                {notificationSupported()
                  ? t('dashboard.remindersNote')
                  : t('dashboard.remindersUnsupported')}
              </p>
            </div>

            <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--border)' }}>
              <span className="label" style={{ marginBottom: '8px', color: 'var(--danger)' }}>{t('dashboard.dangerZone')}</span>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '12px' }}>
                {t('dashboard.deleteAccountDesc')}
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { setShowSettings(false); setShowDeleteConfirm(true); }}
                style={{ width: '100%', borderColor: 'rgba(239, 68, 68, 0.45)', color: 'var(--danger)' }}
              >
                {t('dashboard.deleteAccount')}
              </button>
            </div>
      </Modal>

      {/* ——— ACHIEVEMENTS ——— */}
      {!layout.hidden.includes('achievements') && (
      <section className={sectionClass('achievements')} style={{ padding: '20px', marginBottom: '20px', order: sectionOrder('achievements') }}>
        <div className="achv-head">
          <h3 style={{ fontSize: '17px', margin: 0 }}>{t('dashboard.achievements')}</h3>
          <span className="game-badge">
            <Award size={12} /> {(user.achievements || []).length}/{ACHIEVEMENTS.length}
          </span>
        </div>
        {(user.achievements || []).length > 0 ? (
          <div className="achv-list">
            {sortAchievements(Array.from(new Set(user.achievements || []))).map(id => {
              const achievement = getAchievement(id);
              const color = achievementRarityColor(achievement?.rarity ?? 'Common');
              const label = achievement?.label[lang === 'en' ? 'en' : 'pl'] ?? ACHIEVEMENT_LABELS[id]?.[lang === 'en' ? 'en' : 'pl'] ?? id;
              const title = achievement?.title ? achievement.title[lang === 'en' ? 'en' : 'pl'] : null;
              const isSelected = gamification.title === id;
              return (
                <div key={id} className={`achv-row${isSelected ? ' is-selected' : ''}`} style={{ borderColor: `${color}55` }}>
                  <span className="achv-dot" style={{ background: color }} aria-hidden="true" />
                  <div className="achv-copy">
                    <strong>{label}</strong>
                    <span>{achievement?.desc[lang === 'en' ? 'en' : 'pl'] ?? ''}</span>
                  </div>
                  {title && (
                    <button
                      type="button"
                      className={`achv-title-btn${isSelected ? ' is-active' : ''}`}
                      onClick={() => void setPlayerTitle(isSelected ? null : id)}
                      title={title}
                    >
                      {isSelected ? <Check size={12} /> : <Sparkles size={12} />}
                      {title}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '18px 8px', textAlign: 'center' }}>
            <Award size={26} color="var(--border-strong)" />
            <p style={{ fontSize: '12px', color: 'var(--text-2)', lineHeight: 1.5 }}>{t('dashboard.achievementsEmpty')}</p>
          </div>
        )}
      </section>
      )}

      {/* ——— EQUIPMENT ——— */}
      {!layout.hidden.includes('equipment') && (
      <section className="dashboard-full equipment-section" style={{ order: sectionOrder('equipment') }}>
        <div className="equipment-head">
          <div>
            <span className="eyebrow">{t('dashboard.combatEquip')}</span>
            <h3>{lang === 'pl' ? 'Twój zestaw bojowy' : 'Your combat loadout'}</h3>
            <p>{lang === 'pl' ? 'Zakładaj przedmioty, porównuj bonusy i buduj postać pod swój styl gry.' : 'Equip items, compare bonuses and build a character around your playstyle.'}</p>
          </div>
          <span className="equipment-bonus-badge" title={t('gamification.equipmentBonusHint')}>
            <Zap size={13} /> +{equipmentBonus.xpPercent}% EXP · {equipmentBonus.lootChancePercent}% {t('gamification.lootShort')}
          </span>
        </div>

        <div className="equipment-summary">
          <span><Package size={13} /> {equippedCount}/3 {lang === 'pl' ? 'sloty' : 'slots'}</span>
          <span><Zap size={13} /> +{equippedPower} {lang === 'pl' ? 'pkt. bonusu' : 'bonus pts'}</span>
          <span><Award size={13} /> {equippedCount > 0 ? t(`dashboard.rarity.${bestRarity}`) : (lang === 'pl' ? 'Brak rangi' : 'No rarity')}</span>
          <span><Coins size={13} /> {(user.coins || 0).toLocaleString()}</span>
        </div>

        <div className="equipment-loadout">
          {(['weapon', 'armor', 'accessory'] as const).map(slot => {
            const item = equipped[slot];
            const SlotIcon = SLOT_ICONS[slot];
            const color = item ? getRarityColor(item.rarity) : 'var(--border-strong)';
            return (
              <article
                key={slot}
                className={`equipment-slot${item ? ' is-filled' : ''}`}
                style={{ '--item-color': color } as CSSProperties}
              >
                <div className="equipment-slot-head">
                  <span className="equipment-slot-icon"><SlotIcon size={18} /></span>
                  <span className="equipment-slot-label">{t('dashboard.slots.' + slot)}</span>
                  {item && <span className="equipment-rarity">{t('dashboard.rarity.' + item.rarity)}</span>}
                </div>
                {item ? (
                  <>
                    <strong className="equipment-slot-name">{translateItemName(item.name, lang)}</strong>
                    <span className="equipment-slot-stat">+{item.statBoost.value} {t('dashboard.itemStats.' + item.statBoost.stat)}</span>
                    <button type="button" className="equipment-remove" onClick={() => setUnequipConfirm(slot)}>
                      {t('dashboard.unequip')}
                    </button>
                  </>
                ) : (
                  <div className="equipment-empty">
                    <Package size={24} />
                    <strong>{t('dashboard.emptySlot')}</strong>
                    <span>{lang === 'pl' ? 'Wybierz przedmiot z plecaka' : 'Choose an item from the backpack'}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="card equipment-backpack">
          <div className="equipment-backpack-head">
            <div>
              <span className="eyebrow">{t('dashboard.backpack')}</span>
              <h4>{inventory.length} {t('dashboard.itemsCount')}</h4>
            </div>
            <div className="backpack-filters" role="group" aria-label={lang === 'pl' ? 'Filtr plecaka' : 'Backpack filter'}>
              {([
                ['all', lang === 'pl' ? 'Wszystko' : 'All'],
                ['weapon', lang === 'pl' ? 'Broń' : 'Weapon'],
                ['armor', lang === 'pl' ? 'Pancerz' : 'Armor'],
                ['accessory', lang === 'pl' ? 'Akcesoria' : 'Accessories'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`backpack-filter${inventoryFilter === value ? ' is-active' : ''}`}
                  onClick={() => setInventoryFilter(value)}
                  aria-pressed={inventoryFilter === value}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredInventory.length > 0 ? (
            <div className="backpack-grid">
              {filteredInventory.map(item => {
                const ItemIcon = SLOT_ICONS[item.type];
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="backpack-item"
                    onClick={() => {
                      equipItem(item.id, item.type);
                      toast({ text: t('dashboard.itemEquippedToast').replace('{name}', translateItemName(item.name, lang)), tone: 'success' });
                    }}
                    style={{ '--item-color': getRarityColor(item.rarity) } as CSSProperties}
                    aria-label={`${translateItemName(item.name, lang)}, ${t('dashboard.rarity.' + item.rarity)}, ${lang === 'pl' ? 'Załóż' : 'Equip'}`}
                  >
                    <span className="backpack-item-icon"><ItemIcon size={18} /></span>
                    <span className="backpack-item-copy">
                      <em>{t('dashboard.rarity.' + item.rarity)}</em>
                      <strong>{translateItemName(item.name, lang)}</strong>
                      <small>+{item.statBoost.value} {t('dashboard.itemStats.' + item.statBoost.stat)}</small>
                    </span>
                    <span className="backpack-equip">
                      {lang === 'pl' ? 'Załóż' : 'Equip'} <ChevronRight size={13} />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="backpack-empty">
              <Package size={28} />
              <strong>{inventory.length === 0
                ? (lang === 'pl' ? 'Plecak jest pusty' : 'Your backpack is empty')
                : (lang === 'pl' ? 'Brak przedmiotów w tej kategorii' : 'No items in this category')}</strong>
              <span>{inventory.length === 0
                ? (lang === 'pl' ? 'Otwórz skrzynię poniżej, aby zdobyć pierwszy ekwipunek.' : 'Open a chest below to get your first item.')
                : (lang === 'pl' ? 'Zmień filtr, aby zobaczyć pozostałe przedmioty.' : 'Change the filter to see the rest of your items.')}</span>
            </div>
          )}
        </div>

        <div className="card equipment-shop">
          <div className="equipment-shop-head">
            <div>
              <span className="eyebrow">{t('dashboard.shop')}</span>
              <h4><ShoppingBag size={16} /> {lang === 'pl' ? 'Skrzynie bojowe' : 'Combat chests'}</h4>
              <p>{t('dashboard.shopDesc')}</p>
            </div>
          </div>
          <div className="chest-grid">
            {([
              ['basic', 'dashboard.chestBiedak', 50, lang === 'pl' ? 'Szansa na Common lub Rare' : 'Chance for Common or Rare'],
              ['gladiator', 'dashboard.chestGladiator', 200, lang === 'pl' ? 'Gwarancja Rare lub lepszy' : 'Guaranteed Rare or better'],
              ['mythic', 'dashboard.chestMythic', 1000, lang === 'pl' ? 'Szansa na Legendary' : 'Chance for Legendary'],
            ] as const).map(([type, nameKey, cost, desc]) => (
              <button key={type} type="button" className="chest-card" onClick={() => void handleBuyBox(type)}>
                <span className="chest-icon"><Gift size={20} /></span>
                <strong>{t(nameKey)}</strong>
                <small>{desc}</small>
                <span className="chest-card-foot">
                  <span><Coins size={12} /> {cost}</span>
                  <em>{lang === 'pl' ? 'Otwórz' : 'Open'} <ChevronRight size={12} /></em>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ——— MUSCLE STATS ——— */}
      {!layout.hidden.includes('muscles') && (
      <section className="dashboard-full" style={{ order: sectionOrder('muscles') }}>
        <h3 style={{ fontSize: '17px', marginBottom: '14px' }}>{t('dashboard.muscleStats')}</h3>
        <div className="muscle-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
          {['Chest', 'Back', 'Legs', 'Arms', 'Core', 'Shoulders'].map((muscle) => {
            const stat = user.muscleStats[muscle];
            const mNextExp = stat.level >= 1000 ? 1 : EXP_TO_NEXT_LEVEL(stat.level);
            const mPercent = stat.level >= 1000 ? 100 : Math.min(100, Math.round((stat.exp / mNextExp) * 100));

            return (
              <div key={muscle} className="card" style={{ padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '2px 8px', marginBottom: '2px' }}>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{t('dashboard.' + muscle.toLowerCase())}</p>
                  <span className="stat-display" style={{ fontSize: '14px', color: 'var(--accent-base)', whiteSpace: 'nowrap' }}>
                    {stat.level >= 1000 ? 'MAX' : `${t('dashboard.level')} ${stat.level} (${mPercent}%)`}
                  </span>
                </div>
                <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Crosshair size={10} /> {t('dashboard.muscleDesc.' + muscle)}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                  <div style={{ flex: 1, height: '6px', background: 'var(--surface-hover)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${mPercent}%`, height: '100%', background: 'var(--accent)' }} />
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', fontWeight: 'bold' }}>
                    {stat.level >= 1000 ? 'MAX' : `${stat.exp}/${mNextExp}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* ——— DASHBOARD PERSONALIZATION ——— */}
      <Modal
        open={showCustomize}
        onClose={() => setShowCustomize(false)}
        label={t('dashboard.personalization')}
        cardStyle={{ padding: '22px', width: '100%', maxWidth: '440px' }}
      >
        <div className="layout-editor-head">
          <div>
            <h3 style={{ fontSize: '17px', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <SlidersHorizontal size={18} color="var(--accent-base)" /> {t('dashboard.personalization')}
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-2)', lineHeight: 1.5 }}>{t('dashboard.personalizationDesc')}</p>
          </div>
          <button type="button" className="layout-editor-close" onClick={() => setShowCustomize(false)} aria-label={t('common.close')}>
            <X size={18} />
          </button>
        </div>

        <div className="layout-presets" role="group" aria-label={t('dashboard.presets')}>
          <span className="layout-presets-label">{t('dashboard.presets')}</span>
          {LAYOUT_PRESETS.map(preset => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                type="button"
                className="layout-preset"
                onClick={() => void saveDashboardLayout({ ...layout, hidden: preset.hidden })}
              >
                <Icon size={14} /> {t(preset.labelKey)}
              </button>
            );
          })}
        </div>

        <ul className="layout-list">
          {layout.order.map((id, index) => {
            const isHidden = layout.hidden.includes(id);
            return (
              <li key={id} className={`layout-row${isHidden ? ' is-hidden' : ''}`}>
                <GripVertical size={16} className="layout-row-grip" aria-hidden="true" />
                <span className="layout-row-label">{t(SECTION_LABELS[id])}</span>
                <div className="layout-row-actions">
                  <button
                    type="button"
                    onClick={() => void saveDashboardLayout(moveSection(layout, id, -1))}
                    disabled={index === 0}
                    aria-label={t('dashboard.moveUp')}
                    title={t('dashboard.moveUp')}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveDashboardLayout(moveSection(layout, id, 1))}
                    disabled={index === layout.order.length - 1}
                    aria-label={t('dashboard.moveDown')}
                    title={t('dashboard.moveDown')}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    className={isHidden ? undefined : 'is-on'}
                    onClick={() => handleToggleSection(id)}
                    aria-label={isHidden ? t('dashboard.showSection') : t('dashboard.hideSection')}
                    title={isHidden ? t('dashboard.showSection') : t('dashboard.hideSection')}
                  >
                    {isHidden ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="layout-editor-footer">
          <button type="button" className="btn btn-secondary" onClick={() => void saveDashboardLayout(DEFAULT_DASHBOARD_LAYOUT)}>
            <RotateCcw size={14} /> {t('dashboard.resetLayout')}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowCustomize(false)}>
            {t('dashboard.layoutDone')}
          </button>
        </div>
      </Modal>

    </div>
    <Navigation />
    {showOnboarding && (
      <Onboarding required={onboardingRequired} onClose={handleOnboardingClose} />
    )}
    </>
  );
};
