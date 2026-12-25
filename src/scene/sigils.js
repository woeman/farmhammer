// The seven heroes' signs: a rose window each, cut from iron and light, with their own emblem at its heart.
// Drawn once on a flat canvas and used everywhere: burning on the ground, behind a hero's head, and in the glass of the temper screen.

/** hue is the light it burns with, glass the panes, and petals how many the window has. No two heroes share a count. */
export const SIGILS = {
  boxer: { hue: '#ffa63c', glass: ['#b3401c', '#e08a1e'], petals: 6 },
  tallow: { hue: '#ffe0a0', glass: ['#c98a1a', '#8c3b52'], petals: 8 },
  nettle: { hue: '#ff6436', glass: ['#a3201a', '#4c1a4e'], petals: 5 },
  quill: { hue: '#6fe6d2', glass: ['#14655f', '#7a4a1e'], petals: 4 },
  pockets: { hue: '#b8ff5c', glass: ['#3f6a18', '#5a2a4e'], petals: 7 },
  clarion: { hue: '#ffb52e', glass: ['#d86a1a', '#c22f4e'], petals: 12 },
  marrow: { hue: '#f6ead0', glass: ['#7a5a3a', '#4c4a72'], petals: 9 },
};

const TAU = Math.PI * 2;
const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];

/** Each emblem is drawn about the middle, inside a circle of radius 1. */
const EMBLEMS = {
  boxer(c) { c.rect(-0.62, -0.72, 1.24, 0.5); c.rect(-0.12, -0.22, 0.24, 1.1); c.moveTo(-0.62, -0.22); c.lineTo(-0.8, -0.47); c.lineTo(-0.62, -0.72); },
  tallow(c) { c.moveTo(0, -0.95); c.bezierCurveTo(0.75, -0.2, 0.6, 0.75, 0, 0.85); c.bezierCurveTo(-0.6, 0.75, -0.55, 0.15, -0.2, -0.2); c.bezierCurveTo(-0.05, -0.4, -0.05, -0.7, 0, -0.95); },
  nettle(c) { for (const s of [-1, 1]) { c.moveTo(s * 0.12, 0.8); c.bezierCurveTo(s * 0.2, 0, s * 0.95, 0.1, s * 0.72, -0.9); c.bezierCurveTo(s * 1.35, 0.1, s * 0.6, 0.5, s * 0.12, 0.8); } },
  quill(c) { c.moveTo(0.1, 0.95); c.lineTo(-0.02, 0.3); c.bezierCurveTo(-0.6, 0.1, -0.5, -0.6, 0.35, -0.95); c.bezierCurveTo(0.6, -0.4, 0.5, 0.1, 0.1, 0.3); c.lineTo(0.22, 0.95); },
  pockets(c) { for (const s of [-1, 1]) { c.moveTo(s * 0.55, -0.95); c.lineTo(s * -0.18, 0.25); c.lineTo(s * -0.02, 0.32); c.closePath(); c.moveTo(s * 0.4 + 0.3, 0.6); c.arc(s * 0.4, 0.6, 0.3, 0, TAU); c.moveTo(s * 0.4 + 0.16, 0.6); c.arc(s * 0.4, 0.6, 0.16, 0, TAU, true); } },
  clarion(c) { c.arc(0, 0.35, 0.42, Math.PI, 0); c.closePath(); for (let i = 0; i < 7; i++) { const a = Math.PI + (Math.PI * (i + 0.5)) / 7, w = 0.09; c.moveTo(at(0.52, a - w)[0], 0.35 + at(0.52, a - w)[1]); c.lineTo(at(1.15, a)[0], 0.35 + at(1.15, a)[1]); c.lineTo(at(0.52, a + w)[0], 0.35 + at(0.52, a + w)[1]); c.closePath(); } c.rect(-0.8, 0.46, 1.6, 0.12); c.rect(-0.5, 0.68, 1, 0.1); },
  marrow(c) { c.moveTo(-0.35, -0.85); c.lineTo(0.35, -0.85); c.lineTo(0.28, -0.45); c.bezierCurveTo(0.7, -0.2, 0.62, 0.3, 0.6, 0.85); c.lineTo(-0.6, 0.85); c.bezierCurveTo(-0.62, 0.3, -0.7, -0.2, -0.28, -0.45); c.closePath(); c.rect(-0.95, -0.1, 0.2, 0.45); c.rect(0.75, -0.1, 0.2, 0.45); },
};

