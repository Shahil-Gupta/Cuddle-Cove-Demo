import { Platform, TextStyle } from 'react-native';

export type FontStyleKey =
  | 'default'
  | 'poppins'
  | 'nunito'
  | 'modern'
  | 'elegant'
  | 'luxury'
  | 'romantic'
  | 'signature'
  | 'oldEnglish'
  | 'cursive'
  | 'serif'
  | 'monospace'
  | 'condensed'
  | 'papyrus';

export type WeightLevelKey = 'normal' | '500' | 'bold' | '800';

export interface FontWeightFiles {
  regular: string;
  medium?: string;
  semiBold?: string;
  bold: string;
}

export interface FontOption {
  key: FontStyleKey;
  label: string;
  category: 'System' | 'Clean' | 'Editorial' | 'Script' | 'Gothic';
  useCase: string;
  fontFamily: string;
  sampleWord: string;
  weightFiles?: FontWeightFiles;
  systemFamily?: string;
  systemItalic?: boolean;
  fontSizeAdjustment?: number;
  showInDefaultPicker?: boolean;
}

const SYSTEM_DEFAULT_FAMILY = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'sans-serif',
}) as string;

const SYSTEM_CURSIVE_FAMILY = Platform.select({
  ios: 'Snell Roundhand',
  android: 'cursive',
  default: 'serif',
}) as string;

const SYSTEM_SERIF_FAMILY = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
}) as string;

const SYSTEM_MONO_FAMILY = Platform.select({
  ios: 'Courier New',
  android: 'monospace',
  default: 'monospace',
}) as string;

const SYSTEM_CONDENSED_FAMILY = Platform.select({
  ios: 'Impact',
  android: 'sans-serif-condensed',
  default: 'sans-serif',
}) as string;

const SYSTEM_PAPYRUS_FAMILY = Platform.select({
  ios: 'Papyrus',
  android: 'fantasy',
  default: 'serif',
}) as string;

