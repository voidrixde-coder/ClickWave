import * as THREE from './vendor/three.module.js';

// Lengthwise sections store z, half width, center x, edge height and center height.
const SECTIONS = [
  [-2.59, 0, 0, .22, .22],
  [-2.51, .47, -.02, .33, .49],
  [-2.33, .84, -.05, .43, .79],
  [-2.06, 1.12, -.08, .52, 1.08],
  [-1.74, 1.33, -.11, .57, 1.29],
  [-1.34, 1.45, -.13, .61, 1.41],
  [-.88, 1.48, -.14, .63, 1.42],
  [-.40, 1.43, -.14, .60, 1.35],
  [.07, 1.36, -.12, .56, 1.20],
  [.53, 1.29, -.08, .51, 1.03],
  [1.00, 1.25, -.04, .45, .88],
  [1.48, 1.23, -.01, .40, .76],
  [1.90, 1.20, .01, .35, .65],
  [2.15, 1.12, .02, .30, .55],
  [2.34, .95, .02, .27, .46],
  [2.46, .64, .02, .25, .36],
  [2.52, 0, .02, .22, .22],
];

const BACK = SECTIONS[0][0];
const FRONT = SECTIONS.at(-1)[0];
const WHEEL_Z = 1.13;
const down = new THREE.Vector3(0, -1, 0);

function section(z) {
  if (z >= FRONT) return SECTIONS.at(-1).slice(1);
  const i = Math.max(0, SECTIONS.findIndex((node) => z < node[0]) - 1);
  const lo = SECTIONS[i], hi = SECTIONS[i + 1];
  const before = SECTIONS[Math.max(0, i - 1)], after = SECTIONS[Math.min(i + 2, SECTIONS.length - 1)];
  const distance = hi[0] - lo[0];
  const t = THREE.MathUtils.clamp((z - lo[0]) / distance, 0, 1);
  const t2 = t * t, t3 = t2 * t;
  return lo.slice(1).map((a, j) => {
    const k = j + 1, b = hi[k];
    const tangentA = distance * (b - before[k]) / (hi[0] - before[0]);
    const tangentB = distance * (after[k] - a) / (after[0] - lo[0]);
    return a * (2 * t3 - 3 * t2 + 1) + b * (-2 * t3 + 3 * t2) + tangentA * (t3 - 2 * t2 + t) + tangentB * (t3 - t2);
  });
}

function crown(z, u, profile = section(z)) {
  const [, , edge, crest] = profile;
  const curve = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3.05));
  return THREE.MathUtils.lerp(edge, crest, curve) - u * curve * .035;
}

function wheelRecess(x, z) {
  const dz = Math.max(0, Math.abs(z - WHEEL_Z) - .31);
  const radius = Math.hypot(x, dz);
  return .26 * (1 - THREE.MathUtils.smoothstep(radius, .205, .345));
}

function gridGeometry(columns, rows, sample, reverse = false) {
  const positions = [], indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) positions.push(...sample(i / columns, j / rows));
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i, b = a + 1, c = a + columns + 1, d = c + 1;
      indices.push(...(reverse ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  shape.computeBoundingSphere();
  return shape;
}

const edgeSections = Array.from({ length: 73 }, (_, i) => [1, BACK + (FRONT - BACK) * i / 72])
  .concat(Array.from({ length: 71 }, (_, i) => [-1, FRONT - (FRONT - BACK) * (i + 1) / 72]))
  .map(([side, z]) => ({ side, z, profile: section(z) }));
const allRings = [
  [.927, .964, 0, .055],
  [.986, .989, 0, .117],
  [1.008, 1.000, 0, .161],
  [1.014, 1.001, 0, .184],
  [1.021, 1.004, .23, .15],
  [1.024, 1.002, .55, .108],
  [1.011, 1.001, .84, .048],
  [1.000, 1.000, 1, -.030],
];

function sideGeometry(rings) {
  return gridGeometry(edgeSections.length, rings.length - 1, (u, v) => {
    const { side, z, profile: [width, center, edge] } = edgeSections[Math.round(u * edgeSections.length) % edgeSections.length];
    const [scale, length, height, lift] = rings[Math.round(v * (rings.length - 1))];
    return [center + side * width * scale, edge * height + lift, z * length];
  });
}

function createDeck() {
  return gridGeometry(60, 110, (uf, vf) => {
    const z = THREE.MathUtils.lerp(BACK, FRONT - .00001, vf);
    const u = uf * 2 - 1, profile = section(z);
    const [width, center] = profile;
    return [center + u * width, crown(z, u, profile) - .030 - wheelRecess(u * width, z), z];
  });
}

function triggerPoint(side, u, v, inset = 0) {
  const frontZ = 2.44 - .05 * u;
  const rearZ = .23 + .12 * Math.sin(u * Math.PI * .97);
  const z = THREE.MathUtils.lerp(rearZ, frontZ, v);
  const profile = section(z), [width, center] = profile;
  const gap = .071 + .278 * (1 - THREE.MathUtils.smoothstep(Math.abs(z - WHEEL_Z), .26, .68));
  const roundEdge = .12 * (Math.abs(2 * v - 1) ** 8);
  const lateral = THREE.MathUtils.lerp(gap, width * (.971 - roundEdge), u);
  const pad = .042 + .016 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI) - inset;
  return [center + side * lateral, crown(z, side * lateral / width, profile) + pad, z];
}

