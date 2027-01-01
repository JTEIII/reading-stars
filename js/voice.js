const ANSWER_MS = 5000;
const STOP_GRACE_MS = 900;
const HARD_MS = 30000;

function hardMs() {
  const override = typeof window !== "undefined" ? Number(window.__RS_VOICE_HARD_MS) : NaN;
  return Number.isFinite(override) && override > 0 ? override : HARD_MS;
}

let active = null;
let timers = [];

export function recognitionSupported() {
  return typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

function RecognitionCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}

function clearTimers() {
  for (const id of timers) clearTimeout(id);
  timers = [];
}

function later(fn, ms) {
  const id = setTimeout(fn, ms);
  timers.push(id);
  return id;
}

export function stopListening() {
  clearTimers();
  if (!active) return;
  const recognition = active;
  active = null;
  recognition.onresult = null;
  recognition.onerror = null;
  recognition.onend = null;
  recognition.onstart = null;
  try {
    recognition.abort();
  } catch {
    try {
      recognition.stop();
    } catch {
      /* ignore */
    }
  }
}

export function collectTranscripts(event) {
  const out = [];
  const results = event?.results;
  if (!results) return out;
  for (let r = 0; r < results.length; r += 1) {
    const result = results[r];
    const count = result.length || 0;
    for (let i = 0; i < count; i += 1) {
      const piece = result[i]?.transcript;
      if (piece) out.push(piece);
    }
  }
  return out;
}

export function listenOnce({ isCurrent, onStart, onResult, onDenied, onProblem }) {
  stopListening();
  if (!recognitionSupported()) {
    onProblem?.("unsupported");
    return;
  }
  const recognition = new (RecognitionCtor())();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.maxAlternatives = 5;
  if ("processLocally" in recognition) {
    try {
      recognition.processLocally = true;
    } catch {
      /* optional */
    }
  }
  active = recognition;
  let finished = false;
  let answerTimer = null;

  const finish = (fn, value) => {
    if (finished) return;
    finished = true;
    clearTimers();
    if (active === recognition) active = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    recognition.onstart = null;
    try {
      recognition.abort();
    } catch {
      /* ignore */
    }
    if (!isCurrent()) return;
    fn?.(value);
  };

  const forceEnd = (reason) => {
    try {
      recognition.abort();
    } catch {
      /* ignore */
    }
    finish(onProblem, reason);
  };

  recognition.onstart = () => {
    if (!isCurrent() || finished) return;
    onStart?.();
    answerTimer = later(() => {
      try {
        recognition.stop();
      } catch {
        forceEnd("timeout");
        return;
      }
      later(() => forceEnd("timeout"), STOP_GRACE_MS);
    }, ANSWER_MS);
  };

  recognition.onresult = (event) => {
    finish(onResult, collectTranscripts(event));
  };

  recognition.onerror = (event) => {
    const error = event?.error || "unknown";
    if (error === "not-allowed" || error === "service-not-allowed") {
      finish(onDenied, error);
      return;
    }
    finish(onProblem, error);
  };

  recognition.onend = () => {
    if (!finished) finish(onProblem, "no-speech");
  };

  try {
    recognition.start();
  } catch {
    finish(onProblem, "start-failed");
    return;
  }

  later(() => forceEnd("timeout"), hardMs());
}
