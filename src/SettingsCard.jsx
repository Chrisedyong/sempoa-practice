import NumberStepper from "./NumberStepper.jsx";
import { clamp, limitsFor } from "./questions.js";
import { FLASH_RANGE, GAP_RANGE, LEVELS, LEVEL_UP_AFTER, levelSettings } from "./settings.js";

const THEMES = [
  ["auto", "Auto"],
  ["light", "Light"],
  ["dark", "Dark"],
];

function Switch({ label, hint, checked, onChange }) {
  return (
    <label className="setting">
      <span className="setting-text">
        {label}
        <small>{hint}</small>
      </span>
      <input type="checkbox" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function SettingsCard({ settings, level, onChange }) {
  const { mode, allowCarry } = settings;
  const limits = limitsFor(mode, allowCarry);
  const rangeHint = ([min, max]) => (min === max ? `Always ${min} in this mode` : `${min} to ${max}`);

  return (
    <section className="card">
      <h2>Settings</h2>

      <div className="segments levels" role="group" aria-label="Level">
        {LEVELS.map(({ name }, index) => (
          <button
            key={name}
            type="button"
            aria-pressed={level === index}
            onClick={() => onChange(levelSettings(index, mode))}
          >
            {name}
          </button>
        ))}
      </div>

      <Switch
        label="Level up"
        hint={level < 0 ? "Pick a level to use this" : `After ${LEVEL_UP_AFTER} correct in a row`}
        checked={settings.levelUp}
        onChange={(levelUp) => onChange({ levelUp })}
      />
      <Switch
        label="Auto-start next round"
        hint="After a correct answer"
        checked={settings.autoNext}
        onChange={(autoNext) => onChange({ autoNext })}
      />

      <details>
        <summary>Fine-tune the level</summary>
        <NumberStepper
          label="Digits"
          hint={rangeHint(limits.digits)}
          value={clamp(settings.digits, limits.digits)}
          min={limits.digits[0]}
          max={limits.digits[1]}
          onChange={(digits) => onChange({ digits })}
        />
        <NumberStepper
          label="Numbers"
          hint={rangeHint(limits.count)}
          value={clamp(settings.count, limits.count)}
          min={limits.count[0]}
          max={limits.count[1]}
          onChange={(count) => onChange({ count })}
        />
        <NumberStepper
          label="Flash"
          hint="Lower is faster"
          unit="ms"
          value={settings.flashMs}
          min={FLASH_RANGE[0]}
          max={FLASH_RANGE[1]}
          step={50}
          onChange={(flashMs) => onChange({ flashMs })}
        />
        <NumberStepper
          label="Gap"
          hint="Pause between"
          unit="ms"
          value={settings.gapMs}
          min={GAP_RANGE[0]}
          max={GAP_RANGE[1]}
          step={50}
          onChange={(gapMs) => onChange({ gapMs })}
        />
        {mode === "addition" ? (
          <Switch
            label="Allow carrying"
            hint="Off allows up to 9 numbers"
            checked={allowCarry}
            onChange={(value) => onChange({ allowCarry: value })}
          />
        ) : null}
      </details>

      <details>
        <summary>Sound and display</summary>
        <Switch
          label="Sounds"
          hint="Ticks and answer chimes"
          checked={settings.sound}
          onChange={(sound) => onChange({ sound })}
        />
        <Switch
          label="Read numbers aloud"
          hint="Slows down fast rounds"
          checked={settings.speak}
          onChange={(speak) => onChange({ speak })}
        />
        <div className="setting">
          <span className="setting-text">Theme</span>
          <div className="segments" role="group" aria-label="Theme">
            {THEMES.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={settings.theme === id} onClick={() => onChange({ theme: id })}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </details>
    </section>
  );
}
