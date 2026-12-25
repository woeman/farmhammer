// Pointy-top hex board: 7 wide, and 9 tall unless a mission needs more. Odd rows shift half a hex to the right.
// A hex is known by one number, its "cell": row * COLS + col.
export const COLS = 7;
export let ROWS = 9;
const WIDTH = Math.sqrt(3);

export const cellAt = (col, row) => row * COLS + col;
export const colRow = (cell) => [cell % COLS, Math.floor(cell / COLS)];
const onBoard = (col, row) => col >= 0 && col < COLS && row >= 0 && row < ROWS;

/** Centre of a hex on the ground, with hexes 1 unit from centre to corner. */
export function hexAt(col, row) {
  return { x: (col - (COLS - 1) / 2 + (row % 2 ? 0.25 : -0.25)) * WIDTH, z: (row - (ROWS - 1) / 2) * 1.5 };
}
export const spot = (cell) => hexAt(...colRow(cell));

export function neighbours(col, row) {
  return DIRECTIONS.map((d) => stepFrom(col, row, d)).filter(([c, r]) => onBoard(c, r));
}

export function allHexes() {
  const out = [];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) out.push([col, row]);
  return out;
}

/** The six directions, clockwise from the right. */
export const DIRECTIONS = [0, 1, 2, 3, 4, 5];

function stepFrom(col, row, direction) {
  const shift = row % 2 ? 0 : -1;
  return [
    [col + 1, row], [col + shift + 1, row + 1], [col + shift, row + 1],
    [col - 1, row], [col + shift, row - 1], [col + shift + 1, row - 1],
  ][direction];
}

/** The next cell in a direction, or null at the edge of the board. */
export function step(cell, direction) {
  const [c, r] = stepFrom(...colRow(cell), direction);
  return onBoard(c, r) ? cellAt(c, r) : null;
}

const findNeighbours = () => allHexes().map(([c, r]) => neighbours(c, r).map(([a, b]) => cellAt(a, b)));
let AROUND = findNeighbours();
export const around = (cell) => AROUND[cell];

/** Sets how tall the board is. The rules call this for the battle they are given, so nobody else has to. */
export function setRows(rows) {
  if (rows === ROWS) return;
  ROWS = rows;
  AROUND = findNeighbours();
}

const cube = (cell) => {
  const [col, row] = colRow(cell);
  const q = col - (row - (row & 1)) / 2;
  return [q, row, -q - row];
};

export function distance(a, b) {
  const [aq, ar, as] = cube(a), [bq, br, bs] = cube(b);
  return Math.max(Math.abs(aq - bq), Math.abs(ar - br), Math.abs(as - bs));
}

export const within = (cell, reach) => allHexes().map(([c, r]) => cellAt(c, r)).filter((other) => distance(cell, other) <= reach);

/**
 * The cells strictly between two cells. A straight line can run exactly along the edge
 * between two hexes, so there are two answers, one leaning to each side.
 */
export function linesBetween(a, b) {
  const from = cube(a), to = cube(b), n = distance(a, b);
  return [1e-4, -1e-4].map((lean) => {
    const cells = [];
    for (let i = 1; i < n; i++) {
      const at = from.map((v, k) => v + ((to[k] - v) * i) / n + [lean, 2 * lean, -3 * lean][k]);
      const near = at.map(Math.round), off = at.map((v, k) => Math.abs(near[k] - v));
      const worst = off.indexOf(Math.max(...off));
      near[worst] = -near[(worst + 1) % 3] - near[(worst + 2) % 3];
      const [q, row] = near, col = q + (row - (row & 1)) / 2;
      if (onBoard(col, row)) cells.push(cellAt(col, row));
    }
    return cells;
  });
}
