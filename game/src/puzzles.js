// GHOSTHANDS — the lock chain: every transition the room allows, in one place.
// Each function returns { sound, progress } and writes the message the player reads.
// The chain: crank → oil → music box → floorboard key → drawer → photograph →
// brass bolt → four digits → keypad bolt → ghost-held switches → dial → rope → out.

import { DIAL_SYMBOLS, DIAL_TARGET, DIGIT_CLUES, ITEMS, KEYPAD_CODE, hotspotById } from './room.js';
import { addItem, hasGhost, hasItem, markProgress, recordGhost } from './state.js';
import { TIMING } from './config.js';

/** Set the message line and package a transition result. */
function say(state, text, sound = 'click', progress = false, now = 0) {
  state.message = text;
  state.messageKind = progress ? 'good' : 'info';
  if (progress) markProgress(state, now);
  return { sound, progress };
}

/** Examine a hotspot: flavour, digit clues, secrets, and state-dependent text. */
export function examine(state, id, now = 0) {
  const h = hotspotById(id);
  if (!h) return say(state, 'Nothing there.', 'click', false, now);
  state.examineCounts[id] = (state.examineCounts[id] ?? 0) + 1;
  const count = state.examineCounts[id];

  if (DIGIT_CLUES[id]) {
    const fresh = !state.cluesSeen.has(id);
    state.cluesSeen.add(id);
    const noted = ` Digit noted: ${DIGIT_CLUES[id]} (${state.cluesSeen.size} of 4).`;
    return say(state, h.text + noted, fresh ? 'clue' : 'click', fresh, now);
  }

  const secret = secretFor(state, id, count);
  if (secret) return secret;

  if (id === 'door') {
    if (state.flags.bolt1 && state.flags.bolt2 && !state.flags.doorChecked) {
      state.flags.doorChecked = true;
      return say(state, 'Both bolts slide back — and the stairwell beyond is choked with fallen beams. The door was never the way out. The skylight is.', 'open', true, now);
    }
    if (state.flags.doorChecked) return say(state, 'The beams are not moving. Up, then: ladder, hatch, rope, roof.', 'click', false, now);
  }
  if (id === 'floorboard' && state.flags.floorboardLoose && !state.flags.floorboardOpen) {
    return say(state, 'The floorboard sits a finger\'s width proud of its neighbours, humming faintly with the music box\'s last note. It lifts.', 'click', false, now);
  }
  if (id === 'gearWall' && state.flags.musicBoxWound) {
    return say(state, 'The gear wall turns slowly now, driven by the music box below. One gear is shaped like a hand.', 'click', false, now);
  }
  if (id === 'pianoKeys') return say(state, h.text, 'piano', false, now);
  return say(state, h.text, 'click', false, now);
}

/** The 8 secrets: small discoveries the room rewards without requiring. */
function secretFor(state, id, count) {
  const grant = (secretId, text) => {
    if (state.secrets.has(secretId)) return null;
    state.secrets.add(secretId);
    return say(state, `${text}  (Secret ${state.secrets.size} of 8.)`, 'secret', true, 0);
  };
  if (id === 'moon' && count >= 3) return grant('moonwink', 'The moon winks. Somewhere in the loft, a cat approves.');
  if (id === 'portraitCat' && count >= 2) return grant('catblink', 'The cat in the portrait blinks, slowly, the way cats forgive.');
  if (id === 'bookBlack') return grant('blackbook', 'Inside the black book, one line is underlined: "Every hand that solves leaves a hand behind."');
  if (id === 'metronome' && count >= 3) return grant('metronome', 'The metronome settles into a steady tick, keeping time for hands that are not yours.');
  if (id === 'hourglass') return grant('hourglass', 'You flip the hourglass. The sand falls upward for one impossible second, then behaves.');
  if (id === 'rug') return grant('rugcorner', 'Under the rug\'s corner, initials are carved into the floorboards — dozens, each pair a tenant who got out.');
  if (id === 'telescope' && state.flags.bolt2) return grant('dawnwatch', 'Through the telescope: the first grey line of dawn. The room is running out of night to keep you in.');
  return null;
}

/** Take an item from its hotspot. */
export function takeFrom(state, id, now = 0) {
  const h = hotspotById(id);
  if (!h?.item) return examine(state, id, now);
  if (addItem(state, h.item)) {
    return say(state, `Taken: ${ITEMS[h.item].name}. ${ITEMS[h.item].blurb}`, 'pickup', true, now);
  }
  return say(state, 'Already taken. The hook remembers the weight.', 'click', false, now);
}

