// Floodlight Final — renderer. A floodlit night stadium drawn entirely with
// canvas shapes: tiered crowd stands, glowing floodlights, advertising
// boards, a striped pitch with full markings and netted goals, little
// kit-wearing players with running legs, and the broadcast HUD.
import { PITCH, TEAMS, DIFFICULTY, clamp, clockText, possessionPct, mulberry } from './simulation.js';

export const VIEW = { w: 1280, h: 720, px: 115, py: 152, sx: 1.0, sy: 0.82 };
export const mapX = (x) => VIEW.px + x * VIEW.sx;
export const mapY = (y) => VIEW.py + y * VIEW.sy;
export const unmapX = (sx) => (sx - VIEW.px) / VIEW.sx;
export const unmapY = (sy) => (sy - VIEW.py) / VIEW.sy;

const rng = mulberry(20261207);
const CROWD = [];
for (let row = 0; row < 7; row++) {
  for (let i = 0; i < 150; i++) {
    CROWD.push({
      x: 18 + i * 8.4 + rng() * 4, y: 26 + row * 15 + rng() * 5,
      c: ['#e8e3d8', '#b8c7dd', '#d9a05b', '#7d94b8', '#c4cdd8', '#e0b8a0', '#5f7ba6', '#f0e6d2'][Math.floor(rng() * 8)],
      ph: rng() * 6.28, r: 2.6 + rng() * 1.5,
    });
  }
}
const SIDE_CROWD = [];
for (let i = 0; i < 260; i++) {
  const left = i % 2 === 0;
  SIDE_CROWD.push({ x: left ? 8 + rng() * 78 : 1194 + rng() * 78, y: 150 + rng() * 500, c: CROWD[i % CROWD.length].c, ph: rng() * 6.28, r: 2.4 + rng() * 1.4 });
}
const STARS = Array.from({ length: 90 }, () => ({ x: rng() * 1280, y: rng() * 60, r: rng() * 1.4 + 0.4, ph: rng() * 6.28 }));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, font, color, align = 'center') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawStadium(ctx, g) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#070d24'); sky.addColorStop(0.22, '#0d1b3e'); sky.addColorStop(1, '#0a2e1c');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(g.time * 0.8 + s.ph));
    ctx.fillStyle = '#dfe9ff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Far stand: tiers, crowd, banners, roof line.
  const stand = ctx.createLinearGradient(0, 12, 0, 142);
  stand.addColorStop(0, '#1a2440'); stand.addColorStop(1, '#101830');
  ctx.fillStyle = stand; ctx.fillRect(0, 12, 1280, 130);
  ctx.fillStyle = '#0a1128'; ctx.fillRect(0, 0, 1280, 14);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, 12, 1280, 3);
  for (let row = 0; row < 7; row++) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 34 + row * 15, 1280, 2); }
  const celebrate = g.state === 'goal' || g.state === 'fulltime';
  for (const c of CROWD) {
    const bounce = celebrate ? Math.abs(Math.sin(g.time * 6 + c.ph)) * 4 : Math.sin(g.time * 1.6 + c.ph) * 1.1;
    ctx.fillStyle = c.c;
    ctx.beginPath(); ctx.arc(c.x, c.y - bounce, c.r, 0, 6.29); ctx.fill();
  }
  // Side stands.
  ctx.fillStyle = '#131e38'; ctx.fillRect(0, 142, 104, 520); ctx.fillRect(1176, 142, 104, 520);
  for (const c of SIDE_CROWD) {
    const bounce = celebrate ? Math.abs(Math.sin(g.time * 6 + c.ph)) * 3 : Math.sin(g.time * 1.6 + c.ph);
    ctx.fillStyle = c.c; ctx.beginPath(); ctx.arc(c.x, c.y - bounce, c.r, 0, 6.29); ctx.fill();
  }
  // Supporter banners.
  banner(ctx, 150, 108, 250, 30, '#0b4f96', '★ COMETS ★', '#eaf6ff');
  banner(ctx, 880, 108, 250, 30, '#8f1220', 'ROVERS FOREVER', '#ffe9b0');
  // Floodlight pylons with glow.
  for (const fx of [52, 1228]) {
    ctx.strokeStyle = '#39466b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(fx, 150); ctx.lineTo(fx, 34); ctx.stroke();
    const glow = ctx.createRadialGradient(fx, 30, 4, fx, 30, 190);
    glow.addColorStop(0, 'rgba(255,246,200,0.55)'); glow.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(fx, 30, 190, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#202c4e'; rr(ctx, fx - 34, 8, 68, 34, 5); ctx.fill();
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(fx - 24 + c * 16, 17 + r * 15, 5.5, 0, 6.29); ctx.fill();
    }
  }
}

