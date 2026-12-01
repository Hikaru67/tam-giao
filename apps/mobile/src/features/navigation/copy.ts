import type { MainTabKey } from './main-tabs.js';

export const NAVIGATION_COPY = {
  tabs: {
    home: 'Ghép đôi',
    dates: 'Hẹn hò',
    inbox: 'Hộp thư',
    settings: 'Tài khoản',
  } satisfies Record<MainTabKey, string>,
  safety: {
    label: 'An toàn',
    a11y: 'Mở Trung tâm an toàn',
  },
  vouchers: {
    label: 'Voucher của tôi',
    a11y: 'Mở Voucher của tôi',
  },
  tabA11y: (label: string, unread?: number): string =>
    unread !== undefined && unread > 0 ? `${label}, ${unread} tin chưa đọc` : label,
  badge: (n: number): string => (n > 9 ? '9+' : String(n)),
} as const;