/** One petal of the tracery: a pointed arch from the inner ring out to the rim. */
function petal(c, inner, outer, a, wide) {
  const [x0, y0] = at(inner, a - wide), [x1, y1] = at(inner, a + wide), [tx, ty] = at(outer, a), mid = inner + (outer - inner) * 0.55;
  c.moveTo(x0, y0);
  c.quadraticCurveTo(...at(mid * 1.06, a - wide * 1.05), tx, ty);
  c.quadraticCurveTo(...at(mid * 1.06, a + wide * 1.05), x1, y1);
  c.closePath();
}

/**
 * Draws a hero's sign in the middle of a canvas context, `radius` wide.
 * `light` draws only what glows, for the battlefield. Without it the panes are filled with coloured glass and the lines are lead.
 */
export function drawSigil(ctx, hero, x, y, radius, { light = false } = {}) {
  const { hue, glass, petals } = SIGILS[hero], step = TAU / petals, line = light ? hue : '#0b0709';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  ctx.lineJoin = 'round';
  const ring = (r, w) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.lineWidth = w; ctx.stroke(); };
  if (!light) { ctx.beginPath(); ctx.arc(0, 0, 0.97, 0, TAU); ctx.fillStyle = '#0b0709'; ctx.fill(); }
  else { const fog = ctx.createRadialGradient(0, 0, 0.2, 0, 0, 1); fog.addColorStop(0, `${hue}00`); fog.addColorStop(0.8, `${hue}16`); fog.addColorStop(1, `${hue}00`); ctx.fillStyle = fog; ctx.fillRect(-1, -1, 2, 2); }
  ctx.strokeStyle = line;
  for (let i = 0; i < petals; i++) {
    const a = i * step - Math.PI / 2;
    ctx.beginPath(); petal(ctx, 0.44, 0.86, a, step * 0.42);
    if (light) { ctx.fillStyle = `${hue}12`; ctx.fill(); ctx.lineWidth = 0.026; ctx.stroke(); }
    else { const g = ctx.createRadialGradient(0, 0, 0.35, 0, 0, 0.9); g.addColorStop(0, hue); g.addColorStop(0.45, glass[i % 2]); g.addColorStop(1, glass[(i + 1) % 2]); ctx.fillStyle = g; ctx.fill(); }
    // A small round light between each pair of petals.
    const [dx, dy] = at(0.79, a + step / 2), r = Math.min(0.075, step * 0.13);
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU);
    if (light) { ctx.lineWidth = 0.02; ctx.stroke(); } else { ctx.fillStyle = hue; ctx.fill(); }
  }
  // The iron rim, with a ploughshare pointing out from every petal.
  if (!light) ctx.strokeStyle = '#4d3b33';
  ring(0.94, light ? 0.028 : 0.05); if (light) ring(0.885, 0.012);
  for (let i = 0; i < petals; i++) { const a = i * step - Math.PI / 2; ctx.beginPath(); ctx.moveTo(...at(0.9, a - 0.07)); ctx.lineTo(...at(1, a)); ctx.lineTo(...at(0.9, a + 0.07)); ctx.closePath(); ctx.fillStyle = light ? hue : '#a87a35'; ctx.fill(); }
  // The emblem, in a ring of its own.
  if (!light) { ctx.beginPath(); ctx.arc(0, 0, 0.42, 0, TAU); const g = ctx.createRadialGradient(0, -0.05, 0.02, 0, 0, 0.42); g.addColorStop(0, '#fff6dc'); g.addColorStop(0.5, hue); g.addColorStop(1, glass[0]); ctx.fillStyle = g; ctx.fill(); }
  ring(0.42, light ? 0.024 : 0.05);
  ctx.save(); ctx.scale(0.27, 0.27); ctx.beginPath(); EMBLEMS[hero](ctx); ctx.fillStyle = light ? hue : '#150a0a'; ctx.fill('evenodd'); ctx.restore();
  ctx.restore();
}
