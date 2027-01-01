import { LEVELS, levelById, levelIndex } from "./content.js";

export const SESSION_SIZE = 10;
export const MASTERY_CORRECT = 3;
export const MASTERY_SESSIONS = 2;
export const UNLOCK_RATIO = 0.7;

export function newProfile({ id, name, avatar, startLevelId }) {
  const start = startLevelId || LEVELS[0].id;
  const idx = levelIndex(start);
  return {
    id,
    name,
    avatar,
    createdAt: Date.now(),
    currentLevelId: LEVELS[idx].id,
    unlockedIndex: idx,
    stars: 0,
    stickers: [],
    cards: {},
    sessionCount: 0,
    sessionsCompleted: 0,
    recentMisses: 0,
    recentTries: 0,
    session: null,
    placementDone: false,
    voiceAnswers: false,
    voiceApproved: false,
    micExplained: false,
    micDenied: false,
  };
}

export function cardProgress(profile, cardId) {
  return profile.cards[cardId] || null;
}

export function isMastered(profile, cardId) {
  return Boolean(profile.cards[cardId]?.mastered);
}

export function levelMastery(profile, level) {
  const total = level.cards.length;
  const mastered = level.cards.filter((card) => isMastered(profile, card.id)).length;
  return { mastered, total, ratio: total ? mastered / total : 0 };
}

export function struggling(profile) {
  if (profile.recentTries < 6) return false;
  return profile.recentMisses / profile.recentTries >= 0.4;
}

function ensureCard(profile, cardId) {
  if (!profile.cards[cardId]) {
    profile.cards[cardId] = {
      correct: 0,
      wrong: 0,
      streak: 0,
      sessionsCorrect: 0,
      lastCorrectSession: null,
      interval: 0,
      dueAt: 0,
      mastered: false,
      lastResult: null,
    };
  }
  return profile.cards[cardId];
}

export function recordAnswer(profile, cardId, correct, sessionNumber) {
  const card = ensureCard(profile, cardId);
  profile.recentTries += 1;
  if (correct) {
    card.correct += 1;
    card.streak += 1;
    if (card.lastCorrectSession !== sessionNumber) {
      card.sessionsCorrect += 1;
      card.lastCorrectSession = sessionNumber;
    }
    card.interval = card.interval <= 0 ? 1 : Math.min(8, card.interval * 2);
    card.dueAt = sessionNumber + card.interval;
    card.lastResult = "correct";
    profile.stars += 1;
  } else {
    card.wrong += 1;
    card.streak = 0;
    card.interval = 0;
    card.dueAt = sessionNumber;
    card.mastered = false;
    card.lastResult = "miss";
    profile.recentMisses += 1;
  }
  if (card.correct >= MASTERY_CORRECT && card.sessionsCorrect >= MASTERY_SESSIONS) {
    card.mastered = true;
  }
  if (profile.recentTries > 20) {
    profile.recentTries = Math.round(profile.recentTries * 0.7);
    profile.recentMisses = Math.round(profile.recentMisses * 0.7);
  }
  return card;
}

function activityFor(level, card, index, mode) {
  if (card.kind === "story") return mode === "grownup" ? "grownup-story" : "story-question";
  if (mode === "grownup") return "grownup";
  const types = level.activities.slice();
  let activity = types[index % types.length];
  const text = String(card.text || "");
  if (activity === "word-build" && (!/^[a-z]+$/i.test(text) || text.length > 10)) activity = "hear-pick";
  if (activity === "read-pick-picture" && !card.picture) activity = "hear-pick";
  if (activity === "fill-blank" && !card.fill) activity = "hear-pick";
  if (activity === "begin-sound" && card.kind === "story") activity = "story-question";
  if (activity === "story-question" && card.kind !== "story") activity = types.find((t) => t !== "story-question") || "hear-pick";
  return activity;
}

export function buildSession(profile, mode) {
  const level = levelById(profile.currentLevelId);
  const nextNumber = profile.sessionCount + 1;
  const easeOff = struggling(profile);
  const missed = [];
  const due = [];
  const fresh = [];
  const later = [];

  for (const card of level.cards) {
    const prog = profile.cards[card.id];
    if (!prog) {
      fresh.push(card);
      continue;
    }
    if (prog.lastResult === "miss") {
      missed.push(card);
      continue;
    }
    if (prog.dueAt <= nextNumber && !prog.mastered) {
      due.push(card);
      continue;
    }
    if (prog.mastered && prog.dueAt <= nextNumber) {
      later.push(card);
      continue;
    }
    later.push(card);
  }

  const picked = [];
  const take = (list, limit) => {
    for (const card of list) {
      if (picked.length >= SESSION_SIZE) break;
      if (limit != null && picked.filter((c) => list.includes(c)).length >= limit) break;
      if (!picked.includes(card)) picked.push(card);
    }
  };

  take(missed);
  take(due);
  if (easeOff) take(fresh, 2);
  else take(fresh);
  take(later);
  take(level.cards);

  const queue = picked.slice(0, SESSION_SIZE).map((card, index) => ({
    cardId: card.id,
    activity: activityFor(level, card, index, mode),
    done: false,
    correct: null,
  }));

  return {
    id: `s-${nextNumber}-${Date.now()}`,
    number: nextNumber,
    mode,
    levelId: level.id,
    queue,
    index: 0,
    correctCount: 0,
    missCount: 0,
    startedAt: Date.now(),
    feedback: null,
    built: [],
    flipped: false,
  };
}

export function maybeUnlock(profile) {
  const idx = levelIndex(profile.currentLevelId);
  const level = LEVELS[idx];
  const mastery = levelMastery(profile, level);
  if (mastery.ratio >= UNLOCK_RATIO && idx >= profile.unlockedIndex && idx < LEVELS.length - 1) {
    profile.unlockedIndex = idx + 1;
    return LEVELS[idx + 1];
  }
  if (mastery.ratio >= UNLOCK_RATIO && idx < profile.unlockedIndex && idx === levelIndex(profile.currentLevelId)) {
    return null;
  }
  return null;
}

export function awardStickers(profile) {
  const add = (id) => {
    if (!profile.stickers.includes(id)) profile.stickers.push(id);
  };
  if (profile.sessionsCompleted >= 1) add("first-steps");
  if (profile.stars >= 10) add("ten-stars");
  if (profile.stars >= 40) add("star-collector");
  if (profile.unlockedIndex >= 5) add("sound-scout");
  if (profile.unlockedIndex >= 12) add("word-builder");
  if (profile.unlockedIndex >= 20) add("story-path");
  if (LEVELS.some((level) => level.cards.some((card) => card.kind === "story" && isMastered(profile, card.id)))) {
    add("story-star");
  }
}

export function trickyCards(profile, limit = 8) {
  return Object.entries(profile.cards)
    .filter(([, prog]) => prog.wrong > 0)
    .sort((a, b) => b[1].wrong - a[1].wrong || a[1].correct - b[1].correct)
    .slice(0, limit)
    .map(([cardId, prog]) => ({ cardId, ...prog }));
}

export function findCard(cardId) {
  for (const level of LEVELS) {
    const card = level.cards.find((item) => item.id === cardId);
    if (card) return { card, level };
  }
  return null;
}

export function placementPlan() {
  const picks = [0, 3, 7, 11, 16, 22, 27].filter((i) => i < LEVELS.length);
  return picks.map((i) => {
    const level = LEVELS[i];
    const card = level.cards.find((c) => c.kind !== "story") || level.cards[0];
    return { levelId: level.id, levelIndex: i, card };
  });
}
