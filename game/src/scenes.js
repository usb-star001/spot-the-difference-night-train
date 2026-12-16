// scenes.js — the ten Midnight Sleeper scenes: element lists and difference lists.
// A scene is a list of drawable elements. The right-hand picture is never drawn by
// hand: applyDifferences() derives it from the left-hand element list, so the two
// pictures differ only where a difference says they do.

export const PANEL_W = 560;
export const PANEL_H = 400;

function el(id, kind, x, y, opts = {}) {
  return { id, kind, x, y, s: 1, ...opts };
}

function diff(id, type, target, cx, cy, r, label, change = {}) {
  return { id, type, target, cx, cy, r, label, ...change };
}

// Applies one difference to a copy of the element list and returns the new list.
export function applyDifference(elements, d) {
  const list = elements.map((e) => ({ ...e }));
  if (d.type === 'added') {
    list.push({ ...d.element });
    return list;
  }
  const i = list.findIndex((e) => e.id === d.target);
  if (i < 0) throw new Error(`difference ${d.id} targets missing element ${d.target}`);
  if (d.type === 'missing') {
    list.splice(i, 1);
    return list;
  }
  const e = list[i];
  if (d.type === 'color') e.color = d.to;
  else if (d.type === 'color2') e.color2 = d.to;
  else if (d.type === 'moved') { e.x += d.dx; e.y += d.dy; }
  else if (d.type === 'size') e.s = (e.s ?? 1) * d.factor;
  else if (d.type === 'pattern') e.n = d.to;
  else if (d.type === 'text') e.text = d.to;
  else if (d.type === 'angle') e.angle = d.to;
  else if (d.type === 'flag') e[d.key] = d.to;
  else throw new Error(`unknown difference type ${d.type}`);
  return list;
}

export function applyDifferences(elements, differences) {
  return differences.reduce((list, d) => applyDifference(list, d), elements.map((e) => ({ ...e })));
}

export function rightElements(scene) {
  return applyDifferences(scene.elements, scene.differences);
}

const SCENE_1 = {
  id: 'platform',
  name: 'Platform at Dusk',
  subtitle: 'The Midnight Sleeper waits under a violet sky',
  timeLimit: 180,
  tier: 'Easy',
  sky: ['#2b2350', '#7a4a7e', '#e88ca0'],
  elements: [
    el('sky', 'sky', 0, 0, { stars: 46, seed: 11 }),
    el('moon', 'moon', 478, 58, { s: 1 }),
    el('hills', 'hills', 0, 210, { color: '#3a2d5e' }),
    el('carriage', 'carriage', 26, 128, { color: '#7a2e3f', color2: '#f2c14e' }),
    el('win1', 'trainWindow', 66, 150, { color: '#ffd98a', n: 0 }),
    el('win2', 'trainWindow', 142, 150, { color: '#ffd98a', n: 1 }),
    el('win3', 'trainWindow', 218, 150, { color: '#ffd98a', n: 0 }),
    el('door', 'trainDoor', 296, 146, { color: '#5e2231' }),
    el('sign', 'sign', 120, 92, { text: 'MIDNIGHT LINE', color: '#20304a', color2: '#f7e8c3' }),
    el('platSign', 'sign', 452, 128, { text: 'PLATFORM 1', color: '#20304a', color2: '#f7e8c3', s: 0.72 }),
    el('platform', 'platform', 0, 262, { color: '#4c4364' }),
    el('track', 'track', 0, 356, {}),
    el('lampL', 'lampPost', 392, 196, { color: '#7fe3d0' }),
    el('lampR', 'lampPost', 516, 196, { color: '#7fe3d0' }),
    el('clock', 'clock', 352, 128, { angle: 5, n: 1 }),
    el('bench', 'bench', 420, 292, { color: '#6b4a2f' }),
    el('person', 'person', 352, 252, { color: '#2e6f8e', color2: '#20304a', hat: true }),
    el('caseBig', 'suitcase', 96, 292, { color: '#a85832', n: 2 }),
    el('caseSmall', 'suitcase', 110, 262, { color: '#2e6f8e', n: 1, s: 0.66 }),
    el('trolley', 'trolley', 196, 286, { color: '#8a8f9a' }),
    el('pot1', 'plantPot', 30, 300, { color: '#b5542d', n: 5 }),
    el('pot2', 'plantPot', 520, 306, { color: '#b5542d', n: 4 }),
  ],
  differences: [
    diff('s1d1', 'color', 'lampR', 516, 168, 30, 'The far lamp glows amber, not teal', { to: '#ffb347' }),
    diff('s1d2', 'angle', 'clock', 352, 128, 30, 'The station clock shows a later minute', { to: 35 }),
    diff('s1d3', 'missing', 'caseSmall', 110, 262, 32, 'The small blue suitcase is gone', {}),
    diff('s1d4', 'text', 'platSign', 452, 128, 34, 'The sign reads PLATFORM 7', { to: 'PLATFORM 7' }),
    diff('s1d5', 'added', null, 452, 282, 30, 'A cat has settled on the bench', { element: el('cat', 'cat', 452, 282, { color: '#e8a04c' }) }),
    diff('s1d6', 'color', 'win2', 142, 150, 30, 'The middle window curtain turned rose', { to: '#ff9db0' }),
    diff('s1d7', 'moved', 'trolley', 236, 286, 34, 'The luggage trolley rolled along the platform', { dx: 40, dy: 0 }),
  ],
};

