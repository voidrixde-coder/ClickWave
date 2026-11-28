import * as THREE from './vendor/three.module.js';
import { padMark } from './controller.js';

const MODELS = {
  xbox: {
    outline: [[0,-1.26], [1.12,-1.31, 1.67,-1.44, 1.96,-1.22], [2.36,-1.02, 2.48,-.51, 2.60,.02],
      [2.71,.53, 2.99,1.29, 2.63,1.65], [2.33,1.95, 2.02,1.50, 1.70,1.12],
      [1.44,.80, 1.16,.64, .72,.63], [0,.63]],
    grips: [[2.45,-.08], [2.57,.42, 2.85,1.23, 2.61,1.57], [2.39,1.83, 2.07,1.48, 1.79,1.11],
      [1.61,.91, 1.45,.77, 1.34,.72], [1.80,.56, 2.24,.40, 2.45,-.08]],
    sticks: [[-1.55,-.51], [.82,.14]],
    dpad: [-.88,.41], face: [1.61,-.43], menus: [[-.40,-.57], [.43,-.57], [0,-.93]],
    shoulders: [[-1.53,-1.27], [1.53,-1.27]], triggers: [[-1.48,-1.66], [1.48,-1.66]],
    plastic: '#eef0ee', seam: '#9b9caa', underside: '#aaaab4', grip: '#d3d6dc', dye: .23,
  },
  playstation: {
    outline: [[0,-1.31], [1.47,-1.33, 1.92,-1.48, 2.19,-1.27], [2.50,-1.08, 2.68,-.38, 2.75,.24],
      [2.85,1.04, 2.72,1.75, 2.43,1.89], [2.13,2.05, 1.94,1.45, 1.60,.99],
      [1.31,.60, 1.01,.54, .73,.54], [0,.54]],
    sticks: [[-1.01,.33], [1.01,.33]],
    dpad: [-1.89,-.41], face: [1.89,-.41], menus: [[-1.37,-.90], [1.37,-.90], [0,.30]],
    shoulders: [[-1.72,-1.27], [1.72,-1.27]], triggers: [[-1.64,-1.63], [1.64,-1.63]],
    plastic: '#eff1f3', seam: '#7b8290', underside: '#333640', grip: '#e0e3eb', dye: .19,
  },
  nintendo: {
    outline: [[0,-1.28], [1.15,-1.31, 1.70,-1.34, 2.05,-1.09], [2.39,-.88, 2.54,-.35, 2.66,.33],
      [2.78,.86, 2.94,1.58, 2.43,1.73], [1.97,1.88, 1.71,1.38, 1.51,.94],
      [1.41,.70, 1.11,.61, .83,.61], [0,.61]],
    grips: [[2.41,-.35], [2.54,-.08, 2.63,.51, 2.75,1.15], [2.86,1.74, 2.30,1.91, 2.02,1.58],
      [1.81,1.32, 1.69,1.03, 1.49,.82], [1.77,.50, 2.19,-.05, 2.41,-.35]],
    sticks: [[-1.73,-.64], [.80,.21]],
    dpad: [-.88,.37], face: [1.69,-.56], menus: [[-.60,-.85], [.62,-.85], [.31,-.40]],
    shoulders: [[-1.55,-1.25], [1.55,-1.25]], triggers: [[-1.48,-1.61], [1.48,-1.61]],
    plastic: '#444853', seam: '#262a34', underside: '#22242c', grip: '#32363e', dye: .38,
  },
  generic: {
    outline: [[0,-1.19], [1.27,-1.19, 1.69,-1.28, 2.10,-.96], [2.37,-.72, 2.55,-.24, 2.62,.34],
      [2.72,.95, 2.86,1.49, 2.49,1.73], [2.07,1.84, 1.77,1.24, 1.48,.94],
      [1.20,.64, .98,.65, .72,.65], [0,.65]],
    sticks: [[-1.02,.35], [1.02,.35]],
    dpad: [-1.77,-.40], face: [1.77,-.40], menus: [[-.47,-.54], [.47,-.54], [0,-.10]],
    shoulders: [[-1.49,-1.15], [1.49,-1.15]], triggers: [[-1.43,-1.55], [1.43,-1.55]],
    plastic: '#72778b', seam: '#303342', underside: '#373a48', grip: '#4b4e61', dye: .53,
  },
};

