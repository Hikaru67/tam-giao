import type { TypographyToken } from '@tamgiao/ui-tokens';
import { typography } from '@tamgiao/ui-tokens';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

export interface TextProps extends RNTextProps {
  variant?: TypographyToken;
  className?: string;
}

const fontWeightToFontFamily: Record<string, string> = {
  '400': 'Be Vietnam Pro',
  '500': 'BeVietnamPro_500Medium',
  '600': 'BeVietnamPro_600SemiBold',
  '700': 'BeVietnamPro_700Bold',
};

const variantMaxFontSizeMultiplier = {
  display: 1.3,
  'headline-lg': 1.3,
  'headline-lg-mobile': 1.3,
  'headline-md': 1.3,
  'headline-sm': 1.3,
  'title-md': 1.5,
  'body-lg': 1.8,
  'body-md': 1.8,
  'body-sm': 1.8,
  'label-md': 1.8,
  'label-sm': 1.8,
} as const satisfies Record<TypographyToken, number>;

export function Text({
  variant = 'body-md',
  className = '',
  style,
  maxFontSizeMultiplier,
  ...rest
}: TextProps) {
  const tokenWeight = typography[variant]?.fontWeight ?? '400';
  const fontFamily = fontWeightToFontFamily[tokenWeight] ?? 'Be Vietnam Pro';
  const resolvedMaxFontSizeMultiplier = maxFontSizeMultiplier ?? variantMaxFontSizeMultiplier[variant];

  const combinedStyle: TextStyle = {
    fontFamily,
    ...(style as TextStyle),
  };

  return (
    <RNText
      maxFontSizeMultiplier={resolvedMaxFontSizeMultiplier}
      className={`text-${variant} text-on-surface ${className}`.trim()}
      style={combinedStyle}
      {...rest}
    />
  );
}
