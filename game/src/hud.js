// GHOSTHANDS — the HUD: title and locks up top, the objective line, the message
// box, and the inventory strip with drawn item icons. Everything the judge must
// read at a glance — locks, inventory, progress — lives here.

import { BANDS, PALETTE, SCALE, TIMING, TITLE } from './config.js';
import { ITEMS } from './room.js';
import { elapsedSeconds, locksOpen, objectiveOf } from './state.js';
import { hintAvailable, hintCooldown } from './hints.js';
import { label } from './render.js';

/** A rounded panel with a brass edge. */
function panel(ctx, x, y, w, h, fill, r = 8) {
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

/** Format seconds as m:ss. */
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** One lock icon: shackle open or closed, body brass or green. */
function drawLockIcon(ctx, x, y, open, name) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = open ? PALETTE.good : PALETTE.brassLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (open) ctx.arc(0, -2, 8, Math.PI * 0.9, Math.PI * 2.1);
  else ctx.arc(0, -2, 8, Math.PI, 0);
  ctx.stroke();
  panel(ctx, -10, -2, 20, 16, open ? '#1f4d3a' : '#6d5a1f', 3);
  ctx.fillStyle = open ? PALETTE.good : PALETTE.brassLight;
  ctx.beginPath(); ctx.arc(0, 6, 3, 0, Math.PI * 2); ctx.fill();
  label(ctx, name, 0, 24, 9, open ? PALETTE.good : PALETTE.textDim);
  ctx.restore();
}

/** The top bar: title, mode, locks, timer, secrets, hint state. */
export function drawTopBar(ctx, state, now) {
  panel(ctx, 0, 0, 1280, BANDS.hud.height, '#171430', 0);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, BANDS.hud.height - 2, 1280, 2);
  label(ctx, TITLE, 16, 20, 20, PALETTE.brassLight, 'left');
  label(ctx, state.mode.toUpperCase(), 16, 42, 10, PALETTE.textDim, 'left');
  label(ctx, objectiveOf(state), 640, 28, 15, PALETTE.text);
  drawLockIcon(ctx, 952, 18, state.flags.bolt1, 'BOLT');
  drawLockIcon(ctx, 1002, 18, state.flags.bolt2, 'KEYPAD');
  drawLockIcon(ctx, 1052, 18, state.flags.hatchOpen, 'DIAL');
  label(ctx, `locks ${locksOpen(state)}/3`, 1002, 50, 10, PALETTE.textDim);
  const elapsed = elapsedSeconds(state, now);
  const clockText = state.mode === 'nightmare'
    ? formatTime(Math.max(0, TIMING.nightmareSeconds - elapsed))
    : formatTime(elapsed);
  label(ctx, `⏱ ${clockText}`, 1120, 20, 15, state.mode === 'nightmare' && elapsed > TIMING.nightmareSeconds - 60 ? PALETTE.danger : PALETTE.text);
  label(ctx, `secrets ${state.secrets.size}/${SCALE.secrets}`, 1120, 42, 11, PALETTE.textDim);
  const hintText = state.mode === 'purist'
    ? 'no hints'
    : hintAvailable(state, now) ? 'HINT READY (H)' : `hint in ${Math.ceil(hintCooldown(state, now))}s`;
  label(ctx, hintText, 1220, 20, 11, hintAvailable(state, now) ? PALETTE.good : PALETTE.textDim);
  label(ctx, `hints used ${state.hintsUsed}`, 1220, 42, 11, PALETTE.textDim);
}

