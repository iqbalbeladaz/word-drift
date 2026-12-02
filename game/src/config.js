// WORD DRIFT — every tuning number, colour and rule in one place.
// The playfield is a fixed 1280x720 logical stage; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const STAGE = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A game is three rounds; each round has its own target word and river speed. */
export const ROUNDS = [
  { seconds: 60, target: 'RIVER', targetBonus: 50, speed: 62, spawn: 1.05 },
  { seconds: 60, target: 'STREAM', targetBonus: 60, speed: 82, spawn: 0.9 },
  { seconds: 60, target: 'CURRENT', targetBonus: 70, speed: 104, spawn: 0.78 },
];

export const RACK_SIZE = 8;
export const TRAY_MAX = 8;
export const MIN_WORD = 3;

/** The river band on the stage: three lanes of drifting letter tiles. */
export const RIVER = { top: 208, height: 216, lanes: 3, tile: 64, gap: 14 };

/** How long a valid word keeps the combo alive; each chained word raises the multiplier. */
export const COMBO_WINDOW = 8;
export const COMBO_MAX = 3;

/** A golden letter drifts by on this schedule and is worth five times its value. */
export const GOLDEN_EVERY = 14;

/** Letter values: common letters are cheap, rare letters pay. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** How often each letter is dealt, weighted by English frequency. */
export const LETTER_WEIGHTS = {
  A: 82, B: 15, C: 28, D: 43, E: 127, F: 22, G: 20, H: 61, I: 70, J: 2, K: 8,
  L: 40, M: 24, N: 68, O: 75, P: 19, Q: 1, R: 60, S: 63, T: 91, U: 28, V: 10,
  W: 24, X: 2, Y: 20, Z: 1,
};

/** Extra points for a word's length, on top of its letters. */
export function lengthBonus(length) {
  if (length <= 3) return 0;
  if (length === 4) return 5;
  if (length === 5) return 10;
  if (length === 6) return 15;
  if (length === 7) return 25;
  return 40;
}

export const PALETTE = {
  backdrop: '#0e1a24',
  deep: '#0a141d',
  river: '#123043',
  riverLight: '#1a4a63',
  panel: '#12242f',
  panelEdge: '#2b556e',
  tile: '#f4e9c8',
  tileEdge: '#c9a86a',
  tileText: '#22303a',
  golden: '#ffd94d',
  goldenEdge: '#e0a800',
  text: '#f2f6f8',
  muted: '#9db8c4',
  accent: '#5fd3a5',
  warn: '#ff9d5c',
  bad: '#ff6b6b',
  rack: '#1b3446',
  rackEmpty: '#142634',
  tray: '#24465c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-drift.best';
