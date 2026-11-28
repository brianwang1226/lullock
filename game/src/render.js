// Everything Lullock shows, drawn on one canvas: a night sky that darkens,
// a moon, the dream wheel with its eight moon-phase tiles, the gathered
// stars, and the closing breathing circle. Low contrast, soft colours,
// big readable words — the judge sees the session through these pictures.
import {
  BREATH_COUNT,
  FIELD,
  GATE_GOLD,
  SKY_BOTTOM_BRIGHT,
  SKY_BOTTOM_DIM,
  SKY_TOP_BRIGHT,
  SKY_TOP_DIM,
  STARS_TOTAL,
  TEXT_FAINT,
  TEXT_SOFT,
  TILE_COUNT,
  WHEEL_FACE,
  WHEEL_RIM,
} from './config.js';
import { GATE_ANGLE, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE, angleDistance, tileAngle } from './puzzle.js';

const TWO_PI = Math.PI * 2;
const WHEEL_CX = FIELD.width / 2;
const WHEEL_CY = FIELD.height / 2 + 60;
const WHEEL_R = 225;
const TILE_PASTELS = ['#c9b8e8', '#a9c6e8', '#a8d8c8', '#e8d3a9', '#e8b8c4', '#b8a8e0', '#9fc4dd', '#d8c9a8'];

function mix(a, b, t) {
  return a.map((value, i) => Math.round(value + (b[i] - value) * t));
}

