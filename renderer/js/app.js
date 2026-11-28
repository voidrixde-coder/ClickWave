import { h, icon, toggle, toast, $ } from './widgets.js';
import { t, setLang, detectLang, getLang } from './i18n.js';
import { applyTheme, randomAccent } from './theme.js';
import { DOM_TO_UIO, keyLabel, MOUSE_BTN, MOUSE_LABEL_KEY } from './keys.js';
import { PAD_KEYS, axisKeys, sdlKey, startBrowserPads } from './controller.js';
import { S, ui, K, DEVICE_KINDS, engine, sampleLabel, desktop, backend, loadSettings, save, refreshPacks, selectPack, rebuildOverrides, clearSoundCache, on, emit } from './core.js';
import { setStageWindowVisible } from './three-stage.js';
import { createHome } from './pages/home.js';
import { createLibrary } from './pages/library.js';
import { createEditor } from './pages/editor.js';
import { createLook } from './pages/look.js';
import { createSettings } from './pages/settings.js';
import { createSetup } from './setup.js';
import { createInputTests } from './pages/input-tests.js';
import { createUpdateSurface } from './updates.js';

const NAV_GROUPS = [
  ['nav.workspace', [['home', 'home', 'nav.home'], ['controllers', 'pulse', 'test.nav']]],
  ['nav.customize', [['library', 'sound-bank', 'nav.library'], ['editor', 'keyboard', 'nav.editor'], ['look', 'palette', 'nav.look']]],
  [null, [['settings', 'settings', 'nav.settings']]],
];
let pages = {}, current = null;

// ---------------------------------------------------------------- Eingabe
const pressed = new Set();
function note(what, ok) {
  ui.events.unshift({ t: new Date(), what, ok }); ui.events.length = Math.min(ui.events.length, 14);
  if (ok) ui.played++;
}
const each = (fn) => Object.values(pages).forEach(fn);
function onInput(m) {
  const play = (...args) => m.native ? !!m.played : engine.play(...args);
  if (m.t === 'gp') {
    const identities = new Map(ui.padDevices.map(({ id, name }) => [id, name]));
    ui.padDevices = m.devices;
    for (const state of [ui.padHeld, ui.padAxes]) {
      for (const id of state.keys()) {
        if (!m.devices.some((pad) => pad.id === id && pad.name === identities.get(id))) state.delete(id);
      }
    }
    if (!m.devices.some((pad) => pad.id === ui.padActive)) ui.padActive = m.devices[0]?.id ?? null;
    emit('devices');
  } else if (m.t === 'ga' || m.t === 'gb') {
    if (!ui.padDevices.some((pad) => pad.id === m.id)) return;
    if (!ui.padHeld.has(m.id)) ui.padHeld.set(m.id, new Set());
    const held = ui.padHeld.get(m.id);
    if (m.t === 'ga') {
      if (!Object.hasOwn(axisKeys, m.axis) || !Number.isFinite(m.value)) return;
      const axes = ui.padAxes.get(m.id) || {};
      if (m.value === axes[m.axis]) return;
      axes[m.axis] = m.value;
      ui.padAxes.set(m.id, axes);
      if (ui.padActive !== m.id && Math.abs(m.value) >= .2 && !ui.padHeld.get(ui.padActive)?.size) {
        ui.padActive = m.id;
        emit('devices');
      }
      for (const [key, dir] of axisKeys[m.axis]) {
        const down = m.value * dir >= (held.has(key) ? 0.42 : 0.60);
        padInput(m.id, key, down, held, play);
      }
      if (ui.padActive === m.id) emit('pad-axis', axes);
    } else {
      const key = sdlKey(m.button);
      if (key === 'leftTrigger' || key === 'rightTrigger') {
        const axes = ui.padAxes.get(m.id) || {};
        axes[key] = Number(m.down);
        ui.padAxes.set(m.id, axes);
        if (ui.padActive === m.id) emit('pad-axis', axes);
      }
      padInput(m.id, key, m.down, held, play);
    }
  } else if (m.t === 'kd') {
    if (pressed.has(m.code)) return;                   // Autorepeat ignorieren
    pressed.add(m.code); ui.counter++;
    note(t('log.key', { k: keyLabel(m.code) }), play('keyboard', m.code));
    each((p) => p.key && p.key(m.code, true));
  } else if (m.t === 'ku') {
    if (!pressed.delete(m.code)) return;
    play('keyboard', m.code, true);
    each((p) => p.key && p.key(m.code, false));
  } else if (m.t === 'md' || m.t === 'mu') {
    const n = MOUSE_BTN[m.b]; if (!n) return;
    const down = m.t === 'md';
    if (down) { ui.counter++; note(t(MOUSE_LABEL_KEY[n]), play('mouse', n)); } else play('mouse', n, true);
    each((p) => p.click && p.click(n, down));
  } else if (m.t === 'wh') {
    // The canvas already gets a DOM wheel event when it controls the camera.
    if (document.hasFocus() && document.activeElement?.matches('.three-surface canvas:hover')) return;
    const now = performance.now();
    if (now - (onInput.last || 0) < 60) return;
    onInput.last = now;
    ui.counter++;
    note(t('mouse.wheel'), play('mouse', 'wheel', false, m.dir || 0));
    each((p) => p.scroll && p.scroll(m.dir || 0));
  }
}
function padInput(id, key, down, held, play) {
  if (!PAD_KEYS.includes(key) || held.has(key) === down) return;
  if (down) {
    held.add(key);
    const changed = ui.padActive !== id;
    ui.padActive = id;
    if (changed) emit('devices');
    ui.counter++;
    note(sampleLabel('controller', key), play('controller', key));
  } else {
    held.delete(key);
    play('controller', key, true);
  }
  if (ui.padActive === id) {
    each((p) => p.pad?.(key, down));
    emit('pad-press', { id, key, down });
  }
}

