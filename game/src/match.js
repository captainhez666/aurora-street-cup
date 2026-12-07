// The match itself: kickoff, the clock, the score, who controls the ball,
// stamina, goals and full time. The human always plays for the Ember Foxes
// (team 0); the controlled shirt switches to the Fox nearest the ball.
import { AI, FORMATION, MATCH_SECONDS, PITCH_H, PITCH_OX, PITCH_OY, PITCH_W, SPEEDS, STAMINA, TEAMS } from './config.js';
import { decide, pickPassTarget } from './ai.js';
import { dribble, kick, separatePlayers, stepBall, stepPlayer } from './physics.js';

function makePlayers() {
  const players = [];
  for (let team = 0; team < 2; team++) {
    for (let slot = 0; slot < 5; slot++) {
      const spot = FORMATION[team][slot];
      players.push({
        index: players.length,
        team,
        slot,
        role: spot.role,
        num: slot + 1,
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        dirX: TEAMS[team].attack,
        dirY: 0,
        stamina: STAMINA.max,
        controlled: false,
        tackleCooldown: 0,
        kickCooldown: 0,
      });
    }
  }
  return players;
}

export function createMatch() {
  const players = makePlayers();
  players[3].controlled = true; // a Fox forward starts on the ball
  return {
    players,
    ball: { x: PITCH_W / 2, y: PITCH_H / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: 3 },
    score: [0, 0],
    timeLeft: MATCH_SECONDS,
    phase: 'title', // title | play | goal | over
    goalTimer: 0,
    goalScorer: -1,
    kickoffTeam: 0,
    grace: 0, // seconds after a kickoff in which nobody can tackle
    excitement: 0.25,
    message: '',
    messageTimer: 0,
    aiTimer: 0,
    decisions: new Map(),
    shots: [0, 0],
    passes: [0, 0],
  };
}

function resetKickoff(world, team) {
  const spots = makePlayers();
  for (let i = 0; i < world.players.length; i++) {
    const p = world.players[i];
    const s = spots[i];
    p.x = s.x;
    p.y = s.y;
    p.vx = 0;
    p.vy = 0;
    p.dirX = TEAMS[p.team].attack;
    p.dirY = 0;
    p.stamina = Math.max(p.stamina, 60);
    p.tackleCooldown = 0;
  }
  const carrier = world.players[team === 0 ? 3 : 8];
  world.ball.x = PITCH_W / 2;
  world.ball.y = PITCH_H / 2;
  world.ball.z = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.owner = carrier.index;
  world.kickoffTeam = team;
  world.grace = 1.5;
  world.players.forEach((p) => { p.controlled = false; });
  const controlled = team === 0 ? carrier : world.players[3];
  controlled.controlled = true;
}

