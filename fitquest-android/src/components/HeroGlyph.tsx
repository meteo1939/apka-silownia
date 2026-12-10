import { Crown, Ghost, Shield, Skull, Star, Sword, Zap } from 'lucide-react';

interface HeroGlyphProps {
  iconId: string | null | undefined;
  size: number;
  color: string;
}

export const HeroGlyph = ({ iconId, size, color }: HeroGlyphProps) => {
  switch (iconId) {
    case 'Sword':
      return <Sword size={size} color={color} />;
    case 'Crown':
      return <Crown size={size} color={color} />;
    case 'Zap':
      return <Zap size={size} color={color} />;
    case 'Ghost':
      return <Ghost size={size} color={color} />;
    case 'Star':
      return <Star size={size} color={color} />;
    case 'Skull':
      return <Skull size={size} color={color} />;
    default:
      return <Shield size={size} color={color} />;
  }
};