const SCENE_2 = {
  id: 'ticket-hall',
  name: 'The Ticket Hall',
  subtitle: 'Last departures chalked up before midnight',
  timeLimit: 180,
  tier: 'Easy',
  sky: ['#3a2c4e', '#5e4470', '#8a6a9a'],
  elements: [
    el('wall', 'hallWall', 0, 0, { color: '#6a5570' }),
    el('arch1', 'archWindow', 36, 36, { color: '#ffd98a', moon: true }),
    el('arch2', 'archWindow', 452, 36, { color: '#ffd98a', moon: false }),
    el('board', 'board', 196, 44, { text: '23:10 NORTH', color: '#1d2733' }),
    el('clock', 'clock', 280, 144, { angle: 50, n: 11 }),
    el('poster1', 'poster', 52, 168, { color: '#c9503c', text: 'SEASIDE' }),
    el('poster2', 'poster', 478, 168, { color: '#2e6f8e', text: 'PEAKS', s: 0.9 }),
    el('counter', 'counter', 150, 236, { color: '#5e3d24' }),
    el('clerk', 'person', 250, 196, { color: '#7a2e3f', color2: '#f2c14e', hat: false }),
    el('bell', 'bell', 318, 232, { color: '#f2c14e' }),
    el('queue1', 'person', 388, 238, { color: '#2e6f8e', color2: '#e88ca0', hat: true, scarf: '#e8c84c' }),
    el('queue2', 'person', 448, 242, { color: '#4a7a4f', color2: '#20304a', hat: false }),
    el('bench', 'bench', 52, 306, { color: '#6b4a2f' }),
    el('plant', 'plantPot', 512, 300, { color: '#b5542d', n: 6, s: 1.2 }),
    el('case1', 'suitcase', 404, 312, { color: '#a85832', n: 2 }),
    el('case2', 'suitcase', 128, 318, { color: '#7a2e3f', n: 1, s: 0.8 }),
    el('lamp', 'hangLamp', 280, 8, { color: '#ffd98a' }),
    el('floor', 'floor', 0, 348, { color: '#4c3a52' }),
  ],
  differences: [
    diff('s2d1', 'text', 'board', 280, 76, 40, 'The north train now leaves at 23:40', { to: '23:40 NORTH' }),
    diff('s2d2', 'color', 'poster1', 52, 196, 34, 'The seaside poster turned teal', { to: '#2e8e7a' }),
    diff('s2d3', 'missing', 'plant', 512, 300, 32, 'The tall plant by the wall is gone', {}),
    diff('s2d4', 'added', null, 92, 322, 28, 'A cat is hiding under the bench', { element: el('cat', 'cat', 92, 322, { color: '#5a5a6e', s: 0.8 }) }),
    diff('s2d5', 'color', 'bell', 318, 232, 26, 'The counter bell turned silver', { to: '#cfd6e4' }),
    diff('s2d6', 'flag', 'queue1', 388, 226, 28, 'Her scarf turned rose', { key: 'scarf', to: '#e88ca0' }),
    diff('s2d7', 'moved', 'case2', 128, 290, 32, 'The red suitcase was lifted onto the bench side', { dx: 0, dy: -28 }),
  ],
};

