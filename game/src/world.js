// Riverside Derby — world.js
// The match itself: state, kick-off, ball physics, passing, shooting,
// keeper dives, team AI and goals. One clear job: the rules of soccer.
// Rendering lives in render.js; input lives in input.js.

import {
  PITCH, GOAL_MOUTH, GOAL_DEPTH, MATCH_SECONDS, GOAL_PAUSE_SECONDS,
  PLAYER_RADIUS, BALL_RADIUS, KEEPER_RADIUS, WALK_SPEED, SPRINT_SPEED,
  SPRINT_DRAIN, SPRINT_REGEN, PASS_SPEED, SHOT_SPEED,
  DRIBBLE_OFFSET, TEAMS, FORMATION, PLAYER_NAMES, CROWD_SEED,
} from './config.js';
import { makeRng, range } from './random.js';

export function createWorld() {
  const rng = makeRng(CROWD_SEED);
  const world = {
    phase: 'title', // title | play | goal | fulltime
    clock: MATCH_SECONDS,
    score: { blues: 0, reds: 0 },
    players: [],
    ball: freshBall(),
    carrier: null,
    controlled: 4, // index into the Blues: the striker, K. Adeyemi
    goalTimer: 0,
    banner: '',
    bannerTimer: 0,
    flash: 0, // scoreboard flash after a goal
    passTrail: [],
    particles: [],
    crowd: buildCrowd(rng),
    takeControlCooldown: 0,
    tackleHold: 0, // how long a defender has stayed tight on the carrier
    kickoffTeam: 'blues',
    result: '',
  };
  for (const key of ['blues', 'reds']) {
    FORMATION.forEach((spot, i) => {
      const fx = key === 'blues' ? spot.fx : 1 - spot.fx;
      world.players.push({
        team: key,
        role: spot.role,
        name: PLAYER_NAMES[key][i],
        x: PITCH.x + fx * PITCH.w,
        y: PITCH.y + spot.fy * PITCH.h,
        home: { x: PITCH.x + fx * PITCH.w, y: PITCH.y + spot.fy * PITCH.h },
        vx: 0, vy: 0,
        stamina: 100,
        sprinting: false,
        diving: 0,
        facing: key === 'blues' ? 0 : Math.PI,
        number: i + 1,
      });
    });
  }
  resetKickoff(world, 'blues');
  return world;
}

function freshBall() {
  return {
    x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2,
    z: 0, vx: 0, vy: 0, vz: 0, curve: 0,
    free: true, passTo: null,
  };
}

function buildCrowd(rng) {
  // Dots in the stands around the pitch, fixed by seed so every run matches.
  const dots = [];
  const bands = [
    { x0: PITCH.x - 34, x1: PITCH.x + PITCH.w + 34, y0: PITCH.y - 26, y1: PITCH.y - 8 },
    { x0: PITCH.x - 34, x1: PITCH.x + PITCH.w + 34, y0: PITCH.y + PITCH.h + 8, y1: PITCH.y + PITCH.h + 26 },
  ];
  for (const b of bands) {
    for (let x = b.x0; x < b.x1; x += 9) {
      if (rng() < 0.72) {
        dots.push({
          x: x + range(rng, -2, 2), y: range(rng, b.y0, b.y1),
          c: pickColour(rng), r: range(rng, 2.2, 3.4), jump: 0,
        });
      }
    }
  }
  return dots;
}

function pickColour(rng) {
  const palette = ['#ffd23e', '#f4f1e6', '#7ec8ff', '#ff9d76', '#c9f29b', '#ff7eb6', '#e8e8e8'];
  return palette[Math.floor(rng() * palette.length)];
}

export function bluesOf(world) { return world.players.filter((p) => p.team === 'blues'); }
export function redsOf(world) { return world.players.filter((p) => p.team === 'reds'); }
export function controlledPlayer(world) { return bluesOf(world)[world.controlled]; }

function goalLineX(team) {
  return team === 'blues' ? PITCH.x + PITCH.w : PITCH.x; // the goal a team attacks
}

