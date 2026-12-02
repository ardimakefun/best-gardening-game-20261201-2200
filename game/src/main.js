// Cloverstone Garden bootstrap: initializes simulation, renderer, audio, HUD,
// input bindings, localStorage persistence, and deterministic screenshot mode.

import { createAudio } from './audio.js';
import { FIXED_STEP, SAVE_KEY } from './config.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createUI } from './ui.js';
import { createWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 42;

const canvas = document.getElementById('game');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readSaved() {
  try {
    return window.localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

function persistRun() {
  if (shotName) return;
  try {
    window.localStorage.setItem(SAVE_KEY, world.exportSave());
  } catch {
    // Storage disabled in sandbox/private modes; run continues in memory.
  }
}

let ui;

const actions = {
  hasSavedRun: () => Boolean(readSaved()),
  startNewGame() {
    world.reset(seed);
    persistRun();
    ui.sync();
    ui.announce('Started a fresh Cloverstone Garden in Vernal Bloom.');
  },
  continueGame() {
    const raw = readSaved();
    if (raw) world.importSave(raw);
    ui.sync();
    ui.announce(`Resumed Day ${world.state.day} in ${world.state.season}.`);
  },
  endDay() {
    world.state.nightFade = 1;
    const sum = world.endDay();
    persistRun();
    ui.sync();
    ui.openModal('summary');
    ui.announce(`Day ${sum.newDay} of ${sum.newSeasonName}. ${sum.cropsReady} crops ready.`);
  },
  toggleMute() {
    world.state.muted = !world.state.muted;
    audio.setMuted(world.state.muted);
    ui.sync();
  },
  unlockAudio() {
    audio.unlock();
  },
};

ui = createUI(world, actions);

if (shotName) {
  stageShot(shotName, world, ui);
  let frames = 0;
  function drawShotFrame() {
    renderer.draw(world.state);
    frames += 1;
    if (frames < 2) {
      requestAnimationFrame(drawShotFrame);
    } else {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(drawShotFrame);
} else {
  createInput(canvas, world, ui, actions);
  ui.sync();
  ui.openModal('title');

  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += dt;

    while (accumulator >= FIXED_STEP) {
      world.step(FIXED_STEP);
      accumulator -= FIXED_STEP;
    }

    const events = world.takeEvents();
    if (events.length > 0) {
      for (const ev of events) audio.handleEvent(ev);
      if (events.some((e) => e.type !== 'tool' && e.type !== 'seed')) {
        persistRun();
      }
      ui.sync();
    }

    renderer.draw(world.state);
  }

  requestAnimationFrame(frame);
}