const SCENE_3 = {
  id: 'dining-car',
  name: 'Dining Car',
  subtitle: 'Soup, lamplight, and the night rolling past',
  timeLimit: 170,
  tier: 'Easy',
  sky: ['#40284a', '#6a3d5e', '#a05a6a'],
  elements: [
    el('wall', 'carWall', 0, 0, { color: '#7a4a52' }),
    el('winL', 'carWindow', 30, 44, { color: '#2b2350', n: 20, seed: 7 }),
    el('winR', 'carWindow', 428, 44, { color: '#2b2350', n: 20, seed: 7 }),
    el('menu', 'menuBoard', 238, 40, { text: 'SOUP', color: '#1d2733' }),
    el('lamp1', 'hangLamp', 120, 6, { color: '#ffd98a' }),
    el('lamp2', 'hangLamp', 440, 6, { color: '#ffd98a' }),
    el('tableL', 'diningTable', 84, 236, { color: '#f3ead8' }),
    el('tableR', 'diningTable', 392, 236, { color: '#f3ead8' }),
    el('cupL', 'cup', 104, 226, { color: '#2e6f8e' }),
    el('cupR', 'cup', 412, 226, { color: '#c9503c' }),
    el('teapot', 'teapot', 452, 222, { color: '#cfd6e4' }),
    el('vase', 'vase', 140, 210, { color: '#2e8e7a', n: 3 }),
    el('waiter', 'person', 280, 208, { color: '#20304a', color2: '#f3ead8', hat: false }),
    el('chairL', 'chair', 40, 262, { color: '#6b4a2f' }),
    el('chairR', 'chair', 492, 262, { color: '#6b4a2f' }),
    el('plateL', 'plate', 150, 240, { color: '#f7f2e4' }),
    el('floor', 'floor', 0, 330, { color: '#50323e' }),
  ],
  differences: [
    diff('s3d1', 'color', 'cupL', 104, 226, 26, 'The left cup turned green', { to: '#4a7a4f' }),
    diff('s3d2', 'missing', 'teapot', 452, 222, 30, 'The teapot has been taken away', {}),
    diff('s3d3', 'pattern', 'vase', 140, 200, 30, 'The vase now holds five flowers', { to: 5 }),
    diff('s3d4', 'text', 'menu', 280, 66, 36, 'Tonight the menu says STEW', { to: 'STEW' }),
    diff('s3d5', 'color', 'lamp2', 440, 34, 28, 'The right lamp glows rose', { to: '#ff9db0' }),
    diff('s3d6', 'added', null, 356, 250, 28, 'A book was left on the right table', { element: el('book', 'book', 356, 250, { color: '#7a2e3f' }) }),
    diff('s3d7', 'moved', 'chairL', 40, 292, 30, 'The left chair was pulled out', { dx: 0, dy: 30 }),
  ],
};

