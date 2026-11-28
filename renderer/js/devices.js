import { h } from './widgets.js';
import { keyboardLayout, keyLabel, MOUSE_LABEL_KEY } from './keys.js';
import { t, getLang } from './i18n.js';
import { mouseView as diagramMouse } from './mouse-view.js';
import { controllerView as diagramPad } from './pad-view.js';
import { padLabel, PAD_KEYS, PAD_EXTRA, PAD_FAMILIES } from './controller.js';
import { buildKeyboard } from './three-keyboard.js';
import { threeStage } from './three-stage.js';
import { buildAssetMouse, buildAssetPad } from './three-assets.js';

const ACCENT_KEYS = new Set([1, 14, 15, 28, 29, 42, 54, 56, 58, 69, 3612, 3613, 3640, 3666, 3667,
  3675, 3676, 3677, 57416, 57419, 57421, 57424]);

function mark(el, slot) {
  if (slot) el.dataset.mark = slot.t === 'none' ? 'mute' : 'custom';
  else delete el.dataset.mark;
}

function diagramKeyboard({ interactive = false, onKey } = {}) {
  const wrap = h('div', { class: 'kbd-wrap' });
  const root = h('div', { class: 'kbd', role: interactive ? 'group' : 'img' });
  wrap.append(root);
  const map = new Map(), down = new Set();
  let variant;

  function layout(compact = true) {
    const language = getLang();
    const next = language + '/' + compact;
    if (variant === next) return;
    variant = next;
    root.dataset.size = compact ? 'compact' : 'full';
    root.setAttribute('aria-label', t('nav.keyboard') + (language === 'de' ? ' · ISO-DE' : ' · US-ANSI'));
    map.clear();
    root.replaceChildren(...keyboardLayout(language, compact).map(({ c, l, secondary, tertiary, x, y, w, h: height, iso }) => {
      const classes = ['key'];
      if (c === 57) classes.push('space');
      if (iso) classes.push('iso');
      if (ACCENT_KEYS.has(c)) classes.push('accent-cap');
      if (l.length > 3 && w <= 1.5) classes.push('long-legend');
      if (c >= 57416 && c <= 57424) classes.push('nav-arrow');
      const key = h(interactive ? 'button' : 'div', {
        class: classes.join(' '),
        type: interactive ? 'button' : null, 'data-c': c, style: `--x:${x};--y:${y};--w:${w};--h:${height}`,
        'aria-label': interactive ? keyLabel(c) : null,
        onclick: interactive ? (e) => onKey?.(c, e) : null,
      }, h('span', { class: 'key-wall' }),
      h('span', { class: 'cap' }, h('span', { class: 'legend-main' }, l), secondary && h('small', { class: 'legend-alt' }, secondary), tertiary && h('small', { class: 'legend-altgr' }, tertiary)));
      key.classList.toggle('down', down.has(c));
      map.set(c, key);
      return key;
    }));
  }

  layout();
  return {
    el: wrap, layout,
    has(code) { return map.has(code); },
    press(c, on) {
      if (on) down.add(c); else down.delete(c);
      map.get(c)?.classList.toggle('down', on);
    },
    select(set) { map.forEach((el, c) => el.classList.toggle('sel', set.has(c))); },
    mark(marks) { map.forEach((el, c) => mark(el, marks[c])); },
  };
}

export function keyboardView(options = {}) {
  const diagram = diagramKeyboard(options);
  const stage = threeStage({ kind: 'keyboard', interactive: options.interactive, onPick: options.onKey, fallback: diagram.el });
  let shown = new Set();

  return {
    el: stage.el,
    layout(compact) {
      diagram.layout(compact);
      const lang = getLang();
      const keys = keyboardLayout(lang, compact);
      shown = new Set(keys.map(({ c }) => c));
      stage.labels(t('nav.keyboard'));
      stage.setChoices(keys.map(({ c }) => [c, keyLabel(c)]));
      stage.setModel(lang + '/' + (compact ? 'compact' : 'full'), () => buildKeyboard(keys, { compact }));
    },
    has(code) { return shown.has(code); },
    press(code, down) { diagram.press(code, down); stage.press(code, down); },
    select(keys) { diagram.select(keys); stage.select(keys); },
    mark(marks) { diagram.mark(marks); stage.mark(marks); },
  };
}