const DIRECTIONS = [
  ['Up', 0, -1, '↑'], ['Left', -1, 0, '←'], ['Right', 1, 0, '→'], ['Down', 0, 1, '↓'],
];
const FACE_KEYS = ['north', 'east', 'south', 'west'];
const XBOX_LEGENDS = ['#f6d657', '#f17877', '#a4df6e', '#6bc4f6'];
const DOWN = new THREE.Vector3(0, -1, 0);

function follow(shape, segment) {
  if (segment.length === 2) shape.lineTo(...segment);
  else shape.bezierCurveTo(...segment);
}

function path(commands, mirror = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(commands[0][0] * mirror, commands[0][1]);
  for (const segment of commands.slice(1)) follow(shape, segment.map((v, i) => i % 2 ? v : v * mirror));
  shape.closePath();
  return shape;
}

function symmetricProfile([start, ...right]) {
  const shape = new THREE.Shape();
  shape.moveTo(...start);
  right.forEach((segment) => follow(shape, segment));
  for (let i = right.length - 1; i >= 0; i--) {
    const segment = right[i];
    const [x, z] = i ? right[i - 1].slice(-2) : start;
    if (segment.length === 2) shape.lineTo(-x, z);
    else shape.bezierCurveTo(-segment[2], segment[3], -segment[0], segment[1], -x, z);
  }
  shape.closePath();
  return shape;
}

function sampledShape(shape, n) {
  return shape.getSpacedPoints(n).slice(0, -1);
}

// Subdivide the interpolated deck so each vertex follows the height of the moulded shell.
function cutDeck(outline, elevation, divisions = 2) {
  const points = [], indices = [], indexByPoint = new Map();
  function index(point) {
    const key = point.x.toFixed(6) + ',' + point.y.toFixed(6);
    if (!indexByPoint.has(key)) {
      indexByPoint.set(key, points.length / 3);
      points.push(point.x, elevation(point.x, point.y), point.y);
    }
    return indexByPoint.get(key);
  }
  function refine(a, b, c, depth) {
    if (!depth) {
      const orientation = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y);
      indices.push(index(a), index(orientation > 0 ? b : c), index(orientation > 0 ? c : b));
      return;
    }
    const ab = a.clone().lerp(b, .5), bc = b.clone().lerp(c, .5), ca = c.clone().lerp(a, .5);
    refine(a, ab, ca, depth - 1);
    refine(ab, b, bc, depth - 1);
    refine(ca, bc, c, depth - 1);
    refine(ab, bc, ca, depth - 1);
  }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline, [])) refine(outline[a], outline[b], outline[c], divisions);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function deckAt(x, z) {
  const tip = THREE.MathUtils.smoothstep(z, .57, 1.90);
  const edge = THREE.MathUtils.smoothstep(Math.abs(x), 1.28, 2.77);
  const back = THREE.MathUtils.smoothstep(-z, .79, 1.53);
  return .76 - .26 * tip - .145 * edge - .13 * back;
}

