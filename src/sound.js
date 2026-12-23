let context;

function tone(frequency, startIn, duration, volume) {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return;
  context ??= new Context();
  if (context.state === "suspended") context.resume();

  const start = context.currentTime + startIn;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

export const playCount = () => tone(440, 0, 0.12, 0.12);
export const playTick = () => tone(1100, 0, 0.05, 0.12);

export function playCorrect() {
  tone(523, 0, 0.18, 0.14);
  tone(659, 0.1, 0.18, 0.14);
  tone(784, 0.2, 0.3, 0.14);
}

export function playWrong() {
  tone(262, 0, 0.2, 0.12);
  tone(220, 0.16, 0.3, 0.12);
}

const VOICES = {
  en: { locale: "en-US", words: { "+": "plus", "−": "minus", "×": "times", "÷": "divided by", "-": "minus" } },
  id: { locale: "id-ID", words: { "+": "tambah", "−": "kurang", "×": "kali", "÷": "bagi", "-": "minus" } },
};

export function speak(token, lang) {
  if (!("speechSynthesis" in window)) return;
  const { locale, words } = VOICES[lang];
  const text = token.replace(/[+−×÷-]/g, (sign) => `${words[sign]} `);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = 1.2;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  window.speechSynthesis?.cancel();
}

// Rough time needed to read a token aloud.
export const speechMs = (token) => 500 + token.replace(/\D/g, "").length * 300;
