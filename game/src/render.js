// Aurora Derby — all drawing: floodlit pitch, stands, players, ball,
// scoreboard, banners, menus and the full-time panel.
import { VIEW, PITCH, GOAL, CUP_ROUNDS, clamp } from './config.js';
import { clockText } from './world.js';

let pitchCache = null;
let crowdCache = null;

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function buildPitchCache() {
  const c = document.createElement('canvas');
  c.width = VIEW.width; c.height = VIEW.height;
  const g = c.getContext('2d');
  // Night sky with aurora ribbons over the stands.
  const sky = g.createLinearGradient(0, 0, 0, 130);
  sky.addColorStop(0, '#071426'); sky.addColorStop(1, '#12304a');
  g.fillStyle = sky; g.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let band = 0; band < 3; band++) {
    g.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const y = 16 + band * 15 + Math.sin(x * 0.006 + band * 1.7) * 11;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokeStyle = band === 1 ? 'rgba(94,234,212,0.34)' : 'rgba(52,211,153,0.20)';
    g.lineWidth = 13 - band * 3;
    g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.75)';
  let seed = 42;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 130; i++) g.fillRect(rand() * VIEW.width, rand() * 74, 1.6, 1.6);

  drawStand(g, 58, rand, '#0d3b3a', '#12b5a5');
  drawStand(g, 622, rand, '#3a2a10', '#f59e0b');

  // Mown stripes.
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? '#1d7a43' : '#227f49';
    g.fillRect(PITCH.left + (PITCH.width / stripes) * i, PITCH.top, PITCH.width / stripes + 1, PITCH.height);
  }
  const sheen = g.createLinearGradient(0, PITCH.top, 0, PITCH.bottom);
  sheen.addColorStop(0, 'rgba(255,255,220,0.10)');
  sheen.addColorStop(0.5, 'rgba(0,0,0,0)');
  sheen.addColorStop(1, 'rgba(0,20,10,0.16)');
  g.fillStyle = sheen; g.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  // Grass speckle.
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,40,18,0.10)';
    g.fillRect(PITCH.left + rand() * PITCH.width, PITCH.top + rand() * PITCH.height, 2.4, 1.4);
  }
  drawPitchMarkings(g);
  drawAdBoards(g);
  // Floodlight glow from the four corners.
  for (const [x, y] of [[70, 66], [1210, 66], [70, 668], [1210, 668]]) {
    const glow = g.createRadialGradient(x, y, 4, x, y, 330);
    glow.addColorStop(0, 'rgba(255,246,200,0.34)');
    glow.addColorStop(1, 'rgba(255,246,200,0)');
    g.fillStyle = glow; g.fillRect(x - 330, y - 330, 660, 660);
    g.fillStyle = '#fdf6d8';
    for (let r = 0; r < 2; r++) for (let col = 0; col < 3; col++) {
      g.beginPath(); g.arc(x + (col - 1) * 11, y + (r - 0.5) * 11, 4.2, 0, Math.PI * 2); g.fill();
    }
  }
  const vig = g.createRadialGradient(640, 370, 420, 640, 370, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(2,10,18,0.42)');
  g.fillStyle = vig; g.fillRect(0, 0, VIEW.width, VIEW.height);
  return c;
}

