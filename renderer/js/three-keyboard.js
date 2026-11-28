import * as THREE from './vendor/three.module.js';

const UNIT = 0.365;
const KEY_GAP = 0.020;
const CORNER_STEPS = 4;
const ACCENT_KEYS = new Set([1, 14, 15, 28, 29, 42, 54, 56, 58, 69, 3612, 3613, 3640,
  3666, 3667, 3675, 3676, 3677, 57416, 57419, 57421, 57424]);

// Every level follows the same outline, including the inside corner of ISO Enter.
function contour(width, depth, inset, rounding, iso = false) {
  const left = -width / 2 + inset, right = width / 2 - inset;
  const back = -depth / 2 + inset, front = depth / 2 - inset;
  const corners = [[left, back], [right, back], [right, front]];
  if (iso) {
    const notch = left + UNIT * 0.25;
    corners.push([notch, front], [notch, -inset], [left, -inset]);
  } else {
    corners.push([left, front]);
  }
  return corners.flatMap(([x, z], i) => {
    const prev = corners[(i + corners.length - 1) % corners.length], next = corners[(i + 1) % corners.length];
    const a = Math.min(rounding, Math.hypot(prev[0] - x, prev[1] - z) * 0.39);
    const b = Math.min(rounding, Math.hypot(next[0] - x, next[1] - z) * 0.39);
    const from = [x + Math.sign(prev[0] - x) * a, z + Math.sign(prev[1] - z) * a];
    const to = [x + Math.sign(next[0] - x) * b, z + Math.sign(next[1] - z) * b];
    return Array.from({ length: CORNER_STEPS + 1 }, (_, step) => {
      const t = step / CORNER_STEPS, u = 1 - t;
      return [u * u * from[0] + 2 * u * t * x + t * t * to[0], u * u * from[1] + 2 * u * t * z + t * t * to[1]];
    });
  });
}

function geometry(positions, indices, uv) {
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  result.setIndex(indices);
  if (uv) result.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  result.computeVertexNormals();
  return result;
}

function casing(width, depth, profile, grade, iso = false) {
  const positions = [], indices = [];
  const rings = profile.map(([y, inset, radius], level) => contour(width, depth, inset, radius, iso)
    .map(([x, z]) => [x, y + grade(x, z, level), z]));
  const count = rings[0].length;
  rings.forEach((vertices, level) => {
    vertices.forEach((vertex, i) => {
      positions.push(...vertex);
      if (!level) return;
      const a = (level - 1) * count + i, b = level * count + i;
      const next = (i + 1) % count, c = level * count + next, d = (level - 1) * count + next;
      indices.push(a, b, c, a, c, d);
    });
  });
  return geometry(positions, indices);
}

function capSurface(width, depth, inset, radius, height, grade, iso = false, dish = 0, bottom = false) {
  const points = contour(width, depth, inset, radius, iso);
  const positions = [], indices = [], uv = [];
  const halfWidth = width / 2 - inset, halfDepth = depth / 2 - inset;
  const add = (x, z) => {
    positions.push(x, height + grade(x, z) - dish * (1 - Math.min(1, (x / halfWidth) ** 2)), z);
    uv.push(0.5 + x / (2 * halfWidth), 0.5 - z / (2 * halfDepth));
  };
  if (dish && !iso) {
    const levels = [1, 0.74, 0.48, 0.22, 0.045];
    const count = points.length;
    levels.forEach((scale, level) => {
      const previous = (level - 1) * count, current = level * count;
      points.forEach(([x, z], i) => {
        add(x * scale, z * scale);
        if (!level) return;
        const next = (i + 1) % count;
        indices.push(previous + i, current + i, current + next, previous + i, current + next, previous + next);
      });
    });
    add(0, 0);
    const inner = (levels.length - 1) * count;
    for (let i = 0; i < count; i++) indices.push(inner + i, levels.length * count, inner + (i + 1) % count);
  } else {
    points.forEach(([x, z]) => add(x, z));
    const loop = points.map(([x, z]) => new THREE.Vector2(x, z));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(loop, [])) indices.push(a, bottom ? b : c, bottom ? c : b);
  }
  return geometry(positions, indices, uv);
}

