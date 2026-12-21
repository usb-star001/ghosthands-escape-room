// GHOSTHANDS — the close-ups and end screens: the keypad with the room's digits
// still in frame behind it, the dial with ghost-hands on its switches, the title
// screen with its mode choice, and the escape card that names your ending.

import { MODES, PALETTE, SCALE_LINE, TITLE, TAGLINE } from './config.js';
import { DIAL_SYMBOLS, DIAL_TARGET } from './room.js';
import { computeEnding, hasGhost, locksOpen } from './state.js';
import { drawGhostHand, drawSymbol, label } from './render.js';
import { formatTime } from './hud.js';

/** Rounded panel. */
function panel(ctx, x, y, w, h, fill, r = 10) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Dim the room behind an overlay, keeping the clue digits readable. */
function dim(ctx, alpha = 0.45) {
  ctx.fillStyle = `rgba(8,6,20,${alpha})`;
  ctx.fillRect(0, 56, 1280, 540);
}

/**
 * The keypad close-up. The panel sits right of centre so the wall clock (7) and
 * the numbered frame (3) stay visible behind it — the clue in plain sight,
 * in the same frame as the lock that wants it.
 */
export function drawKeypad(ctx, state, t) {
  dim(ctx, 0.38);
  const px = 700, py = 120, pw = 360, ph = 440;
  panel(ctx, px, py, pw, ph, '#1c1a26', 16);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);
  label(ctx, 'KEYPAD LOCK', px + pw / 2, py + 34, 20, PALETTE.brassLight);
  // display
  panel(ctx, px + 40, py + 58, pw - 80, 56, state.flags.bolt2 ? '#1f4d3a' : '#0d0b18', 8);
  const shown = state.flags.bolt2 ? 'OPEN' : (state.keypadEntry.padEnd(4, '·').split('').join(' '));
  label(ctx, shown, px + pw / 2, py + 87, 30, state.flags.bolt2 ? PALETTE.good : PALETTE.moonGlow);
  // digit buttons
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'];
  digits.forEach((d, i) => {
    const bx = px + 40 + (i % 3) * 96;
    const by = py + 132 + Math.floor(i / 3) * 66;
    panel(ctx, bx, by, 84, 56, '#2e2a44', 10);
    ctx.strokeStyle = 'rgba(201,162,39,0.5)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, 84, 56);
    label(ctx, d, bx + 42, by + 29, 24, PALETTE.text);
  });
  label(ctx, state.flags.bolt1 ? 'four digits · abacus order' : 'the brass bolt still holds — keypad waits its turn', px + pw / 2, py + ph - 22, 12, state.flags.bolt1 ? PALETTE.textDim : PALETTE.danger);
  // clue callouts pointing at the room behind
  ctx.save();
  ctx.strokeStyle = 'rgba(236,210,122,0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(px, py + 80); ctx.lineTo(430, 180); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px, py + 150); ctx.lineTo(700, 190); ctx.stroke();
  ctx.restore();
  label(ctx, 'the clock: 7', 420, 160, 13, PALETTE.brassLight);
  label(ctx, 'the frame: 3', 676, 172, 13, PALETTE.brassLight);
  if (hasGhost(state, 'keypad')) {
    drawGhostHand(ctx, px + 300, py + 240 + Math.abs(Math.sin(t * 3.2)) * 8, 1.1, -0.4, false);
    label(ctx, 'your ghost-hand, still pressing', px + 240, py + 196, 11, PALETTE.ghost);
  }
  label(ctx, 'Esc: back to the room', px + pw / 2, py + ph + 18, 12, PALETTE.textDim);
}

/** Keypad button geometry, shared with input handling. */
export function keypadButtonAt(x, y) {
  const px = 700, py = 120;
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'];
  for (let i = 0; i < digits.length; i++) {
    const bx = px + 40 + (i % 3) * 96;
    const by = py + 132 + Math.floor(i / 3) * 66;
    if (x >= bx && x < bx + 84 && y >= by && y < by + 56) return digits[i];
  }
  return null;
}

/**
 * The dial close-up: three rings, two switches, and the ghost-hands that hold
 * them. The photograph's answer sits in the corner when its ink has woken.
 */
