// Aurora Street Cup: every number the game is tuned by, in one place.
// The pitch is played in pitch coordinates (0..PITCH_W, 0..PITCH_H); the
// renderer adds the arena offset. Teams attack opposite goals.
export const PITCH_W = 960;
export const PITCH_H = 600;
// The canvas is 1280x800; the pitch sits at this offset inside it, with the
// stands around it and the scoreboard above it.
export const ARENA_W = 1280;
export const ARENA_H = 800;
export const PITCH_OX = 160;
export const PITCH_OY = 120;
export const GOAL_MOUTH = 150;
export const GOAL_DEPTH = 26;
export const MATCH_SECONDS = 120;
export const STEP = 1 / 60;

export const BALL_R = 7;
export const PLAYER_R = 13;

export const TEAMS = [
  {
    name: 'Ember Foxes',
    short: 'EMB',
    kit: '#ff6b35',
    kitDark: '#c2410c',
    trim: '#ffd166',
    attack: 1, // attacks the right-hand goal (+x)
  },
  {
    name: 'Tide Sharks',
    short: 'TID',
    kit: '#22d3ee',
    kitDark: '#0e7490',
    trim: '#f0f9ff',
    attack: -1, // attacks the left-hand goal (-x)
  },
];

// Where each shirt lines up at kickoff, in pitch coordinates.
export const FORMATION = [
  // team 0 (Ember, attacks right)
  [
    { role: 'GK', x: 56, y: 300 },
    { role: 'DF', x: 230, y: 170 },
    { role: 'DF', x: 230, y: 430 },
    { role: 'FW', x: 430, y: 215 },
    { role: 'FW', x: 430, y: 385 },
  ],
  // team 1 (Tide, attacks left): mirrored
  [
    { role: 'GK', x: 904, y: 300 },
    { role: 'DF', x: 730, y: 170 },
    { role: 'DF', x: 730, y: 430 },
    { role: 'FW', x: 530, y: 215 },
    { role: 'FW', x: 530, y: 385 },
  ],
];

export const SPEEDS = {
  walk: 168,
  sprint: 252,
  dribble: 150,
  ballFriction: 0.85, // ball velocity kept per second (exp decay)
  ballStop: 6,
  pass: 470,
  shoot: 660,
  shootRise: 150, // upward (z) speed of a hard shot
  gravity: 340,
  tackleRange: 30, // wider than the separation gap, so a presser can win it
  controlRange: 24,
  controlHeight: 16, // ball must be this low (z) to be controlled
  catchSpeed: 380, // a ball faster than this cannot be caught, only parried
};

export const STAMINA = {
  max: 100,
  drain: 30, // per second of sprinting
  regen: 13, // per second while not sprinting
  floor: 18, // below this, sprint is refused
};

export const AI = {
  pressRange: 90, // opponent within this of the carrier gets pressed
  shootRange: 270, // carrier this close to goal may shoot
  passWhenPressed: 70, // carrier pressed inside this range passes
  keeperRush: 130, // loose ball this close to goal brings the keeper out
  reaction: 0.12, // seconds between AI decisions
};

export const COLOURS = {
  night: '#0b1026',
  stand: '#141a38',
  standEdge: '#232c5c',
  pitchA: '#2f9e44',
  pitchB: '#2b8f3e',
  line: 'rgba(255,255,255,0.85)',
  board: '#101736',
  boardEdge: '#2c3a75',
  text: '#f8fafc',
  muted: '#94a3b8',
  gold: '#fbbf24',
  banner: '#f43f5e',
};