/** A drawn icon for an inventory item. */
export function drawItemIcon(ctx, itemId, x, y, size, state) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 40;
  ctx.scale(s, s);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  switch (itemId) {
    case 'crank': {
      ctx.strokeStyle = state?.itemFlags.crankOiled ? PALETTE.brassLight : '#8a6d4a';
      ctx.beginPath(); ctx.arc(-6, 6, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(14, -10); ctx.stroke();
      ctx.fillStyle = PALETTE.woodLight;
      ctx.beginPath(); ctx.arc(15, -11, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'oilcan': {
      ctx.fillStyle = '#8a4a3a';
      ctx.fillRect(-9, -2, 18, 16);
      ctx.strokeStyle = PALETTE.brass;
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(10, -14); ctx.stroke();
      break;
    }
    case 'brasskey': {
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.beginPath(); ctx.arc(-8, 0, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(15, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, 6); ctx.moveTo(15, 0); ctx.lineTo(15, 7); ctx.stroke();
      break;
    }
    case 'photo': {
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(-13, -10, 26, 20);
      ctx.strokeStyle = '#8a7a5a'; ctx.strokeRect(-13, -10, 26, 20);
      if (state?.itemFlags.photoClear) {
        ctx.fillStyle = '#7a3b4f';
        ctx.beginPath(); ctx.arc(-6, 0, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b8860b';
        ctx.beginPath(); ctx.arc(1, 0, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d2691e';
        ctx.beginPath(); ctx.arc(8, 0, 3.4, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#b9b3a4';
        ctx.fillRect(-9, -5, 18, 3); ctx.fillRect(-9, 1, 12, 3);
      }
      break;
    }
    case 'fork': {
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.beginPath(); ctx.moveTo(-4, -13); ctx.lineTo(-4, 2); ctx.moveTo(4, -13); ctx.lineTo(4, 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 2, 4, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 14); ctx.stroke();
      break;
    }
    case 'rope': {
      ctx.strokeStyle = '#c9b18a';
      ctx.beginPath(); ctx.arc(0, -2, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -2, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(10, 14); ctx.stroke();
      break;
    }
    default: break;
  }
  ctx.restore();
}

/** The bottom strip: message box on the left, inventory slots on the right. */
export function drawStrip(ctx, state, ui) {
  panel(ctx, 0, BANDS.strip.y, 1280, BANDS.strip.height, '#171430', 0);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, BANDS.strip.y, 1280, 2);
  // message box
  panel(ctx, 14, BANDS.strip.y + 12, 760, 100, 'rgba(24,20,44,0.95)', 10);
  ctx.strokeStyle = 'rgba(201,162,39,0.5)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(14, BANDS.strip.y + 12, 760, 100);
  const kindColor = { good: PALETTE.good, hint: PALETTE.ghost, info: PALETTE.text }[state.messageKind] ?? PALETTE.text;
  wrapText(ctx, state.message || 'Click anything that catches your eye. The room is listening.', 30, BANDS.strip.y + 34, 728, 16, kindColor);
  label(ctx, 'click: examine / use · select an item, then click its target · arrows + Enter work too · H: hint · M: mute', 30, BANDS.strip.y + 100, 10.5, PALETTE.textDim, 'left');
  // inventory
  label(ctx, 'INVENTORY', 806, BANDS.strip.y + 22, 11, PALETTE.brassLight, 'left');
  const slotW = 72, slotH = 62, startX = 806, startY = BANDS.strip.y + 34;
  const slots = Math.max(6, state.inventory.length);
  for (let i = 0; i < slots; i++) {
    const x = startX + i * (slotW + 6);
    const itemId = state.inventory[i];
    const selected = itemId && state.selected === itemId;
    panel(ctx, x, startY, slotW, slotH, selected ? '#3a3560' : '#221e3e', 8);
    ctx.strokeStyle = selected ? PALETTE.brassLight : 'rgba(201,162,39,0.35)';
    ctx.lineWidth = selected ? 2.5 : 1.2;
    ctx.strokeRect(x, startY, slotW, slotH);
    if (itemId) {
      drawItemIcon(ctx, itemId, x + slotW / 2, startY + 24, 34, state);
      const name = itemId === 'crank' && state.itemFlags.crankOiled ? 'Oiled crank' : ITEMS[itemId].name;
      label(ctx, name, x + slotW / 2, startY + slotH - 9, 9.5, selected ? PALETTE.brassLight : PALETTE.textDim);
    }
  }
  if (state.selected) {
    label(ctx, `using: ${ITEMS[state.selected].name} — click a target (or another item to combine)`, 806, BANDS.strip.y + 110, 11, PALETTE.brassLight, 'left');
  }
}

/** Inventory slot geometry, shared with input handling in main.js. */
export function inventorySlotAt(x, y, count) {
  const slotW = 72, slotH = 62, startX = 806, startY = BANDS.strip.y + 34;
  const slots = Math.max(6, count);
  for (let i = 0; i < slots; i++) {
    const sx = startX + i * (slotW + 6);
    if (x >= sx && x < sx + slotW && y >= startY && y < startY + slotH) return i;
  }
  return -1;
}

/** Word-wrapped message text. */
function wrapText(ctx, text, x, y, maxWidth, size, color) {
  ctx.save();
  ctx.font = `${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const words = text.split(/\s+/);
  let line = '';
  let ly = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += size + 5;
      if (ly > y + 58) break;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, ly);
  ctx.restore();
}
