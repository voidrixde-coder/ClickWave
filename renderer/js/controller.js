import { t } from './i18n.js';

export const PAD_BUTTONS = ['south', 'east', 'west', 'north', 'leftShoulder', 'rightShoulder',
  'leftTrigger', 'rightTrigger', 'back', 'start', 'leftStick', 'rightStick',
  'dpadUp', 'dpadDown', 'dpadLeft', 'dpadRight', 'guide'];
export const PAD_EXTRA = ['paddle1', 'paddle2', 'paddle3', 'paddle4'];
export const PAD_DIRECTIONS = ['left', 'right'].flatMap((side) => ['Up', 'Down', 'Left', 'Right'].map((dir) => side + 'Stick' + dir));
export const PAD_KEYS = [...PAD_BUTTONS, ...PAD_DIRECTIONS, ...PAD_EXTRA];
export const PAD_GROUPS = { all: PAD_KEYS, buttons: PAD_BUTTONS.slice(0, 4), sticks: ['leftStick', 'rightStick', ...PAD_DIRECTIONS],
  shoulders: PAD_BUTTONS.slice(4, 8), dpad: PAD_BUTTONS.slice(12, 16) };

const SDL_POSITIONS = { a: 'south', b: 'east', x: 'west', y: 'north' };
export const sdlKey = (name) => SDL_POSITIONS[name] || name;
export const axisKeys = {
  leftStickX: [['leftStickLeft', -1], ['leftStickRight', 1]],
  leftStickY: [['leftStickUp', -1], ['leftStickDown', 1]],
  rightStickX: [['rightStickLeft', -1], ['rightStickRight', 1]],
  rightStickY: [['rightStickUp', -1], ['rightStickDown', 1]],
  leftTrigger: [['leftTrigger', 1]], rightTrigger: [['rightTrigger', 1]],
};
export const STICK_DEADZONE = .075;
export function stickVector(axes, side) {
  const xAxis = side + 'StickX', yAxis = side + 'StickY';
  if (!axes || !(xAxis in axes || yAxis in axes)) return null;
  const x = axes[xAxis] || 0, y = axes[yAxis] || 0;
  const length = Math.hypot(x, y);
  if (length <= STICK_DEADZONE) return [0, 0];
  const scale = (Math.min(1, length) - STICK_DEADZONE) / ((1 - STICK_DEADZONE) * length);
  return [x * scale, y * scale];
}

export const PAD_FAMILIES = { xbox: 'Xbox', playstation: 'PlayStation', nintendo: 'Nintendo' };

export function padFamily({ vendor, type, name = '' } = {}) {
  const value = (type || '') + ' ' + (name || '');
  const id = vendor || parseInt(/vendor[: =]+([0-9a-f]{4})\b/i.exec(value)?.[1] || '0', 16);
  if (id === 0x054c || /playstation|dual\s?(shock|sense)|\bps[345]\b|\bps[345] controller/i.test(value)) return 'playstation';
  if (id === 0x057e || /nintendo|switch\s?pro|joy[- ]?con/i.test(value)) return 'nintendo';
  if (id === 0x045e || /xbox|xinput|x-input/i.test(value)) return 'xbox';
  return 'generic';
}

const MARKS = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '⧉', '☰', 'LS', 'RS', '↑', '↓', '←', '→', 'X'],
  playstation: ['×', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', '▱', '≡', 'L3', 'R3', '↑', '↓', '←', '→', 'PS'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→', '⌂'],
  generic: ['1', '2', '3', '4', 'L1', 'R1', 'L2', 'R2', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→', '⌂'],
};
export function padMark(key, family) {
  return (MARKS[family] || MARKS.generic)[PAD_BUTTONS.indexOf(key)] || (key.startsWith('paddle') ? 'P' + key.slice(-1) : key);
}

const PARTS = { south: 'pad.south', east: 'pad.east', west: 'pad.west', north: 'pad.north',
  leftShoulder: 'pad.shoulder', rightShoulder: 'pad.shoulder', leftTrigger: 'pad.trigger', rightTrigger: 'pad.trigger',
  leftStick: 'pad.stick', rightStick: 'pad.stick', back: 'pad.back', start: 'pad.start', guide: 'pad.guide',
  dpadUp: 'pad.dpad', dpadDown: 'pad.dpad', dpadLeft: 'pad.dpad', dpadRight: 'pad.dpad' };
const DIR = { Up: '↑', Down: '↓', Left: '←', Right: '→' };
export function padLabel(key, family) {
  if (PARTS[key]) return t(PARTS[key]) + ' · ' + padMark(key, family);
  const dir = /^(left|right)Stick(Up|Down|Left|Right)$/.exec(key);
  if (dir) return t('pad.stick') + ' · ' + padMark(dir[1] + 'Stick', family) + ' ' + DIR[dir[2]];
  if (key.startsWith('paddle')) return t('pad.paddle') + ' ' + key.slice(-1);
  return String(key);
}

export function padPan(key) {
  if (/^left|^dpad|^west/.test(key)) return -0.45;
  if (/^right|^(south|north|east)$/.test(key)) return 0.45;
  return 0;
}

export function startBrowserPads(input) {
  let signature = '';
  const buttons = new Map(), frames = new Map(), axisStates = new Map();
  function poll() {
    const pads = [...(navigator.getGamepads?.() || [])].filter((pad) => pad?.connected && pad.mapping === 'standard');
    const devices = pads.map(({ index, id: name }) => ({ id: index, name }));
    const next = JSON.stringify(devices);
    if (next !== signature) {
      const available = new Map(devices.map(({ id, name }) => [id, name]));
      for (const [id, name] of frames) {
        if (available.get(id) === name) continue;
        frames.delete(id);
        buttons.delete(id);
        axisStates.delete(id);
      }
      signature = next;
      input({ t: 'gp', devices });
    }
    for (const pad of pads) {
      const { index: id, axes, buttons: padButtons } = pad;
      const digitalTriggers = padFamily({ name: pad.id }) === 'nintendo';
      frames.set(id, pad.id);
      if (!buttons.has(id)) buttons.set(id, new Map());
      const previous = buttons.get(id);
      PAD_BUTTONS.forEach((key, i) => {
        if (key === 'leftTrigger' || key === 'rightTrigger') return;
        const down = !!padButtons[i]?.pressed;
        if (down !== (previous.get(key) ?? false)) input({ t: 'gb', id, button: key, down });
        previous.set(key, down);
      });
      if (!axisStates.has(id)) axisStates.set(id, {});
      const previousAxes = axisStates.get(id);
      const triggers = [6, 7].map((i) => {
        const button = padButtons[i];
        if (digitalTriggers && button?.pressed) return 1;
        return button?.value || Number(!!button?.pressed);
      });
      const values = [...[0, 1, 2, 3].map((i) => axes[i]), ...triggers];
      Object.keys(axisKeys).forEach((axis, i) => {
        const value = Math.round((values[i] || 0) * 200) / 200;
        if (previousAxes[axis] === value) return;
        previousAxes[axis] = value;
        input({ t: 'ga', id, axis, value });
      });
    }
    requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);
}
