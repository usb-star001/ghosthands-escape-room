// GHOSTHANDS — headless playtests: the whole lock chain, the endings, the hints,
// the secrets, and the screen-relative keyboard focus, all as a player meets them.

import test from 'node:test';
import assert from 'node:assert/strict';

import { SCALE } from '../game/src/config.js';
import { CLUE_OBJECTS, HOTSPOTS, ITEMS, hotspotCenter } from '../game/src/room.js';
import { computeEnding, createState, locksOpen, stageOf } from '../game/src/state.js';
import {
  activateHotspot, checkTimeout, combineItems, pressKeypad, toggleSwitch, turnRing,
} from '../game/src/puzzles.js';
import { hintAvailable, nextHint } from '../game/src/hints.js';
import { nearestInDirection } from '../game/src/input.js';
import { stageShot } from '../game/src/shots.js';

/** Play the full solution path with an injected clock. */
function solve(state, t0 = 0) {
  let t = t0;
  const step = (fn) => { t += 1000; return fn(t); };
  step((now) => activateHotspot(state, 'pianoBench', now));
  step((now) => activateHotspot(state, 'pianoBench', now));
  step((now) => activateHotspot(state, 'oilCan', now));
  step((now) => combineItems(state, 'oilcan', 'crank', now));
  step((now) => activateHotspot(state, 'musicBox', now));
  step((now) => activateHotspot(state, 'floorboard', now));
  step((now) => activateHotspot(state, 'floorboard', now));
  step((now) => activateHotspot(state, 'deskDrawer', now));
  step((now) => activateHotspot(state, 'deskDrawer', now));
  step((now) => combineItems(state, 'fork', 'photo', now));
  step((now) => activateHotspot(state, 'doorBolt', now));
  for (const id of ['clock', 'portraitFrame3', 'bookRed9', 'telescopeDial']) {
    step((now) => activateHotspot(state, id, now));
  }
  step((now) => activateHotspot(state, 'keypad', now));
  for (const d of ['7', '3', '9', '2']) step((now) => pressKeypad(state, d, now));
  step((now) => activateHotspot(state, 'ropeHook', now));
  step((now) => activateHotspot(state, 'dialPanel', now));
  step((now) => toggleSwitch(state, 'A', now));
  step((now) => toggleSwitch(state, 'B', now));
  for (let i = 0; i < 4; i++) step((now) => turnRing(state, 0, 1, now));
  for (let i = 0; i < 3; i++) step((now) => turnRing(state, 1, 1, now));
  step((now) => turnRing(state, 2, 1, now));
  state.screen = 'room';
  step((now) => activateHotspot(state, 'skylightHatch', now));
  step((now) => activateHotspot(state, 'skylightHatch', now));
  return t;
}

test('scale headline is implemented exactly', () => {
  assert.equal(HOTSPOTS.length, SCALE.hotspots);
  assert.equal(CLUE_OBJECTS.length, SCALE.clueObjects);
  assert.equal(Object.keys(ITEMS).length, SCALE.inventoryItems);
  const ids = new Set(HOTSPOTS.map((h) => h.id));
  assert.equal(ids.size, HOTSPOTS.length, 'hotspot ids are unique');
  for (const h of HOTSPOTS) {
    assert.ok(h.x >= 0 && h.y >= 56 && h.x + h.w <= 1280 && h.y + h.h <= 596, `${h.id} inside the room band`);
    assert.ok(h.text.length > 20, `${h.id} has examine text`);
  }
  for (const id of CLUE_OBJECTS) assert.ok(ids.has(id), `clue object ${id} exists`);
});

test('the full lock chain escapes', () => {
  const state = createState('story', 0);
  state.screen = 'room';
  solve(state);
  assert.equal(state.flags.escaped, true);
  assert.equal(state.screen, 'win');
  assert.equal(locksOpen(state), 3);
  assert.equal(state.ghosts.length, 2);
  assert.equal(stageOf(state), 'done');
});

