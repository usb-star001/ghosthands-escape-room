// GHOSTHANDS — the room as data: every hotspot, item, clue and dial symbol in one place.
// render.js draws the furniture at these rects and input.js hit-tests them, so what the
// player sees is exactly what the player can click. 60 hotspots, 15 of them clue objects.

/** Furniture rects shared by the renderer and the hotspot table. */
export const LAYOUT = {
  backWall: { x: 70, y: 96, w: 1140, h: 372 },
  floor: { x: 40, y: 468, w: 1200, h: 128 },
  window: { x: 118, y: 126, w: 186, h: 214 },
  skylight: { x: 716, y: 62, w: 208, h: 44 },
  bookshelf: { x: 952, y: 116, w: 168, h: 290 },
  door: { x: 1136, y: 176, w: 92, h: 372 },
  piano: { x: 128, y: 404, w: 300, h: 110 },
  desk: { x: 478, y: 424, w: 224, h: 118 },
  workbench: { x: 736, y: 424, w: 216, h: 120 },
  rug: { x: 376, y: 518, w: 392, h: 72 },
};

/** The four digits hidden in plain sight, and the code they make in abacus order. */
export const DIGIT_CLUES = { clock: '7', portraitFrame3: '3', bookRed9: '9', telescopeDial: '2' };
export const KEYPAD_CODE = '7392';

/** The dial lock: eight symbols per ring; the photograph shows moon, star, sun. */
export const DIAL_SYMBOLS = ['moon', 'star', 'sun', 'key', 'eye', 'bell', 'leaf', 'comet'];
export const DIAL_TARGET = [0, 1, 2];
export const DIAL_START = [4, 6, 1];

/** The six things the player can carry; crank and photo change state when combined. */
export const ITEMS = {
  crank: { name: 'Crank handle', blurb: 'A brass crank, rusted stiff at the joint.' },
  oilcan: { name: 'Oil can', blurb: 'Half full of machine oil. It frees rust and jammed wood alike.' },
  brasskey: { name: 'Brass key', blurb: 'Heavy, warm from the floorboard. It fits the door bolt.' },
  photo: { name: 'Torn photograph', blurb: 'Half a photograph of this loft, taken from the skylight.' },
  fork: { name: 'Tuning fork', blurb: 'It hums a clean A when struck. Old inks answer to it.' },
  rope: { name: 'Skylight rope', blurb: 'A knotted climbing rope, long enough for the roof.' },
};

/** Item pairs that combine: oil frees the crank; the fork's hum wakes the photograph's ink. */
export const ITEM_PAIRS = [
  { a: 'oilcan', b: 'crank', result: 'crankOiled' },
  { a: 'fork', b: 'photo', result: 'photoClear' },
];

/** The 15 clue objects: examining them moves the solve forward, not just the mood. */
export const CLUE_OBJECTS = [
  'clock', 'portraitFrame3', 'bookRed9', 'telescopeDial', 'abacus',
  'blueprint', 'starChart', 'portraitInventor', 'bookAtlas', 'letters',
  'toolbox', 'gearWall', 'mirror', 'telescope', 'floorboard',
];

/** Where the two ghost-hands replay: the music box you wound, the keypad you solved. */
export const GHOST_STATIONS = {
  musicbox: { x: 632, y: 388 },
  keypad: { x: 1117, y: 322 },
};

/**
 * All 60 hotspots. kind: examine (text), take (an item), open (a panel or container),
 * use (an item target), clue (a digit), secret (one of the 8). Puzzles read this table;
 * state-dependent text lives in puzzles.js.
 */
