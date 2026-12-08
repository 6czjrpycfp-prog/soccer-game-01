// Aurora Derby — the match simulation: ball physics, kicking, tackling,
// stamina, goals, restarts, the clock and full-time. Pure logic, no drawing,
// so a headless test can play a whole match.
import { PITCH, GOAL, HALF_SECONDS, CLOCK_PER_HALF, PLAYER_RADIUS, BALL_RADIUS, COMMENTARY, clamp, dist, pitchPoint } from './config.js';
import { offBallTarget, goalkeeperTarget, cpuCarrierIntent, cpuTackleReady, attackGoalX, attackDirection, nearestOfTeam } from './ai.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function createMatch(homeTeam, awayTeam, skill, seed = 7) {
  const players = [];
  [homeTeam, awayTeam].forEach((teamDef, team) => {
    for (const def of teamDef.players) {
      const home = pitchPoint(def.home[0], def.home[1]);
      players.push({
        team, role: def.role, name: def.name, number: def.number,
        skin: def.skin, hair: def.hair,
        x: home.x, y: home.y, homeX: home.x, homeY: home.y,
        vx: 0, vy: 0, face: team === 0 ? 0 : Math.PI,
        runPhase: 0, speedNow: 0, stamina: 1, stun: 0,
        tackleCooldown: 0, kickCooldown: 0, dive: 0, diveDir: 0, celebrate: 0,
      });
    }
  });
  const state = {
    homeTeam, awayTeam, skill, players,
    ball: { x: PITCH.midX, y: PITCH.midY, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: null, spin: 0, shotBy: null },
    score: [0, 0], scorers: [],
    phase: 'kickoff', phaseTimer: 1.6, half: 1, clock: 0, time: 0,
    controlled: null, switchCooldown: 0, cpuThink: 0.6,
    banner: '', bannerSub: '', bannerTimer: 0,
    commentary: 'Welcome to a floodlit night of five-a-side.',
    events: [], particles: [], shake: 0, crowdExcitement: 0.25,
    stats: { shots: [0, 0], passes: [0, 0], tackles: [0, 0], saves: [0, 0], possession: [0, 0] },
    rng: makeRng(seed), finished: false, winner: null, shotPower: 0,
  };
  resetKickoff(state, 0);
  state.banner = 'KICK OFF';
  state.bannerSub = `${homeTeam.name} v ${awayTeam.name}`;
  state.bannerTimer = 1.6;
  return state;
}

export function resetKickoff(state, teamToKick) {
  for (const p of state.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.stun = 0; p.dive = 0; p.celebrate = 0;
    p.face = p.team === 0 ? 0 : Math.PI;
  }
  const taker = state.players.find((p) => p.team === teamToKick && p.role === 'ST');
  taker.x = PITCH.midX - attackDirection(teamToKick) * 16;
  taker.y = PITCH.midY;
  state.ball.x = PITCH.midX; state.ball.y = PITCH.midY; state.ball.z = 0;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.owner = taker; state.ball.lastTouch = taker; state.ball.shotBy = null;
  state.controlled = nearestOfTeam(state, 0, state.ball, 'GK');
  state.phase = 'kickoff'; state.phaseTimer = 1.4;
}

function say(state, kind) {
  const lines = COMMENTARY[kind];
  if (lines) state.commentary = lines[Math.floor(state.rng() * lines.length)];
}
function emit(state, type, data = {}) { state.events.push({ type, ...data }); }

export function kickBall(state, player, tx, ty, power, lift, kind) {
  const ball = state.ball;
  const dx = tx - ball.x, dy = ty - ball.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const speed = kind === 'shoot' ? 430 + power * 560 : 300 + power * 430;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
  ball.owner = null;
  ball.lastTouch = player;
  ball.shotBy = kind === 'shoot' ? player : null;
  player.kickCooldown = 0.35;
  player.face = Math.atan2(dy, dx);
  emit(state, 'kick', { kind, power });
  if (kind === 'shoot') { state.stats.shots[player.team]++; say(state, 'shot'); }
  if (kind === 'pass' || kind === 'through') { state.stats.passes[player.team]++; say(state, kind === 'through' ? 'through' : 'pass'); }
}