function drawStand(g, y, rand, base, accent) {
  g.fillStyle = base; g.fillRect(0, y, VIEW.width, 62);
  const skins = ['#f2c79b', '#8a5a3b', '#f6d7b8', '#6e452a'];
  const coats = [accent, '#e8eef4', '#22344a', '#7c3aed', '#e33e5a', '#f59e0b', '#12b5a5'];
  for (let row = 0; row < 4; row++) {
    for (let x = 8; x < VIEW.width; x += 13) {
      const jx = x + rand() * 5, jy = y + 8 + row * 14 + rand() * 3;
      g.fillStyle = coats[Math.floor(rand() * coats.length)];
      g.fillRect(jx - 3.4, jy + 2.6, 6.8, 7);
      g.fillStyle = skins[Math.floor(rand() * skins.length)];
      g.beginPath(); g.arc(jx, jy, 3.1, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = 'rgba(4,18,28,0.88)';
  g.fillRect(0, y + 54, VIEW.width, 8);
}

function drawAdBoards(g) {
  const boards = ['NORTHLIGHT TEA', 'FJORD FERRY Co.', 'AURORA CUP', 'EMBERWORKS', 'HARBOUR LIGHTS', 'MIDNIGHT BAKERY'];
  const w = PITCH.width / boards.length;
  g.font = 'bold 15px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  boards.forEach((text, i) => {
    const x = PITCH.left + i * w;
    g.fillStyle = i % 2 ? '#0b2a3f' : '#f4fbf9';
    g.fillRect(x, PITCH.top - 26, w - 3, 24);
    g.fillStyle = i % 2 ? '#7ef0dd' : '#0a4a44';
    g.fillText(text, x + w / 2, PITCH.top - 13);
    g.fillStyle = i % 2 ? '#f4fbf9' : '#0b2a3f';
    g.fillRect(x, PITCH.bottom + 3, w - 3, 24);
    g.fillStyle = i % 2 ? '#0a4a44' : '#ffd23f';
    g.fillText(boards[(i + 3) % boards.length], x + w / 2, PITCH.bottom + 15);
  });
}

export function drawPitchMarkings(g) {
  g.strokeStyle = 'rgba(255,255,255,0.92)';
  g.lineWidth = 3;
  g.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  g.beginPath(); g.moveTo(PITCH.midX, PITCH.top); g.lineTo(PITCH.midX, PITCH.bottom); g.stroke();
  g.beginPath(); g.arc(PITCH.midX, PITCH.midY, 74, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(PITCH.midX, PITCH.midY, 4.5, 0, Math.PI * 2); g.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    g.strokeRect(Math.min(gx, gx + dir * 150), PITCH.midY - 132, 150, 264);
    g.strokeRect(Math.min(gx, gx + dir * 58), PITCH.midY - 66, 58, 132);
    const spotX = gx + dir * 104;
    g.beginPath(); g.arc(spotX, PITCH.midY, 4, 0, Math.PI * 2); g.fill();
    g.beginPath();
    g.arc(spotX, PITCH.midY, 58, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93, side === 1);
    g.stroke();
    for (const cy of [PITCH.top, PITCH.bottom]) {
      g.beginPath();
      g.arc(gx, cy, 16, 0, Math.PI * 2);
      g.stroke();
      // Corner flag.
      g.strokeStyle = '#ffd23f'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(gx, cy); g.lineTo(gx, cy + (cy === PITCH.top ? -17 : 17)); g.stroke();
      g.fillStyle = '#e33e5a';
      g.beginPath();
      const fy = cy + (cy === PITCH.top ? -17 : 17);
      g.moveTo(gx, fy); g.lineTo(gx + dir * 13, fy + (cy === PITCH.top ? 4 : -4)); g.lineTo(gx, fy + (cy === PITCH.top ? 8 : -8));
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 3;
      g.fillStyle = '#ffffff';
    }
  }
}

function drawGoal(ctx, side) {
  const gx = side === 0 ? PITCH.left : PITCH.right;
  const dir = side === 0 ? -1 : 1;
  const top = PITCH.midY - GOAL.mouthHalf;
  const bottom = PITCH.midY + GOAL.mouthHalf;
  ctx.fillStyle = 'rgba(240,248,255,0.20)';
  ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), top, GOAL.depth, GOAL.mouthHalf * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const x = gx + dir * (GOAL.depth / 4) * i;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
  }
  for (let y = top + 12; y < bottom; y += 12) {
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + dir * GOAL.depth, y); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bottom); ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(gx, top); ctx.lineTo(gx + dir * GOAL.depth, top + 8);
  ctx.moveTo(gx, bottom); ctx.lineTo(gx + dir * GOAL.depth, bottom - 8);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const py of [top, bottom]) { ctx.beginPath(); ctx.arc(gx, py, GOAL.postRadius, 0, Math.PI * 2); ctx.fill(); }
}