function mesh(shape, material, parent, shadow = true) {
  const object = new THREE.Mesh(shape, material);
  object.castShadow = shadow;
  object.receiveShadow = shadow;
  parent.add(object);
  return object;
}

function legendTexture(key, width, depth) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * 570);
  canvas.height = Math.ceil(depth * 570);
  const context = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const { l, secondary, tertiary, iso } = key;
  const cell = Math.min(h, Math.ceil(UNIT * 570));
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#fff';
  const paint = (value, size, x, z, max = cell * 0.88) => {
    context.font = `600 ${Math.round(size * cell)}px "Segoe UI", Arial, sans-serif`;
    context.fillText(value, x * w, z * h, max);
  };
  if (l) {
    const size = l.length === 1 ? 0.43 : l.length === 2 ? 0.34 : 0.25;
    paint(l, size, iso ? 0.62 : 0.5, iso ? 0.63 : secondary ? 0.62 : 0.47, w * 0.83);
    if (secondary) paint(secondary, 0.24, 0.29, 0.27);
    if (tertiary) paint(tertiary, 0.21, 0.78, secondary ? 0.79 : 0.68);
  } else if (key.c === 57) {
    context.strokeStyle = '#fff';
    context.lineWidth = cell * 0.025;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(w * 0.45, h * 0.47);
    context.lineTo(w * 0.55, h * 0.47);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function buildKeyboard(keys, { compact = false } = {}) {
  const group = new THREE.Group(), controls = new Map(), materials = [];
  const width = (compact ? 16.35 : Math.max(...keys.map(({ x, w }) => x + w))) * UNIT;
  const depth = Math.max(...keys.map(({ y, h }) => y + h)) * UNIT;
  const caseWidth = width + 0.24, caseDepth = depth + 0.21;
  const deckHeight = 0.235;
  const rake = (_x, z) => (caseDepth / 2 - z) * 0.032;
  const lip = new THREE.MeshStandardMaterial({ roughness: 0.44 });
  const lower = new THREE.MeshStandardMaterial({ roughness: 0.50 });
  const tray = new THREE.MeshStandardMaterial({ roughness: 0.70 });
  const seam = new THREE.MeshStandardMaterial({ roughness: 0.60 });
  // Thick bottom and beveled top assembly, split by a narrow seam.
  mesh(casing(caseWidth, caseDepth, [[0.018, 0.087, 0.098], [0.046, 0.054, 0.127], [0.105, 0.030, 0.131],
    [0.116, 0.024, 0.135]], rake), lower, group);
  mesh(capSurface(caseWidth, caseDepth, 0.087, 0.098, 0.018, rake, false, 0, true), lower, group);
  mesh(casing(caseWidth, caseDepth, [[0.116, 0.024, 0.135], [0.121, 0.024, 0.135]], rake), seam, group);
  mesh(casing(caseWidth, caseDepth, [[0.121, 0.022, 0.136], [0.179, 0.008, 0.144], [0.213, 0.003, 0.146],
    [deckHeight, 0.018, 0.135]], rake), lip, group);
  mesh(capSurface(caseWidth, caseDepth, 0.018, 0.135, deckHeight, rake), lip, group);
  const plate = mesh(capSurface(width + 0.051, depth + 0.043, 0.003, 0.059, deckHeight + 0.0009, rake), tray, group, false);
  plate.receiveShadow = true;
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const foot = mesh(new THREE.BoxGeometry(0.38, 0.037, 0.20), seam, group);
      foot.position.set(x * (caseWidth / 2 - 0.43), 0.019, z * (caseDepth / 2 - 0.28));
    }
  }

  for (const key of keys) {
    const keyWidth = key.w * UNIT - KEY_GAP, keyDepth = key.h * UNIT - KEY_GAP;
    const x = (key.x + key.w / 2) * UNIT - width / 2, z = (key.y + key.h / 2) * UNIT - depth / 2;
    const cap = new THREE.Group();
    cap.position.set(x, deckHeight + rake(x, z) + 0.025, z);
    group.add(cap);
    // Long keycaps stay low and broad, while the other rows rise toward the rear.
    const height = (key.c === 57 ? 0.158 : 0.171) + Math.max(0, 1 - key.y / 5.5) * 0.018;
    const topInset = key.c === 57 ? 0.024 : 0.042;
    const pitch = (_x, localZ) => -localZ * (0.039 + Math.max(0, 1 - key.y / 4.5) * 0.062);
    const profile = [[0, 0.007, 0.043], [0.013, 0.000, 0.050], [height * 0.24, 0.004, 0.052],
      [height * 0.70, topInset * 0.43, 0.053], [height * 0.91, topInset * 0.70, 0.051], [height, topInset, 0.045]];
    const shell = new THREE.MeshStandardMaterial({ roughness: 0.43 });
    const dish = key.iso ? 0 : key.c === 57 ? 0.002 : 0.008;
    const halfTop = keyWidth / 2 - topInset;
    const grade = (localX, localZ, level) => {
      const taper = Math.max(0, (level - 1) / (profile.length - 2));
      const dip = dish * (1 - Math.min(1, (localX / halfTop) ** 2));
      return (pitch(localX, localZ) - dip) * taper;
    };
    mesh(casing(keyWidth, keyDepth, profile, grade, key.iso), shell, cap);
    const face = capSurface(keyWidth, keyDepth, topInset, 0.045, height, pitch, key.iso, dish);
    mesh(face, shell, cap);
    const legend = new THREE.MeshBasicMaterial({
      map: legendTexture(key, keyWidth - 2 * topInset, keyDepth - 2 * topInset),
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
    });
    // The shape of the label surface follows the dish of the keytop.
    const printed = mesh(face, legend, cap, false);
    printed.position.y = 0.001;
    printed.raycast = () => {};
    materials.push({ shell, legend, accent: ACCENT_KEYS.has(key.c) });
    controls.set(key.c, { object: cap, axis: new THREE.Vector3(0, -1, 0), travel: 0.046 });
  }

  const mix = (base, tint, strength) => new THREE.Color(base).lerp(new THREE.Color(tint), strength);
  function colors({ accent = '#339ad8', shell = '#f7f4ec', shellDark = '#97979d', dark = '#252e37',
    bright = '#ffffff', ink = '#153e51', custom = false } = {}) {
    const neutral = mix('#e5e0d5', shell, 0.54);
    lip.color.copy(mix(neutral, shell, custom ? 0.72 : 0));
    lower.color.copy(mix('#ccc7ba', shellDark, custom ? 0.72 : 0.22));
    tray.color.copy(mix('#9d9e9b', dark, custom ? 0.62 : 0.24));
    seam.color.copy(mix('#242b32', shellDark, custom ? 0.54 : 0.16));
    const modifiers = mix('#1696cf', accent, custom ? 0.95 : 0.26);
    const normal = mix('#fbf9ef', shell, custom ? 0.79 : 0.44);
    const typed = mix('#075374', ink, custom ? 0.50 : 0.13);
    const modifierInk = modifiers.r * 0.2126 + modifiers.g * 0.7152 + modifiers.b * 0.0722 > 0.39
      ? new THREE.Color('#142330') : mix('#effaff', bright, 0.33);
    for (const part of materials) {
      part.shell.color.copy(part.accent ? modifiers : normal);
      part.legend.color.copy(part.accent ? modifierInk : typed);
    }
  }
  colors();
  return { group, controls, colors };
}
