let unlocked = false;
let muted = false;
let audioCtx = null;

export function setMuted(value) {
  muted = Boolean(value);
  if (muted) stopSpeech();
}

export function isMuted() {
  return muted;
}

export function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
    }
  } catch {
    /* optional */
  }
  try {
    if (window.speechSynthesis) {
      const warm = new SpeechSynthesisUtterance(" ");
      warm.volume = 0;
      window.speechSynthesis.speak(warm);
      window.speechSynthesis.cancel();
    }
  } catch {
    /* speech optional */
  }
}

export function speechAvailable() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeech() {
  try {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
}

function pickVoice() {
  if (!speechAvailable()) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return (
    voices.find((v) => /en(-|_)US/i.test(v.lang) && /samantha|karen|moira|google us english/i.test(v.name)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    voices[0] ||
    null
  );
}

export function speak(text) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    if (muted || !text || !speechAvailable()) {
      finish();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text));
      utter.rate = 0.92;
      utter.pitch = 1.05;
      utter.lang = "en-US";
      const voice = pickVoice();
      if (voice) utter.voice = voice;
      utter.onend = finish;
      utter.onerror = finish;
      window.speechSynthesis.speak(utter);
      const wait = Math.min(4000, 700 + String(text).length * 70);
      setTimeout(finish, wait);
    } catch {
      finish();
    }
  });
}

function tone(freq, duration, type, gainValue, delay = 0) {
  if (muted) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = gainValue;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const start = audioCtx.currentTime + delay;
    osc.start(start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.stop(start + duration + 0.02);
  } catch {
    /* optional */
  }
}

export function sfx(kind) {
  if (kind === "tap") tone(520, 0.08, "sine", 0.04);
  if (kind === "correct") {
    tone(523, 0.12, "triangle", 0.06);
    tone(659, 0.14, "triangle", 0.06, 0.1);
    tone(784, 0.18, "triangle", 0.05, 0.2);
  }
  if (kind === "retry") tone(330, 0.16, "sine", 0.04);
  if (kind === "star") tone(880, 0.12, "sine", 0.05);
  if (kind === "level") {
    tone(392, 0.14, "triangle", 0.06);
    tone(523, 0.14, "triangle", 0.06, 0.12);
    tone(659, 0.16, "triangle", 0.06, 0.24);
    tone(784, 0.22, "triangle", 0.06, 0.36);
  }
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {};
}