export const FONT_OPTIONS: FontOption[] = [
  {
    key: 'default',
    label: 'Default',
    category: 'System',
    useCase: 'Standard System Font',
    fontFamily: SYSTEM_DEFAULT_FAMILY,
    sampleWord: 'Aa Bb Cc',
    showInDefaultPicker: true,
  },
  {
    key: 'poppins',
    label: 'Poppins',
    category: 'Clean',
    useCase: 'Crisp Modern Everyday UI',
    fontFamily: 'Poppins-Regular',
    sampleWord: 'My Love 💕',
    weightFiles: {
      regular: 'Poppins-Regular',
      medium: 'Poppins-Medium',
      semiBold: 'Poppins-SemiBold',
      bold: 'Poppins-Bold',
    },
    showInDefaultPicker: true,
  },
  {
    key: 'nunito',
    label: 'Nunito',
    category: 'Clean',
    useCase: 'Soft & Cozy Rounded UI',
    fontFamily: 'Nunito-Regular',
    sampleWord: 'Sweet Cozy',
    weightFiles: {
      regular: 'Nunito-Regular',
      medium: 'Nunito-Medium',
      semiBold: 'Nunito-SemiBold',
      bold: 'Nunito-Bold',
    },
    showInDefaultPicker: true,
  },
  {
    key: 'modern',
    label: 'Outfit',
    category: 'Clean',
    useCase: 'Clean Geometric Style',
    fontFamily: 'Outfit-Regular',
    sampleWord: 'Everyday',
    weightFiles: {
      regular: 'Outfit-Regular',
      bold: 'Outfit-Bold',
    },
    showInDefaultPicker: true,
  },
  {
    key: 'elegant',
    label: 'Playfair',
    category: 'Editorial',
    useCase: 'Profile & Story Titles',
    fontFamily: 'PlayfairDisplay-Regular',
    sampleWord: 'Forever Us',
    weightFiles: {
      regular: 'PlayfairDisplay-Regular',
      bold: 'PlayfairDisplay-Bold',
    },
    showInDefaultPicker: true,
  },
  {
    key: 'luxury',
    label: 'Cormorant',
    category: 'Editorial',
    useCase: 'Luxury & Anniversary',
    fontFamily: 'CormorantGaramond-Regular',
    sampleWord: 'Cherished',
    weightFiles: {
      regular: 'CormorantGaramond-Regular',
      bold: 'CormorantGaramond-Bold',
    },
    fontSizeAdjustment: 1,
    showInDefaultPicker: true,
  },
  {
    key: 'romantic',
    label: 'Romantic',
    category: 'Script',
    useCase: "Partner's Name & Letters",
    fontFamily: 'DancingScript-Regular',
    sampleWord: 'Only You',
    weightFiles: {
      regular: 'DancingScript-Regular',
      bold: 'DancingScript-Bold',
    },
    fontSizeAdjustment: 2,
    showInDefaultPicker: true,
  },
  {
    key: 'signature',
    label: 'Signature',
    category: 'Script',
    useCase: 'Handwritten Sign-off',
    fontFamily: 'Satisfy-Regular',
    sampleWord: 'With Love',
    weightFiles: {
      regular: 'Satisfy-Regular',
      bold: 'Satisfy-Bold',
    },
    fontSizeAdjustment: 2,
    showInDefaultPicker: true,
  },
  {
    key: 'oldEnglish',
    label: 'Old English',
    category: 'Gothic',
    useCase: 'Engraved Blackletter Title',
    fontFamily: 'UnifrakturMaguntia-Regular',
    sampleWord: 'My Dearest',
    weightFiles: {
      regular: 'UnifrakturMaguntia-Regular',
      bold: 'UnifrakturCook-Bold',
    },
    fontSizeAdjustment: 2,
    showInDefaultPicker: true,
  },
  {
    key: 'cursive',
    label: 'Cursive',
    category: 'Script',
    useCase: 'Classic Italic Script',
    fontFamily: SYSTEM_CURSIVE_FAMILY,
    systemFamily: SYSTEM_CURSIVE_FAMILY,
    systemItalic: true,
    sampleWord: 'Lovely',
    showInDefaultPicker: true,
  },
  {
    key: 'serif',
    label: 'Serif',
    category: 'Editorial',
    useCase: 'Classic Book Serif',
    fontFamily: SYSTEM_SERIF_FAMILY,
    systemFamily: SYSTEM_SERIF_FAMILY,
    sampleWord: 'Chapter One',
    showInDefaultPicker: true,
  },
  {
    key: 'monospace',
    label: 'Typewriter',
    category: 'System',
    useCase: 'Notes & Dates',
    fontFamily: SYSTEM_MONO_FAMILY,
    systemFamily: SYSTEM_MONO_FAMILY,
    sampleWord: 'Love.txt',
    showInDefaultPicker: true,
  },
  {
    key: 'condensed',
    label: 'Condensed',
    category: 'System',
    useCase: 'Compact Display',
    fontFamily: SYSTEM_CONDENSED_FAMILY,
    systemFamily: SYSTEM_CONDENSED_FAMILY,
    sampleWord: 'BOLD LOVE',
    showInDefaultPicker: false,
  },
  {
    key: 'papyrus',
    label: 'Fantasy',
    category: 'Editorial',
    useCase: 'Mythic Decorative',
    fontFamily: SYSTEM_PAPYRUS_FAMILY,
    systemFamily: SYSTEM_PAPYRUS_FAMILY,
    sampleWord: 'Timeless',
    showInDefaultPicker: false,
  },
];

export const PICKER_FONT_OPTIONS = FONT_OPTIONS.filter((f) => f.showInDefaultPicker !== false);

export const APP_WEIGHT_OPTIONS: Array<{
  key: WeightLevelKey;
  label: string;
  shortLabel: string;
}> = [
  { key: 'normal', label: 'Regular', shortLabel: 'Regular' },
  { key: '500', label: 'Medium', shortLabel: 'Medium' },
  { key: 'bold', label: 'Bold', shortLabel: 'Bold' },
  { key: '800', label: 'Heavy', shortLabel: 'Heavy' },
];

export const weightToNumeric = (weight?: TextStyle['fontWeight'] | string | number | null): number => {
  if (weight == null) return 400;
  if (typeof weight === 'number') return weight;
  switch (String(weight).toLowerCase()) {
    case '100':
    case 'ultralight':
      return 100;
    case '200':
    case 'thin':
      return 200;
    case '300':
    case 'light':
      return 300;
    case '400':
    case 'normal':
    case 'regular':
      return 400;
    case '500':
    case 'medium':
      return 500;
    case '600':
    case 'semibold':
      return 600;
    case '700':
    case 'bold':
      return 700;
    case '800':
    case 'heavy':
      return 800;
    case '900':
    case 'black':
      return 900;
    default:
      return 400;
  }
};

