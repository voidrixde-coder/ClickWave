'use strict';

const fs = require('node:fs');
const path = require('node:path');

function migrateLegacyProfile(appData, target) {
  const normalize = (dir) => process.platform === 'win32' ? path.resolve(dir).toLowerCase() : path.resolve(dir);
  if (normalize(target) !== normalize(path.join(appData, 'ClickWave')) ||
      fs.existsSync(path.join(target, 'settings.json'))) return;

  const legacy = ['MechSound', 'mechsound'].map((name) => path.join(appData, name))
    .find((dir) => fs.existsSync(path.join(dir, 'settings.json')));
  if (!legacy) return;

  fs.mkdirSync(target, { recursive: true });
  // Copy settings last so an interrupted transfer can be retried on the next start.
  for (const name of ['packs', 'sounds', 'settings.json']) {
    const from = path.join(legacy, name);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(target, name), { recursive: true, force: false });
  }
}

module.exports = { migrateLegacyProfile };
