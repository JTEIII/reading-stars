/** Forgiving speech matching for young readers. */

export const LETTER_ALIASES = {
  a: ["a", "ay", "aye", "eh", "hey"],
  b: ["b", "be", "bee", "bea"],
  c: ["c", "see", "sea", "cee"],
  d: ["d", "dee", "de"],
  e: ["e", "ee"],
  f: ["f", "ef", "eff"],
  g: ["g", "gee", "jee"],
  h: ["h", "aitch", "haitch", "aych"],
  i: ["i", "eye"],
  j: ["j", "jay"],
  k: ["k", "kay"],
  l: ["l", "el", "ell"],
  m: ["m", "em"],
  n: ["n", "en"],
  o: ["o", "oh", "owe"],
  p: ["p", "pee", "pea"],
  q: ["q", "cue", "queue", "kyu"],
  r: ["r", "are", "ar"],
  s: ["s", "es", "ess"],
  t: ["t", "tea", "tee"],
  u: ["u", "you", "yew"],
  v: ["v", "vee"],
  w: ["w", "double you", "double u", "dubya", "dubba you"],
  x: ["x", "ex"],
  y: ["y", "why", "wye"],
  z: ["z", "zee", "zed"],
};

const HOMOPHONES = {
  a: ["a", "ay"],
  be: ["be", "bee"],
  bee: ["bee", "be"],
  to: ["to", "two", "too"],
  two: ["two", "to", "too"],
  too: ["too", "to", "two"],
  see: ["see", "sea"],
  sea: ["sea", "see"],
  i: ["i", "eye"],
  no: ["no", "know"],
  know: ["know", "no"],
  there: ["there", "their", "they're"],
  their: ["their", "there", "they're"],
  where: ["where", "wear"],
  would: ["would", "wood"],
  sun: ["sun", "son"],
  son: ["son", "sun"],
  red: ["red", "read"],
  read: ["read", "reed"],
  blue: ["blue", "blew"],
  ate: ["ate", "eight"],
  eight: ["eight", "ate"],
  one: ["one", "won"],
  for: ["for", "four"],
  four: ["four", "for"],
  right: ["right", "write"],
  write: ["write", "right"],
  here: ["here", "hear"],
  hear: ["hear", "here"],
  our: ["our", "hour"],
  new: ["new", "knew"],
  knew: ["knew", "new"],
  week: ["week", "weak"],
  meet: ["meet", "meat"],
  meat: ["meat", "meet"],
  plain: ["plain", "plane"],
  road: ["road", "rode"],
  rode: ["rode", "road"],
  sail: ["sail", "sale"],
  tail: ["tail", "tale"],
  wait: ["wait", "weight"],
  pair: ["pair", "pear"],
  pear: ["pear", "pair"],
  hi: ["hi", "high"],
  by: ["by", "buy", "bye"],
  buy: ["buy", "by", "bye"],
  so: ["so", "sew"],
  or: ["or", "oar"],
  made: ["made", "maid"],
  mail: ["mail", "male"],
  night: ["night", "knight"],
  hole: ["hole", "whole"],
  whole: ["whole", "hole"],
  piece: ["piece", "peace"],
  peace: ["peace", "piece"],
};

export function normalizeSpeech(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripLeadIn(text) {
  let next = text;
  for (let i = 0; i < 4; i += 1) {
    const stripped = next
      .replace(/^(um+|uh+|er+|ah+)\s+/, "")
      .replace(/^(it's|its|it is|this is|that is|that's|the letter|letter|the word|word)\s+/, "")
      .trim();
    if (stripped === next) break;
    next = stripped;
  }
  return next;
}

export function letterForms(letter) {
  const key = String(letter || "").toLowerCase();
  return LETTER_ALIASES[key] ? LETTER_ALIASES[key].slice() : [key];
}

export function matchesLetter(letter, transcript) {
  const key = String(letter || "").toLowerCase();
  const forms = new Set(letterForms(key));
  const raw = normalizeSpeech(transcript);
  if (!raw) return false;
  const candidates = new Set([raw, stripLeadIn(raw)]);
  for (const candidate of candidates) {
    if (forms.has(candidate)) return true;
  }
  return false;
}

function wordForms(word) {
  const key = normalizeSpeech(word);
  const extra = HOMOPHONES[key] || [];
  return new Set([key, ...extra.map(normalizeSpeech)]);
}

const FILLER_WORDS = new Set(["um", "uh", "er", "ah", "hmm", "mm"]);
const SHORT_WORDS = new Set([
  "a", "i", "the", "to", "of", "in", "on", "at", "is", "am", "an", "and", "my", "me",
  "we", "he", "she", "it", "be", "do", "go", "up", "no", "so", "or", "as", "by",
]);

function speechTokens(text) {
  return stripLeadIn(normalizeSpeech(text))
    .split(" ")
    .map((word) => word.trim())
    .filter((word) => word && !FILLER_WORDS.has(word));
}

function wordsMatch(expected, heard) {
  return wordForms(expected).has(heard);
}

function phraseAligns(targetWords, heardWords, skipsLeft) {
  let i = 0;
  let j = 0;
  let skips = skipsLeft;
  while (i < targetWords.length && j < heardWords.length) {
    if (wordsMatch(targetWords[i], heardWords[j])) {
      i += 1;
      j += 1;
      continue;
    }
    if (skips > 0 && SHORT_WORDS.has(targetWords[i])) {
      skips -= 1;
      i += 1;
      continue;
    }
    return false;
  }
  while (i < targetWords.length && skips > 0 && SHORT_WORDS.has(targetWords[i])) {
    skips -= 1;
    i += 1;
  }
  return i === targetWords.length && j === heardWords.length;
}

function matchesPhrase(cardText, transcript) {
  const targetWords = speechTokens(cardText);
  const heardWords = speechTokens(transcript);
  if (targetWords.length < 2 || heardWords.length === 0) return false;
  if (heardWords.length < targetWords.length - 1) return false;
  if (heardWords.length > targetWords.length) return false;
  return phraseAligns(targetWords, heardWords, 1);
}

export function matchesWord(cardText, transcript) {
  const target = normalizeSpeech(cardText);
  const heard = normalizeSpeech(transcript);
  if (!target || !heard) return false;
  if (heard === target) return true;
  if (!target.includes(" ")) {
    return wordForms(target).has(heard) || wordForms(target).has(stripLeadIn(heard));
  }
  if (matchesPhrase(cardText, transcript)) return true;
  const targetWords = target.split(" ");
  const heardWords = heard.split(" ");
  if (heardWords.length !== targetWords.length) return false;
  return targetWords.every((word, index) => wordForms(word).has(heardWords[index]));
}

export function matchesCard(card, transcript) {
  if (!card) return false;
  if (card.kind === "letter") return matchesLetter(card.text, transcript);
  if (card.kind === "sound") return false;
  if (card.kind === "story") return false;
  return matchesWord(card.text, transcript);
}

export function anyTranscriptMatches(card, transcripts) {
  return (transcripts || []).some((transcript) => matchesCard(card, transcript));
}

export function cardPrompt(card) {
  if (!card) return "What word is this?";
  if (card.kind === "letter") return "What letter is this?";
  if (card.kind === "sound") return "What sound does this letter make?";
  if (card.kind === "story") return "Read the story out loud.";
  const text = String(card.text || "");
  if (/[.?!]/.test(text) || text.trim().includes(" ")) return "Read the card out loud.";
  return "What word is this?";
}

export function voiceSupportedFor(card) {
  return Boolean(card && (card.kind === "letter" || card.kind === "word"));
}
