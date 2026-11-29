import * as THREE from './vendor/three.module.js';
import { padMark } from './controller.js';

const backward = new THREE.Vector3(0, 0, -1);
const downward = new THREE.Vector3(0, -1, 0);
const profiles = {
  xbox: { shell: '#eae9e6', trim: '#262a32', pins: ['#4fbd82', '#ee6e6e', '#66b2ff', '#f1cf68'], radius: .21 },
  nintendo: { shell: '#4a5160', trim: '#22262e', pins: ['#f5f5f7', '#f5f5f7', '#f5f5f7', '#f5f5f7'], radius: .15 },
};

function housing(radius, smaller = false) {
  const shape = new THREE.Shape();
  const shoulder = smaller ? 2.06 : 2.20;
  const reach = smaller ? 2.48 : 2.57;
  shape.moveTo(-shoulder, .89);
  shape.bezierCurveTo(-1.70, 1.28, 1.70, 1.28, shoulder, .89);
  shape.bezierCurveTo(2.46, .65, reach, -.15, reach, -.75);
  shape.bezierCurveTo(reach, -1.30, 2.29, -1.55, 1.96, -1.39);
  shape.bezierCurveTo(1.62, -1.22, 1.40, -.74, 1.20, -.66);
  shape.bezierCurveTo(.80, -.50, -.80, -.50, -1.20, -.66);
  shape.bezierCurveTo(-1.40, -.74, -1.62, -1.22, -1.96, -1.39);
  shape.bezierCurveTo(-2.29, -1.55, -reach, -1.30, -reach, -.75);
  shape.bezierCurveTo(-reach, -.15, -2.46, .65, -shoulder, .89);
  return new THREE.ExtrudeGeometry(shape, {
    depth: .34, bevelEnabled: true, bevelSize: radius, bevelThickness: .12, bevelSegments: 4, curveSegments: 10,
  });
}

const plastic = (color, roughness = .54, metalness = .06) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const cylinder = (top, foot, depth) => new THREE.CylinderGeometry(top, foot, depth, 32).rotateX(Math.PI / 2);

function label(text, color, width) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = '650 38px system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 32);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 2),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.userData.sceneNoPick = true;
  return mesh;
}

