const SVG_NS = 'http://www.w3.org/2000/svg';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}
export function svg(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  kids.flat().forEach((c) => c && el.append(c));
  return el;
}
export function icon(name, cls = '') {
  const s = svg('svg', { class: 'ic ' + cls, 'aria-hidden': 'true' }, svg('use', { href: '#i-' + name }));
  return s;
}
export function toast(msg, type = '') {
  const el = h('div', { class: 'toast ' + type, role: 'status' }, h('span', {}, msg));
  $('#toasts').append(el);
  setTimeout(() => el.remove(), type === 'bad' ? 7000 : 3600);
}

/** Wellenform-Vorschau aus Peaks (0-100). */
export function waveSvg(peaks, cls = 'wave') {
  const n = (peaks && peaks.length) || 36, w = 3;
  const bars = [];
  for (let i = 0; i < n; i++) {
    const v = peaks ? Math.max(4, peaks[i]) : 4, hh = (v / 100) * 28;
    bars.push(svg('rect', { x: i * w, y: 16 - hh / 2, width: 2, height: hh, rx: 1 }));
  }
  return svg('svg', { class: cls, viewBox: `0 0 ${n * w - 1} 32`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, bars);
}

// ---------------------------------------------------------------- Formular-Bausteine
export function slider({ label, min = 0, max = 1, step = 0.05, value = 0, fmt = (v) => String(v), onInput, disabled = false }) {
  const out = h('output', {}, fmt(value));
  const input = h('input', { type: 'range', min, max, step, 'aria-label': label, disabled, oninput: (e) => { out.textContent = fmt(+e.target.value); onInput && onInput(+e.target.value); } });
  input.value = value;
  return { el: h('div', { class: 'slider' }, input, out), input, out };
}
export function toggle({ label, checked = false, onChange, plain = false }) {
  const input = h('input', { type: 'checkbox', 'aria-label': plain ? label : null, onchange: (e) => onChange && onChange(e.target.checked) });
  input.checked = checked;
  return h('label', { class: 'switch' }, input, h('span', { class: 'track' }), !plain && h('b', {}, label));
}
export function segmented(items, current, onPick, { label = '' } = {}) {
  return h('div', { class: 'seg', role: 'tablist', 'aria-label': label },
    items.map(({ id, text, ic, badge }) => h('button', { role: 'tab', 'data-id': id, 'aria-selected': String(id === current),
      'aria-label': badge == null ? null : text, onclick: () => onPick(id) },
    ic && icon(ic), text, badge != null && h('i', { 'aria-hidden': 'true' }, badge))));
}
export const fmtPct = (v) => Math.round(v * 100) + ' %';
