(() => {
  const requests = new Map(), listeners = new Map();
  let next = 0;
  const send = (method, args = [], id) => window.ipc.postMessage(JSON.stringify({ method, args, id }));
  const call = (method, ...args) => new Promise((resolve, reject) => {
    const id = ++next;
    requests.set(id, { resolve, reject });
    send(method, args, id);
  });
  const on = (name, cb) => {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(cb);
  };
  const wrap = async (fn) => {
    try { return { ok: true, data: await fn() }; }
    catch (error) { return { ok: false, error: error.message }; }
  };
  const binary = async (kind, ...parts) => {
    const response = await fetch('/_audio/' + kind + '/' + parts.map(encodeURIComponent).join('/'));
    if (!response.ok) throw new Error('Audio file unavailable');
    return new Uint8Array(await response.arrayBuffer());
  };
  const soundBytes = (source) => {
    const bytes = new Uint8Array(source);
    let data = '';
    for (let i = 0; i < bytes.length; i += 8192) data += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(data);
  };

  Object.defineProperties(window, {
    __cwReply: { value(id, ok, data) {
      const request = requests.get(id);
      if (!request) return;
      requests.delete(id);
      if (ok) request.resolve(data); else request.reject(new Error(data));
    } },
    __cwEvent: { value(name, value) { for (const cb of listeners.get(name) ?? []) cb(value); } },
    __cwPrepareClose: { value() {
      const saved = window.__ms ? call('settings:set', window.__ms.S) : Promise.resolve();
      saved.finally(() => send('window:close-ready'));
    } },
    desktop: { value: Object.freeze({
      runtime: 'rust',
      diag: () => call('diag'),
      listPacks: () => wrap(() => call('packs:list')),
      readPack: (kind, id) => wrap(async () => {
        const { config, names } = await call('packs:info', kind, id);
        const files = Object.create(null);
        for (const name of names) files[name] = await binary('pack', kind, id, name);
        return { config, files };
      }),
      deletePack: (kind, id) => wrap(() => call('packs:delete', kind, id)),
      importPack: (mode) => wrap(() => call('packs:import', mode)),
      saveSound: (name, bytes) => wrap(() => call('sounds:save', name, soundBytes(bytes))),
      readSound: (id) => wrap(() => binary('sound', id)),
      deleteSound: (id) => wrap(() => call('sounds:delete', id)),
      openPacksFolder: () => wrap(() => call('packs:open-folder')),
      getSettings: () => call('settings:get'),
      setSettings: (settings) => call('settings:set', settings),
      setEnabled: (enabled) => send('enabled:set', [enabled]),
      routeChanged: (hash) => send('window:route', [hash]),
      cameraScroll: (active) => send('window:orbit', [active]),
      windowVisible: () => call('window:visible'),
      onWindowVisible: (cb) => on('visible', cb),
      onInput: (cb) => on('input', cb),
      onEnabled: (cb) => on('enabled', cb),
      updateStatus: () => call('update:status'),
      checkUpdate: () => call('update:check'),
      installUpdate: () => call('update:install'),
      onUpdate: (cb) => on('update', cb),
    }) },
  });
})();
