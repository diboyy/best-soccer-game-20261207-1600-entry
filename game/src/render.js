// Riverside Derby — render.js
// Everything the eye sees, drawn on one canvas: dusk sky, floodlights,
// the striped riverside pitch, goals, crowd, kits, the ball, the
// scoreboard and the screens. One clear job: drawing.

import { CANVAS_W, CANVAS_H, PITCH, GOAL_MOUTH, GOAL_DEPTH, TEAMS } from './config.js';
import { formatClock } from './world.js';

const SKY_TOP = '#1b2350';
const SKY_BOTTOM = '#e8824a';

export function drawWorld(ctx, world) {
  drawSky(ctx, world);
  drawPitch(ctx);
  drawCrowd(ctx, world);
  drawGoals(ctx);
  drawPassTrail(ctx, world);
  drawPlayers(ctx, world);
  drawBall(ctx, world);
  drawParticles(ctx, world);
  drawScoreboard(ctx, world);
  drawBanner(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'fulltime') drawFullTime(ctx, world);
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.62, '#7a4a72');
  g.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, PITCH.y);
  // The river, catching the last light beyond the far touchline.
  ctx.fillStyle = '#3f6d8e';
  ctx.fillRect(0, PITCH.y - 14, CANVAS_W, 8);
  ctx.fillStyle = 'rgba(255, 190, 110, 0.55)';
  for (let x = 30; x < CANVAS_W; x += 130) {
    ctx.fillRect(x + ((world.clock * 6) % 40), PITCH.y - 12, 44, 2);
  }
  // Floodlights at the four corners, glowing over the dusk.
  for (const [fx, fy] of [[70, 8], [CANVAS_W - 70, 8], [70, PITCH.y - 22], [CANVAS_W - 70, PITCH.y - 22]]) {
    ctx.strokeStyle = '#2c3550';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 26);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, 46);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 220, 140, 0.35)');
    glow.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, fy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6cf';
    ctx.fillRect(fx - 12, fy - 5, 24, 10);
  }
  // A few early stars.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (const [sx, sy] of [[180, 18], [430, 10], [700, 22], [960, 12], [1150, 26]]) {
    ctx.fillRect(sx, sy, 2, 2);
  }
}

function drawPitch(ctx) {
  // Striped grass, mown in bands.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f8f4e' : '#2a8347';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 12, PITCH.y, PITCH.w / 12, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas, six-yard boxes and penalty spots at both ends.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
    const inX = dir === 1 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + inX * 150), PITCH.y + PITCH.h / 2 - 130, 150, 260);
    ctx.strokeRect(Math.min(gx, gx + inX * 62), PITCH.y + PITCH.h / 2 - 78, 62, 156);
    ctx.beginPath();
    ctx.arc(gx + inX * 108, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // The D: an arc around the penalty spot, only the part outside the box.
    const dAngle = Math.acos(42 / 90);
    ctx.beginPath();
    ctx.arc(gx + inX * 108, PITCH.y + PITCH.h / 2, 90, dir === 1 ? -dAngle : Math.PI - dAngle, dir === 1 ? dAngle : Math.PI + dAngle);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0, a1] of [
    [PITCH.x, PITCH.y, 0, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2, Math.PI],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI, Math.PI * 1.5],
    [PITCH.x, PITCH.y + PITCH.h, Math.PI * 1.5, Math.PI * 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a1);
    ctx.stroke();
  }
}

