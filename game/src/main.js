// main.js — boots The Midnight Sleeper: wires the SpotGame rules to the two
// picture canvases, the HUD, the screens (title, scenes, pause, win, time up),
// the magnifier lens and the keyboard focus ring. The ?shot= modes pose the
// game in fixed states so screenshots are real renders of this same code.

import { SCENES, rightElements, PANEL_W, PANEL_H } from './scenes.js';
import { SpotGame } from './logic.js';
import { drawPanel, drawThumbnail } from './render.js';
import { attachPanelInput, attachKeyboard, FocusRing } from './input.js';
import * as sfx from './audio.js';

const $ = (id) => document.getElementById(id);

const game = new SpotGame();
game.loadProgress(window.localStorage);
const focus = new FocusRing();
const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
let frozen = false;
let magnifierOn = false;
let hover = null;
let lastFrame = performance.now();

const leftCanvas = $('panel-left');
const rightCanvas = $('panel-right');
const leftCtx = leftCanvas.getContext('2d');
const rightCtx = rightCanvas.getContext('2d');
const lens = $('lens');
const lensCtx = lens.getContext('2d');

const screens = {
  title: $('screen-title'),
  levels: $('screen-levels'),
  paused: $('screen-paused'),
  won: $('screen-won'),
  timeup: $('screen-timeup'),
};

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function setMessage(html) {
  $('message').innerHTML = html;
}

function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
}

function refreshHud() {
  const scene = game.scene;
  $('scene-name').textContent = scene.name;
  $('scene-sub').textContent = scene.subtitle;
  $('found-count').textContent = `${game.foundCount}/${game.totalDifferences}`;
  $('remaining-count').textContent = String(game.remaining);
  $('timer-text').textContent = fmtTime(game.timeLeft);
  const frac = scene.timeLimit ? game.timeLeft / scene.timeLimit : 0;
  const fill = $('timer-fill');
  fill.style.width = `${Math.max(0, Math.min(100, frac * 100))}%`;
  fill.className = game.timeLeft < 30 ? 'low' : '';
  $('score-text').textContent = String(game.score);
  $('streak-text').textContent = game.streak > 1 ? `${game.streak} in a row` : String(game.streak);
  $('mistakes-text').textContent = String(game.mistakes);
  const hintBtn = $('btn-hint');
  if (game.hintCooldown > 0) {
    hintBtn.disabled = true;
    hintBtn.innerHTML = `Hint in ${Math.ceil(game.hintCooldown)}s`;
  } else {
    hintBtn.disabled = game.screen !== 'playing';
    hintBtn.innerHTML = 'Hint <span class="key">H</span>';
  }
  $('btn-magnifier').classList.toggle('active', magnifierOn);
}

function starRow(stars) {
  let html = '';
  for (let i = 1; i <= 3; i += 1) html += i <= stars ? '★' : '<span class="dim">★</span>';
  return html;
}

function buildLevelGrid() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  let totalStars = 0;
  SCENES.forEach((scene, i) => {
    const p = game.progress[i];
    totalStars += p.stars;
    const unlocked = game.isUnlocked(i);
    const card = document.createElement('button');
    card.className = `level-card${unlocked ? '' : ' locked'}${i === game.sceneIndex && !p.completed ? ' current' : ''}`;
    const thumb = document.createElement('canvas');
    thumb.width = 280;
    thumb.height = 200;
    drawThumbnail(thumb.getContext('2d'), scene, scene.elements, 280, 200);
    card.appendChild(thumb);
    const name = document.createElement('div');
    name.className = 'level-name';
    name.textContent = `${i + 1}. ${scene.name}`;
    card.appendChild(name);
    const meta = document.createElement('div');
    meta.className = 'level-meta';
    meta.innerHTML = `<span>${scene.tier} &middot; ${fmtTime(scene.timeLimit)}</span><span>${unlocked ? (p.bestScore ? `${p.bestScore} pts` : '7 to find') : 'locked'}</span>`;
    card.appendChild(meta);
    const stars = document.createElement('div');
    stars.className = 'level-stars';
    stars.innerHTML = starRow(p.stars);
    card.appendChild(stars);
    card.addEventListener('click', () => {
      if (!unlocked) {
        setMessage('Finish the previous scene to unlock this one.');
        return;
      }
      sfx.playClick();
      startScene(i);
    });
    grid.appendChild(card);
  });
  $('levels-total-score').textContent = String(game.totalScore);
  $('levels-total-stars').textContent = `${totalStars}/30`;
}

