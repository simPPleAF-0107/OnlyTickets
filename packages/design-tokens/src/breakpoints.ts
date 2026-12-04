export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type BreakpointKey = keyof typeof breakpoints;
export type BreakpointValue = (typeof breakpoints)[BreakpointKey];

/** Media query string for min-width (mobile-first) */
export function mediaUp(bp: BreakpointKey): string {
  return `@media (min-width: ${breakpoints[bp]}px)`;
}

/** Media query string for max-width */
export function mediaDown(bp: BreakpointKey): string {
  return `@media (max-width: ${breakpoints[bp] - 1}px)`;
}

/** Media query string for a range between two breakpoints */
export function mediaBetween(min: BreakpointKey, max: BreakpointKey): string {
  return `@media (min-width: ${breakpoints[min]}px) and (max-width: ${breakpoints[max] - 1}px)`;
}

/** Check if a pixel width meets a breakpoint threshold */
export function isAboveBreakpoint(widthPx: number, bp: BreakpointKey): boolean {
  return widthPx >= breakpoints[bp];
}
