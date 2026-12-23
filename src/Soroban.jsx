import { useText } from "./i18n.js";

// A sempoa (soroban): one five-bead above the beam, four one-beads below.
// Beads are 34 x 21, which is the golden ratio to within 0.1%.
const BEAD_W = 34;
const BEAD_H = 21;
const ROD_GAP = 42;
const FRAME = 13;
const BEAM = 8;
const UPPER = BEAD_H * 2;
const LOWER = BEAD_H * 5;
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

// A layer of snow along the top of the frame, with one soft drip per rod.
function snowPath(width, rods) {
  const step = (width - 8) / rods;
  const drips = Array.from({ length: rods }, (_, i) => {
    const depth = [7, 12, 5, 9][i % 4];
    return `q${-step / 4} ${depth} ${-step / 2} 0t${-step / 2} 0`;
  });
  return `M4 5Q${width * 0.2} -9 ${width * 0.45} -5T${width - 4} 5${drips.join("")}Z`;
}

function Bead({ x, y, active, onClick }) {
  return (
    <g
      className={active ? "bead bead-active" : "bead"}
      style={{ transform: `translate(${x - BEAD_W / 2}px, ${y}px)` }}
      onClick={onClick}
    >
      {onClick ? (
        // Fills the gaps around the bead, so it is easier to tap.
        <rect x={(BEAD_W - ROD_GAP) / 2} width={ROD_GAP} height={BEAD_H} fill="transparent" />
      ) : null}
      <polygon points={BEAD_POINTS} />
      <line x1="4" x2={BEAD_W - 4} y1={BEAD_H / 2} y2={BEAD_H / 2} />
    </g>
  );
}

// Give it `onChange` to let people move the beads. It receives the new value without a sign.
export default function Soroban({ value = 0, minRods = 7, negative = value < 0, onChange }) {
  const text = useText();
  const digits = String(Math.abs(value));
  // Rod counts are traditionally odd.
  const needed = Math.max(minRods, digits.length);
  const rods = needed % 2 === 0 ? needed + 1 : needed;
  const columns = digits.padStart(rods, "0").split("").map(Number);

  const width = rods * ROD_GAP + FRAME * 2;
  const height = UPPER + BEAM + LOWER + FRAME * 2;
  const beamY = FRAME + UPPER;
  const lowerY = beamY + BEAM;

  function setDigit(column, digit) {
    onChange(Number(columns.with(column, digit).join("")));
  }

  function rodProps(column, digit, place) {
    if (!onChange) return {};
    return {
      className: "rod",
      role: "slider",
      tabIndex: 0,
      "aria-label": text.places[place] ?? text.placeFallback(place + 1),
      "aria-valuemin": 0,
      "aria-valuemax": 9,
      "aria-valuenow": digit,
      onKeyDown: (event) => {
        const change = { ArrowUp: 1, ArrowDown: -1 }[event.key];
        if (!change) return;
        event.preventDefault();
        setDigit(column, Math.min(9, Math.max(0, digit + change)));
      },
    };
  }

  return (
    <svg
      className={onChange ? "soroban soroban-live" : "soroban"}
      viewBox={`${negative ? -SIGN : 0} 0 ${width + (negative ? SIGN : 0)} ${height}`}
      role={onChange ? "group" : "img"}
      aria-label={onChange ? "Sempoa" : text.sempoaShows(value)}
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
        const five = digit >= 5;
        const ones = digit % 5;
        const place = rods - 1 - column;
        return (
          // Keyed by place value so beads slide when the rod count changes.
          <g key={place} {...rodProps(column, digit, place)}>
            <line className="soroban-rod" x1={x} x2={x} y1={FRAME} y2={height - FRAME} />
            <Bead
              x={x}
              y={five ? FRAME + BEAD_H : FRAME}
              active={five}
              onClick={onChange && (() => setDigit(column, five ? ones : ones + 5))}
            />
            {[0, 1, 2, 3].map((i) => (
              <Bead
                key={i}
                x={x}
                y={lowerY + BEAD_H * (i < ones ? i : i + 1)}
                active={i < ones}
                // Like real beads, moving one pushes its neighbours along.
                onClick={onChange && (() => setDigit(column, (five ? 5 : 0) + (i < ones ? i : i + 1)))}
              />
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
      {/* Shown by the Christmas theme only. */}
      <path className="soroban-snow" d={snowPath(width, rods)} />
    </svg>
  );
}
