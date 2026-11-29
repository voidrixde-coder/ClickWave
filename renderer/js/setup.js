import { h, icon, waveSvg } from './widgets.js';
import { getLang, setLang, t } from './i18n.js';
import { PRESETS, STUDIO_STYLES, applyTheme } from './theme.js';
import { S, ui, activePad, activePadFamily, emit, engine, on, padStatus, saveNow } from './core.js';
import { padLabel } from './controller.js';
import { controllerView } from './devices.js';
import { TERMS } from './terms.js';

const STEPS = ['language', 'terms', 'privacy', 'look', 'controller', 'sound'];
const MODES = [{ id: 'system', icon: 'monitor' }, { id: 'light', icon: 'sun' }, { id: 'dark', icon: 'moon' }];
const WAVE = [10, 15, 24, 41, 56, 32, 17, 33, 51, 75, 91, 64, 40, 25, 45, 85, 100, 74, 44, 30, 56, 78, 61, 32, 45, 70, 57, 33, 23, 41, 55, 32, 18, 27, 15, 10];

export function createSetup({ privacyVersion, termsVersion, refreshInput }) {
  const modal = h('dialog', { class: 'setup-dialog', 'aria-labelledby': 'setup-heading' });
  const status = h('strong', { 'aria-live': 'polite' });
  const feedback = h('p', { class: 'setup-hint', 'aria-live': 'polite' });
  const pad = controllerView();
  const version = { privacy: { field: 'privacyVersion', current: privacyVersion },
    terms: { field: 'termsVersion', current: termsVersion } };
  let step = 0, draft, required, review, accepted, busy, next, error, lastPress;

  const pendingConsent = (key) => !!version[key] && S[version[key].field] !== version[key].current;
  const close = () => {
    if (busy) return;
    setLang(S.lang || draft.initialLang);
    applyTheme(S);
    emit('lang');
    modal.close();
  };
  modal.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (!required) close();
  });

  function button(label, action, props = {}) {
    return h('button', { type: 'button', class: 'setup-button', ...props, onclick: action }, label);
  }

  function refreshPad() {
    if (!modal.open || review || STEPS[step] !== 'controller') return;
    const device = activePad();
    const family = activePadFamily();
    if (lastPress?.id !== device?.id) lastPress = null;
    const message = [padStatus(), device?.name].filter(Boolean).join(' · ');
    if (status.textContent !== message) status.textContent = message;
    status.classList.toggle('setup-connected', !!device);
    const result = lastPress ? t('setup.controllerPressed', { key: padLabel(lastPress.key, family) })
      : t(device ? 'setup.controllerTest' : 'setup.controllerOptional');
    if (feedback.textContent !== result) feedback.textContent = result;
    pad.layout(family);
    pad.showHeld(ui.padHeld.get(ui.padActive));
    pad.showAxes(ui.padAxes.get(ui.padActive));
    if (next) next.textContent = t(device ? 'setup.next' : 'setup.skip');
  }
  on('devices', refreshPad);
  on('pad-axis', ({ detail }) => {
    if (modal.open && !review && STEPS[step] === 'controller') pad.showAxes(detail);
  });
  on('pad-press', ({ detail }) => {
    if (!modal.open || review || STEPS[step] !== 'controller') return;
    if (detail.down) lastPress = detail;
    refreshPad();
  });

  function chooseLanguage(lang) {
    draft.lang = lang;
    setLang(lang);
    emit('lang');
    render('[data-language="' + lang + '"]');
  }

  function chooseTheme(part, selector) {
    Object.assign(draft, part);
    applyTheme({ ...S, ...draft });
    render(selector);
  }

  function consentBox(key, label) {
    if (review || !pendingConsent(key)) return null;
    const id = 'setup-' + key + '-accept';
    const check = h('input', { id, type: 'checkbox', onchange: (event) => {
      accepted[key] = event.target.checked;
      next.disabled = !accepted[key];
    } });
    check.checked = accepted[key];
    return h('label', { class: 'setup-accept', for: id }, check, t(label));
  }

  function previewSound(kind, label) {
    return button(h('span', {}, icon(kind), t(label)), async () => { await engine.resume(); engine.preview(kind); },
      { class: 'setup-button setup-sound' });
  }

  function pane() {
    const heading = (key) => h('h1', { id: 'setup-heading', tabindex: '-1' }, t(key));
    const hint = (key) => h('p', { class: 'setup-hint' }, t(key));
    const key = review || STEPS[step];
    if (key === 'language') {
      return [heading('setup.welcome'), hint('setup.welcomeHint'),
        h('div', { class: 'setup-choices two', role: 'group', 'aria-label': t('setup.language') },
          [['de', 'Deutsch', 'QWERTZ'], ['en', 'English', 'QWERTY']].map(([lang, label, layout]) =>
            button(h('span', {}, h('strong', { lang }, label), h('small', {}, layout)), () => chooseLanguage(lang), {
              class: 'setup-choice', 'data-language': lang, 'aria-pressed': String(draft.lang === lang),
            })))];
    }
    if (key === 'privacy') {
      return [heading('setup.privacyTitle'),
        h('ul', { class: 'setup-privacy' },
          ['privacyInput', 'privacyLog', 'privacyStorage'].map((text) => h('li', {}, icon('check'), t('setup.' + text)))),
        consentBox(key, 'setup.accept')];
    }
    if (key === 'terms') {
      return [heading('setup.terms'), hint('setup.termsVersion'),
        h('div', { class: 'setup-terms', tabindex: '0', role: 'region', 'aria-label': t('setup.terms') },
          TERMS[getLang()].map(([title, copy]) => h('section', {}, h('h2', {}, title), h('p', {}, copy)))),
        consentBox(key, 'setup.acceptTerms')];
    }
    if (key === 'look') {
      return [heading('setup.lookTitle'), hint('setup.lookHint'),
        h('div', { class: 'setup-choices', role: 'group', 'aria-label': t('look.mode') },
          MODES.map(({ id, icon: name }) => button(h('span', {}, icon(name), h('strong', {}, t('look.' + id))),
            () => chooseTheme({ mode: id }, '[data-setup-mode="' + id + '"]'), {
              class: 'setup-choice', 'data-setup-mode': id, 'aria-pressed': String(draft.mode === id),
            }))),
        h('div', { class: 'setup-colors', role: 'group', 'aria-label': t('look.theme') },
          PRESETS.map(({ id, color }) => button(icon('check'),
            () => chooseTheme({ accent: color, themeId: id, randomOnStart: false }, '[data-setup-color="' + id + '"]'), {
              class: 'setup-color', 'data-setup-color': id, style: '--pick:' + color,
              'aria-pressed': String(draft.themeId === id), 'aria-label': t('theme.' + id), title: t('theme.' + id),
            }))),
        h('div', { class: 'setup-choices', role: 'group', 'aria-label': t('design.finish') },
          STUDIO_STYLES.map((id) => button(t('design.' + id),
            () => chooseTheme({ studioStyle: id }, '[data-setup-style="' + id + '"]'), {
              class: 'setup-choice', 'data-setup-style': id, 'aria-pressed': String(draft.studioStyle === id),
            })))];
    }
    if (key === 'sound') return [heading('setup.soundTitle'), hint('setup.soundHint'),
      h('div', { class: 'setup-sample-list' },
        ['keyboard', 'mouse', 'controller'].map((kind) => previewSound(kind, 'nav.' + kind)))];
    return [heading('setup.controllerTitle'), hint('setup.controllerHint'),
      h('div', { class: 'setup-controller' }, pad.el, status, feedback),
      previewSound('controller', 'setup.testSound')];
  }

  function render(focus = '#setup-heading') {
    const currentStep = review || STEPS[step];
    next = button(t(review ? 'setup.close' : currentStep === 'sound' ? 'setup.done' : 'setup.next'),
      review ? close : advance, {
        class: 'setup-button setup-primary',
        disabled: busy || (!review && pendingConsent(currentStep) && !accepted[currentStep]),
      });
    const steps = !review && h('ol', {
      class: 'setup-steps', 'aria-label': t('setup.step', { current: step + 1, total: STEPS.length }),
    }, STEPS.map((id, i) => h('li', { class: i < step ? 'done' : '', 'aria-current': i === step ? 'step' : null },
      h('span', {}, i < step ? icon('check') : String(i + 1)), t('setup.' + id))));
    modal.replaceChildren(
      h('div', { class: 'setup-shell' },
        h('aside', { class: 'setup-brand' },
          h('div', { class: 'setup-brand-title' },
            h('img', { src: '../assets/icon.png', width: 64, height: 64, alt: '' }),
            h('div', { class: 'setup-wordmark' }, 'ClickWave')),
          steps,
          waveSvg(WAVE, 'setup-wave')),
        h('section', { class: 'setup-body' },
          h('header', { class: 'setup-header' },
            h('span', {}, t(review ? 'setup.' + review : 'setup.title')),
            !required && button(icon('x'), close, { class: 'setup-button setup-dismiss', 'aria-label': t('setup.close') })),
          h('div', { class: 'setup-content' }, pane(), error && h('p', { class: 'setup-error', role: 'alert' }, error)),
          h('footer', { class: 'setup-footer' },
            !review && step > 0 && button(t('setup.back'), () => { step--; error = null; render(); }, { disabled: busy }),
            required && pendingConsent(currentStep) && button(t('setup.exit'), () => window.close()),
            next))));
    refreshPad();
    if (modal.open) modal.querySelector(focus)?.focus();
  }

  async function advance() {
    const key = STEPS[step];
    if (busy || (pendingConsent(key) && !accepted[key])) return;
    busy = true;
    next.disabled = true;
    error = null;
    try {
      if (pendingConsent(key)) {
        const { field, current } = version[key];
        const previous = S[field];
        S[field] = current;
        try { await saveNow(); }
        catch (cause) { S[field] = previous; throw cause; }
        if (!pendingConsent('privacy') && !pendingConsent('terms')) await refreshInput();
      }
      if (step === STEPS.length - 1) {
        const { lang, mode, accent, themeId, randomOnStart, studioStyle } = draft;
        const settings = { lang, mode, accent, themeId, randomOnStart, studioStyle, setupComplete: true };
        const previous = Object.fromEntries(Object.keys(settings).map((key) => [key, S[key]]));
        Object.assign(S, settings);
        try { await saveNow(); }
        catch (cause) { Object.assign(S, previous); throw cause; }
        busy = false;
        close();
        return;
      }
      step++;
    } catch (cause) {
      console.error(cause);
      error = t('setup.saveError');
    }
    busy = false;
    render();
  }

  document.body.append(modal);
  return {
    applyPreview() { applyTheme(modal.open ? { ...S, ...draft } : S); },
    open({ required: mandatory = false, review: documentName = null } = {}) {
      if (modal.open) return;
      const { mode, accent, themeId, randomOnStart, studioStyle } = S;
      const initialLang = getLang();
      draft = { initialLang, lang: initialLang, mode, accent, themeId, randomOnStart, studioStyle };
      required = mandatory;
      review = documentName;
      step = 0;
      accepted = { terms: false, privacy: false };
      busy = false;
      error = lastPress = null;
      render();
      modal.showModal();
      modal.querySelector('#setup-heading')?.focus();
      refreshPad();
    },
  };
}