const SCENE_4 = {
  id: 'sleeper-cabin',
  name: 'Sleeper Cabin',
  subtitle: 'Two bunks, one reading lamp, miles of dark',
  timeLimit: 160,
  tier: 'Medium',
  sky: ['#2e2448', '#4a3866', '#6a5484'],
  elements: [
    el('wall', 'carWall', 0, 0, { color: '#5e4a72' }),
    el('win', 'carWindow', 392, 40, { color: '#1d1838', n: 26, seed: 21, moon: true }),
    el('curtain', 'curtain', 392, 40, { color: '#7a2e3f', n: 2 }),
    el('bunkTop', 'bunk', 36, 110, { color: '#2e6f8e', n: 4 }),
    el('bunkLow', 'bunk', 36, 230, { color: '#7a2e3f', n: 4 }),
    el('pillowTop', 'pillow', 58, 104, { color: '#f3ead8' }),
    el('pillowLow', 'pillow', 58, 224, { color: '#f3ead8' }),
    el('sideTable', 'sideTable', 302, 212, { color: '#5e3d24' }),
    el('lamp', 'readingLamp', 300, 150, { color: '#ffd98a' }),
    el('book', 'book', 300, 196, { color: '#2e8e7a', s: 1.1 }),
    el('picture', 'picture', 238, 58, { color: '#f2c14e', n: 1 }),
    el('case', 'suitcase', 120, 322, { color: '#a85832', n: 2 }),
    el('cat', 'cat', 196, 238, { color: '#e8a04c' }),
    el('shelf', 'shelf', 330, 250, { color: '#6b4a2f' }),
    el('cupShelf', 'cup', 352, 240, { color: '#c9503c', s: 0.8 }),
    el('floor', 'floor', 0, 348, { color: '#3e3052' }),
    el('rug', 'rug', 280, 368, { color: '#7a2e3f' }),
  ],
  differences: [
    diff('s4d1', 'pattern', 'bunkTop', 150, 128, 40, 'The top blanket lost two stripes', { to: 2 }),
    diff('s4d2', 'color', 'pillowLow', 58, 224, 28, 'The lower pillow turned sky blue', { to: '#9fc8e8' }),
    diff('s4d3', 'color', 'lamp', 300, 150, 28, 'The reading lamp is switched off', { to: '#6a6a7a' }),
    diff('s4d4', 'missing', 'book', 300, 196, 28, 'The bedtime book is gone', {}),
    diff('s4d5', 'pattern', 'picture', 238, 58, 30, 'The picture shows three stars now', { to: 3 }),
    diff('s4d6', 'added', null, 268, 330, 28, 'Slippers wait by the lower bunk', { element: el('slippers', 'slippers', 268, 330, { color: '#e88ca0' }) }),
    diff('s4d7', 'pattern', 'curtain', 430, 76, 34, 'The curtain is drawn further open', { to: 5 }),
  ],
};

