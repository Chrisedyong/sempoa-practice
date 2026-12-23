export function formatMs(ms, text) {
  const seconds = (Math.max(0, ms) / 1000).toLocaleString(text.lang, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${seconds} ${text.seconds}`;
}

// Uses a real minus sign, which is as wide as a plus and easier to see than a hyphen.
export function formatNumber(value) {
  return String(value).replace("-", "−");
}
