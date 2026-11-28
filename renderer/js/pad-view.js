import { h, svg } from './widgets.js';
import { padLabel, padMark, PAD_EXTRA } from './controller.js';
import { getLang, t } from './i18n.js';

const WIDTH = 420;
const HEIGHT = 270;

const MODELS = {
  xbox: {
    shell: 'M113 35C137 32 167 37 210 37S283 32 307 35c35 4 58 27 69 65 8 26 15 58 20 89 5 38-4 57-25 61-25 4-48-34-66-54-15-17-25-20-48-20h-94c-23 0-33 3-48 20-18 20-41 58-66 54-21-4-30-23-25-61 5-31 12-63 20-89 11-38 34-61 69-65Z',
    crown: 'M138 37c-35-11-64-5-82 15-6 7-11 16-13 27m239-42c35-11 64-5 82 15 6 7 11 16 13 27',
    bevel: 'M39 182c-4 32-3 50 8 57 12 8 29-8 40-22l29-36c13-15 27-19 48-19h92c21 0 35 4 48 19l29 36c11 14 28 30 40 22 11-7 12-25 8-57',
    grips: [
      'M50 108c-8 22-16 51-21 80-5 32 0 53 14 58 14 6 31-8 47-29l23-29c8-10 17-17 27-19-36 1-64-20-90-61Z',
      'M370 108c8 22 16 51 21 80 5 32 0 53-14 58-14 6-31-8-47-29l-23-29c-8-10-17-17-27-19 36 1 64-20 90-61Z',
    ],
    sticks: [[110, 99], [254, 139]],
    dpad: [158, 140], face: [315, 106],
    menus: [[179, 88], [240, 88], [210, 62]],
    shoulders: [[112, 41], [308, 41]], triggers: [[111, 24], [309, 24]],
  },
  playstation: {
    shell: 'M43 46c23-14 51-15 78-9 38 5 61 1 89 1s51 4 89-1c27-6 55-5 78 9 17 20 29 65 32 103 4 44-2 79-18 95-7 8-20 9-28 1-16-14-29-44-47-65-11-13-23-17-47-17H151c-24 0-36 4-47 17-18 21-31 51-47 65-8 8-21 7-28-1-16-16-22-51-18-95 3-38 15-83 32-103Z',
    crown: 'M43 47c10-20 45-24 68-16m198 0c23-8 58-4 68 16',
    bevel: 'M39 62c-15 30-21 61-23 91-3 31 1 56 11 72m354-163c15 30 21 61 23 91 3 31-1 56-11 72',
    plate: 'M123 44c2 24 10 42 5 64-6 23-22 36-33 59-14 28-25 58-48 81 4 3 10 4 17 0 17-17 29-47 45-65 11-13 24-18 43-18h116c19 0 32 5 43 18 16 18 28 48 45 65 7 4 13 3 17 0-23-23-34-53-48-81-11-23-27-36-33-59-5-22 3-40 5-64l-58 6h-58Z',
    sticks: [[143, 139], [277, 139]],
    dpad: [85, 102], face: [335, 102],
    menus: [[114, 66], [306, 66], [210, 134]],
    shoulders: [[90, 42], [330, 42]], triggers: [[94, 25], [326, 25]],
  },
  nintendo: {
    shell: 'M105 37c31-6 70-5 105-5s74-1 105 5c40 6 60 29 70 63 12 35 22 78 15 115-8 33-31 43-52 31-25-14-34-66-55-77-8-4-19-5-31-5H158c-12 0-23 1-31 5-21 11-30 63-55 77-21 12-44 2-52-31-7-37 3-80 15-115 10-34 30-57 70-63Z',
    crown: 'M68 52c23-21 54-24 97-23m90 0c43-1 74 2 97 23',
    bevel: 'M53 75c12-18 28-25 55-29 31-4 65-4 102-4s71 0 102 4c27 4 43 11 55 29',
    grips: [
      'M42 82c-16 40-29 96-21 133 8 31 30 42 50 29 22-14 36-64 51-74-36-37-63-59-80-88Z',
      'M378 82c16 40 29 96 21 133-8 31-30 42-50 29-22-14-36-64-51-74 36-37 63-59 80-88Z',
    ],
    sticks: [[105, 84], [260, 127]],
    dpad: [152, 133], face: [319, 90],
    menus: [[175, 62], [246, 62], [222, 83]],
    shoulders: [[111, 41], [309, 41]], triggers: [[118, 24], [302, 24]],
  },
  generic: {
    shell: 'M122 41h176c40 0 60 19 71 52 9 25 20 58 26 92 6 31-4 54-25 58-20 4-40-16-61-42-16-20-28-23-49-23H160c-21 0-33 3-49 23-21 26-41 46-61 42-21-4-31-27-25-58 6-34 17-67 26-92 11-33 31-52 71-52Z',
    crown: 'M61 64c24-20 49-24 89-24h120c40 0 65 4 89 24',
    bevel: 'M37 170c-8 26-4 52 10 61 13 8 29-4 44-20m292-41c8 26 4 52-10 61-13 8-29-4-44-20',
    plate: 'M112 49h196c32 0 48 17 58 41l-23 66c-8 14-24 20-46 20H123c-22 0-38-6-46-20L54 90c10-24 26-41 58-41Z',
    sticks: [[141, 146], [279, 146]],
    dpad: [91, 102], face: [329, 102],
    menus: [[178, 89], [242, 89], [210, 120]],
    shoulders: [[113, 46], [307, 46]], triggers: [[116, 28], [304, 28]],
  },
};