function triggerEdge(side) {
  const edges = [
    (u) => [u, 0], (u) => [1, u], (u) => [1 - u, 1], (u) => [0, 1 - u],
  ];
  return gridGeometry(128, 1, (u, v) => {
    const which = Math.min(3, Math.floor(u * 4));
    return triggerPoint(side, ...edges[which](u * 4 - which), (1 - v) * .069);
  }, side < 0);
}

function capsule(w, h, depth, bevel = .021) {
  const hw = w / 2, hh = h / 2, radius = Math.min(hw, hh) * .90;
  const path = new THREE.Shape();
  path.moveTo(-hw + radius, -hh);
  path.lineTo(hw - radius, -hh);
  path.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  path.lineTo(hw, hh - radius);
  path.quadraticCurveTo(hw, hh, hw - radius, hh);
  path.lineTo(-hw + radius, hh);
  path.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  path.lineTo(-hw, -hh + radius);
  path.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return new THREE.ExtrudeGeometry(path, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 3, curveSegments: 9, steps: 1,
  });
}

function stripGeometry(start, end, lateral, thickness = 0) {
  return gridGeometry(12, 14, (u, v) => {
    const z = THREE.MathUtils.lerp(start, end, v);
    const [width, center] = section(z);
    const x = (u * 2 - 1) * lateral * Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 10));
    return [center + x, crown(z, x / width) - .025 - wheelRecess(x, z) + thickness, z];
  });
}

function createMaterials() {
  const material = (roughness, clearcoat = 0, color = '#242830') => new THREE.MeshPhysicalMaterial({
    color, roughness, metalness: .05, clearcoat, clearcoatRoughness: .31,
  });
  return {
    deck: material(.32, .30), base: material(.45), seam: material(.59),
    left: material(.28, .25), right: material(.32, .28),
    leftBevel: material(.45), rightBevel: material(.45),
    recess: material(.75), rubber: material(.73), tread: material(.56),
    rim: material(.36, .37), dome: material(.36, .38),
    back: material(.29, .30), forward: material(.30, .27),
    wheel: material(.40, .16), light: material(.32),
  };
}

