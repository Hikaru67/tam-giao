import { OFFER_EXPIRY_REMINDER_HOURS } from '@tamgiao/contracts/constants';
import { MATCHING_COPY } from './copy';

export type TimeRemainingTone = 'normal' | 'urgent' | 'expired';

export interface TimeRemaining {
  readonly label: string;
  readonly tone: TimeRemainingTone;
}

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const URGENT_THRESHOLD_MS = OFFER_EXPIRY_REMINDER_HOURS * MINUTES_PER_HOUR * MS_PER_MINUTE;

/** now/expiresAt tính bằng ms. urgent khi còn < OFFER_EXPIRY_REMINDER_HOURS giờ; expired khi ≤ 0. */
export function describeTimeRemaining(expiresAtMs: number, nowMs: number): TimeRemaining {
  const diffMs = expiresAtMs - nowMs;
  if (diffMs <= 0) {
    return {
      label: MATCHING_COPY.board.remaining.expired,
      tone: 'expired',
    };
  }

  const tone: TimeRemainingTone = diffMs < URGENT_THRESHOLD_MS ? 'urgent' : 'normal';
  const totalMinutes = Math.floor(diffMs / MS_PER_MINUTE);

  if (totalMinutes < MINUTES_PER_HOUR) {
    return {
      label: MATCHING_COPY.board.remaining.minutes(Math.max(1, totalMinutes)),
      tone,
    };
  }

  const totalHours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  if (totalHours < HOURS_PER_DAY) {
    const minutes = totalMinutes % MINUTES_PER_HOUR;
    return {
      label: MATCHING_COPY.board.remaining.hours(totalHours, minutes),
      tone,
    };
  }

  const days = Math.floor(totalHours / HOURS_PER_DAY);
  const hours = totalHours % HOURS_PER_DAY;
  return {
    label: MATCHING_COPY.board.remaining.days(days, hours),
    tone,
  };
}
