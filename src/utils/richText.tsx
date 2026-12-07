import React from 'react';
import { Text as RNText, TextStyle } from 'react-native';
import { moderateScale } from '../utils/responsive';
import { getFontCssFamily, getFontStyleObject } from '../constants/fonts';

export type HighlightStyleType = 'softTint' | 'underline' | 'outline' | 'brush' | 'leftAccent' | 'dotted' | 'glow' | 'none';

export interface StyledSpan {
  start: number;
  end: number;
  fontWeight?: 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
  fontSize?: number;
  color?: string;
  backgroundColor?: string;
  fontFamily?: string;
  highlightStyle?: HighlightStyleType;
}

/**
 * Merges a new styled span into an existing array of spans, adjusting, splitting,
 * and combining overlapping properties cleanly with no duplicates or gaps.
 */
export const applySpanStyle = (
  existingSpans: StyledSpan[] = [],
  newSpan: StyledSpan
): StyledSpan[] => {
  if (newSpan.start >= newSpan.end) return existingSpans;

  // Collect all critical boundary points
  const pointsSet = new Set<number>();
  pointsSet.add(newSpan.start);
  pointsSet.add(newSpan.end);

  for (const s of existingSpans) {
    pointsSet.add(s.start);
    pointsSet.add(s.end);
  }

  const points = Array.from(pointsSet).sort((a, b) => a - b);
  const segments: StyledSpan[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const segStart = points[i];
    const segEnd = points[i + 1];
    if (segStart >= segEnd) continue;

    // Find if an existing span covers this segment
    const coveringExisting = existingSpans.find(
      (s) => s.start <= segStart && s.end >= segEnd
    );

    // Is this segment covered by the newSpan?
    const isCoveredByNew = segStart >= newSpan.start && segEnd <= newSpan.end;

    if (isCoveredByNew) {
      // New span takes precedence and merges over existing
      segments.push({
        ...(coveringExisting || {}),
        ...newSpan,
        start: segStart,
        end: segEnd,
      });
    } else if (coveringExisting) {
      // Outside new span: preserve existing styling
      segments.push({
        ...coveringExisting,
        start: segStart,
        end: segEnd,
      });
    }
  }

  // Merge contiguous identical spans
  const merged: StyledSpan[] = [];
  for (const seg of segments) {
    if (seg.start >= seg.end) continue;
    if (merged.length > 0) {
      const prev = merged[merged.length - 1];
      if (
        prev.end === seg.start &&
        prev.color === seg.color &&
        prev.backgroundColor === seg.backgroundColor &&
        prev.fontSize === seg.fontSize &&
        prev.fontWeight === seg.fontWeight &&
        prev.fontFamily === seg.fontFamily &&
        prev.highlightStyle === seg.highlightStyle
      ) {
        prev.end = seg.end;
        continue;
      }
    }
    merged.push({ ...seg });
  }

  return merged;
};

/**
 * Adjusts span indices when text changes (e.g. deletion or insertion)
 */
export const sanitizeSpansForTextLength = (
  spans: StyledSpan[] = [],
  textLength: number
): StyledSpan[] => {
  return spans
    .map((s) => ({
      ...s,
      start: Math.max(0, Math.min(s.start, textLength)),
      end: Math.max(0, Math.min(s.end, textLength)),
    }))
    .filter((s) => s.start < s.end);
};

/**
 * Converts text + spans array into styled HTML string for PDF exporting.
 * Also parses @(\d+) page references into internal HTML links (#page-27).
 */