const SCENE_5 = {
  id: 'luggage-van',
  name: 'Luggage Van',
  subtitle: 'Crates, barrels, and everything the night carries',
  timeLimit: 160,
  tier: 'Medium',
  sky: ['#33284a', '#54406a', '#7a5e84'],
  elements: [
    el('wall', 'vanWall', 0, 0, { color: '#5a4a5e' }),
    el('win', 'smallWindow', 470, 48, { color: '#ffd98a' }),
    el('lantern', 'lantern', 280, 30, { color: '#ffd98a' }),
    el('crate1', 'crate', 40, 250, { color: '#a87a48', text: 'GLASS' }),
    el('crate2', 'crate', 40, 176, { color: '#96703e', text: 'TEA', s: 0.9 }),
    el('crate3', 'crate', 150, 258, { color: '#a87a48', text: 'BOOKS', s: 0.85 }),
    el('barrel1', 'barrel', 420, 252, { color: '#7a5230' }),
    el('barrel2', 'barrel', 478, 252, { color: '#6b4526' }),
    el('casePile', 'suitcase', 262, 286, { color: '#2e6f8e', n: 2 }),
    el('caseTop', 'suitcase', 276, 254, { color: '#7a2e3f', n: 1, s: 0.7 }),
    el('trolley', 'trolley', 350, 292, { color: '#8a8f9a' }),
    el('rope', 'rope', 180, 96, { color: '#c9a86a', n: 3 }),
    el('tags', 'tags', 330, 120, { color: '#f3ead8', n: 3 }),
    el('cat', 'cat', 76, 162, { color: '#5a5a6e' }),
    el('floor', 'floor', 0, 340, { color: '#423448' }),
  ],
  differences: [
    diff('s5d1', 'text', 'crate1', 92, 282, 36, 'The big crate is marked BOOKS now', { to: 'BOOKS' }),
    diff('s5d2', 'missing', 'barrel2', 478, 252, 32, 'One barrel has been unloaded', {}),
    diff('s5d3', 'color', 'lantern', 280, 52, 28, 'The lantern glows green', { to: '#8fe3a0' }),
    diff('s5d4', 'color', 'casePile', 262, 286, 32, 'The big suitcase turned plum', { to: '#7a3a6e' }),
    diff('s5d5', 'added', null, 168, 238, 28, 'A hat rests on the small crate', { element: el('hat', 'hat', 168, 238, { color: '#20304a' }) }),
    diff('s5d6', 'moved', 'rope', 180, 140, 32, 'The rope coil hangs lower', { dx: 0, dy: 44 }),
    diff('s5d7', 'pattern', 'tags', 330, 120, 30, 'Two more luggage tags hang on the string', { to: 5 }),
  ],
};

const SCENE_6 = {
  id: 'observation-deck',
  name: 'Observation Deck',
  subtitle: 'The whole night sky from the rear platform',
  timeLimit: 150,
  tier: 'Medium',
  sky: ['#1d1838', '#33265c', '#54407e'],
  elements: [
    el('sky', 'sky', 0, 0, { stars: 70, seed: 31 }),
    el('moon', 'moon', 96, 66, { s: 1.1 }),
    el('mountains', 'mountains', 0, 190, { color: '#3a2d5e' }),
    el('river', 'river', 0, 300, { color: '#2e5e8e' }),
    el('deck', 'deck', 0, 316, { color: '#4c3a2e' }),
    el('railing', 'railing', 0, 236, { color: '#2b2b3a' }),
    el('lampL', 'deckLamp', 44, 216, { color: '#ffd98a' }),
    el('lampR', 'deckLamp', 502, 216, { color: '#ffd98a' }),
    el('telescope', 'telescope', 330, 252, { color: '#8a6a3a' }),
    el('chair1', 'deckChair', 130, 262, { color: '#7a2e3f' }),
    el('chair2', 'deckChair', 196, 262, { color: '#2e6f8e' }),
    el('person', 'person', 262, 232, { color: '#4a7a4f', color2: '#20304a', hat: true, scarf: '#e8c84c' }),
    el('cup', 'cup', 160, 300, { color: '#f3ead8' }),
    el('sign', 'sign', 420, 120, { text: 'OBSERVATION', color: '#20304a', color2: '#f7e8c3', s: 0.8 }),
  ],
  differences: [
    diff('s6d1', 'size', 'moon', 96, 66, 36, 'The moon hangs larger and lower in feel', { factor: 1.45 }),
    diff('s6d2', 'pattern', 'sky', 300, 60, 44, 'Half the stars have faded from the sky', { to: 35 }),
    diff('s6d3', 'color', 'lampR', 502, 216, 28, 'The right deck lamp glows teal', { to: '#7fe3d0' }),
    diff('s6d4', 'moved', 'telescope', 290, 252, 34, 'The telescope was wheeled toward the chairs', { dx: -40, dy: 0 }),
    diff('s6d5', 'missing', 'cup', 160, 300, 26, 'The cocoa cup is gone', {}),
    diff('s6d6', 'flag', 'person', 262, 220, 28, 'His scarf turned rose', { key: 'scarf', to: '#e88ca0' }),
    diff('s6d7', 'added', null, 452, 228, 28, 'An owl has landed on the railing', { element: el('owl', 'owl', 452, 228, { color: '#a87a48' }) }),
  ],
};

