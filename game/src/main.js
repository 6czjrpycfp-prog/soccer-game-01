// Aurora Derby — game shell: screens, the cup run, sound cues, main loop.
import { HOME_TEAM, CUP_ROUNDS } from './config.js';
import { createMatch, stepMatch } from './world.js';
import { drawScene } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import {
  ensureAudio, toggleMute, isMuted, playKick, playWhistle, playPostClang,
  playCrowdRoar, playTackle, playBounce, playUiClick,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

const ui = {
  screen: 'menu', cupIndex: 0, cupResults: [null, null, null],
  cupComplete: false, muted: false,
};
try {
  const saved = JSON.parse(localStorage.getItem('aurora-derby-cup') || 'null');
  if (saved && Number.isInteger(saved.cupIndex)) {
    ui.cupIndex = Math.min(2, Math.max(0, saved.cupIndex));
    ui.cupResults = saved.cupResults || ui.cupResults;
  }
} catch { /* fresh cup run */ }

let state = newMatch();
function newMatch() {
  const round = CUP_ROUNDS[ui.cupIndex];
  return createMatch(HOME_TEAM, round.team, round.skill, seed + ui.cupIndex * 101);
}
function saveCup() {
  try { localStorage.setItem('aurora-derby-cup', JSON.stringify({ cupIndex: ui.cupIndex, cupResults: ui.cupResults })); } catch { /* private mode */ }
}

if (shotName) {
  // Screenshot staging uses the semi-final sides for cover/play/full scenes.
  ui.cupIndex = shotName === 'full' ? 2 : 1;
  state = newMatch();
  stageShot(state, ui, shotName);
  if (shotName === 'full') { /* stageShot set the final sides' story */ }
  drawScene(ctx, state, ui, { aimX: 1090, aimY: 338 });
}

function startMatch() {
  ensureAudio();
  playUiClick();
  state = newMatch();
  ui.screen = 'play';
  ui.cupComplete = false;
}

function onFullTime() {
  ui.screen = 'full';
  const won = state.winner === 0;
  if (won) {
    ui.cupResults[ui.cupIndex] = `Won ${state.score[0]}–${state.score[1]}`;
    if (ui.cupIndex === 2) { ui.cupComplete = true; ui.cupIndex = 0; ui.cupResults = [null, null, null]; }
    else ui.cupIndex++;
    saveCup();
  }
}

function playEventSounds(events) {
  for (const e of events) {
    if (e.type === 'kick') playKick(e.power || 0.5);
    else if (e.type === 'whistle') playWhistle(e.long);
    else if (e.type === 'post') { playPostClang(); playCrowdRoar(false); }
    else if (e.type === 'save') playCrowdRoar(false);
    else if (e.type === 'goal') playCrowdRoar(true);
    else if (e.type === 'tackle') playTackle();
    else if (e.type === 'bounce') playBounce();
    else if (e.type === 'fulltime') { playWhistle(true); onFullTime(); }
  }
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shotName) { drawScene(ctx, state, ui, { aimX: 1090, aimY: 338 }); return; }
  const intent = input.poll();
  if (intent.mutePressed) { ensureAudio(); ui.muted = toggleMute(); }
  if (ui.screen === 'menu') {
    if (intent.confirmPressed) startMatch();
    drawScene(ctx, state, ui, intent);
    return;
  }
  if (ui.screen === 'full') {
    if (intent.confirmPressed) { ui.screen = 'menu'; state = newMatch(); }
    drawScene(ctx, state, ui, intent);
    return;
  }
  if (intent.pausePressed) {
    ui.screen = ui.screen === 'pause' ? 'play' : 'pause';
    playUiClick();
  }
  if (ui.screen === 'pause') { drawScene(ctx, state, ui, intent); return; }
  if (intent.anyKey) ensureAudio();

  accumulator += dt;
  const step = 1 / 60;
  let first = true;
  while (accumulator >= step) {
    // Edge-triggered intents fire on the first sub-step only.
    stepMatch(state, first ? intent : { mx: intent.mx, my: intent.my, sprint: intent.sprint, aimX: intent.aimX, aimY: intent.aimY, shootHeld: intent.shootHeld }, step);
    playEventSounds(state.events);
    accumulator -= step;
    first = false;
    if (ui.screen !== 'play') break;
  }
  drawScene(ctx, state, ui, intent);
}
requestAnimationFrame(frame);
void isMuted;
