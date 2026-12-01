import type { ReactNode } from 'react';
import { View } from 'react-native';
import { MainTabBar } from './main-tab-bar.js';
import type { MainTabKey } from './main-tabs.js';
import { SafetyFab } from './safety-fab.js';

export interface MainTabScreenProps {
  readonly active: MainTabKey;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
}

export function MainTabScreen({ active, children, footer }: MainTabScreenProps) {
  return (
    <View className="flex-1 bg-surface">
      <View className="flex-1 relative">
        {children}
        <View pointerEvents="box-none" className="absolute bottom-space-md right-margin z-20">
          <SafetyFab />
        </View>
      </View>
      {footer ?? null}
      <MainTabBar active={active} />
    </View>
  );
}