function nearestFoxToBall(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function doPass(world, carrier, audio, aim) {
  if (aim) {
    // A mouse click aims the pass at that spot on the pitch.
    kick(world.ball, aim.x - carrier.x, aim.y - carrier.y, SPEEDS.pass, 0);
    world.passes[carrier.team]++;
    audio.kick(0.8);
    return;
  }
  const target = pickPassTarget(world.players, carrier);
  if (!target) return;
  const lead = 0.25;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  kick(world.ball, tx - carrier.x, ty - carrier.y, SPEEDS.pass, 0);
  world.passes[carrier.team]++;
  audio.kick(0.8);
}

function doShoot(world, carrier, audio, aimX, aimY) {
  const goalX = TEAMS[carrier.team].attack === 1 ? PITCH_W : 0;
  const gx = aimX !== undefined ? aimX : goalX;
  let gy = aimY;
  if (gy === undefined) {
    // Aim at the corner furthest from the opposing keeper: a shot at the
    // keeper is a save, a shot at the post is a goal.
    const keeper = world.players.find((p) => p.team !== carrier.team && p.role === 'GK');
    gy = keeper && keeper.y < PITCH_H / 2 ? PITCH_H / 2 + 58 : PITCH_H / 2 - 58;
  }
  kick(world.ball, gx - carrier.x, gy - carrier.y, SPEEDS.shoot, SPEEDS.shootRise);
  world.shots[carrier.team]++;
  audio.kick(1);
}

function doClear(world, carrier, audio) {
  const dir = TEAMS[carrier.team].attack;
  kick(world.ball, dir * 2, (PITCH_H / 2 - carrier.y) * 0.01 + (carrier.y < PITCH_H / 2 ? 0.4 : -0.4), SPEEDS.shoot * 0.9, 40);
  audio.kick(1);
}

export function stepMatch(world, input, audio, dt, actions = []) {

  if (world.phase === 'title') {
    if (actions.includes('confirm') || actions.includes('shoot') || actions.includes('pass')) {
      world.phase = 'play';
      resetKickoff(world, 0);
      audio.unlock();
      audio.whistle(1);
      world.message = 'Kick off!';
      world.messageTimer = 1.6;
    }
    return;
  }

  if (world.phase === 'over') {
    if (actions.includes('restart') || actions.includes('confirm')) {
      const fresh = createMatch();
      Object.assign(world, fresh);
      world.phase = 'play';
      resetKickoff(world, 0);
      audio.whistle(1);
    }
    return;
  }

  if (world.phase === 'goal') {
    world.goalTimer -= dt;
    world.excitement = Math.max(0.3, world.excitement - dt * 0.25);
    // The scorer's teammates drift toward the corner in celebration.
    for (const p of world.players) {
      if (p.team === world.goalScorer) {
        const tx = TEAMS[p.team].attack === 1 ? PITCH_W - 120 : 120;
        const ty = p.y < PITCH_H / 2 ? 120 : PITCH_H - 120;
        stepPlayer(p, (tx - p.x) * 0.8, (ty - p.y) * 0.8, dt, SPEEDS.walk * 0.5);
      }
    }
    if (world.goalTimer <= 0) {
      resetKickoff(world, 1 - world.goalScorer);
      world.phase = 'play';
      world.message = 'Kick off!';
      world.messageTimer = 1.4;
      audio.whistle(1);
    }
    return;
  }

  // ---- phase 'play' ----
  world.timeLeft -= dt;
  if (world.grace > 0) world.grace -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.phase = 'over';
    world.ball.owner = -1;
    audio.whistle(3);
    return;
  }
  if (world.messageTimer > 0) world.messageTimer -= dt;
  world.excitement = Math.max(0.2, world.excitement - dt * 0.05);

  // AI thinks on a short tick, not every frame.
  world.aiTimer -= dt;
  if (world.aiTimer <= 0) {
    world.aiTimer = AI.reaction;
    world.decisions = decide(world, dt);
  }

  // The controlled Fox: nearest outfielder to the ball, or the carrier.
  const carrier = world.ball.owner >= 0 ? world.players[world.ball.owner] : null;
  let want = carrier && carrier.team === 0 ? carrier : nearestFoxToBall(world);
  if (want && !want.controlled) {
    world.players.forEach((p) => { p.controlled = false; });
    want.controlled = true;
  }

  const move = input ? input.move() : { x: 0, y: 0, sprint: false };
  const click = input ? input.consumeClick() : null;
  const clickPitch = click ? screenToPitch(click) : null;

  for (const p of world.players) {
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    let vel;
    let action = null;
    if (p.controlled) {
      const wantSprint = move.sprint && p.stamina > STAMINA.floor;
      const speed = wantSprint ? SPEEDS.sprint : (world.ball.owner === p.index ? SPEEDS.dribble : SPEEDS.walk);
      vel = { x: move.x * speed, y: move.y * speed };
      if (wantSprint && (move.x !== 0 || move.y !== 0)) p.stamina = Math.max(0, p.stamina - STAMINA.drain * dt);
      else p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regen * dt);
      // Human actions only matter with the ball.
      if (world.ball.owner === p.index) {
        if (actions.includes('pass')) action = 'pass';
        else if (actions.includes('shoot')) action = 'shoot';
      }
    } else {
      const d = world.decisions.get(p.index);
      vel = d ? d.vel : { x: 0, y: 0 };
      action = d ? d.action : null;
      p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regen * dt * 0.5);
    }
    const maxSpeed = Math.hypot(vel.x, vel.y);
    stepPlayer(p, vel.x, vel.y, dt, Math.max(maxSpeed, 1));

    if (action && world.ball.owner === p.index && p.kickCooldown <= 0) {
      p.kickCooldown = 0.8;
      if (action === 'pass') doPass(world, p, audio, p.controlled ? clickPitch : null);
      else if (action === 'shoot') doShoot(world, p, audio);
      else if (action === 'clear') doClear(world, p, audio);
    }
  }

  // A click while the carrier is controlled aims the pass at the click.
  // (The input layer already turned the click into a pass action.)

  separatePlayers(world.players);

  // Ball: dribble with its carrier, or fly free.
  if (world.ball.owner >= 0) {
    const owner = world.players[world.ball.owner];
    dribble(world.ball, owner);
    // Tackles: an opponent close to the carrier wins it clean — the ball
    // changes feet at once, so a good press is rewarded and the game flows.
    // No tackling during the grace right after a kickoff.
    for (const o of world.players) {
      if (world.grace > 0) break;
      if (o.team === owner.team || o.tackleCooldown > 0) continue;
      const d = Math.hypot(o.x - owner.x, o.y - owner.y);
      if (d < SPEEDS.tackleRange) {
        world.ball.owner = o.index;
        o.tackleCooldown = 0.9;
        owner.tackleCooldown = 0.9;
        audio.kick(0.5);
        break;
      }
    }
  } else {
    const goal = stepBall(world.ball, dt);
    if (goal === 'goal-left') return onGoal(world, 1, audio);
    if (goal === 'goal-right') return onGoal(world, 0, audio);
    const speed = Math.hypot(world.ball.vx, world.ball.vy);
    if (speed >= SPEEDS.catchSpeed) {
      // A hard shot cannot be caught: the keeper can only parry it away.
      for (const p of world.players) {
        if (p.role !== 'GK' || p.tackleCooldown > 0) continue;
        const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
        if (d < 30) {
          world.ball.vx = -world.ball.vx * 0.45 + (Math.random() - 0.5) * 160;
          world.ball.vy = -world.ball.vy * 0.3 + (Math.random() < 0.5 ? -1 : 1) * 140;
          world.ball.vz = 60;
          p.tackleCooldown = 0.6;
          audio.bounce();
          break;
        }
      }
    } else if (world.ball.z < SPEEDS.controlHeight) {
      // A low, slow ball close to a player is theirs.
      let best = null;
      let bestD = SPEEDS.controlRange;
      for (const p of world.players) {
        const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      if (best) {
        world.ball.owner = best.index;
        audio.bounce();
      }
    }
  }
}

// The click point arrives in canvas pixels; the pitch sits at a fixed offset.
export function screenToPitch(point) {
  return { x: point.x - PITCH_OX, y: point.y - PITCH_OY };
}

function onGoal(world, team, audio) {
  world.score[team]++;
  world.goalScorer = team;
  world.phase = 'goal';
  world.goalTimer = 2.6;
  world.excitement = 1;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  audio.cheer();
  audio.whistle(1);
}
