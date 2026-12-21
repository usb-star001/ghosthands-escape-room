// GHOSTHANDS — the room renderer: one moonlit inventor's loft in a single frame.
// Everything is drawn with canvas shapes at the rects room.js defines, so the
// picture and the clickable room are the same room. Ghost-hands replay at the
// stations where the player earned them.

import { PALETTE, VIEW } from './config.js';
import { GHOST_STATIONS, HOTSPOTS, LAYOUT, hotspotById } from './room.js';
import { hasGhost, hasItem } from './state.js';

/** Rounded-rectangle path. */
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A filled rounded rect with a soft top light. */
function panel(ctx, x, y, w, h, fill, r = 6) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Vertical gradient fill helper. */
function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

/** A radial light pool. */
function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

/** Small label text with a dark halo so it reads at thumbnail size. */
export function label(ctx, text, x, y, size = 13, color = PALETTE.text, align = 'center') {
  ctx.save();
  ctx.font = `600 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 4;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** A translucent ghost-hand: palm, four fingers, thumb, with a cyan glow. */
export function drawGhostHand(ctx, x, y, scale = 1, angle = 0, grip = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.shadowColor = PALETTE.ghost;
  ctx.shadowBlur = 18;
  ctx.fillStyle = 'rgba(127,231,255,0.55)';
  ctx.strokeStyle = 'rgba(200,245,255,0.9)';
  ctx.lineWidth = 1.6;
  // forearm fading down
  const fade = ctx.createLinearGradient(0, 10, 0, 46);
  fade.addColorStop(0, 'rgba(127,231,255,0.4)');
  fade.addColorStop(1, 'rgba(127,231,255,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(-7, 8, 14, 40);
  ctx.fillStyle = 'rgba(127,231,255,0.55)';
  // palm
  rr(ctx, -13, -8, 26, 22, 9); ctx.fill(); ctx.stroke();
  // fingers (curled when gripping)
  const fingers = grip
    ? [[-12, -16, 7, 12], [-4, -19, 7, 13], [4, -18, 7, 12], [11, -14, 6, 10]]
    : [[-12, -24, 6, 18], [-5, -27, 6, 20], [2, -26, 6, 19], [9, -22, 6, 16]];
  for (const [fx, fy, fw, fh] of fingers) { rr(ctx, fx, fy, fw, fh, 3); ctx.fill(); ctx.stroke(); }
  // thumb
  rr(ctx, 12, -4, 6, 14, 3); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Concentric echo rings around a ghost station. */
function echoRings(ctx, x, y, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(127,231,255,0.5)';
  for (let i = 0; i < 3; i++) {
    const phase = (t * 0.5 + i / 3) % 1;
    ctx.globalAlpha = 0.5 * (1 - phase);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 14 + phase * 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The whole room scene for one frame. `ui` carries hover/focus ids; `t` is seconds. */
export function drawRoom(ctx, state, t, ui) {
  drawShell(ctx, state, t);
  drawWindow(ctx, state, t);
  drawWallArt(ctx, state, t);
  drawDialPanelMini(ctx, state, t);
  drawBookshelf(ctx, state);
  drawDoor(ctx, state, t);
  drawFurniture(ctx, state, t);
  drawGhosts(ctx, state, t);
  drawEffects(ctx, state, t);
  drawHighlights(ctx, state, ui);
  drawProgressRibbon(ctx, state);
}

/** Walls, floor, ceiling, skylight, light shafts. */
function drawShell(ctx, state, t) {
  ctx.fillStyle = '#141126';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const wall = LAYOUT.backWall;
  ctx.fillStyle = vgrad(ctx, wall.y, wall.y + wall.h, [[0, '#454e85'], [0.5, '#363e6e'], [1, '#2a3054']]);
  ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
  glow(ctx, 640, 300, 520, 'rgba(255,214,150,0.20)', 0.5);
  // wall panelling
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = wall.x + 120; x < wall.x + wall.w; x += 120) {
    ctx.strokeRect(x, wall.y + 14, 100, wall.h - 28);
  }
  // side walls
  ctx.fillStyle = '#1d1a38';
  ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(wall.x, wall.y); ctx.lineTo(wall.x, wall.y + wall.h); ctx.lineTo(0, 596); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(VIEW.width, 56); ctx.lineTo(wall.x + wall.w, wall.y); ctx.lineTo(wall.x + wall.w, wall.y + wall.h); ctx.lineTo(VIEW.width, 596); ctx.closePath(); ctx.fill();
  // ceiling + beam
  ctx.fillStyle = '#191430';
  ctx.fillRect(0, 56, VIEW.width, 40);
  panel(ctx, 70, 92, 1140, 14, PALETTE.woodDark, 3);
  // skylight
  const sky = LAYOUT.skylight;
  ctx.save();
  rr(ctx, sky.x, sky.y, sky.w, sky.h, 6);
  ctx.fillStyle = state.flags.hatchOpen ? '#0d1b33' : '#1a2440';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#eaf6ff';
  for (let i = 0; i < 26; i++) {
    const sx = sky.x + ((i * 67) % sky.w);
    const sy = sky.y + ((i * 29) % sky.h);
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f4ecd2';
  ctx.beginPath(); ctx.arc(sky.x + 168, sky.y + 18, 10, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, sky.x, sky.y, sky.w, sky.h, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,39,0.6)';
  ctx.beginPath(); ctx.moveTo(sky.x + sky.w / 2, sky.y); ctx.lineTo(sky.x + sky.w / 2, sky.y + sky.h); ctx.stroke();
  if (state.flags.hatchOpen) {
    glow(ctx, sky.x + sky.w / 2, sky.y + 90, 190, 'rgba(150,200,255,0.35)', 0.5);
    label(ctx, 'OPEN', sky.x + sky.w / 2, sky.y + 22, 12, PALETTE.moonGlow);
    // a cold shaft of night air falls from the open hatch to the floor
    ctx.save();
    const beam = ctx.createLinearGradient(0, sky.y + sky.h, 0, 580);
    beam.addColorStop(0, 'rgba(168,216,255,0.45)');
    beam.addColorStop(1, 'rgba(168,216,255,0.04)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(sky.x + 14, sky.y + sky.h);
    ctx.lineTo(sky.x + sky.w - 14, sky.y + sky.h);
    ctx.lineTo(sky.x + sky.w + 66, 580);
    ctx.lineTo(sky.x - 66, 580);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    glow(ctx, sky.x + sky.w / 2, 566, 150, 'rgba(168,216,255,0.4)', 0.35);
  }
  // moonlight shaft from the window
  ctx.save();
  ctx.globalAlpha = 0.10 + 0.02 * Math.sin(t * 0.4);
  ctx.fillStyle = '#bfe3ff';
  ctx.beginPath();
  ctx.moveTo(130, 140); ctx.lineTo(300, 140); ctx.lineTo(560, 560); ctx.lineTo(240, 560);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // floor with perspective boards
  const floor = LAYOUT.floor;
  ctx.fillStyle = vgrad(ctx, floor.y, floor.y + floor.h, [[0, PALETTE.floorMid], [1, PALETTE.floorDark]]);
  ctx.fillRect(floor.x, floor.y, floor.w, floor.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 12; i++) {
    const fx = 120 + i * 92;
    ctx.beginPath(); ctx.moveTo(fx, floor.y); ctx.lineTo(fx + (fx - 640) * 0.22, floor.y + floor.h); ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    const fy = floor.y + i * 32;
    ctx.beginPath(); ctx.moveTo(floor.x, fy); ctx.lineTo(floor.x + floor.w, fy); ctx.stroke();
  }
  // rug
  const rug = LAYOUT.rug;
  panel(ctx, rug.x, rug.y, rug.w, rug.h, '#6e2434', 8);
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2;
  rr(ctx, rug.x + 10, rug.y + 8, rug.w - 20, rug.h - 16, 6); ctx.stroke();
  ctx.fillStyle = 'rgba(232,220,192,0.5)';
  for (let i = 0; i < 7; i++) {
    const hx = rug.x + 40 + i * 52;
    ctx.beginPath(); ctx.arc(hx, rug.y + rug.h / 2, 7, 0, Math.PI * 2); ctx.fill();
  }
  // floorboard
  const fb = hotspotById('floorboard');
  const loose = state.flags.floorboardLoose && !state.flags.floorboardOpen;
  ctx.save();
  if (loose) { ctx.translate(0, -3); ctx.shadowColor = PALETTE.brassLight; ctx.shadowBlur = 12; }
  panel(ctx, fb.x, fb.y, fb.w, fb.h, loose ? '#7a5a3a' : '#5d4633', 3);
  ctx.restore();
  if (state.flags.floorboardOpen && !hasItem(state, 'brasskey')) {
    glow(ctx, fb.x + fb.w / 2, fb.y + 14, 44, 'rgba(236,210,122,0.6)', 0.8);
    label(ctx, '⚷', fb.x + fb.w / 2, fb.y + 16, 20, PALETTE.brassLight);
  }
  // chandelier
  const ch = hotspotById('chandelier');
  ctx.strokeStyle = '#0f0d1e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ch.x + ch.w / 2, 56); ctx.lineTo(ch.x + ch.w / 2, ch.y + 22); ctx.stroke();
  panel(ctx, ch.x + 14, ch.y + 22, ch.w - 28, 10, PALETTE.brass, 4);
  for (let i = 0; i < 5; i++) {
    const cx = ch.x + 24 + i * 20;
    panel(ctx, cx, ch.y + 8, 5, 16, '#e8dcc0', 2);
  }
}

/** Window, moon, curtains, rope hook, telescope. */
function drawWindow(ctx, state, t) {
  const w = LAYOUT.window;
  panel(ctx, w.x - 6, w.y - 6, w.w + 12, w.h + 12, PALETTE.woodDark, 6);
  ctx.save();
  rr(ctx, w.x, w.y, w.w, w.h, 4);
  ctx.fillStyle = vgrad(ctx, w.y, w.y + w.h, [[0, '#0a1430'], [1, '#1b2a52']]);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#eaf6ff';
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.9 + i * 1.7));
    ctx.fillRect(w.x + ((i * 53) % w.w), w.y + ((i * 37) % w.h), 2, 2);
  }
  ctx.globalAlpha = 1;
  const moon = hotspotById('moon');
  glow(ctx, moon.x + 32, moon.y + 32, 70, 'rgba(220,240,255,0.5)', 0.7);
  ctx.fillStyle = '#f4ecd2';
  ctx.beginPath(); ctx.arc(moon.x + 32, moon.y + 32, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,180,150,0.5)';
  ctx.beginPath(); ctx.arc(moon.x + 22, moon.y + 24, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(moon.x + 40, moon.y + 42, 4, 0, Math.PI * 2); ctx.fill();
  // rooftops
  ctx.fillStyle = '#0d1226';
  ctx.beginPath();
  ctx.moveTo(w.x, w.y + w.h);
  ctx.lineTo(w.x, w.y + w.h - 34); ctx.lineTo(w.x + 44, w.y + w.h - 52); ctx.lineTo(w.x + 88, w.y + w.h - 34);
  ctx.lineTo(w.x + 130, w.y + w.h - 58); ctx.lineTo(w.x + w.w, w.y + w.h - 40); ctx.lineTo(w.x + w.w, w.y + w.h);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PALETTE.woodMid; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w.x + w.w / 2, w.y); ctx.lineTo(w.x + w.w / 2, w.y + w.h);
  ctx.moveTo(w.x, w.y + w.h / 2); ctx.lineTo(w.x + w.w, w.y + w.h / 2);
  ctx.stroke();
  // curtains
  for (const id of ['curtainL', 'curtainR']) {
    const c = hotspotById(id);
    panel(ctx, c.x, c.y, c.w, c.h, '#5b2340', 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(c.x + i * 6, c.y + 6); ctx.lineTo(c.x + i * 6, c.y + c.h - 6); ctx.stroke(); }
  }
  // rope hook + rope
  const rh = hotspotById('ropeHook');
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(rh.x + 14, rh.y, 6, 14);
  if (!hasItem(state, 'rope')) {
    ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(rh.x + 18, rh.y + 30 + i * 14, 13 - i * 2, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(rh.x + 28, rh.y + 56); ctx.lineTo(rh.x + 30, rh.y + 82); ctx.stroke();
  }
  // telescope: brass tube on a wooden tripod, aimed at the window
  const tel = hotspotById('telescope');
  ctx.strokeStyle = '#8a6242'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tel.x + 62, tel.y + 58); ctx.lineTo(tel.x + 26, tel.y + 118);
  ctx.moveTo(tel.x + 62, tel.y + 58); ctx.lineTo(tel.x + 98, tel.y + 118);
  ctx.moveTo(tel.x + 62, tel.y + 58); ctx.lineTo(tel.x + 62, tel.y + 118);
  ctx.stroke();
  ctx.save();
  ctx.translate(tel.x + 62, tel.y + 52);
  ctx.rotate(-0.42);
  panel(ctx, -60, -12, 88, 24, '#e8c85a', 9);
  panel(ctx, 24, -15, 32, 30, '#b08a2e', 8);
  panel(ctx, -72, -7, 14, 14, '#5a4a2a', 3);
  ctx.strokeStyle = 'rgba(20,16,8,0.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(-60, -12, 88, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-56, -8, 80, 5);
  ctx.restore();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(tel.x + 62, tel.y + 58, 7, 0, Math.PI * 2); ctx.fill();
  const td = hotspotById('telescopeDial');
  ctx.fillStyle = '#2a2a3a';
  ctx.beginPath(); ctx.arc(td.x + 17, td.y + 15, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  label(ctx, '2', td.x + 17, td.y + 16, 15, PALETTE.brassLight);
}

/** Clock, blueprint, portraits, mirror, star chart, gear wall. */
function drawWallArt(ctx, state, t) {
  // clock at 7:14
  const c = hotspotById('clock');
  const cx = c.x + c.w / 2, cy = c.y + 52;
  panel(ctx, c.x, c.y, c.w, c.h, PALETTE.woodDark, 8);
  ctx.fillStyle = '#efe6cc';
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(n), cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
  }
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const hourA = ((7 + 14 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (14 / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hourA) * 16, cy + Math.sin(hourA) * 16); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(minA) * 24, cy + Math.sin(minA) * 24); ctx.stroke();
  ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 1.5;
  const secA = ((t % 60) / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(secA) * 26, cy + Math.sin(secA) * 26); ctx.stroke();
  panel(ctx, cx - 8, c.y + 96, 16, 20, PALETTE.brass, 3);
  // blueprint
  const bp = hotspotById('blueprint');
  panel(ctx, bp.x, bp.y, bp.w, bp.h, '#274b73', 4);
  ctx.strokeStyle = 'rgba(220,240,255,0.8)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(bp.x + 12, bp.y + 10, 52, 44);
  ctx.beginPath(); ctx.arc(bp.x + 84, bp.y + 26, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(bp.x + 84, bp.y + 26, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bp.x + 12, bp.y + 66); ctx.lineTo(bp.x + 98, bp.y + 66); ctx.stroke();
  label(ctx, 'two hands hold · one turns', bp.x + bp.w / 2, bp.y + 80, 9, '#cfe8ff');
  // cat portrait
  const pc = hotspotById('portraitCat');
  panel(ctx, pc.x, pc.y, pc.w, pc.h, '#3a2c4f', 4);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; rr(ctx, pc.x, pc.y, pc.w, pc.h, 4); ctx.stroke();
  ctx.fillStyle = '#191430';
  ctx.beginPath(); ctx.ellipse(pc.x + 39, pc.y + 58, 20, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(pc.x + 24, pc.y + 42); ctx.lineTo(pc.x + 28, pc.y + 28); ctx.lineTo(pc.x + 36, pc.y + 40);
  ctx.moveTo(pc.x + 54, pc.y + 42); ctx.lineTo(pc.x + 50, pc.y + 28); ctx.lineTo(pc.x + 42, pc.y + 40);
  ctx.fill();
  const blink = state.secrets.has('catblink') && (t % 4) < 0.18;
  ctx.fillStyle = '#ffd76a';
  if (blink) { ctx.fillRect(pc.x + 30, pc.y + 56, 6, 2); ctx.fillRect(pc.x + 43, pc.y + 56, 6, 2); }
  else { ctx.beginPath(); ctx.arc(pc.x + 33, pc.y + 56, 3, 0, Math.PI * 2); ctx.arc(pc.x + 46, pc.y + 56, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(pc.x + 39, pc.y + 72, 10, 0.3, Math.PI - 0.3); ctx.stroke();
  // inventor portrait
  const pi = hotspotById('portraitInventor');
  panel(ctx, pi.x, pi.y, pi.w, pi.h, '#4f3a2c', 4);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; rr(ctx, pi.x, pi.y, pi.w, pi.h, 4); ctx.stroke();
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath(); ctx.arc(pi.x + 46, pi.y + 44, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2c3a';
  ctx.beginPath(); ctx.arc(pi.x + 46, pi.y + 34, 17, Math.PI, Math.PI * 2); ctx.fill();
  panel(ctx, pi.x + 26, pi.y + 62, 40, 44, '#37415e', 8);
  ctx.strokeStyle = '#e8c9a0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pi.x + 62, pi.y + 74); ctx.lineTo(pi.x + 80, pi.y + 58); ctx.stroke();
  ctx.strokeStyle = PALETTE.brassLight; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pi.x + 80, pi.y + 58); ctx.lineTo(pi.x + 84, pi.y + 44); ctx.moveTo(pi.x + 86, pi.y + 60); ctx.lineTo(pi.x + 90, pi.y + 46); ctx.stroke();
  // numbered frame 3
  const pf = hotspotById('portraitFrame3');
  panel(ctx, pf.x, pf.y, pf.w, pf.h, '#2c4f3a', 4);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; rr(ctx, pf.x, pf.y, pf.w, pf.h, 4); ctx.stroke();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath(); ctx.arc(pf.x + 20, pf.y + 24, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d3325';
  ctx.beginPath(); ctx.moveTo(pf.x + 4, pf.y + 62); ctx.lineTo(pf.x + 26, pf.y + 38); ctx.lineTo(pf.x + 44, pf.y + 62); ctx.closePath(); ctx.fill();
  label(ctx, '3', pf.x + pf.w / 2, pf.y + pf.h - 10, 16, PALETTE.brassLight);
  // mirror
  const mr = hotspotById('mirror');
  panel(ctx, mr.x, mr.y, mr.w, mr.h, '#9fb6c9', 20);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; rr(ctx, mr.x, mr.y, mr.w, mr.h, 20); ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath(); ctx.ellipse(mr.x + 27, mr.y + 40, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // star chart
  const sc = hotspotById('starChart');
  panel(ctx, sc.x, sc.y, sc.w, sc.h, '#1d2a4a', 4);
  ctx.strokeStyle = 'rgba(220,240,255,0.5)'; ctx.lineWidth = 1.5; rr(ctx, sc.x, sc.y, sc.w, sc.h, 4); ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  for (let i = 0; i < 22; i++) ctx.fillRect(sc.x + 8 + ((i * 41) % (sc.w - 16)), sc.y + 8 + ((i * 23) % (sc.h - 30)), 2, 2);
  drawSymbol(ctx, 'moon', sc.x + 42, sc.y + 40, 13, '#f4ecd2');
  drawSymbol(ctx, 'star', sc.x + 85, sc.y + 40, 13, '#ffd76a');
  drawSymbol(ctx, 'sun', sc.x + 128, sc.y + 40, 13, '#ffb85c');
  ctx.strokeStyle = 'rgba(255,215,106,0.7)';
  ctx.beginPath(); ctx.arc(sc.x + 42, sc.y + 40, 18, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(sc.x + 85, sc.y + 40, 18, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(sc.x + 128, sc.y + 40, 18, 0, Math.PI * 2); ctx.stroke();
  label(ctx, 'the dawn order', sc.x + sc.w / 2, sc.y + sc.h - 12, 10, '#cfe8ff');
  // gear wall
  const gw = hotspotById('gearWall');
  const spin = state.flags.musicBoxWound ? t * 0.6 : 0;
  drawGear(ctx, gw.x + 20, gw.y + 24, 16, spin, PALETTE.brass);
  drawGear(ctx, gw.x + 46, gw.y + 44, 12, -spin * 1.4, '#8a6d1f');
  drawGear(ctx, gw.x + 18, gw.y + 56, 10, spin * 1.8, '#6d5a8a');
}

/** A gear with teeth, rotated by `angle`. */
function drawGear(ctx, x, y, r, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i / 8) * Math.PI * 2);
    ctx.fillRect(r - 2, -3, 6, 6);
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#232946';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** One dial symbol drawn at (x, y) with radius r. */
export function drawSymbol(ctx, symbol, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.lineCap = 'round';
  switch (symbol) {
    case 'moon':
      ctx.beginPath(); ctx.arc(0, 0, r * 0.85, Math.PI * 0.35, Math.PI * 1.65); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 0.35, 0, r * 0.68, Math.PI * 1.55, Math.PI * 0.45, true); ctx.stroke();
      break;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      break;
    case 'sun':
      ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      break;
    case 'key':
      ctx.beginPath(); ctx.arc(-r * 0.3, 0, r * 0.42, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.1, 0); ctx.lineTo(r * 0.9, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.65, 0); ctx.lineTo(r * 0.65, r * 0.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.9, 0); ctx.lineTo(r * 0.9, r * 0.5); ctx.stroke();
      break;
    case 'eye':
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'bell':
      ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.55, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.35); ctx.lineTo(r * 0.7, r * 0.35); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, r * 0.55, r * 0.16, 0, Math.PI * 2); ctx.fill();
      break;
    case 'leaf':
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.5, r * 0.9, 0.6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.7); ctx.lineTo(r * 0.5, -r * 0.7); ctx.stroke();
      break;
    case 'comet':
      ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.35, r * 0.3, 0, Math.PI * 2); ctx.fill();
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(r * 0.2, -r * 0.2 + i * r * 0.18);
        ctx.lineTo(-r * 0.9, r * 0.5 + i * r * 0.3);
        ctx.stroke();
      }
      break;
    default: break;
  }
  ctx.restore();
}

/** The dial panel in miniature on the wall: rings, switches, ghost-hands when held. */
function drawDialPanelMini(ctx, state, t) {
  const p = hotspotById('dialPanel');
  panel(ctx, p.x, p.y, p.w, p.h, '#2a2a3a', 8);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; rr(ctx, p.x, p.y, p.w, p.h, 8); ctx.stroke();
  label(ctx, 'SKYLIGHT DIAL', p.x + p.w / 2, p.y + 14, 11, PALETTE.brassLight);
  for (let i = 0; i < 3; i++) {
    const rx = p.x + 42 + i * 62, ry = p.y + 48;
    ctx.fillStyle = '#1c1a26';
    ctx.beginPath(); ctx.arc(rx, ry, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
    const aligned = state.dial[i] === [0, 1, 2][i];
    drawSymbol(ctx, ['moon', 'star', 'sun', 'key', 'eye', 'bell', 'leaf', 'comet'][state.dial[i]], rx, ry, 13, aligned ? PALETTE.good : PALETTE.brassLight);
  }
  for (const [id, flag] of [['switchA', 'switchA'], ['switchB', 'switchB']]) {
    const s = hotspotById(id);
    if (state.flags[flag]) glow(ctx, s.x + s.w / 2, s.y + s.h / 2, 46, 'rgba(127,224,255,0.75)', 0.85);
    panel(ctx, s.x, s.y, s.w, s.h, state.flags[flag] ? '#1f4d3a' : '#3a3a4a', 6);
    ctx.strokeStyle = state.flags[flag] ? PALETTE.good : '#8a8aa0'; ctx.lineWidth = 2; rr(ctx, s.x, s.y, s.w, s.h, 6); ctx.stroke();
    label(ctx, state.flags[flag] ? 'HELD' : 'HOLD', s.x + s.w / 2, s.y + s.h / 2 + 8, 10, state.flags[flag] ? PALETTE.good : PALETTE.textDim);
    if (state.flags[flag]) drawGhostHand(ctx, s.x + s.w / 2, s.y + 2, 1.2, Math.PI, true);
  }
  if (state.flags.hatchOpen) {
    glow(ctx, p.x + p.w / 2, p.y + 48, 120, 'rgba(168,255,176,0.6)', 0.5);
  }
}

/** The lock-chain ribbon: appears once both ghost-hands hold, so the finale reads at a glance. */
function drawProgressRibbon(ctx, state) {
  if (!state.flags.switchA || !state.flags.switchB) return;
  const text = state.flags.hatchOpen
    ? 'BOLT ✓  →  KEYPAD ✓  →  DIAL ✓  ·  TWO GHOST-HANDS HOLDING  ·  HATCH OPEN'
    : 'BOLT ✓  →  KEYPAD ✓  →  DIAL: TWO GHOST-HANDS HOLDING';
  ctx.font = 'bold 13px Georgia, serif';
  const w = ctx.measureText(text).width + 32;
  const x = 640 - w / 2, y = 100;
  panel(ctx, x, y, w, 26, 'rgba(18,24,20,0.9)', 8);
  ctx.strokeStyle = PALETTE.good; ctx.lineWidth = 1.5; rr(ctx, x, y, w, 26, 8); ctx.stroke();
  label(ctx, text, 640, y + 13, 13, PALETTE.good);
}

/** Bookshelf with numbered spines; the red 9 reads at a glance. */
function drawBookshelf(ctx, state) {
  const bs = LAYOUT.bookshelf;
  panel(ctx, bs.x, bs.y, bs.w, bs.h, PALETTE.woodDark, 6);
  ctx.fillStyle = '#241a20';
  ctx.fillRect(bs.x + 8, bs.y + 8, bs.w - 16, bs.h - 16);
  const shelfYs = [bs.y + 84, bs.y + 172, bs.y + 258];
  for (const sy of shelfYs) panel(ctx, bs.x + 6, sy, bs.w - 12, 8, PALETTE.woodMid, 2);
  const bookColors = ['#7a3b4f', '#3b5a7a', '#4f7a3b', '#7a6a3b', '#5a3b7a', '#7a4a3b', '#3b7a6e', '#6e3b3b'];
  // top shelf: plain books
  for (let i = 0; i < 7; i++) panel(ctx, bs.x + 16 + i * 20, bs.y + 22, 15, 62, bookColors[i % bookColors.length], 2);
  // middle shelf: the five named books
  const named = [
    ['bookRed9', '#a02c2c', '9'], ['bookBlue', '#2c4a7a', ''], ['bookGreen', '#2c6e3a', ''],
    ['bookGold', '#a07a2c', ''], ['bookBlack', '#1c1a26', ''],
  ];
  for (const [id, color, num] of named) {
    const b = hotspotById(id);
    panel(ctx, b.x, b.y, b.w, b.h, color, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(b.x + 2, b.y + 10); ctx.lineTo(b.x + b.w - 2, b.y + 10); ctx.stroke();
    if (num) label(ctx, num, b.x + b.w / 2, b.y + 30, 16, PALETTE.brassLight);
    if (id === 'bookBlack') label(ctx, '✦', b.x + b.w / 2, b.y + 30, 12, '#cfe8ff');
  }
  // bottom shelf: atlas + jars
  const at = hotspotById('bookAtlas');
  panel(ctx, at.x, at.y, at.w, at.h, '#5a4a7a', 2);
  label(ctx, 'ATLAS', at.x + at.w / 2, at.y + 20, 8, PALETTE.text);
  panel(ctx, bs.x + 70, bs.y + 216, 22, 40, '#7a8a9a', 4);
  panel(ctx, bs.x + 100, bs.y + 226, 18, 30, '#9a7a8a', 4);
  panel(ctx, bs.x + 126, bs.y + 210, 24, 46, '#8a9a7a', 4);
}

/** The door: brass bolt, keypad bolt, and the keypad ghost when recorded. */
function drawDoor(ctx, state, t) {
  const d = LAYOUT.door;
  panel(ctx, d.x - 4, d.y - 4, d.w + 8, d.h + 8, PALETTE.woodDark, 6);
  panel(ctx, d.x, d.y, d.w, d.h, vgrad(ctx, d.y, d.y + d.h, [[0, '#5d4633'], [1, '#453023']]), 4);
  if (state.flags.bolt1) {
    // the bolt is open and the door stands ajar on a stairwell choked with rubble:
    // the way down is no way out, which is why the skylight matters
    ctx.fillStyle = '#0a0910';
    ctx.fillRect(d.x + d.w - 11, d.y + 6, 10, d.h - 12);
    ctx.fillStyle = '#5a5a6a';
    ctx.beginPath();
    ctx.moveTo(d.x + d.w - 11, d.y + d.h - 6);
    ctx.lineTo(d.x + d.w - 6, d.y + d.h - 30);
    ctx.lineTo(d.x + d.w - 1, d.y + d.h - 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(232,220,192,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(d.x + d.w - 11, d.y + 4); ctx.lineTo(d.x + d.w - 11, d.y + d.h - 4); ctx.stroke();
    label(ctx, 'rubble', d.x + d.w - 6, d.y + d.h - 40, 7, '#9a9ab0');
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  ctx.strokeRect(d.x + 12, d.y + 18, d.w - 24, 120);
  ctx.strokeRect(d.x + 12, d.y + 170, d.w - 24, 120);
  // brass bolt
  const bolt = hotspotById('doorBolt');
  panel(ctx, bolt.x, bolt.y, bolt.w, bolt.h, state.flags.bolt1 ? '#1f4d3a' : '#6d5a1f', 4);
  ctx.fillStyle = PALETTE.brassLight;
  ctx.beginPath(); ctx.arc(bolt.x + 14, bolt.y + 13, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(bolt.x + 24, bolt.y + 10, state.flags.bolt1 ? 8 : 16, 6);
  label(ctx, state.flags.bolt1 ? 'OPEN' : 'BOLT', bolt.x + bolt.w / 2 + 16, bolt.y + 13, 10, state.flags.bolt1 ? PALETTE.good : PALETTE.brassLight);
  // keypad
  const kp = hotspotById('keypad');
  panel(ctx, kp.x, kp.y, kp.w, kp.h, '#1c1a26', 5);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; rr(ctx, kp.x, kp.y, kp.w, kp.h, 5); ctx.stroke();
  panel(ctx, kp.x + 5, kp.y + 5, kp.w - 10, 14, state.flags.bolt2 ? '#1f4d3a' : '#33241f', 3);
  label(ctx, state.flags.bolt2 ? 'OPEN' : '····', kp.x + kp.w / 2, kp.y + 12, 9, state.flags.bolt2 ? PALETTE.good : PALETTE.danger);
  ctx.fillStyle = '#4a4a5e';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) ctx.fillRect(kp.x + 5 + c * 8, kp.y + 24 + r * 10, 6, 7);
  // door knob + second bolt indicator (below the brass bolt, no overlap)
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(d.x + 16, d.y + 230, 6, 0, Math.PI * 2); ctx.fill();
  panel(ctx, d.x + 10, d.y + 186, d.w - 20, 16, state.flags.bolt2 ? '#1f4d3a' : '#3a3a4a', 4);
  label(ctx, state.flags.bolt2 ? 'KEYPAD OPEN' : 'KEYPAD BOLT', d.x + d.w / 2, d.y + 194, 9, state.flags.bolt2 ? PALETTE.good : PALETTE.textDim);
  // umbrella stand
  const us = hotspotById('umbrellaStand');
  panel(ctx, us.x, us.y + 30, us.w, us.h - 30, '#37415e', 4);
  ctx.strokeStyle = '#8a6242'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(us.x + 17, us.y + 34); ctx.lineTo(us.x + 24, us.y + 2); ctx.stroke();
}

/** Piano, desk, workbench, ladder, and the small furniture that fills the frame. */
function drawFurniture(ctx, state, t) {
  drawPiano(ctx, state, t);
  drawDesk(ctx, state, t);
  drawWorkbench(ctx, state, t);
  // ladder to the skylight
  const lad = hotspotById('ladder');
  ctx.strokeStyle = PALETTE.woodMid; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lad.x + 8, lad.y); ctx.lineTo(lad.x + 8, lad.y + lad.h);
  ctx.moveTo(lad.x + lad.w - 8, lad.y); ctx.lineTo(lad.x + lad.w - 8, lad.y + lad.h);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let y = lad.y + 16; y < lad.y + lad.h; y += 26) {
    ctx.beginPath(); ctx.moveTo(lad.x + 8, y); ctx.lineTo(lad.x + lad.w - 8, y); ctx.stroke();
  }
  if (state.flags.ropeAttached) {
    ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lad.x + lad.w / 2, 106);
    ctx.quadraticCurveTo(lad.x + lad.w / 2 + 14, 300, lad.x + lad.w / 2, 470);
    ctx.stroke();
  }
  // globe
  const gl = hotspotById('globe');
  ctx.fillStyle = '#2c5a7a';
  ctx.beginPath(); ctx.arc(gl.x + 29, gl.y + 28, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4f9a5a';
  ctx.beginPath(); ctx.ellipse(gl.x + 20, gl.y + 20, 9, 6, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(gl.x + 38, gl.y + 36, 7, 5, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(gl.x + 29, gl.y + 28, 26, 0.4, Math.PI + 0.4); ctx.stroke();
  panel(ctx, gl.x + 20, gl.y + 56, 18, 14, PALETTE.woodDark, 3);
  // gramophone
  const gr = hotspotById('gramophone');
  panel(ctx, gr.x + 8, gr.y + 34, 60, 28, PALETTE.woodMid, 4);
  ctx.fillStyle = '#1c1a26';
  ctx.beginPath(); ctx.arc(gr.x + 30, gr.y + 44, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.moveTo(gr.x + 52, gr.y + 36); ctx.lineTo(gr.x + 76, gr.y + 8); ctx.lineTo(gr.x + 84, gr.y + 22); ctx.lineTo(gr.x + 58, gr.y + 40);
  ctx.closePath(); ctx.fill();
  // plant
  const pl = hotspotById('plant');
  panel(ctx, pl.x + 12, pl.y + 52, 32, 30, '#8a4a3a', 4);
  ctx.strokeStyle = '#3f7a3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.35;
    ctx.beginPath();
    ctx.moveTo(pl.x + 28, pl.y + 54);
    ctx.quadraticCurveTo(pl.x + 28 + Math.cos(a) * 18, pl.y + 54 + Math.sin(a) * 22, pl.x + 28 + Math.cos(a) * 26, pl.y + 54 + Math.sin(a) * 34);
    ctx.stroke();
  }
  // crate + kettle
  const cr = hotspotById('crate');
  panel(ctx, cr.x, cr.y, cr.w, cr.h, PALETTE.woodMid, 4);
  ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 3;
  ctx.strokeRect(cr.x + 6, cr.y + 6, cr.w - 12, cr.h - 12);
  label(ctx, 'FRAGILE', cr.x + cr.w / 2, cr.y + 24, 10, PALETTE.paper);
  label(ctx, 'DO NOT SHAKE THE MOON', cr.x + cr.w / 2, cr.y + 40, 7, PALETTE.paper);
  const kt = hotspotById('kettle');
  ctx.fillStyle = '#5a6a7a';
  ctx.beginPath(); ctx.ellipse(kt.x + 20, kt.y + 20, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a6a7a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(kt.x + 20, kt.y + 10, 9, Math.PI, 0); ctx.stroke();
  // cat bed
  const cb = hotspotById('catBed');
  ctx.fillStyle = '#5b2340';
  ctx.beginPath(); ctx.ellipse(cb.x + 42, cb.y + 24, 40, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a3355';
  ctx.beginPath(); ctx.ellipse(cb.x + 42, cb.y + 21, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
  // coat rack
  const rk = hotspotById('coatRack');
  ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(rk.x + 22, rk.y); ctx.lineTo(rk.x + 22, rk.y + rk.h); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(rk.x + 22, rk.y + 18); ctx.lineTo(rk.x + 4, rk.y + 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rk.x + 22, rk.y + 18); ctx.lineTo(rk.x + 40, rk.y + 34); ctx.stroke();
  panel(ctx, rk.x + 8, rk.y + 36, 28, 110, '#37415e', 8);
  // stool
  const st = hotspotById('stool');
  panel(ctx, st.x, st.y, st.w, 12, PALETTE.woodMid, 4);
  ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(st.x + 8, st.y + 12); ctx.lineTo(st.x + 4, st.y + st.h);
  ctx.moveTo(st.x + st.w - 8, st.y + 12); ctx.lineTo(st.x + st.w - 4, st.y + st.h);
  ctx.moveTo(st.x + st.w / 2, st.y + 12); ctx.lineTo(st.x + st.w / 2, st.y + st.h);
  ctx.stroke();
}

/** The grand piano, its bench (crank inside), metronome and candles. */
function drawPiano(ctx, state, t) {
  const p = LAYOUT.piano;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x + 150, p.y + 120, 165, 14, 0, 0, Math.PI * 2); ctx.fill();
  // propped lid: a raised wing behind the body, held by its stick
  ctx.fillStyle = '#241f31';
  ctx.beginPath();
  ctx.moveTo(p.x + 60, p.y + 34);
  ctx.lineTo(p.x + 250, p.y - 26);
  ctx.lineTo(p.x + 286, p.y + 30);
  ctx.lineTo(p.x + 120, p.y + 40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,220,192,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#8a6242'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.x + 230, p.y + 8); ctx.lineTo(p.x + 252, p.y + 40); ctx.stroke();
  // body: straight keyboard side, curved tail
  ctx.fillStyle = '#17141f';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + 34);
  ctx.lineTo(p.x + 196, p.y + 34);
  ctx.bezierCurveTo(p.x + 268, p.y + 36, p.x + 300, p.y + 52, p.x + 296, p.y + 76);
  ctx.bezierCurveTo(p.x + 292, p.y + 100, p.x + 252, p.y + 108, p.x + 196, p.y + 108);
  ctx.lineTo(p.x, p.y + 108);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,220,192,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  // gold plate hint inside the curve
  ctx.fillStyle = 'rgba(201,162,39,0.25)';
  ctx.beginPath();
  ctx.moveTo(p.x + 150, p.y + 44);
  ctx.bezierCurveTo(p.x + 230, p.y + 46, p.x + 272, p.y + 58, p.x + 268, p.y + 76);
  ctx.bezierCurveTo(p.x + 264, p.y + 92, p.x + 230, p.y + 98, p.x + 180, p.y + 98);
  ctx.lineTo(p.x + 150, p.y + 98);
  ctx.closePath(); ctx.fill();
  // keys
  const keys = hotspotById('pianoKeys');
  panel(ctx, keys.x, keys.y, keys.w, keys.h, '#efe6cc', 3);
  ctx.fillStyle = '#17141f';
  for (let i = 0; i < 28; i++) if (i % 7 !== 3 && i % 7 !== 6) ctx.fillRect(keys.x + 6 + i * 8.2, keys.y, 4, 15);
  // legs + pedals
  ctx.fillStyle = '#17141f';
  ctx.fillRect(p.x + 16, p.y + 104, 12, 16);
  ctx.fillRect(p.x + 260, p.y + 100, 12, 20);
  // metronome
  const mt = hotspotById('metronome');
  panel(ctx, mt.x, mt.y, mt.w, mt.h, PALETTE.woodMid, 3);
  ctx.strokeStyle = PALETTE.brassLight; ctx.lineWidth = 2;
  const swing = state.secrets.has('metronome') ? Math.sin(t * 3) * 8 : 0;
  ctx.beginPath(); ctx.moveTo(mt.x + 15, mt.y + 32); ctx.lineTo(mt.x + 15 + swing, mt.y + 8); ctx.stroke();
  // candles
  const cd = hotspotById('candles');
  for (let i = 0; i < 3; i++) {
    panel(ctx, cd.x + 6 + i * 16, cd.y + 10 + (i % 2) * 5, 8, 20, '#e8dcc0', 2);
    glow(ctx, cd.x + 10 + i * 16, cd.y + 6 + (i % 2) * 5, 18, 'rgba(255,184,92,0.5)', 0.5 + 0.15 * Math.sin(t * 6 + i * 2));
  }
  // bench, drawn in front of the piano so it reads as its own piece of furniture
  const bn = hotspotById('pianoBench');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(bn.x + bn.w / 2, bn.y + 46, 84, 8, 0, 0, Math.PI * 2); ctx.fill();
  panel(ctx, bn.x, bn.y, bn.w, 18, '#3a3350', 5);
  ctx.strokeStyle = 'rgba(232,220,192,0.4)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(bn.x, bn.y, bn.w, 18);
  ctx.fillStyle = '#241f31';
  ctx.fillRect(bn.x + 10, bn.y + 18, 10, 24);
  ctx.fillRect(bn.x + bn.w - 20, bn.y + 18, 10, 24);
  if (state.flags.benchOpen) {
    ctx.save();
    ctx.translate(bn.x + 6, bn.y + 2);
    ctx.rotate(-0.5);
    panel(ctx, 0, -6, bn.w - 12, 8, '#332b45', 3);
    ctx.restore();
    if (!hasItem(state, 'crank')) {
      glow(ctx, bn.x + bn.w / 2, bn.y + 4, 40, 'rgba(236,210,122,0.55)', 0.8);
      label(ctx, 'crank', bn.x + bn.w / 2, bn.y - 8, 11, PALETTE.brassLight);
    }
  }
}

/** The desk: lamp pool, abacus order, letters, music box, jammed drawer. */
function drawDesk(ctx, state, t) {
  const d = LAYOUT.desk;
  glow(ctx, 536, 420, 210, 'rgba(255,184,92,0.4)', 0.55 + 0.06 * Math.sin(t * 5));
  panel(ctx, d.x, d.y, d.w, 16, PALETTE.woodMid, 4);
  panel(ctx, d.x + 6, d.y + 16, d.w - 12, d.h - 16, PALETTE.woodDark, 4);
  // lamp: base on the desk, stem, green shade, warm pool
  const lp = hotspotById('lamp');
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.ellipse(lp.x + 20, lp.y + 50, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lp.x + 20, lp.y + 48); ctx.lineTo(lp.x + 20, lp.y + 20); ctx.stroke();
  ctx.fillStyle = '#2c6e4a';
  ctx.beginPath();
  ctx.moveTo(lp.x + 1, lp.y + 22); ctx.lineTo(lp.x + 39, lp.y + 22); ctx.lineTo(lp.x + 31, lp.y + 4); ctx.lineTo(lp.x + 9, lp.y + 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
  glow(ctx, lp.x + 20, lp.y + 24, 30, 'rgba(255,220,150,0.8)', 0.9);
  // abacus: beads set 7, 3, 9, 2
  const ab = hotspotById('abacus');
  panel(ctx, ab.x, ab.y, ab.w, ab.h, PALETTE.woodDark, 3);
  const rows = [7, 3, 9, 2];
  rows.forEach((n, r) => {
    ctx.strokeStyle = '#8a8aa0'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ab.x + 3, ab.y + 6 + r * 6); ctx.lineTo(ab.x + ab.w - 3, ab.y + 6 + r * 6); ctx.stroke();
    ctx.fillStyle = PALETTE.brassLight;
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(ab.x + 6 + i * 4.6, ab.y + 6 + r * 6, 1.8, 0, Math.PI * 2); ctx.fill(); }
  });
  // letters + inkwell
  const lt = hotspotById('letters');
  panel(ctx, lt.x, lt.y + 8, lt.w, 16, PALETTE.paper, 2);
  panel(ctx, lt.x + 3, lt.y + 4, lt.w - 6, 14, '#d8cba8', 2);
  const iw = hotspotById('inkwell');
  panel(ctx, iw.x + 4, iw.y + 8, 16, 14, '#1c1a26', 3);
  // music box
  const mb = hotspotById('musicBox');
  panel(ctx, mb.x, mb.y, mb.w, mb.h, '#7a3b4f', 5);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; rr(ctx, mb.x, mb.y, mb.w, mb.h, 5); ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight;
  ctx.beginPath(); ctx.arc(mb.x + mb.w / 2, mb.y + 15, 7, 0, Math.PI * 2); ctx.fill();
  label(ctx, '♪', mb.x + mb.w / 2, mb.y + 16, 12, '#7a3b4f');
  if (state.flags.musicBoxWound) {
    ctx.fillStyle = PALETTE.moonGlow;
    for (let i = 0; i < 3; i++) {
      const phase = (t * 0.4 + i / 3) % 1;
      ctx.globalAlpha = 1 - phase;
      label(ctx, '♪', mb.x + 14 + i * 20, mb.y - 6 - phase * 26, 14, PALETTE.moonGlow);
    }
    ctx.globalAlpha = 1;
  }
  // drawer
  const dr = hotspotById('deskDrawer');
  panel(ctx, dr.x, dr.y, dr.w, dr.h, state.flags.drawerOpen ? '#241a20' : PALETTE.woodMid, 4);
  ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 2; rr(ctx, dr.x, dr.y, dr.w, dr.h, 4); ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(dr.x + dr.w / 2, dr.y + dr.h / 2, 5, 0, Math.PI * 2); ctx.fill();
  if (state.flags.drawerOpen && !hasItem(state, 'photo')) {
    glow(ctx, dr.x + dr.w / 2, dr.y + 12, 40, 'rgba(236,210,122,0.5)', 0.8);
    label(ctx, 'photo · fork', dr.x + dr.w / 2, dr.y - 8, 11, PALETTE.brassLight);
  }
}

/** The workbench: oil can, hourglass, toolbox. */
function drawWorkbench(ctx, state, t) {
  const wb = LAYOUT.workbench;
  panel(ctx, wb.x, wb.y, wb.w, 16, '#5d4633', 4);
  panel(ctx, wb.x + 8, wb.y + 16, wb.w - 16, wb.h - 16, '#3b2d33', 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  ctx.strokeRect(wb.x + 20, wb.y + 30, 70, 60);
  ctx.strokeRect(wb.x + 110, wb.y + 30, 80, 60);
  // shelf + oil can
  panel(ctx, wb.x + 30, wb.y - 4, 150, 6, PALETTE.woodMid, 2);
  if (!hasItem(state, 'oilcan')) {
    const oc = hotspotById('oilCan');
    panel(ctx, oc.x + 6, oc.y + 14, 24, 26, '#8a4a3a', 4);
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(oc.x + 16, oc.y + 14); ctx.lineTo(oc.x + 30, oc.y + 2); ctx.lineTo(oc.x + 33, oc.y + 6); ctx.lineTo(oc.x + 20, oc.y + 16);
    ctx.closePath(); ctx.fill();
    label(ctx, 'oil', oc.x + 18, oc.y + 28, 9, PALETTE.paper);
  }
  // hourglass
  const hg = hotspotById('hourglass');
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hg.x + 4, hg.y + 4); ctx.lineTo(hg.x + 24, hg.y + 4); ctx.lineTo(hg.x + 16, hg.y + 20);
  ctx.lineTo(hg.x + 24, hg.y + 36); ctx.lineTo(hg.x + 4, hg.y + 36); ctx.lineTo(hg.x + 12, hg.y + 20);
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#e8dcc0';
  const flipped = state.secrets.has('hourglass');
  ctx.beginPath();
  if (flipped) { ctx.moveTo(hg.x + 8, hg.y + 10); ctx.lineTo(hg.x + 20, hg.y + 10); ctx.lineTo(hg.x + 14, hg.y + 20); }
  else { ctx.moveTo(hg.x + 9, hg.y + 33); ctx.lineTo(hg.x + 19, hg.y + 33); ctx.lineTo(hg.x + 14, hg.y + 24); }
  ctx.closePath(); ctx.fill();
  // toolbox
  const tb = hotspotById('toolbox');
  panel(ctx, tb.x, tb.y + 10, tb.w, tb.h - 10, '#6e2434', 4);
  ctx.strokeStyle = '#4a1622'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(tb.x + tb.w / 2, tb.y + 12, 14, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(tb.x + 10, tb.y + 18, 26, 8);
}

/** The recorded ghost-hands replaying at their stations. */
function drawGhosts(ctx, state, t) {
  if (hasGhost(state, 'musicbox')) {
    const s = GHOST_STATIONS.musicbox;
    const a = t * 2.2;
    drawGhostHand(ctx, s.x + Math.cos(a) * 10, s.y + Math.sin(a) * 7, 1, a * 0.4, true);
    echoRings(ctx, s.x, s.y, t);
    label(ctx, 'ghost-hand · winding', s.x, s.y - 34, 10, PALETTE.ghost);
  }
  if (hasGhost(state, 'keypad')) {
    const s = GHOST_STATIONS.keypad;
    const tap = Math.abs(Math.sin(t * 3.2)) * 6;
    drawGhostHand(ctx, s.x - 6, s.y - 4 + tap, 0.85, -0.5, false);
    echoRings(ctx, s.x, s.y, t + 0.4);
    label(ctx, 'ghost-hand · 7-3-9-2', s.x - 30, s.y - 30, 10, PALETTE.ghost);
  }
}

/** Dust motes, lamp warmth, and the vignette that carries the unease. */
function drawEffects(ctx, state, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(240,230,200,0.5)';
  for (let i = 0; i < 42; i++) {
    const x = ((i * 173 + t * (6 + (i % 5))) % 1240) + 20;
    const y = 90 + ((i * 97 + Math.sin(t * 0.5 + i) * 12 + 500) % 480);
    ctx.globalAlpha = 0.12 + 0.2 * Math.abs(Math.sin(t * 0.8 + i * 2.1));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
  const vg = ctx.createRadialGradient(640, 340, 320, 640, 340, 760);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,2,12,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** Hover and keyboard-focus highlights with the hotspot's name. */
function drawHighlights(ctx, state, ui) {
  const drawOne = (id, color) => {
    const h = hotspotById(id);
    if (!h) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    rr(ctx, h.x - 3, h.y - 3, h.w + 6, h.h + 6, 8);
    ctx.stroke();
    ctx.restore();
    const tw = Math.max(70, h.label.length * 8 + 16);
    const tx = Math.min(Math.max(h.x + h.w / 2 - tw / 2, 8), VIEW.width - tw - 8);
    const ty = h.y > 120 ? h.y - 30 : h.y + h.h + 8;
    panel(ctx, tx, ty, tw, 22, 'rgba(16,12,30,0.88)', 6);
    label(ctx, h.label, tx + tw / 2, ty + 11, 12, PALETTE.text);
  };
  if (ui.hoverId) drawOne(ui.hoverId, 'rgba(255,216,140,0.95)');
  if (ui.focusId && ui.focusId !== ui.hoverId) drawOne(ui.focusId, PALETTE.ghost);
}

/** Every hotspot id, for tests and the focus ring's starting point. */
export function allHotspotIds() {
  return HOTSPOTS.map((h) => h.id);
}