const SCENE_7 = {
  id: 'wayside-halt',
  name: 'Wayside Halt',
  subtitle: 'One lamp, one bench, and the train slowing down',
  timeLimit: 150,
  tier: 'Medium',
  sky: ['#241d48', '#463a74', '#7a5e96'],
  elements: [
    el('sky', 'sky', 0, 0, { stars: 54, seed: 41 }),
    el('moon', 'moon', 484, 54, { s: 0.9 }),
    el('hills', 'hills', 0, 216, { color: '#332a56' }),
    el('shelter', 'shelter', 60, 150, { color: '#5e3d24' }),
    el('sign', 'sign', 92, 128, { text: 'ELM HALT', color: '#20304a', color2: '#f7e8c3', s: 0.85 }),
    el('poster', 'poster', 196, 176, { color: '#c9503c', text: 'TEA', s: 0.8 }),
    el('bench', 'bench', 96, 272, { color: '#6b4a2f' }),
    el('lamp', 'lampPost', 300, 188, { color: '#ffd98a' }),
    el('signal', 'signal', 392, 170, { color: '#e84c4c' }),
    el('churn1', 'churn', 452, 282, { color: '#cfd6e4' }),
    el('churn2', 'churn', 492, 282, { color: '#b9c2d4', s: 0.85 }),
    el('tree', 'tree', 500, 150, { color: '#2e5e3e', n: 6 }),
    el('bicycle', 'bicycle', 210, 282, { color: '#7a2e3f' }),
    el('fence', 'fence', 0, 252, { color: '#4a3a5e' }),
    el('track', 'track', 0, 348, {}),
  ],
  differences: [
    diff('s7d1', 'color', 'signal', 392, 170, 28, 'The signal shows green: line clear', { to: '#4ce88a' }),
    diff('s7d2', 'missing', 'churn2', 492, 282, 28, 'One milk churn was loaded aboard', {}),
    diff('s7d3', 'text', 'poster', 196, 200, 30, 'The poster advertises PEAS now', { to: 'PEAS' }),
    diff('s7d4', 'pattern', 'tree', 500, 150, 36, 'The tree carries ten apples', { to: 10 }),
    diff('s7d5', 'moved', 'bench', 96, 300, 34, 'The bench was dragged closer to the track', { dx: 0, dy: 28 }),
    diff('s7d6', 'size', 'bicycle', 210, 282, 34, 'The bicycle wheels look larger', { factor: 1.3 }),
    diff('s7d7', 'added', null, 484, 54, 36, 'A cloud has drifted over the moon', { element: el('cloud', 'cloud', 484, 54, { color: '#3a3260' }) }),
  ],
};

