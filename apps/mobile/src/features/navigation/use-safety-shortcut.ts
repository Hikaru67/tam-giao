import { type Clock, systemClock, useCurrentDate } from '../dates/index.js';
import { useCurrentMatch } from '../match/index.js';

const VIETNAM_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;

interface CalendarDayParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

function vietnamDayParts(date: Date): CalendarDayParts | null {
  const ms = date.getTime();
  if (Number.isNaN(ms)) {
    return null;
  }
  // Dịch về UTC+7 trước khi đọc UTC parts để không phụ thuộc múi giờ máy.
  const shifted = new Date(ms + VIETNAM_UTC_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  };
}

export function isSameVietnamDay(a: Date, b: Date): boolean {
  const pa = vietnamDayParts(a);
  const pb = vietnamDayParts(b);
  if (pa === null || pb === null) {
    return false;
  }
  return pa.year === pb.year && pa.month === pb.month && pa.day === pb.day;
}

/**
 * Lối vào Trung tâm an toàn cố định chỉ hiện khi đang trong giai đoạn tìm hiểu/đã gặp
 * hoặc trong ngày lịch giờ Việt Nam (UTC+7) có buổi hẹn đã xác nhận / đang check-in.
 */
export function useSafetyShortcutVisible(clock: Clock = systemClock): boolean {
  const matchQuery = useCurrentMatch();
  const dateQuery = useCurrentDate();

  const matchPhase = matchQuery.data?.match?.phase;
  const isMatchActive = matchPhase === 'DATING' || matchPhase === 'MET';

  const datePlan = dateQuery.data?.datePlan ?? null;
  const isDateToday =
    datePlan !== null &&
    (datePlan.status === 'CONFIRMED' || datePlan.status === 'CHECKED_IN') &&
    isSameVietnamDay(new Date(datePlan.startsAt), clock.now());

  return isMatchActive || isDateToday;
}
