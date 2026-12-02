// Keyboard and pointer input. Letters type straight into the word tray, Enter
// spells, Backspace undoes one letter; one-shot presses (start, pause) are
// queued as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice. Clicks are delegated from the
// containers, so a tile that drifts under the pointer stays clickable.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['Escape']);

export function createInput(handlers) {
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    // Pause first: Escape pauses (every letter key types, P included, so P
    // cannot also be the pause key — a P tile still types by clicking it).
    if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (event.code.startsWith('Key') && event.code.length === 4) {
      const letter = event.code.slice(3);
      if (handlers.onLetter) handlers.onLetter(letter);
      event.preventDefault();
      return;
    }
    if (event.code === 'Backspace') {
      if (handlers.onBackspace) handlers.onBackspace();
      event.preventDefault();
      return;
    }
    if (event.code === 'Delete') {
      if (handlers.onToss) handlers.onToss();
      event.preventDefault();
      return;
    }
  });
  // A key released while the tab is hidden never sends keyup: nothing held here needs it.

  document.getElementById('river').addEventListener('click', (event) => {
    const tile = event.target.closest('[data-tile]');
    if (tile && handlers.onScoop) handlers.onScoop(Number(tile.dataset.tile));
  });
  document.getElementById('rack').addEventListener('click', (event) => {
    const slot = event.target.closest('[data-slot]');
    if (slot && handlers.onRack) handlers.onRack(Number(slot.dataset.slot));
  });
  document.getElementById('tray').addEventListener('click', (event) => {
    const slot = event.target.closest('[data-tray]');
    if (slot && handlers.onTray) handlers.onTray(Number(slot.dataset.tray));
  });
  document.getElementById('spellBtn').addEventListener('click', () => {
    if (handlers.onSpell) handlers.onSpell();
  });
  document.getElementById('clearBtn').addEventListener('click', () => {
    if (handlers.onClear) handlers.onClear();
  });
  document.getElementById('tossBtn').addEventListener('click', () => {
    if (handlers.onToss) handlers.onToss();
  });
  for (const panel of document.querySelectorAll('.panel')) {
    panel.addEventListener('click', () => {
      actions |= ACTION_CONFIRM;
    });
  }

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
