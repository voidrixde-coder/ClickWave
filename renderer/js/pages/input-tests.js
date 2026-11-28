import { h, icon, segmented } from '../widgets.js';
import { keyboardView, mouseView, keyboardSizeButton } from '../devices.js';
import { DEVICE_KINDS, engine, S, on, setKeyboardCompact, ui, sampleLabel } from '../core.js';
import { t } from '../i18n.js';
import { MOUSE_LABEL_KEY } from '../keys.js';
import { createControllers } from './controllers.js';

const KEYBOARD_SAMPLES = [17, 30, 31, 32, 28, 57, 14];
const MOUSE_SAMPLES = ['left', 'right', 'middle', 'back', 'forward'];

function createInputPane(kind) {
  const keyboard = kind === 'keyboard', samples = keyboard ? KEYBOARD_SAMPLES : MOUSE_SAMPLES;
  const el = h('section', { id: 'test-' + kind, class: 'test-pane', role: 'tabpanel' });
  const heading = h('h2'), hint = h('p', { class: 'home-subtitle' });
  const last = h('strong', { class: 'test-last' });
  const count = h('strong', { class: 'test-count' }), unique = h('strong', { class: 'test-unique' });
  const countLabel = h('span'), uniqueLabel = h('span');
  const history = h('ol', { class: 'test-history' }), historyTitle = h('h3');
  const controls = h('div', { class: 'test-controls' }), controlsTitle = h('h3');
  const size = keyboard && keyboardSizeButton(() => setKeyboardCompact(!S.kbCompact));
  const reset = h('button', { type: 'button', class: 'btn', onclick: clear });
  const edit = h('a', { href: '#editor', class: 'btn', onclick: () => { ui.editDevice = kind; } });
  const physical = new Set(), simulated = new Map(), seen = new Set();
  const hits = [];
  let total = 0;
  const view = keyboard ? keyboardView({ interactive: true, onKey: simulate })
    : mouseView({ interactive: true, onPart: simulate });
  const updateControl = (key) => view.press(key, physical.has(key) || simulated.has(key));
  const showHit = ({ key, dir }) => dir ? t(dir > 0 ? 'test.scrollUp' : 'test.scrollDown') : sampleLabel(kind, key);
  const metric = (glyph, label, value) => h('div', { class: 'test-metric' }, icon(glyph), h('div', {}, label, value));

  el.append(
    h('header', { class: 'test-pane-title' }, h('div', {}, heading, hint), edit),
    h('div', { class: 'test-grid' },
      h('div', { class: 'panel test-device' }, h('div', { class: 'test-device-head' }, last, size && size.el), view.el,
        controlsTitle, controls),
      h('div', { class: 'panel test-results' },
        h('div', { class: 'test-metrics' }, metric('pulse', countLabel, count), metric(kind, uniqueLabel, unique)),
        h('div', { class: 'test-history-heading' }, historyTitle, reset), history)));

  function updateResults() {
    last.textContent = hits.length ? showHit(hits[0]) : t('home.emptyInput');
    count.textContent = total;
    unique.textContent = seen.size;
    history.replaceChildren(...hits.map((hit) => h('li', {}, icon(hit.dir ? 'scroll' : kind), showHit(hit))));
    if (!hits.length) history.append(h('li', { class: 'muted' }, t('test.noHistory')));
    for (const control of controls.querySelectorAll('[data-test-key]')) {
      const key = keyboard ? Number(control.dataset.testKey) : control.dataset.testKey;
      control.toggleAttribute('data-down', physical.has(key) || simulated.has(key));
    }
  }
  function record(key, dir) {
    if (el.hidden || !el.offsetParent) return;
    seen.add(key);
    hits.unshift({ key, dir });
    hits.length = Math.min(hits.length, 8);
    total++;
    updateResults();
  }
  function clear() {
    hits.length = 0;
    seen.clear();
    total = 0;
    updateResults();
  }
  function press(key, down) {
    if (down) physical.add(key); else physical.delete(key);
    updateControl(key);
    if (down) record(key);
    else if (!el.hidden && el.offsetParent) updateResults();
  }
  function wheel(dir, preview = false) {
    view.pulse(dir);
    if (preview) engine.play('mouse', 'wheel', false, dir);
    record('wheel', dir);
  }
  function simulate(key) {
    if (key === 'wheel') { wheel(1, true); return; }
    clearTimeout(simulated.get(key));
    simulated.set(key, setTimeout(() => {
      simulated.delete(key);
      updateControl(key);
      updateResults();
      engine.play(kind, key, true);
    }, 135));
    engine.play(kind, key);
    updateControl(key);
    record(key);
  }
  function layout() {
    if (keyboard) { view.layout(S.kbCompact); size.render(S.kbCompact); }
    else view.labels();
  }
  function render() {
    heading.textContent = t('test.' + kind);
    hint.textContent = t('test.' + kind + 'Hint');
    countLabel.textContent = t('test.count');
    uniqueLabel.textContent = t('test.unique');
    historyTitle.textContent = t('test.history');
    reset.replaceChildren(icon('reset'), t('test.reset'));
    controlsTitle.textContent = t('test.quick');
    edit.replaceChildren(icon('settings'), t('lab.edit'));
    controls.replaceChildren(...samples.map((key) => h('button', {
      type: 'button', class: 'btn test-button', 'data-test-key': key, onclick: () => simulate(key),
    }, sampleLabel(kind, key))));
    if (!keyboard) {
      for (const [dir, key] of [[1, 'test.scrollUp'], [-1, 'test.scrollDown']]) {
        controls.append(h('button', { type: 'button', class: 'btn test-button', onclick: () => wheel(dir, true) }, icon('scroll'), t(key)));
      }
    }
    layout();
    updateResults();
  }
  if (keyboard) on('keyboard-size', layout);
  return { el, render, press, wheel };
}

