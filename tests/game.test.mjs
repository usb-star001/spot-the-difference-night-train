// game.test.mjs — headless rules tests for The Midnight Sleeper.
// Run: node tests/game.test.mjs
// Covers every scene: declared vs applied differences, find on click, mistake
// away from all differences, counter, win, time-up, hint targeting and stars.

import assert from 'node:assert/strict';
import { SCENES, TOTAL_DIFFERENCES, applyDifferences, rightElements, PANEL_W, PANEL_H } from '../game/src/scenes.js';
import { SpotGame, starsForResult, POINTS_PER_FIND, HINT_COST, MISTAKE_TIME_PENALTY_SEC } from '../game/src/logic.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

// --- Scene data integrity -------------------------------------------------

check('there are exactly 10 scenes and 70 differences', () => {
  assert.equal(SCENES.length, 10);
  assert.equal(TOTAL_DIFFERENCES, 70);
});

for (const scene of SCENES) {
  check(`${scene.id}: 7 declared differences, all applied to the right picture`, () => {
    assert.equal(scene.differences.length, 7);
    const right = rightElements(scene);
    const leftIds = new Set(scene.elements.map((e) => e.id));
    const rightIds = new Set(right.map((e) => e.id));
    for (const d of scene.differences) {
      assert.ok(d.cx >= 0 && d.cx <= PANEL_W && d.cy >= 0 && d.cy <= PANEL_H, `${d.id} centre in panel`);
      assert.ok(d.r >= 20 && d.r <= 48, `${d.id} radius fair`);
      assert.ok(d.label.length > 8, `${d.id} has a label`);
      if (d.type === 'missing') assert.ok(!rightIds.has(d.target), `${d.id} removed`);
      if (d.type === 'added') assert.ok(rightIds.has(d.element.id) && !leftIds.has(d.element.id), `${d.id} added`);
      if (!['missing', 'added'].includes(d.type)) {
        const before = scene.elements.find((e) => e.id === d.target);
        const after = right.find((e) => e.id === d.target);
        assert.ok(before && after, `${d.id} target exists both sides`);
        assert.notDeepEqual(after, before, `${d.id} changes its element`);
      }
    }
    // No undeclared changes: every right element not targeted equals its left twin.
    const targeted = new Set(scene.differences.map((d) => d.target).filter(Boolean));
    for (const e of right) {
      if (targeted.has(e.id)) continue;
      const twin = scene.elements.find((x) => x.id === e.id);
      if (twin) assert.deepEqual(e, twin, `${e.id} unchanged`);
    }
  });

  check(`${scene.id}: difference centres are separated and kinds are varied`, () => {
    const ds = scene.differences;
    for (let i = 0; i < ds.length; i += 1) {
      for (let j = i + 1; j < ds.length; j += 1) {
        const dist = Math.hypot(ds[i].cx - ds[j].cx, ds[i].cy - ds[j].cy);
        assert.ok(dist > 34, `${ds[i].id} vs ${ds[j].id} too close (${dist.toFixed(0)}px)`);
      }
    }
    const kinds = new Set(ds.map((d) => d.type));
    assert.ok(kinds.size >= 4, `varied kinds, got ${[...kinds].join(',')}`);
  });

  check(`${scene.id}: applying differences one by one never throws`, () => {
    let list = scene.elements;
    for (const d of scene.differences) list = applyDifferences(list, [d]);
    assert.equal(list.length, rightElements(scene).length);
  });
}

// --- Gameplay rules ---------------------------------------------------------

check('clicking each difference centre finds it and the counter decrements', () => {
  const game = new SpotGame();
  assert.equal(game.startScene(0), true);
  assert.equal(game.remaining, 7);
  game.scene.differences.forEach((d, i) => {
    const out = game.clickAt(d.cx, d.cy);
    assert.equal(out.result, 'found', d.id);
    assert.equal(game.foundCount, i + 1);
    assert.equal(game.remaining, 7 - (i + 1));
  });
  assert.equal(game.screen, 'won');
});

check('a click away from every difference is a mistake costing time', () => {
  const game = new SpotGame();
  game.startScene(0);
  const before = game.timeLeft;
  const out = game.clickAt(4, 396);
  assert.equal(out.result, 'mistake');
  assert.equal(game.mistakes, 1);
  assert.equal(game.timeLeft, before - MISTAKE_TIME_PENALTY_SEC);
  assert.equal(game.streak, 0);
});

