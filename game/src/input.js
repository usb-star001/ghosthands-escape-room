// GHOSTHANDS — input: pointer hit-testing and a keyboard focus ring that moves
// screen-relative (Right goes to a hotspot further right on screen, and so on),
// derived from the hotspots' own screen centres. The tests assert that mapping.

import { HOTSPOTS, hotspotCenter } from './room.js';

/** The hotspot under a point: the smallest rect containing it wins, so small
 *  objects sitting on big furniture (the red book on the shelf) stay clickable. */
export function hotspotAt(x, y) {
  let best = null;
  let bestArea = Infinity;
  for (const h of HOTSPOTS) {
    if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) {
      const area = h.w * h.h;
      if (area < bestArea) { best = h; bestArea = area; }
    }
  }
  return best;
}

/**
 * The nearest hotspot in a screen direction from `fromId`: candidates must lie
 * strictly that way on screen; the score favours alignment, then distance.
 * Returns the hotspot id, or null when nothing lies that way.
 */
export function nearestInDirection(fromId, dirX, dirY) {
  const from = HOTSPOTS.find((h) => h.id === fromId);
  if (!from) return null;
  const c = hotspotCenter(from);
  let best = null;
  let bestScore = Infinity;
  for (const h of HOTSPOTS) {
    if (h.id === fromId) continue;
    const o = hotspotCenter(h);
    const dx = o.x - c.x;
    const dy = o.y - c.y;
    if (dirX !== 0 && Math.sign(dx) !== dirX) continue;
    if (dirY !== 0 && Math.sign(dy) !== dirY) continue;
    const along = Math.abs(dirX !== 0 ? dx : dy);
    const across = Math.abs(dirX !== 0 ? dy : dx);
    const score = along + across * 2.5;
    if (score < bestScore) { bestScore = score; best = h.id; }
  }
  return best;
}

/** Map a keyboard key to a focus direction, or null. WASD and arrows agree. */
export function directionForKey(key) {
  switch (key) {
    case 'ArrowRight': case 'd': case 'D': return { x: 1, y: 0 };
    case 'ArrowLeft': case 'a': case 'A': return { x: -1, y: 0 };
    case 'ArrowDown': case 's': case 'S': return { x: 0, y: 1 };
    case 'ArrowUp': case 'w': case 'W': return { x: 0, y: -1 };
    default: return null;
  }
}

/** Convert a pointer event's client coordinates into logical canvas coordinates. */
export function toLogical(canvas, clientX, clientY, view) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (view.width / rect.width),
    y: (clientY - rect.top) * (view.height / rect.height),
  };
}
