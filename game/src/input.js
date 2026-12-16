// input.js — pointer and keyboard input for The Midnight Sleeper.
// Pointer positions become panel coordinates (560x400) whatever the display
// size; the keyboard moves a dashed focus ring and Enter confirms a guess.

import { PANEL_W, PANEL_H } from './scenes.js';

export function panelPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * PANEL_W;
  const y = ((event.clientY - rect.top) / rect.height) * PANEL_H;
  return {
    x: Math.max(0, Math.min(PANEL_W, x)),
    y: Math.max(0, Math.min(PANEL_H, y)),
  };
}

export function attachPanelInput(canvas, panelName, handlers) {
  canvas.addEventListener('pointerdown', (event) => {
    handlers.onGuess(panelName, panelPoint(canvas, event));
  });
  canvas.addEventListener('pointermove', (event) => {
    handlers.onHover(panelName, panelPoint(canvas, event), event);
  });
  canvas.addEventListener('pointerleave', () => handlers.onLeave(panelName));
}

export class FocusRing {
  constructor() {
    this.panel = 'left';
    this.x = PANEL_W / 2;
    this.y = PANEL_H / 2;
    this.visible = false;
  }

  move(dx, dy) {
    this.visible = true;
    this.x = Math.max(8, Math.min(PANEL_W - 8, this.x + dx));
    this.y = Math.max(8, Math.min(PANEL_H - 8, this.y + dy));
  }

  switchPanel() {
    this.visible = true;
    this.panel = this.panel === 'left' ? 'right' : 'left';
  }
}

export function attachKeyboard(handlers) {
  window.addEventListener('keydown', (event) => {
    const k = event.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { handlers.onMove(-16, 0); event.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { handlers.onMove(16, 0); event.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') { handlers.onMove(0, -16); event.preventDefault(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { handlers.onMove(0, 16); event.preventDefault(); }
    else if (k === 'Tab') { handlers.onSwitchPanel(); event.preventDefault(); }
    else if (k === 'Enter' || k === ' ') { handlers.onConfirm(); event.preventDefault(); }
    else if (k === 'h' || k === 'H') handlers.onHint();
    else if (k === 'p' || k === 'P' || k === 'Escape') handlers.onPauseToggle();
    else if (k === 'm' || k === 'M') handlers.onMagnifierToggle();
  });
}