function refreshWinScreen() {
  const b = game.scoreBreakdown();
  $('won-title').textContent = `All ${b.finds} differences found`;
  $('won-stars').innerHTML = starRow(b.stars);
  $('bd-finds').textContent = String(b.findPoints);
  $('bd-streak').textContent = `+${b.streakBonus}`;
  $('bd-time').textContent = `+${b.timeBonus} (${b.timeLeft}s left)`;
  $('bd-hints').textContent = b.hintsUsed ? `−${b.hintCost} (${b.hintsUsed})` : '0';
  $('bd-mistakes').textContent = String(b.mistakes);
  $('bd-total').textContent = String(b.total);
  $('btn-next').textContent = game.sceneIndex + 1 < SCENES.length ? 'Next scene' : 'Finish journey';
}

function refreshTimeUpScreen() {
  $('timeup-text').textContent = `You found ${game.foundCount} of ${game.totalDifferences} differences in ${game.scene.name}.`;
}

function syncScreen() {
  if (game.screen === 'title') showScreen('title');
  else if (game.screen === 'levels') { buildLevelGrid(); showScreen('levels'); }
  else if (game.screen === 'paused') showScreen('paused');
  else if (game.screen === 'won') { refreshWinScreen(); showScreen('won'); }
  else if (game.screen === 'timeup') { refreshTimeUpScreen(); showScreen('timeup'); }
  else showScreen('none');
  refreshHud();
}

function startScene(index) {
  if (!game.startScene(index)) return;
  focus.visible = false;
  setMessage(`Scene ${index + 1} of 10 — find all 7 differences in <strong>${game.scene.name}</strong>.`);
  syncScreen();
}

function guess(panel, point) {
  if (game.screen !== 'playing') return;
  focus.panel = panel;
  focus.x = point.x;
  focus.y = point.y;
  const before = game.screen;
  const outcome = game.clickAt(point.x, point.y);
  if (outcome.result === 'found') {
    sfx.playFound(game.streak);
    const gained = 100 + outcome.bonus;
    setMessage(`<span class="found-label">Found:</span> ${outcome.difference.label} (+${gained}) — ${game.remaining} to go.`);
    if (game.screen === 'won') {
      sfx.playWin();
      game.saveProgress(window.localStorage);
      setMessage(`<span class="found-label">Scene complete!</span> All 7 differences found in ${game.scene.name}.`);
    }
  } else if (outcome.result === 'mistake') {
    sfx.playMistake();
    setMessage('<span class="mistake-label">Not there.</span> Five seconds gone — keep looking.');
    if (game.screen === 'timeup') sfx.playTimeUp();
  } else if (outcome.result === 'already') {
    setMessage('Already marked — that one is found.');
  }
  if (game.screen !== before) syncScreen();
  else refreshHud();
}

function useHint() {
  const target = game.useHint();
  if (!target) return;
  sfx.playHint();
  setMessage('The golden rings pulse around one unfound difference. (−50 points)');
  refreshHud();
}

function togglePause() {
  if (game.screen === 'playing') { game.pause(); sfx.playClick(); syncScreen(); }
  else if (game.screen === 'paused') { game.resume(); sfx.playClick(); syncScreen(); }
}

function toggleMagnifier() {
  magnifierOn = !magnifierOn;
  if (!magnifierOn) lens.hidden = true;
  sfx.playClick();
  refreshHud();
}

