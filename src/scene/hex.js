// Pointy-top hex board: 7 wide, 9 tall. Odd rows shift half a hex to the right.
export const COLS = 7;
export const ROWS = 9;
const WIDTH = Math.sqrt(3);

/** Centre of a hex on the ground, with hexes 1 unit from centre to corner. */
export function hexAt(col, row) {
  return { x: (col - (COLS - 1) / 2 + (row % 2 ? 0.25 : -0.25)) * WIDTH, z: (row - (ROWS - 1) / 2) * 1.5 };
}

export function neighbours(col, row) {
  const shift = row % 2 ? 0 : -1;
  return [
    [col - 1, row], [col + 1, row],
    [col + shift, row - 1], [col + shift + 1, row - 1],
    [col + shift, row + 1], [col + shift + 1, row + 1],
  ].filter(([c, r]) => c >= 0 && c < COLS && r >= 0 && r < ROWS);
}

export function allHexes() {
  const out = [];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) out.push([col, row]);
  return out;
}