export function drawPlayer(ctx, state, p) {
  const teamDef = p.team === 0 ? state.homeTeam : state.awayTeam;
  const kit = p.role === 'GK' ? teamDef.keeperKit : teamDef.kit;
  const kitDark = p.role === 'GK' ? '#8a6a00' : teamDef.kitDark;
  const facing = Math.cos(p.face) >= 0 ? 1 : -1;
  const running = clamp(p.speedNow / 200, 0, 1.25);
  const bob = Math.abs(Math.sin(p.runPhase)) * 3.2 * running;
  const celebrate = p.celebrate > 0;
  const jump = celebrate ? Math.abs(Math.sin(state.time * 7 + p.number)) * 9 : 0;
  const dive = p.dive > 0;
  const baseY = p.y - bob - jump;

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,30,14,0.38)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, dive ? 26 : 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();

  if (state.controlled === p && state.phase === 'play') {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 21 + Math.sin(state.time * 6) * 2, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(p.x - 7, baseY - 52); ctx.lineTo(p.x + 7, baseY - 52); ctx.lineTo(p.x, baseY - 42);
    ctx.closePath(); ctx.fill();
  }

  ctx.save();
  ctx.translate(p.x, baseY);
  if (dive) ctx.rotate(p.diveDir * 1.15);
  ctx.scale(facing, 1);
  const swing = Math.sin(p.runPhase) * 10 * running;
  const lunge = p.lunge > 0 ? 9 : 0;
  // Legs and boots.
  ctx.strokeStyle = p.skin; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, -13); ctx.lineTo(-3 + swing + lunge, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -13); ctx.lineTo(4 - swing, -1); ctx.stroke();
  ctx.strokeStyle = teamDef.socks; ctx.lineWidth = 5.8;
  ctx.beginPath(); ctx.moveTo(-3 + swing * 0.7 + lunge * 0.7, -7); ctx.lineTo(-3 + swing + lunge, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4 - swing * 0.7, -7); ctx.lineTo(4 - swing, -1); ctx.stroke();
  ctx.fillStyle = '#14181f';
  ctx.fillRect(-3 + swing + lunge - 2, -3.4, 10, 4);
  ctx.fillRect(4 - swing - 2, -3.4, 10, 4);
  // Shorts.
  ctx.fillStyle = teamDef.shorts;
  roundedRect(ctx, -8.5, -21, 17, 10, 3); ctx.fill();
  // Arms.
  ctx.strokeStyle = p.skin; ctx.lineWidth = 4.6;
  const armSwing = celebrate ? -16 : swing * 0.8;
  ctx.beginPath(); ctx.moveTo(-6, -33); ctx.lineTo(-11, -33 + (celebrate ? -13 : 11) + armSwing * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -33); ctx.lineTo(12, -33 + (celebrate ? -13 : 11) - armSwing * 0.4); ctx.stroke();
  if (p.role === 'GK') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-11, -33 + (celebrate ? -13 : 11) + armSwing * 0.4, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -33 + (celebrate ? -13 : 11) - armSwing * 0.4, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  // Shirt with a sash stripe and the shirt number.
  ctx.fillStyle = kit;
  roundedRect(ctx, -9.5, -38, 19, 19, 5); ctx.fill();
  ctx.save();
  roundedRect(ctx, -9.5, -38, 19, 19, 5); ctx.clip();
  ctx.fillStyle = kitDark;
  ctx.beginPath();
  ctx.moveTo(-9.5, -24); ctx.lineTo(9.5, -38); ctx.lineTo(9.5, -31); ctx.lineTo(-9.5, -17);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.save();
  ctx.translate(p.x, baseY);
  if (dive) ctx.rotate(p.diveDir * 1.15);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10.5px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), 0, -29.5);
  ctx.restore();
  ctx.save();
  ctx.translate(p.x, baseY);
  if (dive) ctx.rotate(p.diveDir * 1.15);
  ctx.scale(facing, 1);
  // Head and hair.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(1.5, -45, 7.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath(); ctx.arc(0.6, -47.6, 7.2, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-6.6, -48.4, 14.4, 3.4);
  ctx.restore();

  // Name tag for the ball carrier and your man.
  if (state.ball.owner === p || state.controlled === p) {
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = `${p.number} ${p.name}`;
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(4,20,30,0.78)';
    roundedRect(ctx, p.x - w / 2, baseY - 74, w, 17, 8); ctx.fill();
    ctx.fillStyle = p.team === 0 ? '#7ef0dd' : '#ffd9a0';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, p.x, baseY - 65);
  }
}