const SCENE_8 = {
  id: 'footplate',
  name: 'The Footplate',
  subtitle: 'Fire, steam, and the driver’s steady hand',
  timeLimit: 140,
  tier: 'Hard',
  sky: ['#2a1e3e', '#4a2e52', '#7a4460'],
  elements: [
    el('sky', 'sky', 0, 0, { stars: 30, seed: 53 }),
    el('boiler', 'boiler', 30, 150, { color: '#2b3a4a' }),
    el('chimney', 'chimney', 92, 84, { color: '#1d2733' }),
    el('smoke1', 'smoke', 104, 52, { color: '#cfd6e4', s: 1 }),
    el('smoke2', 'smoke', 140, 30, { color: '#b9c2d4', s: 1.4 }),
    el('plate', 'numberPlate', 150, 188, { text: '57', color: '#c9503c' }),
    el('cab', 'cab', 330, 110, { color: '#22303e' }),
    el('cabWin', 'trainWindow', 366, 132, { color: '#ffb347', n: 0 }),
    el('driver', 'person', 452, 190, { color: '#2b2b3a', color2: '#e8c84c', hat: true }),
    el('gauge', 'gauge', 330, 196, { angle: 20 }),
    el('lever', 'lever', 392, 232, { color: '#c9503c', angle: 0 }),
    el('lampFront', 'deckLamp', 44, 176, { color: '#ffd98a' }),
    el('wheel1', 'wheel', 110, 288, { color: '#7a2e3f', s: 1.2 }),
    el('wheel2', 'wheel', 220, 300, { color: '#7a2e3f', s: 0.9 }),
    el('wheel3', 'wheel', 330, 300, { color: '#7a2e3f', s: 0.9 }),
    el('coal', 'coalPile', 452, 292, { color: '#1d1d26', s: 1 }),
    el('track', 'track', 0, 350, {}),
  ],
  differences: [
    diff('s8d1', 'text', 'plate', 150, 188, 30, 'The number plate reads 75', { to: '75' }),
    diff('s8d2', 'angle', 'gauge', 330, 196, 28, 'The pressure gauge needle climbed', { to: 65 }),
    diff('s8d3', 'missing', 'smoke2', 140, 30, 34, 'The big smoke puff has drifted away', {}),
    diff('s8d4', 'color', 'lampFront', 44, 176, 28, 'The front lamp glows amber', { to: '#ffb347' }),
    diff('s8d5', 'size', 'coal', 452, 292, 34, 'The coal pile is bigger', { factor: 1.4 }),
    diff('s8d6', 'angle', 'lever', 392, 232, 28, 'The regulator lever was pushed forward', { to: 1 }),
    diff('s8d7', 'added', null, 268, 262, 28, 'The footplate cat rides again', { element: el('cat', 'cat', 268, 262, { color: '#2b2b3a' }) }),
  ],
};

const SCENE_9 = {
  id: 'brake-van',
  name: "Conductor's Brake Van",
  subtitle: 'Ledgers, tickets, and a kettle on the stove',
  timeLimit: 140,
  tier: 'Hard',
  sky: ['#35264e', '#5e4470', '#8a6a9a'],
  elements: [
    el('wall', 'vanWall', 0, 0, { color: '#6a4a5e' }),
    el('win', 'smallWindow', 36, 44, { color: '#2b2350', moon: true }),
    el('clock', 'clock', 280, 72, { angle: 10, n: 11 }),
    el('desk', 'desk', 180, 248, { color: '#5e3d24' }),
    el('ledger', 'book', 220, 238, { color: '#7a2e3f', s: 1.2 }),
    el('tickets', 'tickets', 300, 240, { color: '#f3ead8', n: 3 }),
    el('stamp', 'stamp', 340, 238, { color: '#2e6f8e' }),
    el('lamp', 'readingLamp', 150, 190, { color: '#ffd98a' }),
    el('shelf', 'shelf', 400, 120, { color: '#6b4a2f', n: 3 }),
    el('parcel', 'parcel', 428, 104, { color: '#c9a86a', text: 'PARIS' }),
    el('coat', 'coat', 488, 170, { color: '#2e4a6e' }),
    el('hat', 'hat', 488, 128, { color: '#20304a' }),
    el('stove', 'stove', 56, 250, { color: '#2b2b3a', glow: true }),
    el('kettle', 'teapot', 72, 238, { color: '#8a8f9a', s: 0.8 }),
    el('floor', 'floor', 0, 340, { color: '#46324a' }),
  ],
  differences: [
    diff('s9d1', 'angle', 'clock', 280, 72, 30, 'The van clock shows ten minutes later', { to: 20 }),
    diff('s9d2', 'missing', 'ledger', 220, 238, 30, 'The ledger was taken to the office', {}),
    diff('s9d3', 'color', 'stamp', 340, 238, 26, 'The ticket stamp turned red', { to: '#c9503c' }),
    diff('s9d4', 'text', 'parcel', 428, 104, 30, 'The parcel is addressed to LYON', { to: 'LYON' }),
    diff('s9d5', 'color', 'hat', 488, 128, 28, "The conductor's hat turned brown", { to: '#6b4526' }),
    diff('s9d6', 'flag', 'stove', 72, 282, 30, 'The stove fire has gone out', { key: 'glow', to: false }),
    diff('s9d7', 'pattern', 'tickets', 300, 240, 28, 'Five tickets wait to be clipped', { to: 5 }),
  ],
};

