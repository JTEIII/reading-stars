/** Reading Stars v1.3 curriculum. Original family content. */

export const APP_VERSION = "1.3";
export const SAVE_VERSION = 4;
export const LEGACY_SAVE_VERSIONS = [1, 2, 3];

export const AVATARS = ["🦊", "🐻", "🐰", "🐼", "🦁", "🐸", "🦄", "🐧", "🐨", "🐯", "🦉", "🐙"];

const SOUND_CUES = {
  a: "a as in apple",
  b: "b as in ball",
  c: "c as in cat",
  d: "d as in dog",
  e: "e as in egg",
  f: "f as in fish",
  g: "g as in goat",
  h: "h as in hat",
  i: "i as in igloo",
  j: "j as in jam",
  k: "k as in kite",
  l: "l as in lion",
  m: "m as in moon",
  n: "n as in nest",
  o: "o as in octopus",
  p: "p as in pig",
  qu: "qu as in queen",
  r: "r as in rain",
  s: "s as in sun",
  t: "t as in turtle",
  u: "u as in umbrella",
  v: "v as in van",
  w: "w as in wagon",
  x: "x as in fox",
  y: "y as in yo-yo",
  z: "z as in zebra",
};

const LETTER_PICS = {
  A: "🍎", B: "⚽", C: "🐱", D: "🐶", E: "🥚", F: "🐟", G: "🐐", H: "🎩",
  I: "🧊", J: "🫙", K: "🪁", L: "🦁", M: "🌙", N: "🪺", O: "🐙", P: "🐷",
  Q: "👑", R: "🌧️", S: "☀️", T: "🐢", U: "☂️", V: "🚐", W: "🛒", X: "🦊",
  Y: "🪀", Z: "🦓",
};

function letterCards(letters, levelId) {
  return letters.map((ch) => {
    const upper = ch.toUpperCase();
    return {
      id: `${levelId}-${ch}`,
      text: ch,
      speak: `The letter ${upper}`,
      picture: LETTER_PICS[upper] || "⭐",
      kind: "letter",
      cue: `The letter ${upper}`,
    };
  });
}

function soundCards(keys, levelId) {
  return keys.map((key) => ({
    id: `${levelId}-sound-${key}`,
    text: key,
    speak: SOUND_CUES[key],
    picture: key,
    kind: "sound",
    cue: SOUND_CUES[key],
    soundKey: key,
  }));
}

function soundLevelCards(levelId, keys, wordRows) {
  return soundCards(keys, levelId).concat(words(levelId, wordRows));
}

function words(levelId, rows) {
  return rows.map(([text, picture]) => ({
    id: `${levelId}-${text.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`,
    text,
    speak: text,
    picture,
    kind: "word",
  }));
}

function stories(levelId, rows) {
  return rows.map((row, i) => ({
    id: `${levelId}-story-${i + 1}`,
    text: row.title,
    speak: row.lines.join(" "),
    picture: row.picture,
    kind: "story",
    story: {
      title: row.title,
      lines: row.lines,
      question: row.question,
      choices: row.choices,
      answer: row.answer,
    },
  }));
}