check('clicking an already-found difference is not a mistake', () => {
  const game = new SpotGame();
  game.startScene(0);
  const d = game.scene.differences[0];
  game.clickAt(d.cx, d.cy);
  const out = game.clickAt(d.cx, d.cy);
  assert.equal(out.result, 'already');
  assert.equal(game.mistakes, 0);
});

check('scoring: 100 per find plus streak bonus, time bonus on win', () => {
  const game = new SpotGame();
  game.startScene(0);
  const [a, b] = game.scene.differences;
  game.clickAt(a.cx, a.cy);
  assert.equal(game.score, POINTS_PER_FIND);
  game.clickAt(b.cx, b.cy);
  assert.equal(game.score, 100 + 110);
  game.timeLeft = 50;
  for (const d of game.scene.differences.slice(2)) game.clickAt(d.cx, d.cy);
  assert.equal(game.screen, 'won');
  const bd = game.scoreBreakdown();
  assert.equal(bd.findPoints, 700);
  assert.equal(bd.streakBonus, 210);
  assert.equal(bd.timeBonus, 100);
  assert.equal(bd.total, 1010);
});

check('hint targets an unfound difference, costs points, then cools down', () => {
  const game = new SpotGame();
  game.startScene(0);
  const first = game.scene.differences[0];
  game.clickAt(first.cx, first.cy);
  const target = game.useHint();
  assert.ok(target && target.id !== first.id && !game.found.has(target.id));
  assert.equal(game.score, POINTS_PER_FIND - HINT_COST);
  assert.equal(game.useHint(), null, 'cooldown blocks a second hint');
  game.tick(9);
  assert.ok(game.useHint(), 'hint ready after cooldown');
});

check('timer expiry triggers the time-up state and locks input', () => {
  const game = new SpotGame();
  game.startScene(0);
  game.tick(game.scene.timeLimit + 1);
  assert.equal(game.screen, 'timeup');
  assert.equal(game.clickAt(game.scene.differences[0].cx, game.scene.differences[0].cy).result, 'ignored');
});

check('pause freezes the timer and resume restarts it', () => {
  const game = new SpotGame();
  game.startScene(0);
  game.pause();
  const t = game.timeLeft;
  game.tick(10);
  assert.equal(game.timeLeft, t);
  game.resume();
  game.tick(2);
  assert.equal(game.timeLeft, t - 2);
});

check('stars: clean fast run earns 3, sloppy run earns 1', () => {
  assert.equal(starsForResult({ mistakes: 0, hintsUsed: 0, timeLeft: 100, timeLimit: 180 }), 3);
  assert.equal(starsForResult({ mistakes: 1, hintsUsed: 1, timeLeft: 40, timeLimit: 180 }), 2);
  assert.equal(starsForResult({ mistakes: 6, hintsUsed: 3, timeLeft: 5, timeLimit: 180 }), 1);
});

check('winning unlocks the next scene and records stars and best score', () => {
  const game = new SpotGame();
  assert.equal(game.isUnlocked(1), false);
  assert.equal(game.startScene(1), false, 'locked scene refuses to start');
  game.startScene(0);
  for (const d of game.scene.differences) game.clickAt(d.cx, d.cy);
  assert.equal(game.screen, 'won');
  assert.equal(game.progress[0].completed, true);
  assert.ok(game.progress[0].stars >= 1);
  assert.equal(game.isUnlocked(1), true);
  assert.equal(game.nextScene(), true);
  assert.equal(game.sceneIndex, 1);
  assert.equal(game.screen, 'playing');
});

check('every scene is winnable by clicking its 7 centres in order', () => {
  const game = new SpotGame();
  for (let i = 0; i < SCENES.length; i += 1) {
    assert.equal(game.startScene(i), true, `scene ${i} starts`);
    for (const d of game.scene.differences) {
      assert.equal(game.clickAt(d.cx, d.cy).result, 'found', `${game.scene.id} ${d.id}`);
    }
    assert.equal(game.screen, 'won', `${game.scene.id} won`);
    assert.equal(game.remaining, 0);
  }
  assert.equal(game.totalScore, game.progress.reduce((s, p) => s + p.bestScore, 0));
  assert.ok(game.totalScore > 7000, `total score ${game.totalScore}`);
});

check('mistakes can run the clock out into time-up', () => {
  const game = new SpotGame();
  game.startScene(0);
  game.timeLeft = 12;
  game.clickAt(4, 396);
  game.clickAt(4, 396);
  assert.equal(game.screen, 'playing');
  game.clickAt(4, 396);
  assert.equal(game.screen, 'timeup');
});

console.log(`\n${passed} checks passed — 10 scenes, 70 differences, all rules verified.`);
