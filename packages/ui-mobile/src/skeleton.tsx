import { useEffect, useRef } from 'react';
import { colors } from '@tamgiao/ui-tokens';
import { Animated, StyleSheet, View, type ViewProps } from 'react-native';

export interface SkeletonProps extends ViewProps {
  className?: string;
  label?: string;
}

/**
 * Khung xương giữ chỗ khi đang tải dữ liệu, nhấp nháy opacity bằng native driver.
 */
export function Skeleton({ className = '', label, accessibilityLabel, style, ...rest }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [opacity]);

  const resolvedLabel = accessibilityLabel ?? label;

  // NativeWind không áp className cho Animated.View → class (kích thước, bo góc) đặt ở View ngoài, lớp nhấp nháy bên
  // trong tô màu bằng token qua style.
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={resolvedLabel}
      className={`overflow-hidden rounded-md ${className}`.trim()}
      style={style}
      {...rest}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: colors['surface-container-high'], opacity }]}
      />
    </View>
  );
}

export interface SkeletonTextProps extends ViewProps {
  lines?: number;
  className?: string;
}

/**
 * Nhóm nhiều dòng skeleton giữ chỗ cho đoạn văn bản; mỗi dòng cao 14px, dòng cuối rộng 60%.
 */
export function SkeletonText({ lines = 3, className = '', ...rest }: SkeletonTextProps) {
  const count = Math.max(0, Math.floor(lines));

  return (
    <View className={`gap-space-sm ${className}`.trim()} {...rest}>
      {Array.from({ length: count }, (_, index) => {
        const isLast = index === count - 1;
        return (
          <Skeleton
            key={index}
            className="rounded-sm"
            style={{ height: 14, width: isLast ? '60%' : '100%' }}
          />
        );
      })}
    </View>
  );
}
