import {
  Crown,
  Ghost,
  Shield,
  Skull,
  Star,
  Sword,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const HERO_ICONS: Record<string, LucideIcon> = {
  Shield,
  Sword,
  Crown,
  Zap,
  Ghost,
  Star,
  Skull,
};

export const HERO_COLORS = [
  { id: 'magma', value: '#9aa3ad', label: 'Stal' },
  { id: 'silver', value: '#cccccc', label: 'Srebro' },
  { id: 'white', value: '#ffffff', label: 'Biel' },
  { id: 'graphite', value: '#5a5a5a', label: 'Grafit' },
] as const;

export const getHeroColor = (id: string | null | undefined): string =>
  HERO_COLORS.find(color => color.id === (id ?? 'magma'))?.value ?? HERO_COLORS[0].value;
