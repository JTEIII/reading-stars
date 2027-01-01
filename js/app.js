import {
  AVATARS,
  LEVELS,
  beginningKey,
  fillChoices,
  levelById,
  levelIndex,
  pictureChoices,
  soundChoices,
  speakText,
  wordChoices,
} from "./content.js";
import * as audio from "./audio.js";
import {
  awardStickers,
  buildSession,
  findCard,
  levelMastery,
  maybeUnlock,
  newProfile,
  placementPlan,
  recordAnswer,
  struggling,
  trickyCards,
} from "./progress.js";
import { isStorageBlocked, loadState, saveState } from "./storage.js";
import { anyTranscriptMatches, cardPrompt, voiceSupportedFor } from "./match.js";
import {
  installOnDeviceEnglish,
  listenOnce,
  onDeviceState,
  recognitionSupported,
  refreshOnDeviceSupport,
  stopListening,
} from "./voice.js";

const root = document.getElementById("app");
const banner = document.getElementById("storage-banner");

let state = null;
let view = { name: "profiles" };
let holdTimer = null;
let recoveredNote = false;
let voiceUi = { status: "idle", heard: "", message: "", misses: 0 };
let voiceToken = 0;
let happyTimer = null;
let autoSpokenKey = "";
let placementSpokenStep = -1;

