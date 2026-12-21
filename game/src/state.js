// GHOSTHANDS — the game state: one object every rule reads and writes.
// puzzles.js mutates it through small named transitions; render.js only reads it.

import { TIMING } from './config.js';
import { DIAL_START } from './room.js';

/** The solve stages in order; the objective line and the hint table key off these. */
export const STAGES = [
  'crank', 'oil', 'musicbox', 'key', 'drawer', 'photo',
  'bolt1', 'digits', 'keypad', 'rope', 'ghosts', 'dial', 'escape', 'done',
];

/** A fresh game in the chosen mode. `now` is injected so tests control the clock. */
export function createState(mode = 'story', now = 0) {
  return {
    mode,
    screen: 'title', // title | room | keypad | dial | win | fail
    inventory: [],
    selected: null,
    itemFlags: { crankOiled: false, photoClear: false },
    flags: {
      benchOpen: false, musicBoxWound: false, floorboardLoose: false, floorboardOpen: false,
      drawerOpen: false, bolt1: false, bolt2: false, doorChecked: false,
      switchA: false, switchB: false, hatchOpen: false, ropeAttached: false, escaped: false,
    },
    ghosts: [], // { station: 'musicbox' | 'keypad' } — recorded hands that replay
    dial: [...DIAL_START],
    keypadEntry: '',
    cluesSeen: new Set(),
    secrets: new Set(),
    examineCounts: {},
    hintsUsed: 0,
    hintTier: 0,
    startedAt: now,
    lastProgressAt: now,
    lastHintAt: -Infinity,
    finishedAt: null,
    message: '',
    messageKind: 'info',
  };
}

/** True when the player carries the item. */
export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

/** Add an item once; returns true when it was newly taken. */
export function addItem(state, itemId) {
  if (hasItem(state, itemId)) return false;
  state.inventory.push(itemId);
  return true;
}

/** Record a ghost-hand at a station (once per station). */
export function recordGhost(state, station) {
  if (state.ghosts.some((g) => g.station === station)) return false;
  state.ghosts.push({ station });
  return true;
}

/** True when a ghost-hand replays at the station. */
export function hasGhost(state, station) {
  return state.ghosts.some((g) => g.station === station);
}

/** How many of the three locks stand open. */
export function locksOpen(state) {
  return [state.flags.bolt1, state.flags.bolt2, state.flags.hatchOpen].filter(Boolean).length;
}

/** The current solve stage, derived from flags so it can never disagree with them. */
export function stageOf(state) {
  const f = state.flags;
  if (f.escaped) return 'done';
  if (!hasItem(state, 'crank') && !f.benchOpen) return 'crank';
  if (!hasItem(state, 'crank')) return 'crank';
  if (!state.itemFlags.crankOiled) return 'oil';
  if (!f.musicBoxWound) return 'musicbox';
  if (!hasItem(state, 'brasskey')) return 'key';
  if (!f.drawerOpen) return 'drawer';
  if (!state.itemFlags.photoClear) return 'photo';
  if (!f.bolt1) return 'bolt1';
  if (state.cluesSeen.size < 4) return 'digits';
  if (!f.bolt2) return 'keypad';
  if (!hasItem(state, 'rope')) return 'rope';
  if (!(f.switchA && f.switchB)) return 'ghosts';
  if (!f.hatchOpen) return 'dial';
  return 'escape';
}

/** The objective line shown under the title: what the room wants next. */
export function objectiveOf(state) {
  const stage = stageOf(state);
  const text = {
    crank: 'Find a way to wind the music box.',
    oil: 'The crank is rusted stiff. Free it.',
    musicbox: 'Wind the music box. Let the room hear it.',
    key: 'The music moved something. Find what it loosened.',
    drawer: 'The desk drawer is jammed. Free it gently.',
    photo: 'The photograph hides its ink. Wake it.',
    bolt1: 'Open the door\'s brass bolt.',
    digits: 'Four digits hide in plain sight. Read the room.',
    keypad: 'The keypad wants the room\'s four digits, in abacus order.',
    rope: 'The skylight needs a rope. The loft keeps one.',
    ghosts: 'Two switches, three rings. Your recorded hands can hold what yours cannot.',
    dial: 'Hold both switches with ghost-hands, then turn the rings: moon, star, sun.',
    escape: 'The hatch is open. Climb.',
    done: 'You are out. The room keeps your hands a while longer.',
  };
  return text[stage] ?? '';
}

/** Seconds elapsed in this run, frozen at the finish. */
export function elapsedSeconds(state, now) {
  const end = state.finishedAt ?? now;
  return Math.max(0, (end - state.startedAt) / 1000);
}

/** The ending earned at escape, plus every badge the run qualifies for. */
export function computeEnding(state, now) {
  const elapsed = elapsedSeconds(state, now);
  const badges = [];
  if (state.secrets.size >= 8) badges.push('The Room Remembers');
  if (state.hintsUsed === 0) badges.push('Flawless Hands');
  if (elapsed <= TIMING.bellEndingSeconds) badges.push('Before the Bell');
  const name = badges[0] ?? 'Dawn Escape';
  return { name, badges, elapsed, secrets: state.secrets.size, hints: state.hintsUsed };
}

/** Mark progress: resets the hint stall clock. Called by every solving transition. */
export function markProgress(state, now) {
  state.lastProgressAt = now;
  state.hintTier = 0;
}
