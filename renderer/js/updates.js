import { h, icon, $ } from './widgets.js';
import { t } from './i18n.js';
import { on, saveNow, S } from './core.js';

const VISIBLE = new Set(['available', 'downloading', 'ready', 'installing']);
const glyphs = { checking: 'reset', available: 'download', downloading: 'download', ready: 'check',
  installing: 'reset', error: 'reset' };

export function createUpdateSurface(desktop, { store = false, current } = {}) {
  const rail = $('#update-rail');
  const panel = h('div', { class: 'update-panel-content' });
  let state = { phase: store ? 'store' : desktop ? 'idle' : 'unsupported', current }, received = false;
  const run = (action) => () => Promise.resolve().then(action).catch(() => {
    state = { ...state, phase: 'error', manual: true };
    render();
  });
  const check = run(() => desktop.checkUpdate());

  function actionButton(key, action, primary = false) {
    return h('button', { type: 'button', class: primary ? 'btn primary update-action' : 'btn update-action',
      onclick: run(action) }, t('update.' + key));
  }

  function details(compact) {
    const { phase, version, current, percent } = state;
    const key = phase === 'ready' && !S.autoUpdates ? 'readyManual' : phase;
    const label = t('update.' + key, { version: version || current || '' });
    const text = h('span', { class: 'update-message', role: 'status' }, label);
    const buttons = [];
    if (phase === 'ready') buttons.push(actionButton('restart', async () => {
      await saveNow();
      await desktop.installUpdate();
    }, true));
    if (phase === 'error') buttons.push(actionButton('check', () => desktop.checkUpdate()));
    if (!compact && ['idle', 'current'].includes(phase)) buttons.push(h('button',
      { type: 'button', class: 'btn update-action', onclick: check }, icon('reset'), t('update.check')));
    const meter = phase === 'downloading' && h('span', { class: 'update-meter' },
      h('progress', { max: 100, value: percent ?? 0, 'aria-label': t('update.downloadMeter') }),
      h('span', {}, (percent ?? 0) + ' %'));
    return [icon(glyphs[phase] ?? 'check', 'update-glyph'), text, meter, ...buttons];
  }

  function render() {
    const visible = VISIBLE.has(state.phase) || !!(state.manual && state.phase === 'error');
    rail.hidden = !visible;
    if (visible) rail.replaceChildren(h('div', { class: 'update-chip', 'data-phase': state.phase }, details(true)));
    panel.replaceChildren(h('div', { class: 'update-inline', 'data-phase': state.phase }, details(false)));
  }

  if (!store) {
    desktop?.onUpdate((next) => { received = true; if (next) { state = next; render(); } });
    desktop?.updateStatus().then((next) => { if (next && !received) { state = next; render(); } }).catch(() => {});
  }
  on('lang', render);
  on('updates-preference', render);
  render();
  return { panel, check, store };
}