export const LEVELS = [
  {
    id: "L01",
    title: "Letter Names A–P",
    blurb: "Meet the first letters and their names.",
    band: "pre-k",
    activities: ["hear-pick", "read-pick-picture", "begin-sound"],
    cards: letterCards(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P"], "L01"),
  },
  {
    id: "L02",
    title: "Letter Names Q–Z",
    blurb: "Finish the capital letter names.",
    band: "pre-k",
    activities: ["hear-pick", "read-pick-picture", "begin-sound"],
    cards: letterCards(["Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "a", "b", "c", "d", "e", "f"], "L02"),
  },
  {
    id: "L03",
    title: "Lowercase Letters",
    blurb: "Small letters and their names.",
    band: "pre-k",
    activities: ["hear-pick", "read-pick-picture", "begin-sound"],
    cards: letterCards(["g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v"], "L03"),
  },
  {
    id: "L04",
    title: "Letter Sounds s, a, t, p, i, n, m, d",
    blurb: "First sounds, said as in a word.",
    band: "pre-k",
    activities: ["hear-pick", "begin-sound", "read-pick-picture"],
    cards: soundLevelCards("L04", ["s", "a", "t", "p", "i", "n", "m", "d"], [
      ["sat", "🪑"], ["tap", "🚰"], ["pin", "📌"], ["map", "🗺️"],
      ["sit", "😊"], ["nap", "😴"], ["sad", "😢"], ["dad", "👨"],
    ]),
  },
  {
    id: "L05",
    title: "Letter Sounds g, o, c, k, e, u, r, h",
    blurb: "Hard c and k share a sound.",
    band: "k",
    activities: ["hear-pick", "begin-sound", "read-pick-picture"],
    cards: soundLevelCards("L05", ["g", "o", "c", "k", "e", "u", "r", "h"], [
      ["dog", "🐶"], ["cat", "🐱"], ["hen", "🐔"], ["cup", "🥤"],
      ["red", "🔴"], ["hug", "🤗"], ["hot", "🥵"], ["run", "🏃"],
    ]),
  },
  {
    id: "L06",
    title: "Letter Sounds b, f, l, j",
    blurb: "More consonant sounds, with review words.",
    band: "k",
    activities: ["hear-pick", "begin-sound", "read-pick-picture", "word-build"],
    cards: soundLevelCards("L06", ["b", "f", "l", "j"], [
      ["bat", "🦇"], ["fan", "🪭"], ["log", "🪵"], ["jam", "🫙"],
      ["bus", "🚌"], ["bed", "🛏️"], ["lip", "👄"], ["jet", "✈️"],
      ["bug", "🐛"], ["fin", "🐟"], ["leg", "🦵"], ["job", "💼"],
    ]),
  },
  {
    id: "L07",
    title: "Letter Sounds v, w, x, y, z, qu",
    blurb: "The last sounds, plus qu.",
    band: "k",
    activities: ["hear-pick", "begin-sound", "read-pick-picture", "word-build"],
    cards: soundLevelCards("L07", ["v", "w", "x", "y", "z", "qu"], [
      ["van", "🚐"], ["web", "🕸️"], ["fox", "🦊"], ["yes", "👍"],
      ["zip", "🤐"], ["quiz", "❓"], ["vet", "🩺"], ["wig", "💇"],
      ["six", "6️⃣"], ["yak", "🐂"],
    ]),
  },
  {
    id: "L10",
    title: "Short A Words",
    blurb: "Cat, map, hat, and friends.",
    band: "k",
    activities: ["hear-pick", "read-pick-picture", "begin-sound", "word-build"],
    cards: words("L10", [
      ["cat", "🐱"], ["map", "🗺️"], ["hat", "🎩"], ["bag", "👜"], ["jam", "🫙"],
      ["pan", "🍳"], ["rat", "🐀"], ["van", "🚐"], ["cap", "🧢"], ["fan", "🪭"],
      ["cab", "🚕"], ["ham", "🍖"], ["dad", "👨"], ["nap", "😴"], ["tap", "🚰"],
      ["rag", "🧽"], ["yam", "🍠"], ["wax", "🕯️"], ["ant", "🐜"], ["ram", "🐏"],
    ]),
  },
  {
    id: "L11",
    title: "Short I Words",
    blurb: "Pig, sit, pin, and friends.",
    band: "k",
    activities: ["hear-pick", "read-pick-picture", "begin-sound", "word-build"],
    cards: words("L11", [
      ["pig", "🐷"], ["sit", "🪑"], ["pin", "📌"], ["fin", "🐟"], ["lid", "🫙"],
      ["bib", "👶"], ["kid", "🧒"], ["wig", "💇"], ["sip", "🥤"], ["lip", "👄"],
      ["win", "🏆"], ["six", "6️⃣"], ["fig", "🫐"], ["dig", "⛏️"], ["rip", "📄"],
      ["kit", "🧰"], ["hit", "👊"], ["mix", "🥣"],
    ]),
  },
  {
    id: "L12",
    title: "Short O Words",
    blurb: "Dog, mop, pot, and friends.",
    band: "k",
    activities: ["hear-pick", "read-pick-picture", "begin-sound", "word-build"],
    cards: words("L12", [
      ["dog", "🐶"], ["mop", "🧹"], ["pot", "🍲"], ["log", "🪵"], ["fox", "🦊"],
      ["box", "📦"], ["hop", "🐰"], ["top", "🔝"], ["hot", "🥵"], ["mom", "👩"],
      ["fog", "🌫️"], ["cot", "🛏️"], ["dot", "⚫"], ["nod", "🙂"], ["ox", "🐂"],
      ["cob", "🌽"], ["jog", "🏃"], ["pop", "🎈"],
    ]),
  },
  {
    id: "L13",
    title: "Short E Words",
    blurb: "Hen, bed, pen, and friends.",
    band: "k",
    activities: ["hear-pick", "read-pick-picture", "begin-sound", "word-build"],
    cards: words("L13", [
      ["hen", "🐔"], ["bed", "🛏️"], ["pen", "🖊️"], ["net", "🥅"], ["red", "🔴"],
      ["ten", "🔟"], ["web", "🕸️"], ["jet", "✈️"], ["leg", "🦵"], ["wet", "💧"],
      ["egg", "🥚"], ["peg", "📌"], ["vet", "🩺"], ["gem", "💎"], ["men", "👨‍👨‍👦"],
      ["den", "🐻"], ["keg", "🛢️"], ["pet", "🐾"],
    ]),
  },
  {
    id: "L14",
    title: "Short U Words",
    blurb: "Sun, bug, cup, and friends.",
    band: "k",
    activities: ["hear-pick", "read-pick-picture", "begin-sound", "word-build"],
    cards: words("L14", [
      ["sun", "☀️"], ["bug", "🐛"], ["cup", "🥤"], ["bus", "🚌"], ["mud", "🟤"],
      ["run", "🏃"], ["hug", "🤗"], ["nut", "🥜"], ["pup", "🐶"], ["tub", "🛁"],
      ["rug", "🟫"], ["bun", "🍞"], ["cut", "✂️"], ["jug", "🏺"], ["mug", "☕"],
      ["cub", "🐻"], ["bud", "🌱"], ["gum", "🍬"],
    ]),
  },
  {
    id: "L15",
    title: "Word Families",
    blurb: "Rhyme families like -at, -an, and -ig.",
    band: "k",
    activities: ["hear-pick", "read-pick-picture", "word-build", "begin-sound"],
    cards: words("L15", [
      ["sat", "🪑"], ["mat", "🟫"], ["can", "🥫"], ["man", "👨"], ["fan", "🪭"],
      ["pig", "🐷"], ["dig", "⛏️"], ["wig", "💇"], ["hop", "🐰"], ["mop", "🧹"],
      ["bug", "🐛"], ["hug", "🤗"], ["hen", "🐔"], ["pen", "🖊️"], ["hot", "🥵"],
      ["pot", "🍲"], ["sun", "☀️"], ["bun", "🍞"], ["red", "🔴"], ["bed", "🛏️"],
    ]),
  },
  {
    id: "L16",
    title: "Early Sight Words",
    blurb: "The, I, see, we, and other helpers.",
    band: "k",
    activities: ["hear-pick"],
    cards: words("L16", [
      ["I", "🙋"], ["a", "🅰️"], ["the", "📘"], ["see", "👀"], ["we", "👫"],
      ["my", "🫵"], ["to", "➡️"], ["go", "🟢"], ["no", "🚫"], ["me", "😊"],
      ["he", "👦"], ["she", "👧"], ["is", "🟰"], ["you", "👉"], ["and", "➕"],
      ["in", "📥"], ["on", "🔛"], ["it", "👇"], ["can", "💪"], ["look", "🔍"],
    ]),
  },
  {
    id: "L17",
    title: "Digraphs sh and ch",
    blurb: "Two letters, one new sound.",
    band: "1",
    activities: ["hear-pick", "read-pick-picture", "begin-sound", "word-build"],
    cards: words("L17", [
      ["ship", "🚢"], ["shop", "🏪"], ["fish", "🐟"], ["dish", "🍽️"], ["wish", "🌠"],
      ["shut", "🚪"], ["shed", "🛖"], ["shell", "🐚"], ["chip", "🍟"], ["chop", "🪓"],
      ["chin", "🙂"], ["chat", "💬"], ["much", "🧺"], ["rich", "💰"], ["such", "👉"],
      ["chess", "♟️"], ["brush", "🖌️"], ["lunch", "🥪"],
    ]),
  },
  {
    id: "L18",
    title: "Digraphs th, ck, and wh",
    blurb: "This, duck, and whale sounds.",
    band: "1",
    activities: ["hear-pick", "read-pick-picture", "begin-sound", "word-build"],
    cards: words("L18", [
      ["this", "👇"], ["that", "👉"], ["then", "⏭️"], ["with", "🤝"], ["bath", "🛁"],
      ["path", "🛤️"], ["math", "➗"], ["duck", "🦆"], ["sock", "🧦"], ["lock", "🔒"],
      ["rock", "🪨"], ["back", "🔙"], ["pack", "🎒"], ["when", "❓"], ["whip", "🪢"],
      ["whale", "🐋"], ["wheel", "🛞"], ["chick", "🐤"],
    ]),
  },
  {
    id: "L19",
    title: "Beginning Blends",
    blurb: "Two sounds at the start: bl, cl, st, tr.",
    band: "1",
    activities: ["hear-pick", "read-pick-picture", "begin-sound", "word-build"],
    cards: words("L19", [
      ["blue", "🔵"], ["black", "⬛"], ["flag", "🚩"], ["clap", "👏"], ["slip", "🧊"],
      ["frog", "🐸"], ["crab", "🦀"], ["drum", "🥁"], ["tree", "🌳"], ["star", "⭐"],
      ["spoon", "🥄"], ["snake", "🐍"], ["smile", "😊"], ["plant", "🌱"], ["grass", "🌿"],
      ["brick", "🧱"], ["clock", "🕒"], ["sled", "🛷"], ["swim", "🏊"], ["twin", "👯"],
    ]),
  },
  {
    id: "L20",
    title: "Ending Blends",
    blurb: "Two sounds at the end: nd, st, mp, nk.",
    band: "1",
    activities: ["hear-pick", "read-pick-picture", "word-build", "begin-sound"],
    cards: words("L20", [
      ["hand", "✋"], ["sand", "🏖️"], ["nest", "🪺"], ["best", "🥇"], ["milk", "🥛"],
      ["jump", "🦘"], ["lamp", "💡"], ["tent", "⛺"], ["gift", "🎁"], ["belt", "🥋"],
      ["pond", "🐸"], ["desk", "🪑"], ["mask", "😷"], ["pink", "💗"], ["bank", "🏦"],
      ["camp", "🏕️"], ["dust", "💨"], ["wind", "🌬️"],
    ]),
  },
  {
    id: "L21",
    title: "Silent E",
    blurb: "The e at the end makes the vowel say its name.",
    band: "1",
    activities: ["hear-pick", "read-pick-picture", "word-build", "begin-sound"],
    cards: words("L21", [
      ["cake", "🎂"], ["bike", "🚲"], ["home", "🏠"], ["name", "📛"], ["game", "🎲"],
      ["kite", "🪁"], ["ride", "🎠"], ["rope", "🪢"], ["bone", "🦴"], ["cute", "🥰"],
      ["cube", "🧊"], ["tape", "📼"], ["five", "5️⃣"], ["nose", "👃"], ["rose", "🌹"],
      ["tube", "🧪"], ["make", "🛠️"], ["lake", "🏞️"], ["mule", "🐴"], ["pine", "🌲"],
    ]),
  },
  {
    id: "L22",
    title: "Vowel Teams",
    blurb: "ai, ay, ee, ea, oa, and ow.",
    band: "1",
    activities: ["hear-pick", "read-pick-picture", "word-build", "begin-sound"],
    cards: words("L22", [
      ["rain", "🌧️"], ["sail", "⛵"], ["play", "⚽"], ["day", "🌞"], ["tree", "🌳"],
      ["bee", "🐝"], ["see", "👀"], ["eat", "🍽️"], ["leaf", "🍃"], ["boat", "🛶"],
      ["soap", "🧼"], ["snow", "❄️"], ["coat", "🧥"], ["seed", "🌱"], ["wait", "✋"],
      ["train", "🚂"], ["paint", "🎨"], ["road", "🛣️"], ["team", "🏅"], ["read", "📖"],
    ]),
  },
  {
    id: "L23",
    title: "R-Controlled Vowels",
    blurb: "ar, or, er, ir, and ur.",
    band: "1",
    activities: ["hear-pick", "read-pick-picture", "word-build", "begin-sound"],
    cards: words("L23", [
      ["car", "🚗"], ["star", "⭐"], ["farm", "🚜"], ["barn", "🏚️"], ["fork", "🍴"],
      ["corn", "🌽"], ["horn", "📯"], ["bird", "🐦"], ["girl", "👧"], ["fern", "🌿"],
      ["turn", "🔄"], ["burn", "🔥"], ["surf", "🏄"], ["park", "🏞️"], ["card", "🃏"],
      ["storm", "⛈️"], ["shirt", "👕"], ["dirt", "🟤"], ["shark", "🦈"], ["fur", "🧥"],
    ]),
  },
  {
    id: "L24",
    title: "Diphthongs",
    blurb: "oi, oy, ou, and ow as in cow.",
    band: "2",
    activities: ["hear-pick", "read-pick-picture", "word-build", "begin-sound"],
    cards: words("L24", [
      ["coin", "🪙"], ["boil", "♨️"], ["oil", "🛢️"], ["boy", "👦"], ["toy", "🧸"],
      ["joy", "😄"], ["out", "🚪"], ["loud", "📢"], ["cloud", "☁️"], ["cow", "🐮"],
      ["owl", "🦉"], ["house", "🏠"], ["mouse", "🐭"], ["round", "⭕"], ["down", "⬇️"],
      ["town", "🏘️"], ["how", "❓"], ["now", "⏱️"],
    ]),
  },
  {
    id: "L25",
    title: "Two-Syllable Words",
    blurb: "Longer words broken into two beats.",
    band: "2",
    activities: ["hear-pick", "read-pick-picture", "word-build", "begin-sound"],
    cards: words("L25", [
      ["rabbit", "🐰"], ["sunset", "🌅"], ["picnic", "🥪"], ["magnet", "🧲"], ["basket", "🧺"],
      ["napkin", "🧻"], ["muffin", "🧁"], ["kitten", "🐱"], ["button", "🔘"], ["lemon", "🍋"],
      ["robin", "🐦"], ["cabin", "🛖"], ["helmet", "⛑️"], ["insect", "🐞"], ["cactus", "🌵"],
      ["pumpkin", "🎃"], ["velvet", "🎀"], ["dentist", "🦷"],
    ]),
  },
  {
    id: "L26",
    title: "Prefixes and Suffixes",
    blurb: "un-, re-, -ing, -ed, and -s.",
    band: "2",
    activities: ["hear-pick", "read-pick-picture", "word-build"],
    cards: words("L26", [
      ["unhappy", "😢"], ["redo", "🔁"], ["unlock", "🔓"], ["playing", "⚽"], ["jumped", "🦘"],
      ["cats", "🐱"], ["dogs", "🐶"], ["helpful", "🤝"], ["teacher", "👩‍🏫"], ["farmer", "👩‍🌾"],
      ["biggest", "🐘"], ["smaller", "🐭"], ["running", "🏃"], ["looking", "👀"], ["boxes", "📦"],
      ["wishes", "🌠"], ["preview", "🔎"], ["quickly", "⚡"],
    ]),
  },
  {
    id: "L27",
    title: "Harder Sight Words",
    blurb: "Because, friend, could, and other heart words.",
    band: "2",
    activities: ["hear-pick"],
    cards: words("L27", [
      ["because", "💡"], ["friend", "🤝"], ["people", "👨‍👩‍👧‍👦"], ["pretty", "🌸"], ["laugh", "😂"],
      ["enough", "✋"], ["through", "🚇"], ["thought", "💭"], ["could", "💪"], ["would", "🙏"],
      ["should", "✅"], ["again", "🔁"], ["once", "1️⃣"], ["always", "♾️"], ["around", "🔄"],
      ["every", "📅"], ["great", "🌟"], ["their", "👥"], ["there", "📍"], ["where", "❓"],
    ]),
  },
  {
    id: "L28",
    title: "Phrases",
    blurb: "Short groups of words to read together.",
    band: "2",
    activities: ["hear-pick", "read-pick-picture", "fill-blank"],
    cards: [
      ...words("L28", [
        ["a red hat", "🎩"], ["the big dog", "🐶"], ["my cat", "🐱"], ["we can hop", "🐰"],
        ["I see a pig", "🐷"], ["go to bed", "🛏️"], ["a hot sun", "☀️"], ["look at me", "🙋"],
        ["in the box", "📦"], ["on the rug", "🟫"], ["a fat bug", "🐛"], ["sit down", "🪑"],
        ["the blue fish", "🐟"], ["a toy boat", "🛶"], ["run fast", "🏃"], ["my mom", "👩"],
        ["the wet hen", "🐔"], ["a green frog", "🐸"],
      ]),
    ].map((card) => ({
      ...card,
      fill: makeFill(card.text),
    })),
  },
  {
    id: "L29",
    title: "Sentences",
    blurb: "Whole sentences with a picture match.",
    band: "2",
    activities: ["hear-pick", "read-pick-picture", "fill-blank"],
    cards: [
      ...words("L29", [
        ["The cat sat.", "🐱"], ["I see a dog.", "🐶"], ["We can run.", "🏃"], ["The sun is hot.", "☀️"],
        ["My pig is big.", "🐷"], ["The fish can swim.", "🐟"], ["I like jam.", "🫙"], ["Dad has a map.", "🗺️"],
        ["Mom has a hat.", "🎩"], ["The frog can hop.", "🐸"], ["A bug is on the rug.", "🐛"], ["We see the moon.", "🌙"],
        ["The bus is red.", "🚌"], ["She can nap.", "😴"], ["He has a kite.", "🪁"], ["Look at the star.", "⭐"],
      ]),
    ].map((card) => ({
      ...card,
      fill: makeFill(card.text),
    })),
  },
  {
    id: "L30",
    title: "Short Stories",
    blurb: "A few sentences, then one kind question.",
    band: "2",
    activities: ["story-question"],
    cards: stories("L30", STORY_ROWS()),
  },
];

function STORY_ROWS() {
  return [
    {
      title: "Sam Naps",
      picture: "🐱",
      lines: ["Sam is a cat.", "Sam can nap.", "Sam naps on a mat."],
      question: "Where does Sam nap?",
      choices: ["on a mat", "in a van", "on a bus"],
      answer: "on a mat",
    },
    {
      title: "The Big Pig",
      picture: "🐷",
      lines: ["A pig is big.", "The pig can sit.", "The pig sits in mud."],
      question: "Where does the pig sit?",
      choices: ["in mud", "in a cup", "on a jet"],
      answer: "in mud",
    },
    {
      title: "Dad's Hat",
      picture: "🎩",
      lines: ["The sun is hot.", "Dad has a hat.", "The hat is on Dad."],
      question: "Who has a hat?",
      choices: ["Dad", "the pig", "a bug"],
      answer: "Dad",
    },
    {
      title: "Red Bus",
      picture: "🚌",
      lines: ["The bus is red.", "We can hop on.", "The bus can go."],
      question: "What color is the bus?",
      choices: ["red", "blue", "green"],
      answer: "red",
    },
    {
      title: "Hen and Nest",
      picture: "🐔",
      lines: ["A hen is wet.", "The hen sees a nest.", "The hen sits in the nest."],
      question: "Where does the hen sit?",
      choices: ["in the nest", "in a cup", "on a bus"],
      answer: "in the nest",
    },
    {
      title: "Fish Swim",
      picture: "🐟",
      lines: ["I see a fish.", "The fish is blue.", "The fish can swim."],
      question: "What can the fish do?",
      choices: ["swim", "hop", "nap"],
      answer: "swim",
    },
    {
      title: "Jam Time",
      picture: "🫙",
      lines: ["Mom has jam.", "I like jam.", "We sit and eat."],
      question: "Who has jam?",
      choices: ["Mom", "the fox", "a duck"],
      answer: "Mom",
    },
    {
      title: "Map Day",
      picture: "🗺️",
      lines: ["Dad has a map.", "The map is big.", "We look at the map."],
      question: "What do we look at?",
      choices: ["the map", "a bug", "a sock"],
      answer: "the map",
    },
    {
      title: "Frog Hop",
      picture: "🐸",
      lines: ["A frog is on a log.", "The frog can hop.", "The frog hops to mud."],
      question: "Where does the frog hop?",
      choices: ["to mud", "to a jet", "to a cup"],
      answer: "to mud",
    },
    {
      title: "Bug on a Rug",
      picture: "🐛",
      lines: ["A bug is fat.", "The bug is on the rug.", "I see the bug."],
      question: "Where is the bug?",
      choices: ["on the rug", "in a van", "on a kite"],
      answer: "on the rug",
    },
    {
      title: "Moon Look",
      picture: "🌙",
      lines: ["We see the moon.", "The moon is big.", "The moon is up."],
      question: "What do we see?",
      choices: ["the moon", "a bus", "a hen"],
      answer: "the moon",
    },
    {
      title: "Kite Day",
      picture: "🪁",
      lines: ["He has a kite.", "The kite is red.", "The kite can go up."],
      question: "What color is the kite?",
      choices: ["red", "black", "pink"],
      answer: "red",
    },
    {
      title: "Ship Shop",
      picture: "🚢",
      lines: ["The ship is in the shop.", "A fish is on the ship.", "We look at the fish."],
      question: "What is on the ship?",
      choices: ["a fish", "a cake", "a drum"],
      answer: "a fish",
    },
    {
      title: "Duck Bath",
      picture: "🦆",
      lines: ["The duck is in the bath.", "The duck can splash.", "Then the duck naps."],
      question: "Where is the duck?",
      choices: ["in the bath", "on a train", "in a tree"],
      answer: "in the bath",
    },
    {
      title: "Whale Wish",
      picture: "🐋",
      lines: ["I wish I see a whale.", "The whale is big.", "The whale can swim."],
      question: "What can the whale do?",
      choices: ["swim", "clap", "jog"],
      answer: "swim",
    },
    {
      title: "Frog Drum",
      picture: "🥁",
      lines: ["The frog has a drum.", "The frog can clap.", "Then the frog can swim."],
      question: "What does the frog have?",
      choices: ["a drum", "a cake", "a sock"],
      answer: "a drum",
    },
    {
      title: "Cake Ride",
      picture: "🎂",
      lines: ["We make a cake.", "The cake is home.", "Five kids ride a bike."],
      question: "What do we make?",
      choices: ["a cake", "a nest", "a rock"],
      answer: "a cake",
    },
    {
      title: "Rain Boat",
      picture: "🌧️",
      lines: ["Rain is on the road.", "A boat is on the lake.", "We wait with a coat."],
      question: "Where is the boat?",
      choices: ["on the lake", "in a tree", "on a farm"],
      answer: "on the lake",
    },
    {
      title: "Farm Bird",
      picture: "🐦",
      lines: ["A bird is on the farm.", "The girl has corn.", "The bird can turn."],
      question: "Who has corn?",
      choices: ["the girl", "the car", "the storm"],
      answer: "the girl",
    },
    {
      title: "Cow Town",
      picture: "🐮",
      lines: ["A cow is in town.", "The cow is loud.", "An owl is out now."],
      question: "Who is loud?",
      choices: ["the cow", "the coin", "the toy"],
      answer: "the cow",
    },
    {
      title: "Picnic Rabbit",
      picture: "🐰",
      lines: ["A rabbit has a basket.", "The picnic is at sunset.", "A muffin is in the basket."],
      question: "What is in the basket?",
      choices: ["a muffin", "a helmet", "a cactus"],
      answer: "a muffin",
    },
    {
      title: "Kind Friend",
      picture: "🤝",
      lines: ["My friend is kind.", "We laugh and play.", "I like my friend."],
      question: "Who is kind?",
      choices: ["my friend", "the rain", "a box"],
      answer: "my friend",
    },
  ];
}

function makeFill(text) {
  const clean = text.replace(/[.?!]/g, "");
  const parts = clean.split(/\s+/);
  const answer = parts[parts.length - 1];
  const prompt = parts.slice(0, -1).join(" ") + " ___";
  return { prompt, answer };
}

export function levelById(id) {
  return LEVELS.find((level) => level.id === id) || LEVELS[0];
}

export function levelIndex(id) {
  const i = LEVELS.findIndex((level) => level.id === id);
  return i < 0 ? 0 : i;
}

export function allCards() {
  return LEVELS.flatMap((level) => level.cards.map((card) => ({ ...card, levelId: level.id })));
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle(list, seed) {
  const arr = list.slice();
  let s = seed || 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function uniqueChoices(answer, pool, count, seedKey) {
  const distractors = [];
  const seen = new Set([String(answer).toLowerCase()]);
  for (const item of shuffle(pool, hash(seedKey))) {
    const key = String(item).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(item);
    if (distractors.length >= count - 1) break;
  }
  return shuffle([answer, ...distractors], hash(seedKey + "-final"));
}

export function wordChoices(card, level) {
  if (card.kind === "story") {
    return card.story.choices.slice();
  }
  const pool = level.cards.map((c) => c.text);
  return uniqueChoices(card.text, pool, 4, card.id + "-word");
}

export function pictureChoices(card, level) {
  const pool = level.cards.filter((c) => c.picture).map((c) => c.picture);
  const extras = ["⭐", "🎈", "🍎", "🌙", "🚗", "🌼"];
  return uniqueChoices(card.picture, pool.concat(extras), 4, card.id + "-pic");
}

export function soundChoices(card, level) {
  const answer = (card.soundKey || card.text || "s").toString().toLowerCase().replace(/[^a-z]/g, "").slice(0, card.soundKey === "qu" ? 2 : 1) || "s";
  const begin = card.kind === "word" || card.kind === "letter" || card.kind === "sound"
    ? beginningKey(card)
    : answer;
  const pool = ["s", "a", "t", "p", "m", "d", "g", "c", "b", "f", "h", "r", "n", "l", "sh", "ch", "th"];
  return uniqueChoices(begin, pool, 4, card.id + "-sound");
}

export function beginningKey(card) {
  if (card.soundKey) return card.soundKey;
  const text = String(card.text || "").toLowerCase();
  if (text.startsWith("sh") || text.startsWith("ch") || text.startsWith("th") || text.startsWith("wh") || text.startsWith("qu")) {
    return text.slice(0, 2);
  }
  const letter = text.replace(/[^a-z]/g, "")[0] || "s";
  return letter;
}

export function fillChoices(card, level) {
  const answer = card.fill?.answer || card.text;
  const pool = level.cards.map((c) => c.fill?.answer || c.text.split(/\s+/).pop().replace(/[.?!]/g, ""));
  return uniqueChoices(answer, pool, 3, card.id + "-fill");
}

export function speakText(card) {
  if (card.kind === "sound") return card.cue || card.speak;
  if (card.kind === "letter") return card.speak || `The letter ${card.text}`;
  if (card.kind === "story") return card.story.lines.join(" ");
  return card.speak || card.text;
}

export function validateContent() {
  const errors = [];
  if (LEVELS.length < 20 || LEVELS.length > 30) {
    errors.push(`Expected 20-30 levels, found ${LEVELS.length}`);
  }
  const storyCount = LEVELS.flatMap((l) => l.cards).filter((c) => c.kind === "story").length;
  if (storyCount < 20) errors.push(`Expected at least 20 stories, found ${storyCount}`);

  const globalIds = new Set();
  for (const level of LEVELS) {
    if (level.cards.length < 15 || level.cards.length > 25) {
      errors.push(`${level.id} has ${level.cards.length} cards`);
    }
    const texts = new Set();
    const ids = new Set();
    for (const card of level.cards) {
      if (ids.has(card.id) || globalIds.has(card.id)) errors.push(`Duplicate id ${card.id}`);
      ids.add(card.id);
      globalIds.add(card.id);
      const textKey = card.kind === "letter" ? card.text : card.text.toLowerCase();
      if (texts.has(textKey)) errors.push(`Duplicate card text "${card.text}" in ${level.id}`);
      texts.add(textKey);
      if (!card.picture) errors.push(`${card.id} missing picture`);
    }
    const pics = level.cards.map((c) => c.picture);
    if (new Set(pics).size !== pics.length) {
      errors.push(`${level.id} has duplicate pictures`);
    }
    for (const card of level.cards) {

      if (card.kind === "story") {
        const choices = card.story.choices;
        const hits = choices.filter((c) => c === card.story.answer).length;
        if (hits !== 1) errors.push(`${card.id} story question must have exactly one correct option`);
        if (new Set(choices).size !== choices.length) errors.push(`${card.id} story choices are not unique`);
      } else {
        const words = wordChoices(card, level);
        if (words.filter((c) => c === card.text).length !== 1) {
          errors.push(`${card.id} word choices must have exactly one correct option`);
        }
        if (new Set(words.map((w) => w.toLowerCase())).size !== words.length) {
          errors.push(`${card.id} word choices are not unique`);
        }
        if (card.picture) {
          const pics = pictureChoices(card, level);
          if (pics.filter((c) => c === card.picture).length !== 1) {
            errors.push(`${card.id} picture choices must have exactly one correct option`);
          }
        }
        const sounds = soundChoices(card, level);
        const begin = beginningKey(card);
        if (sounds.filter((c) => c === begin).length !== 1) {
          errors.push(`${card.id} sound choices must have exactly one correct option`);
        }
        if (card.fill) {
          const fills = fillChoices(card, level);
          if (fills.filter((c) => c === card.fill.answer).length !== 1) {
            errors.push(`${card.id} fill choices must have exactly one correct option`);
          }
        }
      }
    }
  }
  return { ok: errors.length === 0, errors, levelCount: LEVELS.length, storyCount, cardCount: allCards().length };
}