export const normalizeFontWeight = (
  weight?: TextStyle['fontWeight'] | string | number | null
): TextStyle['fontWeight'] => {
  const num = weightToNumeric(weight);
  if (num >= 800) return '800';
  if (num >= 700) return '700';
  if (num >= 600) return '600';
  if (num >= 500) return '500';
  return 'normal';
};

/**
 * Shifts a local text weight when a global weight preference is active,
 * preserving visual hierarchy (headings remain heavier than body copy).
 */
export const combineWeights = (
  localWeight?: TextStyle['fontWeight'] | string | number | null,
  globalWeight: WeightLevelKey = 'normal'
): TextStyle['fontWeight'] => {
  const base = weightToNumeric(localWeight);
  if (globalWeight === 'normal') return normalizeFontWeight(base);
  if (globalWeight === '500') {
    if (base < 500) return '500';
    if (base === 500) return '600';
    return normalizeFontWeight(base);
  }
  if (globalWeight === 'bold') {
    if (base <= 500) return '700';
    if (base <= 700) return '800';
    return '900';
  }
  if (globalWeight === '800') {
    if (base <= 600) return '800';
    return '900';
  }
  return normalizeFontWeight(base);
};

export const findFontOption = (key?: FontStyleKey | string | null): FontOption | undefined => {
  if (!key || key === 'default') return undefined;
  return FONT_OPTIONS.find((f) => f.key === key);
};

/**
 * Resolves a font key + desired weight into the exact bundled TTF font name (when custom)
 * or system family string. Backwards-compatible with 1-arg calls.
 */
export const getFontFamily = (
  key?: FontStyleKey | string | null,
  weight?: TextStyle['fontWeight'] | string | number | null
): string | undefined => {
  const match = findFontOption(key);
  if (!match) return undefined;

  if (match.weightFiles) {
    const num = weightToNumeric(weight);
    if (num >= 650) return match.weightFiles.bold;
    if (num >= 575 && match.weightFiles.semiBold) return match.weightFiles.semiBold;
    if (num >= 475 && match.weightFiles.medium) return match.weightFiles.medium;
    return match.weightFiles.regular;
  }

  return match.systemFamily;
};

/**
 * Returns a complete React Native TextStyle for a font key + weight.
 * Bundled custom TTFs always reset `fontWeight: 'normal'` and `fontStyle: 'normal'`
 * so Android loads the real weight glyph file instead of rejecting or faking bold.
 */
export const getFontStyleObject = (
  key?: FontStyleKey | string | null,
  weight?: TextStyle['fontWeight'] | string | number | null
): TextStyle => {
  const match = findFontOption(key);
  const resolvedWeight = normalizeFontWeight(weight);

  if (!match) {
    return weight && weight !== 'normal' ? { fontWeight: resolvedWeight } : {};
  }

  if (match.weightFiles) {
    const fontFamily = getFontFamily(key, weight);
    return {
      fontFamily,
      fontWeight: 'normal',
      fontStyle: 'normal',
    };
  }

  const style: TextStyle = {
    fontFamily: match.systemFamily,
  };
  if (match.systemItalic) {
    style.fontStyle = 'italic';
  }
  if (weight) {
    style.fontWeight = resolvedWeight;
  }
  return style;
};

export const getFontCssFamily = (key?: FontStyleKey | string | null): string | undefined => {
  switch (key) {
    case 'poppins':
      return `'Poppins', sans-serif`;
    case 'nunito':
      return `'Nunito', sans-serif`;
    case 'modern':
      return `'Outfit', sans-serif`;
    case 'elegant':
      return `'Playfair Display', serif`;
    case 'luxury':
      return `'Cormorant Garamond', serif`;
    case 'romantic':
    case 'cursive':
      return `'Dancing Script', cursive, sans-serif`;
    case 'signature':
      return `'Satisfy', cursive, sans-serif`;
    case 'oldEnglish':
      return `'UnifrakturMaguntia', 'UnifrakturCook', serif`;
    case 'serif':
      return `'Georgia', serif`;
    case 'monospace':
      return `'Courier New', monospace`;
    case 'condensed':
      return `'Impact', 'Arial Narrow', sans-serif`;
    case 'papyrus':
      return `'Great Vibes', 'Dancing Script', fantasy, cursive`;
    default:
      return undefined;
  }
};
