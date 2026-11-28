const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const AdmZip = require('adm-zip');
const packs = require('../lib/packs.js');

const builtin = path.join(__dirname, '..', 'packs');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mechsound-test-'));
const user = path.join(temp, 'user-packs');
const folder = path.join(temp, 'fixture');
const archive = path.join(temp, 'test.zip');

try {
  const list = packs.listPacks(builtin, user);
  for (const kind of ['keyboard', 'mouse', 'controller', 'scroll']) {
    assert.ok(list[kind].length, kind);
    for (const entry of list[kind]) {
      const { config, files } = packs.readPack(builtin, user, kind, entry.id);
      assert.ok(files[config.sound]?.length, kind + '/' + entry.id);
    }
  }

  const input = { keyboard: 'KeyA', mouse: 'MouseLeft', controller: 'south' };
  const wave = packs.readPack(builtin, user, 'controller', 'arcade-click').files['sound.wav'];
  fs.mkdirSync(folder);
  fs.writeFileSync(path.join(folder, 'sample.wav'), wave);
  for (const [type, key] of Object.entries(input)) {
    const config = { name: type + ' fixture', type, audio_file: 'sample.wav', definitions: { [key]: { timing: [[0, 25], [28, 35]] } } };
    fs.writeFileSync(path.join(folder, 'config.json'), JSON.stringify(config));
    const imported = packs.importFromDir(user, folder);
    assert.equal(imported.kind, type);
    assert.ok(packs.listPacks(builtin, user)[type].some((p) => p.id === imported.id && p.user));
    assert.deepEqual(packs.readPack(builtin, user, type, imported.id).files['sample.wav'], wave);
    assert.equal(packs.deletePack(user, type, imported.id), true);
  }

  const zip = new AdmZip();
  zip.addLocalFolder(folder, 'fixture');
  zip.addFile('../../mechsound-test-outside.txt', Buffer.from('ignored'));
  zip.writeZip(archive);
  assert.equal(packs.importFromZip(user, archive).kind, 'controller');
  assert.throws(() => packs.importFromDir(user, temp + '-missing'));
  console.log('Built-in packs, ZIP and folder imports, reads and deletion passed.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
