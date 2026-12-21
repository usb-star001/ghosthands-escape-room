// GHOSTHANDS — boot and the one loop: pointer and keyboard in, the room out.
// Screens: title (mode choice), room, keypad and dial close-ups, win, fail.
// ?shot=cover|keypad|dial|escape stages a screenshot scene and sets __shotReady.

import { VIEW } from './config.js';
import { createState } from './state.js';
import { activateHotspot, combineItems, pressKeypad, toggleSwitch, turnRing, checkTimeout } from './puzzles.js';
import { nextHint } from './hints.js';
import { createAudio } from './audio.js';
import { drawRoom } from './render.js';
import { drawStrip, drawTopBar, inventorySlotAt } from './hud.js';
import { dialControlAt, drawDial, drawFail, drawKeypad, drawTitle, drawWin, endButtonAt, keypadButtonAt, modeButtonAt } from './overlays.js';
import { directionForKey, hotspotAt, nearestInDirection, toLogical } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

const ui = { hoverId: null, focusId: 'musicBox', hoverMode: null, hoverItem: -1 };
let state = createState('story', performance.now());
let startedAt = performance.now();

/** Announce a message to screen readers. */
function announce(text) { status.textContent = text; }

/** Apply a transition result: sound, announcement. */
function apply(result) {
  if (result?.sound) audio.play(result.sound);
  if (state.message) announce(state.message);
}

/** Start a fresh run in the chosen mode. */
function startRun(mode) {
  startedAt = performance.now();
  state = createState(mode, startedAt);
  state.screen = 'room';
  state.message = 'The loft door is locked, the window painted shut. The skylight is the only honest exit. Click anything that catches your eye.';
  ui.focusId = 'musicBox';
  audio.play('open');
  announce(state.message);
}

/** Inventory click: select, combine with the selection, or deselect. */
function clickInventory(index, now) {
  const itemId = state.inventory[index];
  if (!itemId) { state.selected = null; return; }
  if (state.selected && state.selected !== itemId) {
    const result = combineItems(state, state.selected, itemId, now);
    state.selected = null;
    apply(result);
    return;
  }
  state.selected = state.selected === itemId ? null : itemId;
  audio.play('click');
  if (state.selected) announce(`${itemId} selected. Click a target, or another item to combine.`);
}

/** Pointer press routing by screen. */
function onPointerDown(event) {
  audio.unlock();
  const { x, y } = toLogical(canvas, event.clientX, event.clientY, VIEW);
  const now = performance.now();
  if (state.screen === 'title') {
    const mode = modeButtonAt(x, y);
    if (mode) startRun(mode);
    return;
  }
  if (state.screen === 'win' || state.screen === 'fail') {
    if (endButtonAt(x, y, state.screen)) { state = createState('story', now); state.screen = 'title'; }
    return;
  }
  if (state.screen === 'keypad') {
    const btn = keypadButtonAt(x, y);
    if (btn === 'C') { state.keypadEntry = ''; audio.play('click'); }
    else if (btn === 'DEL') { state.keypadEntry = state.keypadEntry.slice(0, -1); audio.play('click'); }
    else if (btn) apply(pressKeypad(state, btn, now));
    return;
  }
  if (state.screen === 'dial') {
    const control = dialControlAt(x, y);
    if (control?.kind === 'switch') apply(toggleSwitch(state, control.which, now));
    else if (control?.kind === 'ring') apply(turnRing(state, control.ring, event.shiftKey ? -1 : 1, now));
    return;
  }
  // room screen
  const slot = inventorySlotAt(x, y, state.inventory.length);
  if (slot >= 0) { clickInventory(slot, now); return; }
  const h = hotspotAt(x, y);
  if (h) {
    ui.focusId = h.id;
    apply(activateHotspot(state, h.id, now));
  }
}

/** Pointer move: hover highlight and title-mode hover. */
function onPointerMove(event) {
  const { x, y } = toLogical(canvas, event.clientX, event.clientY, VIEW);
  if (state.screen === 'title') { ui.hoverMode = modeButtonAt(x, y); return; }
  if (state.screen !== 'room') { ui.hoverId = null; return; }
  ui.hoverId = hotspotAt(x, y)?.id ?? null;
  canvas.style.cursor = ui.hoverId ? 'pointer' : 'default';
}