function attachDomInput() {                           // Browser-Modus bzw. Fallback ohne globalen Hook
  const typing = (e) => e.target.closest && e.target.closest('input[type=search],input[type=text],textarea,select');
  const inUi = (e) => e.target.closest && e.target.closest('button,input,select,a,label,dialog,.part,.key,.three-surface');
  addEventListener('keydown', (e) => { const c = DOM_TO_UIO[e.code]; if (c && !e.repeat && !typing(e)) onInput({ t: 'kd', code: c }); });
  addEventListener('keyup', (e) => { const c = DOM_TO_UIO[e.code]; if (c) onInput({ t: 'ku', code: c }); });
  const mouseOrder = [1, 3, 2, 4, 5];  // DOM: left, middle, right; libuiohook: left, right, middle
  const mouseDown = new Set();
  addEventListener('mousedown', (e) => { if (!inUi(e)) { mouseDown.add(e.button); onInput({ t: 'md', b: mouseOrder[e.button] }); } });
  addEventListener('mouseup', (e) => { if (mouseDown.delete(e.button)) onInput({ t: 'mu', b: mouseOrder[e.button] }); });
  addEventListener('wheel', (e) => {
    if (!e.defaultPrevented && e.deltaY) onInput({ t: 'wh', dir: e.deltaY < 0 ? 1 : -1 });
  }, { passive: true });
  addEventListener('blur', () => {
    for (const code of pressed) each((p) => p.key?.(code, false));
    for (const button of mouseDown) each((p) => p.click?.(MOUSE_BTN[mouseOrder[button]], false));
    pressed.clear(); mouseDown.clear();
  });
}

// ---------------------------------------------------------------- Seitenleiste
const sideNav = h('nav', { class: 'side-nav' }), foot = h('div', { class: 'side-foot' });
function renderSide() {
  sideNav.replaceChildren(...NAV_GROUPS.map(([heading, links]) => h('div', { class: 'nav-group' },
    heading && h('div', { class: 'nav-heading' }, t(heading)),
    h('ul', {}, links.map(([id, ic, key]) => h('li', {}, h('a', {
      href: '#' + id, 'data-page': id, title: t(key), 'aria-label': t(key), 'aria-current': current === id ? 'page' : null,
    }, icon(ic), h('span', {}, t(key)))))))));
  const effDark = document.documentElement.dataset.mode === 'dark';
  const lang = getLang();
  foot.replaceChildren(
    h('button', { class: 'btn utility-mode', id: 'modeBtn', title: t('look.toggleMode'), 'aria-label': t('look.toggleMode'), onclick: () => {
      S.mode = effDark ? 'light' : 'dark'; applyTheme(S); save(); renderSide(); if (current === 'look') pages.look.render();
    } }, icon(effDark ? 'sun' : 'moon'), h('span', {}, t(effDark ? 'look.light' : 'look.dark'))),
    h('button', { class: 'btn utility-lang', id: 'langBtn', title: t('look.language'), 'aria-label': t('look.language'), onclick: () => {
      const next = lang === 'de' ? 'en' : 'de'; S.lang = next; setLang(next); save(); emit('lang');
    } }, icon('globe'), h('span', {}, lang.toUpperCase())));
}
document.addEventListener('clickwave-theme', renderSide);

// ---------------------------------------------------------------- Routing
const ids = NAV_GROUPS.flatMap(([, links]) => links.map(([id]) => id));
function route() {
  const [path, tab] = location.hash.slice(1).split('/');
  const id = ids.includes(path) ? path : 'home';
  if (current && pages[current].hide) pages[current].hide();
  current = id;
  Object.entries(pages).forEach(([pid, p]) => { p.el.hidden = pid !== id; });
  if (id === 'controllers') pages[id].render(tab || 'controller');
  else pages[id].render();
  if (pages[id].show) pages[id].show();
  renderSide();
  $('main').scrollTop = 0;
}

