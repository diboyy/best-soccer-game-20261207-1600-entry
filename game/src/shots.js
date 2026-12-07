// Riverside Derby — shots.js
// Staged scenes for the screenshots: each one sets the real world into a
// real game moment (kick-off, a pass travelling, a goal, full time) so the
// screenshots are renders of the game's own code, not mock-ups.
// One clear job: screenshot scenes.

import { PITCH, GOAL_MOUTH } from './config.js';
import { bluesOf, redsOf, resetKickoff } from './world.js';

// Called once at boot when the page carries ?shot=<name>.
export function applyShot(world, name) {
  if (name === 'kickoff') {
    world.phase = 'play';
    world.clock = 120;
    resetKickoff(world, 'blues');
    return true;
  }
  if (name === 'pass') {
    world.phase = 'play';
    world.clock = 83; // 01:23 on the clock, mid-match
    resetKickoff(world, 'blues');
    // The move has developed: the Blues' striker has the ball high up the
    // right side, a midfielder is bursting forward, the Reds are pressing.
    const blues = bluesOf(world);
    const reds = redsOf(world);
    const st = blues[4];
    st.x = PITCH.x + PITCH.w * 0.72;
    st.y = PITCH.y + PITCH.h * 0.30;
    st.facing = 0.3;
    const mf = blues[2];
    mf.x = PITCH.x + PITCH.w * 0.58;
    mf.y = PITCH.y + PITCH.h * 0.62;
    blues[3].x = PITCH.x + PITCH.w * 0.55;
    blues[3].y = PITCH.y + PITCH.h * 0.18;
    blues[1].x = PITCH.x + PITCH.w * 0.38;
    blues[1].y = PITCH.y + PITCH.h * 0.55;
    reds[4].x = PITCH.x + PITCH.w * 0.66;
    reds[4].y = PITCH.y + PITCH.h * 0.38;
    reds[2].x = PITCH.x + PITCH.w * 0.60;
    reds[2].y = PITCH.y + PITCH.h * 0.52;
    reds[3].x = PITCH.x + PITCH.w * 0.78;
    reds[3].y = PITCH.y + PITCH.h * 0.70;
    reds[1].x = PITCH.x + PITCH.w * 0.82;
    reds[1].y = PITCH.y + PITCH.h * 0.42;
    // The pass is in the air: ball travelling from the striker to the
    // bursting midfielder, with its trail behind it.
    const b = world.ball;
    b.free = true;
    b.x = PITCH.x + PITCH.w * 0.66;
    b.y = PITCH.y + PITCH.h * 0.44;
    b.vx = -140;
    b.vy = 300;
    b.passTo = mf;
    world.carrier = null;
    world.passTrail = [];
    for (let i = 0; i < 14; i++) {
      world.passTrail.push({
        x: st.x + (b.x - st.x) * (i / 14),
        y: st.y + (b.y - st.y) * (i / 14),
      });
    }
    world.controlled = 2; // control follows the pass to the midfielder
    return true;
  }
  if (name === 'goal') {
    world.phase = 'goal';
    world.clock = 41; // 00:41 left, Blues have just scored
    world.score = { blues: 1, reds: 0 };
    world.banner = 'GOAL! RIVERSIDE BLUES!';
    world.bannerTimer = 2.6;
    world.goalTimer = 2.6;
    world.flash = 2.6;
    resetKickoff(world, 'blues');
    // Freeze the moment just after the ball crossed the line: ball in the
    // net, scorer wheeling away, keeper on the ground after the dive.
    const b = world.ball;
    b.free = true;
    b.x = PITCH.x + PITCH.w + 12;
    b.y = PITCH.y + PITCH.h / 2 - 20;
    b.vx = 60; b.vy = 0;
    const st = bluesOf(world)[4];
    st.x = PITCH.x + PITCH.w * 0.82;
    st.y = PITCH.y + PITCH.h * 0.30;
    st.facing = -0.6;
    const gk = redsOf(world)[0];
    gk.x = PITCH.x + PITCH.w - 52;
    gk.y = PITCH.y + PITCH.h / 2 + GOAL_MOUTH / 2 + 20;
    gk.diving = 0.5;
    for (const c of world.crowd) c.jump = 0.6 + Math.random() * 0.5;
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      world.particles.push({
        x: b.x, y: b.y,
        vx: Math.cos(a) * (40 + Math.random() * 160),
        vy: Math.sin(a) * (40 + Math.random() * 160) - 60,
        life: 0.9 + Math.random() * 0.6,
        c: ['#ffd23e', '#ffffff', '#2f6df6', '#e0392e'][i % 4],
        r: 2 + Math.random() * 3,
      });
    }
    return true;
  }
  if (name === 'fulltime') {
    world.phase = 'fulltime';
    world.clock = 0;
    world.score = { blues: 2, reds: 1 };
    world.result = 'BLUES WIN THE DERBY!';
    world.banner = '';
    world.bannerTimer = 0;
    resetKickoff(world, 'blues');
    return true;
  }
  return false;
}
