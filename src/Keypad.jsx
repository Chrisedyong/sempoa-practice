const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "−", "0", "⌫"];
const LABELS = { "−": "Minus", "⌫": "Delete" };

export default function Keypad({ value, onChange }) {
  function press(key) {
    if (key === "⌫") onChange(value.slice(0, -1));
    else if (key === "−") onChange(value.startsWith("-") ? value.slice(1) : `-${value}`);
    else onChange(value + key);
  }

  return (
    <div className="keypad" role="group" aria-label="Number keys">
      {KEYS.map((key) => (
        <button key={key} type="button" aria-label={LABELS[key]} onClick={() => press(key)}>
          {key}
        </button>
      ))}
    </div>
  );
}
