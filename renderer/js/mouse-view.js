import { svg } from './widgets.js';
import { MOUSE_LABEL_KEY } from './keys.js';
import { t } from './i18n.js';

const SHELL = 'M23 144C35 118 64 84 96 59c26-20 57-37 88-43 39-8 75 3 95 28 19 23 15 43-2 64-21 26-58 52-88 74-33 25-69 34-106 27-24-5-48-17-58-35-6-10-7-20-2-30Z';
const DECK = 'M25 145C37 117 65 84 97 59c28-22 59-37 87-43 39-8 72 4 89 24 14 16 14 31 2 48-17 24-50 47-86 74-31 23-61 36-91 34-30-2-58-12-69-26-6-8-8-16-4-25Z';
const LEFT = 'M27 145C39 117 67 85 98 61c10-7 18-8 27-1l23 20c4 4 3 9-3 14l-23 18c-5-4-11-4-16 0l-33 27c-5 4-7 9-6 13l-23 17c-6 4-12 0-16-7-3-5-4-11-1-17Z';
const RIGHT = 'M150 94c10-6 23-7 37-4 13 2 23 7 30 13-20 24-49 49-78 70-16 12-30 18-47 17-13-1-28-6-39-12-3-2-3-5 0-7l23-18c5 2 11 1 16-3l33-26c6-5 7-10 5-15Z';

let instance = 0;
const path = (d, cls, attrs = {}) => svg('path', { d, class: cls, ...attrs });
const stop = (offset, tone, opacity) => svg('stop', {
  offset, 'stop-color': 'var(--mouse-' + tone + ')', 'stop-opacity': opacity,
});

