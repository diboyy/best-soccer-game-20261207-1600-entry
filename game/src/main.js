// Riverside Derby — main.js
// Boot and the game loop: a fixed 1/60 s step, input edges consumed once,
// title -> play -> goal -> full time. One clear job: running the game.

import { CANVAS_W, CANVAS_H } from './config.js';
import { SoundFX } from './audio.js';
import { createInput } from './input.js';
import {
  createWorld, startMatch, stepWorld, tryPass, tryShoot,
  switchControlTo, playerAt, resetKickoff,
} from './world.js';
import { drawWorld } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new SoundFX();
const input = createInput(canvas);
const world = createWorld();

// Click a teammate to switch control; click anywhere on the title screen
// to kick off.
input.onPick = (x, y) => {
  sfx.ensure();
  if (world.phase === 'title') {
    startMatch(world, sfx);
    return;
  }
  if (world.phase !== 'play') return;
  const p = playerAt(world, x, y);
  if (p) switchControlTo(world, p);
};

// A staged screenshot scene (?shot=kickoff|pass|goal|fulltime) drops the
// real game straight into that moment; no play needed for the shot.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) applyShot(world, shot);

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25; // a tab that slept must not fast-forward the match
  acc += dt;
  while (acc >= STEP) {
    tick(STEP);
    acc -= STEP;
  }
  drawWorld(ctx, world);
}

function tick(dt) {
  // One-press actions, consumed here so a held key fires once.
  if (input.startPressed) {
    input.startPressed = false;
    sfx.ensure();
    if (world.phase === 'title') startMatch(world, sfx);
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (world.phase === 'fulltime') {
      resetKickoff(world, 'blues');
      startMatch(world, sfx);
    }
  }
  if (input.mutePressed) {
    input.mutePressed = false;
    sfx.ensure();
    sfx.toggleMute();
  }
  if (world.phase === 'play') {
    if (input.passPressed) { input.passPressed = false; sfx.ensure(); tryPass(world, sfx); }
    if (input.shootPressed) { input.shootPressed = false; sfx.ensure(); tryShoot(world, sfx); }
  } else {
    input.passPressed = false;
    input.shootPressed = false;
  }
  if (input.up || input.down || input.left || input.right) sfx.ensure();
  stepWorld(world, input, dt, sfx);
}

void CANVAS_W;
void CANVAS_H;
requestAnimationFrame(frame);