export function resetKickoff(world, kickingTeam) {
  world.ball = freshBall();
  world.carrier = null;
  world.passTrail = [];
  world.kickoffTeam = kickingTeam;
  for (const p of world.players) {
    p.x = p.home.x; p.y = p.home.y; p.vx = 0; p.vy = 0; p.diving = 0;
    p.facing = p.team === 'blues' ? 0 : Math.PI;
  }
  // The kicking team's striker takes the ball at the centre spot.
  const taker = world.players.find((p) => p.team === kickingTeam && p.role === 'ST');
  taker.x = PITCH.x + PITCH.w / 2 - TEAMS[kickingTeam].attackDir * 26;
  taker.y = PITCH.y + PITCH.h / 2;
  world.ball.x = PITCH.x + PITCH.w / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.carrier = taker;
  if (kickingTeam === 'blues') world.controlled = bluesOf(world).indexOf(taker);
}

export function startMatch(world, sfx) {
  world.phase = 'play';
  world.clock = MATCH_SECONDS;
  world.score = { blues: 0, reds: 0 };
  world.result = '';
  resetKickoff(world, 'blues');
  if (sfx) sfx.whistle(false);
}

// ---- actions the controlled player takes ---------------------------------

export function tryPass(world, sfx) {
  const me = controlledPlayer(world);
  if (world.phase !== 'play' || world.carrier !== me) return;
  const mates = bluesOf(world).filter((p) => p !== me);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - me.x;
    const dy = m.y - me.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Prefer a mate ahead of the run (facing or towards the Reds' goal) and
    // not too close: a pass should open the game up, not go backwards.
    const forward = (dx * Math.cos(me.facing) + dy * Math.sin(me.facing)) / dist;
    const goalward = (dx * TEAMS.blues.attackDir) / dist;
    const score = forward * 0.9 + goalward * 0.7 - dist / 900 + (m.role === 'ST' ? 0.15 : 0);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (!best) return;
  const lead = 0.25;
  const tx = best.x + best.vx * lead;
  const ty = best.y + best.vy * lead;
  const dx = tx - world.ball.x;
  const dy = ty - world.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = Math.min(PASS_SPEED, 380 + dist * 0.9);
  world.ball.vx = (dx / dist) * speed;
  world.ball.vy = (dy / dist) * speed;
  world.ball.vz = 0;
  world.ball.curve = 0;
  world.ball.free = true;
  world.ball.passTo = best;
  world.carrier = null;
  world.passTrail = [{ x: world.ball.x, y: world.ball.y }];
  if (sfx) sfx.pass();
}

export function tryShoot(world, sfx) {
  const me = controlledPlayer(world);
  if (world.phase !== 'play' || world.carrier !== me) return;
  const gx = goalLineX('blues');
  const gy = PITCH.y + PITCH.h / 2;
  // Aim for the corner away from the keeper: a shot straight at him is his.
  const keeper = redsOf(world)[0];
  const aimY = gy + (keeper.y >= gy ? -1 : 1) * (GOAL_MOUTH / 2 - 22) + (Math.random() * 16 - 8);
  const dx = gx - world.ball.x;
  const dy = aimY - world.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const power = Math.min(1.15, 0.75 + dist / 700);
  world.ball.vx = (dx / dist) * SHOT_SPEED * power;
  world.ball.vy = (dy / dist) * SHOT_SPEED * power;
  world.ball.vz = 150 + dist * 0.12; // the shot rises off the grass
  world.ball.curve = (aimY - world.ball.y) * 0.9; // and bends toward the goal
  world.ball.free = true;
  world.ball.passTo = null;
  world.carrier = null;
  world.passTrail = [{ x: world.ball.x, y: world.ball.y }];
  if (sfx) sfx.kick();
}

// ---- per-frame update ------------------------------------------------------

export function stepWorld(world, input, dt, sfx) {
  if (world.phase === 'goal') {
    world.goalTimer -= dt;
    world.bannerTimer -= dt;
    world.flash = Math.max(0, world.flash - dt);
    updateParticles(world, dt);
    if (world.goalTimer <= 0) {
      // The team that conceded kicks off again.
      resetKickoff(world, world.kickoffTeam);
      world.phase = 'play';
    }
    return;
  }
  if (world.phase !== 'play') return;

  world.clock -= dt;
  world.flash = Math.max(0, world.flash - dt);
  world.bannerTimer -= dt;
  world.takeControlCooldown = Math.max(0, world.takeControlCooldown - dt);
  updateParticles(world, dt);

  if (world.clock <= 0) {
    world.clock = 0;
    world.phase = 'fulltime';
    const b = world.score.blues;
    const r = world.score.reds;
    world.result = b > r ? 'BLUES WIN THE DERBY!' : r > b ? 'REDS TAKE THE DERBY' : 'A DERBY DRAW';
    // No banner here: the full-time screen itself says FULL TIME.
    if (sfx) sfx.whistle(true);
    return;
  }

  moveControlled(world, input, dt);
  moveTeammates(world, dt);
  moveOpponents(world, dt);
  separatePlayers(world);
  tackleCarrier(world, dt, sfx);
  stepBall(world, dt, sfx);
  checkGoal(world, sfx);
}

// Tackles: a defender who stays tight on the carrier for a beat pokes the
// ball loose, so pressing matters and nobody strolls unopposed to the goal
// — but a touch alone is not a tackle: the carrier gets a moment to pass
// or turn away.
function tackleCarrier(world, dt, sfx) {
  if (!world.carrier || world.takeControlCooldown > 0) { world.tackleHold = 0; return; }
  const c = world.carrier;
  let tightest = null;
  let tightestD = 26;
  for (const p of world.players) {
    if (p.team === c.team) continue;
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    if (d < tightestD) { tightestD = d; tightest = p; }
  }
  if (!tightest) { world.tackleHold = 0; return; }
  world.tackleHold += dt;
  if (world.tackleHold < 0.35) return;
  const p = tightest;
  const a = Math.atan2(c.y - p.y, c.x - p.x) + (Math.random() - 0.5) * 1.2;
  world.ball.free = true;
  world.ball.vx = Math.cos(a) * 260;
  world.ball.vy = Math.sin(a) * 260;
  world.ball.vz = 0;
  world.ball.curve = 0;
  world.ball.passTo = null;
  world.carrier = null;
  world.takeControlCooldown = 0.4;
  world.tackleHold = 0;
  if (sfx) sfx.kick();
}

function moveControlled(world, input, dt) {
  const me = controlledPlayer(world);
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) { mx /= len; my /= len; }
  const wantSprint = input.sprint && me.stamina > 4 && len > 0;
  me.sprinting = wantSprint;
  const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  me.vx = mx * speed;
  me.vy = my * speed;
  me.x = clamp(me.x + me.vx * dt, PITCH.x + 14, PITCH.x + PITCH.w - 14);
  me.y = clamp(me.y + me.vy * dt, PITCH.y + 14, PITCH.y + PITCH.h - 14);
  if (len > 0) me.facing = Math.atan2(my, mx);
  me.stamina = clamp(me.stamina + (wantSprint ? -SPRINT_DRAIN : SPRINT_REGEN) * dt, 0, 100);
  if (world.carrier === me) {
    world.ball.x = me.x + Math.cos(me.facing) * DRIBBLE_OFFSET;
    world.ball.y = me.y + Math.sin(me.facing) * DRIBBLE_OFFSET;
    world.ball.vx = me.vx;
    world.ball.vy = me.vy;
  }
}

