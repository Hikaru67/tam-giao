import { describe, expect, it } from 'vitest';
import { formatWaitingTime } from './waiting-time';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 11, 1, 7, 0, 0);

describe('formatWaitingTime', () => {
  it('30 giây → "1 phút"', () => {
    expect(formatWaitingTime(NOW - 30_000, NOW)).toBe('1 phút');
  });

  it('0 giây và tương lai/âm → "1 phút"', () => {
    expect(formatWaitingTime(NOW, NOW)).toBe('1 phút');
    expect(formatWaitingTime(NOW + 30_000, NOW)).toBe('1 phút');
    expect(formatWaitingTime(NOW + 5 * MINUTE, NOW)).toBe('1 phút');
  });

  it('59 phút (dưới 1 giờ) → "59 phút"', () => {
    expect(formatWaitingTime(NOW - 59 * MINUTE, NOW)).toBe('59 phút');
    expect(formatWaitingTime(NOW - (59 * MINUTE + 59_000), NOW)).toBe('59 phút');
  });

  it('3 giờ 10 phút → "3 giờ"', () => {
    expect(formatWaitingTime(NOW - HOUR, NOW)).toBe('1 giờ');
    expect(formatWaitingTime(NOW - (3 * HOUR + 10 * MINUTE), NOW)).toBe('3 giờ');
    expect(formatWaitingTime(NOW - (23 * HOUR + 59 * MINUTE), NOW)).toBe('23 giờ');
  });

  it('2 ngày 5 giờ → "2 ngày"', () => {
    expect(formatWaitingTime(NOW - DAY, NOW)).toBe('1 ngày');
    expect(formatWaitingTime(NOW - (2 * DAY + 5 * HOUR), NOW)).toBe('2 ngày');
  });
});
