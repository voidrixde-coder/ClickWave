'use strict';

// SDL reports face buttons by position and keeps receiving input while ClickWave is in the tray.
function startControllers(send) {
  process.env.SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS = '1';
  process.env.SDL_GAMECONTROLLER_USE_BUTTON_LABELS = '0';
  const { controller } = require('@kmamal/sdl');
  const opened = new Map();

  function devices() {
    return [...opened.values()].map(({ info }) => info);
  }

  function scan() {
    const detected = new Map(controller.devices.map((device) => [device.id, device]));
    let changed = false;

    for (const [id, { instance }] of opened) {
      if (detected.has(id) && !instance.closed) continue;
      opened.delete(id);
      if (!instance.closed) instance.close();
      changed = true;
    }

    for (const [id, device] of detected) {
      if (opened.has(id)) continue;
      try {
        const instance = controller.openDevice(device);
        // SDL binding 0.11.13 mutates its enumeration objects when a device index shifts.
        // Keep the opened instance attached to its original ID until it closes.
        instance._device = { ...device };
        const { name, type, vendor, product } = device;
        const input = (t, data) => send({ t, id, ...data });
        instance.on('buttonDown', ({ button }) => input('gb', { button, down: true }));
        instance.on('buttonUp', ({ button }) => input('gb', { button, down: false }));
        // The binding can report a released SDL trigger as 0.5 on devices with signed raw axes.
        const initial = instance.axes;
        const rest = { leftTrigger: Math.min(0.5, Math.max(0, initial.leftTrigger || 0)),
          rightTrigger: Math.min(0.5, Math.max(0, initial.rightTrigger || 0)) };
        const axes = new Map();
        instance.on('axisMotion', ({ axis, value }) => {
          // SDL's mapped trigger can reach +32767 while its underlying axis
          // started at +32767. The binding divides by zero at that endpoint.
          if (Object.hasOwn(rest, axis) && Number.isNaN(value)) value = 1;
          if (!Number.isFinite(value)) return;
          if (Object.hasOwn(rest, axis)) {
            rest[axis] = Math.max(0, Math.min(rest[axis], value));
            value = Math.max(0, (value - rest[axis]) / (1 - rest[axis]));
          }
          // Keep fine movement for the 3D view, without sending tiny variations across IPC.
          const next = Math.abs(value) < .012 ? 0 : Math.round(value * 200) / 200;
          if (next === (axes.get(axis) ?? 0)) return;
          axes.set(axis, next);
          input('ga', { axis, value: next });
        });
        opened.set(id, { instance, info: { id, name, type, vendor, product } });
        changed = true;
      } catch (error) {
        // A device can be unplugged between enumeration and open.
        console.warn('Controller:', error.message);
      }
    }
    if (changed) send({ t: 'gp', devices: devices() });
  }

  scan();
  const timer = setInterval(scan, 250);
  timer.unref();
  return {
    devices,
    stop() {
      clearInterval(timer);
      for (const { instance } of opened.values()) if (!instance.closed) instance.close();
      opened.clear();
    },
  };
}

module.exports = { startControllers };