function banner(ctx, x, y, w, h, bg, s, fg) {
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, s, x + w / 2, y + h / 2 + 1, '900 19px system-ui, sans-serif', fg);
}

function drawBoards(ctx) {
  const ads = [
    ['FLOODLIGHT FINAL', '#ffd23f', '#201a05'], ['COMET COLA', '#1d7fe0', '#ffffff'],
    ['ROVER TYRES', '#d92b3a', '#ffffff'], ['NIGHT LEAGUE', '#12275c', '#ffd23f'],
    ['STAR BOOTS', '#0e7a4a', '#ffffff'], ['MOONLIGHT AIR', '#5b2ea6', '#ffffff'],
  ];
  const bw = 1050 / ads.length;
  ads.forEach(([s, bg, fg], i) => {
    ctx.fillStyle = bg; ctx.fillRect(VIEW.px + i * bw, 648, bw - 3, 34);
    text(ctx, s, VIEW.px + i * bw + bw / 2 - 1, 666, '900 17px system-ui, sans-serif', fg);
  });
  ctx.fillStyle = '#0a1a10'; ctx.fillRect(0, 684, 1280, 36);
}

function drawPitch(ctx, g) {
  const x0 = VIEW.px, y0 = VIEW.py, w = PITCH.w * VIEW.sx, h = PITCH.h * VIEW.sy;
  // Apron + mowing stripes.
  ctx.fillStyle = '#14532d'; ctx.fillRect(x0 - 26, y0 - 12, w + 52, h + 24);
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#1d7a3d' : '#229147';
    ctx.fillRect(x0 + (w / stripes) * i, y0, w / stripes + 1, h);
  }
  // Floodlight sheen.
  const sheen = ctx.createRadialGradient(640, y0 + h / 2, 80, 640, y0 + h / 2, 760);
  sheen.addColorStop(0, 'rgba(255,255,220,0.13)'); sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = sheen; ctx.fillRect(x0, y0, w, h);
  // Markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  ctx.strokeRect(x0, y0, w, h);
  ctx.beginPath(); ctx.moveTo(640, y0); ctx.lineTo(640, y0 + h); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(640, y0 + h / 2, 92, 92 * VIEW.sy, 0, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(640, y0 + h / 2, 4, 0, 6.29); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x0 : x0 + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * PITCH.boxW), mapY(PITCH.h / 2 - PITCH.boxH / 2), PITCH.boxW, PITCH.boxH * VIEW.sy);
    ctx.strokeRect(Math.min(gx, gx + dir * PITCH.sixW), mapY(PITCH.h / 2 - PITCH.sixH / 2), PITCH.sixW, PITCH.sixH * VIEW.sy);
    const spotX = gx + dir * 108;
    ctx.beginPath(); ctx.arc(spotX, y0 + h / 2, 3.5, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(spotX, y0 + h / 2, 74, 74 * VIEW.sy, 0, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // Corner arcs + flags.
    for (const cy of [y0, y0 + h]) {
      ctx.beginPath(); ctx.ellipse(gx, cy, 13, 13 * VIEW.sy, 0, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(gx, cy); ctx.lineTo(gx, cy - 26); ctx.stroke();
      ctx.fillStyle = side === 0 ? '#1d7fe0' : '#d92b3a';
      ctx.beginPath(); ctx.moveTo(gx, cy - 26); ctx.lineTo(gx + dir * 15, cy - 21); ctx.lineTo(gx, cy - 16); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3; ctx.fillStyle = '#fff';
    }
  }
}

function drawGoal(ctx, side) {
  const gx = side === 0 ? VIEW.px : VIEW.px + PITCH.w;
  const dir = side === 0 ? -1 : 1;
  const top = mapY(PITCH.h / 2 - PITCH.goalHalf), bot = mapY(PITCH.h / 2 + PITCH.goalHalf);
  const depth = 34;
  // Net box.
  ctx.fillStyle = 'rgba(240,248,255,0.38)';
  ctx.beginPath();
  ctx.moveTo(gx, top); ctx.lineTo(gx + dir * depth, top + 9); ctx.lineTo(gx + dir * depth, bot - 9); ctx.lineTo(gx, bot);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    ctx.beginPath(); ctx.moveTo(gx, top + (bot - top) * t); ctx.lineTo(gx + dir * depth, top + 9 + (bot - top - 18) * t); ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    const xx = gx + dir * depth * (i / 4);
    ctx.beginPath(); ctx.moveTo(xx, top + 9 * (i / 4)); ctx.lineTo(xx, bot - 9 * (i / 4)); ctx.stroke();
  }
  // Bold depth frame so both goals read at a glance.
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx, top); ctx.lineTo(gx + dir * depth, top + 9);
  ctx.lineTo(gx + dir * depth, bot - 9); ctx.lineTo(gx, bot);
  ctx.stroke();
  // Posts + crossbar (drawn as the goal mouth frame).
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bot); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(gx, top, 5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(gx, bot, 5, 0, 6.29); ctx.fill();
  ctx.lineCap = 'butt';
}

