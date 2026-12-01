import { Badge, Text } from '@tamgiao/ui-mobile';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { NAVIGATION_COPY } from './copy.js';
import { MAIN_TABS, type MainTabKey } from './main-tabs.js';
import { useInboxUnreadCount } from './use-inbox-unread.js';

export interface MainTabBarProps {
  readonly active: MainTabKey;
}

export function MainTabBar({ active }: MainTabBarProps) {
  const router = useRouter();
  const unreadCount = useInboxUnreadCount();

  return (
    <View className="bg-surface-container-lowest border-t border-surface-container-high/60 pb-safe">
      <View className="flex-row items-center">
        {MAIN_TABS.map((tab) => {
          const selected = tab.key === active;
          const label = NAVIGATION_COPY.tabs[tab.key];
          const tabUnread = tab.key === 'inbox' ? unreadCount : undefined;
          const showBadge = tabUnread !== undefined && tabUnread > 0;

          return (
            <Pressable
              key={tab.key}
              testID={tab.testID}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={NAVIGATION_COPY.tabA11y(label, tabUnread)}
              onPress={() => {
                if (!selected) {
                  router.navigate(tab.href);
                }
              }}
              className="flex-1 items-center justify-center py-space-sm relative"
            >
              <Text variant="title-md" className={selected ? 'text-primary font-bold' : 'text-secondary'}>
                {tab.icon}
              </Text>
              <Text
                variant="label-sm"
                numberOfLines={1}
                className={selected ? 'text-primary font-bold' : 'text-secondary font-medium'}
              >
                {label}
              </Text>
              {showBadge ? (
                <Badge testID="tab-inbox-badge" tone="primary" className="absolute top-1 right-3 px-1.5 py-0">
                  {NAVIGATION_COPY.badge(tabUnread)}
                </Badge>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
