// Staged scenes for screenshots: each one puts a deterministic moment of the
// match on screen — kickoff, open play, a goal, full time — so the maker's
// screenshots show the game itself, not a lucky frame.
import { createMatch } from './match.js';
import { PITCH_H, PITCH_W } from './config.js';
import { createRandom, range } from './random.js';

function scatter(rand, world, score, timeLeft) {
  world.score = score;
  world.timeLeft = timeLeft;
  // Nudge every outfield player off their kickoff spot, as a real rally does.
  for (const p of world.players) {
    if (p.role === 'GK') continue;
    p.x = Math.max(40, Math.min(PITCH_W - 40, p.x + range(rand, -190, 190)));
    p.y = Math.max(40, Math.min(PITCH_H - 40, p.y + range(rand, -140, 140)));
    p.dirX = p.team === 0 ? 1 : -1;
    p.dirY = range(rand, -0.4, 0.4);
  }
}

export function stageShot(name, seed) {
  const rand = createRandom(seed);
  const world = createMatch();
  if (name === 'start') {
    world.phase = 'title';
    world.score = [0, 0];
    world.timeLeft = 120;
    return { world, screen: 'title' };
  }
  if (name === 'play') {
    world.phase = 'play';
    scatter(rand, world, [1, 0], 83);
    // A Fox forward carries the ball up the right wing, a Shark closing in.
    const carrier = world.players[4];
    carrier.x = 640;
    carrier.y = 240;
    carrier.dirX = 1;
    carrier.dirY = -0.2;
    carrier.controlled = true;
    world.players.forEach((p) => { if (p !== carrier) p.controlled = false; });
    const chaser = world.players[8];
    chaser.x = 610;
    chaser.y = 300;
    world.ball.owner = carrier.index;
    world.ball.x = carrier.x + 20;
    world.ball.y = carrier.y - 4;
    world.ball.z = 0;
    carrier.stamina = 62;
    world.message = '';
    world.messageTimer = 0;
    return { world, screen: 'play' };
  }
  if (name === 'goal') {
    world.phase = 'goal';
    scatter(rand, world, [2, 1], 47);
    world.goalScorer = 0;
    world.goalTimer = 1.9; // banner at full size
    world.excitement = 1;
    // The ball is in the right-hand net; the scorer runs to the corner.
    world.ball.owner = -1;
    world.ball.x = PITCH_W + 14;
    world.ball.y = PITCH_H / 2 - 18;
    world.ball.z = 0;
    world.ball.vx = 0;
    world.ball.vy = 0;
    const scorer = world.players[3];
    scorer.x = PITCH_W - 130;
    scorer.y = 130;
    scorer.dirX = 0.4;
    scorer.dirY = -0.9;
    world.message = '';
    world.messageTimer = 0;
    return { world, screen: 'play' };
  }
  // 'end' (and anything unknown): the full-time screen.
  world.phase = 'over';
  scatter(rand, world, [3, 2], 0);
  world.ball.owner = -1;
  world.ball.x = PITCH_W / 2 + 120;
  world.ball.y = PITCH_H / 2 + 60;
  world.shots = [9, 7];
  world.passes = [31, 26];
  return { world, screen: 'over' };
}