/** Combine two inventory items: the two true pairs, and honest refusals for the rest. */
export function combineItems(state, a, b, now = 0) {
  const pair = [a, b].sort().join('+');
  if (pair === 'crank+oilcan' && !state.itemFlags.crankOiled) {
    state.itemFlags.crankOiled = true;
    return say(state, 'Oil creeps into the crank\'s joint. It turns now — smooth, willing, almost eager.', 'combine', true, now);
  }
  if (pair === 'fork+photo' && !state.itemFlags.photoClear) {
    state.itemFlags.photoClear = true;
    return say(state, 'The fork hums against the photograph. Hidden ink wakes: three symbols in a row — moon, star, sun. The dial\'s answer.', 'combine', true, now);
  }
  if (pair === 'crank+oilcan') return say(state, 'The crank already turns freely.', 'click', false, now);
  if (pair === 'fork+photo') return say(state, 'The ink has already woken: moon, star, sun.', 'click', false, now);
  return say(state, 'Those two have nothing to say to each other.', 'fail', false, now);
}

/** Use a carried item on a hotspot. */
export function useItemOn(state, itemId, hotspotId, now = 0) {
  if (!hasItem(state, itemId)) return say(state, 'You are not carrying that.', 'fail', false, now);
  const f = state.flags;

  if (itemId === 'crank' && hotspotId === 'musicBox') return windMusicBox(state, now);
  if (itemId === 'oilcan' && hotspotId === 'musicBox') return say(state, 'Oil the crank, not the box. The box is innocent.', 'click', false, now);
  if (itemId === 'oilcan' && hotspotId === 'deskDrawer') return openDrawer(state, now);
  if (itemId === 'brasskey' && hotspotId === 'doorBolt') return openBolt1(state, now);
  if (itemId === 'rope' && hotspotId === 'skylightHatch') return attachRope(state, now);
  if (itemId === 'photo' && hotspotId === 'dialPanel') {
    return say(state, state.itemFlags.photoClear
      ? 'The photograph\'s ink is clear: moon, star, sun — left ring to right.'
      : 'The photograph shows the loft from above, but its ink sleeps. Something that hums could wake it.', 'click', false, now);
  }
  if (itemId === 'fork' && hotspotId === 'photo') return combineItems(state, 'fork', 'photo', now);
  return say(state, `The ${ITEMS[itemId].name.toLowerCase()} does not fit there.`, 'fail', false, now);
}

/** Wind the music box: needs the oiled crank; records the first ghost-hand. */
export function windMusicBox(state, now = 0) {
  if (!state.itemFlags.crankOiled) {
    return say(state, 'The crank will not turn — rust has it by the joint. Oil would free it.', 'fail', false, now);
  }
  if (state.flags.musicBoxWound) {
    if (!state.secrets.has('secondMelody')) {
      state.secrets.add('secondMelody');
      return say(state, 'Wound again, the music box plays a different melody — slower, in a minor key, for hands that stay.  (Secret ' + state.secrets.size + ' of 8.)', 'musicbox2', true, now);
    }
    return say(state, 'The music box plays its first melody again. The floorboard hums along.', 'musicbox', false, now);
  }
  state.flags.musicBoxWound = true;
  state.flags.floorboardLoose = true;
  recordGhost(state, 'musicbox');
  return say(state, 'The music box plays eight bright notes. A floorboard pops loose — and a translucent hand stays at the crank, winding on without you. The room has recorded your hand.', 'musicbox', true, now);
}

/** Free the jammed desk drawer with oil; inside: the photograph and the tuning fork. */
export function openDrawer(state, now = 0) {
  if (state.flags.drawerOpen) return lootDrawer(state, now);
  if (!hasItem(state, 'oilcan')) return say(state, 'The drawer is jammed fast. Oil would free it; force would only splinter it.', 'fail', false, now);
  state.flags.drawerOpen = true;
  return say(state, 'Oil along the drawer\'s runners. It sighs open: a torn photograph and a tuning fork, kept together on purpose.', 'open', true, now);
}

/** Take the drawer's contents once it stands open. */
export function lootDrawer(state, now = 0) {
  const tookPhoto = addItem(state, 'photo');
  const tookFork = addItem(state, 'fork');
  if (tookPhoto || tookFork) {
    return say(state, 'Taken: torn photograph and tuning fork. The portrait showed them together for a reason.', 'pickup', true, now);
  }
  return say(state, 'The drawer is empty now, except for a smell of cedar.', 'click', false, now);
}

