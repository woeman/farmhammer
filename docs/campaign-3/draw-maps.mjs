// Draws the campaign 3 maps from maps.json:
//   node docs/campaign-3/draw-maps.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const file = (name) => new URL(name, import.meta.url);
const { missions } = JSON.parse(readFileSync(file('maps.json'), 'utf8'));
const SIZE = 30, WIDE = Math.sqrt(3) * SIZE, EDGE = 26;

const GROUND = { '.': '#4b463d', '#': '#17161a', '~': '#6b5436', '!': '#5d4a33', B: '#4b463d', C: '#4b463d', T: '#4b463d', P: '#0c0a0d' };
const PROP = { B: ['Bale', '#c79a45'], C: ['Crates', '#a2713c'], T: ['Water', '#6b8a9c'] };
const FOES = { latchkeeper: 'L', ram: 'R', ox: 'O', crier: 'J', trustee: 'P', marrow: 'M', gilt: 'G', slate: 'D', navvy: 'N', chainman: 'C', clerk: 'K', tractor: 'TR' };
const WINTERED = new Set(['latchkeeper', 'ram', 'ox', 'crier', 'marrow']);
const MARKS = { lamp: 'Lamp', belt: 'Belt', book: 'Book', bucket: 'Bucket', desk: 'Desk', machine: 'Plough', post: 'Post', gate: 'Gate', winch: 'Winch', mill: 'Mill', main: 'Main', skull: 'Skull' };

const centre = ([col, row]) => [EDGE + WIDE * (col + 0.5 + (row % 2 ? 0.5 : 0)), EDGE + SIZE * (1 + row * 1.5)];
const text = (x, y, words, size, color) => `<text x="${x.toFixed(1)}" y="${(y + size * 0.36).toFixed(1)}" font-size="${size}" fill="${color}">${words}</text>`;

function hex(at, fill, scale = 0.96, extra = '') {
  const [x, y] = centre(at);
  const points = [0, 1, 2, 3, 4, 5].map((i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    return `${(x + SIZE * scale * Math.cos(angle)).toFixed(1)},${(y + SIZE * scale * Math.sin(angle)).toFixed(1)}`;
  });
  return `<polygon points="${points.join(' ')}" fill="${fill}" ${extra}/>`;
}

function disc(at, label, fill, ink) {
  const [x, y] = centre(at);
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="${fill}" stroke="#0c0a0d" stroke-width="2"/>${text(x, y, label, 14, ink)}`;
}

function draw(mission) {
  const rows = mission.terrain.length;
  const out = [];
  mission.terrain.forEach((line, row) => [...line].forEach((mark, col) => {
    out.push(hex([col, row], GROUND[mark]));
    const [x, y] = centre([col, row]);
    if (PROP[mark]) out.push(`<rect x="${(x - 19).toFixed(1)}" y="${(y - 12).toFixed(1)}" width="38" height="24" rx="3" fill="${PROP[mark][1]}"/>`, text(x, y, mission.props?.[mark] ?? PROP[mark][0], 11, '#17120a'));
    if (mark === '!') out.push(text(x, y + 19, 'creak', 10, '#ffe0a0'));
    if (mark === '~') out.push(text(x, y + 19, 'rough', 10, '#e0c79c'));
  }));
  for (const { type, at, round } of mission.marks) {
    out.push(hex(at, 'none', 0.84, 'stroke="#ffb04a" stroke-width="3"'));
    const [x, y] = centre(at);
    out.push(text(x, y - 13, MARKS[type] + (round ? ` ${round}` : ''), 10, '#ffd08a'));
  }
  if (mission.joins) out.push(disc(mission.joins.at, '+', '#24160a', '#ffb04a'));
  for (const { type, at } of mission.enemies) out.push(disc(at, FOES[type], WINTERED.has(type) ? '#eef6ff' : '#7e93a8', '#0f1419'));
  mission.squad.start.forEach((at, i) => out.push(disc(at, i + 1, '#ffb04a', '#24160a')));
  // Coordinates down the side and along the top.
  for (let row = 0; row < rows; row++) out.push(text(12, centre([0, row])[1], row, 11, '#a79c88'));
  for (let col = 0; col < 7; col++) out.push(text(centre([col, 0])[0], 12, col, 11, '#a79c88'));
  const width = Math.ceil(EDGE * 2 + WIDE * 7.5), height = Math.ceil(EDGE * 2 + SIZE * (rows * 1.5 + 0.5));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="Georgia, serif" font-weight="bold" text-anchor="middle" role="img" aria-label="Map of ${mission.name}">
<rect width="100%" height="100%" fill="#232026"/>
${out.join('\n')}
</svg>
`;
}

for (const mission of missions) writeFileSync(file(`maps/${mission.n}-${mission.id}.svg`), draw(mission));
console.log(`Drew ${missions.length} maps.`);
