import { Text } from '@tamgiao/ui-mobile';
import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { VOUCHERS_ENABLED } from '../vouchers/index.js';
import { NAVIGATION_COPY } from './copy.js';

export function VouchersShortcut() {
  const router = useRouter();

  if (!VOUCHERS_ENABLED) {
    return null;
  }

  return (
    <Pressable
      testID="vouchers-shortcut"
      accessibilityRole="button"
      accessibilityLabel={NAVIGATION_COPY.vouchers.a11y}
      onPress={() => {
        router.push('/(main)/vouchers');
      }}
      className="px-margin py-space-sm bg-surface-container-lowest border-t border-surface-container-high/60 flex-row items-center justify-between active:bg-surface-container-low"
    >
      <Text variant="label-md" className="font-semibold text-on-surface">
        {NAVIGATION_COPY.vouchers.label}
      </Text>
      <Text variant="title-md" className="text-secondary">
        ›
      </Text>
    </Pressable>
  );
}
