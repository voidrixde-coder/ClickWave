// Tastencodes: libuiohook (Mechvibes v1 / globale Hooks) <-> DOM-Namen (Browser & Mechvibes v2).
export const DOM_TO_UIO = (() => {
  const m = { Escape: 1, IntlBackslash: 86, Minus: 12, Equal: 13, Backspace: 14, Tab: 15, BracketLeft: 26, BracketRight: 27, Enter: 28,
    ControlLeft: 29, Semicolon: 39, Quote: 40, Backquote: 41, ShiftLeft: 42, Backslash: 43, Comma: 51, Period: 52,
    Slash: 53, ShiftRight: 54, NumpadMultiply: 55, AltLeft: 56, Space: 57, CapsLock: 58, NumLock: 69, ScrollLock: 70,
    NumpadSubtract: 74, NumpadAdd: 78, NumpadDecimal: 83, F11: 87, F12: 88, NumpadEnter: 3612, ControlRight: 3613,
    NumpadDivide: 3637, PrintScreen: 3639, AltRight: 3640, Pause: 3653, Home: 3655, PageUp: 3657, End: 3663,
    PageDown: 3665, Insert: 3666, Delete: 3667, MetaLeft: 3675, MetaRight: 3676, ContextMenu: 3677,
    ArrowUp: 57416, ArrowLeft: 57419, ArrowRight: 57421, ArrowDown: 57424 };
  '1234567890'.split('').forEach((c, i) => { m['Digit' + c] = i + 2; });
  'QWERTYUIOP'.split('').forEach((c, i) => { m['Key' + c] = 16 + i; });
  'ASDFGHJKL'.split('').forEach((c, i) => { m['Key' + c] = 30 + i; });
  'ZXCVBNM'.split('').forEach((c, i) => { m['Key' + c] = 44 + i; });
  for (let i = 1; i <= 10; i++) m['F' + i] = 58 + i;
  [7, 8, 9].forEach((n, i) => { m['Numpad' + n] = 71 + i; });
  [4, 5, 6].forEach((n, i) => { m['Numpad' + n] = 75 + i; });
  [1, 2, 3].forEach((n, i) => { m['Numpad' + n] = 79 + i; });
  m.Numpad0 = 82;
  return m;
})();
const UIO_TO_DOM = Object.fromEntries(Object.entries(DOM_TO_UIO).map(([k, v]) => [v, k]));

import { t, getLang } from './i18n.js';

