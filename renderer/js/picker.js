import { h, icon, toast, waveSvg, segmented } from './widgets.js';
import { t } from './i18n.js';
import { S, ui, K, DEVICE_KINDS, engine, getDecoded, waveOf, waveOfDef, sampleLabel, addSoundFile, removeSoundFile, fileDef, save } from './core.js';

let open = false;

/**
 * Öffnet den Sound-Picker.
 * @param {{ title: string, target: 'keyboard'|'mouse'|'controller'|'wheel', current?: object }} opts
 * @returns {Promise<object|null>} gewählter Slot ({t:'pack'|'file'|'none', …}) oder null bei Abbruch
 */
export function pickSound({ title, target, current }) {
  if (open) return Promise.resolve(null);
  open = true;
  return new Promise((resolve) => {
    const st = { tab: current && current.t === 'file' ? 'files' : 'lib', q: '', src: null, samples: [], sel: null, busy: false };
    const dlg = h('dialog', { class: 'picker', 'aria-labelledby': 'pk-title' });
    const finish = (val) => { dlg.close(); dlg.remove(); open = false; resolve(val); };
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });

    // Quellen-Reihenfolge: passend zum Ziel zuerst
    const preferred = target === 'wheel' ? ['scroll', 'mouse'] : [target];
    const order = [...new Set([...preferred, ...DEVICE_KINDS, 'scroll'])];
    const kindName = { keyboard: t('nav.keyboard'), mouse: t('nav.mouse'), controller: t('nav.controller'), scroll: t('picker.scrollGroup') };

    const preview = (def) => { engine.resume().then(() => engine.playDef(def, { vol: 0.9 })); };

    async function openPack(kind, id) {
      st.src = { kind, id }; st.sel = null; st.busy = true; renderRight();
      try {
        const pk = await getDecoded(kind, id);
        if (st.src?.kind !== kind || st.src?.id !== id) return;
        const seen = new Set(), rows = [];
        const keys = Object.keys(pk.defs).filter((k) => !k.endsWith('-up')).sort((a, b) => (target === 'wheel' ? (a === 'wheel' ? -1 : b === 'wheel' ? 1 : 0) : 0) || (isNaN(a) || isNaN(b) ? String(a).localeCompare(b) : a - b));
        for (const k of keys) {
          const d = pk.defs[k], sig = `${d.start}|${d.dur}|${d.buf.length}|${d.buf.getChannelData(0)[Math.floor(d.start * d.buf.sampleRate) + 40] || 0}`;
          if (seen.has(sig)) continue;
          seen.add(sig); rows.push({ key: k, def: d, label: sampleLabel(kind, k) });
        }
        st.samples = rows;
      } catch (e) { if (st.src?.kind !== kind || st.src?.id !== id) return; st.samples = []; toast(e.message, 'bad'); }
      st.busy = false; renderRight(); renderLeft();
    }

    // ------------------------------------------------------------ linke Spalte
    const left = h('div', { class: 'pk-left' });
    const search = h('input', { type: 'search', placeholder: t('common.search'), 'aria-label': t('common.search'), oninput: (e) => { st.q = e.target.value; renderList(); } });
    const listBox = h('div', { class: 'pk-list', role: 'listbox' });
    const tabsBox = h('div', {});
    function renderLeft() {
      const hasFocus = tabsBox.contains(document.activeElement);
      const items = ['lib', 'files'].map((id) => ({ id, text: t(id === 'lib' ? 'picker.library' : 'picker.files') }));
      tabsBox.replaceChildren(segmented(items, st.tab, (id) => {
        if (st.tab === id) return;
        st.tab = id;
        st.sel = null;
        st.samples = [];
        st.src = null;
        renderAll();
      }, { label: t('picker.title') }));
      if (hasFocus) tabsBox.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
      search.hidden = st.tab !== 'lib';
      renderList();
    }
    function renderList() {
      const body = listBox; body.replaceChildren();
      if (st.tab === 'lib') {
        const q = st.q.trim().toLowerCase();
        for (const kind of order) {
          const list = (ui.packs[kind] || []).filter((p) => !q || p.name.toLowerCase().includes(q));
          if (!list.length) continue;
          body.append(h('div', { class: 'pk-group' }, kindName[kind]));
          list.forEach((p) => body.append(h('button', { class: 'pk-item' + (st.src && st.src.id === p.id && st.src.kind === kind ? ' on' : ''), role: 'option', 'aria-selected': String(st.src?.kind === kind && st.src.id === p.id), onclick: () => openPack(kind, p.id) },
            waveSvg(waveOf(kind, p), 'wave mini'), h('span', { class: 'nm' }, p.name))));
        }
      } else {
        body.append(h('button', { class: 'btn full', onclick: () => fileIn.click() }, icon('upload'), t('picker.addFile')));
        if (!S.userSounds.length) body.append(h('p', { class: 'muted pad' }, t('picker.noFiles')));
        S.userSounds.forEach((f) => body.append(h('div', { class: 'pk-item file' + (st.sel && st.sel.slot.id === f.id ? ' on' : '') },
          h('button', { class: 'grow', onclick: async () => { try { const def = await fileDef(f.id); st.sel = { slot: { t: 'file', id: f.id, name: f.name, vol: 1, pitch: 0 }, def }; preview(def); renderAll(); } catch (e) { toast(e.message, 'bad'); } } },
            icon('play'), h('span', { class: 'nm' }, f.name)),
          h('button', { class: 'icon-btn sm', title: t('common.delete'), 'aria-label': t('common.delete'), onclick: async () => { await removeSoundFile(f.id); renderAll(); } }, icon('trash')))));
      }
    }
    left.append(tabsBox, search, listBox);
    const fileIn = h('input', { type: 'file', accept: 'audio/*,.wav,.mp3,.ogg,.flac,.m4a', multiple: true, hidden: true, 'aria-hidden': 'true', onchange: async (e) => {
      for (const f of e.target.files) { try { const saved = await addSoundFile(f); const def = await fileDef(saved.id); st.sel = { slot: { t: 'file', id: saved.id, name: saved.name, vol: 1, pitch: 0 }, def }; } catch (err) { toast(err.message, 'bad'); } }
      e.target.value = ''; if (st.sel) preview(st.sel.def); renderAll();
    } });

    // ------------------------------------------------------------ rechte Spalte
    const right = h('div', { class: 'pk-right' });
    function renderRight() {
      right.replaceChildren();
      if (st.tab === 'files') { right.append(h('p', { class: 'muted pad' }, st.sel ? st.sel.slot.name : t('picker.filesHint'))); return; }
      if (!st.src) { right.append(h('p', { class: 'muted pad' }, t('picker.pickPack'))); return; }
      if (st.busy) { right.append(h('p', { class: 'muted pad' }, t('common.loading'))); return; }
      right.append(h('div', { class: 'pk-group' }, t('picker.samples', { n: st.samples.length })));
      st.samples.forEach((r) => right.append(h('button', { class: 'pk-row' + (st.sel && st.sel.def === r.def ? ' on' : ''), role: 'option', 'aria-selected': String(!!(st.sel && st.sel.def === r.def)),
        onclick: () => { st.sel = { def: r.def, slot: { t: 'pack', kind: st.src.kind, pack: st.src.id, key: r.key, vol: 1, pitch: 0 } }; preview(r.def); renderRight(); renderFoot(); } },
        icon('play'), h('span', { class: 'nm' }, r.label), waveSvg(waveOfDef(r.def), 'wave mini'), r.key === 'wheel' && h('span', { class: 'tag real' }, t('mouse.wheel')))));
    }

    // ------------------------------------------------------------ Fuß
    const foot = h('footer', { class: 'pk-foot' });
    function renderFoot() {
      foot.replaceChildren(
        h('button', { class: 'btn danger', onclick: () => finish({ t: 'none' }) }, icon('mute'), t('picker.mute')),
        h('span', { class: 'grow' }),
        h('button', { class: 'btn', onclick: () => finish(null) }, t('common.cancel')),
        h('button', { class: 'btn primary', disabled: !st.sel, onclick: () => st.sel && finish(st.sel.slot) }, t('common.apply')));
    }
    const renderAll = () => { renderLeft(); renderRight(); renderFoot(); };

    dlg.append(
      h('header', { class: 'pk-head' }, h('div', {}, h('h2', { id: 'pk-title' }, t('picker.title')), h('p', { class: 'muted' }, title)),
        h('button', { class: 'icon-btn', 'aria-label': t('common.close'), onclick: () => finish(null) }, icon('x'))),
      h('div', { class: 'pk-body' }, left, right), foot, fileIn);
    document.body.append(dlg);
    renderAll(); dlg.showModal();

    // sinnvolle Vorauswahl: aktuelles Pack bzw. Scroll Ticks
    if (current && current.t === 'pack') openPack(current.kind, current.pack);
    else if (target === 'wheel' && ui.packs.scroll[0]) openPack('scroll', ui.packs.scroll[0].id);
    else if (K[target] && S[K[target].pack]) openPack(target, S[K[target].pack]);
  });
}