/** Open the door's brass bolt with the brass key. */
export function openBolt1(state, now = 0) {
  if (state.flags.bolt1) return say(state, 'The brass bolt already stands open.', 'click', false, now);
  if (!hasItem(state, 'brasskey')) return say(state, 'The bolt wants its brass key.', 'fail', false, now);
  state.flags.bolt1 = true;
  return say(state, 'The brass key turns like it was oiled yesterday. Bolt one slides back. The keypad bolt remains.', 'unlock', true, now);
}

/** Press a keypad digit; the fourth digit submits. */
export function pressKeypad(state, digit, now = 0) {
  if (state.keypadEntry.length >= 4) return say(state, 'Four digits only. The keypad waits.', 'beep', false, now);
  state.keypadEntry += digit;
  if (state.keypadEntry.length < 4) return { sound: 'beep', progress: false };
  return submitKeypad(state, now);
}

/** Submit the keypad code: right code + brass bolt open records the second ghost-hand. */
export function submitKeypad(state, now = 0) {
  const entry = state.keypadEntry;
  state.keypadEntry = '';
  if (entry !== KEYPAD_CODE) {
    return say(state, 'The keypad blinks red and clears. The room\'s digits, in abacus order — the room is showing them in plain sight.', 'fail', false, now);
  }
  if (!state.flags.bolt1) {
    return say(state, 'The keypad accepts the code — but the brass bolt still holds the door, and the keypad bolt will not move out of turn.', 'fail', false, now);
  }
  if (state.flags.bolt2) return say(state, 'The keypad bolt already stands open. Your ghost-hand still hovers over the keys.', 'click', false, now);
  state.flags.bolt2 = true;
  recordGhost(state, 'keypad');
  state.screen = 'room';
  return say(state, 'Bolt two slides back. And at the keypad, a translucent hand remains, pressing 7-3-9-2 forever. Your second recorded hand. Check the door.', 'unlock', true, now);
}

/** Hold or release a dial switch; only a recorded ghost-hand can hold one. */
export function toggleSwitch(state, which, now = 0) {
  const station = which === 'A' ? 'musicbox' : 'keypad';
  const flag = which === 'A' ? 'switchA' : 'switchB';
  if (state.flags[flag]) {
    state.flags[flag] = false;
    return say(state, `The ghost-hand leaves the ${which === 'A' ? 'left' : 'right'} switch. It springs back with a click.`, 'click', false, now);
  }
  if (!hasGhost(state, station)) {
    return say(state, which === 'A'
      ? 'The switch springs back. It needs a hand that stays — the hand that wound the music box, if the room kept it.'
      : 'The switch springs back. It needs a hand that stays — the hand that solved the keypad, if the room kept it.', 'fail', false, now);
  }
  state.flags[flag] = true;
  const both = state.flags.switchA && state.flags.switchB;
  return say(state, both
    ? 'Both switches held by ghost-hands. The dial rings are free to turn. Moon, star, sun.'
    : `Your ${station === 'musicbox' ? 'music-box' : 'keypad'} ghost-hand settles onto the ${which === 'A' ? 'left' : 'right'} switch and holds.`, 'ghost', true, now);
}

/** Turn a dial ring; rings move only while both switches are ghost-held. */
export function turnRing(state, ring, dir = 1, now = 0) {
  if (!(state.flags.switchA && state.flags.switchB)) {
    return say(state, 'The ring will not budge. Two switches must be held while a third hand turns — and the room is keeping two of yours.', 'fail', false, now);
  }
  state.dial[ring] = (state.dial[ring] + dir + DIAL_SYMBOLS.length) % DIAL_SYMBOLS.length;
  const aligned = state.dial.every((v, i) => v === DIAL_TARGET[i]);
  if (aligned && !state.flags.hatchOpen) {
    state.flags.hatchOpen = true;
    return say(state, 'Moon. Star. Sun. The hatch sighs open on cold night air and rooftop light. All three locks stand open.', 'unlock', true, now);
  }
  return { sound: 'tick', progress: false };
}

/** Attach the rope to the open hatch. */
export function attachRope(state, now = 0) {
  if (!state.flags.hatchOpen) return say(state, 'The hatch is still locked. Rope first needs an open sky.', 'fail', false, now);
  if (!hasItem(state, 'rope')) return say(state, 'You need the skylight rope. The loft keeps one by the window.', 'fail', false, now);
  if (state.flags.ropeAttached) return say(state, 'The rope already hangs from the hatch, knotted and ready.', 'click', false, now);
  state.flags.ropeAttached = true;
  return say(state, 'The rope knots to the hatch frame and uncoils down the ladder. One climb between you and the roof.', 'open', true, now);
}

