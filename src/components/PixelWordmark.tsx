// "Yuan Wang" drawn on a 5×7 pixel grid (lowercase descenders use two extra
// rows). Pure SVG squares in currentColor, so it follows the theme and stays
// crisp at any size, with no font file.
const GLYPHS: Record<string, string[]> = {
  Y: ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..', '.....', '.....'],
  W: ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'XX.XX', 'X...X', '.....', '.....'],
  u: ['.....', '.....', 'X...X', 'X...X', 'X...X', 'X..XX', '.XX.X', '.....', '.....'],
  a: ['.....', '.....', '.XXX.', '....X', '.XXXX', 'X...X', '.XXXX', '.....', '.....'],
  n: ['.....', '.....', 'X.XX.', 'XX..X', 'X...X', 'X...X', 'X...X', '.....', '.....'],
  g: ['.....', '.....', '.XXXX', 'X...X', 'X...X', '.XXXX', '....X', 'X...X', '.XXX.'],
};
const ADVANCE = 6;   // 5 columns + 1 column gap
const SPACE = 3;
const ROWS = 9;

function layout(text: string) {
  const cells: [number, number][] = [];
  let x = 0;
  for (const ch of text) {
    if (ch === ' ') { x += SPACE; continue; }
    GLYPHS[ch]?.forEach((row, y) => {
      [...row].forEach((v, c) => { if (v === 'X') cells.push([x + c, y]); });
    });
    x += ADVANCE;
  }
  return { cells, width: x - 1 };
}

const { cells, width } = layout('Yuan Wang');

export function PixelWordmark() {
  return (
    <svg
      className="pixel-wordmark"
      viewBox={`0 0 ${width} ${ROWS}`}
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />)}
    </svg>
  );
}