// A pass is led into the receiver's stride so it travels and arrives kindly.
export function passTo(state, player, receiver, through = false) {
  const dir = attackDirection(player.team);
  const lead = through ? 120 : 26;
  const tx = clamp(receiver.x + receiver.vx * 0.35 + (through ? dir * lead : 0), PITCH.left + 20, PITCH.right - 20);
  const ty = clamp(receiver.y + receiver.vy * 0.35, PITCH.top + 20, PITCH.bottom - 20);
  const d = dist(player, receiver);
  kickBall(state, player, tx, ty, clamp(d / 620, 0.18, 0.95), through ? 60 : 0, through ? 'through' : 'pass');
  state.ball.intendedReceiver = receiver;
}

export function shootAtGoal(state, player, aimY, power) {
  const goalX = attackGoalX(player.team);
  const range = Math.abs(goalX - player.x);
  const spread = 8 + power * power * 42 + range * 0.045;
  aimY += (state.rng() - 0.5) * 2 * spread;
  const lift = 70 + power * 200;
  kickBall(state, player, goalX + attackDirection(player.team) * 30, aimY, power, lift, 'shoot');
}

export function attemptTackle(state, tackler) {
  const owner = state.ball.owner;
  if (!owner || owner.team === tackler.team || tackler.tackleCooldown > 0 || tackler.stun > 0) return false;
  tackler.tackleCooldown = 0.9;
  tackler.lunge = 0.22;
  const d = dist(tackler, owner);
  if (d < 40) {
    state.ball.owner = tackler;
    state.ball.lastTouch = tackler;
    state.ball.shotBy = null;
    owner.stun = 0.55;
    state.stats.tackles[tackler.team]++;
    say(state, 'tackle');
    emit(state, 'tackle', { by: tackler });
    burst(state, owner.x, owner.y, '#ffffff', 10, 130);
    if (tackler.team === 0) state.controlled = tackler;
    return true;
  }
  tackler.stun = Math.max(tackler.stun, 0.32); // beaten by the lunge: a beat to recover
  return false;
}

export function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * Math.PI * 2;
    const v = speed * (0.35 + state.rng() * 0.85);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.5 + state.rng() * 0.7, maxLife: 1.2, color, size: 2 + state.rng() * 3.5, gravity: 260,
    });
  }
}
export function confettiRain(state, team) {
  const colors = team === 0 ? ['#12b5a5', '#ffd23f', '#ffffff', '#7ef0dd'] : ['#f59e0b', '#e33e5a', '#ffffff', '#ffd23f'];
  for (let i = 0; i < 150; i++) {
    state.particles.push({
      x: PITCH.left + state.rng() * PITCH.width, y: PITCH.top - 30 - state.rng() * 90,
      vx: (state.rng() - 0.5) * 90, vy: 60 + state.rng() * 130,
      life: 1.6 + state.rng() * 1.6, maxLife: 3.2,
      color: colors[i % colors.length], size: 3 + state.rng() * 4, gravity: 55, flutter: state.rng() * 9,
    });
  }
}

function movePlayer(state, p, tx, ty, dt, sprint, topSpeed) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const tired = 0.72 + p.stamina * 0.28;
  const speed = topSpeed * tired * (sprint && p.stamina > 0.05 ? 1.38 : 1);
  if (sprint && d > 12) p.stamina = clamp(p.stamina - dt * 0.16, 0, 1);
  else p.stamina = clamp(p.stamina + dt * 0.045, 0, 1);
  if (p.stun > 0) { p.vx *= 0.8; p.vy *= 0.8; }
  else if (d > 4) {
    const want = Math.min(speed, d / Math.max(dt, 0.001));
    p.vx += ((dx / d) * want - p.vx) * Math.min(1, dt * 9);
    p.vy += ((dy / d) * want - p.vy) * Math.min(1, dt * 9);
    p.face = Math.atan2(p.vy, p.vx);
  } else { p.vx *= 0.72; p.vy *= 0.72; }
  p.x = clamp(p.x + p.vx * dt, PITCH.left - 6, PITCH.right + 6);
  p.y = clamp(p.y + p.vy * dt, PITCH.top - 6, PITCH.bottom + 6);
  p.speedNow = Math.hypot(p.vx, p.vy);
  p.runPhase += p.speedNow * dt * 0.055;
}

function separatePlayers(state) {
  const ps = state.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i], b = ps[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 1.55;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
      }
    }
  }
}

