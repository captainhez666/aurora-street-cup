// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between title, play, paused
// and over screens.
//
// ?seed=N fixes the crowd and the scatter. ?shot=start|play|goal|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { ARENA_H, ARENA_W, STEP } from './config.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createMatch, stepMatch } from './match.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = ARENA_W;
canvas.height = ARENA_H;

const audio = createAudio();
const renderer = createRenderer(canvas);

function announce(text) {
  status.textContent = text;
}

function runShot(name) {
  const staged = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(staged.world, staged.screen, 600);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let world = createMatch();
  window.__world = world; // for local play-testing only
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const actions = input.actions();

    if (actions.includes(ACTION_MUTE)) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off' : 'Sound on');
    }
    if (actions.includes(ACTION_PAUSE) && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
      announce(screen === SCREEN_PAUSED ? 'Paused' : 'Playing');
    }
    if (actions.includes(ACTION_CONFIRM) && screen === SCREEN_TITLE) {
      audio.unlock();
    }

    if (screen !== SCREEN_PAUSED) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        stepMatch(world, input, audio, STEP, actions);
        accumulator -= STEP;
      }
      if (world.phase === 'title') screen = SCREEN_TITLE;
      else if (world.phase === 'over') screen = SCREEN_OVER;
      else if (world.phase === 'play' || world.phase === 'goal') screen = SCREEN_PLAY;
    }

    renderer.draw(world, screen, now);
    const controlled = world.players.find((p) => p.controlled);
    if (screen === SCREEN_PLAY) {
      announce(
        `Aurora Street Cup. ${world.score[0]} to ${world.score[1]}, ` +
        `${Math.ceil(world.timeLeft)} seconds left.` +
        (controlled ? ` You control Fox number ${controlled.num}.` : ''),
      );
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