// ---------------------------------------------------------------- Start
let domInputReady = false;
let browserPadsReady = false;
function useInput(diagnostics) {
  ui.hook = diagnostics?.hook ?? null;
  if (diagnostics?.controller?.ok) {
    ui.padBackend = 'native';
    onInput({ t: 'gp', devices: diagnostics.controller.devices });
  } else if (!browserPadsReady && navigator.getGamepads) {
    browserPadsReady = true;
    ui.padBackend = 'browser';
    startBrowserPads(onInput);
  }
  if (!ui.hook?.ok && !domInputReady) {
    domInputReady = true;
    attachDomInput();
    if (desktop) toast(t('toast.hookFail'), 'bad');
  }
}

async function init() {
  loadSettings(await backend.getSettings());
  const diagnostics = desktop ? await desktop.diag() : null;
  ui.counter = diagnostics?.inputCount ?? 0;
  ui.played = diagnostics?.playedCount ?? 0;
  const privacyVersion = diagnostics?.privacyVersion ?? 1;
  const termsVersion = diagnostics?.termsVersion ?? 1;
  const approved = S.privacyVersion === privacyVersion && S.termsVersion === termsVersion;
  if (S.randomOnStart && !diagnostics?.reopened) { S.accent = randomAccent(); S.themeId = 'custom'; }
  setLang(S.lang || diagnostics?.setupLanguage || detectLang());
  applyTheme(S);
  const updateSurface = createUpdateSurface(desktop);
  const setup = createSetup({ privacyVersion, termsVersion, refreshInput: async () => {
    if (desktop) useInput(await desktop.diag());
  } });
  document.addEventListener('system-theme', () => { setup.applyPreview(); renderSide(); });

  const label = h('b', { class: 'master-label' });
  const master = toggle({ label: '', plain: true, checked: S.enabled, onChange: (v) => { S.enabled = v; save(); desktop && desktop.setEnabled(v); } });
  const masterInput = master.querySelector('input');
  master.prepend(label);
  const setMasterText = () => { label.textContent = t('home.master'); masterInput.setAttribute('aria-label', t('home.master')); };

  pages = { home: createHome({ master }), library: createLibrary(), editor: createEditor(), look: createLook(),
    controllers: createInputTests(), settings: createSettings({ openSetup: setup.open, updateSurface }) };
  const main = $('main'); Object.values(pages).forEach((p) => { p.el.hidden = true; main.append(p.el); });
  $('#side').replaceChildren(h('a', { class: 'brand', href: '#home', 'aria-label': 'ClickWave' }, h('img', { class: 'mark', src: '../assets/icon.png', alt: '', width: 38, height: 38 }), h('b', {}, 'ClickWave')), sideNav, foot);

  addEventListener('hashchange', route);
  on('lang', () => { setMasterText(); renderSide(); if (current) pages[current].render(); });
  engine.ensure();

  if (desktop) {
    if (desktop.cameraScroll) {
      let orbit = false;
      const syncOrbit = () => {
        const active = document.hasFocus() && !!document.activeElement?.matches('.three-surface canvas:hover');
        if (active !== orbit) { orbit = active; desktop.cameraScroll(active); }
      };
      for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout', 'focus', 'blur']) {
        addEventListener(type, () => queueMicrotask(syncOrbit));
      }
      addEventListener('hashchange', () => desktop.routeChanged(location.hash));
    }
    const updateVisibility = (visible) => {
      setStageWindowVisible(visible);
      if (!visible) clearSoundCache();
    };
    let visibilityReported = false;
    desktop.onWindowVisible((visible) => { visibilityReported = true; updateVisibility(visible); });
    const visible = await desktop.windowVisible();
    if (!visibilityReported) updateVisibility(visible);
    desktop.onInput(onInput);
    desktop.onEnabled((v) => { S.enabled = v; masterInput.checked = v; save(); });
    desktop.setEnabled(S.enabled);
  }
  if (!desktop || approved) useInput(diagnostics);
  if (desktop && (!approved || !S.setupComplete)) setup.open({ required: true });
  document.addEventListener('pointerdown', () => engine.resume(), { once: true });      // Browser-Autoplay-Regel
  await refreshPacks();

  for (const kind of DEVICE_KINDS) {
    if (!ui.packs[kind].some((p) => p.id === S[K[kind].pack])) S[K[kind].pack] = ui.packs[kind][0] && ui.packs[kind][0].id;
  }
  setMasterText();
  if (!location.hash && ['controllers', 'library'].includes(S.startPage)) {
    history.replaceState(null, '', '#' + S.startPage);
  }
  route();
  await Promise.all(DEVICE_KINDS.map((k) => S[K[k].pack] && selectPack(k, S[K[k].pack], { preview: false })));
  await rebuildOverrides();
  window.__ms = { engine, S, ui, onInput, selectPack, pages };    // Test-Haken
}
init().catch((e) => { console.error(e); toast('Start failed: ' + e.message, 'bad'); });
