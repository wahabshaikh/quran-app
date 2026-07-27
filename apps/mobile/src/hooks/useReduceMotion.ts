/**
 * Reduced-motion preference.
 *
 * docs/DESIGN.md promises celebration animations degrade to a fade when the
 * user has Reduce Motion on. Poll once at module load and subscribe so late
 * changes are honoured without every call site wiring AccessibilityInfo.
 */
import { AccessibilityInfo } from 'react-native';

let reduced = false;
const listeners = new Set<(v: boolean) => void>();

AccessibilityInfo.isReduceMotionEnabled()
  .then((v) => {
    reduced = v;
    listeners.forEach((l) => l(v));
  })
  .catch(() => {});

AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => {
  reduced = v;
  listeners.forEach((l) => l(v));
});

export function isReduceMotionEnabled(): boolean {
  return reduced;
}

export function subscribeReduceMotion(listener: (v: boolean) => void): () => void {
  listeners.add(listener);
  listener(reduced);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Duration helper — returns 0 (snap) or a short fade when reduced motion is on,
 * otherwise the requested ms.
 */
export function motionMs(preferred: number, fadeMs = 150): number {
  return reduced ? fadeMs : preferred;
}
