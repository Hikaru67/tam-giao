const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Ho_Chi_Minh',
});

/**
 * Định dạng thời gian theo chuẩn vi-VN (ngắn).
 */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return dateTimeFormatter.format(date);
}

/**
 * Chuyển 'YYYY-MM-DD' thành 'DD/MM/YYYY' (không qua Date, cắt chuỗi; chuỗi sai định dạng trả nguyên).
 */
export function formatBirthDate(ymd: string): string {
  const parts = ymd.split('-');
  if (parts.length === 3 && parts[0]?.length === 4 && parts[1]?.length === 2 && parts[2]?.length === 2) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return ymd;
}