/** Keyboard: focus ring (screen-relative), activation, keypad digits, dial rings, hints. */
function onKeyDown(event) {
  audio.unlock();
  const now = performance.now();
  const key = event.key;
  if (key === 'm' || key === 'M') { audio.toggleMute(); return; }
  if (state.screen === 'title') {
    if (key === '1') startRun('story');
    else if (key === '2') startRun('purist');
    else if (key === '3') startRun('nightmare');
    return;
  }
  if (state.screen === 'win' || state.screen === 'fail') {
    if (key === 'Enter' || key === ' ') { state = createState('story', now); state.screen = 'title'; }
    return;
  }
  if (key === 'Escape') {
    if (state.screen === 'keypad' || state.screen === 'dial') state.screen = 'room';
    state.selected = null;
    return;
  }
  if (state.screen === 'keypad') {
    if (/^[0-9]$/.test(key)) apply(pressKeypad(state, key, now));
    else if (key === 'Backspace') { state.keypadEntry = state.keypadEntry.slice(0, -1); audio.play('click'); }
    return;
  }
  if (state.screen === 'dial') {
    if (key === 'q' || key === 'Q') apply(toggleSwitch(state, 'A', now));
    else if (key === 'e' || key === 'E') apply(toggleSwitch(state, 'B', now));
    else if (key === '1' || key === '2' || key === '3') apply(turnRing(state, Number(key) - 1, event.shiftKey ? -1 : 1, now));
    return;
  }
  // room screen
  const dir = directionForKey(key);
  if (dir) {
    const next = nearestInDirection(ui.focusId, dir.x, dir.y);
    if (next) { ui.focusId = next; audio.play('click'); }
    event.preventDefault();
    return;
  }
  if (key === 'Enter' || key === ' ') {
    apply(activateHotspot(state, ui.focusId, now));
    event.preventDefault();
    return;
  }
  if (key === 'h' || key === 'H') {
    const hint = nextHint(state, now);
    if (hint) apply(hint);
    else { state.message = state.mode === 'purist' ? 'Purist mode: no hints. The room trusts you.' : 'The room helps only once it has stalled. Keep looking.'; announce(state.message); }
    return;
  }
  if (key === 'Tab') {
    event.preventDefault();
    if (state.inventory.length) {
      const idx = state.selected ? state.inventory.indexOf(state.selected) : -1;
      state.selected = state.inventory[(idx + 1) % state.inventory.length];
      audio.play('click');
    }
  }
}

/** Paint one frame for the current screen. */
function draw(now) {
  const t = now / 1000;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawRoom(ctx, state, t, ui);
  if (state.screen === 'keypad') drawKeypad(ctx, state, t);
  else if (state.screen === 'dial') drawDial(ctx, state, t);
  else if (state.screen === 'title') drawTitle(ctx, state, t, ui);
  else if (state.screen === 'win') drawWin(ctx, state, t, now);
  else if (state.screen === 'fail') drawFail(ctx, state, t);
  drawTopBar(ctx, state, now);
  drawStrip(ctx, state, ui);
}

/** Fit the canvas to the window at the logical aspect. */
function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}

/** Screenshot mode: stage the scene, paint twice, flag readiness. */
function runShot(name) {
  const staged = stageShot(name);
  state = staged.state;
  ui.focusId = null;
  ui.hoverId = name === 'cover' ? 'musicBox' : null;
  let painted = 0;
  function paint() {
    draw(staged.now);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** The live loop. */
function runGame() {
  resize();
  window.addEventListener('resize', resize);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('keydown', onKeyDown);
  announce('GHOSTHANDS. Choose a mode to begin.');
  function frame(now) {
    requestAnimationFrame(frame);
    if (state.screen !== 'title') checkTimeout(state, now);
    draw(now);
  }
  requestAnimationFrame(frame);
}

resize();
if (shotName) runShot(shotName);
else runGame();