const DIRECTIONS = [
  ['Up', 0, -1, '↑'],
  ['Left', -1, 0, '←'],
  ['Right', 1, 0, '→'],
  ['Down', 0, 1, '↓'],
];
const draw = (d, cls, attrs = {}) => svg('path', { d, class: cls, ...attrs });
const graph = (prefix, id, type, attrs) => svg(type, { id, ...attrs },
  ['top', 'mid', 'end'].map((stop, i) => svg('stop', { offset: ['0%', '47%', '100%'][i], class: prefix + '-' + stop })));

function dpadBase(family, [x, y]) {
  const treatment = { class: 'pad-dpad-base', transform: 'translate(' + x + ' ' + y + ')' };
  if (family === 'xbox') {
    return svg('g', treatment, svg('circle', { r: 31 }),
      draw('M0-28 20-20 28 0 20 20 0 28l-20-8-8-20 8-20Z', 'pad-dpad-face'),
      draw('M-8-30H8v22h22V8H8v22H-8V8h-22V-8h22Z', 'pad-dpad-seam'));
  }
  return draw('M-11-32h22q4 0 4 4v13h13q4 0 4 4v22q0 4-4 4H15v13q0 4-4 4h-22q-4 0-4-4V15h-13q-4 0-4-4v-22q0-4 4-4h13v-13q0-4 4-4Z',
    'pad-dpad-base', { transform: treatment.transform });
}

function playstationDetails(id) {
  return svg('g', {},
    draw('M137 48c20-4 41-6 73-6s53 2 73 6l-9 52q-2 11-14 11H160q-12 0-14-11Z',
      'pad-touch-surface', { fill: 'url(#' + id + '-touch)' }),
    draw('M137 55l9 44q3 10 13 12m124-56-9 44q-3 10-13 12', 'pad-edge-light'),
    [0, 1, 2].map((row) => svg('g', {}, [0, 1, 2, 3, 4].map((col) =>
      svg('circle', { class: 'pad-speaker', cx: 198 + col * 6 + (row % 2) * 2, cy: 117 + row * 3.3, r: .9 })))),
    svg('rect', { class: 'pad-pin', x: 203, y: 150, width: 14, height: 3, rx: 1.5 }));
}

function drawController(root, id, family, model) {
  const use = (name) => 'url(#' + id + '-' + name + ')';
  const gripNodes = (model.grips || []).map((path) =>
    svg('g', {}, draw(path, 'pad-grip-panel', { fill: use('grip') }),
      family === 'nintendo' && draw(path, 'pad-grip-texture', { fill: use('texture') })));
  root.replaceChildren(
    svg('defs', {},
      graph('pad-body', id + '-body', 'radialGradient', { cx: '.45', cy: '.13', r: '.91' }),
      graph('pad-insert', id + '-detail', 'linearGradient', { x2: '.22', y2: '1' }),
      graph('pad-grip', id + '-grip', 'linearGradient', { x2: '.37', y2: '1' }),
      family === 'playstation' && graph('pad-touch', id + '-touch', 'linearGradient', { x2: '.22', y2: '1' }),
      svg('pattern', { id: id + '-texture', x: '0', y: '0', width: '4.8', height: '5.2', patternUnits: 'userSpaceOnUse' },
        svg('circle', { cx: '1', cy: '1', r: '.65' }), svg('circle', { cx: '3.4', cy: '3.6', r: '.62' }))),
    draw(model.shell, 'pad-body-depth', { transform: 'translate(0 5)' }),
    draw(model.crown, 'pad-crown'),
    draw(model.shell, 'pad-body-outline', { fill: use('body') }),
    gripNodes,
    model.plate && draw(model.plate, 'pad-inset-plate', { fill: use('detail') }),
    draw(model.bevel, 'pad-hand-bevel'),
    family === 'playstation' && playstationDetails(id),
    family === 'xbox' && draw('M203 108h14q4 0 4 4t-4 4h-14q-4 0-4-4t4-4Z', 'pad-detail-key'),
    family === 'nintendo' && svg('rect', { class: 'pad-detail-key', x: 179, y: 77, width: 13, height: 13, rx: 2 }),
    dpadBase(family, model.dpad),
    model.sticks.map(([cx, cy]) => svg('circle', { class: 'pad-stick-well', cx, cy, r: 26 })),
  );
}

