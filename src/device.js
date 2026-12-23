export const TOUCH = window.matchMedia("(pointer: coarse)").matches;

// Fewer rods on small screens keep the beads big enough to tap.
export const LIVE_RODS = window.matchMedia("(max-width: 560px)").matches ? 5 : 7;
