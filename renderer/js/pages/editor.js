import { h, icon, slider, segmented, confirmAction } from '../widgets.js';
import { keyboardView, mouseView, controllerView, keyboardSizeButton } from '../devices.js';
import { PAD_GROUPS } from '../controller.js';
import { t } from '../i18n.js';
import { S, ui, DEVICE_KINDS, activePadFamily, sampleLabel, engine, meta, setKeyboardCompact, setSlot, patchSlot, slotLabel, on, K } from '../core.js';
import { pickSound } from '../picker.js';
import { KEY_GROUPS } from '../keys.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let sliding = false, slideT = null;          // während des Ziehens eines Reglers die Oberfläche nicht neu aufbauen
const slide = (fn) => (v) => { sliding = true; clearTimeout(slideT); slideT = setTimeout(() => { sliding = false; }, 500); fn(v); };

export function createEditor() {
  const el = h('section', { class: 'page', id: 'page-editor', 'aria-labelledby': 'h-editor' });
  let tab = 'keyboard';
  const sel = Object.fromEntries(DEVICE_KINDS.map((kind) => [kind, new Set()]));

  function select(kind, key, event) {
    const selection = sel[kind];
    if (event?.shiftKey || event?.ctrlKey || event?.metaKey) {
      if (selection.has(key)) selection.delete(key); else selection.add(key);
    } else {
      selection.clear(); selection.add(key);
    }
    refresh();
  }
  const kv = keyboardView({ interactive: true, onKey: (key, event) => select('keyboard', key, event) });
  const mv = mouseView({ interactive: true, onPart: (key) => select('mouse', key) });
  const pv = controllerView({ interactive: true, onPart: (key, event) => select('controller', key, event) });

  const title = h('h1', { id: 'h-editor' });
  const sub = h('p', { class: 'muted' });
  const tabs = h('div', { class: 'editor-tabs' });
  const resetAll = h('button', { class: 'btn', onclick: async () => {
    const confirmed = await confirmAction({
      title: t('editor.resetAll'), message: t('editor.resetAllConfirm'),
      cancel: t('common.cancel'), action: t('common.reset'), glyph: 'reset',
    });
    if (!confirmed) return;
    for (const kind of DEVICE_KINDS) await setSlot(kind, Object.keys(S.map[kind]), null);
  } });
  const groups = h('div', { class: 'chips' });
  const keyboardSize = keyboardSizeButton(() => setKeyboardCompact(!S.kbCompact));
  const keyboardTools = h('div', { class: 'keyboard-tools' }, groups, keyboardSize.el);
  const stage = h('div', { class: 'panel stage' });
  const inspector = h('div', { class: 'panel inspector' });
  const legend = h('p', { class: 'legend muted' });
  el.append(h('header', { class: 'page-head' }, h('div', {}, title, sub), h('div', { class: 'head-actions' }, resetAll)), tabs, h('div', { class: 'editor-workspace' }, h('div', { class: 'editor-canvas' }, stage, legend), inspector));

  // ---------------------------------------------------------------- Auswahl & Inspektor
  const curKeys = () => [...sel[tab]];
  const labelOf = (k) => sampleLabel(tab, k);

  function renderGroups() {
    const keyboardDefs = [['all', 'editor.g.all'], ['letters', 'editor.g.letters'], ['numbers', 'editor.g.numbers'], ['fkeys', 'editor.g.fkeys'], ['mods', 'editor.g.mods'], ['arrows', 'editor.g.arrows'], ['numpad', 'editor.g.numpad'], ['special', 'editor.g.special']];
    const kind = tab;
    const defs = kind === 'controller' ? [['all', 'editor.g.all'], ['buttons', 'pad.buttons'], ['sticks', 'pad.sticks'],
      ['shoulders', 'pad.shoulders'], ['dpad', 'pad.dpad']] : keyboardDefs;
    const sets = kind === 'controller' ? PAD_GROUPS : KEY_GROUPS;
    groups.replaceChildren(...defs.map(([id, key]) => h('button', { class: 'chip', onclick: () => {
      const picked = sets[id];
      if (kind === 'keyboard' && id !== 'all' && picked.some((code) => !kv.has(code))) setKeyboardCompact(false);
      sel[kind] = new Set(kind === 'keyboard' ? picked.filter((code) => kv.has(code)) : picked);
      refresh();
    } }, t(key))),
      h('button', { class: 'chip ghost', onclick: () => { sel[kind].clear(); refresh(); } }, t('editor.clearSel')));
  }

  function renderInspector() {
    const keys = curKeys(), kind = tab;
    if (!keys.length) {
      inspector.replaceChildren(h('div', { class: 'insp-empty' }, icon(kind), h('p', {}, t({ keyboard: 'editor.hintKeys', mouse: 'editor.hintMouse', controller: 'editor.hintPad' }[kind]))));
      return;
    }
    const slots = keys.map((k) => S.map[kind][k]);
    const uniform = slots.every((s) => same(s, slots[0]));
    const slot = uniform ? slots[0] : null;
    const isWheelOnly = kind === 'mouse' && keys.length === 1 && keys[0] === 'wheel';
    const hasSound = uniform && slot && slot.t !== 'none';
    const shown = keys.slice(0, 8).map(labelOf).join(', ') + (keys.length > 8 ? ` +${keys.length - 8}` : '');

    let current;
    if (!uniform) current = t('editor.mixed');
    else if (slot) current = slotLabel(slot);
    else if (isWheelOnly) current = t('editor.wheelSilent');
    else current = t('slot.defaultPack', { name: meta(kind, S[K[kind].pack])?.name || '–' });

    const vol = slider({ label: t('editor.volume'), min: 0, max: 1.5, step: 0.05, value: hasSound ? slot.vol ?? 1 : 1, disabled: !hasSound, fmt: (v) => Math.round(v * 100) + ' %', onInput: slide((v) => patchSlot(kind, keys, { vol: v })) });
    const pit = slider({ label: t('editor.pitch'), min: -12, max: 12, step: 1, value: hasSound ? slot.pitch || 0 : 0, disabled: !hasSound, fmt: (v) => (v > 0 ? '+' : '') + v + ' st', onInput: slide((v) => patchSlot(kind, keys, { pitch: v })) });

    inspector.replaceChildren(
      h('div', { class: 'insp-head' },
        h('div', {}, h('div', { class: 'eyebrow' }, t('editor.selected', { n: keys.length })), h('div', { class: 'insp-keys' }, shown)),
        h('div', { class: 'insp-cur' }, h('div', { class: 'eyebrow' }, t('editor.sound')), h('div', { class: 'name' + (slot || isWheelOnly ? '' : ' dim') }, current))),
      h('div', { class: 'insp-actions' },
        h('button', { class: 'btn primary', onclick: async () => {
          const r = await pickSound({ title: shown, target: isWheelOnly ? 'wheel' : kind, current: slot });
          if (r) await setSlot(kind, keys, r);
        } }, icon('play'), t('editor.choose')),
        h('button', { class: 'btn', onclick: () => setSlot(kind, keys, { t: 'none' }) }, icon('mute'), t('editor.mute')),
        h('button', { class: 'btn', disabled: !slots.some(Boolean), onclick: () => setSlot(kind, keys, null) }, icon('reset'), t('editor.reset')),
        h('button', { class: 'btn', onclick: async () => { await engine.resume(); const k = keys[0]; engine.play(kind, k); setTimeout(() => engine.play(kind, k, true), 80); } }, icon('play'), t('editor.test'))),
      h('div', { class: 'insp-sliders' }, h('label', {}, t('editor.volume')), vol.el, h('label', {}, t('editor.pitch')), pit.el));
  }

  function refresh() {
    renderInspector();
    kv.select(sel.keyboard); kv.mark(S.map.keyboard);
    mv.select([...sel.mouse][0]); mv.mark(S.map.mouse);
    pv.select(sel.controller); pv.mark(S.map.controller);
  }

  function renderTabs() {
    tabs.replaceChildren(segmented(DEVICE_KINDS.map((id) => ({ id, text: t('nav.' + id), ic: id, badge: Object.keys(S.map[id]).length || null })), tab, (id) => { tab = id; render(); }, { label: t('editor.type') }));
  }

  function render() {
    if (ui.editDevice) {
      tab = ui.editDevice;
      delete ui.editDevice;
    }
    title.textContent = t('nav.editor');
    resetAll.replaceChildren(icon('reset'), t('editor.resetAll'));
    sub.textContent = t('editor.sub');
    legend.replaceChildren(h('span', { class: 'lg custom' }), t('editor.legendCustom'), h('span', { class: 'lg mute' }), t('editor.legendMute'));
    renderTabs(); renderGroups();
    kv.layout(S.kbCompact); keyboardSize.render(S.kbCompact); mv.labels(); pv.layout(activePadFamily());
    if (tab === 'keyboard') sel.keyboard = new Set([...sel.keyboard].filter((key) => kv.has(key)));
    stage.className = 'panel stage ' + tab;
    if (tab === 'keyboard') stage.replaceChildren(keyboardTools, kv.el);
    if (tab === 'controller') stage.replaceChildren(groups, h('div', { class: 'pad-stage' }, pv.el));
    if (tab === 'mouse') stage.replaceChildren(h('div', { class: 'mouse-stage' }, mv.el, h('ul', { class: 'mouse-legend' },
      ...['left', 'right', 'middle', 'wheel', 'back', 'forward'].map((key) => h('li', {},
        h('button', { class: 'link', onclick: () => select('mouse', key) }, sampleLabel('mouse', key)),
        h('span', { class: 'muted' }, S.map.mouse[key] ? slotLabel(S.map.mouse[key]) : key === 'wheel' ? t('editor.wheelSilent') : t('slot.default')))))));
    refresh();
  }
  on('overrides', () => { if (el.hidden) return; if (sliding) { kv.mark(S.map.keyboard); mv.mark(S.map.mouse); pv.mark(S.map.controller); } else render(); });
  on('keyboard-size', () => { if (!el.hidden && tab === 'keyboard') render(); });
  on('active', () => { if (!el.hidden) renderInspector(); });
  on('devices', () => {
    pv.layout(activePadFamily()); pv.showHeld(ui.padHeld.get(ui.padActive));
    pv.showAxes(ui.padAxes.get(ui.padActive));
    if (!el.hidden && tab === 'controller') refresh();
  });
  on('pad-axis', ({ detail }) => pv.showAxes(detail));

  return {
    id: 'editor', el, render,
    key(code, down) { kv.press(code, down); },
    click(name, down) { mv.press(name, down); },
    pad() { pv.showHeld(ui.padHeld.get(ui.padActive)); },
    scroll(dir) { mv.pulse(dir); },
  };
}
