import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { DRACOLoader } from './vendor/DRACOLoader.js';
import { PAD_KEYS } from './controller.js';

const templates = new Map();
let decoder, loadsInFlight = 0;
const UP = new THREE.Vector3(0, -1, 0);
const FRONT = new THREE.Vector3(0, 0, -1);
const D_PAD = [['dpadUp', 0, 1], ['dpadRight', 1, 0], ['dpadDown', 0, -1], ['dpadLeft', -1, 0]];

// Centers and press regions on the supplied Switch Pro mesh after normalization.
const SWITCH_BUTTONS = {
  north: [1.429, 1.125, .926, .25], east: [1.856, .754, .926, .25],
  south: [1.429, .383, .926, .25], west: [1.001, .754, .926, .25],
  dpadUp: [-.832, .247, .885, .185], dpadDown: [-.832, -.259, .891, .185],
  dpadLeft: [-1.103, .011, .890, .185], dpadRight: [-.574, .011, .889, .185],
  back: [-.664, 1.159, .826, .145], start: [.675, 1.159, .826, .145],
  guide: [.394, .754, .826, .145],
  leftShoulder: [-1.64, 1.81, .29, .42], rightShoulder: [1.64, 1.81, .29, .42],
  leftTrigger: [-1.65, 1.65, -.26, .44], rightTrigger: [1.65, 1.65, -.26, .44],
  leftStick: [-1.496, .754, 1.095, .34], rightStick: [.720, 0, 1.095, .34],
};
const SWITCH_LEGENDS = {
  north: 'X', east: 'A', south: 'B', west: 'Y', back: '−', start: '+', guide: '⌂',
};
const switchLegendTextures = new Map();
const XBOX_BUMPERS = { leftShoulder: [-1.45, 1.68, -.04, .42], rightShoulder: [1.45, 1.68, -.04, .42] };

