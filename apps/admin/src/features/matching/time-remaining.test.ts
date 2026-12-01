import { describe, expect, it } from 'vitest';
import { OFFER_EXPIRY_REMINDER_HOURS } from '@tamgiao/contracts/constants';
import { describeTimeRemaining } from './time-remaining';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 11, 1, 7, 0, 0);

describe('describeTimeRemaining', () => {
  it('còn >= 24 giờ có dư giờ: hiển thị "còn X ngày Y giờ", tone normal', () => {
    const expiresAt = NOW + 2 * DAY + 3 * HOUR + 15 * MINUTE;
    expect(describeTimeRemaining(expiresAt, NOW)).toEqual({
      label: 'còn 2 ngày 3 giờ',
      tone: 'normal',
    });
  });

  it('đúng 1 ngày: bỏ phần giờ khi bằng 0', () => {
    expect(describeTimeRemaining(NOW + DAY, NOW)).toEqual({
      label: 'còn 1 ngày',
      tone: 'normal',
    });
  });

  it('5 giờ 0 phút: bỏ phần phút khi bằng 0', () => {
    expect(describeTimeRemaining(NOW + 5 * HOUR, NOW)).toEqual({
      label: 'còn 5 giờ',
      tone: 'normal',
    });
  });

  it('đúng OFFER_EXPIRY_REMINDER_HOURS giờ (2 giờ): biên vẫn là tone normal', () => {
    expect(describeTimeRemaining(NOW + OFFER_EXPIRY_REMINDER_HOURS * HOUR, NOW)).toEqual({
      label: 'còn 2 giờ',
      tone: 'normal',
    });
  });

  it('1 giờ 59 phút (< 2 giờ): tone urgent', () => {
    expect(describeTimeRemaining(NOW + 1 * HOUR + 59 * MINUTE, NOW)).toEqual({
      label: 'còn 1 giờ 59 phút',
      tone: 'urgent',
    });
  });

  it('làm tròn xuống theo phút', () => {
    expect(describeTimeRemaining(NOW + 1 * HOUR + 59 * MINUTE + 59_000, NOW)).toEqual({
      label: 'còn 1 giờ 59 phút',
      tone: 'urgent',
    });
  });

  it('30 giây (< 1 phút nhưng > 0): tối thiểu "còn 1 phút", tone urgent', () => {
    expect(describeTimeRemaining(NOW + 30_000, NOW)).toEqual({
      label: 'còn 1 phút',
      tone: 'urgent',
    });
  });

  it('0 và âm: "đã quá hạn", tone expired', () => {
    expect(describeTimeRemaining(NOW, NOW)).toEqual({
      label: 'đã quá hạn',
      tone: 'expired',
    });
    expect(describeTimeRemaining(NOW - 5 * MINUTE, NOW)).toEqual({
      label: 'đã quá hạn',
      tone: 'expired',
    });
  });
});