export function mouseView(options = {}) {
  const diagram = diagramMouse(options);
  const stage = threeStage({ kind: 'mouse', interactive: options.interactive, onPick: options.onPart, fallback: diagram.el });
  let scrollTimer;

  return {
    el: stage.el,
    labels() {
      diagram.labels();
      stage.labels(t('nav.mouse'));
      stage.setChoices(Object.entries(MOUSE_LABEL_KEY).map(([name, key]) => [name, t(key)]));
      stage.setModel('mouse', buildAssetMouse);
    },
    press(name, down) { diagram.press(name, down); stage.press(name, down); },
    pulse(dir) {
      diagram.pulse(dir);
      stage.effect((model) => model.scroll?.(dir));
      stage.press('wheel', true);
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => stage.press('wheel', false), 120);
    },
    select(name) { diagram.select(name); stage.select(name ? [name] : []); },
    mark(marks) { diagram.mark(marks); stage.mark(marks); },
  };
}

export function controllerView(options = {}) {
  const diagram = diagramPad(options);
  const stage = threeStage({ kind: 'controller', interactive: options.interactive, onPick: options.onPart,
    fallback: diagram.el, initialCamera: options.initialCamera });
  const extras = options.interactive && options.extraButtons !== false
    ? h('div', { class: 'three-aux three-pad-extras', 'aria-label': t('nav.controller') + ' · P1–P4' }) : null;
  const buttons = new Map();
  let held = new Set(), selected = new Set(), marks = {};

  function renderExtras(family) {
    if (!extras) return;
    extras.replaceChildren(...PAD_EXTRA.map((key) => {
      const button = h('button', {
        type: 'button', class: 'pad-paddle', 'data-pad-key': key,
        'aria-label': padLabel(key, family), title: padLabel(key, family),
        'aria-pressed': selected.has(key), onclick: (event) => options.onPart?.(key, event),
      }, padLabel(key, family));
      if (held.has(key)) button.classList.add('down');
      if (selected.has(key)) button.classList.add('sel');
      if (marks[key]) button.dataset.mark = marks[key].t === 'none' ? 'mute' : 'custom';
      buttons.set(key, button);
      return button;
    }));
  }

  if (extras) stage.el.append(extras);
  return {
    el: stage.el,
    layout(family) {
      if (!Object.hasOwn(PAD_FAMILIES, family)) family = 'xbox';
      diagram.layout(family);
      renderExtras(family);
      stage.labels(t('nav.controller'));
      stage.setChoices(PAD_KEYS.map((key) => [key, padLabel(key, family)]));
      stage.setModel(family, () => buildAssetPad(family));
    },
    showAxes: stage.axes,
    cameraView: stage.cameraView,
    showHeld(keys) {
      held = keys ?? new Set();
      diagram.showHeld(held); stage.held(held);
      buttons.forEach((button, key) => button.classList.toggle('down', held.has(key)));
    },
    select(keys) {
      selected = keys;
      diagram.select(selected); stage.select(selected);
      buttons.forEach((button, key) => { button.classList.toggle('sel', selected.has(key)); button.setAttribute('aria-pressed', String(selected.has(key))); });
    },
    mark(next) {
      marks = next;
      diagram.mark(marks); stage.mark(marks);
      buttons.forEach((button, key) => {
        if (marks[key]) button.dataset.mark = marks[key].t === 'none' ? 'mute' : 'custom';
        else delete button.dataset.mark;
      });
    },
  };
}

export function keyboardSizeButton(onToggle) {
  const el = h('button', { class: 'size-toggle', type: 'button', onclick: onToggle });
  return {
    el,
    render(compact) {
      const label = t(compact ? 'key.compact' : 'key.fullSize');
      el.textContent = label;
      el.title = t('key.sizeToggle');
      el.setAttribute('aria-label', label + ' · ' + el.title);
    },
  };
}