function paintedMaterial(material, finish, paint) {
  const nintendo = finish === 'switch';
  const colors = {
    xboxFront: `
      float coverage = smoothstep(0.04, 0.98, diffuseColor.r);
      float red = smoothstep(0.018, 0.11, diffuseColor.r - max(diffuseColor.g, diffuseColor.b));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(mix(0.29, 0.71, coverage)), red);
      diffuseColor.rgb = mix(diffuseColor.rgb, cwPaint * (0.52 + 0.53 * coverage), cwPainted * red);
    `,
    xboxBack: `
      float tone = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
      diffuseColor.rgb = mix(diffuseColor.rgb, cwPaint * (.49 + tone * .68), cwPainted * smoothstep(.08,.29,tone));
    `,
    xboxButtons: `
      float red = smoothstep(0.018, 0.11, diffuseColor.r - max(diffuseColor.g, diffuseColor.b));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(mix(.018,.075,diffuseColor.r)), red);
    `,
    switch: `
      vec2 panel = cwPoint.xy;
      float stickDistance = min(distance(panel, vec2(-1.496,.754)), distance(panel, vec2(.720,0.0)));
      float ring = (1.0 - smoothstep(.43,.52,stickDistance)) * smoothstep(.62,.90,cwPoint.z);
      float caps = (1.0 - smoothstep(.29,.36,stickDistance)) * smoothstep(.92,1.02,cwPoint.z);
      float actionDistance = min(
        min(distance(panel, vec2(1.429,1.125)), distance(panel, vec2(1.856,.754))),
        min(distance(panel, vec2(1.429,.383)), distance(panel, vec2(1.001,.754))));
      float menuDistance = min(min(distance(panel, vec2(-.664,1.159)), distance(panel, vec2(.675,1.159))),
        min(distance(panel, vec2(.394,.754)), distance(panel, vec2(-.382,.754))));
      float action = (1.0 - smoothstep(.192,.235,actionDistance)) * smoothstep(.73,.83,cwPoint.z);
      float menus = (1.0 - smoothstep(.105,.133,menuDistance)) * smoothstep(.74,.81,cwPoint.z);
      vec2 crossPoint = abs(panel - vec2(-.832,0.0));
      float crossShape = min(max(crossPoint.x/.137,crossPoint.y/.39), max(crossPoint.x/.39,crossPoint.y/.137));
      float dpad = (1.0 - smoothstep(.88,1.02,crossShape)) * smoothstep(.69,.84,cwPoint.z);
      float shoulders = smoothstep(1.43,1.62,cwPoint.y) * smoothstep(.92,1.28,abs(cwPoint.x))
        * (1.0 - smoothstep(.43,.67,cwPoint.z));
      vec3 housing = mix(vec3(.074,.083,.101), cwPaint, cwPainted);
      vec3 trim = mix(vec3(.123,.138,.165), vec3(.051,.059,.072), caps);
      diffuseColor.rgb = mix(housing, trim, ring);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.054,.059,.070), max(max(action,menus),max(dpad,shoulders)));
    `,
  };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.cwPaint = paint.color;
    shader.uniforms.cwPainted = paint.active;
    if (nintendo) {
      shader.vertexShader = 'varying vec3 cwPoint;\n' + shader.vertexShader.replace('#include <project_vertex>',
        'cwPoint = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>');
      shader.fragmentShader = 'varying vec3 cwPoint;\n' + shader.fragmentShader;
    }
    shader.fragmentShader = 'uniform vec3 cwPaint;\nuniform float cwPainted;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      ${colors[finish]}
    `);
  };
  material.customProgramCacheKey = () => 'clickwave-finish-' + finish;
}

function ownMesh(geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.sceneNoPick = mesh.userData.sceneOwnGeometry = true;
  return mesh;
}

function addSwitchLegend(group, glyph, center, size) {
  if (!switchLegendTextures.has(glyph)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.font = '700 80px system-ui, sans-serif';
    ctx.fillStyle = '#f1f2f4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 64, 65);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    switchLegendTextures.set(glyph, texture);
  }
  const mesh = ownMesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
    map: switchLegendTextures.get(glyph), transparent: true, depthWrite: false, toneMapped: false,
  }));
  mesh.position.copy(center).add(new THREE.Vector3(0, 0, .013));
  group.add(mesh);
  return mesh;
}

function bindSurfaceControls(controls, physicalParts, motionGroups, positions, { surface = 'front', labels } = {}) {
  const zones = Object.entries(positions).map(([key, [x, y, z, radius]]) => {
    const center = new THREE.Vector3(x, y, z);
    const shoulder = key.endsWith('Shoulder'), trigger = key.endsWith('Trigger');
    const stickSide = { leftStick: 'left', rightStick: 'right' }[key];
    const wide = shoulder || trigger;
    const top = surface === 'top';
    const axis = wide || top ? UP : FRONT;
    const pivot = center.clone().add(new THREE.Vector3(0, wide ? .08 : 0,
      trigger ? .29 : shoulder ? .13 : stickSide ? -.29 : 0));
    const motion = { keys: [key], travel: top ? .105 : trigger ? .13 : shoulder ? .10 : stickSide ? .12 : .11,
      motion: 0, trigger: trigger ? key : null, hinge: trigger ? -.40 : shoulder ? -.16 : 0, stickSide };
    const control = controls.get(key);
    control.object.position.copy(center).addScaledVector(axis, -(stickSide ? .06 : .04));
    control.axis.copy(axis);
    if (wide) {
      control.glows[0].rotation.x = Math.PI / 2;
      control.glows[0].position.set(0, .06, 0);
    }
    control.physical = true;
    control.showPressGlow = trigger && !!labels;
    if (stickSide) placeStickDirections(controls, key);
    motionGroups.push(motion);
    return { center, radius, axis, motion, pivot, wide, top, stickSide, legend: labels?.get(key) };
  });
  const layers = [];
  const point = new THREE.Vector3();
  const offset = new THREE.Vector3();
  for (const { object, box } of physicalParts) {
    const nearby = zones.filter(({ center, radius }) => box.distanceToPoint(center) <= radius * 1.5);
    if (!nearby.length) continue;
    const base = object.geometry.attributes.position;
    const inverse = new THREE.Matrix3().setFromMatrix4(object.matrixWorld.clone().invert());
    const edits = [];
    const affected = new Set();
    for (const { center, radius, axis, motion, pivot, wide, top, stickSide } of nearby) {
      const indices = [], weights = [], offsets = [];
      const reach = wide ? .37 : top ? .35 : stickSide ? .29 : .205;
      for (let i = 0; i < base.count; i++) {
        point.fromBufferAttribute(base, i).applyMatrix4(object.matrixWorld);
        offset.copy(point).sub(center);
        const depth = offset.dot(axis);
        offset.addScaledVector(axis, -depth);
        if (wide) { offset.x *= .66; offset.z *= 1.59; }
        if (top) offset.z *= .68;
        const lateral = offset.length();
        if (lateral >= radius || Math.abs(depth) >= reach) continue;
        const weight = (1 - THREE.MathUtils.smoothstep(lateral, radius * .73, radius))
          * (1 - THREE.MathUtils.smoothstep(Math.abs(depth), reach * .51, reach));
        if (!weight) continue;
        indices.push(i);
        weights.push(weight);
        point.sub(pivot);
        offsets.push(point.x, point.y, point.z);
        affected.add(i);
      }
      if (indices.length) edits.push({ indices, weights, offsets, motion, axis });
    }
    if (!affected.size) continue;
    object.geometry = object.geometry.clone();
    object.userData.sceneOwnGeometry = true;
    const position = object.geometry.attributes.position;
    position.setUsage(THREE.DynamicDrawUsage);
    layers.push({ base, position, edits, affected, inverse });
  }
  const euler = new THREE.Euler();
  const rotation = new THREE.Matrix4();
  const rest = new THREE.Vector3();
  return () => {
    for (const { center, axis, motion, legend } of zones) {
      if (legend) legend.position.copy(center).addScaledVector(axis, motion.motion - .013);
    }
    for (const { base, position, edits, affected, inverse } of layers) {
      for (const i of affected) position.setXYZ(i, base.getX(i), base.getY(i), base.getZ(i));
      for (const { indices, weights, offsets, motion, axis } of edits) {
        if (!motion.motion && !motion.tiltX && !motion.tiltY) continue;
        rotation.makeRotationFromEuler(euler.set(motion.tiltX, motion.tiltY, 0));
        indices.forEach((i, j) => {
          rest.fromArray(offsets, j * 3);
          point.copy(rest).applyMatrix4(rotation).sub(rest)
            .addScaledVector(axis, motion.motion).applyMatrix3(inverse).multiplyScalar(weights[j]);
          position.setXYZ(i, position.getX(i) + point.x, position.getY(i) + point.y, position.getZ(i) + point.z);
        });
      }
      position.needsUpdate = true;
    }
  };
}

function placeStickDirections(controls, key) {
  const position = controls.get(key).object.position;
  for (const [direction, x, y] of [['Up', 0, 1], ['Down', 0, -1], ['Left', -1, 0], ['Right', 1, 0]]) {
    const input = controls.get(key + direction);
    if (!input) continue;
    input.object.position.copy(position).addScaledVector(new THREE.Vector3(x, y, 0), .24);
    input.physical = true;
  }
}

async function readTemplate(name) {
  decoder ??= new DRACOLoader().setDecoderPath(new URL('./vendor/draco/', import.meta.url).href).setWorkerLimit(1);
  loadsInFlight++;
  try {
    const url = new URL(`../assets/models/${name}.glb`, import.meta.url);
    const { scene } = await new GLTFLoader().setDRACOLoader(decoder).loadAsync(url.href);
    return scene;
  } finally {
    if (--loadsInFlight === 0) {
      decoder.dispose();
      decoder = null;
    }
  }
}

function disposeTemplate(scene) {
  const geometries = new Set(), materials = new Set(), textures = new Set(), images = new Set();
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) {
    images.add(texture.image);
    texture.dispose();
  }
  for (const image of images) image?.close?.();
  for (const geometry of geometries) geometry.dispose();
}

async function loadModel(name, options) {
  let entry = templates.get(name);
  if (!entry) {
    entry = { users: 0, scene: readTemplate(name) };
    templates.set(name, entry);
  }
  entry.users++;
  const release = () => {
    if (--entry.users !== 0) return;
    templates.delete(name);
    entry.scene.then(disposeTemplate, () => {});
  };
  try {
    const model = buildModel(name, await entry.scene, options);
    return { ...model, release };
  } catch (error) {
    release();
    throw error;
  }
}

function buildModel(name, original, { rotateX = 0, rotateY = 0, width = 5.4, surface = 'front', family = 'generic' } = {}) {
  const group = new THREE.Group();
  const visual = original.clone(true);
  const colors = new Map();
  const paint = { color: { value: new THREE.Color() }, active: { value: 0 } };
  const solidPaint = [];
  visual.traverse((object) => {
    if (!object.isMesh) return;
    object.userData.sceneNoPick = true;
    const redShell = name === 'mouse' && /^mouse_(deck|shell)$/.test(object.name);
    const xboxFinish = name === 'xbox' && (/_part_08$/.test(object.name) ? 'xboxFront' :
      /_part_23$/.test(object.name) ? 'xboxBack' : /_part_1[5-9]$/.test(object.name) ? 'xboxButtons' : '');
    const psStick = family === 'playstation' && /^ps_(left|right)Stick_/.test(object.name);
    const clone = (material) => {
      const psShell = family === 'playstation' && material.name === 'Material' && !object.name.startsWith('ps_');
      const id = material.uuid + (redShell ? '/mouse' : xboxFinish ? '/' + xboxFinish : psStick ? '/stick' : psShell ? '/shell' : '');
      if (!colors.has(id)) {
        const copy = material.clone();
        if (redShell) {
          copy.color.set('#c72236');
          copy.map = null;
          copy.roughness = .40;
        }
        if (xboxFinish || name === 'nintendo') paintedMaterial(copy, xboxFinish || 'switch', paint);
        if (psStick) copy.color.set('#3c3c42');
        if (redShell || psShell) solidPaint.push([copy, copy.color.clone()]);
        colors.set(id, copy);
      }
      return colors.get(id);
    };
    object.material = Array.isArray(object.material) ? object.material.map(clone) : clone(object.material);
  });
  visual.rotation.set(rotateX, rotateY, 0);
  visual.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(visual);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = width / size.x;
  visual.scale.setScalar(scale);
  visual.position.copy(center).multiplyScalar(-scale);
  group.add(visual);
  group.updateMatrixWorld(true);

  const dimensions = size.multiplyScalar(scale);
  const normal = surface === 'top' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const face = (surface === 'top' ? dimensions.y : dimensions.z) / 2 + 0.035;
  const controls = new Map();
  const motionGroups = [];
  let deform, scroll;
  const physicalParts = [];
  visual.traverse((object) => {
    if (!object.isMesh) return;
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return;
    physicalParts.push({ object, box, center: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()) });
  });
  const addControl = (key, x, y, radius, { mark = false } = {}) => {
    const z = surface === 'top' ? 0 : face;
    const position = surface === 'top'
      ? new THREE.Vector3(x * dimensions.x, face, y * dimensions.z)
      : new THREE.Vector3(x * dimensions.x, y * dimensions.y, z);
    const object = new THREE.Group();
    object.name = 'input ' + key;
    object.position.copy(position);
    group.add(object);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), new THREE.MeshBasicMaterial({
      transparent: true, opacity: 0, colorWrite: false, depthWrite: false,
    }));
    hit.userData.sceneNoPick = false;
    object.add(hit);
    const glow = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.82, Math.max(0.018, radius * 0.075), 6, 28),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', emissive: '#000000', roughness: 0.38, metalness: 0.1 }));
    glow.rotation.x = surface === 'top' ? Math.PI / 2 : 0;
    glow.position.copy(normal).multiplyScalar(radius * 0.38);
    glow.visible = false;
    glow.userData.sceneNoPick = true;
    object.add(glow);
    controls.set(key, { object, axis: surface === 'top' ? UP.clone() : FRONT.clone(), travel: radius * 0.18,
      glows: [glow], interactiveMark: mark });
  };

  if (name === 'mouse') {
    const w = dimensions.x, length = dimensions.z;
    const top = (key, x, z, radius) => addControl(key, x / w, z / length, radius);
    top('left', w * 0.19, length * 0.36, 0.31);
    top('right', -w * 0.19, length * 0.36, 0.31);
    top('middle', 0, length * 0.19, 0.21);
    addControl('wheel', 0, length * 0.10 / length, 0.20);
    addControl('back', -0.40, -0.025, 0.20);
    addControl('forward', 0.40, -0.025, 0.20);
  } else {
    const familyLayout = {
      xbox: { leftStick: [-.27,.25], rightStick: [.12,.02], dpad: [-.30,-.02], face: [.29,.10], shoulders: .42, menus: [-.09,.21], guide: [0,.30] },
      playstation: { leftStick: [-.173,.45], rightStick: [.173,.45], dpad: [-.31,.25], face: [.28,.27], shoulders: .46, menus: [-.01,.25], guide: [0,.20] },
      nintendo: { leftStick: [-.114,.308], rightStick: [.183,.003], dpad: [-.16,.016], face: [.30,0], shoulders: .42, menus: [-.08,.23], guide: [0,.10] },
    }[family];
    const point = (key, xy, radius) => addControl(key, xy[0], xy[1], radius);
    const dirs = [['Up',0,1],['Right',1,0],['Down',0,-1],['Left',-1,0]];
    const faceSpread = family === 'nintendo' ? [.09,.095] : [.048,.073];
    for (const [key, dx, dy] of [['north',0,1],['east',1,0],['south',0,-1],['west',-1,0]])
      point(key, [familyLayout.face[0] + dx*faceSpread[0], familyLayout.face[1] + dy*faceSpread[1]], .18);
    for (const [key, dx, dy] of D_PAD)
      point(key, [familyLayout.dpad[0] + dx*.025, familyLayout.dpad[1] + dy*.065], .14);
    for (const side of ['left','right']) {
      const stick = familyLayout[side+'Stick'];
      point(side+'Stick', stick, .25);
      for (const [label,dx,dy] of dirs) point(side+'Stick'+label, [stick[0]+dx*.055,stick[1]+dy*.072], .11);
      const s=side==='left'?-1:1;
      point(side+'Shoulder',[s*.29,familyLayout.shoulders],.24);
      point(side+'Trigger',[s*.27,.49],.24);
    }
    point('back',[-.13,.22],.115); point('start',[.13,.22],.115); point('guide',familyLayout.guide,.12);
    for (const key of PAD_KEYS) if (!controls.has(key) && !key.startsWith('paddle')) point(key,[0,0],.14);
  }

  function bindPhysical(key, parts, { keys = [key], stickSide = null, rocker = false, axis, travel, hinge = 0 } = {}) {
    const control = controls.get(key);
    if (!control || !parts.length) return null;
    axis ??= surface === 'top' ? UP : FRONT;
    travel ??= name === 'mouse' ? .065 : .15;
    const bounds = new THREE.Box3();
    parts.forEach((part) => bounds.union(part.box));
    const motion = new THREE.Group();
    bounds.getCenter(motion.position);
    const midpoint = motion.position.clone();
    if (stickSide) motion.position.z = THREE.MathUtils.lerp(bounds.min.z, bounds.max.z, .15);
    if (stickSide && family === 'playstation') {
      // Cover the opening behind the moving shaft when the stock cap tilts.
      const span = bounds.getSize(new THREE.Vector3());
      const socket = new THREE.Mesh(new THREE.CylinderGeometry(span.x * .53, span.x * .50, .075, 40),
        new THREE.MeshStandardMaterial({ color: '#1c1c23', roughness: .86 }));
      socket.rotation.x = Math.PI / 2;
      socket.position.set(midpoint.x, midpoint.y, bounds.max.z - .29);
      socket.scale.z = span.y / span.x;
      socket.userData.sceneNoPick = socket.userData.sceneOwnGeometry = true;
      group.add(socket);
    }
    if (hinge) {
      motion.position.z = THREE.MathUtils.lerp(bounds.min.z, bounds.max.z, .88);
      motion.position.y = THREE.MathUtils.lerp(bounds.min.y, bounds.max.y, .78);
    }
    group.add(motion);
    group.updateMatrixWorld(true);
    parts.forEach((part) => motion.attach(part.object));
    motionGroups.push({ keys, object: motion, position: motion.position.clone(),
      axis, travel, motion: 0, stickSide, rocker, hinge, trigger: key.endsWith('Trigger') ? key : null });
    for (const id of keys) {
      const input = controls.get(id);
      if (input) input.physical = true;
    }
    control.object.position.set(midpoint.x,
      surface === 'top' || hinge ? bounds.max.y + .035 : midpoint.y,
      surface === 'top' || hinge ? midpoint.z : bounds.max.z + .035);
    control.axis.copy(axis);
    if (surface === 'top' && axis.x) {
      control.object.position.set(bounds.max.x + .026, midpoint.y, midpoint.z);
      control.glows[0].rotation.set(0, Math.PI / 2, 0);
      control.glows[0].position.set(.024, 0, 0);
    }
    if (stickSide) placeStickDirections(controls, key);
    return motion;
  }

  if (name === 'mouse') {
    const part = (key) => physicalParts.filter(({ object }) => object.name === 'mouse_' + key);
    deform = bindSurfaceControls(controls, part('deck'), motionGroups, {
      left: [.506, .028, 1.879, .57], right: [-.484, .043, 1.857, .57],
    }, { surface: 'top' });
    const side = { axis: new THREE.Vector3(-1, 0, 0), travel: .076 };
    bindPhysical('back', part('back'), side);
    bindPhysical('forward', part('forward'), side);
    const wheel = part('wheel')[0];
    if (wheel) {
      const press = bindPhysical('middle', [wheel]);
      const axle = new THREE.Group();
      press.add(axle);
      axle.attach(wheel.object);
      const wheelInput = controls.get('wheel');
      wheelInput.object.position.copy(controls.get('middle').object.position);
      wheelInput.object.position.z -= .22;
      wheelInput.physical = true;
      scroll = (dir) => { axle.rotation.x += (dir < 0 ? -1 : 1) * .21; };
    }
  } else if (family === 'xbox') {
    const part = (index) => physicalParts.filter(({ object }) => object.name.endsWith('_part_' + index));
    const buttons = { north: '12', east: '13', south: '14', west: '11', back: '16', start: '15', guide: '22' };
    for (const [key, index] of Object.entries(buttons)) bindPhysical(key, part(index));
    bindPhysical('leftStick', part('19'), { stickSide: 'left', travel: .145 });
    bindPhysical('rightStick', part('18'), { stickSide: 'right', travel: .145 });
    const trigger = { axis: UP, travel: .058, hinge: -.58 };
    bindPhysical('leftTrigger', part('21'), trigger);
    bindPhysical('rightTrigger', part('20'), trigger);
    deform = bindSurfaceControls(controls, part('10'), motionGroups, XBOX_BUMPERS);
    const dpad = part('09');
    bindPhysical('dpadDown', dpad, { keys: D_PAD.map(([key]) => key), rocker: true, travel: .045 });
    if (dpad.length) {
      const p = dpad[0], c = p.center, z = p.box.max.z + .035;
      for (const [key, dx, dy] of D_PAD)
        controls.get(key)?.object.position.set(c.x + dx * p.size.x * .30, c.y + dy * p.size.y * .30, z);
    }
  } else if (family === 'playstation') {
    for (const key of PAD_KEYS) {
      const parts = physicalParts.filter(({ object }) => object.name.startsWith('ps_' + key + '_'));
      const stickSide = { leftStick: 'left', rightStick: 'right' }[key];
      const trigger = key.endsWith('Trigger'), shoulder = key.endsWith('Shoulder');
      bindPhysical(key, parts, {
        stickSide,
        travel: stickSide ? .13 : trigger ? .06 : .14,
        axis: trigger || shoulder ? UP : FRONT,
        hinge: trigger ? -.60 : shoulder ? -.13 : 0,
      });
    }
  } else if (family === 'nintendo') {
    const labels = new Map(Object.entries(SWITCH_LEGENDS).map(([key, glyph]) => {
      const [x, y, z] = SWITCH_BUTTONS[key];
      return [key, addSwitchLegend(group, glyph, new THREE.Vector3(x, y, z), key.length < 6 ? .24 : .19)];
    }));
    deform = bindSurfaceControls(controls, physicalParts, motionGroups, SWITCH_BUTTONS, { labels });
  }

  return { group, controls, motionGroups, deform, scroll, sharedGeometry: true, sharedTextures: true,
    colors(palette) {
      const color = palette.devices[name === 'mouse' ? name : family];
      paint.active.value = color ? 1 : 0;
      if (color) paint.color.value.set(color);
      for (const [material, original] of solidPaint) material.color.copy(color ? paint.color.value : original);
    },
  };
}

export function buildAssetMouse() { return loadModel('mouse', { width: 2.72, rotateY: Math.PI, surface: 'top' }); }
export function buildAssetPad(family) {
  const models = { xbox: 'xbox', playstation: 'ps', nintendo: 'nintendo' };
  return loadModel(models[family], {
    rotateX: family === 'nintendo' ? 0 : Math.PI / 2,
    rotateY: family === 'playstation' ? Math.PI : 0,
    family,
  });
}