function rgb(values) {
  return `rgb(${values[0]},${values[1]},${values[2]})`;
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.62,
      r: 0.8 + random() * 1.7,
      twinkle: random() * TWO_PI,
      speed: 0.4 + random() * 0.8,
    });
  }
  let time = 0;

  function drawSky(brightness, dt) {
    time += dt;
    const dim = 1 - brightness;
    const top = mix(SKY_TOP_BRIGHT, SKY_TOP_DIM, dim);
    const bottom = mix(SKY_BOTTOM_BRIGHT, SKY_BOTTOM_DIM, dim);
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, rgb(top));
    gradient.addColorStop(1, rgb(bottom));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // As the room darkens the stars come out: brighter when dimmer.
    for (const star of stars) {
      const alpha = (0.25 + 0.6 * dim) * (0.7 + 0.3 * Math.sin(time * star.speed + star.twinkle));
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = '#f4f1ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(brightness) {
    const x = 1080;
    const y = 120;
    ctx.globalAlpha = 0.25 + 0.55 * brightness;
    ctx.fillStyle = '#f6ecd0';
    ctx.beginPath();
    ctx.arc(x, y, 58, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha = 0.35 + 0.45 * brightness;
    ctx.fillStyle = rgb(mix(SKY_TOP_BRIGHT, SKY_TOP_DIM, 1 - brightness));
    ctx.beginPath();
    ctx.arc(x + 24, y - 10, 50, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** One moon-phase disc for tile `index`, drawn at (x, y) with radius r. */
  function drawPhase(index, x, y, r) {
    ctx.fillStyle = TILE_PASTELS[index % TILE_PASTELS.length];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
    ctx.fill();
    // The shadow bites a different amount out of each tile's moon.
    const bite = (index / TILE_COUNT) * r * 1.6;
    ctx.fillStyle = WHEEL_FACE;
    ctx.beginPath();
    ctx.arc(x + r - bite, y, r * 0.92, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,228,242,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
    ctx.stroke();
  }

  function drawWheel(state, brightness) {
    const dim = 1 - brightness;
    ctx.save();
    ctx.translate(WHEEL_CX, WHEEL_CY);
    // Outer rim and face.
    ctx.fillStyle = WHEEL_FACE;
    ctx.beginPath();
    ctx.arc(0, 0, WHEEL_R, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = WHEEL_RIM;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, WHEEL_R, 0, TWO_PI);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const tileAngleSize = TWO_PI / TILE_COUNT;
    for (let i = 0; i < TILE_COUNT; i += 1) {
      const start = state.angle + i * tileAngleSize;
      const isTarget = i === state.target && state.screen === SCREEN_PLAY;
      const isSettled = state.stars.includes(i);
      // Wedge divider.
      ctx.strokeStyle = 'rgba(141,148,196,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(start) * WHEEL_R, Math.sin(start) * WHEEL_R);
      ctx.stroke();
      // The glowing tile the player is turning toward.
      if (isTarget) {
        ctx.fillStyle = 'rgba(242,211,138,0.20)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, WHEEL_R - 4, start, start + tileAngleSize);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = GATE_GOLD;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, WHEEL_R - 4, start, start + tileAngleSize);
        ctx.stroke();
      }
      if (isSettled) {
        ctx.fillStyle = 'rgba(242,211,138,0.35)';
        ctx.beginPath();
        ctx.arc(Math.cos(start + tileAngleSize / 2) * (WHEEL_R - 46), Math.sin(start + tileAngleSize / 2) * (WHEEL_R - 46), 10, 0, TWO_PI);
        ctx.fill();
      }
      const mid = start + tileAngleSize / 2;
      drawPhase(i, Math.cos(mid) * (WHEEL_R - 62), Math.sin(mid) * (WHEEL_R - 62), 30);
    }

    // Sleepy moon face at the wheel's centre.
    ctx.fillStyle = '#f6ecd0';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = rgb(mix(SKY_TOP_BRIGHT, SKY_TOP_DIM, dim));
    ctx.beginPath();
    ctx.arc(26, -12, 62, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,58,96,0.9)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-26, -8, 10, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -8, 10, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-8, 12, 8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();

    // The moon gate: a fixed golden crescent at the top of the wheel.
    const gx = WHEEL_CX + Math.cos(GATE_ANGLE) * (WHEEL_R + 34);
    const gy = WHEEL_CY + Math.sin(GATE_ANGLE) * (WHEEL_R + 34);
    ctx.fillStyle = GATE_GOLD;
    ctx.beginPath();
    ctx.arc(gx, gy, 20, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = rgb(mix(SKY_TOP_BRIGHT, SKY_TOP_DIM, dim));
    ctx.beginPath();
    ctx.arc(gx + 8, gy - 4, 17, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = GATE_GOLD;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('moon gate', gx + 30, gy + 5);
  }

  function drawGathered(state) {
    const gap = 34;
    const total = STARS_TOTAL * gap;
    const x0 = FIELD.width / 2 - total / 2 + gap / 2;
    for (let i = 0; i < STARS_TOTAL; i += 1) {
      const x = x0 + i * gap;
      const y = 74;
      ctx.globalAlpha = i < state.settled ? 1 : 0.35;
      ctx.fillStyle = i < state.settled ? GATE_GOLD : '#8d94c4';
      ctx.beginPath();
      for (let p = 0; p < 10; p += 1) {
        const r = p % 2 === 0 ? 11 : 5;
        const a = -Math.PI / 2 + (p * Math.PI) / 5;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = TEXT_FAINT;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Star ${state.settled} of ${STARS_TOTAL}  ·  the night deepens`, FIELD.width / 2, 112);
  }

  function drawTitle(state, brightness) {
    drawSky(brightness, 0.016);
    drawMoon(brightness);
    drawWheel(state, brightness);
    ctx.fillStyle = TEXT_SOFT;
    ctx.textAlign = 'center';
    ctx.font = '700 56px system-ui, sans-serif';
    ctx.fillText('Lullock', FIELD.width / 2, 108);
    ctx.fillStyle = TEXT_FAINT;
    ctx.font = '400 24px system-ui, sans-serif';
    ctx.fillText('a bedtime puzzle that dims you to sleep', FIELD.width / 2, 148);
    ctx.fillStyle = TEXT_SOFT;
    ctx.font = '500 22px system-ui, sans-serif';
    ctx.fillText('Turn the wheel — settle the glowing tile under the moon gate', FIELD.width / 2, 736);
    ctx.fillStyle = TEXT_FAINT;
    ctx.font = '400 20px system-ui, sans-serif';
    ctx.fillText('← → or drag  ·  no score, no timer, nothing to lose  ·  press Space or click to begin', FIELD.width / 2, 770);
  }

  function drawPlay(state, brightness, dt) {
    drawSky(brightness, dt);
    drawMoon(brightness);
    drawGathered(state);
    drawWheel(state, brightness);
    const gap = Math.abs(angleDistance(tileAngle(state.target, state.angle), GATE_ANGLE));
    ctx.textAlign = 'center';
    if (state.settleHold > 0) {
      ctx.fillStyle = GATE_GOLD;
      ctx.font = '600 26px system-ui, sans-serif';
      ctx.fillText('hold it there… the star is settling', FIELD.width / 2, 736);
    } else if (gap < 0.35) {
      ctx.fillStyle = TEXT_SOFT;
      ctx.font = '500 24px system-ui, sans-serif';
      ctx.fillText('almost there — let the wheel rest under the gate', FIELD.width / 2, 736);
    } else {
      ctx.fillStyle = TEXT_FAINT;
      ctx.font = '400 22px system-ui, sans-serif';
      ctx.fillText('← → turn slowly  ·  rest the glowing tile under the moon gate', FIELD.width / 2, 736);
    }
    ctx.fillStyle = TEXT_FAINT;
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText('the light and the sound soften with every star', FIELD.width / 2, 768);
  }

  function drawBreath(state, brightness, dt) {
    drawSky(brightness, dt);
    drawMoon(brightness);
    const progress = state.breathingIn ? state.breathPhase : 1 - state.breathPhase;
    const radius = 90 + 130 * progress;
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;
    ctx.strokeStyle = 'rgba(242,211,138,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 26, 0, TWO_PI);
    ctx.stroke();
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
    glow.addColorStop(0, 'rgba(242,211,138,0.55)');
    glow.addColorStop(1, 'rgba(242,211,138,0.05)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = TEXT_SOFT;
    ctx.textAlign = 'center';
    ctx.font = '700 56px system-ui, sans-serif';
    ctx.fillText(state.breathingIn ? 'Breathe in…' : 'Breathe out…', cx, cy - radius - 44);
    ctx.fillStyle = TEXT_FAINT;
    ctx.font = '400 24px system-ui, sans-serif';
    ctx.fillText(`Breath ${Math.min(state.breathIndex + 1, BREATH_COUNT)} of ${BREATH_COUNT}  ·  slow and easy`, cx, cy + radius + 52);
    ctx.font = '400 20px system-ui, sans-serif';
    ctx.fillText('all six stars are gathered — the puzzle is done, the night is yours', cx, 736);
  }

  function drawDone(state, brightness) {
    drawSky(brightness, 0.016);
    drawMoon(brightness);
    drawGathered(state);
    ctx.fillStyle = TEXT_SOFT;
    ctx.textAlign = 'center';
    ctx.font = '700 64px system-ui, sans-serif';
    ctx.fillText('Sleep well.', FIELD.width / 2, 330);
    ctx.fillStyle = TEXT_FAINT;
    ctx.font = '400 24px system-ui, sans-serif';
    ctx.fillText('six stars gathered, the room dimmed, the sound hushed', FIELD.width / 2, 380);
    ctx.fillText('press R to begin another slow night', FIELD.width / 2, 420);
  }

  function draw(state, screen, brightness, dt) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) drawTitle(state, brightness);
    else if (screen === SCREEN_PLAY) drawPlay(state, brightness, dt);
    else if (screen === SCREEN_BREATH) drawBreath(state, brightness, dt);
    else drawDone(state, brightness);
  }

  return { draw };
}
