import { h, icon, slider, toggle, segmented, toast } from '../widgets.js';
import { t, setLang, getLang } from '../i18n.js';
import { S, DEFAULTS, save, emit } from '../core.js';
import { PRESETS, GRADIENTS, DEVICE_COLORS, DEVICE_DEFAULT_COLORS, DEVICE_SWATCHES,
  STUDIO_PRESETS, STUDIO_STYLES, applyTheme, randomAccent, resizeImage } from '../theme.js';
import { PAD_FAMILIES } from '../controller.js';
import { mouseView, controllerView } from '../devices.js';

export function createLook() {
  const el = h('section', { class: 'page', id: 'page-look', 'aria-labelledby': 'h-look' });
  const title = h('h1', { id: 'h-look' });
  const subtitle = h('p', { class: 'home-subtitle' });
  const views = h('div', { class: 'design-tabs' });
  const body = h('div', { class: 'panels' });
  el.append(h('header', { class: 'page-head' }, h('div', {}, title, subtitle)), views, body);
  const mousePreview = mouseView();
  const padPreview = controllerView();
  let tab = 'surface', device = 'mouse';

  const apply = () => { applyTheme(S); save(); };
  const fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-hidden': 'true', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { S.bg.image = await resizeImage(f); S.bg.type = 'image'; apply(); render(); } catch (err) { toast(err.message, 'bad'); }
    e.target.value = '';
  } });

  function deviceLabel(id) { return id === 'mouse' ? t('nav.mouse') : PAD_FAMILIES[id]; }

  function renderDevices() {
    const pick = (color) => {
      if (color) S.deviceColors[device] = color;
      else delete S.deviceColors[device];
      apply();
    };
    const swatches = h('div', { class: 'swatches palette-swatches' });
    const color = h('input', { type: 'color', 'aria-label': t('design.customDevice'),
      oninput: (event) => { pick(event.target.value); update(); } });
    const reset = h('button', { type: 'button', class: 'btn', onclick: () => { pick(null); update(); } },
      icon('reset'), t('design.deviceReset'));
    const update = () => {
      color.value = S.deviceColors[device] || DEVICE_DEFAULT_COLORS[device];
      reset.disabled = !S.deviceColors[device];
      for (const swatch of swatches.children) {
        const active = swatch.dataset.color === S.deviceColors[device];
        swatch.classList.toggle('on', active);
        swatch.setAttribute('aria-pressed', String(active));
      }
    };
    for (const hex of DEVICE_SWATCHES) {
      swatches.append(h('button', { type: 'button', class: 'swatch', style: '--c:' + hex, 'data-color': hex,
        title: hex.toUpperCase(), 'aria-label': hex.toUpperCase(), onclick: () => { pick(hex); update(); } }, icon('check')));
    }
    const preview = device === 'mouse' ? mousePreview : padPreview;
    body.replaceChildren(
      h('div', { class: 'design-device-switcher' }, h('h2', {}, t('design.changeDevice')),
        segmented(DEVICE_COLORS.map((id) => ({ id, text: deviceLabel(id), ic: id === 'mouse' ? 'mouse' : 'controller' })),
          device, (id) => {
            device = id;
            renderDevices();
            body.querySelector('.design-device-switcher [aria-selected="true"]')?.focus();
          }, { label: t('design.devices') })),
      h('div', { class: 'panel design-asset' }, h('h2', {}, deviceLabel(device)), preview.el),
      h('div', { class: 'panel design-finish' }, h('h2', {}, t('design.deviceColor')), h('p', { class: 'muted' }, t('design.deviceHint')),
        swatches,
        h('label', { class: 'design-color' }, color, t('design.customDevice')),
        h('div', { class: 'btns' }, reset)));
    if (device === 'mouse') mousePreview.labels();
    else padPreview.layout(device);
    update();
  }

  function render() {
    title.textContent = t('nav.look');
    subtitle.textContent = t('design.intro');
    views.replaceChildren(segmented([
      { id: 'surface', text: t('design.surface'), ic: 'palette' },
      { id: 'devices', text: t('design.devices'), ic: 'controller' },
    ], tab, (id) => { tab = id; render(); }, { label: t('nav.look') }));
    if (tab === 'devices') { renderDevices(); return; }
    const modes = [{ id: 'system', text: t('look.system'), ic: 'monitor' }, { id: 'light', text: t('look.light'), ic: 'sun' }, { id: 'dark', text: t('look.dark'), ic: 'moon' }];
    const swatch = (p) => h('button', { class: 'swatch' + (S.themeId === p.id ? ' on' : ''), style: `--c:${p.color}`, title: t('theme.' + p.id), 'aria-label': t('theme.' + p.id), 'aria-pressed': String(S.themeId === p.id),
      onclick: () => { S.accent = p.color; S.themeId = p.id; apply(); render(); } }, icon('check'));
    const colorIn = h('input', { type: 'color', 'aria-label': t('look.custom'), oninput: (e) => {
      S.accent = e.target.value; S.themeId = 'custom'; apply();
      body.querySelectorAll('.palette-swatches button').forEach((s) => { s.classList.remove('on'); s.setAttribute('aria-pressed', 'false'); });
      colorIn.parentElement.classList.add('on');
    } });
    colorIn.value = S.accent;
    const bg = S.bg;
    const bgTypes = [{ id: 'none', text: t('look.bgNone') }, { id: 'gradient', text: t('look.bgGradient') }, { id: 'image', text: t('look.bgImage') }];

    body.replaceChildren(
      h('div', { class: 'panel wide design-preset-panel' }, h('h2', {}, t('design.presets')),
        h('div', { class: 'design-presets' }, STUDIO_PRESETS.map((preset) =>
          h('button', { class: 'design-preset', type: 'button', style: '--preset:' + preset.accent, onclick: () => {
            S.mode = preset.mode; S.themeId = preset.themeId; S.accent = preset.accent;
            S.studioStyle = preset.studioStyle; S.randomOnStart = false;
            S.bg = { ...DEFAULTS.bg, type: preset.background ? 'gradient' : 'none', preset: preset.background };
            apply(); render();
          } }, h('span', { class: 'preset-preview', 'data-preset': preset.id, 'aria-hidden': 'true' }),
          h('strong', {}, t('design.' + preset.id)))))),

      h('div', { class: 'panel' }, h('h2', {}, t('look.mode')),
        segmented(modes, S.mode, (id) => { S.mode = id; apply(); render(); }, { label: t('look.mode') }),
        h('p', { class: 'muted' }, t('look.modeHint'))),

      h('div', { class: 'panel' }, h('h2', {}, t('look.theme')),
        h('p', { class: 'muted' }, t('look.paletteHint')),
        h('div', { class: 'swatches palette-swatches' }, PRESETS.map(swatch), h('label', { class: 'swatch custom' + (S.themeId === 'custom' ? ' on' : ''), title: t('look.custom') }, colorIn, icon('palette'))),
        h('div', { class: 'btns' },
          h('button', { class: 'btn primary', onclick: () => { S.accent = randomAccent(); S.themeId = 'custom'; apply(); render(); } }, icon('shuffle'), t('look.random')),
          toggle({ label: t('look.randomStart'), checked: S.randomOnStart, onChange: (v) => { S.randomOnStart = v; save(); } }),
          h('button', { class: 'btn', onclick: () => {
            S.mode = DEFAULTS.mode; S.accent = DEFAULTS.accent; S.themeId = DEFAULTS.themeId;
            S.randomOnStart = DEFAULTS.randomOnStart; S.bg = structuredClone(DEFAULTS.bg);
            S.studioStyle = DEFAULTS.studioStyle; S.studioDensity = DEFAULTS.studioDensity;
            apply(); render();
          } }, icon('reset'), t('look.reset')))),

      h('div', { class: 'panel wide' }, h('h2', {}, t('look.background')),
        segmented(bgTypes, bg.type, (id) => { bg.type = id; if (id === 'gradient' && !bg.preset) bg.preset = GRADIENTS[0].id; apply(); render(); }, { label: t('look.background') }),
        bg.type === 'gradient' && h('div', { class: 'swatches grad' }, GRADIENTS.map((g) => h('button', { class: 'swatch wide' + (bg.preset === g.id ? ' on' : ''), style: `background:${g.css}`, 'aria-label': g.id, 'aria-pressed': String(bg.preset === g.id), onclick: () => { bg.preset = g.id; apply(); render(); } }, icon('check')))),
        bg.type === 'image' && h('div', { class: 'btns' },
          h('button', { class: 'btn', onclick: () => fileIn.click() }, icon('upload'), bg.image ? t('look.changeImage') : t('look.chooseImage')),
          bg.image && h('img', { class: 'bg-thumb', src: bg.image, alt: '' })),
        bg.type !== 'none' && h('div', { class: 'sliders2' },
          h('label', {}, t('look.blur')), slider({ label: t('look.blur'), min: 0, max: 24, step: 1, value: bg.blur, fmt: (v) => v + ' px', onInput: (v) => { bg.blur = v; apply(); } }).el,
          h('label', {}, t('look.dim')), slider({ label: t('look.dim'), min: 0, max: 85, step: 1, value: bg.dim, fmt: (v) => v + ' %', onInput: (v) => { bg.dim = v; apply(); } }).el),
        fileIn),

      h('div', { class: 'panel' }, h('h2', {}, t('look.language')),
        segmented([{ id: 'de', text: 'Deutsch', ic: 'globe' }, { id: 'en', text: 'English', ic: 'globe' }], getLang(), (id) => { S.lang = id; setLang(id); save(); emit('lang'); }, { label: t('look.language') })),
      h('div', { class: 'panel design-options' }, h('h2', {}, t('design.finish')),
        segmented(STUDIO_STYLES.map((id) => ({ id, text: t('design.' + id) })), S.studioStyle,
          (id) => { S.studioStyle = id; apply(); render(); }, { label: t('design.finish') }),
        h('h2', {}, t('design.density')),
        segmented(['roomy', 'compact'].map((id) => ({ id, text: t('design.' + id) })), S.studioDensity,
          (id) => { S.studioDensity = id; apply(); render(); }, { label: t('design.density') })));
  }
  return { id: 'look', el, render };
}
