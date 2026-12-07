// Everything the eye sees: the night arena, the striped pitch, the crowd, the
// two kits, the ball and its shadow, the scoreboard and the banners. The
// canvas is 1280x800; the pitch sits at (PITCH_OX, PITCH_OY) inside it.
import { ARENA_H, ARENA_W, BALL_R, COLOURS, GOAL_DEPTH, GOAL_MOUTH, MATCH_SECONDS, PITCH_H, PITCH_OX, PITCH_OY, PITCH_W, PLAYER_R, TEAMS } from './config.js';
import { createRandom, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GOAL_TOP = (PITCH_H - GOAL_MOUTH) / 2;
const GOAL_BOTTOM = (PITCH_H + GOAL_MOUTH) / 2;

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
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

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = createRandom(20261207);
  // The crowd: a few hundred fixed dots in the stands, each with a colour,
  // a size and a bounce phase; excitement makes them jump.
  const crowd = [];
  for (let i = 0; i < 520; i++) {
    const side = Math.floor(rand() * 4);
    let x;
    let y;
    if (side === 0) { x = range(rand, 20, ARENA_W - 20); y = range(rand, 16, PITCH_OY - 14); }
    else if (side === 1) { x = range(rand, 20, ARENA_W - 20); y = range(rand, PITCH_OY + PITCH_H + 14, ARENA_H - 16); }
    else if (side === 2) { x = range(rand, 16, PITCH_OX - 14); y = range(rand, 60, ARENA_H - 60); }
    else { x = range(rand, PITCH_OX + PITCH_W + 14, ARENA_W - 16); y = range(rand, 60, ARENA_H - 60); }
    crowd.push({
      x, y,
      r: range(rand, 2.2, 4.2),
      color: ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#e2e8f0'][Math.floor(rand() * 6)],
      phase: rand() * Math.PI * 2,
    });
  }

  function drawCrowd(world, now) {
    const jump = world.excitement * 7;
    for (const c of crowd) {
      const bob = Math.sin(now / 240 + c.phase) * jump * (0.5 + 0.5 * Math.sin(c.phase * 3));
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(c.x, c.y - Math.max(0, bob), c.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPitch() {
    // Stripes.
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? COLOURS.pitchA : COLOURS.pitchB;
      ctx.fillRect(PITCH_OX + (i * PITCH_W) / 8, PITCH_OY, PITCH_W / 8, PITCH_H);
    }
    ctx.strokeStyle = COLOURS.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(PITCH_OX, PITCH_OY, PITCH_W, PITCH_H);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH_OX + PITCH_W / 2, PITCH_OY);
    ctx.lineTo(PITCH_OX + PITCH_W / 2, PITCH_OY + PITCH_H);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH_OX + PITCH_W / 2, PITCH_OY + PITCH_H / 2, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLOURS.line;
    ctx.beginPath();
    ctx.arc(PITCH_OX + PITCH_W / 2, PITCH_OY + PITCH_H / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const left of [true, false]) {
      const x = left ? PITCH_OX : PITCH_OX + PITCH_W;
      const dir = left ? 1 : -1;
      ctx.strokeRect(Math.min(x, x + dir * 130), PITCH_OY + 110, 130, PITCH_H - 220);
      ctx.strokeRect(Math.min(x, x + dir * 52), PITCH_OY + 205, 52, PITCH_H - 410);
      ctx.beginPath();
      ctx.arc(x + dir * 88, PITCH_OY + PITCH_H / 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Corner arcs.
    for (const [cx, cy] of [
      [PITCH_OX, PITCH_OY], [PITCH_OX + PITCH_W, PITCH_OY],
      [PITCH_OX, PITCH_OY + PITCH_H], [PITCH_OX + PITCH_W, PITCH_OY + PITCH_H],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawGoals() {
    for (const left of [true, false]) {
      const gx = left ? PITCH_OX : PITCH_OX + PITCH_W;
      const dir = left ? -1 : 1;
      // Net: a hatched box behind the line.
      ctx.fillStyle = 'rgba(255,255,255,0.13)';
      ctx.fillRect(Math.min(gx, gx + dir * GOAL_DEPTH), PITCH_OY + GOAL_TOP, GOAL_DEPTH, GOAL_MOUTH);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(gx + dir * ((GOAL_DEPTH * i) / 5), PITCH_OY + GOAL_TOP);
        ctx.lineTo(gx + dir * ((GOAL_DEPTH * i) / 5), PITCH_OY + GOAL_BOTTOM);
        ctx.stroke();
      }
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(gx, PITCH_OY + GOAL_TOP + (GOAL_MOUTH * i) / 4);
        ctx.lineTo(gx + dir * GOAL_DEPTH, PITCH_OY + GOAL_TOP + (GOAL_MOUTH * i) / 4);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx - 3, PITCH_OY + GOAL_TOP - 3, 6, 8);
      ctx.fillRect(gx - 3, PITCH_OY + GOAL_BOTTOM - 5, 6, 8);
      ctx.fillRect(gx - 3, PITCH_OY + GOAL_TOP - 3, 6, GOAL_MOUTH + 6);
    }
  }

  function drawPlayer(p, now) {
    const team = TEAMS[p.team];
    const x = PITCH_OX + p.x;
    const y = PITCH_OY + p.y;
    if (p.controlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, PLAYER_R + 7, 0, Math.PI * 2);
      ctx.stroke();
      // Stamina bar under the controlled shirt.
      const w = 34;
      const ratio = p.stamina / 100;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, x - w / 2, y + PLAYER_R + 8, w, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = ratio > 0.35 ? '#4ade80' : '#facc15';
      roundRect(ctx, x - w / 2, y + PLAYER_R + 8, w * ratio, 5, 2.5);
      ctx.fill();
    }
    ctx.fillStyle = team.kit;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER_R - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + p.dirX * (PLAYER_R + 4), y + p.dirY * (PLAYER_R + 4));
    ctx.stroke();
    // Shirt number.
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), x, y + 0.5);
    void now;
  }

  function drawBall(ball) {
    const x = PITCH_OX + ball.x;
    const y = PITCH_OY + ball.y;
    // Shadow stays on the grass; the ball rises above it.
    const shadowScale = Math.max(0.55, 1 - ball.z / 160);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, BALL_R * shadowScale + 2, (BALL_R * shadowScale + 2) * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    const by = y - ball.z * 0.9;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, by, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, by, BALL_R - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x - 2, by - 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 3, by + 2.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(world) {
    const w = 340;
    const h = 52;
    const x = (ARENA_W - w) / 2;
    const y = 26;
    ctx.fillStyle = COLOURS.board;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = COLOURS.boardEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${TEAMS[0].short}  ${world.score[0]}  :  ${world.score[1]}  ${TEAMS[1].short}`, ARENA_W / 2, y + 18);
    ctx.fillStyle = COLOURS.gold;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(fmtClock(world.timeLeft), ARENA_W / 2, y + 40);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('AURORA STREET CUP', 18, y + 20);
    ctx.textAlign = 'right';
    ctx.fillText('first to the whistle wins', ARENA_W - 18, y + 20);
    ctx.textAlign = 'center';
  }

  function drawBanner(text, sub, scale) {
    ctx.save();
    ctx.translate(ARENA_W / 2, ARENA_H / 2 - 40);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(9,12,30,0.72)';
    roundRect(ctx, -260, -58, 520, 116, 16);
    ctx.fill();
    ctx.strokeStyle = COLOURS.banner;
    ctx.lineWidth = 3;
    roundRect(ctx, -260, -58, 520, 116, 16);
    ctx.stroke();
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -12);
    ctx.fillStyle = COLOURS.gold;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(sub, 0, 32);
    ctx.restore();
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(9,12,30,0.66)';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AURORA STREET CUP', ARENA_W / 2, 250);
    ctx.fillStyle = COLOURS.gold;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Ember Foxes  vs  Tide Sharks  ·  5-a-side under the lights', ARENA_W / 2, 300);
    ctx.fillStyle = COLOURS.text;
    ctx.font = '17px sans-serif';
    ctx.fillText('WASD / Arrows — move     Shift — sprint (stamina)     J / Z — pass', ARENA_W / 2, 380);
    ctx.fillText('K / X / Space — shoot     Click — pass toward the click     P — pause     M — mute', ARENA_W / 2, 410);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '15px sans-serif';
    ctx.fillText('Two minutes on the clock. Most goals when the whistle blows takes the cup.', ARENA_W / 2, 460);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press Enter or click to kick off', ARENA_W / 2, 520);
  }

  function drawOver(world) {
    const [a, b] = world.score;
    const winner = a === b ? null : a > b ? 0 : 1;
    ctx.fillStyle = 'rgba(9,12,30,0.72)';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FULL TIME', ARENA_W / 2, 260);
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(`${TEAMS[0].name}  ${a}  :  ${b}  ${TEAMS[1].name}`, ARENA_W / 2, 340);
    ctx.fillStyle = COLOURS.gold;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(
      winner === null ? 'A draw under the lights — honours shared.' : `${TEAMS[winner].name} take the Aurora Street Cup!`,
      ARENA_W / 2, 400,
    );
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '16px sans-serif';
    ctx.fillText(`Shots  ${world.shots[0]} – ${world.shots[1]}      Passes  ${world.passes[0]} – ${world.passes[1]}`, ARENA_W / 2, 450);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('Press R to play again', ARENA_W / 2, 510);
  }

  function drawHint(world) {
    if (world.messageTimer > 0 && world.message) {
      ctx.fillStyle = 'rgba(9,12,30,0.8)';
      roundRect(ctx, ARENA_W / 2 - 110, ARENA_H - 66, 220, 34, 8);
      ctx.fill();
      ctx.fillStyle = COLOURS.text;
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(world.message, ARENA_W / 2, ARENA_H - 48);
    } else if (world.phase === 'play') {
      ctx.fillStyle = 'rgba(148,163,184,0.9)';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('You are the ringed Fox — J pass · K shoot · Shift sprint', ARENA_W / 2, ARENA_H - 34);
    }
  }

  return {
    draw(world, screen, now = 0) {
      ctx.fillStyle = COLOURS.night;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
      // Stands.
      ctx.fillStyle = COLOURS.stand;
      ctx.fillRect(8, 8, ARENA_W - 16, ARENA_H - 16);
      ctx.strokeStyle = COLOURS.standEdge;
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, ARENA_W - 16, ARENA_H - 16);
      drawCrowd(world, now);
      drawPitch();
      drawGoals();
      // Players behind the ball read better with the ball on top.
      const sorted = [...world.players].sort((a, b) => a.y - b.y);
      for (const p of sorted) drawPlayer(p, now);
      drawBall(world.ball);
      drawScoreboard(world);
      if (screen === SCREEN_TITLE) drawTitle(world);
      if (screen === SCREEN_OVER) drawOver(world);
      if (world.phase === 'goal') {
        const t = Math.max(0, 2.6 - world.goalTimer);
        const scale = t < 0.25 ? 0.7 + (t / 0.25) * 0.3 : 1;
        drawBanner('GOAL!', `${TEAMS[world.goalScorer].name} score — ${world.score[0]} : ${world.score[1]}`, scale);
      }
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(9,12,30,0.6)';
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);
        ctx.fillStyle = COLOURS.text;
        ctx.font = 'bold 44px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', ARENA_W / 2, ARENA_H / 2);
        ctx.font = '17px sans-serif';
        ctx.fillText('Press P to resume', ARENA_W / 2, ARENA_H / 2 + 40);
      }
      drawHint(world);
    },
  };
}