function drawPlayer(ctx, g, p) {
  const team = TEAMS[p.team];
  const x = mapX(p.x), y = mapY(p.y);
  const speed = Math.hypot(p.vx, p.vy);
  const moving = speed > 24;
  const bounce = p.celebrate > 0 ? Math.abs(Math.sin(g.time * 9 + p.id)) * 9 : moving ? Math.abs(Math.sin(p.runPhase)) * 2.4 : Math.sin(g.time * 2 + p.id) * 0.7;
  const flip = Math.cos(p.face) < 0 ? -1 : 1;
  const diving = p.dive > 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 15, diving ? 24 : 15, 5.5, 0, 0, 6.29); ctx.fill();
  // Controlled ring.
  if (p.id === g.controlled && (g.state === 'playing' || g.state === 'restart')) {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 14, 20 + Math.sin(g.time * 6) * 2, 8, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.moveTo(x - 7, y - 46 - bounce); ctx.lineTo(x + 7, y - 46 - bounce); ctx.lineTo(x, y - 37 - bounce); ctx.closePath(); ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y - bounce);
  if (diving) ctx.rotate(p.diveDir * 1.15);
  if (p.stumble > 0) ctx.rotate(Math.sin(g.time * 18 + p.id) * 0.16);
  ctx.scale(flip, 1);
  const legSwing = moving ? Math.sin(p.runPhase) * 9 : 2.5;
  const kit = p.role === 'GK'
    ? { shirt: p.team === 0 ? '#ffb400' : '#19b8a6', shirt2: p.team === 0 ? '#cc7a00' : '#0e7a6e', shorts: '#16181f', socks: '#16181f', trim: '#16181f' }
    : team;
  // Legs + boots.
  ctx.lineCap = 'round';
  for (const s of [1, -1]) {
    const fx = legSwing * s, fy = 14 - Math.max(0, Math.cos(p.runPhase) * s) * (moving ? 4 : 0);
    ctx.strokeStyle = p.skin; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(s * 3.5, 2); ctx.lineTo(fx, fy - 4); ctx.stroke();
    ctx.strokeStyle = kit.socks; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(fx * 0.72, fy - 7); ctx.lineTo(fx, fy - 3); ctx.stroke();
    ctx.strokeStyle = '#14161c'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 6, fy); ctx.stroke();
  }
  // Shorts.
  ctx.fillStyle = kit.shorts; rr(ctx, -8.5, -5, 17, 10, 3); ctx.fill();
  // Arms (up when celebrating, swinging when running, out when diving).
  const armSwing = moving ? Math.sin(p.runPhase) * 7 : 2;
  ctx.strokeStyle = p.skin; ctx.lineWidth = 5;
  for (const s of [1, -1]) {
    ctx.beginPath(); ctx.moveTo(s * 8, -19);
    if (p.celebrate > 0) ctx.lineTo(s * 15, -34);
    else if (diving) ctx.lineTo(s * 17, -26);
    else ctx.lineTo(s * 12, -8 + armSwing * s * 0.5);
    ctx.stroke();
    ctx.strokeStyle = kit.shirt; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(s * 8, -19); ctx.lineTo(s * 10.5, p.celebrate > 0 ? -25 : -14); ctx.stroke();
    ctx.strokeStyle = p.skin; ctx.lineWidth = 5;
  }
  // Torso with sash / stripes.
  const torso = ctx.createLinearGradient(0, -25, 0, -3);
  torso.addColorStop(0, kit.shirt); torso.addColorStop(1, kit.shirt2);
  ctx.fillStyle = torso; rr(ctx, -9.5, -25, 19, 21, 5); ctx.fill();
  ctx.save(); rr(ctx, -9.5, -25, 19, 21, 5); ctx.clip();
  ctx.fillStyle = kit.trim;
  if (p.team === 0 && p.role !== 'GK') { ctx.rotate(0.0); ctx.fillRect(-2.2, -25, 4.4, 21); }
  else if (p.role !== 'GK') { ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(10, -24); ctx.lineTo(10, -17); ctx.lineTo(-10, -5); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  text(ctx, String(p.num), 0, -14.5, '900 10px system-ui, sans-serif', p.role === 'GK' ? '#16181f' : '#ffffff');
  // Head + hair.
  ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(0, -31, 7.2, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.hair; ctx.beginPath(); ctx.arc(-0.8, -33.4, 6.8, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-7.4, -34.5, 13.5, 3.4);
  ctx.restore();
  ctx.lineCap = 'butt';
}

function drawBall(ctx, g) {
  const b = g.ball;
  // Trail.
  b.trail.forEach((t, i) => {
    ctx.globalAlpha = (i / b.trail.length) * 0.28;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(mapX(t.x), mapY(t.y), 3 + i * 0.35, 0, 6.29); ctx.fill();
  });
  ctx.globalAlpha = 1;
  const x = mapX(b.x), y = mapY(b.y);
  const lift = b.owner === null ? clamp(Math.hypot(b.vx, b.vy) / 900, 0, 1) * (b.spin || 0) * 16 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 8, 9, 3.6, 0, 0, 6.29); ctx.fill();
  const grad = ctx.createRadialGradient(x - 3, y - 5 - lift, 1, x, y - lift, 10);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#c9d2dc');
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y - lift, 8.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,32,0.55)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#16181f';
  const rot = g.time * 2 + b.x * 0.02;
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * 6.29;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 5.2, y - lift + Math.sin(a) * 5.2, 2.1, 0, 6.29); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(x, y - lift, 2.6, 0, 6.29); ctx.fill();
}

