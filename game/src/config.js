// Lullock's tuning: one slow session, six stars, then breathing.
// Every number here is a calm one: nothing moves fast, nothing flashes.
export const FIELD = { width: 1280, height: 800 };
export const STEP = 1 / 60;

/** How many stars the player settles before the breathing cue. */
export const STARS_TOTAL = 6;
/** Wedges on the dream wheel. */
export const TILE_COUNT = 8;
/** The wheel never turns faster than this (radians per second). */
export const MAX_TURN_SPEED = 0.55;
/** How quickly the wheel eases toward the wanted speed. */
export const TURN_EASE = 3.2;
/** How quickly the wheel slows when the player lets go. */
export const TURN_FRICTION = 2.4;
/** How close (radians) the glowing tile must be to the moon gate to settle. */
export const SETTLE_WINDOW = 0.07;
/** How slow the wheel must be moving before a settle counts. */
export const SETTLE_STILL = 0.06;
/** Seconds the tile rests under the gate before it locks in. */
export const SETTLE_HOLD = 0.7;

/** Breathing cue: seconds breathing in, then out, per breath; how many breaths. */
export const BREATH_IN = 4;
export const BREATH_OUT = 6;
export const BREATH_COUNT = 3;

/** Brightness of the scene from the first turn (0 stars) to the last (6 stars). */
export const BRIGHT_START = 1.0;
export const BRIGHT_END = 0.52;
/** Pad volume from the first turn to the last. */
export const VOLUME_START = 0.5;
export const VOLUME_END = 0.12;

/** Soft night palette, brightest to dimmest. */
export const SKY_TOP_BRIGHT = [64, 84, 138];
export const SKY_TOP_DIM = [22, 26, 52];
export const SKY_BOTTOM_BRIGHT = [148, 132, 178];
export const SKY_BOTTOM_DIM = [52, 48, 84];
export const WHEEL_FACE = '#2c3358';
export const WHEEL_RIM = '#8d94c4';
export const GATE_GOLD = '#f2d38a';
export const TEXT_SOFT = '#e8e4f2';
export const TEXT_FAINT = '#b9b4d4';
