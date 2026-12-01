import { Text } from '@tamgiao/ui-mobile';
import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import type { Clock } from '../dates/index.js';
import { NAVIGATION_COPY } from './copy.js';
import { useSafetyShortcutVisible } from './use-safety-shortcut.js';

export interface SafetyFabProps {
  readonly clock?: Clock;
}

export function SafetyFab({ clock }: SafetyFabProps = {}) {
  const router = useRouter();
  const visible = useSafetyShortcutVisible(clock);

  if (!visible) {
    return null;
  }

  return (
    <Pressable
      testID="safety-fab"
      accessibilityRole="button"
      accessibilityLabel={NAVIGATION_COPY.safety.a11y}
      onPress={() => {
        router.push('/(main)/safety');
      }}
      className="rounded-full bg-primary px-space-md py-space-sm items-center justify-center shadow-md active:opacity-90"
    >
      <Text variant="label-md" className="text-on-primary font-semibold">
        {NAVIGATION_COPY.safety.label}
      </Text>
    </Pressable>
  );
}