// The keeper reads a shot early and throws himself across the goal.
function goalkeeperDive(state, keeper, dt) {
  const ball = state.ball;
  if (keeper.dive > 0) { keeper.dive -= dt; return; }
  const goalX = keeper.team === 0 ? PITCH.left : PITCH.right;
  const towardGoal = keeper.team === 0 ? ball.vx < -260 : ball.vx > 260;
  if (!ball.owner && towardGoal && Math.abs(ball.x - goalX) < 500) {
    const t = Math.abs((goalX - ball.x) / ball.vx);
    const crossY = ball.y + ball.vy * t;
    if (Math.abs(crossY - PITCH.midY) < GOAL.mouthHalf + 26) {
      keeper.dive = 0.62;
      keeper.diveDir = Math.sign(crossY - keeper.y) || 1;
      keeper.vy = keeper.diveDir * (540 + state.skill.keeper * 300);
      keeper.vx = attackDirection(keeper.team) * 60;
      emit(state, 'dive', { keeper });
    }
  }
}

function ballOutOfPlay(state, restartTeam, label) {
  say(state, 'out');
  state.banner = label;
  state.bannerSub = `${restartTeam === 0 ? state.homeTeam.name : state.awayTeam.name} to restart`;
  state.bannerTimer = 1.1;
  emit(state, 'whistle', {});
  resetKickoff(state, restartTeam);
  state.phase = 'kickoff'; state.phaseTimer = 1.0;
}

function goalScored(state, scoringTeam) {
  state.score[scoringTeam]++;
  const scorer = state.ball.lastTouch;
  const minute = Math.floor(state.clock / 60) + 1;
  if (scorer) state.scorers.push({ team: scoringTeam, name: scorer.name, minute });
  state.phase = 'goal'; state.phaseTimer = 3.0;
  state.banner = 'GOAL!';
  state.bannerSub = scorer ? `${scorer.name} scores for ${scoringTeam === 0 ? state.homeTeam.name : state.awayTeam.name} — ${state.score[0]}–${state.score[1]}` : '';
  state.bannerTimer = 3.0;
  state.crowdExcitement = 1;
  state.shake = 7;
  say(state, 'goal');
  confettiRain(state, scoringTeam);
  burst(state, state.ball.x, state.ball.y, '#ffd23f', 42, 300);
  for (const p of state.players) if (p.team === scoringTeam) p.celebrate = 2.6;
  emit(state, 'goal', { team: scoringTeam, scorer });
  state.ball.owner = null;
  state.ball.vx *= 0.25; state.ball.vy *= 0.25;
}

