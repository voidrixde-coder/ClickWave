'use strict';

const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');
const { startControllers } = require('../lib/controllers');

test('SDL trigger endpoints produce independent press and release events', () => {
  const instance = new EventEmitter();
  instance.axes = { leftTrigger: .5, rightTrigger: .5 };
  instance.close = () => { instance.closed = true; };
  const device = { id: 7, name: 'Switch Pro Controller', vendor: 0x057e, product: 0x2009 };
  const modulePath = require.resolve('@kmamal/sdl');
  const cached = require.cache[modulePath];
  require.cache[modulePath] = {
    exports: { controller: { devices: [device], openDevice: () => instance } },
  };
  const events = [];
  const reader = startControllers((event) => events.push(event));
  try {
    const move = (axis, value) => instance.emit('axisMotion', { axis, value });
    move('leftTrigger', .5);
    move('leftTrigger', NaN);
    move('leftTrigger', NaN);
    move('rightTrigger', 1);
    move('leftTrigger', .5);
    move('rightTrigger', .5);
    move('leftStickX', NaN);
    move('rightTrigger', Infinity);
    move('leftTrigger', .75);
    assert.deepEqual(events, [
      { t: 'gp', devices: [{ ...device, type: undefined }] },
      { t: 'ga', id: 7, axis: 'leftTrigger', value: 1 },
      { t: 'ga', id: 7, axis: 'rightTrigger', value: 1 },
      { t: 'ga', id: 7, axis: 'leftTrigger', value: 0 },
      { t: 'ga', id: 7, axis: 'rightTrigger', value: 0 },
      { t: 'ga', id: 7, axis: 'leftTrigger', value: .5 },
    ]);
  } finally {
    reader.stop();
    if (cached) require.cache[modulePath] = cached;
    else delete require.cache[modulePath];
  }
});
