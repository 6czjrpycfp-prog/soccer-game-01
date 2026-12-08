// Aurora Derby — readable team AI: pressing, marking, runs into space,
// goalkeeper positioning and the CPU carrier's decisions.
import { PITCH, GOAL, clamp, dist } from './config.js';

export function goalMouthX(team) {
  // Team 0 defends the left goal and attacks right; team 1 the reverse.
  return team === 0 ? PITCH.left : PITCH.right;
}
export function attackGoalX(team) { return goalMouthX(1 - team); }
export function attackDirection(team) { return team === 0 ? 1 : -1; }

export function nearestOfTeam(state, team, point, excludeRole) {
  let best = null, bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== team || p.role === excludeRole) continue;
    const d = dist(p, point);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Team shape: the whole block slides toward the ball so the side stays compact.
export function shiftedHome(state, p) {
  const ballPullX = (state.ball.x - PITCH.midX) * 0.22;
  const ballPullY = (state.ball.y - PITCH.midY) * 0.16;
  const attacking = state.ball.owner && state.ball.owner.team === p.team;
  const push = attacking ? attackDirection(p.team) * 46 : -attackDirection(p.team) * 18;
  return {
    x: clamp(p.homeX + ballPullX + (p.role === 'GK' ? 0 : push), PITCH.left + 24, PITCH.right - 24),
    y: clamp(p.homeY + ballPullY, PITCH.top + 30, PITCH.bottom - 30),
  };
}

// Where an outfield player without the ball wants to be this tick.
export function offBallTarget(state, p) {
  const ball = state.ball;
  const owner = ball.owner;
  const myTeamHasIt = owner && owner.team === p.team;
  const loose = !owner && ball.z < 26;

  if (loose) {
    // The closest outfielder chases a loose ball; the rest hold shape.
    const chaser = nearestOfTeam(state, p.team, ball, 'GK');
    if (chaser === p) return { x: ball.x + ball.vx * 0.18, y: ball.y + ball.vy * 0.18, sprint: true };
    return shiftedHome(state, p);
  }
  if (myTeamHasIt) {
    if (owner === p) return { x: p.x, y: p.y };
    // Run into space ahead of the ball, wide players stretch the pitch.
    const dir = attackDirection(p.team);
    const home = shiftedHome(state, p);
    const laneY = p.homeY < PITCH.midY ? PITCH.top + 74 : p.homeY > PITCH.midY ? PITCH.bottom - 74 : PITCH.midY;
    const runX = clamp(Math.max(home.x, ball.x + dir * (p.role === 'ST' ? 190 : 120)) * (dir > 0 ? 1 : 1), PITCH.left + 40, PITCH.right - 40);
    const aheadX = dir > 0 ? Math.max(home.x, ball.x + (p.role === 'ST' ? 200 : 110))
                           : Math.min(home.x, ball.x - (p.role === 'ST' ? 200 : 110));
    return { x: clamp(aheadX, PITCH.left + 40, PITCH.right - 40), y: p.role === 'DF' ? home.y : laneY, sprint: p.role !== 'DF' };
  }
  if (owner && owner.team !== p.team) {
    // Pressing: nearest man goes to the ball, second man screens the pass,
    // the rest drop goal-side of their opposite number (marking).
    const presser = nearestOfTeam(state, p.team, owner, 'GK');
    if (presser === p) return { x: owner.x, y: owner.y, sprint: true, press: true };
    const home = shiftedHome(state, p);
    const mark = nearestOfTeam(state, 1 - p.team, home, 'GK');
    if (mark && p.role !== 'ST') {
      const gx = goalMouthX(p.team);
      return {
        x: clamp(mark.x + (gx - mark.x) * 0.16, PITCH.left + 30, PITCH.right - 30),
        y: clamp(mark.y + (PITCH.midY - mark.y) * 0.10, PITCH.top + 30, PITCH.bottom - 30),
      };
    }
    return home;
  }
  return shiftedHome(state, p);
}

// Goalkeeper: guards the near post line, tracks the ball, rushes a loose one.
export function goalkeeperTarget(state, p) {
  const ball = state.ball;
  const lineX = goalMouthX(p.team) + attackDirection(p.team) * 26;
  const ballNear = Math.abs(ball.x - goalMouthX(p.team)) < 240;
  if (!ball.owner && ballNear && ball.z < 20 && dist(p, ball) < 190) {
    return { x: ball.x, y: ball.y, sprint: true, rush: true };
  }
  const depth = ballNear ? 40 : 22;
  return {
    x: goalMouthX(p.team) + attackDirection(p.team) * depth,
    y: clamp(PITCH.midY + (ball.y - PITCH.midY) * 0.80, PITCH.midY - GOAL.mouthHalf + 8, PITCH.midY + GOAL.mouthHalf - 8),
  };
  void lineX;
}

// The CPU carrier: dribble at goal, slip a pass under pressure, shoot in range.
export function cpuCarrierIntent(state, p, dt, rng) {
  const skill = state.skill;
  const goalX = attackGoalX(p.team);
  const toGoal = Math.abs(goalX - p.x);
  const pressure = nearestOfTeam(state, 1 - p.team, p, 'GK');
  const pressureDist = pressure ? dist(pressure, p) : 999;

  state.cpuThink -= dt;
  if (state.cpuThink <= 0) {
    state.cpuThink = 0.45 + rng() * 0.5;
    const shootRange = 250 + skill.shoot * 110;
    if (toGoal < shootRange && Math.abs(p.y - PITCH.midY) < 210 && rng() < 0.38 + skill.shoot * 0.34) {
      const corner = PITCH.midY + (rng() < 0.5 ? -1 : 1) * (GOAL.mouthHalf - 12 - rng() * 16);
      return { type: 'shoot', tx: goalX, ty: corner, power: 0.62 + rng() * 0.33 };
    }
    if (pressureDist < 92 && rng() < 0.82) {
      const mates = state.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
      mates.sort((a, b) => {
        const score = (q) => Math.abs(goalX - q.x) - (dist(q, p) > 130 ? 60 : 0);
        return score(a) - score(b);
      });
      const target = mates[Math.floor(rng() * Math.min(2, mates.length))];
      if (target) return { type: 'pass', to: target };
    }
  }
  // Dribble: toward goal, veering away from the nearest defender.
  let ty = PITCH.midY + Math.sin(state.time * 0.9 + p.number) * 90;
  if (pressure && pressureDist < 130) ty = p.y + (p.y < pressure.y ? -120 : 120);
  return {
    type: 'dribble',
    tx: goalX,
    ty: clamp(ty, PITCH.top + 46, PITCH.bottom - 46),
    sprint: pressureDist > 110,
  };
}

// A CPU defender close enough to the carrier lunges in for the tackle.
export function cpuTackleReady(state, p, rng) {
  const owner = state.ball.owner;
  if (!owner || owner.team === p.team || p.role === 'GK') return false;
  if (p.tackleCooldown > 0 || p.stun > 0) return false;
  return dist(p, owner) < 34 && rng() < 0.028 + state.skill.press * 0.03;
}