const NICE = { Space: 'key.space', Enter: 'Enter', Backspace: '⌫', Tab: 'Tab', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Shift',
  ControlLeft: 'key.ctrl', ControlRight: 'key.ctrl', AltLeft: 'Alt', AltRight: 'Alt Gr', MetaLeft: 'Win', MetaRight: 'Win', CapsLock: 'Caps',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Delete: 'key.del', Insert: 'key.ins', PageUp: 'key.pgup', PageDown: 'key.pgdn',
  Backquote: '`', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\' };

const DE_LABELS = { 21: 'Z', 44: 'Y', 41: '^', 12: 'ß', 13: '´', 26: 'Ü', 27: '+', 39: 'Ö', 40: 'Ä',
  43: '#', 53: '-', 83: ',', 86: '<', 3640: 'Alt Gr', 3655: 'Pos1', 3663: 'Ende', 3639: 'Druck', 70: 'Rollen', 3653: 'Pause' };
const DE_SECONDARY = { 41: '°', 2: '!', 3: '"', 4: '§', 5: '$', 6: '%', 7: '&', 8: '/', 9: '(', 10: ')', 11: '=', 12: '?', 13: '`',
  27: '*', 43: "'", 51: ';', 52: ':', 53: '_', 86: '>' };
const DE_TERTIARY = { 3: '²', 4: '³', 8: '{', 9: '[', 10: ']', 11: '}', 12: '\\', 16: '@', 18: '€', 27: '~', 86: '|' };
const EN_SECONDARY = { 41: '~', 2: '!', 3: '@', 4: '#', 5: '$', 6: '%', 7: '^', 8: '&', 9: '*', 10: '(', 11: ')', 12: '_', 13: '+',
  26: '{', 27: '}', 43: '|', 39: ':', 40: '"', 51: '<', 52: '>', 53: '?' };

export function keyLabel(code) {
  if (getLang() === 'de' && DE_LABELS[code]) return DE_LABELS[code];
  if (+code === 3640) return 'Alt';
  if (+code === 86) return '<';
  const d = UIO_TO_DOM[code];
  if (!d) return '#' + code;
  if (NICE[d]) return NICE[d].startsWith('key.') ? t(NICE[d]) : NICE[d];
  if (/^Key[A-Z]$/.test(d)) return d.slice(3);
  if (/^Digit\d$/.test(d)) return d.slice(5);
  if (d.startsWith('Numpad')) return 'Num ' + d.slice(6);
  return d;
}

// Stereo-Position (-1 … +1) nach Tastenlage
export function keyPan(code) {
  for (const [a, b] of [[2, 13], [16, 27], [30, 40], [44, 53], [59, 68]]) if (code >= a && code <= b) return ((code - a) / (b - a) - 0.5) * 0.9;
  if (code === 57) return 0;
  if ([14, 28, 54, 3613, 3640].includes(code)) return 0.55;
  if ([15, 58, 42, 29, 56, 1].includes(code)) return -0.55;
  if (code >= 57416) return 0.7;
  if (code >= 71 && code <= 83) return 0.8;
  return 0;
}

export const MOUSE_V2 = { MouseLeft: 'left', MouseRight: 'right', MouseMiddle: 'middle', MouseWheel: 'wheel', MouseScroll: 'wheel', MouseBack: 'back', MouseForward: 'forward' };
export const MOUSE_BTN = { 1: 'left', 2: 'right', 3: 'middle', 4: 'back', 5: 'forward' };
export const MOUSE_LABEL_KEY = { left: 'mouse.left', right: 'mouse.right', middle: 'mouse.middle', wheel: 'mouse.wheel', back: 'mouse.back', forward: 'mouse.forward' };
export const ALL_CODES = [...Array.from({ length: 83 }, (_, i) => i + 1), 86, 87, 88, 3612, 3613, 3637, 3639, 3640, 3653, 3655, 3657,
  3663, 3665, 3666, 3667, 3675, 3676, 3677, 57416, 57419, 57421, 57424, 60999, 61000, 61001, 61003, 61005, 61007, 61008, 61009, 61010, 61011];

// ---------------------------------------------------------------- Layout der virtuellen Tastatur (Einheit = 1 Tastenbreite)
function row(y, items) {
  let x = 0; const out = [];
  for (const it of items) {
    if (typeof it === 'number') { x += it; continue; }
    const [c, l, w = 1, h = 1] = it;
    out.push({ c, l, x, y, w, h }); x += w;
  }
  return out;
}
const seq = (codes, labels) => codes.map((c, i) => [c, labels[i]]);
const ANSI_LAYOUT = [
  ...row(0, [[1, 'Esc'], 1, ...seq([59, 60, 61, 62], ['F1', 'F2', 'F3', 'F4']), 0.5, ...seq([63, 64, 65, 66], ['F5', 'F6', 'F7', 'F8']), 0.5,
    ...seq([67, 68, 87, 88], ['F9', 'F10', 'F11', 'F12']), 0.5, [3639, 'Prt'], [70, 'Scr'], [3653, 'Pau']]),
  ...row(1.5, [...seq([41, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=']), [14, '⌫', 2], 0.5,
    [3666, 'Ins'], [3655, 'Home'], [3657, 'PgUp'], 0.5, [69, 'Num'], [3637, '/'], [55, '*'], [74, '−']]),
  ...row(2.5, [[15, 'Tab', 1.5], ...seq([16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27], ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']']), [43, '\\', 1.5], 0.5,
    [3667, 'Del'], [3663, 'End'], [3665, 'PgDn'], 0.5, [71, '7'], [72, '8'], [73, '9'], [78, '+', 1, 2]]),
  ...row(3.5, [[58, 'Caps', 1.75], ...seq([30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40], ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"]), [28, 'Enter', 2.25], 4, [75, '4'], [76, '5'], [77, '6']]),
  ...row(4.5, [[42, 'Shift', 2.25], ...seq([44, 45, 46, 47, 48, 49, 50, 51, 52, 53], ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/']), [54, 'Shift', 2.75], 1.5, [57416, '↑'], 1.5, [79, '1'], [80, '2'], [81, '3'], [3612, '↵', 1, 2]]),
  ...row(5.5, [[29, 'Ctrl', 1.25], [3675, 'Win', 1.25], [56, 'Alt', 1.25], [57, '', 6.25], [3640, 'Alt', 1.25], [3676, 'Win', 1.25], [3677, 'Menu', 1.25], [3613, 'Ctrl', 1.25], 0.5,
    [57419, '←'], [57424, '↓'], [57421, '→'], 0.5, [82, '0', 2], [83, '.']]),
];
const ISO_LAYOUT = ANSI_LAYOUT.filter(({ c }) => c !== 28 && c !== 43).map((key) => (
  key.c === 42 ? { ...key, w: 1.25 } : key
)).concat([
  { c: 28, l: '↵', x: 13.5, y: 2.5, w: 1.5, h: 2, iso: true },
  { c: 43, l: '#', x: 12.75, y: 3.5, w: 1, h: 1 },
  { c: 86, l: '<', x: 1.25, y: 4.5, w: 1, h: 1 },
]).sort((a, b) => a.y - b.y || a.x - b.x);

const DE_SHORT = { 29: 'Strg', 3613: 'Strg', 3666: 'Einfg', 3667: 'Entf', 3657: 'Bild ↑', 3665: 'Bild ↓', 28: '↵' };

const COMPACT_NAV = [
  [3666, 15.35, 0], [3667, 15.35, 1], [3657, 15.35, 2], [3665, 15.35, 3],
  [57416, 14.35, 3], [57419, 13.35, 4], [57424, 14.35, 4], [57421, 15.35, 4],
];
const COMPACT_MODS = [[29, 1.25], [3675, 1.25], [56, 1.25], [57, 5.35], [3640, 1.15], [3676, 1], [3677, 1], [3613, 1.1]];

function compactLayout(base) {
  const keyByCode = new Map(base.map((key) => [key.c, key]));
  const body = base.filter(({ c, x, y }) => x < 15 && y >= 1.5 && y < 5.5 && c !== 41)
    .map((key) => ({ ...key, y: key.y - 1.5, w: key.c === 54 ? 14.35 - key.x : key.w }));
  const bottom = row(4, COMPACT_MODS.map(([c, w]) => [c, keyByCode.get(c).l, w]));
  const navigation = COMPACT_NAV.map(([c, x, y]) => ({ ...keyByCode.get(c), x, y }));
  return [{ ...keyByCode.get(1), x: 0, y: 0 }, ...body, ...bottom, ...navigation]
    .sort((a, b) => a.y - b.y || a.x - b.x);
}

export function keyboardLayout(lang = getLang(), compact = false) {
  const de = lang === 'de', base = de ? ISO_LAYOUT : ANSI_LAYOUT;
  return (compact ? compactLayout(base) : base).map((key) => {
    const { c } = key;
    const l = de ? DE_SHORT[c] || DE_LABELS[c] || key.l : key.l;
    return { ...key, l, secondary: (de ? DE_SECONDARY : EN_SECONDARY)[c], tertiary: de ? DE_TERTIARY[c] : null };
  });
}

export const KEY_GROUPS = {
  letters: [...Array(10).keys()].map((i) => 16 + i).concat([...Array(9).keys()].map((i) => 30 + i), [...Array(7).keys()].map((i) => 44 + i),),
  numbers: [...Array(10).keys()].map((i) => 2 + i),
  fkeys: [59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 87, 88],
  mods: [29, 42, 54, 56, 58, 3613, 3640, 3675, 3676, 3677],
  arrows: [57416, 57419, 57421, 57424],
  numpad: [69, 3637, 55, 74, 71, 72, 73, 78, 75, 76, 77, 79, 80, 81, 3612, 82, 83],
  special: [57, 28, 14, 15, 1],
  get all() { return keyboardLayout().map((k) => k.c); },
};
