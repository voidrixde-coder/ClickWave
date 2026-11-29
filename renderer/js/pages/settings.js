import { h, icon, slider, toggle, segmented, toast } from '../widgets.js';
import { t } from '../i18n.js';
import { S, ui, engine, desktop, backend, save, saveNow, doImport, padStatus, activePad, DEVICE_KINDS, emit } from '../core.js';
import { applyTheme } from '../theme.js';

const TABS = [['audio', 'volume'], ['app', 'monitor'], ['updates', 'download'], ['data', 'shield'], ['diagnostics', 'pulse']];
const percent = (v) => Math.round(v * 100) + ' %';

export function createSettings({ openSetup, updateSurface }) {
  const el = h('section', { class: 'page', id: 'page-settings', 'aria-labelledby': 'h-set' });
  const title = h('h1', { id: 'h-set' }), sub = h('p', { class: 'home-subtitle' });
  const tabs = h('div', { class: 'settings-tabs' }), body = h('div', { class: 'panels', role: 'tabpanel', id: 'settings-panel' });
  const diag = h('dl', { class: 'diag' }), log = h('ol', { class: 'log' });
  let timer, tab = 'audio';
  el.append(h('header', { class: 'page-head' }, h('div', {}, title, sub)), tabs, body);

  const panel = (glyph, key, ...content) => h('section', { class: 'panel settings-card' },
    h('h2', {}, icon(glyph), t(key)), content);
  const option = (setting, key, effect) => toggle({ label: t(key), checked: S[setting], onChange: (value) => {
    S[setting] = value; effect?.(); save();
  } });
  const range = (setting, key, { max = 1, step = .01, format = percent, effect } = {}) =>
    h('div', { class: 'setting-range' }, h('span', {}, t(key)), slider({
      label: t(key), value: S[setting], max, step, fmt: format,
      onInput: (value) => { S[setting] = value; effect?.(); save(); },
    }).el);

  async function renderDiag() {
    if (tab !== 'diagnostics' || el.hidden) return;
    const a = engine.info, d = desktop ? await desktop.diag() : null;
    if (tab !== 'diagnostics' || el.hidden) return;
    const padMode = ui.padBackend === 'native' ? 'set.padGlobal' : ui.padBackend === 'browser' ? 'set.padWindow' : null;
    const row = (k, v, c = '') => [h('dt', {}, k), h('dd', { class: c }, v)];
    diag.replaceChildren(
      ...row(t('set.input'), !desktop ? t('set.inBrowser') : d.hook.ok ? t('set.inGlobal') : t('set.inWindow') + ' · ' + d.hook.error,
        !desktop ? 'warn' : d.hook.ok ? 'ok' : 'bad'),
      ...row(t('nav.controller'), [padMode && t(padMode), padStatus(), activePad()?.name].filter(Boolean).join(' · ')),
      ...row(t('set.audio'), a.rate ? a.rate + ' Hz · ~' + a.latency + ' ms' : '—'),
      ...row(t('set.played'), String(ui.played)),
      ...row(t('set.packs'), t('set.packsVal', { k: ui.packs.keyboard.length, m: ui.packs.mouse.length, c: ui.packs.controller.length, s: ui.packs.scroll.length })),
      ...(d ? row(t('set.system'), d.platform + '/' + d.arch + ' · ' + (d.runtime || 'Electron ' + d.electron)) : []));
    log.replaceChildren(...ui.events.map((e) => h('li', { class: e.ok ? '' : 'off' },
      h('time', {}, e.t.toLocaleTimeString()), e.what, e.ok ? '' : ' (' + t('set.silent') + ')')));
    if (!ui.events.length) log.append(h('li', { class: 'muted' }, t('test.noHistory')));
  }

  function audioPanel() {
    return [
      panel('volume', 'set.output',
        range('masterVol', 'set.masterVol', { effect: () => engine.updateVolume() }),
        range('pitchVar', 'set.pitch', { max: .15, step: .005, format: (v) => '±' + percent(v) }),
        option('pan', 'set.pan'),
        range('panWidth', 'set.panWidth')),
      panel('sound-bank', 'set.playback',
        option('keyUp', 'set.keyUp'),
        option('previewOnSelect', 'set.previewOnSelect'),
        option('wheelFromPack', 'set.wheelFromPack'),
        h('p', { class: 'muted' }, t('set.wheelHint')),
        h('div', { class: 'btns', role: 'group', 'aria-label': t('set.test') }, DEVICE_KINDS.map((kind) => h('button', {
          class: 'btn', 'aria-label': t('home.listen') + ' · ' + t('nav.' + kind),
          onclick: async () => { await engine.resume(); engine.preview(kind); },
        }, icon(kind), t('nav.' + kind))))),
    ];
  }
  function appPanel() {
    const starts = [['home', 'nav.home'], ['library', 'nav.library'], ['controllers', 'test.nav']];
    const start = h('select', { 'aria-label': t('set.startPage'), onchange: (e) => { S.startPage = e.target.value; save(); } },
      starts.map(([value, key]) => h('option', { value }, t(key))));
    start.value = S.startPage;
    return [
      panel('monitor', 'set.system', !updateSurface.store && option('autostart', 'set.autostart'),
        option('closeToTray', 'set.tray'),
        h('label', { class: 'setting-range' }, t('set.startPage'), start),
        h('p', { class: 'muted' }, t('set.shortcut'), ' ', h('kbd', {}, 'Ctrl'), ' + ', h('kbd', {}, 'Alt'), ' + ', h('kbd', {}, 'M'))),
      panel('palette', 'nav.look', option('reduceMotion', 'set.reduceMotion', () => applyTheme(S)),
        h('a', { class: 'btn', href: '#look' }, icon('palette'), t('nav.look'))),
    ];
  }
  function dataPanel() {
    return [
      panel('folder', 'set.ownPacks', h('p', { class: 'muted' }, t('set.ownPacksHint')),
        h('div', { class: 'btns' },
          h('button', { class: 'btn', disabled: !desktop, onclick: () => doImport('zip') }, icon('zip'), 'ZIP'),
          h('button', { class: 'btn', disabled: !desktop, onclick: () => doImport('dir') }, icon('folder'), t('set.folder')),
          h('button', { class: 'btn', disabled: !desktop, onclick: () => backend.openFolder().catch((e) => toast(e.message, 'bad')) },
            icon('folder'), t('set.openFolder')))),
      panel('shield', 'setup.privacy',
        h('div', { class: 'btns' },
          h('button', { class: 'btn', onclick: () => openSetup() }, icon('settings'), t('setup.open')),
          h('button', { class: 'btn', onclick: () => openSetup({ review: 'privacy' }) }, t('setup.readPrivacy')),
          h('button', { class: 'btn', onclick: () => openSetup({ review: 'terms' }) }, t('setup.terms')))),
      h('p', { class: 'muted foot wide' }, t('set.credits')),
    ];
  }
  function diagnosticPanel() {
    return [
      panel('pulse', 'set.diag', diag,
        h('a', { class: 'btn', href: '#controllers/keyboard' }, icon('pulse'), t('test.title'))),
      panel('keyboard', 'set.log', log,
        h('button', { class: 'btn', onclick: () => { ui.events.length = 0; emit('input-activity'); renderDiag(); } }, icon('trash'), t('set.clearLog'))),
    ];
  }
  const updatesPanel = () => [
    panel('download', 'set.tab.updates', updateSurface.store ? null : h('p', { class: 'muted' }, t('update.how')),
      !updateSurface.store && toggle({ label: t('update.automatic'), checked: S.autoUpdates, onChange: async (enabled) => {
        S.autoUpdates = enabled;
        emit('updates-preference');
        await saveNow();
        if (enabled && desktop) updateSurface.check();
      } }), updateSurface.panel),
  ];
  const panels = { audio: audioPanel, app: appPanel, updates: updatesPanel, data: dataPanel, diagnostics: diagnosticPanel };

  function render() {
    title.textContent = t('nav.settings');
    sub.textContent = t('set.intro');
    log.setAttribute('aria-label', t('set.log'));
    const choose = (id) => {
      tab = id; render();
      tabs.querySelector('[aria-selected="true"]').focus();
    };
    const selector = segmented(TABS.map(([id, ic]) => ({ id, ic, text: t('set.tab.' + id) })), tab, choose, { label: title.textContent });
    for (const button of selector.children) {
      button.id = 'settings-tab-' + button.dataset.id;
      button.setAttribute('aria-controls', body.id);
    }
    body.setAttribute('aria-labelledby', 'settings-tab-' + tab);
    tabs.replaceChildren(selector);
    body.replaceChildren(...panels[tab]());
    renderDiag();
  }
  return { id: 'settings', el, render,
    show() { clearInterval(timer); timer = setInterval(renderDiag, 650); },
    hide() { clearInterval(timer); },
  };
}
