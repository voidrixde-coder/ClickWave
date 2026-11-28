'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { execFile, spawn } = require('node:child_process');
const { promisify } = require('node:util');

const execute = promisify(execFile);
const RELEASE_SOURCE = { provider: 'github', owner: 'voidrixde-coder', repo: 'ClickWave', private: true };
const CHECK_INTERVAL = 120_000;
const GH_ENV = { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' };

async function githubToken(cli) {
  const { stdout } = await execute(cli, ['auth', 'token', '--hostname', 'github.com'],
    { windowsHide: true, timeout: 10000, env: GH_ENV });
  return stdout.trim();
}

function beginLogin(cli, onCode) {
  const child = spawn(cli, ['auth', 'login', '--hostname', 'github.com', '--git-protocol', 'https', '--web',
    '--skip-ssh-key', '--clipboard=false'], { windowsHide: true, env: GH_ENV, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  let delivered = false;
  function inspect(chunk) {
    if (delivered) return;
    output = (output + chunk).slice(-4096);
    const code = /one-time code[^a-z0-9]*([a-z0-9]{4}-[a-z0-9]{4})\b/i.exec(output)?.[1];
    if (code) { delivered = true; onCode(code.toUpperCase()); }
  }
  child.stdout.on('data', inspect);
  child.stderr.on('data', inspect);
  const timeout = setTimeout(() => child.kill(), 16 * 60_000);
  timeout.unref();
  const result = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code) => (code === 0 ? resolve() : reject(new Error('GitHub sign-in ended'))));
  }).finally(() => clearTimeout(timeout));
  return { result, stop: () => child.kill() };
}

function createUpdates({ app, report, cli, supported, automatic,
  createUpdater = (options) => new (require('electron-updater').NsisUpdater)(options),
  readToken = () => githubToken(cli), login = (onCode) => beginLogin(cli, onCode),
}) {
  const current = app.getVersion();
  const marker = path.join(app.getPath('userData'), 'clickwave-update.json');
  let state = { phase: supported ? 'idle' : 'unsupported', current };
  let updater, token, task, auth, timer, launchRecord;
  let startupChecked = false;
  let installed = false;

  const publish = (phase, fields = {}) => {
    if (state.phase === phase && Object.keys(state).length === Object.keys(fields).length + 2
        && Object.entries(fields).every(([key, val]) => state[key] === val)) return;
    state = { phase, current, ...fields };
    report(state);
  };

  function configure(nextToken) {
    const options = { ...RELEASE_SOURCE, token: nextToken };
    if (!updater) {
      updater = createUpdater(options);
      updater.logger = null;
      updater.autoDownload = false;
      updater.autoInstallOnAppQuit = false;
      updater.allowPrerelease = false;
      updater.allowDowngrade = false;
      updater.disableWebInstaller = true;
      updater.disableDifferentialDownload = true;
      updater.on('error', () => {
        if (state.phase === 'installing') { installed = false; publish('error', { manual: true }); }
      });
      updater.on('download-progress', ({ percent }) => {
        if (state.phase === 'downloading') {
          publish('downloading', { ...progressFields(), percent: Math.min(99, Math.floor(percent)) });
        }
      });
    } else if (token !== nextToken) updater.setFeedURL(options);
    token = nextToken;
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
    let credentials;
    try { credentials = await readToken(); } catch { /* sign-in required */ }
    if (!credentials) { publish('sign-in', { manual }); return; }
    try {
      configure(credentials);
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
    } catch (error) {
      const accessFailed = [401, 403, 404].includes(error?.statusCode)
        || error?.code === 'ERR_UPDATER_LATEST_VERSION_NOT_FOUND' && /(?<!\d)(401|403|404)(?!\d)/.test(error?.message || '');
      publish(accessFailed ? 'sign-in' : 'error', { manual });
    }
  }
  function check(manual = false) {
    if (!supported || auth || ['ready', 'installing'].includes(state.phase) || (!manual && !automatic())) return Promise.resolve();
    task ??= runCheck(manual).finally(() => { task = null; });
    return task;
  }

  async function connect() {
    if (!supported || auth || task || !['sign-in', 'error'].includes(state.phase)) return;
    publish('authorizing');
    try {
      auth = login((code) => publish('authorizing', { code }));
      await auth.result;
      auth = null;
      await check(true);
    } catch {
      auth = null;
      publish('sign-in', { manual: true });
    }
  }

  return {
    status: () => state, check, connect, install,
    start() {
      if (!supported || timer) return;
      check();
      timer = setInterval(check, CHECK_INTERVAL);
      timer.unref();
    },
    stop() { clearInterval(timer); auth?.stop(); },
  };
}

module.exports = { createUpdates, beginLogin };