function steer(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) { player.vx = 0; player.vy = 0; return; }
  const s = Math.min(speed, dist * 6);
  player.vx = (dx / dist) * s;
  player.vy = (dy / dist) * s;
  player.x = clamp(player.x + player.vx * dt, PITCH.x + 14, PITCH.x + PITCH.w - 14);
  player.y = clamp(player.y + player.vy * dt, PITCH.y + 14, PITCH.y + PITCH.h - 14);
  if (dist > 8) player.facing = Math.atan2(player.vy, player.vx);
}

function moveTeammates(world, dt) {
  const blues = bluesOf(world);
  const haveBall = world.carrier && world.carrier.team === 'blues';
  const redsHaveIt = world.carrier && world.carrier.team === 'reds';
  const ball = world.ball;
  // When the Reds have it, the nearest Blue outfield player presses the
  // carrier, just as the Reds press us; the rest drop goalside.
  let presser = null;
  let pressDist = Infinity;
  if (redsHaveIt) {
    blues.forEach((p, i) => {
      if (p.role === 'GK' || i === world.controlled) return;
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < pressDist) { pressDist = d; presser = p; }
    });
  }
  blues.forEach((p, i) => {
    if (i === world.controlled) return;
    if (p.role === 'GK') { keeperMove(world, p, dt); return; }
    if (p === presser) {
      steer(p, ball.x, ball.y, WALK_SPEED * 1.15, dt);
      return;
    }
    let tx;
    let ty;
    if (haveBall) {
      // Shape a move: push up, spread wide, the striker runs the channel.
      const push = p.role === 'ST' ? 130 : p.role === 'MF' ? 70 : 20;
      tx = p.home.x + TEAMS.blues.attackDir * push + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.25;
      ty = p.home.y + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.3;
    } else {
      // Get goalside: between the ball and our own goal.
      tx = p.home.x + (ball.x - p.home.x) * 0.25;
      ty = p.home.y + (ball.y - p.home.y) * 0.3;
    }
    steer(p, clamp(tx, PITCH.x + 20, PITCH.x + PITCH.w - 20), clamp(ty, PITCH.y + 20, PITCH.y + PITCH.h - 20), WALK_SPEED * 0.82, dt);
  });
}