export function buildController(family) {
  const style = profiles[family];
  const isNintendo = family === 'nintendo';
  const group = new THREE.Group();
  const controls = new Map();
  const motionGroups = [];

  const shell = plastic(style.shell);
  const trim = plastic(style.trim, .65);
  const edge = plastic(isNintendo ? '#69707e' : '#9399a3', .49);
  const buttonMaterial = plastic(isNintendo ? '#494f5b' : '#2c323d', .38);
  const rubber = plastic('#373e49', .83);
  const mount = (geometry, material, parent, x = 0, y = 0, z = 0) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  };
  const stationary = (...args) => {
    const part = mount(...args);
    part.userData.sceneNoPick = true;
    return part;
  };
  const track = (key, object, { travel = .082, axis = backward } = {}) => {
    object.name = 'input ' + key;
    controls.set(key, { object, axis, travel });
    return object;
  };
  const pivot = (x, y, z) => {
    const object = new THREE.Group();
    object.position.set(x, y, z);
    group.add(object);
    return object;
  };

  stationary(housing(style.radius, isNintendo), shell, group, 0, 0, -.09);
  const rear = stationary(housing(.12, isNintendo), trim, group, 0, 0, -.41);
  rear.scale.set(.99, .98, .69);
  for (const side of [-1, 1]) {
    const pad = stationary(new THREE.SphereGeometry(1, 22, 16), trim, group, side * 2.10, -.60, -.36);
    pad.scale.set(.43, .69, .20);
    pad.rotation.z = -side * .20;
  }

  function cap(key, x, y, radius, legend, tint) {
    stationary(cylinder(radius * 1.17, radius * 1.23, .08), trim, group, x, y, .35);
    const object = track(key, pivot(x, y, .46));
    mount(cylinder(radius, radius * 1.07, .17), buttonMaterial, object);
    const glyph = label(legend, tint, radius * 1.87);
    glyph.position.z = .087;
    object.add(glyph);
  }

  const positions = [['south', 0, -.35], ['east', .35, 0], ['west', -.35, 0], ['north', 0, .35]];
  for (const [index, [key, x, y]] of positions.entries()) {
    cap(key, 1.43 + x, .50 + y, .156, padMark(key, family), style.pins[index]);
  }
  cap('back', -.46, .57, .109, '−', '#f4f5fb');
  cap('start', .46, .57, .109, '+', '#f4f5fb');
  cap('guide', 0, .88, .121, '◦', '#d3d8ff');

  const directions = [['Up', 0, 1], ['Right', 1, 0], ['Down', 0, -1], ['Left', -1, 0]];
  stationary(cylinder(.37, .39, .075), trim, group, -1.12, -.37, .35);
  for (const [direction, x, y] of directions) {
    const key = 'dpad' + direction;
    const object = track(key, pivot(-1.12 + .16 * x, -.37 + .16 * y, .44), { travel: .066 });
    mount(new THREE.BoxGeometry(x ? .22 : .145, y ? .22 : .145, .13), buttonMaterial, object);
    const glyph = label(padMark(key, family), '#e7ebf0', .16);
    glyph.position.z = .066;
    object.add(glyph);
  }

  for (const [side, x, y] of [['left', -1.47, .44], ['right', .70, -.33]]) {
    const key = side + 'Stick';
    const ring = stationary(new THREE.TorusGeometry(.306, .045, 10, 36), edge, group, x, y, .39);
    ring.name = key + ' collar';
    const object = track(key, pivot(x, y, .43), { travel: 0 });
    mount(cylinder(.106, .175, .22), trim, object, 0, 0, .12);
    mount(cylinder(.244, .266, .145), rubber, object, 0, 0, .27);
    stationary(new THREE.TorusGeometry(.192, .024, 8, 32), rubber, object, 0, 0, .355);
    motionGroups.push({ object, position: object.position.clone(), axis: backward, motion: 0, keys: [key], stickSide: side, travel: .11 });
    for (const [direction, dx, dy] of directions) {
      const pointer = track(key + direction, pivot(x + dx * .315, y + dy * .315, .55), { travel: 0 });
      mount(new THREE.SphereGeometry(.055, 10, 8), new THREE.MeshBasicMaterial({
        transparent: true, opacity: 0, colorWrite: false, depthWrite: false,
      }), pointer);
    }
  }

  for (const [side, sign] of [['left', -1], ['right', 1]]) {
    for (const isTrigger of [false, true]) {
      const key = side + (isTrigger ? 'Trigger' : 'Shoulder');
      const object = track(key, pivot(sign * 1.66, isTrigger ? 1.24 : 1.15, isTrigger ? -.36 : .02),
        { travel: isTrigger ? 0 : .094, axis: downward });
      const paddle = mount(new THREE.SphereGeometry(1, 26, 14), isTrigger ? trim : buttonMaterial, object);
      paddle.scale.set(isTrigger ? .52 : .58, isTrigger ? .22 : .14, isTrigger ? .24 : .16);
      paddle.rotation.z = -sign * .15;
      const glyph = label(padMark(key, family), '#e9edf4', .37);
      glyph.position.set(0, .08, isTrigger ? -.235 : .154);
      if (isTrigger) {
        glyph.rotation.y = Math.PI;
        motionGroups.push({ object, position: object.position.clone(), axis: downward, motion: 0,
          keys: [key], trigger: key, travel: .10, hinge: -.46 });
      }
      object.add(glyph);
    }
  }

  return { group, controls, motionGroups, colors(palette) { shell.color.set(palette.devices[family] || style.shell); } };
}