function updateBall(state, dt) {
  const ball = state.ball;
  if (state.phase === 'goal') {
    // The ball settles in the net while the scorer celebrates.
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    ball.vx *= Math.max(0, 1 - dt * 4); ball.vy *= Math.max(0, 1 - dt * 4);
    ball.z = Math.max(0, ball.z - dt * 60);
    return;
  }
  if (ball.owner) {
    const o = ball.owner;
    const dribbleReach = 20 + o.speedNow * 0.028;
    ball.x = o.x + Math.cos(o.face) * dribbleReach;
    ball.y = o.y + Math.sin(o.face) * dribbleReach;
    ball.z = 0; ball.vx = o.vx; ball.vy = o.vy; ball.vz = 0;
    ball.spin += o.speedNow * dt * 0.06;
    state.stats.possession[o.team] += dt;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 900 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -140) { ball.vz = -ball.vz * 0.42; emit(state, 'bounce', {}); }
    else ball.vz = 0;
  }
  const drag = ball.z > 4 ? 0.12 : 0.85;
  const f = Math.max(0, 1 - drag * dt);
  ball.vx *= f; ball.vy *= f;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.045;

  // Posts: a shot can cannon back into play.
  for (const gx of [PITCH.left, PITCH.right]) {
    for (const py of [PITCH.midY - GOAL.mouthHalf, PITCH.midY + GOAL.mouthHalf]) {
      const d = Math.hypot(ball.x - gx, ball.y - py);
      if (d < BALL_RADIUS + GOAL.postRadius && ball.z < 64) {
        ball.vx = -ball.vx * 0.62;
        ball.vy += (ball.y < py ? -1 : 1) * 90;
        ball.x += Math.sign(ball.vx || 1) * 6;
        state.shake = Math.max(state.shake, 3);
        say(state, 'post');
        emit(state, 'post', {});
        burst(state, gx, py, '#ffffff', 12, 180);
      }
    }
  }

  // Goals and goal-line restarts.
  const inMouth = Math.abs(ball.y - PITCH.midY) < GOAL.mouthHalf - 4 && ball.z < 72;
  if (ball.x < PITCH.left - GOAL.depth + 12) {
    if (inMouth) return goalScored(state, 1);
    return ballOutOfPlay(state, ball.lastTouch && ball.lastTouch.team === 0 ? 1 : 0, ball.lastTouch && ball.lastTouch.team === 0 ? 'CORNER' : 'GOAL KICK');
  }
  if (ball.x > PITCH.right + GOAL.depth - 12) {
    if (inMouth) return goalScored(state, 0);
    return ballOutOfPlay(state, ball.lastTouch && ball.lastTouch.team === 1 ? 0 : 1, ball.lastTouch && ball.lastTouch.team === 1 ? 'CORNER' : 'GOAL KICK');
  }
  if (ball.x < PITCH.left - 4 && !inMouth && ball.vx < 0 && Math.abs(ball.y - PITCH.midY) >= GOAL.mouthHalf) {
    ball.x = PITCH.left - 4;
    return ballOutOfPlay(state, ball.lastTouch && ball.lastTouch.team === 0 ? 1 : 0, 'GOAL KICK');
  }
  if (ball.x > PITCH.right + 4 && !inMouth && ball.vx > 0 && Math.abs(ball.y - PITCH.midY) >= GOAL.mouthHalf) {
    ball.x = PITCH.right + 4;
    return ballOutOfPlay(state, ball.lastTouch && ball.lastTouch.team === 1 ? 0 : 1, 'GOAL KICK');
  }
  if (ball.y < PITCH.top - 10 || ball.y > PITCH.bottom + 10) {
    const restart = ball.lastTouch ? 1 - ball.lastTouch.team : 0;
    return ballOutOfPlay(state, restart, 'THROW-IN');
  }

  // Winning a loose ball: first touch cushions it, a hot shot is parried.
  for (const p of state.players) {
    if (p.kickCooldown > 0 || p.stun > 0) continue;
    const reach = p.role === 'GK' ? 40 : 21;
    if (dist(p, ball) < reach && ball.z < (p.role === 'GK' ? 86 : 34)) {
      const pace = Math.hypot(ball.vx, ball.vy);
      const isShot = ball.shotBy && ball.shotBy.team !== p.team;
      if (p.role === 'GK' && isShot && pace > 240) {
        // Parried away to the flank, crowd on its feet.
        const side = ball.y < PITCH.midY ? -1 : 1;
        ball.vx = attackDirection(p.team) * (240 + state.rng() * 160);
        ball.vy = side * (260 + state.rng() * 180);
        ball.vz = 150;
        ball.shotBy = null;
        ball.lastTouch = p;
        p.kickCooldown = 0.5;
        state.stats.saves[p.team]++;
        state.crowdExcitement = Math.min(1, state.crowdExcitement + 0.45);
        say(state, 'save');
        emit(state, 'save', { keeper: p });
        burst(state, ball.x, ball.y, '#ffd23f', 16, 220);
        return;
      }
      if (pace > 640 && p.role !== 'GK') continue; // too hot to control, flies past
      ball.owner = p;
      ball.lastTouch = p;
      ball.shotBy = null;
      ball.intendedReceiver = null;
      if (p.team === 0 && p.role !== 'GK') state.controlled = p;
      emit(state, 'touch', { player: p });
      return;
    }
  }
}

function cpuTeamPlay(state, dt) {
  const owner = state.ball.owner;
  for (const p of state.players) {
    if (p.team !== 1 || p.role === 'GK') continue;
    if (owner === p) {
      const intent = cpuCarrierIntent(state, p, dt, state.rng);
      if (intent.type === 'shoot') shootAtGoal(state, p, intent.ty, intent.power);
      else if (intent.type === 'pass') {
        const err = state.skill.passError;
        const mate = intent.to;
        const tx = mate.x + (state.rng() - 0.5) * err * 220;
        const ty = mate.y + (state.rng() - 0.5) * err * 220;
        kickBall(state, p, tx, ty, clamp(dist(p, mate) / 620, 0.2, 0.9), 0, 'pass');
      } else movePlayer(state, p, intent.tx, intent.ty, dt, intent.sprint, 196 * state.skill.speed);
    } else {
      if (cpuTackleReady(state, p, state.rng)) attemptTackle(state, p);
      const t = offBallTarget(state, p);
      movePlayer(state, p, t.x, t.y, dt, t.sprint, 196 * state.skill.speed);
    }
  }
}