function drawLens(panel, point, event) {
  if (!magnifierOn || game.screen !== 'playing') { lens.hidden = true; return; }
  const src = panel === 'left' ? leftCanvas : rightCanvas;
  const stageRect = $('stage').getBoundingClientRect();
  lens.hidden = false;
  lens.style.left = `${event.clientX - stageRect.left - 90}px`;
  lens.style.top = `${event.clientY - stageRect.top - 90}px`;
  const half = 45;
  lensCtx.clearRect(0, 0, 180, 180);
  lensCtx.drawImage(
    src,
    (point.x - half) * 2, (point.y - half) * 2, half * 4, half * 4,
    0, 0, 180, 180,
  );
  lensCtx.strokeStyle = 'rgba(255,209,102,0.9)';
  lensCtx.lineWidth = 2;
  lensCtx.beginPath();
  lensCtx.moveTo(90, 78); lensCtx.lineTo(90, 102);
  lensCtx.moveTo(78, 90); lensCtx.lineTo(102, 90);
  lensCtx.stroke();
}

function drawPanels() {
  const scene = game.scene;
  const hintTarget = game.hintTargetId
    ? scene.differences.find((d) => d.id === game.hintTargetId)
    : null;
  const mistakeAge = game.lastMistakeAt ? game.elapsed - game.lastMistakeAt.t : 99;
  const base = {
    found: game.found,
    hintTarget,
    hintPulseT: game.hintPulseT,
    mistake: game.lastMistakeAt,
    mistakeAge,
  };
  leftCtx.setTransform(2, 0, 0, 2, 0, 0);
  drawPanel(leftCtx, scene, scene.elements, {
    ...base,
    focus: focus.visible && focus.panel === 'left' ? focus : null,
  });
  rightCtx.setTransform(2, 0, 0, 2, 0, 0);
  drawPanel(rightCtx, scene, rightElements(scene), {
    ...base,
    focus: focus.visible && focus.panel === 'right' ? focus : null,
  });
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!frozen) {
    const before = game.screen;
    game.tick(dt);
    if (game.screen !== before) {
      if (game.screen === 'timeup') sfx.playTimeUp();
      syncScreen();
    } else if (game.screen === 'playing') {
      refreshHud();
    }
  }
  drawPanels();
  requestAnimationFrame(frame);
}

// ---------- Shot poses: fixed states for screenshots ----------

function findFirst(n) {
  const diffs = game.scene.differences;
  for (let i = 0; i < n; i += 1) game.clickAt(diffs[i].cx, diffs[i].cy);
}

function applyShot(name) {
  frozen = true;
  if (name === 'cover') {
    game.startScene(0);
    findFirst(3);
    game.timeLeft = 107;
    game.elapsed = 73;
    focus.panel = 'right';
    focus.x = 300;
    focus.y = 210;
    focus.visible = true;
    setMessage(`<span class="found-label">Found:</span> ${game.lastFoundLabel} — 4 to go.`);
  } else if (name === 'hint') {
    game.progress[0] = { stars: 3, bestScore: 940, completed: true };
    game.progress[1] = { stars: 2, bestScore: 860, completed: true };
    game.progress[2] = { stars: 3, bestScore: 990, completed: true };
    game.startScene(3);
    findFirst(2);
    game.useHint();
    game.hintPulseT = 0.55;
    game.timeLeft = 96;
    game.elapsed = 64;
    setMessage('The golden rings pulse around one unfound difference. (−50 points)');
  } else if (name === 'levels') {
    const preset = [
      { stars: 3, bestScore: 940, completed: true },
      { stars: 2, bestScore: 860, completed: true },
      { stars: 3, bestScore: 990, completed: true },
      { stars: 2, bestScore: 870, completed: true },
      { stars: 1, bestScore: 760, completed: true },
    ];
    preset.forEach((p, i) => { game.progress[i] = p; });
    game.totalScore = preset.reduce((s, p) => s + p.bestScore, 0);
    game.startScene(5);
    game.screen = 'levels';
    setMessage('Five scenes complete — the Observation Deck is next.');
  } else if (name === 'win') {
    game.progress[0] = { stars: 3, bestScore: 940, completed: true };
    game.progress[1] = { stars: 2, bestScore: 860, completed: true };
    game.startScene(2);
    game.clickAt(20, 380); // one honest mistake
    findFirst(2);
    game.useHint();
    game.hintCooldown = 0;
    game.timeLeft = 64;
    game.elapsed = 106;
    const rest = game.scene.differences.slice(2);
    for (const d of rest) game.clickAt(d.cx, d.cy);
    setMessage('<span class="found-label">Scene complete!</span> All 7 differences found in Dining Car.');
  } else if (name === 'timeup') {
    game.startScene(1);
    findFirst(4);
    game.timeLeft = 0;
    game.timeUp();
    setMessage('Time up — 3 differences were still hiding.');
  }
  syncScreen();
}

