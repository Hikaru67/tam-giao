import { useInbox } from '../inbox/index.js';

/** Tổng số tin chưa đọc trên tất cả hội thoại; `undefined` khi danh sách chưa tải xong. */
export function useInboxUnreadCount(): number | undefined {
  const { data } = useInbox();
  if (data === undefined) {
    return undefined;
  }

  let total = 0;
  for (const item of data.items) {
    total += item.unreadCount;
  }
  return total;
}