const SCENE_10 = {
  id: 'dawn-arrival',
  name: 'Dawn Arrival',
  subtitle: 'Sunrise over the city, journey’s end',
  timeLimit: 130,
  tier: 'Hard',
  sky: ['#5e4470', '#c96a7a', '#f2b04e'],
  elements: [
    el('sky', 'sky', 0, 0, { stars: 8, seed: 61 }),
    el('sun', 'sun', 280, 150, { s: 1 }),
    el('skyline', 'skyline', 0, 150, { color: '#4a3560' }),
    el('tower', 'clockTower', 452, 84, { color: '#3a2a52', angle: 0 }),
    el('birds', 'birds', 120, 70, { color: '#2b2350', n: 4 }),
    el('canopy', 'canopy', 0, 196, { color: '#7a2e3f' }),
    el('banner', 'sign', 210, 214, { text: 'ARRIVALS', color: '#7a2e3f', color2: '#f7e8c3' }),
    el('carriage', 'carriage', 24, 238, { color: '#2e6f8e', color2: '#f2c14e', s: 0.8 }),
    el('win1', 'trainWindow', 52, 254, { color: '#ffe9b0', n: 0, s: 0.8 }),
    el('win2', 'trainWindow', 112, 254, { color: '#ffe9b0', n: 1, s: 0.8 }),
    el('platform', 'platform', 0, 318, { color: '#5e4a66' }),
    el('person1', 'person', 330, 284, { color: '#c9503c', color2: '#20304a', hat: true }),
    el('person2', 'person', 388, 288, { color: '#2e6f8e', color2: '#f2c14e', hat: false }),
    el('person3', 'person', 446, 284, { color: '#4a7a4f', color2: '#7a2e3f', hat: true }),
    el('flowers', 'flowerStall', 486, 286, { color: '#e88ca0', n: 5 }),
    el('case1', 'suitcase', 286, 320, { color: '#a85832', n: 2, s: 0.85 }),
    el('cat', 'cat', 180, 330, { color: '#e8a04c' }),
  ],
  differences: [
    diff('s10d1', 'size', 'sun', 280, 150, 40, 'The sun has climbed higher and bigger', { factor: 1.35 }),
    diff('s10d2', 'text', 'banner', 280, 214, 40, 'The banner now reads DEPARTURES', { to: 'DEPARTURES' }),
    diff('s10d3', 'pattern', 'birds', 120, 70, 36, 'Only two birds cross the dawn', { to: 2 }),
    diff('s10d4', 'color', 'flowers', 486, 286, 32, 'The stall flowers turned violet', { to: '#9a6ae8' }),
    diff('s10d5', 'flag', 'person1', 330, 272, 28, 'She took her hat off for the sunrise', { key: 'hat', to: false }),
    diff('s10d6', 'color', 'win2', 112, 254, 28, 'The second window curtain turned rose', { to: '#ff9db0' }),
    diff('s10d7', 'angle', 'tower', 470, 108, 30, 'The tower clock shows the half hour', { to: 30 }),
  ],
};

export const SCENES = [
  SCENE_1, SCENE_2, SCENE_3, SCENE_4, SCENE_5,
  SCENE_6, SCENE_7, SCENE_8, SCENE_9, SCENE_10,
];

export const TOTAL_DIFFERENCES = SCENES.reduce((sum, s) => sum + s.differences.length, 0);