export function buildMouse() {
  const group = new THREE.Group(), controls = new Map(), material = createMaterials();
  const mesh = (geometry, finish, parent = group) => {
    const item = new THREE.Mesh(geometry, material[finish]);
    item.castShadow = true;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  };
  const control = (key, object, axis, travel) => controls.set(key, { object, axis, travel });

  mesh(createDeck(), 'deck');
  mesh(sideGeometry(allRings.slice(0, 3)), 'base');
  mesh(sideGeometry(allRings.slice(2, 4)), 'seam');
  mesh(sideGeometry(allRings.slice(3)), 'deck');
  mesh(gridGeometry(12, 72, (u, v) => {
    const z = THREE.MathUtils.lerp(BACK, FRONT - .00001, v);
    const [width, center] = section(z);
    return [center + (u * 2 - 1) * width * allRings[0][0], .055, z * allRings[0][1]];
  }, true), 'base');

  for (const [key, side] of [['left', -1], ['right', 1]]) {
    const part = new THREE.Group();
    group.add(part);
    mesh(triggerEdge(side), key + 'Bevel', part);
    mesh(gridGeometry(22, 35, (u, v) => triggerPoint(side, u, v), side < 0), key, part);
    control(key, part, down, .075);
  }

  mesh(stripGeometry(WHEEL_Z - .66, WHEEL_Z + .69, .305), 'recess');

  // The wheel spins on an X-axis with separate textured tread and two solid hubs.
  const click = new THREE.Group(), wheelSpin = new THREE.Group();
  click.position.set(section(WHEEL_Z)[1], .68, WHEEL_Z);
  group.add(click);
  click.add(wheelSpin);
  const cylinder = (radius, width, finish, x = 0) => {
    const rim = mesh(new THREE.CylinderGeometry(radius, radius, width, 48), finish, wheelSpin);
    rim.rotation.z = Math.PI / 2;
    rim.position.x = x;
  };
  cylinder(.40, .35, 'rubber');
  for (const direction of [-1, 1]) {
    cylinder(.317, .024, 'rim', direction * .180);
    cylinder(.219, .027, 'dome', direction * .183);
  }
  const barCount = 32;
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(.338, .024, .034), material.tread, barCount);
  const bar = new THREE.Object3D();
  for (let i = 0; i < barCount; i++) {
    const angle = (i / barCount) * Math.PI * 2;
    bar.position.set(0, .401 * Math.cos(angle), .401 * Math.sin(angle));
    bar.rotation.x = angle;
    bar.updateMatrix();
    bars.setMatrixAt(i, bar.matrix);
  }
  wheelSpin.add(bars);
  control('middle', click, down, .064);

  // Low front/back shoulders on the wheel well offer a separate scroll target.
  const scroll = new THREE.Group();
  for (const direction of [-1, 1]) {
    const z = WHEEL_Z + direction * .64, center = section(z)[1];
    const shoulder = mesh(capsule(.435, .157, .028, .019), 'wheel', scroll);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(center, crown(z, 0) - wheelRecess(0, z) + .022, z);
    const notch = mesh(new THREE.BoxGeometry(.10, .012, .014), 'light', scroll);
    notch.position.copy(shoulder.position).add(new THREE.Vector3(0, .044, 0));
  }
  group.add(scroll);
  control('wheel', scroll, down, .029);

  function flank(z, length, height, depth, finish, inset = 0) {
    const [width, center, edge] = section(z);
    const tangentX = ((section(z + .03)[0] + section(z + .03)[1]) - (section(z - .03)[0] + section(z - .03)[1])) / .06;
    const item = mesh(capsule(length, height, depth), finish);
    const tangent = new THREE.Vector3(-tangentX, -.04, -1).normalize();
    const normal = new THREE.Vector3(1, 0, -tangentX).normalize();
    const vertical = new THREE.Vector3().crossVectors(normal, tangent);
    item.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent, vertical, normal));
    item.position.set(center + width * 1.019 + inset, edge * .88, z);
    return { item, normal };
  }

  flank(.37, 1.59, .205, .027, 'seam');
  for (const [key, z] of [['back', -.024], ['forward', .777]]) {
    const { item, normal } = flank(z, .728, .139, .084, key, .035);
    control(key, item, normal.negate(), .066);
  }

  const ledZ = -.48, [ledWidth, ledX] = section(ledZ);
  const led = mesh(capsule(.048, .12, .008, .012), 'light');
  led.rotation.x = -Math.PI / 2;
  led.position.set(ledX + ledWidth * .716, crown(ledZ, .716) - .019, ledZ);

  function colors(palette) {
    const body = new THREE.Color(palette.dark).lerp(new THREE.Color(palette.accent), palette.custom ? .78 : .12);
    const bright = new THREE.Color(palette.bright);
    const accent = new THREE.Color(palette.accent);
    material.deck.color.copy(body).lerp(bright, .049);
    material.base.color.copy(body).multiplyScalar(.62);
    material.seam.color.copy(body).multiplyScalar(.29);
    material.left.color.copy(body).lerp(bright, .069);
    material.right.color.copy(body).lerp(bright, .079);
    material.leftBevel.color.copy(body).lerp(bright, .028);
    material.rightBevel.color.copy(body).lerp(bright, .034);
    material.recess.color.copy(body).multiplyScalar(.42);
    material.rubber.color.copy(body).multiplyScalar(.74);
    material.tread.color.copy(body).lerp(bright, .066);
    material.rim.color.copy(body).lerp(bright, .103);
    material.dome.color.copy(body).multiplyScalar(.82);
    material.back.color.copy(body).lerp(bright, .091);
    material.forward.color.copy(body).lerp(bright, .10);
    material.wheel.color.copy(body).lerp(bright, .070);
    material.light.color.copy(accent);
    material.light.emissive.copy(accent);
    material.light.emissiveIntensity = .45;
  }

  return {
    group, controls, colors,
    scroll(dir) { wheelSpin.rotation.x += dir * Math.PI / 8; },
  };
}
