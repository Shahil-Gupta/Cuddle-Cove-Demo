import {
  FONT_OPTIONS,
  PICKER_FONT_OPTIONS,
  combineWeights,
  getFontCssFamily,
  getFontFamily,
  getFontStyleObject,
  normalizeFontWeight,
  weightToNumeric,
} from '../src/constants/fonts';
import {
  getCustomTextStyle,
  hexToHsv,
  hsvToHex,
  isValidHexColor,
  resolveColorHex,
} from '../src/constants/textStyles';

describe('Typography Registry (fonts.ts)', () => {
  it('exposes Old English, Poppins, Nunito, and existing bundled fonts in PICKER_FONT_OPTIONS', () => {
    const keys = PICKER_FONT_OPTIONS.map((f) => f.key);
    expect(keys).toContain('default');
    expect(keys).toContain('poppins');
    expect(keys).toContain('nunito');
    expect(keys).toContain('oldEnglish');
    expect(keys).toContain('modern');
    expect(keys).toContain('elegant');
    expect(keys).toContain('luxury');
    expect(keys).toContain('romantic');
    expect(keys).toContain('signature');
    expect(keys).not.toContain('condensed');
    expect(keys).not.toContain('papyrus');
    expect(FONT_OPTIONS.length).toBeGreaterThanOrEqual(PICKER_FONT_OPTIONS.length);
  });

  it('resolves multi-weight TTF files cleanly and resets fontWeight to normal for Android', () => {
    expect(getFontFamily('poppins', 'normal')).toBe('Poppins-Regular');
    expect(getFontFamily('poppins', '500')).toBe('Poppins-Medium');
    expect(getFontFamily('poppins', '600')).toBe('Poppins-SemiBold');
    expect(getFontFamily('poppins', 'bold')).toBe('Poppins-Bold');

    expect(getFontFamily('nunito', '500')).toBe('Nunito-Medium');
    expect(getFontFamily('nunito', '800')).toBe('Nunito-Bold');

    expect(getFontFamily('oldEnglish', 'normal')).toBe('UnifrakturMaguntia-Regular');
    expect(getFontFamily('oldEnglish', 'bold')).toBe('UnifrakturCook-Bold');

    expect(getFontStyleObject('oldEnglish', 'bold')).toEqual({
      fontFamily: 'UnifrakturCook-Bold',
      fontWeight: 'normal',
      fontStyle: 'normal',
    });
  });

  it('preserves fontWeight on system/default fonts and shifts hierarchy cleanly', () => {
    expect(getFontStyleObject('default', 'normal')).toEqual({});
    expect(getFontStyleObject('default', 'bold')).toEqual({ fontWeight: '700' });

    expect(weightToNumeric('semibold')).toBe(600);
    expect(normalizeFontWeight('bold')).toBe('700');
    expect(combineWeights('normal', 'normal')).toBe('normal');
    expect(combineWeights('normal', '500')).toBe('500');
    expect(combineWeights('bold', '500')).toBe('700');
    expect(combineWeights('normal', 'bold')).toBe('700');
    expect(combineWeights('bold', 'bold')).toBe('800');
    expect(combineWeights('normal', '800')).toBe('800');
    expect(combineWeights('700', '800')).toBe('900');
  });

  it('provides CSS font fallbacks for PDF export including Old English and Poppins', () => {
    expect(getFontCssFamily('oldEnglish')).toContain('Unifraktur');
    expect(getFontCssFamily('poppins')).toContain('Poppins');
    expect(getFontCssFamily('nunito')).toContain('Nunito');
    expect(getFontCssFamily('default')).toBeUndefined();
  });
});

describe('Color & Text Styles (textStyles.ts)', () => {
  it('validates and resolves both preset keys and custom hex strings', () => {
    expect(isValidHexColor('#BE185D')).toBe(true);
    expect(isValidHexColor('#abc')).toBe(true);
    expect(isValidHexColor('rosePink')).toBe(false);

    expect(resolveColorHex('default')).toBeUndefined();
    expect(resolveColorHex('rosePink')).toBe('#E75480');
    expect(resolveColorHex('#7C3AED')).toBe('#7C3AED');
    expect(resolveColorHex('rosePink', '#112233')).toBe('#112233');
  });

  it('builds TextStyle using bundled TTF weight swapping and glow shadow', () => {
    const style = getCustomTextStyle({
      fontKey: 'poppins',
      fontWeight: 'bold',
      fontSize: 18,
      colorKey: '#E11D48',
      effectKey: 'glow',
    });
    expect(style).toEqual({
      fontFamily: 'Poppins-Bold',
      fontWeight: 'normal',
      fontStyle: 'normal',
      fontSize: 18,
      color: '#E11D48',
      textShadowColor: '#E11D48',
      textShadowOffset: { width: 0, height: 0 },
      textShadowRadius: 8,
    });
  });

  it('converts HSV <-> Hex cleanly for the smooth custom color slider', () => {
    const red = hsvToHex(0, 1, 1);
    expect(red).toBe('#FF0000');
    const hsv = hexToHsv('#7C3AED');
    const roundTrip = hsvToHex(hsv.h, hsv.s, hsv.v);
    expect(isValidHexColor(roundTrip)).toBe(true);
  });
});