// ---------- Wiring ----------

attachPanelInput(leftCanvas, 'left', {
  onGuess: guess,
  onHover: (panel, point, event) => { hover = { panel, point }; drawLens(panel, point, event); },
  onLeave: () => { hover = null; lens.hidden = true; },
});
attachPanelInput(rightCanvas, 'right', {
  onGuess: guess,
  onHover: (panel, point, event) => { hover = { panel, point }; drawLens(panel, point, event); },
  onLeave: () => { hover = null; lens.hidden = true; },
});

attachKeyboard({
  onMove: (dx, dy) => { if (game.screen === 'playing') focus.move(dx, dy); },
  onSwitchPanel: () => { if (game.screen === 'playing') focus.switchPanel(); },
  onConfirm: () => { if (game.screen === 'playing' && focus.visible) guess(focus.panel, focus); },
  onHint: () => useHint(),
  onPauseToggle: () => togglePause(),
  onMagnifierToggle: () => toggleMagnifier(),
});

$('btn-play').addEventListener('click', () => { sfx.playClick(); startScene(0); });
$('btn-levels-title').addEventListener('click', () => { sfx.playClick(); game.screen = 'levels'; syncScreen(); });
$('btn-levels').addEventListener('click', () => { sfx.playClick(); game.screen = 'levels'; syncScreen(); });
$('btn-levels-back').addEventListener('click', () => {
  sfx.playClick();
  game.screen = game.foundCount || game.elapsed ? 'playing' : 'title';
  if (game.screen === 'playing' && game.timeLeft <= 0) game.screen = 'title';
  syncScreen();
});
$('btn-hint').addEventListener('click', useHint);
$('btn-magnifier').addEventListener('click', toggleMagnifier);
$('btn-pause').addEventListener('click', togglePause);
$('btn-resume').addEventListener('click', togglePause);
$('btn-pause-levels').addEventListener('click', () => { game.screen = 'levels'; syncScreen(); });
$('btn-sound').addEventListener('click', (event) => {
  const nowMuted = sfx.setMuted(!sfx.isMuted());
  event.target.textContent = nowMuted ? 'Sound off' : 'Sound on';
  if (!nowMuted) sfx.playClick();
});
$('btn-next').addEventListener('click', () => {
  sfx.playClick();
  if (!game.nextScene()) { game.screen = 'levels'; }
  syncScreen();
  if (game.screen === 'playing') setMessage(`Scene ${game.sceneIndex + 1} of 10 — find all 7 differences in <strong>${game.scene.name}</strong>.`);
});
$('btn-won-levels').addEventListener('click', () => { game.screen = 'levels'; syncScreen(); });
$('btn-won-replay').addEventListener('click', () => startScene(game.sceneIndex));
$('btn-retry').addEventListener('click', () => startScene(game.sceneIndex));
$('btn-timeup-levels').addEventListener('click', () => { game.screen = 'levels'; syncScreen(); });

if (shotMode) applyShot(shotMode);
else {
  game.startScene(0);
  game.screen = 'title';
  syncScreen();
}
drawPanels();
requestAnimationFrame(frame);

// A small handle for automated play-testing in a real browser.
window.MidnightSleeper = { game, SCENES, startScene, guess, PANEL_W, PANEL_H };