export function drawDial(ctx, state, t) {
  dim(ctx, 0.42);
  const px = 300, py = 96, pw = 680, ph = 470;
  panel(ctx, px, py, pw, ph, '#1c1a26', 16);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);
  label(ctx, 'SKYLIGHT DIAL', px + pw / 2, py + 34, 20, PALETTE.brassLight);
  label(ctx, state.flags.hatchOpen ? 'THE HATCH STANDS OPEN' : 'two switches held · three rings turned · moon, star, sun', px + pw / 2, py + 60, 13, state.flags.hatchOpen ? PALETTE.good : PALETTE.textDim);
  // switches with ghost-hands
  const switches = [
    { which: 'A', flag: 'switchA', ghost: 'musicbox', name: 'LEFT SWITCH', sub: 'music-box hand' },
    { which: 'B', flag: 'switchB', ghost: 'keypad', name: 'RIGHT SWITCH', sub: 'keypad hand' },
  ];
  switches.forEach((s, i) => {
    const sx = px + 60 + i * 400, sy = py + 96;
    panel(ctx, sx, sy, 180, 96, state.flags[s.flag] ? '#1f4d3a' : '#2e2a44', 12);
    ctx.strokeStyle = state.flags[s.flag] ? PALETTE.good : 'rgba(201,162,39,0.5)';
    ctx.lineWidth = 2; ctx.strokeRect(sx, sy, 180, 96);
    label(ctx, s.name, sx + 90, sy + 22, 13, PALETTE.text);
    label(ctx, state.flags[s.flag] ? 'HELD' : 'click to hold', sx + 90, sy + 76, 12, state.flags[s.flag] ? PALETTE.good : PALETTE.textDim);
    if (state.flags[s.flag]) {
      drawGhostHand(ctx, sx + 90, sy + 46, 1.15, Math.PI, true);
    } else if (hasGhost(state, s.ghost)) {
      drawGhostHand(ctx, sx + 90, sy + 34 + Math.sin(t * 2 + i) * 4, 0.9, Math.PI * 0.85, false);
      label(ctx, s.sub + ' ready', sx + 90, sy + 58, 10, PALETTE.ghost);
    } else {
      label(ctx, 'no hand recorded yet', sx + 90, sy + 50, 11, PALETTE.danger);
    }
  });
  // rings
  for (let i = 0; i < 3; i++) {
    const rx = px + 170 + i * 170, ry = py + 300;
    const aligned = state.dial[i] === DIAL_TARGET[i];
    ctx.fillStyle = '#0d0b18';
    ctx.beginPath(); ctx.arc(rx, ry, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = aligned ? PALETTE.good : PALETTE.brass;
    ctx.lineWidth = 3; ctx.stroke();
    // tick marks for the eight symbols
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
      const sel = k === state.dial[i];
      ctx.fillStyle = sel ? PALETTE.brassLight : 'rgba(232,220,192,0.35)';
      ctx.beginPath();
      ctx.arc(rx + Math.cos(a) * 50, ry + Math.sin(a) * 50, sel ? 4 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawSymbol(ctx, DIAL_SYMBOLS[state.dial[i]], rx, ry, 30, aligned ? PALETTE.good : PALETTE.brassLight);
    label(ctx, DIAL_SYMBOLS[state.dial[i]].toUpperCase(), rx, ry + 82, 12, aligned ? PALETTE.good : PALETTE.textDim);
    label(ctx, '◂ click ▸', rx, ry - 76, 11, PALETTE.textDim);
  }
  // photograph clue card
  const cx = px + pw - 196, cy = py + ph - 118;
  panel(ctx, cx, cy, 172, 94, PALETTE.paper, 8);
  ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2; ctx.strokeRect(cx, cy, 172, 94);
  if (state.itemFlags.photoClear) {
    drawSymbol(ctx, 'moon', cx + 36, cy + 38, 15, '#7a3b4f');
    drawSymbol(ctx, 'star', cx + 86, cy + 38, 15, '#b8860b');
    drawSymbol(ctx, 'sun', cx + 136, cy + 38, 15, '#d2691e');
    label(ctx, 'the photograph\'s ink', cx + 86, cy + 72, 11, '#5a4a2a');
  } else {
    label(ctx, 'the photograph sleeps', cx + 86, cy + 34, 12, '#5a4a2a');
    label(ctx, 'wake its ink first', cx + 86, cy + 56, 11, '#8a7a5a');
  }
  label(ctx, 'Esc: back to the room · Shift-click turns a ring back', px + pw / 2, py + ph + 18, 12, PALETTE.textDim);
}

/** Dial control geometry: returns { kind: 'switch', which } or { kind: 'ring', ring }. */
export function dialControlAt(x, y) {
  const px = 300, py = 96;
  const switchRects = [
    { which: 'A', x: px + 60, y: py + 96, w: 180, h: 96 },
    { which: 'B', x: px + 460, y: py + 96, w: 180, h: 96 },
  ];
  for (const s of switchRects) {
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) return { kind: 'switch', which: s.which };
  }
  for (let i = 0; i < 3; i++) {
    const rx = px + 170 + i * 170, ry = py + 300;
    if (Math.hypot(x - rx, y - ry) <= 66) return { kind: 'ring', ring: i };
  }
  return null;
}

