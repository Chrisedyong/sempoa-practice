// A sempoa (soroban): one five-bead above the beam, four one-beads below.
// Beads are 34 x 21, which is the golden ratio to within 0.1%.
const BEAD_W = 34;
const BEAD_H = 21;
const ROD_GAP = 42;
const FRAME = 13;
const BEAM = 8;
const UPPER = BEAD_H * 2;
const LOWER = BEAD_H * 5;
const MIN_RODS = 7;
// Room on the left for a minus sign, which beads cannot show.
const SIGN = 42;

const BEAD_POINTS = [
  [1, BEAD_H / 2],
  [11, 1.5],
  [BEAD_W - 11, 1.5],
  [BEAD_W - 1, BEAD_H / 2],
  [BEAD_W - 11, BEAD_H - 1.5],
  [11, BEAD_H - 1.5],
]
  .map((point) => point.join(","))
  .join(" ");

function Bead({ x, y, active }) {
  return (
    <g
      className={active ? "bead bead-active" : "bead"}
      style={{ transform: `translate(${x - BEAD_W / 2}px, ${y}px)` }}
    >
      <polygon points={BEAD_POINTS} />
      <line x1="4" x2={BEAD_W - 4} y1={BEAD_H / 2} y2={BEAD_H / 2} />
    </g>
  );
}

export default function Soroban({ value = 0, minRods = 0 }) {
  const digits = String(Math.abs(value));
  // Rod counts are traditionally odd.
  const needed = Math.max(MIN_RODS, minRods, digits.length);
  const rods = needed % 2 === 0 ? needed + 1 : needed;
  const columns = digits.padStart(rods, "0").split("").map(Number);

  const negative = value < 0;
  const width = rods * ROD_GAP + FRAME * 2;
  const height = UPPER + BEAM + LOWER + FRAME * 2;
  const beamY = FRAME + UPPER;
  const lowerY = beamY + BEAM;

  return (
    <svg
      className="soroban"
      viewBox={`${negative ? -SIGN : 0} 0 ${width + (negative ? SIGN : 0)} ${height}`}
      role="img"
      aria-label={`Sempoa showing ${value}`}
    >
      {negative ? <rect className="soroban-sign" x={-SIGN} y={beamY} width="30" height={BEAM} rx="3" /> : null}
      <rect
        className="soroban-frame"
        x={FRAME / 2}
        y={FRAME / 2}
        width={width - FRAME}
        height={height - FRAME}
        rx="8"
        strokeWidth={FRAME}
      />
      {columns.map((digit, column) => {
        const x = FRAME + ROD_GAP * (column + 0.5);
        const ones = digit % 5;
        const place = rods - 1 - column;
        return (
          // Keyed by place value so beads slide when the rod count changes.
          <g key={place}>
            <line className="soroban-rod" x1={x} x2={x} y1={FRAME} y2={height - FRAME} />
            <Bead x={x} y={digit >= 5 ? FRAME + BEAD_H : FRAME} active={digit >= 5} />
            {[0, 1, 2, 3].map((i) => (
              <Bead key={i} x={x} y={lowerY + BEAD_H * (i < ones ? i : i + 1)} active={i < ones} />
            ))}
          </g>
        );
      })}
      <rect className="soroban-beam" x={FRAME} y={beamY} width={width - FRAME * 2} height={BEAM} />
      {columns.map((_, column) => {
        const place = rods - 1 - column;
        return place % 3 === 0 ? (
          <circle
            key={place}
            className="soroban-dot"
            cx={FRAME + ROD_GAP * (column + 0.5)}
            cy={beamY + BEAM / 2}
            r="2"
          />
        ) : null;
      })}
    </svg>
  );
}
