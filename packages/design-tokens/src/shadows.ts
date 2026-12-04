export const shadows = {
  sm: '0 1px 2px rgba(0, 0, 0, 0.4)',
  md: '0 4px 8px rgba(0, 0, 0, 0.5), 0 1px 3px rgba(0, 0, 0, 0.3)',
  lg: '0 8px 24px rgba(0, 0, 0, 0.6), 0 2px 8px rgba(0, 0, 0, 0.4)',
  xl: '0 16px 48px rgba(0, 0, 0, 0.7), 0 4px 16px rgba(0, 0, 0, 0.5)',
  /** Glow effect for selected/active states */
  glow: {
    coral: '0 0 20px rgba(255, 101, 66, 0.3)',
    blue: '0 0 20px rgba(107, 140, 255, 0.3)',
    platinum: '0 0 20px rgba(168, 85, 247, 0.3)',
  },
  /** Inset shadow for pressed/depressed elements */
  inset: 'inset 0 2px 4px rgba(0, 0, 0, 0.5)',
  /** No shadow */
  none: 'none',
} as const;

export type ShadowKey = 'sm' | 'md' | 'lg' | 'xl' | 'inset' | 'none';
export type GlowKey = keyof typeof shadows.glow;