function drawHud(ctx, g, input) {
  // Broadcast scoreboard.
  const w = 470, x = 640 - w / 2, y = 56;
  ctx.fillStyle = 'rgba(7,13,32,0.88)'; rr(ctx, x, y, w, 52, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = TEAMS[0].shirt; rr(ctx, x + 10, y + 9, 128, 34, 8); ctx.fill();
  ctx.fillStyle = TEAMS[1].shirt; rr(ctx, x + w - 138, y + 9, 128, 34, 8); ctx.fill();
  text(ctx, 'COMETS', x + 74, y + 27, '900 20px system-ui, sans-serif', '#ffffff');
  text(ctx, 'ROVERS', x + w - 74, y + 27, '900 20px system-ui, sans-serif', '#ffffff');
  text(ctx, `${g.score[0]} – ${g.score[1]}`, 640, y + 27, '900 32px system-ui, sans-serif', '#ffffff');
  // Clock pill under the scoreboard.
  ctx.fillStyle = 'rgba(7,13,32,0.88)'; rr(ctx, 640 - 62, y + 56, 124, 34, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, `⏱ ${clockText(g)}`, 640, y + 74, '900 21px ui-monospace, monospace', '#ffd23f');
  // Difficulty + mute hint, top corners of the pitch.
  ctx.fillStyle = 'rgba(7,13,32,0.72)';
  rr(ctx, VIEW.px + 8, VIEW.py + 8, 92, 26, 7); ctx.fill();
  rr(ctx, VIEW.px + PITCH.w - 128, VIEW.py + 8, 120, 26, 7); ctx.fill();
  text(ctx, DIFFICULTY[g.difficulty].name, VIEW.px + 54, VIEW.py + 22, '800 14px system-ui, sans-serif', '#ffffff');
  text(ctx, g.muted ? 'MUTED (M)' : 'SOUND ON (M)', VIEW.px + PITCH.w - 68, VIEW.py + 22, '800 14px system-ui, sans-serif', '#ffffff');
  if (g.state === 'playing' || g.state === 'restart') {
    // Stamina + shot power, bottom-left inside the apron.
    const bx = VIEW.px + 8, by = VIEW.py + PITCH.h * VIEW.sy - 34;
    ctx.fillStyle = 'rgba(7,13,32,0.72)'; rr(ctx, bx - 6, by - 8, 196, 38, 8); ctx.fill();
    text(ctx, 'STAMINA', bx + 2, by + 3, '800 11px system-ui, sans-serif', '#bcd6f5', 'left');
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, bx + 62, by - 3, 118, 11, 5); ctx.fill();
    ctx.fillStyle = g.stamina > 0.3 ? '#37d67a' : '#ff5964'; rr(ctx, bx + 62, by - 3, 118 * g.stamina, 11, 5); ctx.fill();
    text(ctx, 'POWER', bx + 2, by + 19, '800 11px system-ui, sans-serif', '#ffe1a8', 'left');
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, bx + 62, by + 13, 118, 11, 5); ctx.fill();
    if (g.charge > 0) { ctx.fillStyle = g.charge > 0.8 ? '#ff5964' : '#ffd23f'; rr(ctx, bx + 62, by + 13, 118 * g.charge, 11, 5); ctx.fill(); }
    // Controls reminder, bottom-right.
    ctx.fillStyle = 'rgba(7,13,32,0.62)'; rr(ctx, 1280 - VIEW.px - 408, by - 8, 400, 38, 8); ctx.fill();
    text(ctx, 'WASD move · SHIFT sprint · CLICK pass · HOLD right-click shoot', 1280 - VIEW.px - 208, by + 3, '700 13px system-ui, sans-serif', '#e8f1ff');
    text(ctx, 'E tackle · Q switch · P pause · R restart', 1280 - VIEW.px - 208, by + 19, '700 13px system-ui, sans-serif', '#bcd6f5');
    // Aim reticle + passing lane when a Comet has the ball.
    if (input && input.mouseIn) {
      const mx = input.mouseX, my = input.mouseY;
      ctx.strokeStyle = 'rgba(255,210,63,0.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx, my, 11, 0, 6.29); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 17, my); ctx.lineTo(mx - 6, my); ctx.moveTo(mx + 6, my); ctx.lineTo(mx + 17, my);
      ctx.moveTo(mx, my - 17); ctx.lineTo(mx, my - 6); ctx.moveTo(mx, my + 6); ctx.lineTo(mx, my + 17);
      ctx.stroke();
      const owner = g.ball.owner !== null ? g.players[g.ball.owner] : null;
      if (owner && owner.team === 0) {
        ctx.strokeStyle = 'rgba(255,210,63,0.4)'; ctx.setLineDash([6, 7]); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(mapX(g.ball.x), mapY(g.ball.y)); ctx.lineTo(mx, my); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  if (g.messageT > 0 && g.message) {
    ctx.fillStyle = 'rgba(7,13,32,0.8)';
    const tw = ctx.measureText(g.message).width;
    rr(ctx, 640 - 150, 206, 300, 38, 10); ctx.fill();
    text(ctx, g.message, 640, 226, '900 20px system-ui, sans-serif', '#ffd23f');
    void tw;
  }
  if (g.bannerT > 0 && g.banner && g.state !== 'menu') {
    const big = g.banner === 'GOAL!';
    const scale = big ? 1 + Math.max(0, g.bannerT - 2.7) * 0.9 : 1;
    ctx.save(); ctx.translate(640, 300); ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(7,13,32,0.78)'; rr(ctx, -230, -52, 460, 104, 16); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, g.banner, 0, -16, `900 ${big ? 58 : 42}px system-ui, sans-serif`, big ? '#ffd23f' : '#ffffff');
    if (g.bannerSub) text(ctx, g.bannerSub, 0, 30, '800 19px system-ui, sans-serif', '#dbe9ff');
    ctx.restore();
  }
}

// Clickable menu rectangles, shared with the input handler.
export function buttonsFor(g) {
  if (g.state === 'menu') {
    return [
      { id: 'difficulty', x: 452, y: 452, w: 376, h: 44, label: `DIFFICULTY:  ${DIFFICULTY[g.difficulty].name}  ▸` },
      { id: 'length', x: 452, y: 506, w: 376, h: 44, label: `MATCH LENGTH:  ${g.matchMinutes} MIN  ▸` },
      { id: 'start', x: 452, y: 560, w: 376, h: 54, label: '▶  KICK OFF' },
    ];
  }
  if (g.state === 'paused') {
    return [
      { id: 'resume', x: 490, y: 330, w: 300, h: 50, label: 'RESUME' },
      { id: 'restart', x: 490, y: 392, w: 300, h: 50, label: 'RESTART MATCH' },
      { id: 'menu', x: 490, y: 454, w: 300, h: 50, label: 'MAIN MENU' },
    ];
  }
  if (g.state === 'fulltime') {
    return [
      { id: 'restart', x: 430, y: 548, w: 200, h: 50, label: 'REMATCH' },
      { id: 'menu', x: 650, y: 548, w: 200, h: 50, label: 'MAIN MENU' },
    ];
  }
  return [];
}

function drawButtons(ctx, g, input) {
  for (const b of buttonsFor(g)) {
    const hover = input && input.mouseX >= b.x && input.mouseX <= b.x + b.w && input.mouseY >= b.y && input.mouseY <= b.y + b.h;
    const primary = b.id === 'start' || b.id === 'resume' || b.id === 'restart';
    ctx.fillStyle = primary ? (hover ? '#ffdf6b' : '#ffd23f') : (hover ? 'rgba(50,80,150,0.95)' : 'rgba(18,34,72,0.92)');
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = primary ? '#8a6d00' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, `900 ${primary ? 24 : 19}px system-ui, sans-serif`, primary ? '#201a05' : '#ffffff');
  }
}

function drawMenu(ctx, g, input) {
  ctx.fillStyle = 'rgba(4,8,22,0.45)'; ctx.fillRect(0, 140, 1280, 580);
  const x = 340, y = 196, w = 600, h = 438;
  ctx.fillStyle = 'rgba(8,16,40,0.92)'; rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '⚽ FLOODLIGHT FINAL', 640, y + 52, '900 52px system-ui, sans-serif', '#ffffff');
  text(ctx, '7-a-side under the lights · Comets vs Rovers', 640, y + 96, '700 19px system-ui, sans-serif', '#bcd6f5');
  text(ctx, 'You are the blue Comets, attacking right. Pass with a click,', 640, y + 138, '600 17px system-ui, sans-serif', '#e8f1ff');
  text(ctx, 'aim with the mouse, hold right-click to charge a shot.', 640, y + 162, '600 17px system-ui, sans-serif', '#e8f1ff');
  text(ctx, 'WASD / arrows move · SHIFT sprint · E tackle · Q switch player', 640, y + 196, '700 16px system-ui, sans-serif', '#ffd23f');
  text(ctx, 'P pause · M mute · R restart · ninety minutes on the clock', 640, y + 220, '700 16px system-ui, sans-serif', '#ffd23f');
  drawButtons(ctx, g, input);
}

