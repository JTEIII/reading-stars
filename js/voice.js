const LISTEN_MS = 5000;

let active = null;
let stopTimer = null;

export function recognitionSupported() {
  return typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

function RecognitionCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}

export function stopListening() {
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (active) {
    try {
      active.onresult = null;
      active.onerror = null;
      active.onend = null;
      active.abort();
    } catch {
      try {
        active.stop();
      } catch {
        /* ignore */
      }
    }
    active = null;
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

export function listenOnce({ onStart, onResult, onDenied, onUnclear }) {
  stopListening();
  if (!recognitionSupported()) {
    onUnclear?.([]);
    return;
  }
  const recognition = new (RecognitionCtor())();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.maxAlternatives = 5;
  active = recognition;
  let finished = false;

  const finish = (fn, value) => {
    if (finished) return;
    finished = true;
    if (stopTimer) {
      clearTimeout(stopTimer);
      stopTimer = null;
    }
    active = null;
    fn?.(value);
  };

  recognition.onstart = () => onStart?.();
  recognition.onresult = (event) => {
    const transcripts = collectTranscripts(event);
    finish(onResult, transcripts);
  };
  recognition.onerror = (event) => {
    const error = event?.error || "";
    if (error === "not-allowed" || error === "service-not-allowed") {
      finish(onDenied, error);
      return;
    }
    finish(onUnclear, []);
  };
  recognition.onend = () => {
    if (!finished) finish(onUnclear, []);
  };

  try {
    recognition.start();
  } catch {
    finish(onUnclear, []);
    return;
  }

  stopTimer = setTimeout(() => {
    try {
      recognition.stop();
    } catch {
      finish(onUnclear, []);
    }
  }, LISTEN_MS);
}
