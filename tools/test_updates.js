'use strict';
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { createUpdates } = require('../lib/updates');

async function fixture(t) {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'clickwave-update-test-'));
  t.after(() => fs.rm(folder, { recursive: true, force: true }));
  const states = [];
  const installs = [];
  const updater = new EventEmitter();
  updater.checkForUpdates = async () => ({ isUpdateAvailable: true, updateInfo: { version: '2.2.1' } });
  updater.downloadUpdate = async () => updater.emit('download-progress', { percent: 43 });
  updater.quitAndInstall = (...args) => installs.push(args);
  const app = { getVersion: () => '2.2.0', getPath: () => folder };
  const options = { app, supported: true, report: (state) => states.push(state), automatic: () => true,
    createUpdater: () => updater, readToken: async () => 'test-credential' };
  return { folder, states, installs, updater, options };
}

test('download reports progress, revalidates at next launch and installs once', async (t) => {
  const { folder, states, options, installs } = await fixture(t);
  const first = createUpdates(options);
  await Promise.all([first.check(), first.check()]);
  assert.deepEqual(states.map(({ phase }) => phase), ['checking', 'available', 'downloading', 'downloading', 'ready']);
  assert.equal(states[3].percent, 43);
  assert.equal(first.status().version, '2.2.1');
  const marker = path.join(folder, 'clickwave-update.json');
  assert.deepEqual(JSON.parse(await fs.readFile(marker, 'utf8')), { version: '2.2.1' });
  assert.equal(installs.length, 0);
  const next = createUpdates(options);
  await next.check();
  await new Promise((resolve) => setTimeout(resolve, 920));
  assert.deepEqual(installs, [[true, true]]);
  assert.equal(next.status().phase, 'installing');
  await assert.rejects(fs.access(marker), { code: 'ENOENT' });
});

test('disabled polling, manual lookup and missing private repository credentials', async (t) => {
  const { options, updater } = await fixture(t);
  const updates = createUpdates({ ...options, automatic: () => false, readToken: async () => null });
  await updates.check();
  assert.equal(updates.status().phase, 'idle');
  await updates.check(true);
  assert.equal(updates.status().phase, 'sign-in');
  let checked = 0;
  updater.checkForUpdates = async () => { checked++; throw Object.assign(new Error('Offline'), { code: 'ENETUNREACH' }); };
  const offline = createUpdates(options);
  await offline.check();
  assert.equal(offline.status().phase, 'error');
  assert.equal(checked, 1);
});

test('an unsuccessful download has no installation marker', async (t) => {
  const { folder, options, updater, installs } = await fixture(t);
  updater.downloadUpdate = async () => { throw new Error('Checksum mismatch'); };
  const updates = createUpdates(options);
  await updates.check(true);
  assert.equal(updates.status().phase, 'error');
  await updates.install();
  assert.deepEqual(installs, []);
  await assert.rejects(fs.access(path.join(folder, 'clickwave-update.json')), { code: 'ENOENT' });
});
