import { h, icon, $ } from './widgets.js';
import { t, getLang } from './i18n.js';
import { ui, on } from './core.js';

export const NAV_GROUPS = [
  ['nav.workspace', [['home', 'home', 'nav.home'], ['controllers', 'pulse', 'test.nav']]],
  ['nav.customize', [['library', 'sound-bank', 'nav.library'], ['editor', 'keyboard', 'nav.editor'], ['look', 'palette', 'nav.look']]],
  [null, [['settings', 'settings', 'nav.settings']]],
];

const brand = (className) => h('a', { class: className, href: '#home', 'aria-label': 'ClickWave' },
  h('img', { class: 'mark', src: '../assets/icon.png', alt: '', width: 38, height: 38 }),
  h('b', {}, 'ClickWave'));

function createActivity() {
  const trigger = h('button', {
    class: 'icon-btn activity-trigger', id: 'activity-trigger', type: 'button',
    popovertarget: 'session-activity', 'aria-expanded': 'false', 'aria-controls': 'session-activity',
  }, icon('clock'));
  const title = h('h2', { id: 'activity-heading' });
  const description = h('p', { class: 'muted' });
  const close = h('button', {
    class: 'icon-btn', type: 'button', popovertarget: 'session-activity', popovertargetaction: 'hide',
  }, icon('x'));
  const inputLabel = h('dt'), soundLabel = h('dt');
  const inputTotal = h('dd'), soundTotal = h('dd');
  const entryTitle = h('h3');
  const playedLabel = h('span');
  const playedOnly = h('input', { type: 'checkbox', onchange: render });
  const list = h('ol', { class: 'activity-list' });
  const panel = h('section', {
    class: 'activity-panel', id: 'session-activity', popover: 'auto', 'aria-labelledby': title.id,
  }, h('header', { class: 'activity-head' }, h('div', {}, title, description), close),
  h('dl', { class: 'activity-stats' },
    h('div', {}, inputLabel, inputTotal),
    h('div', {}, soundLabel, soundTotal)),
  h('div', { class: 'activity-filters' }, entryTitle,
    h('label', { class: 'activity-checkbox' }, playedOnly, playedLabel)),
  list);

  let pending = 0;
  let formatter, numberFormat;
  function render() {
    inputTotal.textContent = numberFormat.format(ui.counter);
    soundTotal.textContent = numberFormat.format(ui.played);
    const events = ui.events.filter((event) => !playedOnly.checked || event.ok);
    list.replaceChildren(...events.map(({ t: time, what, ok }) => h('li', {},
      h('span', { class: 'activity-icon', 'data-played': String(ok), title: t(ok ? 'activity.played' : 'activity.silent') },
        icon(ok ? 'pulse' : 'mute'), h('span', { class: 'sr-only' }, t(ok ? 'activity.played' : 'activity.silent'))),
      h('span', { class: 'activity-name' }, what),
      h('time', { datetime: time.toISOString() }, formatter.format(time)))));
    if (!events.length) list.append(h('li', { class: 'activity-empty muted' },
      t(playedOnly.checked ? 'activity.noSounds' : 'test.noHistory')));
  }

  function localize() {
    const lang = getLang();
    formatter = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    numberFormat = new Intl.NumberFormat(lang);
    title.textContent = t('activity.title');
    description.textContent = t('activity.local');
    inputLabel.textContent = t('activity.inputs');
    soundLabel.textContent = t('activity.sounds');
    entryTitle.textContent = t('activity.recent');
    playedLabel.textContent = t('activity.filter');
    trigger.title = t('activity.title');
    trigger.setAttribute('aria-label', trigger.title);
    close.title = t('common.close');
    close.setAttribute('aria-label', close.title);
    render();
  }

  panel.addEventListener('beforetoggle', (event) => {
    trigger.setAttribute('aria-expanded', String(event.newState === 'open'));
    if (event.newState === 'open') render();
    else if (pending) { cancelAnimationFrame(pending); pending = 0; }
  });
  on('input-activity', () => {
    if (pending || !panel.matches(':popover-open')) return;
    pending = requestAnimationFrame(() => { pending = 0; render(); });
  });
  return { trigger, panel, localize };
}

export function createShell({ master, onTheme, onLanguage }) {
  const nav = h('nav', { class: 'side-nav' });
  const skip = h('button', { type: 'button', class: 'skip-link', onclick: () => $('#main').focus() });
  const entries = new Map();
  const headings = [];
  for (const [heading, links] of NAV_GROUPS) {
    const label = heading && h('div', { class: 'nav-heading' });
    if (label) headings.push([label, heading]);
    const items = links.map(([id, glyph, key]) => {
      const text = h('span', { class: 'nav-name' });
      const short = ['editor', 'settings'].includes(id) && h('span', { class: 'nav-short', 'aria-hidden': 'true' });
      const link = h('a', { href: '#' + id, 'data-page': id }, icon(glyph, 'nav-icon'), text, short);
      entries.set(id, { link, text, key, short });
      return h('li', {}, link);
    });
    nav.append(h('div', { class: 'nav-group' }, label, h('ul', {}, items)));
  }

  const breadcrumb = h('div', { class: 'bar-context' });
  const crumb = h('span', { class: 'bar-current', id: 'bar-current' });
  breadcrumb.append(icon('workspace'), h('span', { class: 'bar-slash', 'aria-hidden': 'true' }, '/'), crumb);
  const mode = h('button', { class: 'icon-btn utility-mode', id: 'modeBtn', type: 'button', onclick: onTheme });
  const language = h('button', { class: 'icon-btn utility-lang', id: 'langBtn', type: 'button', onclick: onLanguage });
  const activity = createActivity();
  const rail = $('#update-rail');
  const bar = $('#app-bar');
  bar.append(brand('compact-brand'), breadcrumb, h('div', { class: 'bar-tools' },
    rail, master, h('div', { class: 'bar-utilities' }, mode, language, activity.trigger)));
  $('#side').replaceChildren(brand('brand'), nav);
  $('.app').prepend(skip);
  document.body.append(activity.panel);

  function localize() {
    skip.textContent = t('shell.skip');
    nav.setAttribute('aria-label', t('shell.nav'));
    bar.setAttribute('aria-label', t('shell.toolbar'));
    for (const [label, key] of headings) label.textContent = t(key);
    for (const [id, { link, text, key, short }] of entries) {
      link.title = t(key);
      link.setAttribute('aria-label', link.title);
      text.textContent = link.title;
      if (short) short.textContent = t('shell.short.' + id);
    }
    language.title = t('look.language');
    language.setAttribute('aria-label', language.title);
    language.replaceChildren(h('span', {}, getLang().toUpperCase()));
    activity.localize();
    renderAppearance();
  }

  function renderAppearance() {
    const dark = document.documentElement.dataset.mode === 'dark';
    mode.title = t(dark ? 'look.light' : 'look.dark');
    mode.setAttribute('aria-label', t('look.toggleMode'));
    mode.replaceChildren(icon(dark ? 'sun' : 'moon'));
  }

  function setPage(id) {
    for (const [key, { link }] of entries) {
      if (id === key) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    crumb.textContent = t(entries.get(id).key);
    if (activity.panel.matches(':popover-open')) activity.panel.hidePopover();
  }

  localize();
  document.addEventListener('clickwave-theme', renderAppearance);
  return { setPage, localize };
}
