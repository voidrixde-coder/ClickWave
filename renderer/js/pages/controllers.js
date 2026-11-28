import { h, icon } from '../widgets.js';
import { controllerView } from '../devices.js';
import { activePad, activePadFamily, engine, on, padStatus, ui } from '../core.js';
import { PAD_FAMILIES, padLabel, padMark } from '../controller.js';
import { t } from '../i18n.js';

const KEYS = ['leftShoulder', 'rightShoulder', 'leftTrigger', 'rightTrigger', 'leftStick', 'rightStick',
  'west', 'north', 'south', 'east', 'dpadUp', 'dpadLeft', 'dpadDown', 'dpadRight', 'back', 'start', 'guide'];
const VIEWS = ['front', 'shoulders', 'rear', 'side'];
const DIRECTIONS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const percent = (n) => Math.round((n || 0) * 100) + '%';

export function createControllers() {
  const el = h('section', { id: 'page-controllers', class: 'page pad-lab', 'aria-labelledby': 'h-controllers' });
  const title = h('h1', { id: 'h-controllers' }), subtitle = h('p', { class: 'home-subtitle' });
  const status = h('span', { class: 'pill', role: 'status' });
  const familyPicker = h('div', { class: 'lab-models', role: 'group' });
  const viewPicker = h('div', { class: 'lab-views', role: 'group' });
  const familyLabel = h('h2'), viewLabel = h('h2');
  const familyGroup = h('div', {}, familyLabel, familyPicker);
  const buttons = h('div', { class: 'lab-buttons' });
  const info = h('p', { class: 'lab-tip' }), last = h('strong', { class: 'lab-last' });
  const metersHeading = h('h2'), lastLabel = h('span', { class: 'muted' });
  const reset = h('button', { class: 'btn lab-reset', type: 'button', onclick: () => {
    clearDemo(); lastKey = undefined; draw();
  } });
  const edit = h('a', { href: '#editor', class: 'btn', onclick: () => { ui.editDevice = 'controller'; } });
  const demoHeld = new Set();
  const demoAxes = {};
  const demoTimers = new Map();
  let offlineFamily = 'xbox', camera = 'front', lastKey, lastDevice;
  const demo = () => !activePad();
  const family = () => demo() ? offlineFamily : activePadFamily();
  const controller = controllerView({ interactive: true, extraButtons: false, initialCamera: 'front',
    onPart: (key) => { if (demo()) pulse(key); } });
  const pads = ['left', 'right'].map(createStick);
  const triggers = ['left', 'right'].map(createTrigger);

  const draw = () => {
    const axes = demo() ? demoAxes : ui.padAxes.get(ui.padActive) || {};
    const held = demo() ? demoHeld : ui.padHeld.get(ui.padActive);
    controller.showAxes(axes);
    controller.showHeld(held);
    for (const pad of pads) pad.update(axes, held);
    for (const trigger of triggers) trigger.update(axes);
    for (const button of buttons.children) button.toggleAttribute('data-down', !!held?.has(button.dataset.key));
    last.textContent = lastKey ? padLabel(lastKey, family()) : '—';
  };

  function setDemo(key, down) {
    if (!demo() || demoHeld.has(key) === down) return;
    if (down) { demoHeld.add(key); lastKey = key; }
    else demoHeld.delete(key);
    if (key.endsWith('Trigger')) demoAxes[key] = Number(down);
    engine.play('controller', key, !down);
    draw();
  }
  function pulse(key) {
    clearTimeout(demoTimers.get(key));
    setDemo(key, true);
    demoTimers.set(key, setTimeout(() => { demoTimers.delete(key); setDemo(key, false); }, 140));
  }

  function createStick(side) {
    const value = h('output'), label = h('strong'), dot = h('span');
    const key = side + 'Stick';
    const directions = new Set();
    const updateDemo = (x, y) => {
      if (!demo()) return;
      const length = Math.max(1, Math.hypot(x, y));
      demoAxes[key + 'X'] = x / length;
      demoAxes[key + 'Y'] = y / length;
      draw();
    };
    function drag(event) {
      const rect = field.getBoundingClientRect();
      updateDemo((event.clientX - rect.left - rect.width / 2) / (rect.width * .38),
        (event.clientY - rect.top - rect.height / 2) / (rect.height * .38));
    }
    function arrows(event) {
      if (!Object.hasOwn(DIRECTIONS, event.key) || !demo()) return;
      event.preventDefault();
      if (event.type === 'keydown') directions.add(event.key);
      else directions.delete(event.key);
      const offset = [...directions].reduce(([x, y], name) => [x + DIRECTIONS[name][0], y + DIRECTIONS[name][1]], [0, 0]);
      updateDemo(...offset);
    }
    const field = h('button', { type: 'button', class: 'lab-stick', onkeydown: arrows, onkeyup: arrows,
      onblur: () => { directions.clear(); updateDemo(0, 0); },
      onpointerdown: (event) => {
        if (!demo() || event.button !== 0) return;
        field.setPointerCapture(event.pointerId);
        drag(event);
      },
      onpointermove: (event) => { if (field.hasPointerCapture(event.pointerId)) drag(event); },
      onlostpointercapture: () => updateDemo(0, 0),
    }, dot);
    return {
      el: h('div', { class: 'lab-stick-card' }, label, field, value),
      render() {
        label.textContent = t(side === 'left' ? 'lab.leftStick' : 'lab.rightStick');
        field.setAttribute('aria-label', label.textContent + ' · ' + t('lab.stickControl'));
        field.disabled = !demo();
      },
      update(axes, held) {
        const x = axes[key + 'X'] ?? 0, y = axes[key + 'Y'] ?? 0;
        dot.style.setProperty('--x', x);
        dot.style.setProperty('--y', y);
        field.toggleAttribute('data-down', !!held?.has(key));
        value.textContent = percent(x) + ' / ' + percent(y);
      },
    };
  }

  function createTrigger(side) {
    const key = side + 'Trigger';
    const label = h('span'), value = h('output'), bar = h('span', { class: 'lab-bar', 'aria-hidden': 'true' });
    const range = h('input', { type: 'range', min: 0, max: 100, value: 0, oninput: (event) => {
      demoAxes[key] = Number(event.target.value) / 100;
      if (demoAxes[key]) lastKey = key;
      draw();
    } });
    return {
      el: h('div', { class: 'lab-trigger' }, h('div', {}, label, value), bar, range),
      render() { label.textContent = padMark(key, family()); range.setAttribute('aria-label', padLabel(key, family())); },
      update(axes) {
        const amount = axes[key] ?? 0;
        value.textContent = percent(amount);
        bar.style.setProperty('--amount', amount);
        bar.hidden = demo();
        range.hidden = !demo();
        if (demo()) range.value = Math.round(amount * 100);
      },
    };
  }

  function clearDemo() {
    demoTimers.forEach(clearTimeout);
    demoTimers.clear();
    demoHeld.clear();
    for (const key of Object.keys(demoAxes)) delete demoAxes[key];
  }
  function render() {
    const id = activePad()?.id;
    if (lastDevice !== id) { lastDevice = id; lastKey = undefined; clearDemo(); }
    title.textContent = t('lab.title');
    subtitle.textContent = t('lab.intro');
    status.textContent = padStatus();
    status.className = 'pill ' + (demo() ? '' : 'ok');
    status.title = activePad()?.name || '';
    edit.replaceChildren(icon('keyboard'), t('lab.edit'));
    info.textContent = t(demo() ? 'lab.preview' : 'lab.live');
    lastLabel.textContent = t('lab.last');
    metersHeading.textContent = t('lab.axis');
    reset.hidden = !demo();
    reset.replaceChildren(icon('reset'), t('lab.clear'));
    controller.layout(family());
    familyGroup.hidden = !demo();
    familyLabel.textContent = t('lab.model');
    viewLabel.textContent = t('lab.camera');
    familyPicker.setAttribute('aria-label', t('lab.model'));
    familyPicker.replaceChildren(...Object.entries(PAD_FAMILIES).map(([id, label], index) =>
      h('button', { type: 'button', class: 'chip', 'aria-pressed': String(offlineFamily === id), onclick: () => {
        offlineFamily = id; lastKey = undefined; clearDemo(); render();
        familyPicker.children[index]?.focus();
      } }, label)));
    viewPicker.setAttribute('aria-label', t('lab.camera'));
    viewPicker.replaceChildren(...VIEWS.map((view) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(camera === view),
      onclick: () => {
        camera = view;
        controller.cameraView(view);
        [...viewPicker.children].forEach((b, index) => b.setAttribute('aria-pressed', String(VIEWS[index] === view)));
      },
    }, t('lab.' + view))));
    buttons.replaceChildren(...KEYS.map((key) => {
      const button = h('button', { type: 'button', class: 'lab-key', 'data-key': key, 'aria-disabled': String(!demo()),
        tabindex: demo() ? 0 : -1,
        'aria-label': padLabel(key, family()), title: padLabel(key, family()),
        onpointerdown: (event) => {
          if (event.button !== 0 || !demo()) return;
          button.setPointerCapture(event.pointerId);
          setDemo(key, true);
        },
        onlostpointercapture: () => setDemo(key, false),
        onclick: (event) => { if (!event.detail && demo()) pulse(key); },
      }, padMark(key, family()));
      return button;
    }));
    for (const control of [...pads, ...triggers]) control.render();
    draw();
  }

  el.append(
    h('header', { class: 'page-head' }, h('div', {}, title, subtitle), h('div', { class: 'head-actions' }, status, edit)),
    h('div', { class: 'lab-grid' },
      h('div', { class: 'panel lab-stage' }, h('div', { class: 'lab-toolbar' }, familyGroup, h('div', {}, viewLabel, viewPicker)), controller.el,
        h('div', { class: 'lab-stage-foot' }, info, buttons)),
      h('div', { class: 'panel lab-meters' }, metersHeading, h('div', { class: 'lab-sticks' }, pads.map(({ el }) => el)),
        triggers.map(({ el }) => el), h('div', { class: 'lab-event' }, lastLabel, last), reset)),
  );
  on('devices', () => { if (!el.hidden) render(); });
  on('pad-axis', () => { if (!el.hidden) draw(); });
  on('pad-press', ({ detail }) => {
    if (el.hidden) return;
    if (detail.down) lastKey = detail.key;
    draw();
  });
  return { id: 'controllers', el, render, hide() { clearDemo(); lastKey = undefined; } };
}
