// Ball and player physics in pitch coordinates. The ball flies in three
// dimensions: x/y on the pitch and z above it, so a hard shot rises and falls
// while its shadow stays on the grass. Players can only touch a low ball.
import { BALL_R, GOAL_DEPTH, GOAL_MOUTH, PITCH_H, PITCH_W, PLAYER_R, SPEEDS } from './config.js';

const GOAL_TOP = (PITCH_H - GOAL_MOUTH) / 2;
const GOAL_BOTTOM = (PITCH_H + GOAL_MOUTH) / 2;

export function inMouth(y) {
  return y > GOAL_TOP && y < GOAL_BOTTOM;
}

// One fixed step of the ball: friction, gravity, the walls, the goal posts,
// and the net. Returns 'goal-left' / 'goal-right' when the ball crosses a
// goal line inside the mouth, else null.
export function stepBall(ball, dt) {
  const decay = Math.exp(-SPEEDS.ballFriction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  if (Math.hypot(ball.vx, ball.vy) < SPEEDS.ballStop) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= SPEEDS.gravity * dt;
  if (ball.z <= 0) {
    if (ball.vz < -60) ball.vz = -ball.vz * 0.35;
    else {
      ball.z = 0;
      ball.vz = 0;
    }
    if (ball.z < 0) ball.z = 0;
  }

  // Goal lines: inside the mouth the ball scores the moment it crosses the
  // line — a shot on target is a goal, not a save.
  if (ball.x < 0 && inMouth(ball.y) && ball.z < 60) return 'goal-left';
  if (ball.x > PITCH_W && inMouth(ball.y) && ball.z < 60) return 'goal-right';
  // Outside the mouth the end lines are walls (the ball bounces back).
  if (!inMouth(ball.y)) {
    if (ball.x < BALL_R) {
      ball.x = BALL_R;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x > PITCH_W - BALL_R) {
      ball.x = PITCH_W - BALL_R;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  } else {
    // Inside the mouth, keep the ball from getting lost behind the goal.
    if (ball.x < -GOAL_DEPTH) ball.x = -GOAL_DEPTH;
    if (ball.x > PITCH_W + GOAL_DEPTH) ball.x = PITCH_W + GOAL_DEPTH;
  }
  // Goal posts: the two mouth corners stop the ball dead-ish.
  for (const py of [GOAL_TOP, GOAL_BOTTOM]) {
    for (const px of [0, PITCH_W]) {
      const dx = ball.x - px;
      const dy = ball.y - py;
      const d = Math.hypot(dx, dy);
      if (d < BALL_R + 4 && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        ball.x = px + nx * (BALL_R + 4);
        ball.y = py + ny * (BALL_R + 4);
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 1.6 * dot * nx;
          ball.vy -= 1.6 * dot * ny;
        }
      }
    }
  }
  if (ball.y < BALL_R) {
    ball.y = BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH_H - BALL_R) {
    ball.y = PITCH_H - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

// Move one player toward a desired velocity, capped by their speed, and keep
// them on the pitch (goalkeepers may step a little into their own goal mouth).
export function stepPlayer(p, vx, vy, dt, maxSpeed) {
  const len = Math.hypot(vx, vy);
  if (len > maxSpeed) {
    vx = (vx / len) * maxSpeed;
    vy = (vy / len) * maxSpeed;
  }
  p.vx = vx;
  p.vy = vy;
  p.x += vx * dt;
  p.y += vy * dt;
  if (len > 10) {
    p.dirX = vx / len;
    p.dirY = vy / len;
  }
  p.x = Math.max(PLAYER_R, Math.min(PITCH_W - PLAYER_R, p.x));
  p.y = Math.max(PLAYER_R, Math.min(PITCH_H - PLAYER_R, p.y));
}

// Push two overlapping players apart so the pack never stacks.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// The ball rests at a carrier's feet, just ahead of them, and travels with them.
export function dribble(ball, carrier) {
  ball.x = carrier.x + carrier.dirX * (PLAYER_R + BALL_R + 2);
  ball.y = carrier.y + carrier.dirY * (PLAYER_R + BALL_R + 2);
  ball.z = 0;
  ball.vx = carrier.vx;
  ball.vy = carrier.vy;
  ball.vz = 0;
}

// Kick the ball loose in a direction: pass keeps it low, a shot gives it lift.
export function kick(ball, dirX, dirY, speed, lift = 0) {
  const len = Math.hypot(dirX, dirY) || 1;
  ball.vx = (dirX / len) * speed;
  ball.vy = (dirY / len) * speed;
  ball.vz = lift;
  ball.owner = -1;
}
