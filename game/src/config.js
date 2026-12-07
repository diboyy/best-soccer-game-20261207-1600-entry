// Riverside Derby — config.js
// Every fixed number of the game: pitch, teams, timing, colours.
// One clear job: constants. Nothing here runs or draws.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The pitch sits under a dusk sky strip; the scoreboard lives in that strip.
export const PITCH = { x: 48, y: 96, w: 1184, h: 576 };
export const GOAL_MOUTH = 150; // height of the goal opening, centred on the pitch
export const GOAL_DEPTH = 26; // how far the net sticks out past the goal line

export const MATCH_SECONDS = 120; // a 2-minute match
export const GOAL_PAUSE_SECONDS = 3.0; // crowd cheer + GOAL banner before kick-off resumes

export const PLAYER_RADIUS = 15;
export const BALL_RADIUS = 8;
export const KEEPER_RADIUS = 16;

export const WALK_SPEED = 235;
export const SPRINT_SPEED = 330;
export const SPRINT_DRAIN = 42; // stamina points per second while sprinting
export const SPRINT_REGEN = 26; // stamina points per second while not sprinting
export const PASS_SPEED = 560;
export const SHOT_SPEED = 780;
export const DRIBBLE_OFFSET = 24; // ball sits this far ahead of its carrier

// Riverside Blues (home, player) attack the right-hand goal; Dockside Reds attack left.
export const TEAMS = {
  blues: {
    name: 'Riverside Blues',
    short: 'BLUES',
    shirt: '#2f6df6',
    trim: '#ffffff',
    shorts: '#16264d',
    socks: '#2f6df6',
    attackDir: 1,
  },
  reds: {
    name: 'Dockside Reds',
    short: 'REDS',
    shirt: '#e0392e',
    trim: '#ffd23e',
    shorts: '#4d1616',
    socks: '#e0392e',
    attackDir: -1,
  },
};

// Formation spots (fractions of the pitch, from each team's own goal outwards).
// Roles: GK, DF, MF, MF, ST — 5v5.
export const FORMATION = [
  { role: 'GK', fx: 0.05, fy: 0.50 },
  { role: 'DF', fx: 0.24, fy: 0.50 },
  { role: 'MF', fx: 0.46, fy: 0.28 },
  { role: 'MF', fx: 0.46, fy: 0.72 },
  { role: 'ST', fx: 0.62, fy: 0.50 },
];

export const PLAYER_NAMES = {
  blues: ['B. Okafor', 'T. Wren', 'M. Sari', 'J. Holt', 'K. Adeyemi'],
  reds: ['R. Voss', 'D. Kaur', 'L. Brandt', 'S. Novak', 'P. Marino'],
};

export const CROWD_SEED = 20261207;
