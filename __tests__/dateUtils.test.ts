import {
  getLocalDateString,
  addDays,
  getDayBadge,
  formatRelativeTime,
  getDay1DateString,
  getDay2DateString,
  getDay3DateString,
  makeId,
} from '../src/utils/dateUtils';

describe('Date Utilities (dateUtils)', () => {
  describe('getLocalDateString', () => {
    it('formats a date into YYYY-MM-DD string format using local time', () => {
      const d = new Date(2025, 4, 15); // May 15, 2025
      expect(getLocalDateString(d)).toBe('2025-05-15');
    });

    it('pads single-digit month and day with zero', () => {
      const d = new Date(2025, 0, 3); // January 3, 2025
      expect(getLocalDateString(d)).toBe('2025-01-03');
    });
  });

  describe('addDays', () => {
    it('correctly adds positive days to a base date', () => {
      const base = new Date(2025, 1, 28); // Feb 28, 2025
      const result = addDays(1, base);
      expect(getLocalDateString(result)).toBe('2025-03-01');
    });

    it('correctly subtracts days when negative number is passed', () => {
      const base = new Date(2025, 2, 1); // March 1, 2025
      const result = addDays(-1, base);
      expect(getLocalDateString(result)).toBe('2025-02-28');
    });
  });

  describe('getDayBadge', () => {
    it('returns null for empty or null dueDateStr', () => {
      expect(getDayBadge(null)).toBeNull();
      expect(getDayBadge(undefined)).toBeNull();
      expect(getDayBadge('')).toBeNull();
    });

    it('returns "Still open" for past due dates', () => {
      const badge = getDayBadge('2000-01-01');
      expect(badge).not.toBeNull();
      expect(badge?.label).toBe('Still open');
      expect(badge?.type).toBe('past');
    });

    it('returns "Day 1 (Today)" for today\'s date', () => {
      const today = getDay1DateString();
      const badge = getDayBadge(today);
      expect(badge?.label).toBe('Day 1 (Today)');
      expect(badge?.type).toBe('day1');
    });

    it('returns "Day 2" for tomorrow\'s date', () => {
      const tomorrow = getDay2DateString();
      const badge = getDayBadge(tomorrow);
      expect(badge?.label).toBe('Day 2');
      expect(badge?.type).toBe('day2');
    });

    it('returns "Day 3" for day after tomorrow', () => {
      const day3 = getDay3DateString();
      const badge = getDayBadge(day3);
      expect(badge?.label).toBe('Day 3');
      expect(badge?.type).toBe('day3');
    });

    it('returns future date label for dates further out', () => {
      const future = getLocalDateString(addDays(10));
      const badge = getDayBadge(future);
      expect(badge?.label).toBe(future);
      expect(badge?.type).toBe('future');
    });
  });

  describe('formatRelativeTime', () => {
    it('returns "Just now" for current time or missing timestamps', () => {
      expect(formatRelativeTime(null)).toBe('Just now');
      expect(formatRelativeTime(Date.now())).toBe('Just now');
    });

    it('formats minutes ago correctly', () => {
      const fiveMinsAgo = Date.now() - 5 * 60 * 1000;
      expect(formatRelativeTime(fiveMinsAgo)).toBe('5m ago');
    });

    it('formats hours ago correctly', () => {
      const threeHoursAgo = Date.now() - 3 * 60 * 60 * 1000;
      expect(formatRelativeTime(threeHoursAgo)).toBe('3h ago');
    });

    it('formats days ago correctly', () => {
      const twoDaysAgo = Date.now() - 2 * 24 * 60 * 60 * 1000;
      expect(formatRelativeTime(twoDaysAgo)).toBe('2d ago');
    });
  });

  describe('makeId', () => {
    it('generates unique string identifiers', () => {
      const id1 = makeId();
      const id2 = makeId();
      expect(id1).not.toEqual(id2);
      expect(typeof id1).toBe('string');
    });
  });
});