function moveOpponents(world, dt) {
  const reds = redsOf(world);
  const ball = world.ball;
  const redsHaveIt = world.carrier && world.carrier.team === 'reds';
  // The nearest Red outfield player presses the carrier; the rest hold shape.
  let presser = null;
  let pressDist = Infinity;
  for (const p of reds) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < pressDist) { pressDist = d; presser = p; }
  }
  for (const p of reds) {
    if (p.role === 'GK') { keeperMove(world, p, dt); continue; }
    if (p === presser && world.carrier && world.carrier.team === 'blues') {
      steer(p, ball.x, ball.y, WALK_SPEED * 1.15, dt);
    } else if (redsHaveIt && world.carrier === p) {
      // The Red carrier dribbles toward the Blues' goal and shoots close in.
      const gx = goalLineX('reds');
      const gy = PITCH.y + PITCH.h / 2;
      const dGoal = Math.hypot(gx - p.x, gy - p.y);
      if (dGoal < 240) {
        redShoot(world, p);
      } else {
        steer(p, gx, gy + (p.y < gy ? -40 : 40), WALK_SPEED * 0.8, dt);
        world.ball.x = p.x + Math.cos(p.facing) * DRIBBLE_OFFSET;
        world.ball.y = p.y + Math.sin(p.facing) * DRIBBLE_OFFSET;
      }
    } else if (redsHaveIt) {
      const push = p.role === 'ST' ? -120 : p.role === 'MF' ? -60 : -15;
      steer(p, clamp(p.home.x + push, PITCH.x + 20, PITCH.x + PITCH.w - 20), p.home.y + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.3, WALK_SPEED * 0.8, dt);
    } else {
      steer(p, clamp(p.home.x + (ball.x - p.home.x) * 0.2, PITCH.x + 20, PITCH.x + PITCH.w - 20), clamp(p.home.y + (ball.y - p.home.y) * 0.25, PITCH.y + 20, PITCH.y + PITCH.h - 20), WALK_SPEED * 0.8, dt);
    }
  }
  // A Red carrier keeps the ball glued while dribbling (handled above); if the
  // carrier is a Red who is not steering (pressed), still glue the ball.
  if (world.carrier && world.carrier.team === 'reds') {
    const c = world.carrier;
    world.ball.x = c.x + Math.cos(c.facing) * DRIBBLE_OFFSET;
    world.ball.y = c.y + Math.sin(c.facing) * DRIBBLE_OFFSET;
  }
}

function redShoot(world, p) {
  const gx = goalLineX('reds');
  const gy = PITCH.y + PITCH.h / 2;
  // Aim for the corner away from the Blues keeper, like a player would —
  // with a rushed shot's wider error.
  const keeper = bluesOf(world)[0];
  const aimY = gy + (keeper.y >= gy ? -1 : 1) * (GOAL_MOUTH / 2 - 22) + (Math.random() * 50 - 25);
  const dx = gx - world.ball.x;
  const dy = aimY - world.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / dist) * SHOT_SPEED * 0.88;
  world.ball.vy = (dy / dist) * SHOT_SPEED * 0.88;
  world.ball.vz = 130;
  world.ball.curve = (aimY - world.ball.y) * 0.7;
  world.ball.free = true;
  world.ball.passTo = null;
  world.carrier = null;
}