function drawPause(ctx, g, input) {
  ctx.fillStyle = 'rgba(4,8,22,0.62)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(8,16,40,0.94)'; rr(ctx, 440, 218, 400, 312, 20); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, 'PAUSED', 640, 272, '900 44px system-ui, sans-serif', '#ffffff');
  text(ctx, `COMETS ${g.score[0]} – ${g.score[1]} ROVERS · ${clockText(g)}`, 640, 308, '800 18px system-ui, sans-serif', '#bcd6f5');
  drawButtons(ctx, g, input);
}

function drawFulltime(ctx, g, input) {
  ctx.fillStyle = 'rgba(4,8,22,0.5)'; ctx.fillRect(0, 140, 1280, 580);
  const x = 350, y = 208, w = 580, h = 414;
  ctx.fillStyle = 'rgba(8,16,40,0.93)'; rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  const [a, b] = g.score;
  const verdict = a > b ? '🏆 COMETS WIN THE FINAL!' : a < b ? 'ROVERS TAKE THE TROPHY' : 'ALL SQUARE AT FULL TIME';
  text(ctx, 'FULL TIME', 640, y + 48, '900 30px system-ui, sans-serif', '#ffd23f');
  text(ctx, verdict, 640, y + 92, '900 34px system-ui, sans-serif', '#ffffff');
  text(ctx, `COMETS  ${a} – ${b}  ROVERS`, 640, y + 148, '900 44px system-ui, sans-serif', '#ffffff');
  const poss = possessionPct(g);
  const rows = [
    ['Shots', g.stats.shots[0], g.stats.shots[1]],
    ['On target', g.stats.onTarget[0], g.stats.onTarget[1]],
    ['Passes', g.stats.passes[0], g.stats.passes[1]],
    ['Possession', `${poss[0]}%`, `${poss[1]}%`],
  ];
  rows.forEach(([label, va, vb], i) => {
    const ry = y + 202 + i * 34;
    text(ctx, String(va), 520, ry, '900 20px system-ui, sans-serif', '#7db9f2');
    text(ctx, label, 640, ry, '700 17px system-ui, sans-serif', '#bcd6f5');
    text(ctx, String(vb), 760, ry, '900 20px system-ui, sans-serif', '#ff9aa4');
  });
  drawButtons(ctx, g, input);
}

export function draw(ctx, g, input) {
  drawStadium(ctx, g);
  drawPitch(ctx, g);
  drawGoal(ctx, 0); drawGoal(ctx, 1);
  drawBoards(ctx);
  // Grass spray behind players.
  for (const s of g.spray) {
    ctx.globalAlpha = Math.max(0, s.t / s.max) * 0.8;
    ctx.fillStyle = '#bff0c8';
    ctx.beginPath(); ctx.arc(mapX(s.x), mapY(s.y), 2.4, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sorted = [...g.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, g, p);
  drawBall(ctx, g);
  // Confetti in front.
  for (const c of g.confetti) {
    ctx.save(); ctx.translate(mapX(c.x), mapY(c.y)); ctx.rotate(c.rot);
    ctx.fillStyle = c.color; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }
  drawHud(ctx, g, input);
  if (g.state === 'menu') drawMenu(ctx, g, input);
  else if (g.state === 'paused') drawPause(ctx, g, input);
  else if (g.state === 'fulltime') drawFulltime(ctx, g, input);
}
