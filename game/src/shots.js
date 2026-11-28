// The screenshot scenes behind ?shot=start|mid|breath. Each one plays the
// real rules forward from a fresh puzzle, steered by a gentle autopilot
// that turns the wheel toward the glowing tile and lets it rest, so the
// frame is what a real session looks like and the same seed always gives
// the same frame.
import { STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE, angleDistance, tileAngle, GATE_ANGLE } from './puzzle.js';

/** Turn toward the glowing tile, then hold still so it can settle. */
function autopilot(state) {
  const gap = angleDistance(tileAngle(state.target, state.angle), GATE_ANGLE);
  if (Math.abs(gap) < 0.02) return 0;
  return gap > 0 ? 1 : -1;
}

/**
 * Set `puzzle` to the named scene (start, mid or breath; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, puzzle) {
  const state = puzzle.state;
  if (name === 'mid' || name === 'breath') {
    puzzle.start();
    // Settle four stars for the mid-session frame; all six for the breath.
    const want = name === 'breath' ? 6 : 4;
    let guard = 0;
    while (state.settled < want && guard < 60 * 240) {
      puzzle.step(STEP, autopilot(state), null);
      guard += 1;
    }
    if (name === 'breath') {
      // Let the breathing cue run into its first slow breath.
      for (let i = 0; i < 60 * 2; i += 1) puzzle.step(STEP, 0, null);
      return { screen: SCREEN_BREATH };
    }
    return { screen: SCREEN_PLAY };
  }
  puzzle.reset();
  return { screen: SCREEN_TITLE };
}
