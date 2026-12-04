/** Duration tokens in milliseconds */
export const durations = {
  instant: 0,
  fast: 150,
  normal: 300,
  slow: 500,
  cinematic: 800,
  /** Extra-long for 3D camera transitions */
  cameraTransition: 1200,
} as const;

/** CSS easing curves */
export const easings = {
  /** Standard ease-out for UI elements */
  easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** Ease-in for exits */
  easeIn: 'cubic-bezier(0.55, 0, 1, 0.45)',
  /** Ease-in-out for symmetric transitions */
  easeInOut: 'cubic-bezier(0.45, 0, 0.55, 1)',
  /** Springy overshoot for playful feedback */
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  /** Bouncy spring for attention-grabbing animations */
  bounce: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)',
  /** Linear for progress bars and steady motion */
  linear: 'linear',
  /** Cinematic for 3D camera moves */
  cinematic: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
} as const;

/** Pre-composed CSS transition shorthand tokens */
export const transitions = {
  /** Fast fade for hover states */
  fadeIn: `opacity ${durations.fast}ms ${easings.easeOut}`,
  /** Standard property transition */
  default: `all ${durations.normal}ms ${easings.easeOut}`,
  /** Slide + fade for modals/sheets */
  slideUp: `transform ${durations.normal}ms ${easings.spring}, opacity ${durations.normal}ms ${easings.easeOut}`,
  /** Scale pop for buttons/cards */
  scalePop: `transform ${durations.fast}ms ${easings.spring}`,
  /** Slow cinematic for 3D camera */
  camera: `all ${durations.cameraTransition}ms ${easings.cinematic}`,
  /** Color/background transitions */
  color: `color ${durations.fast}ms ${easings.easeOut}, background-color ${durations.fast}ms ${easings.easeOut}`,
} as const;

export type DurationKey = keyof typeof durations;
export type EasingKey = keyof typeof easings;
export type TransitionKey = keyof typeof transitions;

/** Build a CSS transition string from tokens */
export function buildTransition(
  property: string,
  duration: DurationKey,
  easing: EasingKey,
): string {
  return `${property} ${durations[duration]}ms ${easings[easing]}`;
}
