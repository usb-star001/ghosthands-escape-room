// GHOSTHANDS — shared constants: the scale headline, the view, the palette, the timing rules.
// The numbers here are the game's public promise; room.js, puzzles.js and the tests all read
// them, so what the title screen claims is what the code implements.

export const TITLE = 'GHOSTHANDS';
export const TAGLINE = 'Your past attempts stay in the room as ghost-hands that hold the switches you cannot reach.';

/** The scale headline, implemented exactly: every count is asserted by the test suite. */
export const SCALE = {
  rooms: 1,
  locks: 3,
  stages: 14,
  hotspots: 60,
  clueObjects: 15,
  subPuzzles: 9,
  inventoryItems: 6,
  itemPairs: 2,
  hintTiers: 3,
  endings: 4,
  secrets: 8,
  modes: 3,
  ghostHands: 2,
  dialRings: 3,
  dialSymbols: 8,
};

export const SCALE_LINE =
  '1 moonlit loft · 3 chained locks · 14-stage lock chain · 60 hotspots · 15 clue objects · 9 sub-puzzles · ' +
  '6 combinable items · 3 hint tiers · 4 endings · 8 secrets · 3 modes · 2 ghost-hands';

/** Logical canvas size; the renderer scales this to the window. */
export const VIEW = { width: 1280, height: 720 };

/** Screen bands: top HUD, the room, the message + inventory strip. */
export const BANDS = {
  hud: { y: 0, height: 56 },
  room: { y: 56, height: 540 },
  strip: { y: 596, height: 124 },
};

/** The room's palette: indigo night, amber lamplight, cyan moonlight and ghost-light. */
export const PALETTE = {
  wallDeep: '#232946',
  wallMid: '#2e3560',
  wallLight: '#3a4170',
  floorDark: '#3b2d33',
  floorMid: '#54404a',
  woodDark: '#4a3226',
  woodMid: '#6d4a32',
  woodLight: '#8a6242',
  brass: '#c9a227',
  brassLight: '#ecd27a',
  paper: '#e8dcc0',
  ink: '#1c1a26',
  lampGlow: '#ffb85c',
  moonGlow: '#bfe3ff',
  ghost: '#7fe7ff',
  ghostDeep: '#2fa8c9',
  danger: '#ff7a6b',
  good: '#9fe8a9',
  text: '#f2ead8',
  textDim: '#b9b3a4',
};

/** Timing rules: the stall a hint waits for, the nightmare clock, the speedrun ending. */
export const TIMING = {
  hintStallSeconds: 25,
  nightmareSeconds: 600,
  bellEndingSeconds: 300,
};

/** The three modes: story (stall-gated hints), purist (no hints), nightmare (a 10:00 clock). */
export const MODES = [
  { id: 'story', name: 'Story', blurb: 'Hints after the room stalls. No clock.' },
  { id: 'purist', name: 'Purist', blurb: 'No hints, ever. The room trusts you.' },
  { id: 'nightmare', name: 'Nightmare', blurb: 'Escape in 10:00 or the loft keeps you.' },
];
