import { useLayoutEffect, useState } from "react";
import ChristmasScene from "./ChristmasScene.jsx";
import FreeSempoa from "./FreeSempoa.jsx";
import Lesson from "./Lesson.jsx";
import Practice from "./Practice.jsx";
import { LANGUAGES, TEXT, TextContext } from "./i18n.js";
import { EMPTY_PROGRESS } from "./progress.js";
import { loadSettings, packSettings, themeToShow } from "./settings.js";
import usePersistentState from "./usePersistentState.js";
import "./App.css";

export default function App() {
  const [settings, setSettings] = usePersistentState("sempoa.settings", loadSettings, packSettings);
  const [view, setView] = useState("practice");
  // Kept here so they survive switching pages, but never saved.
  const [progress, setProgress] = useState(EMPTY_PROGRESS);
  const [mistakes, setMistakes] = useState([]);
  const { lang } = settings;
  const theme = themeToShow(settings.theme);
  const text = TEXT[lang];
  const otherLang = lang === "en" ? "id" : "en";

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
  }, [theme, lang]);

  const header = (
    <header className="topbar">
      <h1>{text.title}</h1>
      <nav className="tabs" aria-label={text.viewsLabel}>
        {Object.entries(text.views).map(([id, name]) => (
          <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
            {name}
          </button>
        ))}
      </nav>
      <button
        type="button"
        className="text-button language"
        lang={otherLang}
        aria-label={LANGUAGES[otherLang]}
        onClick={() => setSettings((prev) => ({ ...prev, lang: otherLang }))}
      >
        <span className="wide">{LANGUAGES[otherLang]}</span>
        <span className="narrow">{otherLang.toUpperCase()}</span>
      </button>
    </header>
  );

  return (
    <TextContext value={text}>
      {theme === "christmas" ? <ChristmasScene /> : null}
      <div className="page">
        {view === "practice" && (
          <Practice
            header={header}
            settings={settings}
            setSettings={setSettings}
            progress={progress}
            setProgress={setProgress}
            mistakes={mistakes}
            setMistakes={setMistakes}
          />
        )}
        {view === "free" && <FreeSempoa header={header} />}
        {view === "learn" && <Lesson header={header} onFinish={() => setView("practice")} />}
      </div>
    </TextContext>
  );
}