export function createInputTests() {
  const el = h('section', { id: 'page-input-tests', class: 'page input-tests', 'aria-labelledby': 'h-tests' });
  const title = h('h1', { id: 'h-tests' }), subtitle = h('p', { class: 'home-subtitle' });
  const nav = h('div', { class: 'test-tabs' });
  const keyboard = createInputPane('keyboard'), mouse = createInputPane('mouse'), controller = createControllers();
  controller.el.classList.replace('page', 'test-pane');
  controller.el.setAttribute('role', 'tabpanel');
  const panes = { keyboard, mouse, controller };
  let current = 'controller';
  el.append(h('header', { class: 'page-head' }, h('div', {}, title, subtitle)), nav,
    ...Object.values(panes).map(({ el }) => el));

  function render(id = current) {
    const next = DEVICE_KINDS.includes(id) ? id : 'controller';
    if (next !== current && current === 'controller') controller.hide();
    current = next;
    title.textContent = t('test.title');
    subtitle.textContent = t('test.intro');
    const tabs = segmented(DEVICE_KINDS.map((id) => ({ id, text: t('nav.' + id), ic: id })), current,
      (id) => { if (id !== current) location.hash = 'controllers/' + id; }, { label: t('test.title') });
    for (const button of tabs.children) {
      const id = button.dataset.id, pane = panes[id].el;
      button.id = 'test-tab-' + id;
      button.setAttribute('aria-controls', pane.id);
      pane.setAttribute('aria-labelledby', button.id);
      pane.hidden = id !== current;
    }
    const focused = nav.contains(document.activeElement);
    nav.replaceChildren(tabs);
    if (focused) nav.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
    panes[current].render();
  }

  return { el, render, hide() { controller.el.hidden = true; controller.hide(); },
    key(code, down) { keyboard.press(code, down); },
    click(key, down) { if (Object.hasOwn(MOUSE_LABEL_KEY, key)) mouse.press(key, down); },
    scroll(dir) { mouse.wheel(dir); },
  };
}
