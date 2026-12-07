import {
  applySpanStyle,
  sanitizeSpansForTextLength,
  convertSpansToHtml,
  adjustSpansForTextChange,
  fillSpanGaps,
  StyledSpan,
} from '../src/utils/richText';

describe('Rich Text Engine (richText.ts)', () => {
  describe('applySpanStyle', () => {
    it('applies a new span when existing spans array is empty', () => {
      const newSpan: StyledSpan = { start: 0, end: 5, color: '#be185d' };
      const result = applySpanStyle([], newSpan);
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({ start: 0, end: 5, color: '#be185d' });
    });

    it('ignores invalid spans where start >= end', () => {
      const invalidSpan: StyledSpan = { start: 5, end: 5, color: '#be185d' };
      const result = applySpanStyle([], invalidSpan);
      expect(result).toHaveLength(0);
    });

    it('merges new style properties into an overlapping existing span', () => {
      const existing: StyledSpan[] = [{ start: 0, end: 10, color: '#be185d' }];
      const newSpan: StyledSpan = { start: 0, end: 10, fontSize: 26 };

      const result = applySpanStyle(existing, newSpan);
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        start: 0,
        end: 10,
        color: '#be185d',
        fontSize: 26,
      });
    });

    it('splits existing spans correctly when new span covers a sub-range', () => {
      const existing: StyledSpan[] = [{ start: 0, end: 10, color: '#be185d' }];
      const newSpan: StyledSpan = { start: 3, end: 7, backgroundColor: '#fef08a' };

      const result = applySpanStyle(existing, newSpan);
      // Expect 3 pieces: [0..3], [3..7], [7..10]
      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ start: 0, end: 3, color: '#be185d' });
      expect(result[1]).toEqual({
        start: 3,
        end: 7,
        color: '#be185d',
        backgroundColor: '#fef08a',
      });
      expect(result[2]).toEqual({ start: 7, end: 10, color: '#be185d' });
    });

    it('sorts output spans by start index', () => {
      const existing: StyledSpan[] = [{ start: 10, end: 15, color: 'blue' }];
      const newSpan: StyledSpan = { start: 0, end: 5, color: 'pink' };

      const result = applySpanStyle(existing, newSpan);
      expect(result[0].start).toBe(0);
      expect(result[1].start).toBe(10);
    });
  });

  describe('sanitizeSpansForTextLength', () => {
    it('clamps spans within text length bounds', () => {
      const spans: StyledSpan[] = [{ start: 0, end: 20, color: 'pink' }];
      const sanitized = sanitizeSpansForTextLength(spans, 10);
      expect(sanitized).toHaveLength(1);
      expect(sanitized[0].start).toBe(0);
      expect(sanitized[0].end).toBe(10);
    });

    it('filters out spans that fall completely beyond text length', () => {
      const spans: StyledSpan[] = [
        { start: 0, end: 5, color: 'pink' },
        { start: 15, end: 25, color: 'blue' },
      ];
      const sanitized = sanitizeSpansForTextLength(spans, 10);
      expect(sanitized).toHaveLength(1);
      expect(sanitized[0].start).toBe(0);
      expect(sanitized[0].end).toBe(5);
    });
  });

  describe('WYSIWYG live typing preservation (fillSpanGaps & adjustSpansForTextChange)', () => {
    it('freezes existing unstyled text before switching font/color so old lines never change', () => {
      const oldText = 'I love you\n';
      const frozen = fillSpanGaps([], oldText.length, {
        fontFamily: 'poppins',
        color: '#0D9488',
        fontSize: 16,
      });
      expect(frozen).toEqual([
        { start: 0, end: 11, fontFamily: 'poppins', color: '#0D9488', fontSize: 16 },
      ]);

      const newText = 'I love you\nAlways';
      const adjusted = adjustSpansForTextChange(frozen, oldText, newText);
      const updated = applySpanStyle(adjusted, {
        start: 11,
        end: newText.length,
        fontFamily: 'oldEnglish',
        color: '#9563E9',
        fontSize: 18,
      });

      expect(updated).toHaveLength(2);
      expect(updated[0]).toMatchObject({ start: 0, end: 11, fontFamily: 'poppins', color: '#0D9488' });
      expect(updated[1]).toMatchObject({ start: 11, end: 17, fontFamily: 'oldEnglish', color: '#9563E9' });
    });
  });

  describe('convertSpansToHtml', () => {
    it('returns empty string for empty input', () => {
      expect(convertSpansToHtml('', [])).toBe('');
    });

    it('converts newlines to <br/> tags for plain text', () => {
      const html = convertSpansToHtml('Hello\nWorld', []);
      expect(html).toBe('Hello<br/>World');
    });

    it('converts styled spans to inline CSS <span style="..."> tags', () => {
      const text = 'i am shahil kumar';
      const spans: StyledSpan[] = [
        {
          start: 5,
          end: 11,
          fontWeight: 'bold',
          color: '#be185d',
          fontSize: 26,
          backgroundColor: '#fef08a',
        },
      ];

      const html = convertSpansToHtml(text, spans);
      expect(html).toContain('i am ');
      expect(html).toContain('<span style="font-weight: bold; font-size: 26px; line-height: 1.4; color: #be185d; background-color: #fef08a; border-radius: 3px; padding: 0 3px;">shahil</span>');
      expect(html).toContain(' kumar');
    });

    it('converts @(\\d+) page references into internal HTML anchor links', () => {
      const text = 'Check out @27 and @90!';
      const html = convertSpansToHtml(text, []);
      expect(html).toContain('Check out ');
      expect(html).toContain('<a href="#page-27"');
      expect(html).toContain('@Page 27 ↗</a>');
      expect(html).toContain('<a href="#page-90"');
      expect(html).toContain('@Page 90 ↗</a>');
    });
  });
});