function drawCrowd(ctx, world) {
  for (const c of world.crowd) {
    ctx.fillStyle = c.c;
    ctx.beginPath();
    ctx.arc(c.x, c.y - c.jump * 10, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGoals(ctx) {
  const midY = PITCH.y + PITCH.h / 2;
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
    const outX = gx - dir * GOAL_DEPTH;
    // Net, drawn as a pale mesh box behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, outX), midY - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = midY - GOAL_MOUTH / 2 + (i * GOAL_MOUTH) / 4;
      ctx.beginPath(); ctx.moveTo(Math.min(gx, outX), y); ctx.lineTo(Math.max(gx, outX), y); ctx.stroke();
    }
    for (let i = 0; i <= 2; i++) {
      const x = Math.min(gx, outX) + (i * GOAL_DEPTH) / 2;
      ctx.beginPath(); ctx.moveTo(x, midY - GOAL_MOUTH / 2); ctx.lineTo(x, midY + GOAL_MOUTH / 2); ctx.stroke();
    }
    // Posts and crossbar, white and thick so they read at a glance.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gx, midY - GOAL_MOUTH / 2);
    ctx.lineTo(gx, midY + GOAL_MOUTH / 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(gx, midY - GOAL_MOUTH / 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx, midY + GOAL_MOUTH / 2, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPassTrail(ctx, world) {
  const trail = world.passTrail;
  if (trail.length < 2) return;
  for (let i = 1; i < trail.length; i++) {
    const a = i / trail.length;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(a * 0.75).toFixed(2)})`;
    ctx.lineWidth = 2 + a * 3;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
}

function drawPlayers(ctx, world) {
  const blues = world.players.filter((q) => q.team === 'blues');
  for (const p of world.players) {
    const team = TEAMS[p.team];
    const isControlled = p.team === 'blues' && blues.indexOf(p) === world.controlled;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + 12, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled-player ring, so the eye finds its player at once.
    if (isControlled) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Body: shirt circle, head, shorts, direction tick.
    const lean = p.diving > 0 ? 0.5 : 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.diving > 0) ctx.rotate(p.team === 'blues' ? -lean : lean);
    ctx.fillStyle = team.shorts;
    ctx.beginPath();
    ctx.arc(0, 7, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    // Chest stripe + number.
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-13, -3);
    ctx.lineTo(13, -3);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), 0, 4);
    // Head.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 4, Math.sin(p.facing) * 4 - 14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Keeper gloves: a white dot at the hands when diving.
    if (p.role === 'GK' && p.diving > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(p.facing) * 18, p.y + Math.sin(p.facing) * 18, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Name tag for the controlled player.
    if (isControlled) {
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      const w = ctx.measureText(p.name).width + 12;
      ctx.fillRect(p.x - w / 2, p.y - 52, w, 16);
      ctx.fillStyle = '#ffd23e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.name, p.x, p.y - 44);
    }
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  // Shadow stays on the grass; the ball rises above it.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 6, 9 - Math.min(4, b.z / 30), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = b.y - b.z;
  const speed = Math.hypot(b.vx, b.vy);
  // Motion streak when it flies.
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - (b.vx / speed) * 26, by - (b.vy / speed) * 26);
    ctx.lineTo(b.x, by);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, by, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(b.x, by, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222222';
  for (const [px, py] of [[-5, -4], [5, -4], [-5, 4], [5, 4]]) {
    ctx.beginPath();
    ctx.arc(b.x + px, by + py, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.c;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, world) {
  const cx = CANVAS_W / 2;
  const flash = world.flash > 0 && Math.floor(world.flash * 6) % 2 === 0;
  const bg = flash ? '#ffd23e' : 'rgba(10, 14, 34, 0.92)';
  const fg = flash ? '#111111' : '#ffffff';
  ctx.fillStyle = bg;
  roundRect(ctx, cx - 210, 10, 420, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 210, 10, 420, 52, 10);
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BLUES', cx - 128, 36);
  ctx.fillText('REDS', cx + 128, 36);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${world.score.blues}  —  ${world.score.reds}`, cx, 36);
  // The match clock, in its own chip on the right of the board.
  ctx.fillStyle = flash ? '#111111' : '#0b1026';
  roundRect(ctx, cx + 218, 10, 92, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, cx + 218, 10, 92, 52, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(formatClock(world.clock), cx + 264, 36);
  // Stamina bar for the controlled player, under the board.
  if (world.phase === 'play') {
    const me = world.players.filter((q) => q.team === 'blues')[world.controlled];
    ctx.fillStyle = 'rgba(10, 14, 34, 0.85)';
    roundRect(ctx, cx - 100, 68, 200, 12, 6);
    ctx.fill();
    ctx.fillStyle = me.stamina > 30 ? '#7ed957' : '#ff5a4e';
    roundRect(ctx, cx - 98, 70, 196 * (me.stamina / 100), 8, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(me.sprinting ? 'SPRINT' : 'STAMINA', cx - 106, 77);
    ctx.textAlign = 'center';
  }
}

function drawBanner(ctx, world) {
  if (!world.banner || world.bannerTimer <= 0) return;
  const alpha = Math.min(1, world.bannerTimer);
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(world.banner).width + 80;
  ctx.fillStyle = 'rgba(10, 14, 34, 0.85)';
  roundRect(ctx, CANVAS_W / 2 - w / 2, CANVAS_H / 2 - 130, w, 84, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  roundRect(ctx, CANVAS_W / 2 - w / 2, CANVAS_H / 2 - 130, w, 84, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(world.banner, CANVAS_W / 2, CANVAS_H / 2 - 88);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  void world;
  ctx.fillStyle = 'rgba(8, 10, 28, 0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('RIVERSIDE DERBY', CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Riverside Blues  vs  Dockside Reds', CANVAS_W / 2, 310);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('A 2-minute derby at dusk on the river pitch. First to the final whistle wins the night.', CANVAS_W / 2, 352);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', CANVAS_W / 2, 420);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('Arrows / WASD move · X pass · Space shoot · Shift sprint · Click a blue teammate to switch', CANVAS_W / 2, 462);
  ctx.fillText('Shape the move: pass, press, sprint on stamina — don\'t just chase the ball.', CANVAS_W / 2, 490);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(8, 10, 28, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 60px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(world.result, CANVAS_W / 2, 310);
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.blues.short} ${world.score.blues} — ${world.score.reds} ${TEAMS.reds.short}`, CANVAS_W / 2, 400);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('The riverside crowd heads home. Press R to play the derby again.', CANVAS_W / 2, 470);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