/** The title screen: name, scale headline, mode choice, how to play. */
export function drawTitle(ctx, state, t, ui) {
  ctx.fillStyle = 'rgba(8,6,20,0.55)';
  ctx.fillRect(0, 56, 1280, 540);
  const px = 290, py = 110, pw = 700, ph = 450;
  panel(ctx, px, py, pw, ph, 'rgba(23,20,48,0.96)', 18);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.strokeRect(px, py, pw, ph);
  drawGhostHand(ctx, px + 92, py + 86 + Math.sin(t * 1.6) * 5, 1.3, -0.2, false);
  drawGhostHand(ctx, px + pw - 92, py + 86 + Math.cos(t * 1.4) * 5, 1.3, 0.2, true);
  label(ctx, TITLE, px + pw / 2, py + 78, 52, PALETTE.brassLight);
  label(ctx, TAGLINE, px + pw / 2, py + 122, 14, PALETTE.text);
  label(ctx, SCALE_LINE, px + pw / 2, py + 152, 12.5, PALETTE.moonGlow);
  label(ctx, 'Escape the inventor\'s loft: wind the music box, read the room\'s four digits,', px + pw / 2, py + 184, 13, PALETTE.textDim);
  label(ctx, 'and let your own recorded hands hold the skylight switches.', px + pw / 2, py + 204, 13, PALETTE.textDim);
  MODES.forEach((mode, i) => {
    const bx = px + 70 + i * 200, by = py + 240, bw = 180, bh = 92;
    const hot = ui.hoverMode === mode.id;
    panel(ctx, bx, by, bw, bh, hot ? '#3a3560' : '#221e3e', 12);
    ctx.strokeStyle = hot ? PALETTE.brassLight : 'rgba(201,162,39,0.5)';
    ctx.lineWidth = hot ? 3 : 1.5;
    ctx.strokeRect(bx, by, bw, bh);
    label(ctx, mode.name.toUpperCase(), bx + bw / 2, by + 28, 17, hot ? PALETTE.brassLight : PALETTE.text);
    label(ctx, mode.blurb, bx + bw / 2, by + 56, 10.5, PALETTE.textDim);
  });
  label(ctx, 'click a mode to begin · mouse or arrows + Enter · M: mute', px + pw / 2, py + 368, 12, PALETTE.textDim);
  label(ctx, 'Every lock you solve leaves a ghost-hand behind. The final lock needs both.', px + pw / 2, py + 396, 12, PALETTE.ghost);
}

/** Mode button geometry for the title screen. */
export function modeButtonAt(x, y) {
  const px = 290, py = 110;
  for (let i = 0; i < MODES.length; i++) {
    const bx = px + 70 + i * 200, by = py + 240;
    if (x >= bx && x < bx + 180 && y >= by && y < by + 92) return MODES[i].id;
  }
  return null;
}

