import NumberStepper from "./NumberStepper.jsx";
import { useText } from "./i18n.js";
import { clamp, limitsFor } from "./questions.js";
import { FLASH_RANGE, GAP_RANGE, LEVEL_UP_AFTER, THEMES, levelSettings } from "./settings.js";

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
  const text = useText();
  const { mode, allowCarry } = settings;
  const limits = limitsFor(mode, allowCarry);

  return (
    <section className="card">
      <h2>{text.settings}</h2>

      <div className="segments levels" role="group" aria-label={text.levelLabel}>
        {text.levels.map((name, index) => (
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
        label={text.levelUpSetting[0]}
        hint={level < 0 ? text.levelUpSetting[2] : text.levelUpSetting[1](LEVEL_UP_AFTER)}
        checked={settings.levelUp}
        onChange={(levelUp) => onChange({ levelUp })}
      />
      <Switch
        label={text.beadAnswer[0]}
        hint={text.beadAnswer[1]}
        checked={settings.beadAnswer}
        onChange={(beadAnswer) => onChange({ beadAnswer })}
      />
      <Switch
        label={text.autoNext[0]}
        hint={text.autoNext[1]}
        checked={settings.autoNext}
        onChange={(autoNext) => onChange({ autoNext })}
      />

      <details>
        <summary>{text.fineTune}</summary>
        <NumberStepper
          label={text.digits}
          hint={text.range(...limits.digits)}
          value={clamp(settings.digits, limits.digits)}
          min={limits.digits[0]}
          max={limits.digits[1]}
          onChange={(digits) => onChange({ digits })}
        />
        <NumberStepper
          label={text.numbers}
          hint={text.range(...limits.count)}
          value={clamp(settings.count, limits.count)}
          min={limits.count[0]}
          max={limits.count[1]}
          onChange={(count) => onChange({ count })}
        />
        <NumberStepper
          label={text.flash[0]}
          hint={text.flash[1]}
          unit="ms"
          value={settings.flashMs}
          min={FLASH_RANGE[0]}
          max={FLASH_RANGE[1]}
          step={50}
          onChange={(flashMs) => onChange({ flashMs })}
        />
        <NumberStepper
          label={text.gap[0]}
          hint={text.gap[1]}
          unit="ms"
          value={settings.gapMs}
          min={GAP_RANGE[0]}
          max={GAP_RANGE[1]}
          step={50}
          onChange={(gapMs) => onChange({ gapMs })}
        />
        {mode === "addition" ? (
          <Switch
            label={text.carrying[0]}
            hint={text.carrying[1]}
            checked={allowCarry}
            onChange={(value) => onChange({ allowCarry: value })}
          />
        ) : null}
      </details>

      <details>
        <summary>{text.soundAndDisplay}</summary>
        <Switch
          label={text.sounds[0]}
          hint={text.sounds[1]}
          checked={settings.sound}
          onChange={(sound) => onChange({ sound })}
        />
        <Switch
          label={text.readAloud[0]}
          hint={text.readAloud[1]}
          checked={settings.speak}
          onChange={(speak) => onChange({ speak })}
        />
        <div className="setting theme-setting">
          <span className="setting-text">
            {text.theme[0]}
            <small>{text.theme[1]}</small>
          </span>
          <div className="segments levels" role="group" aria-label={text.theme[0]}>
            {THEMES.map((id) => (
              <button key={id} type="button" aria-pressed={settings.theme === id} onClick={() => onChange({ theme: id })}>
                {text.themes[id]}
              </button>
            ))}
          </div>
        </div>
      </details>
    </section>
  );
}