/** Climb out: the escape itself. */
export function escape(state, now = 0) {
  if (!state.flags.ropeAttached) return say(state, 'Not yet. The hatch, the rope, then the climb.', 'fail', false, now);
  state.flags.escaped = true;
  state.finishedAt = now;
  state.screen = 'win';
  return say(state, 'You climb past your own ghost-hands, still holding their switches, still winding, still pressing 7-3-9-2. The roof is cold and enormous and yours.', 'escape', true, now);
}

/** Nightmare clock: true when the loft's ten minutes have run out. */
export function checkTimeout(state, now = 0) {
  if (state.mode !== 'nightmare' || state.flags.escaped) return false;
  if ((now - state.startedAt) / 1000 >= TIMING.nightmareSeconds) {
    state.screen = 'fail';
    state.finishedAt = now;
    state.message = 'The last candle gutters. The loft folds its hands — all of them — and keeps you.';
    return true;
  }
  return false;
}

/**
 * The one entry point for a click on a hotspot: a selected item is used on it,
 * otherwise the hotspot's own action runs (containers open, panels open, items take).
 */
export function activateHotspot(state, id, now = 0) {
  if (state.selected) {
    const item = state.selected;
    state.selected = null;
    return useItemOn(state, item, id, now);
  }
  const h = hotspotById(id);
  if (!h) return say(state, 'Nothing there.', 'click', false, now);
  const f = state.flags;

  if (id === 'pianoBench') {
    if (!f.benchOpen) {
      f.benchOpen = true;
      return say(state, 'The bench lid lifts: sheet music, spare strings — and a brass crank handle, rusted at the joint.', 'open', true, now);
    }
    if (!hasItem(state, 'crank')) {
      addItem(state, 'crank');
      return say(state, 'Taken: crank handle. It fits the music box — once the rust lets go.', 'pickup', true, now);
    }
    return say(state, 'Sheet music and spare strings. The crank was the treasure.', 'click', false, now);
  }
  if (id === 'floorboard') {
    if (!f.floorboardLoose) return examine(state, id, now);
    if (!f.floorboardOpen) {
      f.floorboardOpen = true;
      return say(state, 'The loose floorboard lifts. Beneath it, in a felt-lined hollow: a heavy brass key.', 'open', true, now);
    }
    if (!hasItem(state, 'brasskey')) {
      addItem(state, 'brasskey');
      return say(state, 'Taken: brass key. Heavy, warm, and exactly the door bolt\'s shape.', 'pickup', true, now);
    }
    return say(state, 'The hollow under the floorboard is empty now.', 'click', false, now);
  }
  if (id === 'deskDrawer') {
    if (!f.drawerOpen) return hasItem(state, 'oilcan') ? openDrawer(state, now) : examine(state, id, now);
    return lootDrawer(state, now);
  }
  if (id === 'musicBox') {
    if (hasItem(state, 'crank')) return windMusicBox(state, now);
    return examine(state, id, now);
  }
  if (id === 'doorBolt') {
    if (hasItem(state, 'brasskey')) return openBolt1(state, now);
    return examine(state, id, now);
  }
  if (id === 'keypad') {
    state.screen = 'keypad';
    return say(state, f.bolt2 ? 'The keypad bolt stands open. Your ghost-hand still presses the code.' : 'Four digits. The room shows them in plain sight; the abacus keeps their order.', 'open', false, now);
  }
  if (id === 'dialPanel') {
    state.screen = 'dial';
    return say(state, 'The dial panel: three rings, two hold-switches, and a hatch that wants moon, star, sun.', 'open', false, now);
  }
  if (id === 'skylightHatch') {
    if (f.ropeAttached) return escape(state, now);
    if (f.hatchOpen && hasItem(state, 'rope')) return attachRope(state, now);
    state.screen = 'dial';
    return say(state, 'The hatch and its dial panel. Three rings. Two switches. More hands than you have — unless the room kept yours.', 'open', false, now);
  }
  if (id === 'switchA') return toggleSwitch(state, 'A', now);
  if (id === 'switchB') return toggleSwitch(state, 'B', now);
  if (h.kind === 'take') return takeFrom(state, id, now);
  return examine(state, id, now);
}