function keeperMove(world, keeper, dt) {
  const ball = world.ball;
  const ownGoalX = keeper.team === 'blues' ? PITCH.x : PITCH.x + PITCH.w;
  const dir = keeper.team === 'blues' ? 1 : -1;
  const baseX = ownGoalX + dir * 34;
  // Track the ball laterally, staying close to the line — but only partway:
  // a keeper who mirrors the ball perfectly leaves no corner open, so he
  // holds nearer the middle and the dive has to do the rest.
  const midY = PITCH.y + PITCH.h / 2;
  const ty = clamp(midY + (ball.y - midY) * 0.45, midY - GOAL_MOUTH / 2 - 30, midY + GOAL_MOUTH / 2 + 30);
  keeper.diving = Math.max(0, keeper.diving - dt);
  // Dive: a fast ball heading for my goal inside 160px — lunge at it, with
  // a keeper's reaction error so a well-placed shot still beats him. The
  // short trigger is the reaction time: the ball is on him fast.
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const headingHere = (keeper.team === 'blues' ? ball.vx < -80 : ball.vx > 80);
  const nearGoal = Math.abs(ball.x - ownGoalX) < 160;
  if (ball.free && ballSpeed > 420 && headingHere && nearGoal && keeper.diving <= 0) {
    keeper.diving = 0.45;
    keeper.vx = dir * 60;
    // Dive at where the ball will cross the line, not where it is now:
    // a diagonal shot crosses well away from its position at the trigger.
    const tToLine = Math.abs((ownGoalX - ball.x) / Math.max(1, Math.abs(ball.vx)));
    const projY = ball.y + ball.vy * tToLine;
    keeper.vy = clamp((projY + (Math.random() * 70 - 35) - keeper.y) * 3, -420, 420);
  }
  if (keeper.diving > 0) {
    keeper.x = clamp(keeper.x + keeper.vx * dt, PITCH.x - 6, PITCH.x + PITCH.w + 6);
    keeper.y = clamp(keeper.y + keeper.vy * dt, PITCH.y + PITCH.h / 2 - GOAL_MOUTH / 2 - 46, PITCH.y + PITCH.h / 2 + GOAL_MOUTH / 2 + 46);
  } else {
    steer(keeper, baseX, ty, WALK_SPEED * 0.75, dt);
  }
}

