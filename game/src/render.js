// Drawing only: the world's state and the current screen in, pixels out. The
// stage is a fixed 1280x720 box scaled to the window; river tiles are keyed
// DOM nodes, so a click on a tile never loses its target mid-frame.
import { RACK_SIZE, RIVER, ROUNDS, STAGE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer() {
  const stage = document.getElementById('stage');
  const riverEl = document.getElementById('river');
  const messageEl = document.getElementById('message');
  const trayEl = document.getElementById('tray');
  const rackEl = document.getElementById('rack');
  const scoreEl = document.getElementById('scoreValue');
  const bestEl = document.getElementById('bestValue');
  const comboEl = document.getElementById('comboBadge');
  const roundEl = document.getElementById('roundLabel');
  const timeEl = document.getElementById('timeLabel');
  const timerEl = document.getElementById('timerBar');
  const targetLettersEl = document.getElementById('targetLetters');
  const targetBonusEl = document.getElementById('targetBonus');
  const foundEl = document.getElementById('foundList');
  const panels = {
    [SCREEN_TITLE]: document.getElementById('panel-title'),
    [SCREEN_PAUSED]: document.getElementById('panel-paused'),
    [SCREEN_OVER]: document.getElementById('panel-over'),
  };

  const tileNodes = new Map();
  let lastMessageStamp = 0;
  let lastScreen = null;

  function fitStage() {
    const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
    stage.style.transform = `scale(${scale})`;
    stage.style.marginTop = `${Math.max(0, (window.innerHeight - STAGE.height * scale) / 2)}px`;
  }

  function syncRiver(state) {
    const seen = new Set();
    const baseX = riverEl.offsetLeft;
    const baseY = riverEl.offsetTop;
    for (const tile of state.river) {
      seen.add(tile.id);
      let node = tileNodes.get(tile.id);
      if (!node) {
        node = document.createElement('div');
        node.className = 'tile' + (tile.golden ? ' golden' : '');
        node.dataset.tile = String(tile.id);
        node.innerHTML = `<span class="letter">${tile.letter}</span><span class="value">${tile.golden ? '5x' : ''}</span>`;
        riverEl.appendChild(node);
        tileNodes.set(tile.id, node);
      }
      node.style.left = `${tile.x - baseX}px`;
      node.style.top = `${tile.y - baseY}px`;
    }
    for (const [id, node] of tileNodes) {
      if (!seen.has(id)) {
        node.remove();
        tileNodes.delete(id);
      }
    }
  }

  function syncTray(state) {
    trayEl.classList.toggle('shake', state.shake > 0);
    let html = '';
    if (state.tray.length === 0) {
      html = '<span class="tray-empty">Build your word here…</span>';
    } else {
      for (let pos = 0; pos < state.tray.length; pos += 1) {
        const slot = state.tray[pos];
        html += `<div class="tray-slot" data-tray="${pos}">${state.rack[slot].letter}</div>`;
      }
    }
    if (trayEl.dataset.html !== html) {
      trayEl.innerHTML = html;
      trayEl.dataset.html = html;
    }
  }

  function syncRack(state) {
    let html = '';
    for (let slot = 0; slot < RACK_SIZE; slot += 1) {
      const tile = state.rack[slot];
      if (tile === null) {
        html += '<div class="rack-slot empty"></div>';
      } else {
        const inTray = state.tray.includes(slot);
        const golden = tile.golden ? ' golden' : '';
        const used = inTray ? ' in-tray' : '';
        html += `<div class="rack-slot${golden}${used}" data-slot="${slot}">${tile.letter}<span class="value">${tile.golden ? '5x' : tile.value}</span></div>`;
      }
    }
    if (rackEl.dataset.html !== html) {
      rackEl.innerHTML = html;
      rackEl.dataset.html = html;
    }
  }

  function syncHud(state, best) {
    scoreEl.textContent = String(state.score);
    bestEl.textContent = String(Math.max(best, state.score));
    roundEl.textContent = `ROUND ${state.round} / ${ROUNDS.length}`;
    const seconds = Math.max(0, Math.ceil(state.timeLeft));
    timeEl.textContent = `${seconds}s`;
    const total = ROUNDS[state.round - 1].seconds;
    timerEl.style.width = `${Math.max(0, (state.timeLeft / total) * 100)}%`;
    timerEl.classList.toggle('low', state.timeLeft < 10);
    if (state.combo > 1 && state.comboLeft > 0) {
      comboEl.textContent = `COMBO ×${state.combo}`;
      comboEl.classList.remove('hidden');
    } else {
      comboEl.classList.add('hidden');
    }
  }

  function syncTarget(state) {
    // A target letter lights up while the player holds it in rack or tray.
    const held = {};
    for (let slot = 0; slot < RACK_SIZE; slot += 1) {
      const tile = state.rack[slot];
      if (tile !== null) held[tile.letter] = (held[tile.letter] || 0) + 1;
    }
    let html = '';
    for (const letter of state.target.word) {
      const hit = !state.target.done && (held[letter] || 0) > 0;
      if (hit) held[letter] -= 1;
      html += `<span class="${state.target.done || hit ? 'hit' : ''}">${letter}</span>`;
    }
    if (targetLettersEl.dataset.html !== html) {
      targetLettersEl.innerHTML = html;
      targetLettersEl.dataset.html = html;
    }
    targetBonusEl.textContent = state.target.done
      ? `done! +${state.target.bonus} banked`
      : `spell it for +${state.target.bonus}`;
    targetBonusEl.classList.toggle('done', state.target.done);
  }

  function syncFound(state) {
    const html = state.found.length === 0
      ? '—'
      : state.found.map((entry) => `<b>${entry.word}</b> +${entry.points}`).join(' &nbsp;·&nbsp; ');
    if (foundEl.dataset.html !== html) {
      foundEl.innerHTML = html;
      foundEl.dataset.html = html;
    }
  }

  function syncMessage(state) {
    if (state.message.stamp !== lastMessageStamp) {
      lastMessageStamp = state.message.stamp;
      messageEl.textContent = state.message.text;
      messageEl.className = state.message.kind;
    }
  }

  function syncPopups(state) {
    for (const popup of state.popups) {
      if (popup._el) continue;
      const el = document.createElement('div');
      el.className = 'popup' + (popup.golden ? ' golden' : '');
      el.textContent = `+${popup.points} ${popup.word}`;
      el.style.left = '980px';
      el.style.top = '438px';
      stage.appendChild(el);
      popup._el = el;
      window.setTimeout(() => el.remove(), 1250);
    }
  }

  function showScreen(screen, state, best) {
    if (screen === lastScreen) return;
    lastScreen = screen;
    for (const [name, panel] of Object.entries(panels)) panel.classList.toggle('hidden', name !== screen);
    if (screen === SCREEN_TITLE) {
      document.getElementById('titleBest').textContent = String(best);
    } else if (screen === SCREEN_OVER) {
      document.getElementById('overBest').textContent = String(Math.max(best, state.score));
      document.getElementById('overStats').innerHTML =
        `<div class="stat"><b>${state.score}</b><span>SCORE</span></div>` +
        `<div class="stat"><b>${state.stats.words}</b><span>WORDS</span></div>` +
        `<div class="stat"><b>${state.stats.bestWord || '—'}</b><span>BEST WORD${state.stats.bestWord ? ` +${state.stats.bestPoints}` : ''}</span></div>` +
        `<div class="stat"><b>${state.stats.caught}</b><span>LETTERS CAUGHT</span></div>`;
    }
  }

  /** Paint one frame: the HUD, the river, the rack, the tray and the screen panel. */
  function draw(state, screen, best) {
    syncHud(state, best);
    syncTarget(state);
    syncMessage(state);
    syncFound(state);
    syncTray(state);
    syncRack(state);
    syncRiver(state);
    syncPopups(state);
    showScreen(screen, state, best);
  }

  fitStage();
  window.addEventListener('resize', fitStage);
  return { draw, fitStage };
}