let nextViewId = 0;

export function controllerView({ interactive = false, onPart } = {}) {
  const id = 'pad-art-' + ++nextViewId;
  const root = h('div', { class: 'gamepad', role: interactive ? 'group' : 'img' });
  const shell = svg('svg', { class: 'pad-shell', viewBox: '0 0 ' + WIDTH + ' ' + HEIGHT, 'aria-hidden': 'true' });
  const controls = h('div', { class: 'pad-controls' });
  const front = h('div', { class: 'pad-figure' }, shell, controls);
  const extras = interactive && h('div', { class: 'pad-extras' });
  root.append(front);
  if (extras) root.append(extras);

  const buttons = new Map();
  let held = new Set(), selected = new Set(), marks = {};

  function renderHeld() {
    buttons.forEach((button, key) => button.classList.toggle('down', held.has(key)));
    for (const side of ['left', 'right']) {
      const stick = buttons.get(side + 'Stick');
      if (!stick) continue;
      const dx = Number(held.has(side + 'StickRight')) - Number(held.has(side + 'StickLeft'));
      const dy = Number(held.has(side + 'StickDown')) - Number(held.has(side + 'StickUp'));
      stick.style.setProperty('--stick-x', (dx * .94) + 'cqw');
      stick.style.setProperty('--stick-y', (dy * .94) + 'cqw');
    }
  }
  function renderSelection() {
    buttons.forEach((button, key) => {
      const isSelected = selected.has(key);
      button.classList.toggle('sel', isSelected);
      if (interactive) button.setAttribute('aria-pressed', String(isSelected));
    });
  }
  function renderMarks() {
    buttons.forEach((button, key) => {
      if (marks[key]) button.dataset.mark = marks[key].t === 'none' ? 'mute' : 'custom';
      else delete button.dataset.mark;
    });
  }

  function layout(family) {
    const model = MODELS[family] || MODELS.generic;
    const variant = model === MODELS.generic ? 'generic' : family;
    root.setAttribute('aria-label', t('nav.controller'));
    const signature = variant + '/' + getLang();
    if (root.dataset.variant === signature) return;
    if (root.dataset.family !== variant) drawController(shell, id, variant, model);
    root.dataset.variant = signature;
    root.dataset.family = variant;
    controls.replaceChildren();
    if (extras) extras.replaceChildren();
    buttons.clear();

    function control(key, point, cls, text = padMark(key, variant)) {
      const style = point ? '--px:' + (point[0] / WIDTH * 100) + '%;--py:' + (point[1] / HEIGHT * 100) + '%' : null;
      const button = h(interactive ? 'button' : 'span', {
        class: 'pad-button ' + cls,
        type: interactive ? 'button' : null,
        style,
        'data-pad-key': key,
        'aria-label': interactive ? padLabel(key, variant) : null,
        title: interactive ? padLabel(key, variant) : null,
        onclick: interactive ? (event) => onPart?.(key, event) : null,
      }, h('span', { class: 'pad-symbol' }, text));
      buttons.set(key, button);
      (point ? controls : extras).append(button);
    }

    ['left', 'right'].forEach((side, i) => control(side + 'Trigger', model.triggers[i], 'trigger'));
    ['left', 'right'].forEach((side, i) => control(side + 'Shoulder', model.shoulders[i], 'shoulder'));
    ['back', 'start', 'guide'].forEach((key, i) => control(key, model.menus[i], i === 2 ? 'guide' : 'menu'));

    const [fx, fy] = model.face;
    control('north', [fx, fy - 26], 'face');
    control('west', [fx - 26, fy], 'face');
    control('east', [fx + 26, fy], 'face');
    control('south', [fx, fy + 26], 'face');

    const [dx, dy] = model.dpad;
    for (const [dir, x, y] of DIRECTIONS) control('dpad' + dir, [dx + x * 17, dy + y * 17], 'dpad dpad-' + dir.toLowerCase());

    model.sticks.forEach(([x, y], i) => {
      const side = i ? 'right' : 'left';
      control(side + 'Stick', [x, y], 'stick', '');
      for (const [dir, vx, vy, symbol] of DIRECTIONS) {
        control(side + 'Stick' + dir, [x + vx * 33, y + vy * 33], 'direction', symbol);
      }
    });

    if (interactive) PAD_EXTRA.forEach((key) => control(key, null, 'paddle'));
    renderHeld();
    renderSelection();
    renderMarks();
  }

  return {
    el: root,
    layout,
    showHeld(keys) { held = keys ?? new Set(); renderHeld(); },
    select(keys) { selected = keys; renderSelection(); },
    mark(next) { marks = next; renderMarks(); },
  };
}