function layShell(group, outline, materials) {
  const boundary = sampledShape(outline, 128);
  const clockwise = THREE.ShapeUtils.isClockWise(boundary);
  const normals = boundary.map((_point, index) => {
    const before = boundary[(index + boundary.length - 1) % boundary.length];
    const after = boundary[(index + 1) % boundary.length];
    const tangent = after.clone().sub(before).normalize();
    return clockwise ? new THREE.Vector2(-tangent.y, tangent.x) : new THREE.Vector2(tangent.y, -tangent.x);
  });
  const profile = [[-.20,0], [-.098,-.036], [-.028,-.11], [0,-.215], [-.010,-.329],
    [-.027,-.37], [-.055,-.397], [-.10,-.482], [-.21,-.544], [-.31,-.576]];
  const rings = profile.map(([offset]) => boundary.map((point, i) => point.clone().addScaledVector(normals[i], offset)));
  const vertices = [], indices = [];
  rings.forEach((ring, level) => ring.forEach(({ x, y }) => vertices.push(x, deckAt(x, y) + profile[level][1], y)));
  const side = new THREE.BufferGeometry();
  const len = boundary.length;
  for (let level = 0; level < rings.length - 1; level++) {
    const start = indices.length;
    for (let i = 0; i < len; i++) {
      const a = level * len + i, b = level * len + (i + 1) % len, c = b + len, d = a + len;
      if (clockwise) indices.push(a,c,b,a,d,c);
      else indices.push(a,b,c,a,c,d);
    }
    side.addGroup(start, indices.length - start, level === 4 ? 1 : level >= 5 ? 2 : 0);
  }
  side.setIndex(indices);
  side.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  side.computeVertexNormals();
  addMesh(group, side, materials, 'Moulded sides');
  addMesh(group, cutDeck(rings[0], deckAt, 3), materials[0], 'Front shell');
  const baseMaterial = materials[2].clone();
  baseMaterial.side = THREE.DoubleSide;
  addMesh(group, cutDeck(rings.at(-1), (x, z) => deckAt(x, z) + profile.at(-1)[1]), baseMaterial, 'Bottom shell');
  return baseMaterial;
}

function addMesh(parent, geometry, material, name = '') {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function plastic(color, roughness = .46, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function roundedOutline(width, depth, radius) {
  const shape = new THREE.Shape(), x = width / 2, z = depth / 2;
  shape.moveTo(-x + radius, -z);
  shape.lineTo(x - radius, -z);
  shape.quadraticCurveTo(x, -z, x, -z + radius);
  shape.lineTo(x, z - radius);
  shape.quadraticCurveTo(x, z, x - radius, z);
  shape.lineTo(-x + radius, z);
  shape.quadraticCurveTo(-x, z, -x, z - radius);
  shape.lineTo(-x, -z + radius);
  shape.quadraticCurveTo(-x, -z, -x + radius, -z);
  return shape;
}

function extrusion(shape, height, bevel) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height, bevelEnabled: true, bevelSegments: 3, bevelThickness: bevel, bevelSize: bevel, steps: 1, curveSegments: 18,
  });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function lathe(parent, profile, material, name = '', segments = 32) {
  const vertices = profile.map(([radius, y]) => new THREE.Vector2(radius, y));
  return addMesh(parent, new THREE.LatheGeometry(vertices, segments), material, name);
}