export function mouseView({ interactive = false, onPart } = {}) {
  const prefix = 'mouse-model-' + (++instance) + '-';
  const parts = new Map();
  const fill = (name) => 'url(#' + prefix + name + ')';
  const gradient = (name, attrs, ...stops) => svg('linearGradient', { id: prefix + name, ...attrs }, ...stops);
  function part(name, transform, ...children) {
    const el = svg('g', { class: 'part', 'data-part': name, transform }, ...children);
    parts.set(name, el);
    if (interactive) {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-pressed', 'false');
      el.addEventListener('click', () => onPart?.(name));
      el.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) onPart?.(name);
        }
      });
    }
    return el;
  }

  const defs = svg('defs', {},
    gradient('side', { x1: '31%', y1: '0%', x2: '69%', y2: '100%' },
      stop('5%', 'shade'), stop('49%', 'side'), stop('71%', 'plastic'), stop('100%', 'shade')),
    gradient('left', { x1: '13%', y1: '16%', x2: '90%', y2: '97%' },
      stop('6%', 'mid'), stop('31%', 'glint'), stop('52%', 'plastic'), stop('80%', 'side'), stop('100%', 'shade')),
    gradient('right', { x1: '10%', y1: '24%', x2: '87%', y2: '95%' },
      stop('4%', 'side'), stop('39%', 'mid'), stop('65%', 'glint'), stop('80%', 'plastic'), stop('100%', 'shade')),
    gradient('wheel', { x1: '40%', y1: '4%', x2: '60%', y2: '100%' },
      stop('2%', 'glint'), stop('37%', 'mid'), stop('69%', 'side'), stop('100%', 'shade')),
    gradient('switch', { x1: '17%', y1: '0%', x2: '78%', y2: '100%' },
      stop('1%', 'glint'), stop('42%', 'plastic'), stop('100%', 'shade')),
    svg('radialGradient', { id: prefix + 'top', cx: '66%', cy: '21%', r: '75%', gradientTransform: 'rotate(-24 .64 .23)' },
      stop('0%', 'glint'), stop('22%', 'mid'), stop('49%', 'plastic'), stop('100%', 'shade')),
    svg('radialGradient', { id: prefix + 'shadow' },
      stop('0%', 'shade', '.9'), stop('44%', 'shade', '.47'), stop('100%', 'shade', '0')));

  const rim = (name, d, highlight) => part(name, null,
    path(d, 'mouse-control-face', { fill: fill(name) }),
    path(highlight, 'mouse-control-lip'));
  const left = rim('left', LEFT, 'M28 145c12-28 39-59 70-83 10-7 16-7 22-3');
  const right = rim('right', RIGHT, 'M55 173l22-18c5 1 10 0 16-4l32-26c6-5 9-10 8-14');
  const triggers = svg('g', { transform: 'translate(201 151) rotate(-36)' },
    svg('rect', { class: 'mouse-switch-slot', x: -36, y: -5, width: 68, height: 16, rx: 7 }),
    part('back', null,
      svg('rect', { class: 'mouse-control-face', fill: fill('switch'), x: -34, y: -4, width: 30, height: 13, rx: 4.5 }),
      path('M-29-2h20', 'mouse-control-lip')),
    part('forward', null,
      svg('rect', { class: 'mouse-control-face', fill: fill('switch'), x: -1, y: -4, width: 31, height: 13, rx: 4.5 }),
      path('M4-2h20', 'mouse-control-lip')));

  const wheelCutout = svg('rect', { class: 'mouse-switch-slot', x: -33, y: -12, width: 66, height: 24, rx: 10 });
  const wheel = part('wheel', null,
    svg('rect', { class: 'mouse-wheel-target', x: -32, y: -10, width: 17, height: 20, rx: 5 }),
    svg('rect', { class: 'mouse-wheel-target', x: 15, y: -10, width: 17, height: 20, rx: 5 }),
    path('M-27 0l5-4v8Z', 'mouse-wheel-arrow mouse-wheel-down'),
    path('M27 0l-5-4v8Z', 'mouse-wheel-arrow mouse-wheel-up'));
  const middle = part('middle', null,
    svg('rect', { class: 'mouse-wheel-tire mouse-control-face', fill: fill('wheel'), x: -18, y: -8, width: 36, height: 16, rx: 7 }),
    path('M-13-5.5v11m4-12v13m4-13v13m5-13v13m5-13v13m4-13v13m4-12v11', 'mouse-wheel-tread'));

  const el = svg('svg', { class: 'mouse perspective', viewBox: '12 6 293 217', role: interactive ? 'group' : 'img' },
    defs,
    svg('ellipse', { class: 'mouse-ground-shadow', cx: 162, cy: 167, rx: 136, ry: 45, transform: 'rotate(-16 162 167)', fill: fill('shadow') }),
    path(SHELL, 'mouse-base', { fill: fill('side') }),
    path('M28 170c13 22 47 34 76 36 31 2 56-6 84-27 33-24 67-46 88-72', 'mouse-base-rim'),
    path(DECK, 'mouse-deck', { fill: fill('top') }),
    path('M53 183c16 9 42 14 61 14 27-2 50-14 75-32 35-26 68-49 87-75', 'mouse-deck-rim'),
    path('M145 64c26-19 59-27 82-19 14 5 26 14 30 25', 'mouse-deck-sheen'),
    left, right,
    svg('g', { transform: 'translate(106 130) rotate(-40)' }, wheelCutout, wheel, middle),
    triggers,
    path('M247 90l7-6', 'mouse-indicator'),
    path('M100 203c18 1 36-3 51-10', 'mouse-light-rail'));

  let pulseTimer;
  function labels() {
    el.setAttribute('aria-label', t('nav.mouse'));
    if (interactive) parts.forEach((control, name) => control.setAttribute('aria-label', t(MOUSE_LABEL_KEY[name])));
  }
  labels();
  return {
    el, labels,
    press(name, on) { parts.get(name)?.classList.toggle('down', on); },
    pulse(dir) {
      el.classList.toggle('scroll-up', dir > 0);
      el.classList.toggle('scroll-dn', dir <= 0);
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => el.classList.remove('scroll-up', 'scroll-dn'), 135);
    },
    select(name) {
      parts.forEach((control, key) => {
        const selected = key === name;
        control.classList.toggle('sel', selected);
        if (interactive) control.setAttribute('aria-pressed', String(selected));
      });
    },
    mark(marks) {
      parts.forEach((control, key) => {
        const sound = marks[key];
        if (sound) control.dataset.mark = sound.t === 'none' ? 'mute' : 'custom';
        else delete control.dataset.mark;
      });
    },
  };
}