export const convertSpansToHtml = (
  text: string = '',
  spans: StyledSpan[] = []
): string => {
  if (!text) return '';

  const formatTextSegmentWithLinks = (segment: string) => {
    const pageRefRegex = /@(\d+)/g;
    return segment.replace(
      pageRefRegex,
      `<a href="#page-$1" style="color:#be185d; background-color:#fce7f3; padding:2px 6px; border-radius:10px; text-decoration:none; font-weight:bold; display:inline-block;">@Page $1 ↗</a>`
    ).replace(/\n/g, '<br/>');
  };

  if (!spans || spans.length === 0) {
    return formatTextSegmentWithLinks(text);
  }

  // Sort spans
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  let html = '';
  let currentIndex = 0;

  for (const span of sorted) {
    const start = Math.max(0, Math.min(span.start, text.length));
    const end = Math.max(0, Math.min(span.end, text.length));

    if (start > currentIndex) {
      html += formatTextSegmentWithLinks(text.slice(currentIndex, start));
    }

    if (start < end) {
      const segment = formatTextSegmentWithLinks(text.slice(start, end));
      const cssStyles: string[] = [];

      if (span.fontWeight) cssStyles.push(`font-weight: ${span.fontWeight};`);
      if (span.fontSize) cssStyles.push(`font-size: ${span.fontSize}px; line-height: 1.4;`);
      if (span.color) cssStyles.push(`color: ${span.color};`);
      if (span.backgroundColor && !span.highlightStyle) {
        cssStyles.push(`background-color: ${span.backgroundColor}; border-radius: 3px; padding: 0 3px;`);
      }
      if (span.fontFamily) {
        const familyCss = getFontCssFamily(span.fontFamily) || span.fontFamily;
        cssStyles.push(`font-family: ${familyCss};`);
      }

      if (span.highlightStyle) {
        const mainColor = span.color || '#be185d';
        const bgColor = span.backgroundColor || '#fbcfe8';
        if (span.highlightStyle === 'softTint') {
          cssStyles.push(`background-color: ${bgColor}; border-radius: 4px; padding: 2px 4px;`);
        } else if (span.highlightStyle === 'brush') {
          cssStyles.push(`background-color: #f472b6; border-radius: 4px; padding: 2px 4px; color: #fff;`);
        } else if (span.highlightStyle === 'underline') {
          cssStyles.push(`text-decoration: underline; text-decoration-color: ${mainColor}; text-underline-offset: 3px;`);
        } else if (span.highlightStyle === 'dotted') {
          cssStyles.push(`text-decoration: underline dotted; text-decoration-color: ${mainColor}; text-underline-offset: 3px;`);
        } else if (span.highlightStyle === 'outline') {
          cssStyles.push(`border: 1.5px solid ${mainColor}; border-radius: 4px; padding: 1px 4px; display: inline-block;`);
        } else if (span.highlightStyle === 'leftAccent') {
          cssStyles.push(`border-left: 3.5px solid ${mainColor}; padding-left: 5px; display: inline-block;`);
        } else if (span.highlightStyle === 'glow') {
          cssStyles.push(`text-shadow: 0 0 8px ${mainColor};`);
        }
      }

      if (cssStyles.length > 0) {
        html += `<span style="${cssStyles.join(' ')}">${segment}</span>`;
      } else {
        html += segment;
      }
    }

    currentIndex = Math.max(currentIndex, end);
  }

  if (currentIndex < text.length) {
    html += formatTextSegmentWithLinks(text.slice(currentIndex));
  }

  return html;
};

/**
 * Finds the changed region between two strings (common prefix / suffix).
 * Used to keep span positions correct when text is typed, pasted or deleted anywhere.
 */
