// How the night deepens: brightness and volume fall smoothly, step by
// step, as stars are gathered. Nothing ever jumps: each step is small and
// the values move toward their target a little at a time.
import {
  BRIGHT_END,
  BRIGHT_START,
  STARS_TOTAL,
  VOLUME_END,
  VOLUME_START,
} from './config.js';

/** Target brightness (0..1) and pad volume (0..1) for `settled` stars. */
export function dimTargets(settled) {
  const t = Math.min(1, settled / STARS_TOTAL);
  return {
    brightness: BRIGHT_START + (BRIGHT_END - BRIGHT_START) * t,
    volume: VOLUME_START + (VOLUME_END - VOLUME_START) * t,
  };
}

/** Ease a live value toward its target without a sudden jump. */
export function easeToward(current, target, dt, rate) {
  return current + (target - current) * Math.min(1, rate * dt);
}
