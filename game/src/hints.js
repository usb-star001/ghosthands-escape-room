// GHOSTHANDS — the hint system: three tiers per stage, offered only once the room stalls.
// Tier 1 points at a place, tier 2 names the action, tier 3 gives the exact steps.
// A hint is available only after TIMING.hintStallSeconds without progress, and taking
// one restarts the stall — the room helps, but it makes you sit with the puzzle first.

import { TIMING } from './config.js';
import { stageOf } from './state.js';

/** Three hint tiers for every solve stage. */
export const HINTS = {
  crank: [
    'Something in the room winds the music box. Musicians keep tools near their instruments.',
    'The piano bench is a container. Open it.',
    'Click the piano bench twice: once to open it, once to take the crank handle.',
  ],
  oil: [
    'Rust answers to one thing in this loft, and it sits on a shelf.',
    'Take the oil can from the workbench shelf, then combine it with the crank.',
    'Click the oil can to take it. In the inventory, click the oil can, then click the crank handle.',
  ],
  musicbox: [
    'The crank fits one socket in this room.',
    'Use the oiled crank on the music box on the desk.',
    'Select the crank handle, then click the music box. Listen for what the music loosens.',
  ],
  key: [
    'The music moved something low. The atlas marked it with a star.',
    'A floorboard popped loose. Lift it.',
    'Click the floorboard in the middle of the floor twice: once to lift it, once to take the brass key.',
  ],
  drawer: [
    'Swollen wood and rust yield to the same kindness.',
    'The oil can frees the desk drawer, the way it freed the crank.',
    'Select the oil can and click the desk drawer, then click the drawer again to take the photograph and tuning fork.',
  ],
  photo: [
    'The inventor\'s portrait shows two objects held together on purpose.',
    'The tuning fork\'s hum wakes hidden ink. Combine fork and photograph.',
    'In the inventory, click the tuning fork, then click the torn photograph. Read the three symbols.',
  ],
  bolt1: [
    'The brass key has one lock waiting for it.',
    'Use the brass key on the door\'s brass bolt.',
    'Select the brass key, then click the brass bolt on the door (or click the bolt with the key in hand).',
  ],
  digits: [
    'Four objects in this room each show one bright digit. The abacus keeps their order.',
    'Read the clock, the numbered frame, the red book, and the telescope dial.',
    'Examine: wall clock (7), numbered frame (3), red book (9), telescope dial (2). The abacus sets the order: 7-3-9-2.',
  ],
  keypad: [
    'The keypad wants the room\'s four digits.',
    'Enter the digits in abacus order.',
    'Open the keypad and press 7, 3, 9, 2.',
  ],
  rope: [
    'The way out is up. Climbers keep their rope by the window.',
    'Take the coiled rope from its hook beside the window.',
    'Click the coiled rope on the hook to the right of the window.',
  ],
  ghosts: [
    'Two switches, three rings, one pair of hands. The blueprint said the room remembers.',
    'Your recorded ghost-hands can hold the switches: the music-box hand and the keypad hand.',
    'Open the dial panel. Click the left switch (your music-box ghost holds it), then the right switch (your keypad ghost holds it).',
  ],
  dial: [
    'The photograph and the star chart agree on three symbols.',
    'With both switches held, turn each ring to its symbol.',
    'Turn the rings to moon, star, sun — left to right. Click a ring to turn it; Shift-click turns it back.',
  ],
  escape: [
    'The hatch is open and the rope is ready.',
    'Attach the rope to the hatch, then climb.',
    'Select the rope and click the skylight hatch, then click the hatch again to climb out.',
  ],
  done: ['You are out. The room keeps your hands a while longer.', '', ''],
};

/** True when a hint may be offered: right mode, and the room has stalled long enough. */
export function hintAvailable(state, now = 0) {
  if (state.mode === 'purist') return false;
  if (state.flags.escaped) return false;
  const sinceProgress = (now - state.lastProgressAt) / 1000;
  const sinceHint = (now - state.lastHintAt) / 1000;
  return sinceProgress >= TIMING.hintStallSeconds && sinceHint >= TIMING.hintStallSeconds;
}

/** Seconds until the next hint unlocks (0 when one is ready). */
export function hintCooldown(state, now = 0) {
  if (state.mode === 'purist') return Infinity;
  const sinceProgress = (now - state.lastProgressAt) / 1000;
  const sinceHint = (now - state.lastHintAt) / 1000;
  return Math.max(0, TIMING.hintStallSeconds - Math.min(sinceProgress, sinceHint));
}

/** Take the next hint tier for the current stage; returns its text, or null if locked. */
export function nextHint(state, now = 0) {
  if (!hintAvailable(state, now)) return null;
  const tiers = HINTS[stageOf(state)] ?? HINTS.done;
  const tier = Math.min(state.hintTier, 2);
  state.hintTier = Math.min(state.hintTier + 1, 3);
  state.hintsUsed += 1;
  state.lastHintAt = now;
  const text = tiers[tier];
  state.message = `Hint ${tier + 1} of 3: ${text}`;
  state.messageKind = 'hint';
  return { text, tier: tier + 1, sound: 'hint' };
}
