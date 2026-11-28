'use strict';
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const AdmZip = require('adm-zip');

const VERSION = '2.106.0';
const ARCHIVE_SHA = 'd406f442ca0baa3d3e9c695e9cded1aa48e67dad3294b8947e5ab84f980b4844';
const EXE_SHA = '478be94eef02a4e71d2858b886f6f224494be0cc728668b7071a8e0a05fcaf7a';
const directory = path.join(__dirname, '..', 'build', 'update-helper');
const matches = (bytes, expected) => createHash('sha256').update(bytes).digest('hex') === expected;

async function prepare() {
  const destination = path.join(directory, 'gh.exe');
  const existing = await fs.readFile(destination).catch(() => null);
  const licenseExists = await fs.access(path.join(directory, 'LICENSE')).then(() => true, () => false);
  if (existing && matches(existing, EXE_SHA) && licenseExists) return;

  const url = 'https://github.com/cli/cli/releases/download/v' + VERSION + '/gh_' + VERSION + '_windows_amd64.zip';
  const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw Error('GitHub CLI download returned ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!matches(bytes, ARCHIVE_SHA)) throw Error('GitHub CLI archive checksum mismatch');
  const archive = new AdmZip(bytes);
  const exe = archive.getEntries().find((entry) => /(^|\/)bin\/gh\.exe$/i.test(entry.entryName));
  const license = archive.getEntries().find((entry) => /(^|\/)LICENSE$/i.test(entry.entryName));
  const binary = exe?.getData();
  if (!binary || !license || !matches(binary, EXE_SHA)) throw Error('GitHub CLI archive is incomplete');
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(destination, binary);
  await fs.writeFile(path.join(directory, 'LICENSE'), license.getData());
}
prepare().catch((error) => { console.error(error.message); process.exitCode = 1; });
