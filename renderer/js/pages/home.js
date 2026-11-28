import { h, icon, waveSvg, slider, toggle, segmented } from '../widgets.js';
import { keyboardView, mouseView, controllerView, keyboardSizeButton } from '../devices.js';
import { t } from '../i18n.js';
import { S, ui, K, DEVICE_KINDS, activePad, activePadFamily, padStatus, sampleLabel, meta, waveOf, engine, desktop, step, randomPack, save, setKeyboardCompact, setSlot, patchSlot, slotLabel, on } from '../core.js';
import { pickSound } from '../picker.js';


let sliding = false, slideT = null;

export function createHome({ master }) {
  const el = h('section', { class: 'page', id: 'page-home', 'aria-labelledby': 'h-home' });
  const kv = keyboardView(), mv = mouseView(), pv = controllerView();
  let lastKind, lastKey, shownDevice = 'keyboard', pulseTimer;
  const last = h('strong', { class: 'last' }), count = h('span', { class: 'muted' });
  const pill = h('span', { class: 'pill' });
  const rows = h('div', { class: 'srows' });
  const title = h('h1', { id: 'h-home' });
  const sub = h('p', { class: 'home-subtitle' });
  const testLink = h('a', { class: 'btn home-test-link', href: '#controllers/keyboard' });
  const head = h('header', { class: 'page-head' }, h('div', {}, title, sub),
    h('div', { class: 'head-actions' }, pill, testLink, master));
  const liveTitle = h('h2', { class: 'live-title', id: 'home-live-title' });
  const deviceTabs = h('div', { class: 'live-tabs' });
  const liveTop = h('div', { class: 'live-top' }, liveTitle, deviceTabs);
  const lastCaption = h('span', { class: 'muted' });
  const liveFoot = h('div', { class: 'live-foot' }, h('div', { class: 'last-wrap' }, lastCaption, last), count);
  const layoutTag = h('span', { class: 'layout-tag' });
  const keyboardSize = keyboardSizeButton(() => setKeyboardCompact(!S.kbCompact));
  const padInfo = h('span', { class: 'pad-status', role: 'status' });
  const labIcon = h('a', { class: 'link home-device-action', href: '#controllers' });
  const editLink = (kind) => h('a', { class: 'link home-device-action', href: '#editor', onclick: () => { ui.editDevice = kind; } });
  const editMouse = editLink('mouse'), editKeyboard = editLink('keyboard');
  const mouseInfo = h('span', { class: 'device-meta' });
  const boxes = {
    keyboard: h('div', { class: 'device-box keyboard-box', id: 'home-device-keyboard', role: 'tabpanel' },
      h('div', { class: 'device-head' }, h('div', { class: 'device-details' }, layoutTag, keyboardSize.el), editKeyboard), kv.el),
    mouse: h('div', { class: 'device-box mouse-box', id: 'home-device-mouse', role: 'tabpanel' },
      h('div', { class: 'device-head' }, mouseInfo, editMouse), h('div', { class: 'mouse-wrap' }, mv.el)),
    controller: h('div', { class: 'device-box pad-box', id: 'home-device-controller', role: 'tabpanel' },
      h('div', { class: 'device-head' }, padInfo, labIcon), pv.el),
  };
  const live = h('section', { class: 'panel live', 'aria-labelledby': liveTitle.id }, liveTop,
    h('div', { class: 'live-body' }, Object.values(boxes)), liveFoot);
  const profiles = h('h2', { class: 'profiles-title', id: 'home-profiles-title' });
  el.append(head, h('div', { class: 'home-workspace' }, live,
    h('section', { class: 'profiles', 'aria-labelledby': profiles.id }, profiles, rows)));
  master.classList.add('master-control');

  // ---------------------------------------------------------------- Zeilen
  const wave = (kind, p) => h('div', { class: 'thumb' }, waveSvg(p ? waveOf(kind, p) : null));
  const volume = (text, control) => h('div', { class: 'profile-volume' }, h('span', {}, text), control.el);
  function soundRow(kind, label) {
    const k = K[kind], p = meta(kind, S[k.pack]);
    const vol = slider({ label: t('home.volume') + ' ' + label, value: S[k.vol], max: 1, fmt: (v) => Math.round(v * 100) + ' %', onInput: (v) => { S[k.vol] = v; save(); } });
    return h('article', { class: 'srow' },
      h('div', { class: 'profile-head' }, wave(kind, p),
        h('div', { class: 'srow-main' }, h('div', { class: 'profile-label' }, label),
          h('div', { class: 'name', title: p ? p.name : '' }, p ? p.name : t('common.loading'))),
        h('button', { class: 'icon-btn profile-play', title: t('home.listen'),
          'aria-label': t('home.listen') + ' · ' + label, onclick: async () => { await engine.resume(); engine.preview(kind); } }, icon('play'))),
      volume(t('home.volume'), vol),
      h('div', { class: 'profile-actions' },
        toggle({ label, plain: true, checked: S[k.on], onChange: (v) => { S[k.on] = v; save(); } }),
        h('a', { class: 'link', href: '#library', onclick: () => { ui.libTab = kind; } }, t('home.browse'), icon('next')),
        h('details', { class: 'profile-more' },
          h('summary', { class: 'icon-btn', title: t('home.more'), 'aria-label': t('home.more') + ' · ' + label }, icon('more')),
          h('div', { class: 'profile-menu' },
            h('button', { type: 'button', onclick: () => step(kind, -1) }, icon('prev'), t('home.prev')),
            h('button', { type: 'button', onclick: () => step(kind, 1) }, icon('next'), t('home.next')),
            h('button', { type: 'button', onclick: () => randomPack(kind) }, icon('shuffle'), t('home.random'))))));
  }
  function scrollRow() {
    const slot = S.map.mouse.wheel, has = slot && slot.t === 'file' || slot && slot.t === 'pack';
    const usesProfile = !slot && S.wheelFromPack && engine.packs.mouse?.defs.wheel;
    const vol = slider({ label: t('home.volume') + ' ' + t('mouse.wheel'), value: has ? slot.vol ?? 1 : 1, max: 1.5, disabled: !has, fmt: (v) => Math.round(v * 100) + ' %', onInput: (v) => { sliding = true; clearTimeout(slideT); slideT = setTimeout(() => { sliding = false; }, 500); patchSlot('mouse', ['wheel'], { vol: v }); } });
    return h('article', { class: 'srow' + (has ? '' : ' off') },
      h('div', { class: 'profile-head' }, h('div', { class: 'thumb scroll' }, icon('mouse')),
        h('div', { class: 'srow-main' }, h('div', { class: 'profile-label' }, t('mouse.wheel')),
          h('div', { class: 'name' }, has ? slotLabel(slot) : t(usesProfile ? 'home.profileWheel' : 'home.scrollNone')))),
      volume(t('home.wheelVolume'), vol),
      h('div', { class: 'profile-actions ctrl' },
        h('button', { class: 'btn', onclick: async () => {
          const r = await pickSound({ title: t('mouse.wheel'), target: 'wheel', current: slot });
          if (r) { await setSlot('mouse', ['wheel'], r.t === 'none' ? null : r); }
        } }, icon('play'), has ? t('home.change') : t('home.chooseSound')),
        has && h('button', { class: 'icon-btn', title: t('common.remove'), 'aria-label': t('common.remove'), onclick: () => setSlot('mouse', ['wheel'], null) }, icon('x'))));
  }

  function renderRows() { rows.replaceChildren(...DEVICE_KINDS.map((kind) => soundRow(kind, t('nav.' + kind))), scrollRow()); }
  function renderStatus() {
    pill.hidden = !!(desktop && ui.hook?.ok);
    if (!desktop) { pill.className = 'pill warn'; pill.textContent = t('status.browser'); pill.title = ''; }
    else if (pill.hidden) { pill.textContent = ''; pill.title = ''; }
    else { pill.className = 'pill warn'; pill.textContent = t('status.windowOnly'); pill.title = ui.hook ? ui.hook.error || '' : ''; }
  }
  function renderKeyboard() { kv.layout(S.kbCompact); keyboardSize.render(S.kbCompact); }
  function renderPad() {
    pv.layout(activePadFamily());
    pv.showHeld(ui.padHeld.get(ui.padActive));
    pv.showAxes(ui.padAxes.get(ui.padActive));
    padInfo.textContent = padStatus();
    padInfo.classList.toggle('connected', !!activePad());
    padInfo.title = activePad()?.name || '';
  }
  function renderLast() {
    last.textContent = lastKind ? sampleLabel(lastKind, lastKey) : t('home.emptyInput');
    count.textContent = ui.counter === 1 ? t('home.counter.one') : t('home.counter', { n: ui.counter });
  }
  function note(kind, key) {
    lastKind = kind; lastKey = key; renderLast();
    if (el.hidden) return;
    el.dataset.input = kind;
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => { delete el.dataset.input; }, 210);
  }
  function renderDeviceTabs() {
    const choose = (id) => {
      shownDevice = id;
      renderDeviceTabs();
      deviceTabs.querySelector('[aria-selected="true"]').focus();
    };
    const tabs = segmented(DEVICE_KINDS.map((id) => ({ id, text: t('nav.' + id), ic: id })), shownDevice, choose,
      { label: t('home.workbench') });
    tabs.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const i = DEVICE_KINDS.indexOf(shownDevice), n = DEVICE_KINDS.length;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? n - 1
        : (i + (event.key === 'ArrowRight' ? 1 : n - 1)) % n;
      choose(DEVICE_KINDS[next]);
    });
    for (const button of tabs.children) {
      const id = button.dataset.id, panel = boxes[id];
      button.id = 'home-tab-' + id;
      button.setAttribute('aria-controls', panel.id);
      button.tabIndex = id === shownDevice ? 0 : -1;
      panel.setAttribute('aria-labelledby', button.id);
      panel.hidden = id !== shownDevice;
    }
    deviceTabs.replaceChildren(tabs);
  }
  function render() {
    title.textContent = t('home.title');
    sub.textContent = t('home.studio');
    testLink.replaceChildren(icon('pulse'), t('test.nav'));
    labIcon.replaceChildren(icon('controller'), t('lab.short'));
    for (const edit of [editMouse, editKeyboard]) edit.replaceChildren(icon('settings'), t('home.edit'));
    mouseInfo.textContent = t('home.mouseButtons');
    lastCaption.textContent = t('home.lastInput');
    liveTitle.textContent = t('home.workbench');
    profiles.textContent = t('home.profiles');
    renderDeviceTabs();
    layoutTag.textContent = document.documentElement.lang === 'de' ? 'ISO-DE' : 'US-ANSI';
    renderKeyboard(); mv.labels(); renderPad(); renderLast();
    renderStatus(); renderRows();
  }
  on('devices', renderPad);
  on('pad-axis', ({ detail }) => pv.showAxes(detail));
  on('keyboard-size', renderKeyboard);
  ['active', 'packs', 'overrides'].forEach((e) => on(e, () => { if (!el.hidden && !sliding) renderRows(); }));

  return {
    id: 'home', el, render,
    key(code, down) { kv.press(code, down); if (down) note('keyboard', code); },
    click(name, down) { mv.press(name, down); if (down) note('mouse', name); },
    pad(key, down) { pv.showHeld(ui.padHeld.get(ui.padActive)); if (down) note('controller', key); },
    scroll(dir) { mv.pulse(dir); note('mouse', 'wheel'); },
    renderStatus,
  };
}
