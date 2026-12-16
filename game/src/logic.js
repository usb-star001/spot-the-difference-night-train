// logic.js — pure game rules for The Midnight Sleeper: finding, scoring, timer,
// hints, streaks, stars and scene progression. No DOM here, so Node tests drive
// exactly the rules the browser plays.

import { SCENES } from './scenes.js';

export const POINTS_PER_FIND = 100;
export const STREAK_BONUS_PER = 10;
export const HINT_COST = 50;
export const HINT_COOLDOWN_SEC = 8;
export const MISTAKE_TIME_PENALTY_SEC = 5;
export const TIME_BONUS_PER_SEC = 2;

export function starsForResult({ mistakes, hintsUsed, timeLeft, timeLimit }) {
  if (mistakes === 0 && hintsUsed === 0 && timeLeft >= timeLimit * 0.35) return 3;
  if (mistakes <= 2 && hintsUsed <= 1) return 2;
  return 1;
}

export class SpotGame {
  constructor(scenes = SCENES) {
    this.scenes = scenes;
    this.progress = scenes.map(() => ({ stars: 0, bestScore: 0, completed: false }));
    this.totalScore = 0;
    this.screen = 'title'; // title | levels | playing | paused | won | timeup
    this.sceneIndex = 0;
    this.resetSceneState();
  }

  resetSceneState() {
    this.found = new Set();
    this.mistakes = 0;
    this.hintsUsed = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.score = 0;
    this.streakBonusTotal = 0;
    this.hintCostTotal = 0;
    this.timeLeft = 0;
    this.hintCooldown = 0;
    this.hintTargetId = null;
    this.hintPulseT = 0;
    this.lastFoundLabel = '';
    this.lastMistakeAt = null;
    this.elapsed = 0;
  }

  get scene() {
    return this.scenes[this.sceneIndex];
  }

  get totalDifferences() {
    return this.scene.differences.length;
  }

  get foundCount() {
    return this.found.size;
  }

  get remaining() {
    return this.totalDifferences - this.foundCount;
  }

  isUnlocked(index) {
    if (index === 0) return true;
    return this.progress[index - 1].completed;
  }

  startScene(index) {
    if (index < 0 || index >= this.scenes.length) return false;
    if (!this.isUnlocked(index)) return false;
    this.sceneIndex = index;
    this.resetSceneState();
    this.timeLeft = this.scene.timeLimit;
    this.screen = 'playing';
    return true;
  }

  // A click at panel coordinates (x, y) on either picture. Returns what happened.
  clickAt(x, y) {
    if (this.screen !== 'playing') return { result: 'ignored' };
    const hit = this.scene.differences.find(
      (d) => !this.found.has(d.id) && Math.hypot(x - d.cx, y - d.cy) <= d.r,
    );
    if (hit) {
      this.found.add(hit.id);
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const bonus = (this.streak - 1) * STREAK_BONUS_PER;
      this.streakBonusTotal += bonus;
      this.score += POINTS_PER_FIND + bonus;
      this.lastFoundLabel = hit.label;
      if (this.hintTargetId === hit.id) this.hintTargetId = null;
      if (this.remaining === 0) this.winScene();
      return { result: 'found', difference: hit, bonus };
    }
    const already = this.scene.differences.find(
      (d) => this.found.has(d.id) && Math.hypot(x - d.cx, y - d.cy) <= d.r,
    );
    if (already) return { result: 'already', difference: already };
    this.mistakes += 1;
    this.streak = 0;
    this.timeLeft = Math.max(0, this.timeLeft - MISTAKE_TIME_PENALTY_SEC);
    this.lastMistakeAt = { x, y, t: this.elapsed };
    if (this.timeLeft <= 0) this.timeUp();
    return { result: 'mistake' };
  }

  useHint() {
    if (this.screen !== 'playing') return null;
    if (this.hintCooldown > 0) return null;
    const target = this.scene.differences.find((d) => !this.found.has(d.id));
    if (!target) return null;
    this.hintsUsed += 1;
    const deducted = Math.min(HINT_COST, this.score);
    this.hintCostTotal += deducted;
    this.score -= deducted;
    this.hintCooldown = HINT_COOLDOWN_SEC;
    this.hintTargetId = target.id;
    this.hintPulseT = 0;
    return target;
  }

  tick(dt) {
    if (this.screen !== 'playing') return;
    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.hintCooldown > 0) this.hintCooldown = Math.max(0, this.hintCooldown - dt);
    if (this.hintTargetId) this.hintPulseT += dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.timeUp();
    }
  }

  pause() {
    if (this.screen === 'playing') this.screen = 'paused';
  }

  resume() {
    if (this.screen === 'paused') this.screen = 'playing';
  }

  winScene() {
    const timeBonus = Math.round(this.timeLeft) * TIME_BONUS_PER_SEC;
    this.score += timeBonus;
    this.timeBonus = timeBonus;
    const stars = starsForResult({
      mistakes: this.mistakes,
      hintsUsed: this.hintsUsed,
      timeLeft: this.timeLeft,
      timeLimit: this.scene.timeLimit,
    });
    this.starsEarned = stars;
    const p = this.progress[this.sceneIndex];
    p.completed = true;
    p.stars = Math.max(p.stars, stars);
    p.bestScore = Math.max(p.bestScore, this.score);
    this.totalScore = this.progress.reduce((sum, x) => sum + x.bestScore, 0);
    this.screen = 'won';
  }

  timeUp() {
    if (this.screen === 'won') return;
    this.screen = 'timeup';
  }

  nextScene() {
    if (this.sceneIndex + 1 < this.scenes.length) return this.startScene(this.sceneIndex + 1);
    this.screen = 'levels';
    return false;
  }

  scoreBreakdown() {
    return {
      finds: this.foundCount,
      findPoints: this.foundCount * POINTS_PER_FIND,
      streakBonus: this.streakBonusTotal,
      hintCost: this.hintCostTotal,
      timeBonus: this.timeBonus ?? 0,
      mistakes: this.mistakes,
      hintsUsed: this.hintsUsed,
      bestStreak: this.bestStreak,
      timeLeft: Math.round(this.timeLeft),
      total: this.score,
      stars: this.starsEarned ?? 0,
    };
  }

  saveProgress(storage) {
    try {
      storage.setItem('midnight-sleeper-progress', JSON.stringify(this.progress));
    } catch { /* storage unavailable: progress stays in memory */ }
  }

  loadProgress(storage) {
    try {
      const raw = storage.getItem('midnight-sleeper-progress');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === this.scenes.length) this.progress = parsed;
      this.totalScore = this.progress.reduce((sum, x) => sum + (x.bestScore || 0), 0);
    } catch { /* keep fresh progress */ }
  }
}
