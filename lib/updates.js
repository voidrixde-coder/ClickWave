'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const CHECK_INTERVAL = 120_000;

function createUpdates({ app, report, supported, automatic,
  createUpdater = () => new (require('electron-updater').NsisUpdater)(),
}) {
  const current = app.getVersion();
  const marker = path.join(app.getPath('userData'), 'clickwave-update.json');
  let state = { phase: supported ? 'idle' : 'unsupported', current };
  let updater, task, timer, launchRecord;
  let startupChecked = false;
  let installed = false;

  const publish = (phase, fields = {}) => {
    if (state.phase === phase && Object.keys(state).length === Object.keys(fields).length + 2
        && Object.entries(fields).every(([key, val]) => state[key] === val)) return;
    state = { phase, current, ...fields };
    report(state);
  };

  function configure() {
    if (updater) return;
    updater = createUpdater();
    updater.logger = null;
    updater.autoDownload = false;
    updater.autoInstallOnAppQuit = false;
    updater.allowPrerelease = false;
    updater.allowDowngrade = false;
    updater.disableWebInstaller = true;
    updater.on('error', () => {
      if (state.phase === 'installing') { installed = false; publish('error', { manual: true }); }
    });
    updater.on('download-progress', ({ percent }) => {
      if (state.phase === 'downloading') {
        publish('downloading', { ...progressFields(), percent: Math.min(99, Math.floor(percent)) });
      }
    });
  }
  const progressFields = () => ({ version: state.version, manual: state.manual });

  async function install() {
    if (state.phase !== 'ready' || installed) return;
    installed = true;
    const version = state.version;
    try {
      // Consume the startup instruction before opening the installer so failed launches can be retried manually.
      await fs.rm(marker, { force: true });
      publish('installing', { version });
      updater.quitAndInstall(true, true);
    } catch {
      installed = false;
      publish('error', { manual: true });
    }
  }

  async function runCheck(manual) {
    if (!startupChecked) {
      startupChecked = true;
      try { launchRecord = JSON.parse(await fs.readFile(marker, 'utf8')); } catch { /* no cached instruction */ }
    }
    publish('checking', { manual });
    try {
      configure();
      const result = await updater.checkForUpdates();
      if (!result?.isUpdateAvailable) {
        launchRecord = null;
        await fs.rm(marker, { force: true }).catch(() => {});
        publish('current', { manual });
        return;
      }
      const { version } = result.updateInfo;
      publish('available', { version, manual });
      publish('downloading', { version, manual, percent: 0 });
      await updater.downloadUpdate(result.cancellationToken);
      const nextLaunch = launchRecord?.version === version && automatic();
      launchRecord = null;
      await fs.mkdir(path.dirname(marker), { recursive: true });
      await fs.writeFile(marker, JSON.stringify({ version }));
      publish('ready', { version });
      if (nextLaunch) setTimeout(() => { if (automatic()) void install(); }, 850);
    } catch {
      publish('error', { manual });
    }
  }
  function check(manual = false) {
    if (!supported || ['ready', 'installing'].includes(state.phase) || (!manual && !automatic())) return Promise.resolve();
    task ??= runCheck(manual).finally(() => { task = null; });
    return task;
  }

  return {
    status: () => state, check, install,
    start() {
      if (!supported || timer) return;
      check();
      timer = setInterval(check, CHECK_INTERVAL);
      timer.unref();
    },
    stop() { clearInterval(timer); },
  };
}

module.exports = { createUpdates };
