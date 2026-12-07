// Team brains: every player who is not the human's controlled one gets their
// orders here. Roles stay simple on purpose — press the carrier, hold a shape,
// support the ball, shoot when close — so the match reads as soccer and the
// human's decisions (when to pass, when to shoot, when to sprint) matter.
import { AI, FORMATION, GOAL_MOUTH, PITCH_H, PITCH_W, SPEEDS, TEAMS } from './config.js';

function goalX(team) {
  return TEAMS[team].attack === 1 ? PITCH_W : 0;
}

function ownGoalX(team) {
  return TEAMS[team].attack === 1 ? 0 : PITCH_W;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function toward(from, to, speed) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return { x: 0, y: 0 };
  return { x: (dx / d) * speed, y: (dy / d) * speed };
}

function nearest(players, point, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (team !== undefined && p.team !== team) continue;
    const d = dist(p, point);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// Where a player should stand when their team does not have the ball: their
// formation spot, pulled toward the ball and back toward their own goal.
function shapeSpot(p, ball, team) {
  const spot = FORMATION[team][p.slot];
  const gx = ownGoalX(team);
  const pull = 0.35;
  const x = spot.x + (ball.x - spot.x) * pull * 0.5 + (gx - spot.x) * 0.12;
  const y = spot.y + (ball.y - spot.y) * pull * 0.5;
  return { x, y };
}

// Where a teammate should run when their team has the ball: ahead of the
// carrier and wide, so a pass has somewhere to go.
function supportSpot(p, carrier, team) {
  const spot = FORMATION[team][p.slot];
  const dir = TEAMS[team].attack;
  return {
    x: Math.max(60, Math.min(PITCH_W - 60, spot.x + dir * 130 + (carrier.x - spot.x) * 0.25)),
    y: Math.max(70, Math.min(PITCH_H - 70, spot.y + (carrier.y - spot.y) * 0.3)),
  };
}

export function decide(world, dt) {
  const { players, ball } = world;
  const carrier = ball.owner >= 0 ? players[ball.owner] : null;
  const carrierTeam = carrier ? carrier.team : -1;
  const decisions = new Map();

  for (const p of players) {
    if (p.controlled) continue; // the human drives this one
    const myGoal = { x: ownGoalX(p.team), y: PITCH_H / 2 };
    const theirGoal = { x: goalX(p.team), y: PITCH_H / 2 };
    let vel = { x: 0, y: 0 };
    let action = null;

    if (p.role === 'GK') {
      // Stand on the line between the ball and the goal, a step off the line,
      // tracking the ball's height on the line so a corner shot is covered.
      const t = 0.22;
      const gx = ownGoalX(p.team) === 0 ? 34 : PITCH_W - 34;
      const tx = gx + (ball.x - gx) * t;
      const ty = PITCH_H / 2 + (ball.y - PITCH_H / 2) * 0.75;
      const target = { x: tx, y: Math.max(PITCH_H / 2 - GOAL_MOUTH / 2, Math.min(PITCH_H / 2 + GOAL_MOUTH / 2, ty)) };
      const ballComing = ball.owner < 0 && Math.hypot(ball.vx, ball.vy) > 300 &&
        (p.team === 0 ? ball.vx < 0 : ball.vx > 0) &&
        Math.abs(ball.x - ownGoalX(p.team)) < 380;
      if (ballComing) {
        // A shot is coming: dive for where it crosses the line, not where
        // the ball is now.
        const t = (ownGoalX(p.team) - ball.x) / ball.vx;
        const crossY = ball.y + ball.vy * Math.max(0, t);
        const target = {
          x: ownGoalX(p.team) === 0 ? 34 : PITCH_W - 34,
          y: Math.max(PITCH_H / 2 - GOAL_MOUTH / 2 + 10, Math.min(PITCH_H / 2 + GOAL_MOUTH / 2 - 10, crossY)),
        };
        vel = toward(p, target, SPEEDS.sprint * 0.85);
      } else {
        vel = toward(p, target, SPEEDS.walk * 1.15);
      }
      // A loose ball close to the goal is the keeper's: rush it and clear.
      if (ball.owner < 0 && dist(p, ball) < AI.keeperRush && Math.abs(ball.x - ownGoalX(p.team)) < 220) {
        vel = toward(p, ball, SPEEDS.sprint * 0.85);
        if (dist(p, ball) < SPEEDS.controlRange) action = 'clear';
      }
      decisions.set(p.index, { vel, action });
      continue;
    }

    if (carrier && carrier.team === p.team) {
      if (p === carrier) {
        // Dribble at the goal; shoot in range, pass when pressed.
        const goalDist = dist(p, theirGoal);
        const pressers = players.filter(
          (o) => o.team !== p.team && dist(o, p) < 80,
        ).length;
        if (goalDist < 230 && Math.abs(p.y - PITCH_H / 2) < 160) {
          action = 'shoot';
        } else if (pressers >= 1) {
          action = 'pass';
        }
        const dir = goalDist > 60 ? toward(p, theirGoal, SPEEDS.dribble) : { x: 0, y: 0 };
        // Curve toward open space instead of straight into a defender:
        // dodge toward the middle of the pitch, never toward the boards.
        const ahead = players.find((o) => o.team !== p.team && Math.abs(o.y - p.y) < 40 &&
          (TEAMS[p.team].attack === 1 ? o.x > p.x && o.x - p.x < 120 : o.x < p.x && p.x - o.x < 120));
        if (ahead) {
          dir.y += (p.y < PITCH_H / 2 ? 1 : -1) * SPEEDS.dribble * 0.55;
          dir.x *= 0.8;
        }
        vel = dir;
      } else {
        vel = toward(p, supportSpot(p, carrier, p.team), SPEEDS.walk);
      }
    } else if (carrier) {
      // Defending: the nearest two press, the rest hold shape.
      const pressers = players
        .filter((o) => o.team === p.team && o.role !== 'GK')
        .sort((a, b) => dist(a, carrier) - dist(b, carrier));
      const rank = pressers.indexOf(p);
      if (rank === 0 || (rank === 1 && dist(p, carrier) < 200)) {
        vel = toward(p, { x: carrier.x, y: carrier.y }, rank === 0 ? SPEEDS.sprint * 0.92 : SPEEDS.walk);
      } else {
        vel = toward(p, shapeSpot(p, ball, p.team), SPEEDS.walk);
      }
    } else {
      // Loose ball: the nearest of each team chases, the rest shape up.
      const chaser = nearest(players, ball, p.team);
      if (p === chaser) vel = toward(p, ball, SPEEDS.sprint * 0.95);
      else vel = toward(p, shapeSpot(p, ball, p.team), SPEEDS.walk);
    }
    decisions.set(p.index, { vel, action });
  }
  return decisions;
}

// Pick the best teammate to pass to: the one furthest upfield who is not
// tightly marked, preferring the direction the carrier faces.
export function pickPassTarget(players, carrier) {
  const dir = TEAMS[carrier.team].attack;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of players) {
    if (mate.team !== carrier.team || mate === carrier) continue;
    const dx = (mate.x - carrier.x) * dir;
    const dy = mate.y - carrier.y;
    if (dx < -30) continue; // never pass backwards
    const marking = players.filter(
      (o) => o.team !== carrier.team && dist(o, mate) < 70,
    ).length;
    const score = dx * 1.2 - Math.abs(dy) * 0.4 - marking * 90;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}
