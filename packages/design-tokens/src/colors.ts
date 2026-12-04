export const colors = {
  bg: {
    primary: '#0B0C0F',
    surface: '#14161B',
    elevated: '#1B1E25',
    overlay: 'rgba(11, 12, 15, 0.85)',
  },
  text: {
    primary: '#F5F5F2',
    secondary: '#9A9DA7',
    tertiary: '#6B6E78',
    inverse: '#0B0C0F',
  },
  accent: {
    coral: '#FF6542',
    coralHover: '#FF7D5E',
    coralMuted: 'rgba(255, 101, 66, 0.15)',
    blue: '#6B8CFF',
    blueHover: '#8BA3FF',
    blueMuted: 'rgba(107, 140, 255, 0.15)',
  },
  status: {
    success: '#36B889',
    successMuted: 'rgba(54, 184, 137, 0.15)',
    warning: '#E7B451',
    warningMuted: 'rgba(231, 180, 81, 0.15)',
    error: '#E5484D',
    errorMuted: 'rgba(229, 72, 77, 0.15)',
  },
  seat: {
    platinum: '#A855F7',
    platinumMuted: 'rgba(168, 85, 247, 0.3)',
    gold: '#D9AA43',
    goldMuted: 'rgba(217, 170, 67, 0.3)',
    silver: '#6B8CFF',
    silverMuted: 'rgba(107, 140, 255, 0.3)',
    general: '#36B889',
    generalMuted: 'rgba(54, 184, 137, 0.3)',
    unavailable: '#555861',
    selected: '#FF6542',
    held: '#E7B451',
    accessible: '#E5484D',
  },
  border: {
    subtle: 'rgba(255, 255, 255, 0.06)',
    default: 'rgba(255, 255, 255, 0.1)',
    strong: 'rgba(255, 255, 255, 0.15)',
    focus: '#6B8CFF',
  },
  gradient: {
    hero: 'linear-gradient(180deg, rgba(11, 12, 15, 0) 0%, #0B0C0F 100%)',
    card: 'linear-gradient(135deg, rgba(255, 101, 66, 0.08) 0%, rgba(107, 140, 255, 0.08) 100%)',
    premium: 'linear-gradient(135deg, #A855F7 0%, #6B8CFF 50%, #FF6542 100%)',
  },
} as const;

/** Utility type to extract nested color paths like 'bg.primary' */
export type ColorToken = {
  [K in keyof typeof colors]: `${K & string}.${keyof (typeof colors)[K] & string}`;
}[keyof typeof colors];

/** Resolve a dotted color token path to its value */
export function resolveColor(token: ColorToken): string {
  const [group, key] = token.split('.') as [
    keyof typeof colors,
    string,
  ];
  return (colors[group] as Record<string, string>)[key] as string;
}