/** The escape card: ending name, badges, and the run's numbers. */
export function drawWin(ctx, state, t, now) {
  const ending = computeEnding(state, now);
  const g = ctx.createLinearGradient(0, 56, 0, 596);
  g.addColorStop(0, '#2a3a6e');
  g.addColorStop(0.55, '#7a5a7a');
  g.addColorStop(1, '#e8a06a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 56, 1280, 540);
  // rooftops + rising sun
  ctx.fillStyle = '#f4ecd2';
  ctx.beginPath(); ctx.arc(640, 470, 54, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141126';
  ctx.beginPath();
  ctx.moveTo(0, 596); ctx.lineTo(0, 520); ctx.lineTo(160, 480); ctx.lineTo(320, 520);
  ctx.lineTo(480, 470); ctx.lineTo(640, 530); ctx.lineTo(800, 475); ctx.lineTo(960, 525);
  ctx.lineTo(1120, 485); ctx.lineTo(1280, 525); ctx.lineTo(1280, 596);
  ctx.closePath(); ctx.fill();
  // chimneys, a water tower, lit windows: the town waking under the escapee
  ctx.fillRect(96, 462, 16, 34);
  ctx.fillRect(404, 452, 16, 34);
  ctx.fillRect(880, 458, 16, 34);
  ctx.fillRect(1180, 470, 16, 30);
  ctx.beginPath();
  ctx.moveTo(1052, 596); ctx.lineTo(1064, 452); ctx.lineTo(1116, 452); ctx.lineTo(1128, 596);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1056, 452); ctx.lineTo(1090, 424); ctx.lineTo(1124, 452);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,150,0.9)';
  for (const [wx, wy] of [[70, 540], [210, 530], [350, 545], [520, 535], [760, 540], [920, 545], [1090, 520], [1210, 540]]) {
    ctx.fillRect(wx, wy, 10, 13);
  }
  // birds crossing the dawn
  ctx.strokeStyle = 'rgba(20,17,38,0.85)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (const [bx, by, bs] of [[180, 150, 9], [230, 128, 7], [1010, 140, 8], [1060, 118, 6]]) {
    ctx.beginPath();
    ctx.moveTo(bx - bs, by); ctx.quadraticCurveTo(bx - bs / 2, by - bs * 0.7, bx, by);
    ctx.quadraticCurveTo(bx + bs / 2, by - bs * 0.7, bx + bs, by);
    ctx.stroke();
  }
  // the rope and the open hatch above
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(640, 56); ctx.quadraticCurveTo(660, 220, 640, 360); ctx.stroke();
  drawGhostHand(ctx, 230, 210 + Math.sin(t * 1.5) * 5, 1.25, -0.3, true);
  drawGhostHand(ctx, 1050, 240 + Math.cos(t * 1.3) * 5, 1.25, 0.3, false);
  label(ctx, 'still holding', 230, 268, 11, PALETTE.ghost);
  label(ctx, 'still pressing 7-3-9-2', 1050, 298, 11, PALETTE.ghost);
  const px = 340, py = 120, pw = 600, ph = 330;
  panel(ctx, px, py, pw, ph, 'rgba(23,20,48,0.95)', 16);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.strokeRect(px, py, pw, ph);
  label(ctx, 'YOU ESCAPED', px + pw / 2, py + 44, 30, PALETTE.brassLight);
  label(ctx, ending.name, px + pw / 2, py + 86, 22, PALETTE.moonGlow);
  label(ctx, ending.badges.length > 1 ? `also earned: ${ending.badges.slice(1).join(' · ')}` : 'ending 1 of 4 — the loft keeps three more', px + pw / 2, py + 114, 12, PALETTE.textDim);
  const rows = [
    ['time', formatTime(ending.elapsed)],
    ['locks opened', `${locksOpen(state)} of 3`],
    ['secrets found', `${ending.secrets} of 8`],
    ['hints used', String(ending.hints)],
    ['ghost-hands left behind', String(state.ghosts.length)],
    ['mode', state.mode],
  ];
  rows.forEach(([k, v], i) => {
    const ry = py + 150 + i * 26;
    label(ctx, k, px + 90, ry, 14, PALETTE.textDim, 'left');
    label(ctx, v, px + pw - 90, ry, 14, PALETTE.text, 'right');
  });
  panel(ctx, px + pw / 2 - 110, py + ph - 58, 220, 40, '#3a3560', 10);
  ctx.strokeStyle = PALETTE.brassLight; ctx.lineWidth = 2;
  ctx.strokeRect(px + pw / 2 - 110, py + ph - 58, 220, 40);
  label(ctx, 'PLAY AGAIN', px + pw / 2, py + ph - 38, 15, PALETTE.brassLight);
}

/** The nightmare fail card. */
export function drawFail(ctx, state, t) {
  ctx.fillStyle = 'rgba(6,4,14,0.82)';
  ctx.fillRect(0, 56, 1280, 540);
  const px = 340, py = 170, pw = 600, ph = 260;
  panel(ctx, px, py, pw, ph, 'rgba(23,20,48,0.97)', 16);
  ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 3; ctx.strokeRect(px, py, pw, ph);
  drawGhostHand(ctx, px + pw / 2, py + 70, 1.2, Math.PI, true);
  label(ctx, 'THE LOFT KEEPS YOU', px + pw / 2, py + 128, 26, PALETTE.danger);
  label(ctx, 'Ten minutes gone. The candles gutter, the gears still,', px + pw / 2, py + 162, 13, PALETTE.textDim);
  label(ctx, 'and your ghost-hands fold into the dark with the rest.', px + pw / 2, py + 182, 13, PALETTE.textDim);
  panel(ctx, px + pw / 2 - 110, py + ph - 58, 220, 40, '#3a3560', 10);
  ctx.strokeStyle = PALETTE.brassLight; ctx.lineWidth = 2;
  ctx.strokeRect(px + pw / 2 - 110, py + ph - 58, 220, 40);
  label(ctx, 'TRY AGAIN', px + pw / 2, py + ph - 38, 15, PALETTE.brassLight);
}

/** True when (x, y) is on the win/fail card's button. */
export function endButtonAt(x, y, screen) {
  const py = screen === 'win' ? 120 : 170;
  const ph = screen === 'win' ? 330 : 260;
  const bx = 640 - 110, by = py + ph - 58;
  return x >= bx && x < bx + 220 && y >= by && y < by + 40;
}
