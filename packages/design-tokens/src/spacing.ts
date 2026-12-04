/** 4px base spacing scale */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
  32: 128,
} as const;

export type SpacingKey = keyof typeof spacing;
export type SpacingValue = (typeof spacing)[SpacingKey];

/** Convert spacing value to CSS px string */
export function spacingPx(key: SpacingKey): string {
  return `${spacing[key]}px`;
}

/** Convert spacing value to CSS rem string (base 16px) */
export function spacingRem(key: SpacingKey): string {
  return `${spacing[key] / 16}rem`;
}

/** Common layout spacing shortcuts */
export const layout = {
  /** Page horizontal padding */
  pagePadding: spacing[6],
  /** Section vertical gap */
  sectionGap: spacing[16],
  /** Card internal padding */
  cardPadding: spacing[5],
  /** Inline element gap */
  inlineGap: spacing[2],
  /** Stack element gap */
  stackGap: spacing[4],
  /** Input internal padding */
  inputPaddingX: spacing[4],
  inputPaddingY: spacing[3],
  /** Border radius tokens */
  radiusSm: spacing[1],
  radiusMd: spacing[2],
  radiusLg: spacing[4],
  radiusXl: spacing[6],
  radiusFull: 9999,
} as const;
