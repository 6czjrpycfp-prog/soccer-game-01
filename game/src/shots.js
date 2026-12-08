// Aurora Derby — staged scenes for the entry screenshots (?shot=cover etc).
// Each one arranges a real match state; the renderer draws it as in play.
import { PITCH } from './config.js';
import { burst, confettiRain } from './world.js';

function place(state, team, role, x, y, face = 0) {
  const p = state.players.find((q) => q.team === team && q.role === role && !q._placed)
    || state.players.find((q) => q.team === team && q.role === role);
  p._placed = true;
  p.x = x; p.y = y; p.face = face; p.speedNow = 150; p.runPhase = x * 0.05;
  return p;
}
function clearPlaced(state) { for (const p of state.players) delete p._placed; }

export function stageShot(state, ui, name) {
  clearPlaced(state);
  ui.screen = 'play';
  state.banner = ''; state.bannerTimer = 0;
  if (name === 'menu') {
    ui.screen = 'menu';
    ui.cupIndex = 1;
    ui.cupResults = ['Won 3–1', null, null];
    state.score = [0, 0]; state.clock = 0; state.phase = 'kickoff';
    return;
  }
  if (name === 'play') {
    // Midfield build-up: Theo on the ball, June and Rin running into space,
    // Ember pressing in a block. First half, level.
    ui.cupIndex = 1; ui.cupResults = ['Won 3–1', null, null];
    state.phase = 'play'; state.half = 1; state.clock = 23 * 60 + 41; state.score = [1, 1];
    state.commentary = 'June threads it between the lines — Rin is away!';
    const theo = place(state, 0, 'MF', 560, 452, -0.4);
    place(state, 0, 'MF', 640, 238, 0.2);
    place(state, 0, 'ST', 842, 330, 0);
    place(state, 0, 'DF', 392, 372, 0);
    place(state, 0, 'GK', 128, 368, 0);
    place(state, 1, 'GK', 1150, 362, Math.PI);
    place(state, 1, 'DF', 958, 402, Math.PI);
    place(state, 1, 'MF', 716, 300, Math.PI);
    place(state, 1, 'MF', 668, 486, Math.PI);
    place(state, 1, 'ST', 470, 330, Math.PI);
    state.ball.owner = theo; state.ball.lastTouch = theo;
    state.ball.x = theo.x + 22; state.ball.y = theo.y - 6; state.ball.z = 0;
    state.controlled = theo;
    theo.stamina = 0.78;
    state.stats.possession = [58, 42];
    return;
  }
  if (name === 'full') {
    ui.screen = 'full';
    ui.cupIndex = 2; ui.cupComplete = true;
    ui.cupResults = ['Won 3–1', 'Won 2–1', 'Won 3–2'];
    state.phase = 'full'; state.finished = true; state.winner = 0;
    state.half = 2; state.clock = 90 * 60; state.score = [3, 2];
    state.scorers = [
      { team: 0, name: 'Rin', minute: 18 }, { team: 1, name: 'Lyra', minute: 39 },
      { team: 0, name: 'June', minute: 57 }, { team: 1, name: 'Vega', minute: 74 },
      { team: 0, name: 'Rin', minute: 88 },
    ];
    state.stats = { shots: [11, 9], passes: [64, 51], tackles: [9, 7], saves: [5, 6], possession: [56, 44] };
    state.commentary = 'Full-time! Aurora City lift the Aurora Cup under the lights.';
    confettiRain(state, 0);
    for (const p of state.players) if (p.team === 0) p.celebrate = 2;
    return;
  }
  // Cover: the busiest moment — Rin's rising shot beating Voss's full-stretch
  // dive in the semi-final, both teams in frame, 2–1 up late on.
  ui.cupIndex = 1; ui.cupResults = ['Won 3–1', null, null];
  state.phase = 'play'; state.half = 2; state.clock = 67 * 60 + 24; state.score = [2, 1];
  state.commentary = 'Rin lets fly — Voss is at full stretch!';
  state.crowdExcitement = 1;
  const rin = place(state, 0, 'ST', 918, 438, -0.35);
  const theo = place(state, 0, 'MF', 742, 512, -0.2);
  place(state, 0, 'MF', 688, 252, 0.15);
  place(state, 0, 'DF', 452, 386, 0);
  place(state, 0, 'GK', 130, 366, 0);
  const voss = place(state, 1, 'GK', 1146, 404, Math.PI);
  voss.dive = 0.5; voss.diveDir = 1; voss.speedNow = 320;
  place(state, 1, 'DF', 986, 300, Math.PI);
  place(state, 1, 'MF', 812, 356, Math.PI);
  place(state, 1, 'MF', 646, 438, Math.PI);
  place(state, 1, 'ST', 520, 292, Math.PI);
  state.ball.owner = null;
  state.ball.x = 1064; state.ball.y = 392; state.ball.z = 34;
  state.ball.vx = 640; state.ball.vy = -120; state.ball.vz = 60;
  state.ball.lastTouch = rin; state.ball.shotBy = rin; state.ball.spin = 2.4;
  state.controlled = rin;
  rin.stamina = 0.64;
  void theo;
  state.stats.possession = [54, 46];
  state.stats.shots = [8, 6];
  burst(state, rin.x + 18, rin.y - 4, '#cfe9e4', 12, 150);
  void PITCH;
}
