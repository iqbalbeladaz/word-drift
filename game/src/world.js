// The game's rules and state, with no drawing and no browser in it: the river
// of letter tiles, the rack, the word tray, the score, the combo and the three
// rounds. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react without the world knowing about screens or sound.
import {
  COMBO_MAX, COMBO_WINDOW, GOLDEN_EVERY, LETTER_VALUES, LETTER_WEIGHTS,
  lengthBonus, MIN_WORD, RACK_SIZE, RIVER, ROUNDS, STEP, TRAY_MAX,
} from './config.js';
import { isWord } from './words.js';

export const EVENT_SCOOP = 1;
export const EVENT_SPELL = 2;
export const EVENT_INVALID = 4;
export const EVENT_ROUND = 8;
export const EVENT_OVER = 16;
export const EVENT_TARGET = 32;

const LETTER_BAG = (() => {
  const bag = [];
  for (const [letter, weight] of Object.entries(LETTER_WEIGHTS)) {
    for (let i = 0; i < weight; i += 1) bag.push(letter);
  }
  return bag;
})();

/** A letter dealt from the bag, weighted by English frequency. */
function dealLetter(random) {
  return LETTER_BAG[Math.floor(random() * LETTER_BAG.length)];
}

/** The word the tray spells right now, as the player arranged it. */
function trayWord(state) {
  return state.tray.map((slot) => state.rack[slot].letter).join('');
}

