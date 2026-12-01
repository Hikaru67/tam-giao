import { KYC_COPY } from './copy';

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

/**
 * Định dạng khoảng thời gian hồ sơ đã chờ (từ `submittedAtMs` tới `nowMs`).
 * Tối thiểu 1 phút (kể cả khi `submittedAtMs >= nowMs`); >= 60 phút hiện giờ; >= 24 giờ hiện ngày.
 */
export function formatWaitingTime(submittedAtMs: number, nowMs: number): string {
  const diffMs = nowMs - submittedAtMs;
  const totalMinutes = Math.max(1, Math.floor(diffMs / MS_PER_MINUTE));

  if (totalMinutes < MINUTES_PER_HOUR) {
    return KYC_COPY.queue.waiting.minutes(totalMinutes);
  }

  const totalHours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  if (totalHours < HOURS_PER_DAY) {
    return KYC_COPY.queue.waiting.hours(totalHours);
  }

  const days = Math.floor(totalHours / HOURS_PER_DAY);
  return KYC_COPY.queue.waiting.days(days);
}
