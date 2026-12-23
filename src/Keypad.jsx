import { useText } from "./i18n.js";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "−", "0", "⌫"];

export default function Keypad({ value, onChange }) {
  const text = useText();
  const labels = { "−": text.makeNegative, "⌫": text.deleteKey };

  function press(key) {
    if (key === "⌫") onChange(value.slice(0, -1));
    else if (key === "−") onChange(value.startsWith("-") ? value.slice(1) : `-${value}`);
    else onChange(value + key);
  }

  return (
    <div className="keypad" role="group" aria-label={text.keysLabel}>
      {KEYS.map((key) => (
        <button key={key} type="button" aria-label={labels[key]} onClick={() => press(key)}>
          {key}
        </button>
      ))}
    </div>
  );
}
