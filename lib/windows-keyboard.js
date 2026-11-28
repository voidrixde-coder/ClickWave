'use strict';

const { parentPort } = require('node:worker_threads');
const koffi = require('koffi');

const WH_KEYBOARD_LL = 13;
const LLKHF_EXTENDED = 0x01;
const LLKHF_UP = 0x80;
const VK_PAUSE = 0x13;
const VK_NUMLOCK = 0x90;
const VK_PACKET = 0xe7;

// MechSound and Mechvibes use Set 1 positions with libuiohook's prefixes.
const shortExtended = new Set([0x0d, 0x1c, 0x1d, 0x35, 0x37, 0x38, 0x46,
  0x47, 0x49, 0x4f, 0x51, 0x52, 0x53, 0x5b, 0x5c, 0x5d]);

function physicalCode({ vk, scan, flags }) {
  if (!scan || vk === VK_PACKET) return 0;
  if (vk === VK_PAUSE) return 0x0e45;
  if (vk === VK_NUMLOCK) return 0x45;
  if (!(flags & LLKHF_EXTENDED)) return scan;
  return (shortExtended.has(scan) ? 0x0e00 : 0xe000) | scan;
}

function run() {
  const user32 = koffi.load('user32.dll');
  const kernel32 = koffi.load('kernel32.dll');
  const lowLevelData = koffi.struct({ vk: 'uint32_t', scan: 'uint32_t', flags: 'uint32_t' });
  const proc = koffi.proto('__stdcall', null, 'intptr_t', ['int', 'uintptr_t', 'void *']);
  const setHook = user32.func('__stdcall', 'SetWindowsHookExW', 'void *',
    ['int', koffi.pointer(proc), 'void *', 'uint32_t']);
  const nextHook = user32.func('intptr_t __stdcall CallNextHookEx(void *, int, uintptr_t, void *)');
  const unhook = user32.func('int __stdcall UnhookWindowsHookEx(void *)');
  const peek = user32.func('int __stdcall PeekMessageW(void *, void *, uint32_t, uint32_t, uint32_t)');
  const moduleHandle = kernel32.func('void * __stdcall GetModuleHandleW(void *)');
  const lastError = kernel32.func('uint32_t __stdcall GetLastError()');
  const callback = koffi.register((action, message, pointer) => {
    if (action === 0) {
      const data = koffi.decode(pointer, lowLevelData);
      const code = physicalCode(data);
      if (code) parentPort.postMessage({ t: data.flags & LLKHF_UP ? 'ku' : 'kd', code });
    }
    return nextHook(null, action, message, pointer);
  }, koffi.pointer(proc));
  const handle = setHook(WH_KEYBOARD_LL, callback, moduleHandle(null), 0);
  if (!handle) {
    const status = lastError();
    koffi.unregister(callback);
    throw new Error('SetWindowsHookExW: ' + status);
  }

  const message = Buffer.alloc(64);
  // Windows dispatches the hook's sent messages on this dedicated thread.
  const pump = setInterval(() => peek(message, null, 0, 0, 1), 4);
  parentPort.once('message', () => {
    clearInterval(pump);
    unhook(handle);
    koffi.unregister(callback);
    parentPort.close();
  });
  parentPort.postMessage({ ready: true });
}

try { run(); }
catch (error) {
  parentPort.postMessage({ error: error.message });
  parentPort.close();
}
