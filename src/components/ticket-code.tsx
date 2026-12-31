const CODE_ROWS: ReadonlyArray<string> = [
  '#####.#.#####',
  '#...#...#...#',
  '#.#.#...#.#.#',
  '#...#.#.#...#',
  '#####...#####',
  '.............',
  '...##.#####..',
  '......####..#',
  '#####.###.###',
  '#...#.##..###',
  '#.#.#..#.##.#',
  '#...#.##..###',
  '#####..###..#',
];

const DARK_RUN = /#+/g;

const CODE_PATH = CODE_ROWS.flatMap((cells, row) =>
  Array.from(
    cells.matchAll(DARK_RUN),
    ({ 0: { length }, index }) => `M${index} ${row}h${length}v1h-${length}z`,
  ),
).join('');

export const TicketCode = () => (
  <svg
    aria-hidden="true"
    viewBox={`0 0 ${CODE_ROWS.length} ${CODE_ROWS.length}`}
    shapeRendering="crispEdges"
    className="lab-ticket-code size-23 shrink-0 rounded-panel border border-border bg-lab-code fill-lab-code-cell p-1.5 forced-color-adjust-none"
  >
    <path d={CODE_PATH} />
  </svg>
);