test('stages advance in order with no soft-lock', () => {
  const state = createState('story', 0);
  state.screen = 'room';
  const seen = [stageOf(state)];
  const track = () => { const s = stageOf(state); if (seen[seen.length - 1] !== s) seen.push(s); };
  let t = 0;
  const act = (id) => { t += 1000; activateHotspot(state, id, t); track(); };
  act('pianoBench'); act('pianoBench'); act('oilCan');
  t += 1000; combineItems(state, 'oilcan', 'crank', t); track();
  act('musicBox'); act('floorboard'); act('floorboard');
  act('deskDrawer'); act('deskDrawer');
  t += 1000; combineItems(state, 'fork', 'photo', t); track();
  act('doorBolt');
  for (const id of ['clock', 'portraitFrame3', 'bookRed9', 'telescopeDial']) act(id);
  act('keypad');
  for (const d of ['7', '3', '9', '2']) { t += 1000; pressKeypad(state, d, t); track(); }
  act('ropeHook');
  t += 1000; toggleSwitch(state, 'A', t); track();
  t += 1000; toggleSwitch(state, 'B', t); track();
  for (let i = 0; i < 4; i++) { t += 1000; turnRing(state, 0, 1, t); }
  for (let i = 0; i < 3; i++) { t += 1000; turnRing(state, 1, 1, t); }
  t += 1000; turnRing(state, 2, 1, t); track();
  state.screen = 'room';
  act('skylightHatch'); act('skylightHatch');
  assert.deepEqual(seen, ['crank', 'oil', 'musicbox', 'key', 'drawer', 'photo', 'bolt1', 'digits', 'keypad', 'rope', 'ghosts', 'dial', 'escape', 'done']);
});

test('wrong keypad code is refused and the entry clears', () => {
  const state = createState('story', 0);
  state.screen = 'room';
  activateHotspot(state, 'pianoBench', 1000);
  activateHotspot(state, 'pianoBench', 2000);
  activateHotspot(state, 'oilCan', 3000);
  combineItems(state, 'oilcan', 'crank', 4000);
  activateHotspot(state, 'musicBox', 5000);
  activateHotspot(state, 'floorboard', 6000);
  activateHotspot(state, 'floorboard', 7000);
  activateHotspot(state, 'doorBolt', 8000);
  activateHotspot(state, 'keypad', 9000);
  for (const d of ['1', '2', '3', '4']) pressKeypad(state, d, 10000);
  assert.equal(state.flags.bolt2, false);
  assert.equal(state.keypadEntry, '');
  assert.equal(state.screen, 'keypad');
});

test('the right code before the brass bolt does not skip the chain', () => {
  const state = createState('story', 0);
  state.screen = 'keypad';
  for (const d of ['7', '3', '9', '2']) pressKeypad(state, d, 1000);
  assert.equal(state.flags.bolt2, false);
  assert.match(state.message, /brass bolt/);
});

test('switches and rings refuse without recorded ghost-hands', () => {
  const state = createState('story', 0);
  state.screen = 'dial';
  const a = toggleSwitch(state, 'A', 1000);
  assert.equal(a.progress, false);
  assert.equal(state.flags.switchA, false);
  const r = turnRing(state, 0, 1, 2000);
  assert.equal(r.progress, false);
  assert.deepEqual(state.dial, [4, 6, 1]);
});

test('the rusted crank will not wind the music box', () => {
  const state = createState('story', 0);
  state.screen = 'room';
  activateHotspot(state, 'pianoBench', 1000);
  activateHotspot(state, 'pianoBench', 2000);
  const result = activateHotspot(state, 'musicBox', 3000);
  assert.equal(result.progress, false);
  assert.equal(state.flags.musicBoxWound, false);
  assert.match(state.message, /rust/);
});

test('all eight secrets are obtainable', () => {
  const state = createState('story', 0);
  state.screen = 'room';
  let t = 0;
  const act = (id) => { t += 1000; activateHotspot(state, id, t); };
  act('moon'); act('moon'); act('moon');
  act('portraitCat'); act('portraitCat');
  act('bookBlack');
  act('metronome'); act('metronome'); act('metronome');
  act('hourglass');
  act('rug');
  act('pianoBench'); act('pianoBench'); act('oilCan');
  t += 1000; combineItems(state, 'oilcan', 'crank', t);
  act('musicBox'); act('musicBox'); // second melody
  act('floorboard'); act('floorboard'); act('doorBolt');
  act('keypad');
  for (const d of ['7', '3', '9', '2']) { t += 1000; pressKeypad(state, d, t); }
  act('telescope');
  assert.equal(state.secrets.size, 8);
});

