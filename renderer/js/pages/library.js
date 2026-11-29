import { h, icon, waveSvg, segmented, toast, confirmAction } from '../widgets.js';
import { getLang, t } from '../i18n.js';
import { S, ui, K, DEVICE_KINDS, backend, desktop, selectPack, refreshPacks, doImport, waveOf, save, on,
  forgetPack, getDecoded, engine } from '../core.js';

const PAGE_SIZE = 36;
const TONES = ['all', 'click', 'clack', 'thock', 'soft', 'metal', 'retro'];

export function createLibrary() {
  const el = h('section', { class: 'page', id: 'page-library', 'aria-labelledby': 'h-lib' });
  const title = h('h1', { id: 'h-lib' }), subtitle = h('p', { class: 'home-subtitle' });
  const tabs = h('div', { class: 'library-device-tabs' }), collections = h('div', { class: 'chips', role: 'group' });
  const grid = h('div', { class: 'grid' });
  const emptyText = h('p');
  const reset = h('button', { type: 'button', class: 'btn', onclick: resetFilters });
  const empty = h('div', { class: 'empty' }, icon('search'), emptyText, reset);
  const views = h('div', { class: 'library-views', role: 'group' });
  for (const layout of ['grid', 'list']) {
    views.append(h('button', { type: 'button', class: 'icon-btn', 'data-layout': layout,
      onclick: () => setLayout(layout) }, icon(layout)));
  }
  setLayout(ui.libLayout);
  const count = h('span', { class: 'library-count', role: 'status' });
  const dropdown = (onchange) => h('select', { onchange });
  let category = 'all', query = '', tone = 'all', sort = 'featured', limit = PAGE_SIZE, previewToken = 0;
  const search = h('input', { type: 'search', oninput: (e) => { query = e.target.value; resetPage(); } });
  const filter = dropdown((e) => { tone = e.target.value; resetPage(); });
  const sorting = dropdown((e) => { sort = e.target.value; resetPage(); });
  const more = h('button', { type: 'button', class: 'btn', onclick: () => {
    const start = limit;
    limit += PAGE_SIZE;
    renderGrid();
    grid.children[start]?.querySelector('.pick').focus();
  } });
  const imp = [['zip', 'zip', 'lib.importZip'], ['dir', 'folder', 'lib.importDir']].map(([mode, ic, key]) =>
    h('button', { class: 'btn imp', 'data-key': key, disabled: !desktop, onclick: () => doImport(mode) }));
  el.append(
    h('header', { class: 'page-head' }, h('div', {}, title, subtitle), h('div', { class: 'head-actions' }, imp)),
    h('div', { class: 'library-tools' }, tabs,
      h('div', { class: 'library-search' }, icon('search'), search), collections,
      h('div', { class: 'library-filters' }, filter, sorting)),
    h('div', { class: 'library-results' }, count, views), grid, empty, h('div', { class: 'library-more' }, more));

  const tab = () => ui.libTab || 'keyboard';
  const originLabel = { real: 'origin.real', variant: 'origin.variant', synth: 'origin.synth', import: 'origin.import' };

  function resetPage() { limit = PAGE_SIZE; renderGrid(); }

  function setLayout(layout) {
    ui.libLayout = layout === 'list' ? 'list' : 'grid';
    grid.dataset.layout = ui.libLayout;
    for (const button of views.children) {
      button.setAttribute('aria-pressed', String(button.dataset.layout === ui.libLayout));
    }
  }

  function resetFilters() {
    category = 'all';
    query = '';
    tone = 'all';
    sort = 'featured';
    search.value = '';
    limit = PAGE_SIZE;
    render();
    search.focus();
  }

  function renderChrome() {
    title.textContent = t('nav.library');
    subtitle.textContent = t('lib.intro');
    search.placeholder = t('lib.searchPh');
    views.setAttribute('aria-label', t('lib.view'));
    for (const button of views.children) {
      button.title = t('lib.' + button.dataset.layout);
      button.setAttribute('aria-label', button.title);
    }
    reset.textContent = t('lib.reset');
    search.setAttribute('aria-label', t('common.search'));
    imp.forEach((b, i) => { b.replaceChildren(icon(i ? 'folder' : 'zip'), t(b.dataset.key)); b.title = desktop ? '' : t('common.desktopOnly'); });
    tabs.replaceChildren(segmented(DEVICE_KINDS.map((id) => ({ id, text: t('nav.' + id), ic: id, badge: ui.packs[id].length })), tab(), (id) => {
      ui.libTab = id; limit = PAGE_SIZE; tone = 'all'; render();
      tabs.querySelector('[aria-selected="true"]').focus();
    }, { label: t('editor.type') }));
    const groups = [['all', 'lib.all'], ['web', 'lib.web'], ['real', 'origin.real'], ['variant', 'origin.variants'],
      ['synth', 'origin.synth'], ['import', 'origin.imported'], ['fav', 'lib.favorites']];
    collections.setAttribute('aria-label', t('lib.collections'));
    collections.replaceChildren(...groups.map(([id, key]) => h('button', {
      class: 'chip', 'aria-pressed': String(category === id), onclick: (event) => {
        category = id;
        for (const chip of collections.children) chip.setAttribute('aria-pressed', String(chip === event.currentTarget));
        resetPage();
      },
    }, id === 'fav' && icon('star'), id === 'web' && icon('globe'), t(key))));
    filter.setAttribute('aria-label', t('lib.tone'));
    filter.replaceChildren(...TONES.map((value) => h('option', { value }, t(value === 'all' ? 'lib.anyTone' : 'tone.' + value))));
    filter.value = tone;
    sorting.setAttribute('aria-label', t('lib.order'));
    sorting.replaceChildren(...['featured', 'az', 'recent'].map((value) => h('option', { value }, t('lib.sort.' + value))));
    sorting.value = sort;
  }

  async function audition(kind, pack) {
    const token = ++previewToken;
    try {
      await engine.resume();
      const decoded = await getDecoded(kind, pack.id);
      if (token !== previewToken || el.hidden) return;
      const key = { keyboard: '30', mouse: 'left', controller: 'south' }[kind];
      engine.playDef(decoded.defs[key] || decoded.defs[decoded.fallback[0]], { vol: .8 });
      const card = grid.querySelector('[data-pack-id="' + CSS.escape(pack.id) + '"]');
      if (card) {
        card.dataset.preview = String(token);
        setTimeout(() => {
          if (card.dataset.preview === String(token)) delete card.dataset.preview;
        }, 540);
      }
    } catch (error) {
      if (token === previewToken) toast(error.message, 'bad');
    }
  }

  function renderCard(kind, p) {
    const favorites = S.fav[kind], fav = favorites.includes(p.id), active = p.id === S[K[kind].pack];
    const star = h('button', {
      class: 'mini', 'aria-pressed': String(fav), title: t('lib.favorite'), 'aria-label': t('lib.favorite') + ' · ' + p.name,
      onclick: () => {
        const index = favorites.indexOf(p.id);
        if (index >= 0) favorites.splice(index, 1); else favorites.push(p.id);
        save();
        star.setAttribute('aria-pressed', String(index < 0));
        if (category === 'fav') renderGrid();
      },
    }, icon('star'));
    const preview = h('button', {
      class: 'mini card-preview', title: t('home.listen'), 'aria-label': t('home.listen') + ' · ' + p.name,
      onclick: () => audition(kind, p),
    }, icon('play'));
    const del = p.user && h('button', {
      class: 'mini', title: t('common.delete'), 'aria-label': t('common.delete'),
      onclick: async () => {
        const confirmed = await confirmAction({
          title: t('common.delete'), message: t('lib.deleteConfirm', { name: p.name }),
          cancel: t('common.cancel'), action: t('common.delete'),
        });
        if (!confirmed) return;
        try { await backend.deletePack(kind, p.id); forgetPack(kind, p.id); await refreshPacks(); toast(t('toast.deleted')); }
        catch (error) { toast(error.message, 'bad'); }
      },
    }, icon('trash'));
    const web = !!p.sourceUrl;
    return h('article', { class: 'pack' + (active ? ' active' : ''), 'data-pack-id': p.id },
      h('button', {
        class: 'pick', onclick: () => { previewToken++; selectPack(kind, p.id); },
        'aria-label': p.name + (active ? ' · ' + t('lib.active') : ''),
      }, h('span', { class: 'thumb' }, waveSvg(waveOf(kind, p))),
      h('span', { class: 'name' }, p.name),
      h('span', { class: 'meta' }, h('span', { class: 'tag ' + p.origin }, t(web ? 'lib.web' : originLabel[p.origin] || 'lib.all')),
        active && h('span', { class: 'tag active' }, t('lib.active'))),
      h('span', { class: 'src', title: [p.source, p.license].filter(Boolean).join(' · ') }, p.source || '')),
      h('div', { class: 'corner' }, preview, star, del));
  }

  function renderGrid() {
    const kind = tab(), needle = query.trim().toLocaleLowerCase(getLang());
    let list = ui.packs[kind].filter((p) => {
      if (category === 'fav' && !S.fav[kind].includes(p.id)) return false;
      if (category === 'web' && !p.sourceUrl) return false;
      if (!['all', 'fav', 'web'].includes(category) && p.origin !== category) return false;
      const keywords = [p.name, p.source, ...(Array.isArray(p.tags) ? p.tags : [])].join(' ').toLowerCase();
      return (tone === 'all' || keywords.includes(tone)) && (!needle || keywords.includes(needle));
    });
    if (sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name, getLang(), { numeric: true }));
    if (sort === 'recent') list = list.reverse();
    const focused = document.activeElement;
    const active = focused.closest('.pack[data-pack-id]');
    empty.hidden = list.length > 0;
    emptyText.textContent = t('lib.empty');
    reset.hidden = category === 'all' && !needle && tone === 'all' && sort === 'featured';
    count.textContent = t('lib.results', { shown: Math.min(limit, list.length), total: list.length });
    more.hidden = list.length <= limit;
    more.replaceChildren(icon('next'), t('lib.showMore'));
    grid.replaceChildren(...list.slice(0, limit).map((p) => renderCard(kind, p)));
    if (active) {
      const card = grid.querySelector('[data-pack-id="' + CSS.escape(active.dataset.packId) + '"]');
      const action = focused.matches('.corner button') ? [...active.querySelectorAll('.corner button')].indexOf(focused) : -1;
      const next = action >= 0 ? card?.querySelectorAll('.corner button')[action] : card?.querySelector('.pick');
      (next || search).focus({ preventScroll: true });
    }
  }

  let renderedKind;
  function render() {
    if (tab() !== renderedKind) { limit = PAGE_SIZE; renderedKind = tab(); }
    renderChrome(); renderGrid();
  }
  for (const e of ['packs', 'active']) on(e, () => { if (!el.hidden) render(); });
  return { id: 'library', el, render, hide() { previewToken++; } };
}
