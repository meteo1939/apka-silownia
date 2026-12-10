import { describe, expect, it } from 'vitest';
import { getHeroColor, HERO_COLORS, HERO_ICONS } from './heroAppearance';

describe('heroAppearance', () => {
  it('maps avatar colour ids to stable values', () => {
    expect(getHeroColor('silver')).toBe('#cccccc');
    expect(getHeroColor('graphite')).toBe('#5a5a5a');
    expect(getHeroColor(undefined)).toBe(HERO_COLORS[0].value);
    expect(getHeroColor('unknown')).toBe(HERO_COLORS[0].value);
  });

  it('exposes the full avatar icon set', () => {
    expect(Object.keys(HERO_ICONS)).toEqual(
      expect.arrayContaining(['Shield', 'Sword', 'Crown', 'Zap', 'Ghost', 'Star', 'Skull']),
    );
  });
});
