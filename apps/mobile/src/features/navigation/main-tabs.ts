export type MainTabKey = 'home' | 'dates' | 'inbox' | 'settings';

export type MainTabHref = '/(main)/home' | '/(main)/dates' | '/(main)/inbox' | '/(main)/settings';

export interface MainTabItem {
  readonly key: MainTabKey;
  readonly href: MainTabHref;
  readonly testID: `tab-${MainTabKey}`;
  readonly icon: string;
}

export const MAIN_TABS: readonly MainTabItem[] = [
  { key: 'home', href: '/(main)/home', testID: 'tab-home', icon: '♥' },
  { key: 'dates', href: '/(main)/dates', testID: 'tab-dates', icon: '📅' },
  { key: 'inbox', href: '/(main)/inbox', testID: 'tab-inbox', icon: '💬' },
  { key: 'settings', href: '/(main)/settings', testID: 'tab-settings', icon: '⚙' },
] as const;
