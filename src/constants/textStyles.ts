import { TextStyle } from 'react-native';
import { FontStyleKey, getFontStyleObject } from './fonts';

export type ColorStyleKey =
  | 'default'
  | 'rosePink'
  | 'lavenderDream'
  | 'mintGreen'
  | 'peachGold'
  | 'midnightGold'
  | string;
export type TextEffectKey = 'none' | 'solid' | 'glow' | 'gradient';
export type GradientPresetKey = 'pinkPurple' | 'peachPink' | 'blueLavender' | 'sunsetGold' | 'auroraMint' | string;

export interface ColorOption {
  key: ColorStyleKey;
  label: string;
  hex: string;
}

export interface GradientOption {
  key: GradientPresetKey;
  label: string;
  colors: [string, string];
}

export const COLOR_OPTIONS: ColorOption[] = [
  { key: 'rosePink', label: 'Rose Pink', hex: '#E75480' },
  { key: 'lavenderDream', label: 'Lavender Dream', hex: '#9563E9' },
  { key: 'mintGreen', label: 'Mint Green', hex: '#278C78' },
  { key: 'peachGold', label: 'Peach Gold', hex: '#D98235' },
  { key: 'midnightGold', label: 'Midnight Gold', hex: '#F3C969' },
];

export interface CuratedColorSwatch {
  hex: string;
  label: string;
  group: 'Romantic' | 'Jewel' | 'Warm' | 'Ink';
}

export const CURATED_COLOR_SWATCHES: CuratedColorSwatch[] = [
  // Romantic pinks & reds
  { hex: '#E75480', label: 'Rose Pink', group: 'Romantic' },
  { hex: '#BE185D', label: 'Deep Berry', group: 'Romantic' },
  { hex: '#E11D48', label: 'Crimson Rose', group: 'Romantic' },
  { hex: '#F43F5E', label: 'Coral Blush', group: 'Romantic' },
  { hex: '#EC4899', label: 'Hot Pink', group: 'Romantic' },
  { hex: '#FB7185', label: 'Soft Petal', group: 'Romantic' },

  // Jewel purples, blues & teals
  { hex: '#9563E9', label: 'Lavender', group: 'Jewel' },
  { hex: '#7C3AED', label: 'Royal Violet', group: 'Jewel' },
  { hex: '#5B21B6', label: 'Plum Night', group: 'Jewel' },
  { hex: '#2563EB', label: 'Sapphire', group: 'Jewel' },
  { hex: '#0284C7', label: 'Sky Blue', group: 'Jewel' },
  { hex: '#0D9488', label: 'Ocean Teal', group: 'Jewel' },
  { hex: '#278C78', label: 'Mint Green', group: 'Jewel' },
  { hex: '#059669', label: 'Emerald', group: 'Jewel' },

  // Warm golds, sunsets & chocolates
  { hex: '#D98235', label: 'Peach Gold', group: 'Warm' },
  { hex: '#F3C969', label: 'Midnight Gold', group: 'Warm' },
  { hex: '#EA580C', label: 'Sunset Amber', group: 'Warm' },
  { hex: '#D97706', label: 'Honey', group: 'Warm' },
  { hex: '#B45309', label: 'Cinnamon', group: 'Warm' },
  { hex: '#854D0E', label: 'Vintage Sepia', group: 'Warm' },

  // Ink & neutral tones
  { hex: '#1E293B', label: 'Midnight Slate', group: 'Ink' },
  { hex: '#111827', label: 'Obsidian Ink', group: 'Ink' },
  { hex: '#475569', label: 'Charcoal', group: 'Ink' },
  { hex: '#F8FAFC', label: 'Moonlight White', group: 'Ink' },
];

export const GRADIENT_OPTIONS: GradientOption[] = [
  { key: 'pinkPurple', label: 'Pink → Purple', colors: ['#f582ab', '#a1258f'] },
  { key: 'peachPink', label: 'Peach → Pink', colors: ['#f97316', '#ec4899'] },
  { key: 'blueLavender', label: 'Blue → Lavender', colors: ['#3b82f6', '#8b5cf6'] },
  { key: 'sunsetGold', label: 'Gold → Rose', colors: ['#f59e0b', '#e11d48'] },
  { key: 'auroraMint', label: 'Mint → Sky', colors: ['#10b981', '#0ea5e9'] },
];

export const isValidHexColor = (val?: string | null): boolean =>
  typeof val === 'string' && /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(val.trim());

export const resolveColorHex = (colorKey?: ColorStyleKey | string, customHex?: string): string | undefined => {
  if (customHex && isValidHexColor(customHex)) return customHex;
  if (!colorKey || colorKey === 'default') return undefined;
  if (isValidHexColor(colorKey)) return colorKey;
  const match = COLOR_OPTIONS.find((c) => c.key === colorKey);
  if (match) return match.hex;
  return undefined;
};

export interface CustomTextStyleProps {
  fontKey?: FontStyleKey | string;
  fontWeight?: TextStyle['fontWeight'] | string;
  fontSize?: number;
  colorKey?: ColorStyleKey | string;
  effectKey?: TextEffectKey | string;
  gradientKey?: GradientPresetKey | string;
  customHex?: string;
}

export const getCustomTextStyle = ({
  fontKey,
  fontWeight,
  fontSize,
  colorKey,
  effectKey,
  customHex,
}: CustomTextStyleProps): TextStyle => {
  const style: TextStyle = {
    ...getFontStyleObject(fontKey, fontWeight),
  };

  if (typeof fontSize === 'number' && fontSize > 0) {
    style.fontSize = fontSize;
  }

  const selectedColor = resolveColorHex(colorKey, customHex);
  if (selectedColor) {
    style.color = selectedColor;
  }

  if (effectKey === 'glow' && selectedColor) {
    style.textShadowColor = selectedColor;
    style.textShadowOffset = { width: 0, height: 0 };
    style.textShadowRadius = 8;
  }

  return style;
};

export const getGradientColors = (gradientKey?: string): [string, string] => {
  const match = GRADIENT_OPTIONS.find((g) => g.key === gradientKey);
  return match ? match.colors : ['#f582ab', '#a1258f'];
};

// HSV (0..360, 0..1, 0..1) <-> #RRGGBB helpers for the smooth custom color slider
export const hsvToHex = (h: number, s: number, v: number): string => {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, s));
  const val = Math.max(0, Math.min(1, v));
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
};

export const hexToHsv = (hex: string): { h: number; s: number; v: number } => {
  if (!isValidHexColor(hex)) return { h: 340, s: 0.65, v: 0.9 };
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
};