export function createWorld(random) {
  const state = {
    round: 1,
    timeLeft: ROUNDS[0].seconds,
    score: 0,
    best: 0,
    combo: 0,
    comboLeft: 0,
    rack: [],
    tray: [],
    river: [],
    found: [],
    message: { text: 'Catch letters, spell words!', kind: 'info', stamp: 0 },
    target: { word: ROUNDS[0].target, bonus: ROUNDS[0].targetBonus, done: false },
    stats: { words: 0, bestWord: '', bestPoints: 0, caught: 0, golden: 0, missed: 0 },
    over: false,
    shake: 0,
    popups: [],
  };
  let nextTileId = 1;
  let spawnTimer = 0.4;
  let goldenTimer = GOLDEN_EVERY;
  let stamp = 0;

  function say(text, kind) {
    stamp += 1;
    state.message = { text, kind, stamp };
  }

  function resetRound(round) {
    const cfg = ROUNDS[round - 1];
    state.round = round;
    state.timeLeft = cfg.seconds;
    state.river = [];
    state.target = { word: cfg.target, bonus: cfg.targetBonus, done: false };
    spawnTimer = 0.4;
    goldenTimer = GOLDEN_EVERY;
  }

  function reset() {
    state.score = 0;
    state.combo = 0;
    state.comboLeft = 0;
    state.rack = Array.from({ length: RACK_SIZE }, () => null);
    state.tray = [];
    state.river = [];
    state.found = [];
    state.stats = { words: 0, bestWord: '', bestPoints: 0, caught: 0, golden: 0, missed: 0 };
    state.over = false;
    state.shake = 0;
    state.popups = [];
    resetRound(1);
    say('Catch letters, spell words!', 'info');
  }

  function laneY(lane) {
    const laneHeight = RIVER.height / RIVER.lanes;
    return RIVER.top + lane * laneHeight + (laneHeight - RIVER.tile) / 2;
  }

  function spawnTile() {
    const cfg = ROUNDS[state.round - 1];
    // Keep tiles in a lane from piling up: a lane takes a new tile only once
    // its newest tile has drifted clear of the entrance.
    const laneOrder = [0, 1, 2].sort(() => random() - 0.5);
    let lane = -1;
    for (const candidate of laneOrder) {
      let leftmost = Infinity;
      for (const tile of state.river) {
        if (tile.lane === candidate && tile.x < leftmost) leftmost = tile.x;
      }
      if (leftmost > 150) { lane = candidate; break; }
    }
    if (lane === -1) return;
    const golden = goldenTimer <= 0;
    if (golden) goldenTimer = GOLDEN_EVERY;
    state.river.push({
      id: nextTileId,
      letter: dealLetter(random),
      x: -RIVER.tile - 8,
      y: laneY(lane),
      lane,
      speed: cfg.speed * (0.9 + random() * 0.25),
      golden,
    });
    nextTileId += 1;
  }

  function freeRackSlot() {
    for (let i = 0; i < RACK_SIZE; i += 1) if (state.rack[i] === null) return i;
    return -1;
  }

  /** Click a river tile to scoop it into the rack. Returns an event flag. */
  function scoop(tileId) {
    const index = state.river.findIndex((tile) => tile.id === tileId);
    if (index === -1) return 0;
    const slot = freeRackSlot();
    if (slot === -1) {
      say('Rack full — spell a word first!', 'warn');
      return 0;
    }
    const tile = state.river[index];
    state.river.splice(index, 1);
    state.rack[slot] = { letter: tile.letter, value: LETTER_VALUES[tile.letter], golden: tile.golden };
    state.stats.caught += 1;
    if (tile.golden) {
      state.stats.golden += 1;
      say(`Golden ${tile.letter}! Worth 5x — use it well.`, 'good');
    }
    return EVENT_SCOOP;
  }

  /** Move a rack letter into the word tray. */
  function addToTray(slot) {
    if (state.tray.length >= TRAY_MAX) return 0;
    if (slot < 0 || slot >= RACK_SIZE || state.rack[slot] === null) return 0;
    if (state.tray.includes(slot)) return 0;
    state.tray.push(slot);
    return 0;
  }

  /** Type a letter: the first matching rack letter joins the tray. */
  function typeLetter(letter) {
    for (let slot = 0; slot < RACK_SIZE; slot += 1) {
      if (state.rack[slot] !== null && !state.tray.includes(slot) && state.rack[slot].letter === letter) {
        return addToTray(slot);
      }
    }
    return 0;
  }

  /** Take the last letter back off the tray. */
  function backspace() {
    state.tray.pop();
    return 0;
  }

  /** Return every tray letter to the rack. */
  function clearTray() {
    state.tray = [];
    return 0;
  }

  /**
   * Toss the most recently caught rack letter back into the river: a rack of
   * dead letters is a dead game, so the player can always make room. The
   * tossed letter is gone for good — no points, no refund.
   */
  function toss() {
    for (let slot = RACK_SIZE - 1; slot >= 0; slot -= 1) {
      if (state.rack[slot] !== null && !state.tray.includes(slot)) {
        const letter = state.rack[slot].letter;
        state.rack[slot] = null;
        say(`Tossed ${letter} back into the river.`, 'info');
        return 0;
      }
    }
    return 0;
  }

  /** Score and bank the tray's word. Returns an event flag. */
  function spell() {
    const word = trayWord(state);
    if (word.length < MIN_WORD) {
      state.shake = 0.4;
      say(`Too short — words need ${MIN_WORD} letters or more.`, 'bad');
      return EVENT_INVALID;
    }
    if (!isWord(word)) {
      state.shake = 0.4;
      say(`"${word}" is not a word — try another.`, 'bad');
      return EVENT_INVALID;
    }
    let letters = 0;
    let goldenUsed = false;
    for (const slot of state.tray) {
      const tile = state.rack[slot];
      letters += tile.golden ? tile.value * 5 : tile.value;
      if (tile.golden) goldenUsed = true;
    }
    const combo = state.comboLeft > 0 ? Math.min(state.combo + 1, COMBO_MAX) : 1;
    const points = (letters + lengthBonus(word.length)) * combo;
    const isTarget = !state.target.done && word === state.target.word;
    const total = points + (isTarget ? state.target.bonus : 0);
    state.score += total;
    state.combo = combo;
    state.comboLeft = COMBO_WINDOW;
    state.stats.words += 1;
    if (total > state.stats.bestPoints) {
      state.stats.bestPoints = total;
      state.stats.bestWord = word;
    }
    state.found.unshift({ word, points: total });
    if (state.found.length > 8) state.found.pop();
    state.popups.push({ word, points: total, golden: goldenUsed, life: 1.2 });
    // The spelled letters leave the rack; the tray empties.
    for (const slot of state.tray) state.rack[slot] = null;
    state.tray = [];
    if (isTarget) {
      state.target.done = true;
      say(`TARGET WORD ${word}! +${state.target.bonus} bonus — ${total} points!`, 'good');
      return EVENT_SPELL | EVENT_TARGET;
    }
    const praise = combo > 1 ? ` Combo x${combo}!` : '';
    say(`+${total} — ${word}!${praise}`, 'good');
    return EVENT_SPELL;
  }

  /** One fixed step. Returns what happened as EVENT_* flags. */
  function step(dt) {
    let events = 0;
    if (state.over) return events;
    state.timeLeft -= dt;
    if (state.comboLeft > 0) {
      state.comboLeft -= dt;
      if (state.comboLeft <= 0) state.combo = 0;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    for (const popup of state.popups) popup.life -= dt;
    state.popups = state.popups.filter((popup) => popup.life > 0);

    const cfg = ROUNDS[state.round - 1];
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnTile();
      spawnTimer += cfg.spawn * (0.85 + random() * 0.3);
    }
    goldenTimer -= dt;

    for (let i = state.river.length - 1; i >= 0; i -= 1) {
      const tile = state.river[i];
      tile.x += tile.speed * dt;
      if (tile.x > 1280 + RIVER.tile) {
        state.river.splice(i, 1);
        state.stats.missed += 1;
      }
    }

    if (state.timeLeft <= 0) {
      if (state.round < ROUNDS.length) {
        resetRound(state.round + 1);
        state.tray = [];
        say(`Round ${state.round} — faster river, new target: ${state.target.word}!`, 'info');
        events |= EVENT_ROUND;
      } else {
        state.over = true;
        state.timeLeft = 0;
        events |= EVENT_OVER;
      }
    }
    return events;
  }

  reset();
  return {
    state,
    reset,
    step,
    scoop,
    addToTray,
    typeLetter,
    backspace,
    clearTray,
    toss,
    spell,
    trayWord: () => trayWord(state),
  };
}