function homeTeamAI(state, dt) {
  const owner = state.ball.owner;
  for (const p of state.players) {
    if (p.team !== 0 || p.role === 'GK' || p === state.controlled) continue;
    if (owner === p) {
      // A team-mate who wins it lays it off to you or the striker.
      state.cpuThink -= dt;
      const mate = state.controlled && state.controlled !== p ? state.controlled
        : state.players.find((q) => q.team === 0 && q.role === 'ST');
      if (mate && dist(p, nearestOfTeam(state, 1, p, 'GK') || p) < 120) passTo(state, p, mate);
      else movePlayer(state, p, attackGoalX(0), PITCH.midY, dt, false, 198);
      continue;
    }
    if (owner && owner.team === 1 && dist(p, owner) < 38 && p.tackleCooldown <= 0 && state.rng() < 0.035) {
      attemptTackle(state, p);
    }
    const t = offBallTarget(state, p);
    movePlayer(state, p, t.x, t.y, dt, t.sprint, 198);
  }
}

function keeperPlay(state, dt) {
  for (const p of state.players) {
    if (p.role !== 'GK') continue;
    goalkeeperDive(state, p, dt);
    if (state.ball.owner === p) {
      // Keeper distributes quickly to the wide midfielder.
      const mate = state.players.find((q) => q.team === p.team && q.role === 'MF');
      if (mate && p.kickCooldown <= 0) passTo(state, p, mate);
      continue;
    }
    if (p.dive > 0) {
      p.x = clamp(p.x + p.vx * dt, PITCH.left - 4, PITCH.right + 4);
      p.y = clamp(p.y + p.vy * dt, PITCH.top + 16, PITCH.bottom - 16);
      p.vy *= Math.max(0, 1 - dt * 3.2);
      p.speedNow = Math.abs(p.vy);
      continue;
    }
    const t = goalkeeperTarget(state, p);
    movePlayer(state, p, t.x, t.y, dt, t.sprint, 232);
  }
}