export const getTextDiff = (oldText: string, newText: string) => {
  const minLen = Math.min(oldText.length, newText.length);
  let prefix = 0;
  while (prefix < minLen && oldText[prefix] === newText[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    oldText[oldText.length - 1 - suffix] === newText[newText.length - 1 - suffix]
  ) {
    suffix++;
  }
  return {
    prefix,
    oldEnd: oldText.length - suffix,
    newEnd: newText.length - suffix,
  };
};

/**
 * Moves / trims spans after the text changed. Text that was already there keeps
 * its own style; the newly inserted range is left unstyled so the caller can
 * give it the current typing style.
 */
export const adjustSpansForTextChange = (
  spans: StyledSpan[] = [],
  oldText: string,
  newText: string
): StyledSpan[] => {
  const { prefix, oldEnd, newEnd } = getTextDiff(oldText, newText);
  const delta = newText.length - oldText.length;
  const out: StyledSpan[] = [];

  for (const s of spans) {
    if (s.end <= prefix) {
      out.push(s);
    } else if (s.start >= oldEnd) {
      out.push({ ...s, start: s.start + delta, end: s.end + delta });
    } else {
      if (s.start < prefix) out.push({ ...s, end: prefix });
      if (s.end > oldEnd) out.push({ ...s, start: newEnd, end: s.end + delta });
    }
  }

  return out
    .map((s) => ({
      ...s,
      start: Math.max(0, Math.min(s.start, newText.length)),
      end: Math.max(0, Math.min(s.end, newText.length)),
    }))
    .filter((s) => s.start < s.end)
    .sort((a, b) => a.start - b.start);
};

/**
 * Gives any text that has no span yet (older pages) an explicit style, WITHOUT
 * touching spans that already exist. This freezes old text so it never changes
 * when the typing style changes later.
 */
export const fillSpanGaps = (
  spans: StyledSpan[] = [],
  textLength: number,
  baseStyle: Omit<StyledSpan, 'start' | 'end'>
): StyledSpan[] => {
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const result: StyledSpan[] = [];
  let cursor = 0;
  for (const s of sorted) {
    if (s.start > cursor) result.push({ ...baseStyle, start: cursor, end: s.start });
    result.push(s);
    cursor = Math.max(cursor, s.end);
  }
  if (cursor < textLength) result.push({ ...baseStyle, start: cursor, end: textLength });
  return result;
};

/**
 * Builds nested <Text> children for a multiline <TextInput>, so every piece of
 * text keeps its own font / color / size WHILE the user is typing.
 * (Use this as the TextInput's children instead of passing `value`.)
 */
export const buildInputSegments = (
  text: string = '',
  spans: StyledSpan[] = [],
  gapStyle?: TextStyle
): React.ReactNode[] => {
  if (!text) return [];
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  sorted.forEach((span, idx) => {
    const start = Math.max(cursor, Math.min(span.start, text.length));
    const end = Math.max(start, Math.min(span.end, text.length));
    if (start > cursor) {
      nodes.push(
        <RNText key={`g_${cursor}`} style={gapStyle}>
          {text.slice(cursor, start)}
        </RNText>
      );
    }
    if (end > start) {
      const style: TextStyle = {};
      if (span.fontSize) style.fontSize = moderateScale(span.fontSize);
      if (span.color) style.color = span.color;
      if (span.fontWeight) style.fontWeight = span.fontWeight;
      if (span.backgroundColor) style.backgroundColor = span.backgroundColor;
      if (span.fontFamily && span.fontFamily !== 'default') {
        const resolved = getFontStyleObject(span.fontFamily, span.fontWeight);
        if (resolved.fontFamily) {
          Object.assign(style, resolved);
        } else {
          style.fontFamily = span.fontFamily;
        }
      }
      if (span.highlightStyle) {
        const mainColor = span.color || '#be185d';
        const bgColor = span.backgroundColor || '#fbcfe8';
        if (span.highlightStyle === 'softTint') {
          style.backgroundColor = bgColor;
        } else if (span.highlightStyle === 'underline') {
          style.textDecorationLine = 'underline';
          style.textDecorationColor = mainColor;
        } else if (span.highlightStyle === 'outline') {
          style.textDecorationLine = 'underline';
          style.textDecorationColor = mainColor;
          style.backgroundColor = 'rgba(255,255,255,0.35)';
        } else if (span.highlightStyle === 'brush') {
          style.backgroundColor = '#f472b6';
          style.color = '#ffffff';
        } else if (span.highlightStyle === 'leftAccent') {
          style.backgroundColor = 'rgba(224, 68, 143, 0.12)';
          if (!span.fontFamily || span.fontFamily === 'default') style.fontWeight = 'bold';
        } else if (span.highlightStyle === 'dotted') {
          style.textDecorationLine = 'underline';
          style.textDecorationStyle = 'dotted';
          style.textDecorationColor = mainColor;
        } else if (span.highlightStyle === 'glow') {
          style.textShadowColor = mainColor;
          style.textShadowRadius = 8;
          style.textShadowOffset = { width: 0, height: 0 };
        }
      }
      nodes.push(
        <RNText key={`s_${idx}_${start}`} style={style}>
          {text.slice(start, end)}
        </RNText>
      );
    }
    cursor = Math.max(cursor, end);
  });

  if (cursor < text.length) {
    nodes.push(
      <RNText key={`g_${cursor}_end`} style={gapStyle}>
        {text.slice(cursor)}
      </RNText>
    );
  }
  return nodes;
};

interface RichTextRendererProps {
  text: string;
  spans?: StyledSpan[];
  baseStyle?: TextStyle | TextStyle[];
  numberOfLines?: number;
  onNavigateToPage?: (pageNum: number) => void;
}

const parseTextWithPageRefs = (
  rawText: string,
  keyPrefix: string,
  onNavigateToPage?: (pageNum: number) => void,
  inheritedStyle?: TextStyle
) => {
  if (!rawText) return null;
  const regex = /@(\d+)/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawText)) !== null) {
    const pageNum = parseInt(match[1], 10);
    const start = match.index;

    if (start > lastIdx) {
      parts.push(
        <RNText key={`${keyPrefix}_str_${lastIdx}`} style={inheritedStyle}>
          {rawText.slice(lastIdx, start)}
        </RNText>
      );
    }

    parts.push(
      <RNText
        key={`${keyPrefix}_page_${pageNum}_${start}`}
        style={[
          inheritedStyle,
          {
            color: '#be185d',
            backgroundColor: '#fce7f3',
            fontWeight: '800',
            borderRadius: 6,
            paddingHorizontal: 4,
          },
        ]}
        onPress={() => onNavigateToPage?.(pageNum)}
      >
        @{pageNum} ↗
      </RNText>
    );

    lastIdx = regex.lastIndex;
  }

  if (lastIdx < rawText.length) {
    parts.push(
      <RNText key={`${keyPrefix}_str_${lastIdx}`} style={inheritedStyle}>
        {rawText.slice(lastIdx)}
      </RNText>
    );
  }

  return parts;
};

