# GHOSTHANDS

![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg) ![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/usb-star001/ghosthands-escape-room/rank.svg) ![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/usb-star001/ghosthands-escape-room/reward.svg)

**▶ Play GHOSTHANDS in your browser: https://usb-star001.github.io/ghosthands-escape-room/**

[![GHOSTHANDS — the moonlit loft mid-solve](screenshots/1-cover.jpg)](https://usb-star001.github.io/ghosthands-escape-room/)

> Your past attempts stay in the room as ghost-hands that hold switches you cannot reach.

GHOSTHANDS is a point-and-click escape room set in a single moonlit inventor's loft, entered for the make.fun bounty [Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600). The door is locked, the window is painted shut, and the skylight is the only honest exit. Three locks guard it — a brass bolt, a four-digit keypad whose code hides in plain sight, and a skylight dial whose switches spring back the moment you let go. The room remembers your hands: wind the music box and a ghost-hand keeps winding; press the keypad and a ghost-hand keeps pressing. Send your own past to hold the switches, then turn the dial yourself.

**Scale:** 1 room in a single frame · 3 chained locks · a 14-stage lock chain · 60 hotspots · 15 clue objects · 9 sub-puzzles · 6 inventory items with 2 item combinations · 3 hint tiers · 4 endings · 8 secrets · 3 modes · 2 ghost-hands · an 8-symbol, 3-ring dial.

## How to play

- **Click** anything that catches your eye to examine or use it. **Click an inventory item** to select it, then click its target; click two items together to combine them.
- **Keyboard:** arrow keys or WASD move the focus ring (screen-relative — right is always right), Enter or Space activates the focused hotspot, Tab cycles inventory selection, digits type on the keypad, Q/E and 1/2/3 work the dial, H asks for a hint, M mutes, Esc steps back.
- **Modes:** Story (hints after a 25-second stall), Purist (no hints), Nightmare (ten minutes, then the loft keeps you).
- **Endings:** Dawn Escape, Before the Bell (under five minutes), Flawless Hands (no hints), and The Room Remembers (all eight secrets).

The code is 7392, and the room shows it to you four times: a clock stopped at 7:14, a portrait frame numbered 3, a red book marked 9, a telescope dial at 2 — with an abacus keeping their order. The dial wants the dawn order from a torn photograph: moon, star, sun.

## Run it

- Play: open `game/index.html` in any desktop browser (no network, no build step), or `node serve.ts` and visit http://localhost:8080.
- Tests: `node --test tests/game.test.mjs` — the full lock chain, endings, secrets, hint gating, and screen-relative keyboard focus.
- Hand-in program: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `game/`, `screenshots/`, and `dossier.json` to the output directory (byte-identical across runs).

## Screenshots

| The loft, mid-solve | The keypad lock | The skylight dial | The escape |
|---|---|---|---|
| ![cover](screenshots/1-cover.jpg) | ![keypad](screenshots/2-keypad.jpg) | ![dial](screenshots/3-dial.jpg) | ![escape](screenshots/4-escape.jpg) |

MIT licensed. Built with plain HTML canvas and WebAudio — every sound is synthesized, every pixel drawn in code.