export function drawBall(ctx, state) {
  const ball = state.ball;
  const lift = ball.z;
  ctx.fillStyle = 'rgba(0,30,14,0.40)';
  ctx.beginPath();
  ctx.ellipse(ball.x + lift * 0.16, ball.y + 5, 9 - Math.min(4, lift * 0.02), 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x, by = ball.y - lift * 0.62;
  const r = 8 + lift * 0.018;
  const grad = ctx.createRadialGradient(bx - 3, by - 3, 1, bx, by, r + 2);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#c9d4dc');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#16283d';
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + (i / 5) * Math.PI * 2;
    const px = bx + Math.cos(a) * r * 0.62, py = by + Math.sin(a) * r * 0.62;
    ctx.beginPath(); ctx.arc(px, py, r * 0.20, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(bx, by, r * 0.24, 0, Math.PI * 2); ctx.fill();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size * 0.72);
  }
  ctx.globalAlpha = 1;
}

export function drawScoreboard(ctx, state, ui) {
  const round = CUP_ROUNDS[ui.cupIndex];
  ctx.fillStyle = 'rgba(4,18,30,0.92)';
  roundedRect(ctx, 18, 12, 560, 44, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(126,240,221,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = state.homeTeam.kit;
  ctx.fillRect(32, 24, 20, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 21px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`${state.homeTeam.short}  ${state.score[0]}–${state.score[1]}  ${state.awayTeam.short}`, 60, 35);
  ctx.fillStyle = state.awayTeam.kit;
  ctx.fillRect(214, 24, 20, 20);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 23px ui-monospace, monospace';
  ctx.fillText(clockText(state), 252, 35);
  ctx.fillStyle = '#bfe9e2';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(state.finished ? 'FULL-TIME' : state.half === 1 ? '1ST HALF' : '2ND HALF', 340, 35);
  ctx.fillStyle = '#8fb8c9';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`Aurora Cup · ${round.stage}`, 428, 35);

  // Possession and stamina, top right.
  const poss = state.stats.possession;
  const total = Math.max(0.001, poss[0] + poss[1]);
  ctx.fillStyle = 'rgba(4,18,30,0.88)';
  roundedRect(ctx, 936, 12, 326, 44, 10); ctx.fill();
  ctx.fillStyle = '#bfe9e2'; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('POSSESSION', 952, 25);
  ctx.fillStyle = state.homeTeam.kit;
  ctx.fillRect(952, 34, 180 * (poss[0] / total), 9);
  ctx.fillStyle = state.awayTeam.kit;
  ctx.fillRect(952 + 180 * (poss[0] / total), 34, 180 * (poss[1] / total), 9);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`${Math.round((poss[0] / total) * 100)}%`, 1142, 39);
  const me = state.controlled;
  if (me) {
    ctx.fillStyle = '#bfe9e2'; ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('STAMINA', 1196, 25);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(1196, 34, 52, 9);
    ctx.fillStyle = me.stamina > 0.3 ? '#34d399' : '#f87171';
    ctx.fillRect(1196, 34, 52 * me.stamina, 9);
  }
}

function drawTicker(ctx, state, ui) {
  ctx.fillStyle = 'rgba(4,18,30,0.92)';
  ctx.fillRect(0, 686, VIEW.width, 34);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('AURORA CUP LIVE', 18, 704);
  ctx.fillStyle = '#eaf6f3';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(state.commentary, 168, 704);
  ctx.fillStyle = '#8fb8c9';
  ctx.font = '600 12.5px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(ui.muted ? 'M sound off' : 'WASD move · Shift sprint · J/click pass · L through · hold K shoot · Q switch · P pause', 1264, 704);
}