export const HOTSPOTS = [
  { id: 'skylightHatch', x: 716, y: 62, w: 208, h: 44, label: 'Skylight hatch', kind: 'examine',
    text: 'The skylight hatch. Three dial rings and two hold-switches guard it. Moonlight leaks through the seam.' },
  { id: 'dialPanel', x: 716, y: 116, w: 208, h: 86, label: 'Dial panel', kind: 'open',
    text: 'Three brass rings, eight symbols each. The rings will not turn while the switches stand free.' },
  { id: 'switchA', x: 728, y: 206, w: 44, h: 30, label: 'Left switch', kind: 'use',
    text: 'A hold-switch. It springs back the moment a hand leaves it.' },
  { id: 'switchB', x: 868, y: 206, w: 44, h: 30, label: 'Right switch', kind: 'use',
    text: 'A hold-switch, twin to the left one. No single pair of hands holds both and turns.' },
  { id: 'starChart', x: 730, y: 250, w: 170, h: 96, label: 'Star chart', kind: 'examine',
    text: 'A chart of the dawn sky. Three symbols are circled in pencil: a moon, a star, a sun — in that order.' },
  { id: 'window', x: 118, y: 126, w: 186, h: 214, label: 'Window', kind: 'examine',
    text: 'The window is painted shut, frame and all. The night outside is very far below.' },
  { id: 'moon', x: 150, y: 140, w: 64, h: 64, label: 'The moon', kind: 'secret',
    text: 'The moon hangs over the rooftops, patient as a held breath.' },
  { id: 'curtainL', x: 108, y: 120, w: 26, h: 230, label: 'Curtain', kind: 'examine',
    text: 'Heavy velvet. It smells of dust and pipe smoke.' },
  { id: 'curtainR', x: 292, y: 120, w: 26, h: 230, label: 'Curtain', kind: 'examine',
    text: 'The other curtain. Behind it: wall, and only wall.' },
  { id: 'windowLatch', x: 196, y: 320, w: 30, h: 22, label: 'Window latch', kind: 'examine',
    text: 'Painted over a dozen times. This window opens for nobody.' },
  { id: 'ropeHook', x: 316, y: 296, w: 36, h: 86, label: 'Coiled rope', kind: 'take', item: 'rope',
    text: 'A knotted climbing rope on a hook, kept ready for the roof.' },
  { id: 'clock', x: 332, y: 124, w: 84, h: 124, label: 'Wall clock', kind: 'clue',
    text: 'The clock stopped at 7:14. The hour hand rests squarely on the 7, as if it meant to be read.' },
  { id: 'blueprint', x: 330, y: 262, w: 110, h: 92, label: 'Blueprint', kind: 'examine',
    text: 'A blueprint of the skylight hatch. A note in the margin: "Two hands to hold, one to turn. The room remembers every hand."' },
  { id: 'portraitCat', x: 446, y: 138, w: 78, h: 104, label: 'Cat portrait', kind: 'secret',
    text: 'A portrait of a very serious cat in a brass collar. The painter caught the exact moment it judged you.' },
  { id: 'portraitInventor', x: 538, y: 128, w: 92, h: 134, label: "Inventor's portrait", kind: 'examine',
    text: 'The inventor, holding a tuning fork against a photograph. Her other hand points at the skylight.' },
  { id: 'portraitFrame3', x: 644, y: 146, w: 64, h: 86, label: 'Numbered frame', kind: 'clue',
    text: 'A small landscape in a frame stamped with a brass 3, polished bright by thumbs.' },
  { id: 'mirror', x: 446, y: 268, w: 54, h: 104, label: 'Mirror', kind: 'examine',
    text: 'Your reflection lifts its hand a half-second after you do. The room is keeping your gestures.' },
  { id: 'bookshelf', x: 952, y: 116, w: 168, h: 290, label: 'Bookshelf', kind: 'examine',
    text: 'Three shelves of the inventor\'s library. The spines are numbered like a code waiting for its key.' },
  { id: 'bookRed9', x: 972, y: 196, w: 20, h: 64, label: 'Red book', kind: 'clue',
    text: 'A red book with a gilt 9 on its spine. The 9 is brighter than the rest, read often.' },
  { id: 'bookBlue', x: 994, y: 196, w: 18, h: 64, label: 'Blue book', kind: 'examine',
    text: '"Tides and Their Keeping." The margins are full of small, careful ticks.' },
  { id: 'bookGreen', x: 1014, y: 196, w: 18, h: 64, label: 'Green book', kind: 'examine',
    text: '"A Garden for Small Hours." Someone pressed a leaf between the pages.' },
  { id: 'bookGold', x: 1034, y: 196, w: 18, h: 64, label: 'Gold book', kind: 'examine',
    text: '"Locks of the Low Countries." Heavily thumbed, heavily annotated, faintly smug.' },
  { id: 'bookBlack', x: 1054, y: 196, w: 20, h: 64, label: 'Black book', kind: 'secret',
    text: 'A black book with no author. The spine reads, in silver: GHOSTHANDS.' },
  { id: 'bookAtlas', x: 972, y: 282, w: 26, h: 70, label: 'Atlas', kind: 'examine',
    text: 'An atlas of the building. The loft plan marks one floorboard with a pencilled star.' },
  { id: 'door', x: 1136, y: 176, w: 92, h: 372, label: 'Loft door', kind: 'examine',
    text: 'The loft door: a brass bolt and a keypad bolt. Beyond it, the stairwell — if the stairs still agree.' },
  { id: 'doorBolt', x: 1148, y: 300, w: 68, h: 26, label: 'Brass bolt', kind: 'use',
    text: 'A heavy brass bolt with a keyhole. It wants the brass key.' },
  { id: 'keypad', x: 1102, y: 296, w: 30, h: 66, label: 'Keypad', kind: 'open',
    text: 'A four-digit keypad. The digits the room shows in plain sight are the digits it wants.' },
  { id: 'umbrellaStand', x: 1096, y: 470, w: 34, h: 80, label: 'Umbrella stand', kind: 'examine',
    text: 'One umbrella, furled, patient. It has clearly never been rained on.' },
  { id: 'telescope', x: 300, y: 384, w: 130, h: 120, label: 'Telescope', kind: 'secret',
    text: 'A brass telescope aimed at the window. Through it, the rooftops run to a grey horizon.' },
  { id: 'telescopeDial', x: 356, y: 398, w: 34, h: 30, label: 'Telescope dial', kind: 'clue',
    text: 'The telescope\'s setting dial is locked on 2, the ring worn bright around it.' },
  { id: 'piano', x: 128, y: 404, w: 300, h: 110, label: 'Grand piano', kind: 'examine',
    text: 'A grand piano, lid closed, dust sheet folded with military precision.' },
  { id: 'pianoKeys', x: 150, y: 470, w: 240, h: 26, label: 'Piano keys', kind: 'examine',
    text: 'You press a low chord. The room answers with a soft, approving resonance.' },
  { id: 'pianoBench', x: 176, y: 502, w: 160, h: 44, label: 'Piano bench', kind: 'open',
    text: 'The piano bench. Its lid lifts on a compartment of sheet music and spare strings.' },
  { id: 'metronome', x: 356, y: 376, w: 30, h: 40, label: 'Metronome', kind: 'secret',
    text: 'A metronome, still. It ticks once when you touch it, like it was waiting.' },
  { id: 'candles', x: 150, y: 376, w: 54, h: 34, label: 'Candles', kind: 'examine',
    text: 'Three candles, burnt to stubs. The wax has run into the shape of a small hand.' },
  { id: 'musicBox', x: 598, y: 394, w: 68, h: 38, label: 'Music box', kind: 'use',
    text: 'A music box with a crank socket. Wound, it plays; played, the room listens.' },
  { id: 'desk', x: 478, y: 424, w: 224, h: 118, label: 'Desk', kind: 'examine',
    text: 'The inventor\'s desk: letters, an abacus, an inkwell, and one drawer that has swollen shut.' },
  { id: 'deskDrawer', x: 494, y: 458, w: 96, h: 40, label: 'Desk drawer', kind: 'open',
    text: 'The drawer is jammed fast, its wood swollen. It needs freeing, not forcing.' },
  { id: 'abacus', x: 506, y: 398, w: 52, h: 30, label: 'Abacus', kind: 'examine',
    text: 'Four rows of beads, set with intent: 7, 3, 9, 2. An order, left where the right eyes would find it.' },
  { id: 'letters', x: 648, y: 404, w: 48, h: 26, label: 'Letters', kind: 'examine',
    text: 'A stack of unsent letters. The top one begins: "If you are reading this, the room has your hands now."' },
  { id: 'inkwell', x: 570, y: 404, w: 24, h: 24, label: 'Inkwell', kind: 'examine',
    text: 'An inkwell, dry. The nib beside it is bent from writing too fast.' },
  { id: 'lamp', x: 516, y: 376, w: 40, h: 52, label: 'Desk lamp', kind: 'examine',
    text: 'A green-shaded lamp. Its pool of light is the warmest thing in the loft.' },
  { id: 'workbench', x: 736, y: 424, w: 216, h: 120, label: 'Workbench', kind: 'examine',
    text: 'A workbench scarred by forty years of small, exact repairs.' },
  { id: 'oilCan', x: 788, y: 380, w: 36, h: 42, label: 'Oil can', kind: 'take', item: 'oilcan',
    text: 'An oil can on the shelf, half full. Machine oil frees rust and jammed wood alike.' },
  { id: 'hourglass', x: 884, y: 392, w: 28, h: 40, label: 'Hourglass', kind: 'secret',
    text: 'An hourglass, all its sand run down. It looks restless.' },
  { id: 'toolbox', x: 760, y: 500, w: 84, h: 36, label: 'Toolbox', kind: 'examine',
    text: 'An open toolbox. One slot is empty — crank-shaped, with a rust ghost where the handle lay.' },
  { id: 'globe', x: 690, y: 404, w: 58, h: 72, label: 'Globe', kind: 'examine',
    text: 'A globe showing oceans that no longer exist. It spins freely and stops, always, on this city.' },
  { id: 'gramophone', x: 856, y: 356, w: 76, h: 66, label: 'Gramophone', kind: 'examine',
    text: 'A gramophone with no record. The horn is aimed at the skylight, listening up.' },
  { id: 'gearWall', x: 884, y: 244, w: 64, h: 76, label: 'Gear wall', kind: 'examine',
    text: 'A wall of exposed gears. They are still — but the smallest one trembles when the music box is mentioned.' },
  { id: 'plant', x: 884, y: 462, w: 56, h: 84, label: 'Plant', kind: 'examine',
    text: 'A plant that has survived on moonlight and stubbornness. One new leaf, defiantly green.' },
  { id: 'ladder', x: 658, y: 196, w: 40, h: 274, label: 'Ladder', kind: 'examine',
    text: 'A ladder bolted to the wall, reaching the skylight hatch. The way up, once the hatch agrees.' },
  { id: 'floorboard', x: 776, y: 542, w: 124, h: 34, label: 'Floorboard', kind: 'open',
    text: 'One floorboard among many. The atlas marked it with a star, but it sits flush and silent.' },
  { id: 'rug', x: 376, y: 518, w: 392, h: 72, label: 'Rug', kind: 'secret',
    text: 'A worn rug in deep reds. Its pattern repeats a motif of hands, open, holding nothing.' },
  { id: 'crate', x: 116, y: 516, w: 84, h: 64, label: 'Crate', kind: 'examine',
    text: 'A crate stencilled FRAGILE — THIS SIDE UP — DO NOT SHAKE THE MOON.' },
  { id: 'kettle', x: 128, y: 488, w: 40, h: 32, label: 'Kettle', kind: 'examine',
    text: 'A kettle, cold. Whatever tea it made, it made it years ago.' },
  { id: 'catBed', x: 240, y: 540, w: 84, h: 40, label: 'Cat bed', kind: 'examine',
    text: 'A cat bed, still warm, holding the exact shape of a cat that is not in it.' },
  { id: 'coatRack', x: 66, y: 196, w: 44, h: 226, label: 'Coat rack', kind: 'examine',
    text: 'A coat rack with one long coat. The pockets are empty except for a ticket stub: ADMIT ONE GHOST.' },
  { id: 'chandelier', x: 576, y: 56, w: 128, h: 64, label: 'Chandelier', kind: 'examine',
    text: 'A chandelier of unlit candles. The moon does its work tonight.' },
  { id: 'ceilingBeam', x: 70, y: 92, w: 1140, h: 14, label: 'Ceiling beam', kind: 'examine',
    text: 'The ceiling beam is carved with initials, dozens of them, each pair a previous tenant of the loft.' },
  { id: 'stool', x: 430, y: 500, w: 44, h: 44, label: 'Stool', kind: 'examine',
    text: 'A three-legged stool. It has the confidence of furniture that has never once fallen.' },
];

/** Look up a hotspot by id; returns undefined for an unknown id. */
export function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id);
}

/** The centre of a hotspot rect, for focus movement and ghost placement. */
export function hotspotCenter(h) {
  return { x: h.x + h.w / 2, y: h.y + h.h / 2 };
}
