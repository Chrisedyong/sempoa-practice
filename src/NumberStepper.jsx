import { useId, useState } from "react";
import { useText } from "./i18n.js";

export default function NumberStepper({ label, hint, unit, value, min, max, step = 1, onChange }) {
  const text = useText();
  const id = useId();
  // Holds the raw text while typing, so partial values are not clamped mid-edit.
  const [draft, setDraft] = useState(null);

  function commit(next) {
    setDraft(null);
    if (!Number.isNaN(next)) onChange(Math.min(max, Math.max(min, next)));
  }

  return (
    <div className="setting">
      <div className="setting-text">
        <label htmlFor={id}>{label}</label>
        <p id={`${id}-hint`}>{hint}</p>
      </div>
      <div className="stepper">
        <button
          type="button"
          aria-label={text.decrease(label)}
          disabled={value <= min}
          onClick={() => commit(value - step)}
        >
          −
        </button>
        <div className="stepper-value">
          <input
            id={id}
            aria-describedby={`${id}-hint`}
            inputMode="numeric"
            value={draft ?? value}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
            onBlur={() => draft !== null && commit(parseInt(draft, 10))}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "ArrowUp") commit(value + step);
              if (e.key === "ArrowDown") commit(value - step);
            }}
          />
          {unit ? <span>{unit}</span> : null}
        </div>
        <button
          type="button"
          aria-label={text.increase(label)}
          disabled={value >= max}
          onClick={() => commit(value + step)}
        >
          +
        </button>
      </div>
    </div>
  );
}