function separatePlayers(world) {
  const ps = world.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i];
      const b = ps[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

function stepBall(world, dt, sfx) {
  const b = world.ball;
  if (!b.free) return;
  // Bend: a lateral pull toward the shot's aim that fades as the ball travels.
  if (b.curve !== 0) {
    const speed = Math.hypot(b.vx, b.vy) || 1;
    const nx = -b.vy / speed;
    const ny = b.vx / speed;
    const accel = b.curve * 1.6; // px/s^2 sideways, toward the aim
    b.vx += nx * accel * dt;
    b.vy += ny * accel * dt;
    b.curve *= Math.pow(0.25, dt);
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  // Rise and fall: a shot climbs, then gravity brings it back to the grass.
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 520 * dt;
    if (b.z <= 0) { b.z = 0; b.vz = 0; }
  }
  // Rolling friction: the ball keeps most of its pace, losing speed over
  // about a second (exp decay per second, not per frame).
  const friction = Math.exp(-0.9 * dt);
  b.vx *= friction;
  b.vy *= friction;
  if (Math.hypot(b.vx, b.vy) < 12) { b.vx = 0; b.vy = 0; }
  // Pass trail: keep the last few ball positions while it travels.
  if (Math.hypot(b.vx, b.vy) > 200) {
    world.passTrail.push({ x: b.x, y: b.y });
    if (world.passTrail.length > 26) world.passTrail.shift();
  } else if (world.passTrail.length > 0 && Math.hypot(b.vx, b.vy) < 60) {
    world.passTrail.shift();
  }
  // Touchlines: the ball stays in play, bouncing softly off the sides.
  if (b.y < PITCH.y + BALL_RADIUS) { b.y = PITCH.y + BALL_RADIUS; b.vy = Math.abs(b.vy) * 0.55; if (sfx) sfx.bounce(); }
  if (b.y > PITCH.y + PITCH.h - BALL_RADIUS) { b.y = PITCH.y + PITCH.h - BALL_RADIUS; b.vy = -Math.abs(b.vy) * 0.55; if (sfx) sfx.bounce(); }
  // Goal lines: inside the mouth the ball can cross for a goal; outside it,
  // the boards behind the goal bounce it back.
  const midY = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(b.y - midY) < GOAL_MOUTH / 2;
  if (b.x < PITCH.x - GOAL_DEPTH) {
    if (!inMouth) { b.x = PITCH.x - GOAL_DEPTH; b.vx = Math.abs(b.vx) * 0.5; if (sfx) sfx.bounce(); }
  }
  if (b.x > PITCH.x + PITCH.w + GOAL_DEPTH) {
    if (!inMouth) { b.x = PITCH.x + PITCH.w + GOAL_DEPTH; b.vx = -Math.abs(b.vx) * 0.5; if (sfx) sfx.bounce(); }
  }
  // A diving keeper who meets a fast ball parries it away from the goal:
  // the save mechanic. Without this a shot the keeper reaches still scores.
  for (const p of world.players) {
    if (p.role !== 'GK' || p.diving <= 0) continue;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < KEEPER_RADIUS + BALL_RADIUS + 6) {
      const dir = p.team === 'blues' ? 1 : -1;
      // Parry it clear of the goalmouth, not back into the six-yard box.
      b.vx = dir * (430 + Math.random() * 180);
      b.vy = clamp((b.y - p.y) * 7, -420, 420);
      b.vz = 130;
      b.curve = 0;
      p.diving = 0;
      world.takeControlCooldown = 0.3;
      if (sfx) sfx.bounce();
      break;
    }
  }
  // A slow loose ball near a player is trapped; a pass finds its target.
  if (world.takeControlCooldown <= 0) {
    for (const p of world.players) {
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      const moving = Math.hypot(b.vx, b.vy);
      const isTarget = b.passTo === p;
      if (d < PLAYER_RADIUS + BALL_RADIUS + 6 && (moving < 340 || isTarget)) {
        world.carrier = p;
        b.free = false;
        b.passTo = null;
        b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0; b.curve = 0;
        world.passTrail = [];
        world.takeControlCooldown = 0.25;
        if (p.team === 'blues') world.controlled = bluesOf(world).indexOf(p);
        break;
      }
    }
  }
}

function checkGoal(world, sfx) {
  const b = world.ball;
  if (!b.free) return;
  const midY = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(b.y - midY) < GOAL_MOUTH / 2 - 4;
  if (b.x <= PITCH.x - GOAL_DEPTH + 2 && inMouth) {
    awardGoal(world, 'reds', sfx); // Reds attacked the left goal
  } else if (b.x >= PITCH.x + PITCH.w + GOAL_DEPTH - 2 && inMouth) {
    awardGoal(world, 'blues', sfx); // Blues attacked the right goal
  }
}

function awardGoal(world, team, sfx) {
  world.score[team] += 1;
  world.phase = 'goal';
  world.goalTimer = GOAL_PAUSE_SECONDS;
  world.banner = team === 'blues' ? 'GOAL! RIVERSIDE BLUES!' : 'GOAL! DOCKSIDE REDS!';
  world.bannerTimer = GOAL_PAUSE_SECONDS;
  world.flash = GOAL_PAUSE_SECONDS;
  world.kickoffTeam = team === 'blues' ? 'reds' : 'blues';
  world.ball.free = false;
  burstCrowd(world);
  if (sfx) { sfx.cheer(); sfx.whistle(false); }
}

function burstCrowd(world) {
  for (const c of world.crowd) c.jump = 0.5 + Math.random() * 0.7;
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2;
    world.particles.push({
      x: world.ball.x, y: world.ball.y - world.ball.z,
      vx: Math.cos(a) * (40 + Math.random() * 160),
      vy: Math.sin(a) * (40 + Math.random() * 160) - 60,
      life: 0.9 + Math.random() * 0.7,
      c: ['#ffd23e', '#ffffff', '#2f6df6', '#e0392e'][i % 4],
      r: 2 + Math.random() * 3,
    });
  }
}

function updateParticles(world, dt) {
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 260 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const c of world.crowd) c.jump = Math.max(0, c.jump - dt);
}

export function switchControlTo(world, player) {
  if (player.team !== 'blues') return false;
  world.controlled = bluesOf(world).indexOf(player);
  return true;
}

export function playerAt(world, x, y) {
  let best = null;
  let bestD = 34;
  for (const p of world.players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
