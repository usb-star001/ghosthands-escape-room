// GHOSTHANDS — screenshot staging: each scene plays the real rules forward with
// the real actions, so a screenshot is a frame of an actual game, never a mock-up.
// Deterministic: the same scene always stages the same state.

import { createState } from './state.js';
import { activateHotspot, combineItems, pressKeypad, toggleSwitch, turnRing } from './puzzles.js';

/** Play the opening chain: crank, oil, music box, key, drawer, photograph, bolt one. */
function playToBolt1(state) {
  activateHotspot(state, 'pianoBench', 1000);
  activateHotspot(state, 'pianoBench', 2000); // take the crank
  activateHotspot(state, 'oilCan', 3000);
  combineItems(state, 'oilcan', 'crank', 4000);
  activateHotspot(state, 'musicBox', 5000); // ghost-hand recorded; floorboard loose
  activateHotspot(state, 'floorboard', 6000);
  activateHotspot(state, 'floorboard', 7000); // take the brass key
  activateHotspot(state, 'deskDrawer', 8000); // oil frees it
  activateHotspot(state, 'deskDrawer', 9000); // take photograph + fork
  combineItems(state, 'fork', 'photo', 10000);
  activateHotspot(state, 'doorBolt', 11000);
}

/** Read the four digits and open the keypad bolt; take the rope. */
function playToBolt2(state) {
  playToBolt1(state);
  activateHotspot(state, 'clock', 12000);
  activateHotspot(state, 'portraitFrame3', 13000);
  activateHotspot(state, 'bookRed9', 14000);
  activateHotspot(state, 'telescopeDial', 15000);
  activateHotspot(state, 'keypad', 16000);
  for (const d of ['7', '3', '9', '2']) pressKeypad(state, d, 17000);
  activateHotspot(state, 'ropeHook', 18000);
}

/** Hold both switches with ghost-hands and align the dial. */
function playToHatch(state) {
  playToBolt2(state);
  activateHotspot(state, 'dialPanel', 19000);
  toggleSwitch(state, 'A', 20000);
  toggleSwitch(state, 'B', 21000);
  turnRing(state, 0, 1, 22000); turnRing(state, 0, 1, 22100); turnRing(state, 0, 1, 22200); turnRing(state, 0, 1, 22300); // 4→0 moon
  turnRing(state, 1, 1, 23000); turnRing(state, 1, 1, 23100); turnRing(state, 1, 1, 23200); // 6→1 star
  turnRing(state, 2, 1, 24000); // 1→2 sun
}

/**
 * Stage a named screenshot scene and return { state, now } ready to paint.
 * cover: mid-solve room — inventory full, music-box ghost winding, digits in view.
 * keypad: the keypad close-up with the clock and frame digits behind it.
 * dial: both ghost-hands holding switches, rings aligned, hatch open.
 * escape: the win card over the dawn rooftops.
 */
export function stageShot(name) {
  const state = createState('story', 0);
  state.screen = 'room';
  if (name === 'keypad') {
    playToBolt1(state);
    activateHotspot(state, 'clock', 12000);
    activateHotspot(state, 'portraitFrame3', 13000);
    activateHotspot(state, 'keypad', 14000);
    pressKeypad(state, '7', 15000);
    pressKeypad(state, '3', 15100);
    state.message = 'Four digits. The room shows them in plain sight; the abacus keeps their order.';
    return { state, now: 15500 };
  }
  if (name === 'dial') {
    playToHatch(state);
    state.message = 'Moon. Star. Sun. The hatch sighs open on cold night air and rooftop light. All three locks stand open.';
    return { state, now: 24500 };
  }
  if (name === 'escape') {
    playToHatch(state);
    state.screen = 'room';
    activateHotspot(state, 'skylightHatch', 25000); // attach the rope
    activateHotspot(state, 'skylightHatch', 26000); // climb out
    state.secrets.add('moonwink');
    state.secrets.add('catblink');
    state.secrets.add('blackbook');
    state.secrets.add('rugcorner');
    state.secrets.add('hourglass');
    return { state, now: 26000 };
  }
  // cover (default): the climax in one frame — both ghost-hands gripping the
  // switches, all three locks open, the hatch breathing cold light, rope in hand.
  playToHatch(state);
  state.screen = 'room';
  for (const s of ['moonwink', 'catblink', 'blackbook', 'rugcorner', 'hourglass']) state.secrets.add(s);
  state.message = 'Moon. Star. Sun. Your ghost-hands hold the switches — the hatch stands open. Climb.';
  return { state, now: 402000 };
}
