// Decoration behind the page: falling snow, snowy ground and trees hung with sempoa beads.
// It sits under the cards, so nothing moves behind the numbers during practice.

const FLAKES = Array.from({ length: 55 }, (_, i) => {
  // Steps of the golden ratio spread the flakes evenly without looking like a grid.
  const spread = (i * 0.618034) % 1;
  const depth = (i * 0.381966 + 0.2) % 1;
  return {
    "--x": `${spread * 100}vw`,
    "--y": `${((i * 0.7548777) % 1) * 100}vh`,
    "--size": `${3 + depth * 5}px`,
    "--drift": `${(i % 2 ? 1 : -1) * (21 + depth * 34)}px`,
    "--fall": `${21 - depth * 8}s`,
    "--delay": `${-((i * 0.7548777) % 1) * 21}s`,
    opacity: 0.4 + depth * 0.5,
  };
});

// Each tier: top, bottom and half width.
const TIERS = [
  [34, 123, 47],
  [84, 200, 72],
  [150, 288, 98],
];

const BEADS = [
  [-17, 101, "red"], [19, 109, "gold"],
  [-42, 180, "gold"], [2, 163, "red"], [40, 184, "ice"],
  [-68, 268, "red"], [-28, 243, "ice"], [16, 262, "gold"], [62, 270, "red"],
];

function Tree({ className, decorated = false }) {
  return (
    <svg className={`tree ${className}`} viewBox="-105 0 210 325">
      <rect x="-13" y="280" width="26" height="45" fill="#6e3f22" />
      {[...TIERS].reverse().map(([top, bottom, half]) => (
        <g key={top}>
          <path
            className="tree-tier"
            d={`M0 ${top}Q${half * 0.35} ${bottom - 34} ${half} ${bottom}Q0 ${bottom + 21} ${-half} ${bottom}Q${-half * 0.35} ${bottom - 34} 0 ${top}Z`}
          />
          <path
            className="tree-snow"
            d={`M0 ${top}Q${half * 0.16} ${top + 34} ${half * 0.36} ${top + 47}Q${half * 0.2} ${top + 43} ${half * 0.12} ${top + 55}Q0 ${top + 42} ${-half * 0.13} ${top + 53}Q${-half * 0.2} ${top + 41} ${-half * 0.36} ${top + 47}Q${-half * 0.16} ${top + 34} 0 ${top}Z`}
          />
        </g>
      ))}
      {decorated ? (
        <>
          {BEADS.map(([x, y, colour], i) => (
            <path
              key={i}
              className={`tree-bead ${colour}`}
              style={{ animationDelay: `${-i * 0.7}s` }}
              d={`M${x - 10} ${y}l6 -6h8l6 6l-6 6h-8z`}
            />
          ))}
          <path className="tree-star" d="M0 8l6.5 14 15.500 2-11.500 10.500 3 15.500L0 42.500-13.500 50l3-15.500L-22 24l15.500-2z" />
        </>
      ) : null}
    </svg>
  );
}

export default function ChristmasScene() {
  return (
    <div className="scene" aria-hidden="true">
      <Tree className="tree-back-left" />
      <Tree className="tree-back-right" />
      <svg className="ground" viewBox="0 0 1000 100" preserveAspectRatio="none">
        <path d="M0 45Q180 0 382 38T760 34T1000 20V100H0Z" />
      </svg>
      <Tree className="tree-front" decorated />
      <Tree className="tree-front-left" decorated />
      {FLAKES.map((style, i) => (
        <i key={i} className="flake" style={style} />
      ))}
    </div>
  );
}