function engravedLabel(target, legend, color, y, width, depth = width, opacity = 1) {
  if (!legend || typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = legend.length === 1 ? '600 89px system-ui' : '650 67px system-ui';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(legend, 64, 66, 114);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.raycast = () => {};
  target.add(mesh);
}

function stripe(group, curve, material) {
  const points = curve.map(([x, z]) => new THREE.Vector3(x, deckAt(x, z) + .065, z));
  const path = new THREE.CatmullRomCurve3(points);
  return addMesh(group, new THREE.TubeGeometry(path, 20, .013, 8, false), material, 'Edge light');
}

function location(x, y, z) {
  return new THREE.Vector3(x, y, z);
}

export function buildPad(family) {
  const model = MODELS[family] || MODELS.generic;
  const style = model === MODELS.generic ? 'generic' : family;
  const group = new THREE.Group();
  group.name = style + ' controller';
  const controls = new Map(), swatches = [], sticks = new Map();
  const makeMaterial = (base, roughness, strength = .13, color = 'accent') => {
    const material = plastic(base, roughness);
    swatches.push({ material, base: new THREE.Color(base), strength, color });
    return material;
  };

  const skin = makeMaterial(model.plastic, .38, model.dye, 'shell');
  const rim = makeMaterial(model.seam, .47, .21);
  const lower = makeMaterial(model.underside, .52, .25);
  const back = layShell(group, symmetricProfile(model.outline), [skin, rim, lower]);
  const wells = makeMaterial('#20222b', .51, .20, 'dark');
  const rubber = makeMaterial('#292c36', .62, .25, 'dark');
  const trim = makeMaterial('#585e6c', .43, .22);
  const hardPlastic = '#2b2e39';
  const lightPlastic = style === 'playstation' ? '#e0e2e7' : '#edf0f2';
  const contrast = style === 'playstation' ? '#292d38' : '#e3e5ed';

  if (model.grips) {
    const gripMaterial = makeMaterial(model.grip, .68, .25);
    for (const sign of [-1, 1]) {
      const shape = sampledShape(path(model.grips, sign), 42)
        .map((point) => new THREE.Vector2(point.x * .935, point.y * .91));
      addMesh(group, cutDeck(shape, (x, z) => deckAt(x, z) + .012), gripMaterial, 'Textured handle panel');
      if (style === 'nintendo') {
        const texture = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.011, 0), wells, 80);
        const transform = new THREE.Matrix4();
        let index = 0;
        for (let row = 0; row < 10; row++) {
          const z = .24 + row * .128;
          const left = 2.12 - row * .024;
          for (let j = 0; j < 8; j++) {
            const x = sign * (left + .046 * j + .022 * (row % 2));
            texture.setMatrixAt(index++, transform.makeTranslation(x, deckAt(x, z) + .015, z));
          }
        }
        group.add(texture);
      }
    }
  }

  if (style === 'playstation') {
    const detail = symmetricProfile([[0,-1.065], [1.08,-1.06], [1.03,-.77, .95,-.48, 1.19,-.15],
      [1.57,.38, 1.93,.95, 2.24,1.59], [2.04,1.54, 1.75,1.00, 1.45,.67],
      [1.19,.40, 1.00,.32, .72,.31], [0,.31]]);
    const black = makeMaterial('#282b35', .48, .23, 'dark');
    addMesh(group, cutDeck(sampledShape(detail, 66), (x, z) => deckAt(x, z) + .021, 3), black, 'Black center plate');

    const touch = new THREE.Shape();
    touch.moveTo(-.99, .46);
    touch.bezierCurveTo(-.87, .53, .87, .53, .99, .46);
    touch.lineTo(.85, -.34);
    touch.quadraticCurveTo(.82, -.46, .66, -.46);
    touch.lineTo(-.66, -.46);
    touch.quadraticCurveTo(-.82, -.46, -.85, -.34);
    touch.closePath();
    const touchGap = addMesh(group, extrusion(touch, .055, .062), wells, 'Touchpad recess');
    const touchCap = addMesh(group, extrusion(touch, .073, .040), makeMaterial('#e6e8ee', .44, .26, 'shell'), 'Touchpad');
    touchGap.position.set(0, deckAt(0, -.62), -.64);
    touchCap.position.copy(touchGap.position);
    touchCap.position.y += .042;

    const light = makeMaterial('#6e92ee', .36, .45);
    light.emissive.set('#688aef');
    light.emissiveIntensity = .38;
    for (const side of [-1, 1]) {
      stripe(group, [[side * 1.025,-1.00], [side * .99,-.71], [side * .948,-.47], [side * .89,-.31]], light);
    }
    const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(.018, .018, .004, 10), wells, 13);
    const transform = new THREE.Matrix4();
    let index = 0;
    for (const [row, count] of [[0, 5], [1, 5], [2, 3]]) {
      for (let column = 0; column < count; column++) {
        const x = (column - (count - 1) / 2) * .064;
        const z = -.064 + row * .065;
        holes.setMatrixAt(index++, transform.makeTranslation(x, deckAt(x, z) + .026, z));
      }
    }
    group.add(holes);
  }

  function channel(key, [x, z], height, travel = .07) {
    const object = new THREE.Group();
    object.name = key;
    object.userData.control = key;
    object.position.set(x, height ?? deckAt(x, z) + .033, z);
    group.add(object);
    controls.set(key, { object, axis: DOWN.clone(), travel });
    return object;
  }

  function circleButton(key, point, { radius = .19, lift = .115, height, faceColor, lettering, opacity = 1 } = {}) {
    const button = channel(key, point, height, Math.min(lift * .55, .092));
    const material = makeMaterial(faceColor || hardPlastic, .30, .20);
    const cap = lathe(button, [[0,0], [radius * .92,0], [radius,.025], [radius,lift - .045],
      [radius * .94,lift - .018], [radius * .79,lift], [0,lift]], material, key + ' cap');
    controls.get(key).highlight = [cap.material];
    engravedLabel(button, padMark(key, style), lettering || contrast, lift + .0025, radius * 1.6, radius * 1.6, opacity);
    return button;
  }

  const [faceX, faceZ] = model.face;
  FACE_KEYS.forEach((key, i) => {
    const angle = i * Math.PI / 2;
    const distance = style === 'nintendo' ? .407 : .386;
    const point = [faceX + Math.sin(angle) * distance, faceZ - Math.cos(angle) * distance];
    const y = deckAt(...point);
    const surround = lathe(group, [[0,0], [.222,0], [.222,.025], [.19,.042], [0,.042]], wells, key + ' seat');
    surround.position.copy(location(point[0], y + .013, point[1]));
    circleButton(key, point, { height: y + .035, faceColor: style === 'playstation' ? lightPlastic : hardPlastic,
      lettering: style === 'xbox' ? XBOX_LEGENDS[i] : contrast, radius: style === 'playstation' ? .19 : .193 });
  });

  const menuKeys = ['back', 'start', 'guide'];
  model.menus.forEach((point, i) => {
    const isGuide = i === 2;
    const pale = (style === 'xbox' && !isGuide) || (style === 'playstation' && !isGuide);
    const faceColor = pale ? lightPlastic : hardPlastic;
    const lettering = pale ? '#333740' : style === 'xbox' && isGuide ? '#e3f1da' : '#e2e4e9';
    circleButton(menuKeys[i], point, { radius: isGuide ? .164 : .105, lift: isGuide ? .09 : .073, faceColor, lettering });
  });

  if (style === 'xbox' || style === 'nintendo') {
    const point = style === 'xbox' ? [0,-.25] : [-.35,-.48];
    const insert = addMesh(group, extrusion(roundedOutline(.19, .13, .04), .028, .018), makeMaterial(lightPlastic, .38), 'Center inset');
    insert.position.set(point[0], deckAt(...point) + .016, point[1]);
  }

  for (const [sideIndex, side] of ['left', 'right'].entries()) {
    const [x,z] = model.shoulders[sideIndex];
    const direction = sideIndex ? -1 : 1;
    const support = addMesh(group, extrusion(roundedOutline(1.16, .68, .18), .205, .11), wells, side + ' shoulder housing');
    support.position.set(x, deckAt(x,z) - .31, z - .18);
    support.rotation.y = direction * .15;

    for (const [label, point, width, depth, height, bevel] of [
      ['Shoulder', model.shoulders[sideIndex], 1.02, .25, .101, .053],
      ['Trigger', model.triggers[sideIndex], .80, .29, .155, .068],
    ]) {
      const key = side + label;
      const [cx, cz] = point;
      const control = channel(key, point, deckAt(cx,cz) + (label === 'Trigger' ? .045 : .038), .094);
      control.rotation.y = direction * .15;
      const housing = makeMaterial(label === 'Trigger' ? hardPlastic : '#4b4e5a', .38, .22, 'dark');
      addMesh(control, extrusion(roundedOutline(width, depth, .10), height, bevel), housing, key + ' cap');
      controls.get(key).highlight = [housing];
      engravedLabel(control, padMark(key, style), '#e0e3e9', height + bevel + .003, .26, .175);
    }
  }

  const [dx, dz] = model.dpad;
  const dpadY = deckAt(dx, dz) + .04;
  const isXbox = style === 'xbox';
  const dpadMaterial = style === 'playstation' ? lightPlastic : hardPlastic;
  if (isXbox) {
    const dpad = lathe(group, [[0,0], [.49,0], [.495,.028], [.45,.066], [0,.066]], wells, 'Round controller D-pad socket');
    dpad.position.copy(location(dx, dpadY, dz));
  } else {
    for (const [w,d] of [[.32, .88], [.88, .32]]) {
      const dpad = addMesh(group, extrusion(roundedOutline(w,d,.096), .054, .038), wells, 'D-pad recess');
      dpad.position.set(dx, dpadY, dz);
    }
    const center = addMesh(group, extrusion(roundedOutline(.24,.24,.061), .065,.03), makeMaterial(dpadMaterial,.42), 'D-pad center');
    center.position.set(dx, dpadY + .027, dz);
  }

  for (const [label, x, z, symbol] of DIRECTIONS) {
    const position = [dx + x * .229, dz + z * .229];
    const key = 'dpad' + label;
    const arrow = channel(key, position, dpadY + .075, .055);
    const mat = makeMaterial(dpadMaterial, .40, .24);
    const geometry = isXbox ? roundedOutline(.194 + .075 * Math.abs(x), .194 + .075 * Math.abs(z), .045)
      : roundedOutline(.206 + .039 * Math.abs(x), .206 + .039 * Math.abs(z), .042);
    addMesh(arrow, extrusion(geometry, .058, .043), mat, key + ' key');
    controls.get(key).highlight = [mat];
    engravedLabel(arrow, symbol, style === 'playstation' ? '#3b4350' : '#cbd0db', .105, .159, .144, .83);
  }

  model.sticks.forEach((point, index) => {
    const side = index === 0 ? 'left' : 'right';
    const key = side + 'Stick';
    const [x,z] = point;
    const y = deckAt(x,z);
    const socket = lathe(group, [[0,0], [.428,0], [.43,.044], [.389,.089], [.338,.095], [.326,.054], [0,.055]], trim, key + ' ring');
    socket.position.set(x,y + .014,z);
    const object = channel(key, point, y + .077, .066);
    const stalk = new THREE.Group();
    object.add(stalk);
    lathe(stalk, [[0,0], [.306,0], [.313,.05], [.269,.094], [.177,.153], [.145,.28], [0,.28]], wells, key + ' stalk');
    const cap = lathe(stalk, [[0,.187], [.19,.187], [.276,.205], [.298,.244], [.293,.28], [.269,.306],
      [.245,.31], [.210,.290], [.153,.279], [0,.268]], rubber, key + ' concave thumb cap', 40);
    const rimMesh = addMesh(stalk, new THREE.TorusGeometry(.258, .011, 8, 44), trim, key + ' grip edging');
    rimMesh.rotation.x = -Math.PI / 2;
    rimMesh.position.y = .302;
    controls.get(key).highlight = [cap.material];
    sticks.set(side, stalk);

    for (const [label, vx, vz] of DIRECTIONS) {
      const choice = key + label;
      const marker = channel(choice, [x + vx * .347, z + vz * .347], y + .101, .016);
      const capMaterial = makeMaterial('#595e6f', .52, .17);
      const mark = addMesh(marker, extrusion(roundedOutline(.105,.080,.032), .018,.014), capMaterial, choice + ' direction');
      mark.rotation.y = vx ? Math.PI / 2 : 0;
      controls.get(choice).highlight = [capMaterial];
    }
  });

  return {
    group,
    controls,
    colors(palette) {
      for (const { material, base, strength, color } of swatches) {
        const finish = palette.devices[style];
        const tone = color === 'shell' && finish ? finish : palette[color] ?? palette.accent;
        const weight = color === 'shell' && finish ? 1 : Math.min(.92, strength * (palette.custom ? 2.8 : 1));
        material.color.copy(base).lerp(new THREE.Color(tone), weight);
      }
      back.color.copy(lower.color);
    },
    pose(held, analog) {
      for (const [side, stick] of sticks) {
        const key = side + 'Stick';
        const x = analog[side]?.[0] ?? Number(held.has(key + 'Right')) - Number(held.has(key + 'Left'));
        const z = analog[side]?.[1] ?? Number(held.has(key + 'Down')) - Number(held.has(key + 'Up'));
        stick.rotation.set(z * .42, 0, -x * .42);
      }
    },
  };
}
