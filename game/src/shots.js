// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot — scoop the
// letters the target word still needs, spell the longest word the rack holds,
// keep the tray honest — so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { STEP } from './config.js';
import { WORDS } from './words.js';
import { EVENT_OVER } from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 200;
const DECIDE_EVERY = 10;

/** The longest dictionary word the rack's letters can spell, or null. */
function bestWordFromRack(rack) {
  const letters = rack.filter((tile) => tile !== null).map((tile) => tile.letter.toLowerCase());
  if (letters.length < 3) return null;
  const counts = {};
  for (const letter of letters) counts[letter] = (counts[letter] || 0) + 1;
  let best = null;
  for (const word of WORDS) {
    if (word.length < 3 || word.length > letters.length) continue;
    if (best !== null && word.length <= best.length) continue;
    const need = {};
    let ok = true;
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (counts[letter] || 0)) { ok = false; break; }
    }
    if (ok) best = word;
  }
  return best;
}

/** One autopilot decision: spell a ready word, stage one, or scoop a useful tile. */
function autopilot(world) {
  const state = world.state;
  const trayWord = world.trayWord();
  if (trayWord.length >= 3 && WORDS.has(trayWord.toLowerCase())) {
    world.spell();
    return;
  }
  if (state.tray.length > 0) {
    // A tray that cannot become a word is dead weight: clear it and start over.
    const best = bestWordFromRack(state.rack);
    if (best === null || !best.startsWith(trayWord.toLowerCase())) world.clearTray();
    return;
  }
  const best = bestWordFromRack(state.rack);
  if (best !== null) {
    for (const letter of best) world.typeLetter(letter.toUpperCase());
    return;
  }
  // A rack of dead letters is a dead game: toss one and keep fishing.
  const rackCount = state.rack.filter((tile) => tile !== null).length;
  if (rackCount >= 6) {
    world.toss();
    return;
  }
  // Nothing spellable yet: scoop a letter — but lazily, so the river stays
  // full of choices: first a tile about to float away, then one the target
  // word still needs, then any tile while the rack is low.
  const target = state.target.word;
  const held = {};
  for (const tile of state.rack) if (tile !== null) held[tile.letter] = (held[tile.letter] || 0) + 1;
  const needed = new Set();
  for (const letter of target) {
    if ((held[letter] || 0) === 0) needed.add(letter);
  }
  let pick = null;
  for (const tile of state.river) {
    if (tile.x > 700) { pick = tile; break; }
  }
  if (pick === null) {
    for (const tile of state.river) {
      if (needed.has(tile.letter)) { pick = tile; break; }
    }
  }
  if (pick === null && rackCount <= 3 && state.river.length > 0) pick = state.river[0];
  if (pick !== null) world.scoop(pick.id);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let step = 0; step < START_SECONDS / STEP; step += 1) {
      if (step % DECIDE_EVERY === 0) autopilot(world);
      world.step(STEP);
    }
    return { screen: 'title', best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let step = 0; step < limit / STEP; step += 1) {
    if (step % DECIDE_EVERY === 0) autopilot(world);
    if (world.step(STEP) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? 'over' : 'play', best: world.state.score };
}