function uid() {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function activeProfile() {
  return state?.activeProfileId ? state.profiles[state.activeProfileId] : null;
}

async function persist() {
  await saveState(state);
  banner.hidden = !isStorageBlocked();
}

function cancelVoice() {
  voiceToken += 1;
  if (happyTimer) {
    clearTimeout(happyTimer);
    happyTimer = null;
  }
  stopListening();
  audio.stopSpeech();
  voiceUi = { status: "idle", heard: "", message: "", misses: voiceUi.misses || 0 };
}

function setView(next) {
  cancelVoice();
  voiceUi.misses = 0;
  autoSpokenKey = "";
  placementSpokenStep = -1;
  view = next;
  render();
}

function playSpeakKey(profile) {
  const session = profile?.session;
  const item = session ? currentQueueItem(profile) : null;
  if (!session || !item || session.feedback) return "";
  return `${session.id || session.number}:${session.index}:${item.cardId}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function pictureHtml(picture, cls = "pic") {
  if (!picture) return "";
  if (/^[a-z]{1,2}$/i.test(picture)) {
    return `<span class="${cls} letter-pic">${escapeHtml(picture)}</span>`;
  }
  return `<span class="${cls}" aria-hidden="true">${picture}</span>`;
}

function footer() {
  return `<footer class="footer">Reading Stars · v1.3</footer>`;
}

function topbar(profile, extra = "") {
  const muted = state.settings.muted;
  return `
    <header class="topbar">
      <button class="icon-btn" data-action="home" data-testid="home" aria-label="Home">🏠</button>
      <div class="who">${profile ? `${profile.avatar} ${escapeHtml(profile.name)}` : "Reading Stars"}</div>
      <div class="top-actions">
        ${extra}
        <button class="icon-btn" data-action="mute" aria-label="${muted ? "Unmute" : "Mute"}" data-testid="mute-toggle">${muted ? "🔇" : "🔊"}</button>
        <button class="icon-btn hold-btn" data-action="hold-grownup" data-testid="grownup-hold" aria-label="Grown-up corner, press and hold">🔒</button>
      </div>
    </header>
    <div class="hold-hint">Grown-ups: press and hold the lock</div>
  `;
}

function renderProfiles() {
  const profiles = Object.values(state.profiles);
  return `
    <section class="screen" data-testid="screen-profiles">
      <div class="hero">
        <div class="hero-star">⭐</div>
        <h1>Reading Stars</h1>
        <p>A little reading practice, one bright card at a time.</p>
      </div>
      <div class="profile-grid">
        ${profiles
          .map(
            (profile) => `
          <button class="profile-card" data-action="open-profile" data-id="${profile.id}" data-testid="profile-${escapeHtml(profile.name)}">
            <span class="avatar">${profile.avatar}</span>
            <strong>${escapeHtml(profile.name)}</strong>
            <span>${profile.session ? "Keep playing" : "Ready to read"}</span>
          </button>`
          )
          .join("")}
        <button class="profile-card add" data-action="new-profile" data-testid="new-profile">
          <span class="avatar">➕</span>
          <strong>New reader</strong>
          <span>Add a child</span>
        </button>
      </div>
      ${footer()}
    </section>
  `;
}

function renderCreate() {
  const draft = view.draft || { name: "", avatar: AVATARS[0] };
  return `
    <section class="screen" data-testid="screen-create">
      ${topbar(null)}
      <h2>New reader</h2>
      <label class="field">Name
        <input id="profile-name" data-testid="profile-name" maxlength="16" value="${escapeHtml(draft.name)}" placeholder="Name" />
      </label>
      <div class="avatar-grid">
        ${AVATARS.map(
          (avatar) => `
          <button class="avatar-pick ${draft.avatar === avatar ? "on" : ""}" data-action="pick-avatar" data-avatar="${avatar}" data-testid="avatar-${avatar}">${avatar}</button>`
        ).join("")}
      </div>
      <button class="primary" data-action="save-profile" data-testid="save-profile">Next</button>
      ${footer()}
    </section>
  `;
}

function renderStartChoice() {
  const profile = activeProfile();
  return `
    <section class="screen" data-testid="screen-start">
      ${topbar(profile)}
      <h2>Where should ${escapeHtml(profile.name)} start?</h2>
      <p class="lede">A grown-up can pick a level, or try a short friendly check.</p>
      <button class="primary" data-action="goto-placement" data-testid="start-placement">Try a short check</button>
      <button class="secondary" data-action="goto-level-pick" data-testid="start-pick-level">Grown-up picks a level</button>
      ${footer()}
    </section>
  `;
}

function renderLevelPick(mode) {
  const profile = activeProfile();
  return `
    <section class="screen" data-testid="screen-level-pick">
      ${topbar(profile)}
      <h2>Pick a starting level</h2>
      <div class="level-list">
        ${LEVELS.map(
          (level, index) => `
          <button class="level-row" data-action="choose-level" data-index="${index}" data-mode="${mode}" data-testid="pick-${level.id}">
            <strong>${index + 1}. ${escapeHtml(level.title)}</strong>
            <span>${escapeHtml(level.blurb)}</span>
          </button>`
        ).join("")}
      </div>
      ${footer()}
    </section>
  `;
}

function renderPlacement() {
  const plan = placementPlan();
  const step = view.step || 0;
  const item = plan[step];
  const card = item.card;
  return `
    <section class="screen" data-testid="screen-placement">
      ${topbar(activeProfile())}
      <p class="kicker">Friendly check · ${step + 1} of ${plan.length}</p>
      <h2 data-testid="placement-prompt">${escapeHtml(placementPrompt(card))}</h2>
      <button class="flashcard" data-action="speak-card" data-speak="${escapeHtml(speakText(card))}">
        <span class="card-text">${escapeHtml(card.kind === "story" ? card.story.lines[0] : card.text)}</span>
        <span class="tap-hear">Tap to hear</span>
      </button>
      <div class="row">
        <button class="primary" data-action="place-yes" data-testid="place-yes">I read it</button>
        <button class="secondary" data-action="place-no" data-testid="place-no">Not yet</button>
      </div>
      ${footer()}
    </section>
  `;
}

function renderPath() {
  const profile = activeProfile();
  const current = levelIndex(profile.currentLevelId);
  return `
    <section class="screen" data-testid="screen-path">
      ${topbar(profile, `<span class="star-pill" data-testid="star-count">⭐ ${profile.stars}</span>`)}
      <div class="path-head">
        <h2>Hello, ${escapeHtml(profile.name)}</h2>
        <p>${escapeHtml(levelById(profile.currentLevelId).title)}</p>
      </div>
      ${
        profile.session
          ? `<button class="primary resume" data-action="resume-session" data-testid="resume-session">Keep playing</button>`
          : ""
      }
      <div class="mode-row">
        <button class="mode-btn" data-action="start-session" data-mode="grownup" data-testid="mode-grownup">With a grown-up</button>
        <button class="mode-btn alt" data-action="start-session" data-mode="solo" data-testid="mode-solo">On my own</button>
      </div>
      ${struggling(profile) ? `<p class="ease-note">Let’s review some cards we already know.</p>` : ""}
      <ol class="path" data-testid="level-path">
        ${LEVELS.map((level, index) => {
          const locked = index > profile.unlockedIndex;
          const mastery = levelMastery(profile, level);
          const here = index === current;
          return `
            <li class="path-node ${locked ? "locked" : ""} ${here ? "here" : ""} ${mastery.ratio >= 0.7 ? "done" : ""}">
              <button data-action="select-level" data-index="${index}" data-testid="path-${level.id}" ${locked ? "disabled" : ""}>
                <span class="node-star">${locked ? "🔒" : mastery.ratio >= 0.7 ? "⭐" : "☆"}</span>
                <span class="node-title">${index + 1}. ${escapeHtml(level.title)}</span>
                <span class="node-meta">${mastery.mastered}/${mastery.total} mastered</span>
              </button>
            </li>`;
        }).join("")}
      </ol>
      <div class="sticker-row" data-testid="sticker-row">
        ${(profile.stickers.length ? profile.stickers : ["keep-going"]).map((id) => `<span class="sticker">${stickerLabel(id)}</span>`).join("")}
      </div>
      ${footer()}
    </section>
  `;
}

function stickerLabel(id) {
  return (
    {
      "first-steps": "🌱 First steps",
      "ten-stars": "⭐ Ten stars",
      "star-collector": "🌟 Star collector",
      "sound-scout": "🔤 Sound scout",
      "word-builder": "🧱 Word builder",
      "story-path": "📚 Story path",
      "story-star": "📖 Story star",
      "keep-going": "💛 Keep going",
    }[id] || id
  );
}

function currentQueueItem(profile) {
  return profile.session?.queue[profile.session.index] || null;
}

function renderPlay() {
  const profile = activeProfile();
  const session = profile.session;
  if (!session) return renderPath();
  if (session.feedback) return renderFeedback(profile);
  const item = currentQueueItem(profile);
  const found = findCard(item.cardId);
  const card = found.card;
  const level = found.level;
  const n = session.index + 1;
  const total = session.queue.length;
  return `
    <section class="screen play" data-testid="screen-play" data-activity="${item.activity}" data-card-id="${card.id}">
      ${topbar(profile, `<span class="star-pill">${n}/${total}</span>`)}
      <div class="progress-track"><div class="progress-fill" style="width:${(session.index / total) * 100}%"></div></div>
      ${playBody(profile, session, item, card, level)}
      ${footer()}
    </section>
  `;
}

function instruction(activity, card) {
  const early = ["letter", "sound"].includes(card.kind) || levelIndex(activeProfile().currentLevelId) <= 6;
  const hearText = card.kind === "letter" ? "Listen, then tap the letter you hear." : "Listen, then tap the word.";
  const pictureText = card.kind === "letter" ? "Read the letter, then tap the picture." : "Read the word, then tap the picture.";
  const map = {
    grownup: {
      text: card.kind === "letter" ? "What letter is this?" : cardPrompt(card),
      icon: card.kind === "letter" ? "🔤" : "🗣️",
      speak: card.kind === "letter" ? "What letter is this?" : cardPrompt(card),
    },
    "grownup-story": { text: "Read the story out loud.", icon: "📖", speak: "Read the story out loud." },
    "hear-pick": { text: hearText, icon: "👂", speak: hearText },
    "read-pick-picture": { text: pictureText, icon: "🖼️", speak: pictureText },
    "begin-sound": { text: "What sound does it start with?", icon: "🔤", speak: "What sound does it start with?" },
    "word-build": { text: "Make the word with the letters.", icon: "🧱", speak: "Make the word with the letters." },
    "fill-blank": { text: "Tap the missing word.", icon: "✏️", speak: "Tap the missing word." },
    "story-question": { text: "Read the story, then answer.", icon: "📚", speak: "Read the story, then answer the question." },
  };
  const info = map[activity] || map["hear-pick"];
  return { ...info, early, speakAloud: early || activity === "hear-pick" || activity === "grownup" || activity === "grownup-story" };
}

function placementPrompt(card) {
  if (!card) return "What word is this?";
  if (card.kind === "letter") return "What letter is this?";
  if (card.kind === "sound") return "What sound does this letter make?";
  const text = String(card.text || "");
  if (/[.?!]/.test(text) || text.trim().includes(" ")) return "Read this out loud.";
  return "What word is this?";
}

function voiceAllowed(profile, card, activity) {
  const namingCard = activity === "grownup" || activity === "read-pick-picture";
  return Boolean(
    profile &&
      recognitionSupported() &&
      profile.voiceApproved &&
      profile.voiceAnswers &&
      !profile.micDenied &&
      namingCard &&
      voiceSupportedFor(card)
  );
}

function voicePanel(profile, card, activity) {
  if (voiceUi.status === "listening") {
    return `<div class="voice-panel listening" data-testid="listening"><span class="mic-pulse">🎤</span><p>Listening…</p></div>`;
  }
  if (voiceUi.status === "right") {
    return `<div class="voice-panel happy" data-testid="heard-right"><span>⭐</span><p>Heard it right!</p></div>`;
  }
  if (voiceUi.status === "denied" || (profile?.micDenied && profile?.voiceApproved)) {
    return `
      <div class="voice-panel" data-testid="mic-denied">
        <p>The microphone is off. You can still tap your answer.</p>
        <p>A grown-up can allow the microphone in the browser settings, then turn voice answers on again.</p>
      </div>`;
  }
  if (voiceUi.status === "retry" || voiceUi.status === "problem") {
    const hint = voiceUi.misses >= 2 ? `<p data-testid="tap-hint">You can tap your answer instead.</p>` : "";
    return `
      <div class="voice-panel" data-testid="try-again-panel">
        <p>${escapeHtml(voiceUi.message || "Please try again, or tap your answer.")}</p>
        ${hint}
        ${voiceAllowed(profile, card, activity) ? `<button class="secondary" data-action="voice-retry" data-testid="try-again">Try again</button>` : ""}
      </div>`;
  }
  if (!voiceAllowed(profile, card, activity)) return "";
  return `<button class="mic-btn" data-action="voice-start" data-testid="mic-button" aria-label="Say the answer">🎤 Say it</button>`;
}

function playBody(profile, session, item, card, level) {
  const info = instruction(item.activity, card);
  const head = `
    <div class="prompt" data-testid="instruction">
      <span class="prompt-icon">${info.icon}</span>
      <p>${escapeHtml(info.text)}</p>
    </div>
  `;
  if (item.activity === "grownup" || item.activity === "grownup-story") {
    const flipped = session.flipped;
    return `
      ${head}
      <button class="flashcard ${flipped ? "flipped" : ""}" data-action="flip-card" data-testid="grownup-card">
        ${
          card.kind === "story"
            ? `<span class="story-lines">${card.story.lines.map((line) => `<span>${escapeHtml(line)}</span>`).join("")}</span>`
            : `<span class="card-text" data-testid="card-text">${escapeHtml(card.kind === "sound" ? card.cue : card.text)}</span>`
        }
        ${flipped ? `${pictureHtml(card.picture, "pic big")}<span class="hint">${escapeHtml(speakText(card))}</span>` : `<span class="tap-hear">Tap to flip or hear a hint</span>`}
      </button>
      <div class="row">
        <button class="secondary" data-action="flip-card" data-testid="flip-card">Flip</button>
        <button class="secondary" data-action="speak-current" data-testid="hear-card">Hear</button>
      </div>
      ${voicePanel(profile, card, item.activity)}
      <div class="row">
        <button class="primary" data-action="mark" data-correct="1" data-testid="got-it">Got it</button>
        <button class="secondary" data-action="mark" data-correct="0" data-testid="not-yet">Not yet</button>
      </div>
    `;
  }
  if (item.activity === "hear-pick") {
    const choices = wordChoices(card, level);
    return `
      ${head}
      <button class="hear-big" data-action="speak-current" data-testid="hear-card">🔊 Hear it</button>
      <div class="choice-grid">
        ${choices
          .map(
            (choice, i) => `
          <button class="choice" data-action="answer" data-value="${escapeHtml(choice)}" data-testid="choice-${i}">${escapeHtml(choice)}</button>`
          )
          .join("")}
      </div>
    `;
  }
  if (item.activity === "read-pick-picture") {
    const choices = pictureChoices(card, level);
    return `
      ${head}
      <button class="flashcard" data-action="speak-current" data-testid="solo-card">
        <span class="card-text" data-testid="card-text">${escapeHtml(card.kind === "sound" ? card.cue : card.text)}</span>
      </button>
      ${voicePanel(profile, card, item.activity)}
      <div class="choice-grid pics">
        ${choices
          .map(
            (choice, i) => `
          <button class="choice pic-choice" data-action="answer" data-value="${escapeHtml(choice)}" data-testid="choice-${i}">${pictureHtml(choice, "pic")}</button>`
          )
          .join("")}
      </div>
    `;
  }
  if (item.activity === "begin-sound") {
    const choices = soundChoices(card, level);
    return `
      ${head}
      <button class="flashcard" data-action="speak-current" data-testid="solo-card">
        ${pictureHtml(card.picture, "pic big")}
        <span class="tap-hear">Tap to hear</span>
      </button>
      <div class="choice-grid">
        ${choices
          .map(
            (choice, i) => `
          <button class="choice" data-action="answer" data-value="${escapeHtml(choice)}" data-testid="choice-${i}">${escapeHtml(choice)}</button>`
          )
          .join("")}
      </div>
    `;
  }
  if (item.activity === "word-build") {
    const letters = session.built || [];
    const tiles = session.tiles || [];
    return `
      ${head}
      <button class="flashcard compact" data-action="speak-current" data-testid="word-build-card">
        ${pictureHtml(card.picture, "pic big")}
        <span class="tap-hear">Tap to hear the word</span>
      </button>
      <div class="slots" data-testid="word-slots">${letters.map((ch, i) => `<button class="slot" data-action="unslot" data-index="${i}">${escapeHtml(ch)}</button>`).join("") || "<span class='slot empty'>?</span>"}</div>
      <div class="tiles" data-testid="letter-tiles">
        ${tiles
          .map(
            (tile, i) => `
          <button class="tile" data-action="slot" data-index="${i}" data-testid="tile-${i}" ${tile.used ? "disabled" : ""}>${escapeHtml(tile.ch)}</button>`
          )
          .join("")}
      </div>
      <button class="primary" data-action="check-build" data-testid="check-build">Check</button>
    `;
  }
  if (item.activity === "fill-blank") {
    const choices = fillChoices(card, level);
    return `
      ${head}
      <button class="flashcard" data-action="speak-current" data-testid="solo-card">
        <span class="card-text" data-testid="card-text">${escapeHtml(card.fill.prompt)}</span>
      </button>
      <div class="choice-grid">
        ${choices
          .map(
            (choice, i) => `
          <button class="choice" data-action="answer" data-value="${escapeHtml(choice)}" data-testid="choice-${i}">${escapeHtml(choice)}</button>`
          )
          .join("")}
      </div>
    `;
  }
  if (item.activity === "story-question") {
    return `
      ${head}
      <article class="story-card" data-testid="story-card">
        <h2>${escapeHtml(card.story.title)}</h2>
        ${card.story.lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
        <button class="secondary" data-action="speak-current" data-testid="hear-card">Hear the story</button>
        <p class="question" data-testid="story-question">${escapeHtml(card.story.question)}</p>
        <div class="choice-grid">
          ${card.story.choices
            .map(
              (choice, i) => `
            <button class="choice" data-action="answer" data-value="${escapeHtml(choice)}" data-testid="choice-${i}">${escapeHtml(choice)}</button>`
            )
            .join("")}
        </div>
      </article>
    `;
  }
  return head;
}

function renderFeedback(profile) {
  const session = profile.session;
  const fb = session.feedback;
  return `
    <section class="screen" data-testid="screen-feedback">
      ${topbar(profile)}
      <div class="feedback ${fb.correct ? "good" : "gentle"}">
        <div class="hero-star">${fb.correct ? "⭐" : "💛"}</div>
        <h2>${fb.correct ? "Yes!" : "Almost!"}</h2>
        <p>${escapeHtml(fb.message)}</p>
        ${pictureHtml(fb.picture, "pic big")}
      </div>
      <button class="primary" data-action="next-card" data-testid="next-card">Next</button>
      ${footer()}
    </section>
  `;
}

function renderSessionDone() {
  const profile = activeProfile();
  const summary = view.summary || { stars: 0, unlocked: null };
  return `
    <section class="screen" data-testid="screen-session-done">
      ${topbar(profile)}
      <div class="feedback good">
        <div class="hero-star">🌟</div>
        <h2>Session stars!</h2>
        <p>You earned ${summary.stars} stars this time.</p>
      </div>
      <button class="primary" data-action="after-session" data-testid="after-session">See the path</button>
      ${footer()}
    </section>
  `;
}

function renderLevelUp() {
  const level = view.level;
  return `
    <section class="screen celebrate" data-testid="screen-level-up">
      <div class="burst">🎉</div>
      <h1>Level up!</h1>
      <p>${escapeHtml(level?.title || "New level")}</p>
      <button class="primary" data-action="after-level-up" data-testid="level-up-continue">Yay!</button>
      ${footer()}
    </section>
  `;
}

function renderGrownup() {
  const profiles = Object.values(state.profiles);
  const selected = state.profiles[view.profileId] || profiles[0];
  return `
    <section class="screen" data-testid="screen-grownup">
      ${topbar(selected)}
      <h2>Grown-up corner</h2>
      <div class="chip-row">
        ${profiles
          .map(
            (profile) => `
          <button class="chip ${selected?.id === profile.id ? "on" : ""}" data-action="grownup-pick" data-id="${profile.id}">${profile.avatar} ${escapeHtml(profile.name)}</button>`
          )
          .join("")}
      </div>
      ${
        selected
          ? `
        <div class="panel" data-testid="grownup-progress">
          <p><strong>${escapeHtml(selected.name)}</strong> · ${escapeHtml(levelById(selected.currentLevelId).title)}</p>
          <p>Stars: ${selected.stars} · Sessions: ${selected.sessionsCompleted}</p>
          <p>Mastered cards: ${Object.values(selected.cards).filter((c) => c.mastered).length}</p>
          <h3>Tricky cards</h3>
          <ul class="tricky" data-testid="tricky-cards">
            ${
              trickyCards(selected)
                .map((item) => {
                  const found = findCard(item.cardId);
                  return `<li>${escapeHtml(found?.card.text || item.cardId)} · missed ${item.wrong}</li>`;
                })
                .join("") || "<li>No tricky cards yet.</li>"
            }
          </ul>
          <label class="field">Change level
            <select data-action="change-level" data-testid="change-level">
              ${LEVELS.map(
                (level, index) =>
                  `<option value="${index}" ${level.id === selected.currentLevelId ? "selected" : ""}>${index + 1}. ${escapeHtml(level.title)}</option>`
              ).join("")}
            </select>
          </label>
          ${
            recognitionSupported()
              ? `<div class="voice-consent" data-testid="voice-consent">
                  ${
                    selected.voiceApproved && selected.voiceAnswers && !selected.micDenied
                      ? `<p data-testid="voice-on-status">Voice answers are on for ${escapeHtml(selected.name)}</p>
                         <button class="secondary" data-action="voice-off" data-testid="voice-off">Turn off voice answers</button>`
                      : `<p>Voice answers are off until a grown-up turns them on for this child.</p>
                         <p class="voice-note">The browser's speech recognition may send what it hears to Apple or Google so it can turn speech into words. Nothing listens until you approve this.</p>
                         <button class="primary" data-action="voice-approve" data-testid="voice-approve">Approve and turn on voice answers</button>`
                  }
                  ${
                    onDeviceState().status === "downloadable" || onDeviceState().status === "downloading"
                      ? `<p class="voice-note">English speech can also be downloaded so listening stays on this device. Voice answers still work without that download.</p>
                         <button class="secondary" data-action="install-speech" data-testid="install-speech">Download English speech</button>`
                      : ""
                  }
                  ${selected.micDenied ? `<p class="voice-note" data-testid="mic-denied-note">The microphone was blocked. Taps still work. Allow the microphone in the browser settings, then approve voice answers again.</p>` : ""}
                </div>`
              : ""
          }
          <button class="secondary" data-action="reset-profile" data-id="${selected.id}" data-testid="reset-profile">Reset progress</button>
          <button class="danger" data-action="delete-profile" data-id="${selected.id}" data-testid="delete-profile">Delete profile</button>
        </div>`
          : "<p>No readers yet.</p>"
      }
      <button class="primary" data-action="close-grownup" data-testid="close-grownup">Back</button>
      ${footer()}
    </section>
  `;
}

function renderConfirm() {
  return `
    <section class="screen" data-testid="screen-confirm">
      ${topbar(activeProfile())}
      <div class="panel">
        <h2>${escapeHtml(view.title)}</h2>
        <p>${escapeHtml(view.message)}</p>
        <button class="danger" data-action="confirm-yes" data-testid="confirm-yes">Yes, continue</button>
        <button class="secondary" data-action="confirm-no" data-testid="confirm-no">Cancel</button>
      </div>
      ${footer()}
    </section>
  `;
}

function render() {
  if (!state) {
    root.innerHTML = `<section class="screen"><p>Loading Reading Stars…</p>${footer()}</section>`;
    return;
  }
  banner.hidden = !isStorageBlocked();
  const name = view.name;
  if (name === "profiles") root.innerHTML = renderProfiles();
  else if (name === "create") root.innerHTML = renderCreate();
  else if (name === "start") root.innerHTML = renderStartChoice();
  else if (name === "level-pick") root.innerHTML = renderLevelPick(view.mode || "start");
  else if (name === "placement") root.innerHTML = renderPlacement();
  else if (name === "path") root.innerHTML = renderPath();
  else if (name === "play") root.innerHTML = renderPlay();
  else if (name === "session-done") root.innerHTML = renderSessionDone();
  else if (name === "level-up") root.innerHTML = renderLevelUp();
  else if (name === "grownup") root.innerHTML = renderGrownup();
  else if (name === "confirm") root.innerHTML = renderConfirm();
  else root.innerHTML = renderProfiles();

  if (recoveredNote) {
    const note = document.createElement("p");
    note.className = "recover-note";
    note.textContent = "We found a saved game and kept it safe.";
    root.prepend(note);
  }

  const profile = activeProfile();
  if (view.name === "play" && profile?.session && !profile.session.feedback && voiceUi.status === "idle") {
    const key = playSpeakKey(profile);
    if (key && key !== autoSpokenKey) {
      autoSpokenKey = key;
      const item = currentQueueItem(profile);
      const found = findCard(item.cardId);
      const info = instruction(item.activity, found.card);
      if (info.speakAloud) {
        audio.speak(item.activity === "hear-pick" ? speakText(found.card) : info.speak);
      }
    }
  }
  if (view.name === "placement") {
    const step = view.step || 0;
    if (step !== placementSpokenStep) {
      placementSpokenStep = step;
      const plan = placementPlan();
      audio.speak(placementPrompt(plan[step].card));
    }
  }
}

function prepareWordBuild(profile) {
  const session = profile.session;
  const item = currentQueueItem(profile);
  if (!item || item.activity !== "word-build") return;
  if (session.tiles && session.tiles.length) return;
  const card = findCard(item.cardId).card;
  const letters = card.text.toLowerCase().replace(/[^a-z]/g, "").split("");
  const extras = "abcdefghijklmnopqrstuvwxyz".split("").filter((ch) => !letters.includes(ch));
  const pool = letters.concat(extras.slice(0, Math.max(0, 2)));
  session.tiles = pool
    .map((ch, i) => ({ ch, i, used: false }))
    .sort((a, b) => (a.ch + a.i).localeCompare(b.ch + b.i) || a.i - b.i);
  // stable shuffle
  session.tiles = session.tiles
    .map((tile, idx) => ({ tile, key: (tile.ch.charCodeAt(0) * 17 + idx * 13) % 97 }))
    .sort((a, b) => a.key - b.key)
    .map((row) => row.tile);
  session.built = [];
}

async function startSession(mode) {
  const profile = activeProfile();
  if (profile.session) {
    setView({ name: "play" });
    return;
  }
  const session = buildSession(profile, mode);
  profile.sessionCount = session.number;
  profile.session = session;
  prepareWordBuild(profile);
  await persist();
  setView({ name: "play" });
}

function expectedAnswer(item, card) {
  if (item.activity === "begin-sound") return beginningKey(card);
  if (item.activity === "read-pick-picture") return card.picture;
  if (item.activity === "fill-blank") return card.fill.answer;
  if (item.activity === "story-question") return card.story.answer;
  if (item.activity === "word-build") return card.text.toLowerCase().replace(/[^a-z]/g, "");
  return card.text;
}

function problemMessage(code) {
  if (code === "network") return "The speech helper needs the internet. You can tap your answer.";
  if (code === "audio-capture") return "I couldn't use the microphone. You can tap your answer.";
  if (code === "language-not-supported") return "This speech helper can't listen in English here. You can tap your answer.";
  if (code === "timeout") return "Listening stopped. Try again, or tap your answer.";
  if (code === "no-speech") return "I didn't hear anything. Try again, or tap your answer.";
  if (code === "aborted") return "Listening stopped. Try again, or tap your answer.";
  return "The speech helper had a problem. You can tap your answer.";
}

function startListeningFromGesture() {
  const profile = activeProfile();
  const session = profile?.session;
  if (!session || session.feedback || view.name !== "play") return;
  const item = currentQueueItem(profile);
  const card = findCard(item.cardId).card;
  if (!voiceAllowed(profile, card, item.activity)) return;
  audio.stopSpeech();
  const token = ++voiceToken;
  const misses = voiceUi.misses || 0;
  voiceUi = { status: "listening", heard: "", message: "", misses };
  listenOnce({
    isCurrent: () => token === voiceToken && view.name === "play" && activeProfile()?.session === session && !session.feedback,
    onStart: () => {
      if (token !== voiceToken) return;
      voiceUi.status = "listening";
      render();
    },
    onResult: (transcripts) => {
      if (token !== voiceToken) return;
      const heard = transcripts[0] || "";
      if (anyTranscriptMatches(card, transcripts)) {
        voiceUi = { status: "right", heard, message: "", misses };
        render();
        happyTimer = setTimeout(() => {
          happyTimer = null;
          if (token !== voiceToken) return;
          if (activeProfile()?.session === session && !session.feedback) finishAnswer(true);
        }, 700);
      } else {
        voiceUi = {
          status: "retry",
          heard,
          message: heard ? `I heard “${heard}”. Try again, or tap your answer.` : "Please try again, or tap your answer.",
          misses: misses + 1,
        };
        render();
      }
    },
    onDenied: async () => {
      if (token !== voiceToken) return;
      profile.micDenied = true;
      voiceUi = { status: "denied", heard: "", message: "", misses };
      await persist();
      render();
    },
    onProblem: (code) => {
      if (token !== voiceToken) return;
      voiceUi = { status: "problem", heard: "", message: problemMessage(code), misses: misses + (code === "no-speech" ? 1 : 0) };
      render();
    },
  });
  render();
}

async function finishAnswer(correct) {
  cancelVoice();
  voiceUi.misses = 0;
  const profile = activeProfile();
  const session = profile.session;
  const item = session.queue[session.index];
  const card = findCard(item.cardId).card;
  item.done = true;
  item.correct = correct;
  recordAnswer(profile, card.id, correct, session.number);
  if (correct) {
    session.correctCount += 1;
    audio.sfx("correct");
  } else {
    session.missCount += 1;
    audio.sfx("retry");
  }
  session.feedback = {
    correct,
    picture: card.picture,
    message: correct ? "You got a star!" : `The answer is ${expectedAnswer(item, card)}.`,
  };
  session.flipped = false;
  await persist();
  render();
}

async function nextCard() {
  cancelVoice();
  voiceUi.misses = 0;
  const profile = activeProfile();
  const session = profile.session;
  session.feedback = null;
  session.index += 1;
  session.built = [];
  session.tiles = null;
  if (session.index >= session.queue.length) {
    profile.sessionsCompleted += 1;
    profile.stars += 2;
    awardStickers(profile);
    const unlocked = maybeUnlock(profile);
    if (unlocked) {
      profile.currentLevelId = unlocked.id;
      awardStickers(profile);
    }
    const summary = { stars: session.correctCount + 2, unlocked };
    profile.session = null;
    await persist();
    if (unlocked) {
      audio.sfx("level");
      audio.speak("Level up!");
      setView({ name: "level-up", level: unlocked, summary });
    } else {
      audio.sfx("star");
      setView({ name: "session-done", summary });
    }
    return;
  }
  prepareWordBuild(profile);
  await persist();
  render();
}

async function onAction(action, el) {
  audio.unlockAudio();
  const profile = activeProfile();
  if (action === "voice-start" || action === "voice-retry") {
    startListeningFromGesture();
    return;
  }
  if (action === "voice-approve") {
    const target = state.profiles[view.profileId] || profile;
    target.voiceApproved = true;
    target.voiceAnswers = true;
    target.micDenied = false;
    await persist();
    await refreshOnDeviceSupport();
    render();
    return;
  }
  if (action === "install-speech") {
    await installOnDeviceEnglish();
    render();
    return;
  }
  if (action === "voice-off") {
    const target = state.profiles[view.profileId] || profile;
    target.voiceAnswers = false;
    await persist();
    render();
    return;
  }
  if (action === "toggle-voice") return;
  if (action === "home") {
    setView({ name: "profiles" });
    return;
  }
  if (action === "mute") {
    state.settings.muted = !state.settings.muted;
    audio.setMuted(state.settings.muted);
    await persist();
    render();
    return;
  }
  if (action === "new-profile") {
    setView({ name: "create", draft: { name: "", avatar: AVATARS[0] } });
    return;
  }
  if (action === "pick-avatar") {
    view.draft.avatar = el.dataset.avatar;
    const input = document.getElementById("profile-name");
    if (input) view.draft.name = input.value;
    render();
    return;
  }
  if (action === "save-profile") {
    const input = document.getElementById("profile-name");
    const name = (input?.value || "").trim() || "Reader";
    const profile = newProfile({ id: uid(), name, avatar: view.draft.avatar });
    state.profiles[profile.id] = profile;
    state.activeProfileId = profile.id;
    await persist();
    setView({ name: "start" });
    return;
  }
  if (action === "open-profile") {
    state.activeProfileId = el.dataset.id;
    await persist();
    const opened = activeProfile();
    if (!opened.placementDone) setView({ name: "start" });
    else setView({ name: "path" });
    return;
  }
  if (action === "goto-placement") {
    setView({ name: "placement", step: 0, highest: 0 });
    return;
  }
  if (action === "goto-level-pick") {
    setView({ name: "level-pick", mode: "start" });
    return;
  }
  if (action === "place-yes" || action === "place-no") {
    const plan = placementPlan();
    const step = view.step || 0;
    let highest = view.highest || 0;
    if (action === "place-yes") highest = plan[step].levelIndex;
    const next = step + 1;
    if (next >= plan.length || action === "place-no") {
      const chosen = LEVELS[highest];
      profile.currentLevelId = chosen.id;
      profile.unlockedIndex = Math.max(profile.unlockedIndex, highest);
      profile.placementDone = true;
      await persist();
      setView({ name: "path" });
    } else {
      setView({ name: "placement", step: next, highest });
    }
    return;
  }
  if (action === "choose-level") {
    const index = Number(el.dataset.index);
    const target = view.profileId ? state.profiles[view.profileId] : profile;
    target.currentLevelId = LEVELS[index].id;
    target.unlockedIndex = Math.max(target.unlockedIndex, index);
    target.placementDone = true;
    target.session = null;
    await persist();
    setView({ name: view.mode === "grownup" ? "grownup" : "path", profileId: target.id });
    return;
  }
  if (action === "select-level") {
    const index = Number(el.dataset.index);
    if (index <= profile.unlockedIndex) {
      profile.currentLevelId = LEVELS[index].id;
      await persist();
      render();
    }
    return;
  }
  if (action === "start-session") {
    await startSession(el.dataset.mode);
    return;
  }
  if (action === "resume-session") {
    prepareWordBuild(profile);
    setView({ name: "play" });
    return;
  }
  if (action === "speak-card") {
    audio.speak(el.dataset.speak);
    return;
  }
  if (action === "speak-current") {
    cancelVoice();
    const item = currentQueueItem(profile);
    const card = findCard(item.cardId).card;
    audio.speak(speakText(card));
    render();
    return;
  }
  if (action === "flip-card") {
    cancelVoice();
    profile.session.flipped = !profile.session.flipped;
    const item = currentQueueItem(profile);
    audio.speak(speakText(findCard(item.cardId).card));
    await persist();
    render();
    return;
  }
  if (action === "mark") {
    await finishAnswer(el.dataset.correct === "1");
    return;
  }
  if (action === "answer") {
    const item = currentQueueItem(profile);
    const card = findCard(item.cardId).card;
    const correct = el.dataset.value === expectedAnswer(item, card);
    await finishAnswer(correct);
    return;
  }
  if (action === "slot") {
    const session = profile.session;
    const tile = session.tiles[Number(el.dataset.index)];
    if (!tile || tile.used) return;
    tile.used = true;
    session.built = session.built || [];
    session.built.push(tile.ch);
    await persist();
    render();
    return;
  }
  if (action === "unslot") {
    const session = profile.session;
    const index = Number(el.dataset.index);
    const ch = session.built[index];
    session.built.splice(index, 1);
    const tile = session.tiles.find((item) => item.used && item.ch === ch);
    if (tile) tile.used = false;
    await persist();
    render();
    return;
  }
  if (action === "check-build") {
    const item = currentQueueItem(profile);
    const card = findCard(item.cardId).card;
    const built = (profile.session.built || []).join("");
    await finishAnswer(built === expectedAnswer(item, card));
    return;
  }
  if (action === "next-card") {
    await nextCard();
    return;
  }
  if (action === "after-session") {
    setView({ name: "path" });
    return;
  }
  if (action === "after-level-up") {
    setView({ name: "path" });
    return;
  }
  if (action === "grownup-pick") {
    setView({ name: "grownup", profileId: el.dataset.id });
    return;
  }
  if (action === "change-level") {
    return;
  }
  if (action === "reset-profile") {
    setView({
      name: "confirm",
      title: "Reset progress?",
      message: "This clears stars and cards for this reader. The name stays.",
      confirm: "reset",
      profileId: el.dataset.id,
    });
    return;
  }
  if (action === "delete-profile") {
    setView({
      name: "confirm",
      title: "Delete this reader?",
      message: "This removes the profile and its saved progress.",
      confirm: "delete",
      profileId: el.dataset.id,
    });
    return;
  }
  if (action === "confirm-no") {
    setView({ name: "grownup", profileId: view.profileId });
    return;
  }
  if (action === "confirm-yes") {
    const target = state.profiles[view.profileId];
    if (view.confirm === "reset" && target) {
      const kept = newProfile({ id: target.id, name: target.name, avatar: target.avatar, startLevelId: LEVELS[0].id });
      kept.placementDone = true;
      kept.voiceAnswers = Boolean(target.voiceAnswers);
      kept.voiceApproved = Boolean(target.voiceApproved);
      kept.micDenied = Boolean(target.micDenied);
      kept.micExplained = Boolean(target.micExplained);
      state.profiles[target.id] = kept;
    }
    if (view.confirm === "delete" && target) {
      delete state.profiles[target.id];
      if (state.activeProfileId === target.id) state.activeProfileId = null;
    }
    await persist();
    setView({ name: "grownup" });
    return;
  }
  if (action === "close-grownup") {
    setView({ name: activeProfile()?.placementDone ? "path" : "profiles" });
  }
}

root.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  if (el.dataset.action === "hold-grownup") return;
  if (el.dataset.action === "change-level") return;
  if (el.dataset.action === "voice-start" || el.dataset.action === "voice-retry") {
    audio.unlockAudio();
    startListeningFromGesture();
    return;
  }
  audio.sfx("tap");
  onAction(el.dataset.action, el);
});

root.addEventListener("change", async (event) => {
  const el = event.target.closest("[data-action='change-level']");
  if (!el) return;
  const profile = state.profiles[view.profileId] || activeProfile();
  const index = Number(el.value);
  profile.currentLevelId = LEVELS[index].id;
  profile.unlockedIndex = Math.max(profile.unlockedIndex, index);
  profile.placementDone = true;
  profile.session = null;
  await persist();
  render();
});

root.addEventListener("pointerdown", (event) => {
  const el = event.target.closest("[data-action='hold-grownup']");
  if (!el) return;
  audio.unlockAudio();
  el.classList.add("holding");
  holdTimer = setTimeout(() => {
    holdTimer = null;
    el.classList.remove("holding");
    setView({ name: "grownup", profileId: state.activeProfileId });
  }, 1100);
});

function cancelHold() {
  if (holdTimer) clearTimeout(holdTimer);
  holdTimer = null;
  document.querySelector(".hold-btn")?.classList.remove("holding");
}

root.addEventListener("pointerup", cancelHold);
root.addEventListener("pointerleave", cancelHold);
root.addEventListener("pointercancel", cancelHold);

document.addEventListener("pointerdown", () => audio.unlockAudio(), { once: true });

async function boot() {
  const loaded = await loadState();
  state = loaded.state;
  recoveredNote = loaded.recovered;
  audio.setMuted(state.settings.muted);
  banner.hidden = !isStorageBlocked();
  render();
  refreshOnDeviceSupport().then(() => {
    if (view.name === "grownup") render();
  });
  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.register("./sw.js");
      reg.addEventListener("updatefound", () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            worker.postMessage({ type: "SKIP_WAITING" });
          }
        });
      });
    } catch {
      /* offline optional */
    }
  }
}

let refreshing = false;
let hadController = "serviceWorker" in navigator && Boolean(navigator.serviceWorker.controller);
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}

boot();
