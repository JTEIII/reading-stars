const ANSWER_MS = 5000;
const STOP_GRACE_MS = 900;
const START_WAIT_MS = 6000;
const LANG = "en-US";

function startWaitMs() {
  const override = typeof window !== "undefined" ? Number(window.__RS_VOICE_HARD_MS) : NaN;
  return Number.isFinite(override) && override > 0 ? override : START_WAIT_MS;
}

let active = null;
let timers = [];
let onDeviceStatus = "unknown";
let onDeviceReady = false;
let refreshPromise = null;

export function recognitionSupported() {
  return typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

function RecognitionCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}

export function onDeviceState() {
  return { status: onDeviceStatus, ready: onDeviceReady };
}

export function refreshOnDeviceSupport() {
  if (!recognitionSupported()) {
    onDeviceStatus = "unavailable";
    onDeviceReady = false;
    return Promise.resolve(onDeviceStatus);
  }
  const Ctor = RecognitionCtor();
  if (!Ctor || typeof Ctor.available !== "function") {
    onDeviceStatus = "unsupported";
    onDeviceReady = false;
    return Promise.resolve(onDeviceStatus);
  }
  if (refreshPromise) return refreshPromise;
  refreshPromise = Promise.resolve()
    .then(() => Ctor.available({ langs: [LANG], processLocally: true }))
    .then((status) => {
      onDeviceStatus = String(status || "unavailable");
      onDeviceReady = onDeviceStatus === "available";
      return onDeviceStatus;
    })
    .catch(() => {
      onDeviceStatus = "unavailable";
      onDeviceReady = false;
      return onDeviceStatus;
    })
    .finally(() => {
      refreshPromise = null;
      if (typeof document !== "undefined") {
        document.documentElement.dataset.speechLocal = onDeviceStatus;
      }
    });
  return refreshPromise;
}

export async function installOnDeviceEnglish() {
  const Ctor = RecognitionCtor();
  if (!Ctor || typeof Ctor.install !== "function") return false;
  try {
    const ok = await Ctor.install({ langs: [LANG], processLocally: true });
    await refreshOnDeviceSupport();
    return Boolean(ok) && onDeviceReady;
  } catch {
    await refreshOnDeviceSupport();
    return false;
  }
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

function applyLocalChoice(recognition) {
  if (!("processLocally" in recognition)) return false;
  try {
    recognition.processLocally = Boolean(onDeviceReady);
    return recognition.processLocally === true;
  } catch {
    return false;
  }
}

export function listenOnce({ isCurrent, onStart, onResult, onDenied, onProblem }) {
  stopListening();
  if (!recognitionSupported()) {
    onProblem?.("unsupported");
    return;
  }
  const recognition = new (RecognitionCtor())();
  recognition.lang = LANG;
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.maxAlternatives = 5;
  const usedLocal = applyLocalChoice(recognition);
  active = recognition;
  let finished = false;
  let started = false;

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
    started = true;
    onStart?.();
    later(() => {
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
    if (error === "not-allowed") {
      finish(onDenied, error);
      return;
    }
    if (error === "service-not-allowed" && usedLocal) {
      finish(onProblem, "language-not-supported");
      return;
    }
    if (error === "service-not-allowed") {
      finish(onDenied, error);
      return;
    }
    finish(onProblem, error);
  };

  recognition.onend = () => {
    if (!finished) finish(onProblem, started ? "no-speech" : "timeout");
  };

  try {
    recognition.start();
  } catch {
    finish(onProblem, "start-failed");
    return;
  }

  later(() => {
    if (!started) forceEnd("timeout");
  }, startWaitMs());
}
