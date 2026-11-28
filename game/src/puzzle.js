// The puzzle itself, with no browser in it: one dream wheel the player
// turns, slowly, until the glowing tile rests under the moon gate.
// Each settle gathers one star, dims the night a little, and quiets it a
// little. Six stars end the puzzle and open the breathing cue.
// Screens: 'title' -> 'play' -> 'breath' -> 'done'.
import {
  BREATH_COUNT,
  BREATH_IN,
  BREATH_OUT,
  MAX_TURN_SPEED,
  SETTLE_HOLD,
  SETTLE_STILL,
  SETTLE_WINDOW,
  STARS_TOTAL,
  TILE_COUNT,
  TURN_EASE,
  TURN_FRICTION,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

export const EVENT_SETTLE = 1;
export const EVENT_BREATH = 2;
export const EVENT_DONE = 4;

const TWO_PI = Math.PI * 2;
const TILE_ANGLE = TWO_PI / TILE_COUNT;
/** The moon gate sits at the top of the wheel. */
export const GATE_ANGLE = -Math.PI / 2;

/** Shortest signed distance from angle `from` to angle `to`. */
export function angleDistance(from, to) {
  let d = (to - from) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d < -Math.PI) d += TWO_PI;
  return d;
}

/** World angle of the centre of tile `index` at wheel angle `angle`. */
export function tileAngle(index, angle) {
  return angle + index * TILE_ANGLE;
}

export function createPuzzle(random) {
  const state = {
    screen: SCREEN_TITLE,
    angle: 0,
    velocity: 0,
    target: 0,
    settled: 0,
    settleHold: 0,
    breathTime: 0,
    breathIndex: 0,
    /** 0..1, how far through the current breath's in/out half. */
    breathPhase: 0,
    /** True while the current breath is an in-breath. */
    breathingIn: true,
    stars: [],
  };

  function pickTarget(except) {
    let next = Math.floor(random() * TILE_COUNT);
    while (next === except) next = Math.floor(random() * TILE_COUNT);
    return next;
  }

  function reset() {
    state.screen = SCREEN_TITLE;
    state.angle = 0;
    state.velocity = 0;
    // The first glowing tile never starts under the gate: the player
    // always has a turn to make.
    state.target = Math.floor(random() * TILE_COUNT);
    while (Math.abs(angleDistance(tileAngle(state.target, 0), GATE_ANGLE)) < 0.6) {
      state.target = Math.floor(random() * TILE_COUNT);
    }
    state.settled = 0;
    state.settleHold = 0;
    state.breathTime = 0;
    state.breathIndex = 0;
    state.breathPhase = 0;
    state.breathingIn = true;
    state.stars = [];
  }

  function start() {
    reset();
    state.screen = SCREEN_PLAY;
  }

  function beginBreath() {
    state.screen = SCREEN_BREATH;
    state.breathTime = 0;
    state.breathIndex = 0;
    state.breathPhase = 0;
    state.breathingIn = true;
  }

  /** Settle the glowing tile: gather its star, dim and quiet one step. */
  function settle() {
    state.settled += 1;
    state.stars.push(state.target);
    state.settleHold = 0;
    if (state.settled >= STARS_TOTAL) {
      beginBreath();
      return EVENT_SETTLE | EVENT_BREATH;
    }
    state.target = pickTarget(state.target);
    return EVENT_SETTLE;
  }

  /**
   * Advance the puzzle one fixed step.
   * `direction` is -1 (turn left), 0 (let go) or 1 (turn right).
   * `dragAngle` is a wheel angle the pointer is asking for, or null.
   */
  function step(dt, direction, dragAngle) {
    if (state.screen === SCREEN_BREATH) {
      state.breathTime += dt;
      const half = state.breathingIn ? BREATH_IN : BREATH_OUT;
      state.breathPhase = Math.min(1, state.breathTime / half);
      if (state.breathTime >= half) {
        state.breathTime = 0;
        state.breathPhase = 0;
        if (state.breathingIn) {
          state.breathingIn = false;
        } else {
          state.breathingIn = true;
          state.breathIndex += 1;
          if (state.breathIndex >= BREATH_COUNT) {
            state.screen = SCREEN_DONE;
            return EVENT_DONE;
          }
        }
      }
      return 0;
    }
    if (state.screen !== SCREEN_PLAY) return 0;

    if (dragAngle !== null && dragAngle !== undefined) {
      const wanted = angleDistance(state.angle, dragAngle);
      state.velocity = Math.max(-1.2, Math.min(1.2, wanted * 4));
      state.angle += state.velocity * dt;
    } else if (direction !== 0) {
      // Near the moon gate the wheel turns slower still, like a dial
      // finding its notch: it can always come to rest under the gate.
      const gap = Math.abs(angleDistance(tileAngle(state.target, state.angle), GATE_ANGLE));
      const near = Math.min(1, gap / 0.4);
      const wanted = direction * MAX_TURN_SPEED * (0.2 + 0.8 * near);
      state.velocity += (wanted - state.velocity) * Math.min(1, TURN_EASE * dt);
      state.angle += state.velocity * dt;
    } else {
      state.velocity -= state.velocity * Math.min(1, TURN_FRICTION * dt);
      if (Math.abs(state.velocity) < 0.005) state.velocity = 0;
      state.angle += state.velocity * dt;
    }
    state.angle = ((state.angle % TWO_PI) + TWO_PI) % TWO_PI;

    const gap = Math.abs(angleDistance(tileAngle(state.target, state.angle), GATE_ANGLE));
    const still = Math.abs(state.velocity) < SETTLE_STILL;
    if (gap < SETTLE_WINDOW && still) {
      state.settleHold += dt;
      if (state.settleHold >= SETTLE_HOLD) return settle();
    } else {
      state.settleHold = 0;
    }
    return 0;
  }

  reset();
  return { state, reset, start, step };
}