function drawBanner(ctx, state) {
  if (state.bannerTimer <= 0 || !state.banner) return;
  const alpha = clamp(state.bannerTimer / 0.35, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(3,24,32,0.85)';
  ctx.strokeText(state.banner, 640, 318);
  ctx.fillStyle = state.banner === 'GOAL!' ? '#ffd23f' : '#ffffff';
  ctx.fillText(state.banner, 640, 318);
  if (state.bannerSub) {
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(state.bannerSub, 640, 366);
    ctx.fillStyle = '#d9f6ef';
    ctx.fillText(state.bannerSub, 640, 366);
  }
  ctx.restore();
}

function drawAimAndPower(ctx, state, input) {
  if (state.phase !== 'play' || !state.controlled) return;
  if (input && input.aimX != null && state.ball.owner === state.controlled) {
    ctx.strokeStyle = 'rgba(255,210,63,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(input.aimX, input.aimY, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(input.aimX - 17, input.aimY); ctx.lineTo(input.aimX - 6, input.aimY);
    ctx.moveTo(input.aimX + 6, input.aimY); ctx.lineTo(input.aimX + 17, input.aimY);
    ctx.moveTo(input.aimX, input.aimY - 17); ctx.lineTo(input.aimX, input.aimY - 6);
    ctx.moveTo(input.aimX, input.aimY + 6); ctx.lineTo(input.aimX, input.aimY + 17);
    ctx.stroke();
  }
  if (state.shotPower > 0) {
    const me = state.controlled;
    ctx.fillStyle = 'rgba(4,18,30,0.8)';
    roundedRect(ctx, me.x - 34, me.y + 14, 68, 11, 5); ctx.fill();
    const grad = ctx.createLinearGradient(me.x - 34, 0, me.x + 34, 0);
    grad.addColorStop(0, '#34d399'); grad.addColorStop(0.65, '#ffd23f'); grad.addColorStop(1, '#e33e5a');
    ctx.fillStyle = grad;
    roundedRect(ctx, me.x - 32, me.y + 16, 64 * state.shotPower, 7, 3); ctx.fill();
  }
}

export function drawCupLadder(ctx, ui, x, y, w) {
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  CUP_ROUNDS.forEach((round, i) => {
    const ry = y + i * 46;
    const done = ui.cupResults[i];
    const current = i === ui.cupIndex && !done;
    ctx.fillStyle = current ? 'rgba(255,210,63,0.20)' : 'rgba(255,255,255,0.07)';
    roundedRect(ctx, x, ry, w, 40, 9); ctx.fill();
    if (current) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.fillStyle = round.team.kit;
    ctx.fillRect(x + 12, ry + 11, 18, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(`${round.stage}: ${round.team.name}`, x + 40, ry + 20);
    ctx.fillStyle = '#a9cdd8';
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(done ? done : current ? 'TONIGHT' : round.venue, x + w - 12, ry + 20);
    ctx.textAlign = 'left';
  });
}

function drawMenu(ctx, state, ui) {
  ctx.fillStyle = 'rgba(3,14,24,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(5,26,40,0.94)';
  roundedRect(ctx, 300, 66, 680, 560, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(126,240,221,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7ef0dd';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('FLOODLIT FIVE-A-SIDE UNDER THE NORTHERN LIGHTS', 640, 104);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 66px system-ui, sans-serif';
  ctx.fillText('AURORA DERBY', 640, 152);
  ctx.fillStyle = '#cfe9e4';
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText('Guide Aurora City through three cup nights. Shape the move,', 640, 196);
  ctx.fillText('press as a team, and bury the chance when it comes.', 640, 219);
  drawCupLadder(ctx, ui, 392, 244, 496);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf6f3';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move      Shift — sprint (stamina)      Q — switch man', 640, 412);
  ctx.fillText('J or click — pass to the mouse      L — through ball      hold K / Space — shoot', 640, 438);
  ctx.fillText('J near the carrier — tackle      P — pause      M — sound', 640, 464);
  const pulse = 0.72 + Math.sin(performance.now() / 280) * 0.28;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`;
  roundedRect(ctx, 478, 496, 324, 54, 14); ctx.fill();
  ctx.fillStyle = '#20303c';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(ui.cupIndex === 0 ? 'KICK OFF THE CUP' : `PLAY THE ${CUP_ROUNDS[ui.cupIndex].stage.toUpperCase()}`, 640, 524);
  ctx.fillStyle = '#8fb8c9';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Press Enter or click · two 45-minute halves · a draw goes to a replay', 640, 580);
  void state;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(3,14,24,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 320);
  ctx.fillStyle = '#cfe9e4';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('P or Esc to resume · WASD move · J pass/tackle · L through · hold K shoot', 640, 372);
}

function drawFullTime(ctx, state, ui) {
  ctx.fillStyle = 'rgba(3,14,24,0.58)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(5,26,40,0.95)';
  roundedRect(ctx, 330, 78, 620, 548, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const won = state.winner === 0, drew = state.winner === null;
  ctx.fillStyle = won ? '#ffd23f' : '#ffffff';
  ctx.font = `900 ${ui.cupComplete ? 38 : 44}px system-ui, sans-serif`;
  ctx.fillText(ui.cupComplete ? 'AURORA CUP CHAMPIONS!' : won ? 'FULL-TIME — YOU WIN!' : drew ? 'FULL-TIME — A DRAW' : 'FULL-TIME — KNOCKED OUT', 640, 126);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`${state.homeTeam.name}  ${state.score[0]}–${state.score[1]}  ${state.awayTeam.name}`, 640, 176);
  ctx.fillStyle = '#cfe9e4';
  ctx.font = '600 15.5px system-ui, sans-serif';
  const scorerText = state.scorers.length
    ? state.scorers.map((s) => `${s.name} ${s.minute}'`).join('   ·   ')
    : 'No goals — the keepers ruled the night.';
  ctx.fillText(scorerText, 640, 210);
  // Match stats as paired bars.
  const rows = [
    ['Shots', state.stats.shots], ['Passes', state.stats.passes],
    ['Tackles', state.stats.tackles], ['Saves', state.stats.saves],
  ];
  rows.forEach(([label, pair], i) => {
    const y = 252 + i * 40;
    const max = Math.max(1, pair[0], pair[1]);
    ctx.fillStyle = '#a9cdd8'; ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(label, 640, y);
    ctx.fillStyle = state.homeTeam.kit;
    ctx.fillRect(640 - 24 - 170 * (pair[0] / max), y - 8, 170 * (pair[0] / max), 15);
    ctx.fillStyle = state.awayTeam.kit;
    ctx.fillRect(664, y - 8, 170 * (pair[1] / max), 15);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'right'; ctx.fillText(String(pair[0]), 604, y);
    ctx.textAlign = 'left'; ctx.fillText(String(pair[1]), 676, y);
    ctx.textAlign = 'center';
  });
  drawCupLadder(ctx, ui, 430, 424, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(ui.cupComplete ? 'Press Enter to lift it all over again' : won ? 'Press Enter for the next cup night' : 'Press Enter to play the replay', 640, 592);
}

export function drawScene(ctx, state, ui, input) {
  if (!pitchCache) pitchCache = buildPitchCache();
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  ctx.drawImage(pitchCache, 0, 0);
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, state, p);
  drawBall(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  drawScoreboard(ctx, state, ui);
  drawTicker(ctx, state, ui);
  drawAimAndPower(ctx, state, input);
  if (ui.screen === 'play') drawBanner(ctx, state);
  if (ui.screen === 'menu') drawMenu(ctx, state, ui);
  if (ui.screen === 'pause') drawPause(ctx);
  if (ui.screen === 'full') drawFullTime(ctx, state, ui);
}