// input: {mx, my, sprint, pass, through, shootHeld, shootReleased, tackle,
//         switchPlayer, aimX, aimY} — all optional, edges already resolved.
export function stepMatch(state, input, dt) {
  state.events.length = 0;
  if (state.finished) return state;
  state.time += dt;
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  state.shake = Math.max(0, state.shake - dt * 16);
  state.crowdExcitement = Math.max(0.22, state.crowdExcitement - dt * 0.12);
  for (const p of state.players) {
    p.stun = Math.max(0, p.stun - dt);
    p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.celebrate = Math.max(0, p.celebrate - dt);
    p.lunge = Math.max(0, (p.lunge || 0) - dt);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.vy += (pt.gravity || 0) * dt;
    pt.x += pt.vx * dt + (pt.flutter ? Math.sin(state.time * 6 + pt.flutter) * 26 * dt : 0);
    pt.y += pt.vy * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  if (state.phase === 'kickoff' || state.phase === 'goal' || state.phase === 'half') {
    state.phaseTimer -= dt;
    if (state.phase === 'goal') {
      for (const p of state.players) if (p.celebrate > 0) { p.runPhase += dt * 9; }
      updateBall(state, dt);
    }
    if (state.phaseTimer <= 0) {
      if (state.phase === 'goal') {
        const conceding = state.ball.lastTouch ? 1 - state.ball.lastTouch.team : 1;
        resetKickoff(state, conceding);
        state.banner = 'KICK OFF'; state.bannerSub = `${state.score[0]}–${state.score[1]}`; state.bannerTimer = 1.0;
      } else if (state.phase === 'half') {
        state.half = 2;
        resetKickoff(state, 1);
        state.banner = 'SECOND HALF'; state.bannerSub = `${state.homeTeam.short} ${state.score[0]}–${state.score[1]} ${state.awayTeam.short}`; state.bannerTimer = 1.4;
        emit(state, 'whistle', {});
      } else {
        state.phase = 'play';
        emit(state, 'whistle', {});
        say(state, 'kickoff');
      }
    }
    return state;
  }

  // The clock: 95 real seconds a half, shown as 45 match minutes.
  state.clock += dt * (CLOCK_PER_HALF / HALF_SECONDS);
  const halfClockLimit = state.half * CLOCK_PER_HALF;
  if (state.clock >= halfClockLimit) {
    if (state.half === 1) {
      state.phase = 'half'; state.phaseTimer = 2.6;
      state.banner = 'HALF-TIME';
      state.bannerSub = `${state.homeTeam.name} ${state.score[0]}–${state.score[1]} ${state.awayTeam.name}`;
      state.bannerTimer = 2.6;
      say(state, 'half');
      emit(state, 'whistle', { long: true });
      return state;
    }
    state.clock = 2 * CLOCK_PER_HALF;
    state.finished = true;
    state.phase = 'full';
    state.winner = state.score[0] === state.score[1] ? null : state.score[0] > state.score[1] ? 0 : 1;
    state.banner = 'FULL-TIME';
    state.bannerSub = `${state.homeTeam.name} ${state.score[0]}–${state.score[1]} ${state.awayTeam.name}`;
    state.bannerTimer = 999;
    say(state, 'full');
    emit(state, 'fulltime', { winner: state.winner });
    if (state.winner === 0) confettiRain(state, 0);
    return state;
  }

  // Your player.
  const me = state.controlled;
  state.switchCooldown = Math.max(0, state.switchCooldown - dt);
  if (input.switchPlayer && state.switchCooldown <= 0 && state.ball.owner?.team !== 0) {
    const next = nearestOfTeam(state, 0, state.ball, 'GK');
    if (next && next !== me) state.controlled = next;
    state.switchCooldown = 0.3;
  }
  const carrier = state.controlled;
  if (carrier) {
    const mx = input.mx || 0, my = input.my || 0;
    if (mx || my) {
      const len = Math.hypot(mx, my) || 1;
      movePlayer(state, carrier, carrier.x + (mx / len) * 220, carrier.y + (my / len) * 220, dt, input.sprint, 212);
    } else movePlayer(state, carrier, carrier.x, carrier.y, dt, false, 212);

    if (state.ball.owner === carrier) {
      if (input.pass) {
        const mate = bestPassTarget(state, carrier, input);
        if (mate) passTo(state, carrier, mate, false);
      } else if (input.through) {
        const mate = bestPassTarget(state, carrier, input);
        if (mate) passTo(state, carrier, mate, true);
      }
      if (input.shootHeld) state.shotPower = clamp(state.shotPower + dt * 1.15, 0.15, 1);
      if (input.shootReleased && state.ball.owner === carrier) {
        const aimY = input.aimY != null
          ? clamp(input.aimY, PITCH.midY - GOAL.mouthHalf + 6, PITCH.midY + GOAL.mouthHalf - 6)
          : PITCH.midY + (carrier.y < PITCH.midY ? 34 : -34);
        shootAtGoal(state, carrier, aimY, Math.max(0.35, state.shotPower));
        state.shotPower = 0;
      }
    } else {
      state.shotPower = 0;
      if (input.tackle) attemptTackle(state, carrier);
    }
  }

  homeTeamAI(state, dt);
  cpuTeamPlay(state, dt);
  keeperPlay(state, dt);
  separatePlayers(state);
  updateBall(state, dt);

  // Keep control on the man nearest the ball when defending.
  if (state.ball.owner && state.ball.owner.team === 1 && state.switchCooldown <= 0) {
    const next = nearestOfTeam(state, 0, state.ball.owner, 'GK');
    if (next) state.controlled = next;
  }
  return state;
}

// Pass selection favours a team-mate near the mouse aim, else the most open man.
export function bestPassTarget(state, carrier, input) {
  const mates = state.players.filter((p) => p.team === carrier.team && p !== carrier && p.role !== 'GK');
  if (!mates.length) return null;
  if (input.aimX != null && input.aimY != null) {
    let best = null, bestScore = Infinity;
    for (const m of mates) {
      const score = Math.hypot(m.x - input.aimX, m.y - input.aimY);
      if (score < bestScore) { bestScore = score; best = m; }
    }
    if (bestScore < 260) return best;
  }
  const dir = attackDirection(carrier.team);
  mates.sort((a, b) => (dir * (b.x - a.x)) - Math.abs(b.y - PITCH.midY) * 0.2 + Math.abs(a.y - PITCH.midY) * 0.2);
  return mates[0];
}

export function clockText(state) {
  const total = Math.min(90 * 60, Math.floor(state.clock));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