test('endings: flawless, bell, secrets, and plain dawn', () => {
  const fast = createState('story', 0);
  fast.screen = 'room';
  solve(fast);
  const fastEnding = computeEnding(fast, fast.finishedAt);
  assert.equal(fastEnding.name, 'Flawless Hands');
  assert.ok(fastEnding.badges.includes('Before the Bell'));

  const secretive = createState('story', 0);
  secretive.screen = 'room';
  for (const s of ['moonwink', 'catblink', 'blackbook', 'metronome', 'hourglass', 'rugcorner', 'dawnwatch', 'secondMelody']) secretive.secrets.add(s);
  secretive.hintsUsed = 2;
  solve(secretive);
  assert.equal(computeEnding(secretive, secretive.finishedAt).name, 'The Room Remembers');

  const slow = createState('story', 0);
  slow.screen = 'room';
  slow.hintsUsed = 1;
  slow.startedAt = -400000;
  solve(slow, 0);
  assert.equal(computeEnding(slow, slow.finishedAt).name, 'Dawn Escape');
});

test('hints wait for a stall, climb tiers, and never appear in purist mode', () => {
  const state = createState('story', 0);
  state.screen = 'room';
  assert.equal(hintAvailable(state, 10000), false);
  assert.equal(nextHint(state, 10000), null);
  const first = nextHint(state, 30000);
  assert.equal(first.tier, 1);
  assert.equal(state.hintsUsed, 1);
  assert.equal(nextHint(state, 31000), null, 'second hint waits for another stall');
  const second = nextHint(state, 60000);
  assert.equal(second.tier, 2);
  const purist = createState('purist', 0);
  assert.equal(hintAvailable(purist, 999999), false);
  assert.equal(nextHint(purist, 999999), null);
});

test('keyboard focus moves screen-relative from every start', () => {
  for (const h of HOTSPOTS) {
    const c = hotspotCenter(h);
    const right = nearestInDirection(h.id, 1, 0);
    if (right) assert.ok(hotspotCenter(HOTSPOTS.find((x) => x.id === right)).x > c.x, `${h.id} → right goes right`);
    const left = nearestInDirection(h.id, -1, 0);
    if (left) assert.ok(hotspotCenter(HOTSPOTS.find((x) => x.id === left)).x < c.x, `${h.id} → left goes left`);
    const down = nearestInDirection(h.id, 0, 1);
    if (down) assert.ok(hotspotCenter(HOTSPOTS.find((x) => x.id === down)).y > c.y, `${h.id} → down goes down`);
    const up = nearestInDirection(h.id, 0, -1);
    if (up) assert.ok(hotspotCenter(HOTSPOTS.find((x) => x.id === up)).y < c.y, `${h.id} → up goes up`);
  }
});

test('screenshot scenes stage real mid-game states', () => {
  const cover = stageShot('cover').state;
  assert.equal(cover.flags.hatchOpen, true);
  assert.equal(cover.flags.switchA && cover.flags.switchB, true);
  assert.equal(cover.ghosts.length, 2);
  assert.ok(cover.inventory.length >= 5);
  const keypad = stageShot('keypad').state;
  assert.equal(keypad.screen, 'keypad');
  assert.equal(keypad.keypadEntry, '73');
  const dial = stageShot('dial').state;
  assert.equal(dial.flags.hatchOpen, true);
  assert.equal(dial.flags.switchA && dial.flags.switchB, true);
  const escape = stageShot('escape').state;
  assert.equal(escape.flags.escaped, true);
  assert.equal(escape.screen, 'win');
});

test('nightmare mode fails at ten minutes', () => {
  const state = createState('nightmare', 0);
  state.screen = 'room';
  assert.equal(checkTimeout(state, 599000), false);
  assert.equal(checkTimeout(state, 600000), true);
  assert.equal(state.screen, 'fail');
});
