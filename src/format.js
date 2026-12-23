export function formatMs(ms) {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
}

// Uses a real minus sign, which is as wide as a plus and easier to see than a hyphen.
export function formatNumber(value) {
  return String(value).replace("-", "−");
}