/**
 * Renders React Native <RNText> with nested styled spans & @Page reference links.
 */
export const RichTextRenderer = React.memo<RichTextRendererProps>(
  ({ text = '', spans = [], baseStyle, numberOfLines, onNavigateToPage }) => {
    if (!text) return null;

    if (!spans || spans.length === 0) {
      return (
        <RNText style={baseStyle} numberOfLines={numberOfLines}>
          {parseTextWithPageRefs(text, 'plain', onNavigateToPage)}
        </RNText>
      );
    }

    // Extract baseStyle without fontSize so nested child spans can set their own font size freely!
    const baseStyleObj = Array.isArray(baseStyle)
      ? Object.assign({}, ...baseStyle)
      : baseStyle || {};
    const { fontSize: defaultFontSize, ...cleanBaseStyle } = baseStyleObj;

    const sorted = [...spans].sort((a, b) => a.start - b.start);
    const elements: React.ReactNode[] = [];
    let currentIndex = 0;

    sorted.forEach((span, idx) => {
      const start = Math.max(0, Math.min(span.start, text.length));
      const end = Math.max(0, Math.min(span.end, text.length));

      if (start > currentIndex) {
        elements.push(
          parseTextWithPageRefs(
            text.slice(currentIndex, start),
            `unstyled_${currentIndex}_${start}`,
            onNavigateToPage,
            defaultFontSize ? { fontSize: defaultFontSize } : undefined
          )
        );
      }

      if (start < end) {
        const spanStyle: TextStyle = {
          fontSize: span.fontSize ? moderateScale(span.fontSize) : defaultFontSize,
          lineHeight: span.fontSize ? moderateScale(span.fontSize * 1.35) : undefined,
        };
        if (span.fontWeight) spanStyle.fontWeight = span.fontWeight;
        if (span.color) spanStyle.color = span.color;
        if (span.backgroundColor) spanStyle.backgroundColor = span.backgroundColor;
        if (span.fontFamily && span.fontFamily !== 'default') {
          const resolved = getFontStyleObject(span.fontFamily, span.fontWeight);
          if (resolved.fontFamily) {
            Object.assign(spanStyle, resolved);
          } else {
            spanStyle.fontFamily = span.fontFamily;
          }
        }

        if (span.highlightStyle) {
          const mainColor = span.color || '#be185d';
          const bgColor = span.backgroundColor || '#fbcfe8';
          if (span.highlightStyle === 'softTint') {
            spanStyle.backgroundColor = bgColor;
            spanStyle.borderRadius = 6;
            spanStyle.paddingHorizontal = 4;
          } else if (span.highlightStyle === 'underline') {
            spanStyle.textDecorationLine = 'underline';
            spanStyle.textDecorationColor = mainColor;
          } else if (span.highlightStyle === 'outline') {
            spanStyle.textDecorationLine = 'underline';
            spanStyle.textDecorationColor = mainColor;
            spanStyle.backgroundColor = 'rgba(255,255,255,0.35)';
            spanStyle.borderRadius = 4;
          } else if (span.highlightStyle === 'brush') {
            spanStyle.backgroundColor = '#f472b6';
            spanStyle.color = '#ffffff';
            spanStyle.borderRadius = 4;
            spanStyle.paddingHorizontal = 4;
          } else if (span.highlightStyle === 'leftAccent') {
            spanStyle.backgroundColor = 'rgba(224, 68, 143, 0.12)';
            spanStyle.fontWeight = 'bold';
            spanStyle.borderRadius = 4;
          } else if (span.highlightStyle === 'dotted') {
            spanStyle.textDecorationLine = 'underline';
            spanStyle.textDecorationStyle = 'dotted';
            spanStyle.textDecorationColor = mainColor;
          } else if (span.highlightStyle === 'glow') {
            spanStyle.textShadowColor = mainColor;
            spanStyle.textShadowRadius = 8;
            spanStyle.textShadowOffset = { width: 0, height: 0 };
          }
        }

        elements.push(
          parseTextWithPageRefs(text.slice(start, end), `styled_${idx}_${start}_${end}`, onNavigateToPage, spanStyle)
        );
      }

      currentIndex = Math.max(currentIndex, end);
    });

    if (currentIndex < text.length) {
      elements.push(
        parseTextWithPageRefs(
          text.slice(currentIndex),
          `unstyled_${currentIndex}_end`,
          onNavigateToPage,
          defaultFontSize ? { fontSize: defaultFontSize } : undefined
        )
      );
    }

    return (
      <RNText style={cleanBaseStyle} numberOfLines={numberOfLines}>
        {elements}
      </RNText>
    );
  }
);
