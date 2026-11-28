import * as THREE from './vendor/three.module.js';
import { h, icon } from './widgets.js';
import { t } from './i18n.js';
import { stickVector } from './controller.js';
import { DEVICE_COLORS } from './theme.js';

const VIEWS = {
  keyboard: { yaw: -4, tilt: 29, editorTilt: 43 },
  mouse: { yaw: 42, tilt: 34, editorTilt: 38 },
  controller: { yaw: 5, tilt: 29, editorTilt: 36 },
};
const CONTROLLER_VIEWS = { front: [5, 29], shoulders: [165, 61], rear: [180, 23], side: [54, 24] };
const rad = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;
const DOWN = new THREE.Vector3(0, -1, 0);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mounted = new Set();
const OFFSCREEN_DELAY = 900;
let windowVisible = !document.hidden;

export function setStageWindowVisible(visible) {
  if (visible === windowVisible) return;
  windowVisible = visible;
  for (const stage of mounted) stage.updateActivity();
}

if (!window.desktop) {
  document.addEventListener('visibilitychange', () => setStageWindowVisible(!document.hidden));
}

const ease = (from, to, elapsed, duration) => reducedMotion.matches || document.documentElement.hasAttribute('data-reduce-motion') || Math.abs(from - to) < .0008
  ? to : THREE.MathUtils.lerp(from, to, 1 - Math.exp(-elapsed / duration));

function themeColors() {
  const element = document.documentElement;
  const css = getComputedStyle(element);
  const accent = css.getPropertyValue('--palette').trim() || '#6366f1';
  const pigment = new THREE.Color(accent);
  const strong = element.dataset.palette === 'custom';
  const mix = (base, amount) => '#' + new THREE.Color(base).lerp(pigment, amount).getHexString();
  return {
    accent, custom: strong, isDark: element.dataset.mode === 'dark',
    devices: Object.fromEntries(DEVICE_COLORS.map((id) => [id, css.getPropertyValue('--device-' + id).trim()])),
    shell: mix('#eee9df', strong ? 0.66 : 0.045),
    shellDark: mix('#625966', strong ? 0.72 : 0.15),
    dark: mix('#171b25', strong ? 0.68 : 0.07),
    bright: mix('#faf8f1', strong ? 0.30 : 0.025),
    ink: mix('#24384c', strong ? 0.48 : 0.05),
  };
}
document.addEventListener('clickwave-theme', () => { for (const stage of mounted) stage.recolor(); });

const materialsOf = (object) => Array.isArray(object.material) ? object.material : [object.material];
function dispose(model) {
  if (!model) return;
  const materials = new Set(model.sources || []), geometry = new Set(), textures = new Set();
  model.group.traverse((object) => {
    if (object.geometry && (!model.sharedGeometry || object.userData.sceneOwnGeometry)) geometry.add(object.geometry);
    materialsOf(object).forEach((material) => { if (material) materials.add(material); });
  });
  for (const material of materials) {
    if (!model.sharedTextures) Object.values(material).forEach((value) => { if (value?.isTexture) textures.add(value); });
    material.dispose();
  }
  geometry.forEach((item) => item.dispose());
  textures.forEach((item) => item.dispose());
  model.release?.();
}

function prepareModel(raw) {
  const nodes = new WeakMap(), meshes = [];
  const sources = new Set();
  const controls = new Map();
  for (const [key, descriptor] of raw.controls) {
    const object = descriptor.object;
    const id = String(key);
    nodes.set(object, id);
    controls.set(id, { ...descriptor, position: object.position.clone(), motion: 0, pairs: new Map() });
  }
  raw.group.traverse((mesh) => {
    if (!mesh.isMesh) return;
    if (!mesh.material.transparent) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    if (!mesh.userData.sceneNoPick) meshes.push(mesh);
    let node = mesh;
    while (node && !nodes.has(node)) node = node.parent;
    if (!node || mesh.userData.sceneNoTint) return;
    const part = controls.get(nodes.get(node));
    const list = materialsOf(mesh).map((material) => {
      if (!material?.emissive || material.userData.sceneNoTint) return material;
      if (!part.pairs.has(material)) part.pairs.set(material, material.clone());
      sources.add(material);
      return part.pairs.get(material);
    });
    mesh.material = Array.isArray(mesh.material) ? list : list[0];
  });
  return { ...raw, nodes, controls, meshes, sources, motionGroups: raw.motionGroups || [] };
}

export function threeStage({ kind, interactive, onPick, fallback, initialCamera }) {
  const view = VIEWS[kind];
  const surface = h('div', { class: 'three-surface' });
  let canvas = h('canvas', { tabindex: 0, width: 1, height: 1 });
  const reset = h('button', { type: 'button', class: 'three-reset icon-btn sm' }, icon('reset'));
  const hint = h('span', { class: 'three-hint' });
  const choices = h('div', { class: 'three-access' });
  const stage = h('div', { class: 'three-stage' }, surface, choices);
  const el = h('div', { class: 'three-device ' + kind + '-device', 'data-render': 'pending', 'data-model-ready': 'false' }, stage, fallback);
  surface.append(canvas, hint, reset);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33);
  const hemi = new THREE.HemisphereLight('#fff9ee', '#7d8da9', 1.50);
  const keyLight = new THREE.DirectionalLight('#fff5e7', 2.90);
  const fill = new THREE.DirectionalLight('#d9e9ff', 1.10);
  const rim = new THREE.DirectionalLight('#daeaff', 1.62);
  keyLight.position.set(-3.7, 8, 4.7);
  fill.position.set(5, 4, 2);
  rim.position.set(1, 4, -5);
  if (kind === 'controller') {
    keyLight.intensity = 2.55;
    fill.intensity = 1.45;
    keyLight.position.set(-3.8, 7, 5.3);
  }
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(768, 768);
  keyLight.shadow.normalBias = .017;
  keyLight.shadow.bias = -.0006;
  keyLight.shadow.radius = 2.6;
  scene.add(hemi, keyLight, fill, rim, keyLight.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), new THREE.ShadowMaterial({ opacity: .40, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const ray = new THREE.Raycaster(), point = new THREE.Vector2();
  const pressed = new Set();
  const pressUntil = new Map();
  let axes;
  let selected = new Set(), marks = {}, hover = null, focused = null;
  let renderer, model, factory, modelId, choiceText = new Map(), choiceIds = new Map();
  let loading = false, modelGeneration = 0;
  let lost = false, unavailable = false, frame = 0, lastPaint = 0;
  let releaseTimer;
  let onScreen = false, measuredWidth = 0, measuredHeight = 0;
  let cameraDirty = true, poseDirty = true, poseMoving = false, shadowsDirty = true;
  let palette = themeColors(), accent = new THREE.Color(palette.accent);
  const center = new THREE.Vector3(), size = new THREE.Vector3(), corners = [];
  const away = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const [startYaw, startTilt] = CONTROLLER_VIEWS[initialCamera] || [view.yaw, interactive ? view.editorTilt : view.tilt];
  const origin = { yaw: startYaw, tilt: startTilt };
  let yaw = origin.yaw, tilt = origin.tilt, zoom = 1, width = 0, height = 0;
  let pointer, names = '', zoomDelta = 0;

  const active = () => windowVisible && onScreen && el.isConnected;

  function schedule() {
    if (!frame && !lost && !unavailable && active()) frame = requestAnimationFrame(draw);
  }

  function invalidateCamera() { cameraDirty = true; schedule(); }
  function invalidatePose() { poseDirty = true; schedule(); }

  function labels(deviceName) {
    canvas.setAttribute('aria-label', t('three.orbit', { device: deviceName }));
    canvas.title = t('three.drag');
    hint.textContent = canvas.title;
    reset.title = t('three.reset');
    reset.setAttribute('aria-label', reset.title);
  }

  function setChoices(entries) {
    choiceText = new Map(entries.map(([id, value]) => [String(id), value]));
    choiceIds = new Map(entries.map(([id]) => [String(id), id]));
    if (!interactive) return;
    const signature = JSON.stringify(entries);
    if (signature === names) return;
    names = signature;
    choices.replaceChildren(...entries.map(([id, text]) => h('button', {
      type: 'button', 'data-control': id,
      onfocus: () => { focused = String(id); invalidatePose(); },
      onblur: () => { focused = null; invalidatePose(); },
      onclick: (event) => onPick?.(id, event),
    }, text)));
  }

  function recolor() {
    palette = themeColors();
    accent.set(palette.accent);
    if (model) {
      model.colors?.(palette);
      model.controls.forEach(({ pairs }) => { pairs.forEach((material, base) => material.copy(base)); });
    }
    invalidatePose();
  }
  function removeModel() {
    modelGeneration++;
    loading = false;
    el.dataset.modelReady = 'false';
    if (!model) return;
    scene.remove(model.group);
    dispose(model);
    model = null;
  }

  function releaseView() {
    removeModel();
    if (!renderer) return;
    keyLight.shadow.dispose();
    keyLight.shadow.map = keyLight.shadow.mapPass = null;
    ground.geometry.dispose();
    ground.material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer = null;
    lost = false;
    width = height = 0;
    pointer = null;
    hover = null;
    const oldCanvas = canvas;
    canvas = h('canvas', { tabindex: 0, width: 1, height: 1,
      'aria-label': oldCanvas.getAttribute('aria-label'), title: hint.textContent });
    bindCanvas(canvas);
    oldCanvas.replaceWith(canvas);
    if (!unavailable) el.dataset.render = 'pending';
  }

  function updateActivity() {
    clearTimeout(releaseTimer);
    if (active()) {
      if (renderer && !model && !unavailable && !lost) rebuild();
      invalidateCamera();
      return;
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastPaint = 0;
    if (!renderer && !loading) return;
    if (!windowVisible) releaseView();
    else releaseTimer = setTimeout(releaseView, OFFSCREEN_DELAY);
  }
  mounted.add({ recolor, updateActivity });

  function fitModel() {
    scene.add(model.group);
    const box = new THREE.Box3().setFromObject(model.group);
    box.getCenter(center);
    box.getSize(size);
    corners.length = 0;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z])
      corners.push(new THREE.Vector3(x, y, z).sub(center));
    ground.position.set(center.x, box.min.y - .025, center.z);
    keyLight.target.position.copy(center);
    const radius = Math.max(size.x, size.z) * .74;
    Object.assign(keyLight.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: .4, far: 24 });
    keyLight.shadow.camera.updateProjectionMatrix();
    shadowsDirty = true;
    cameraDirty = true;
    recolor();
  }

  function rebuild() {
    if (!factory || loading || !active()) return;
    const generation = modelGeneration;
    let result;
    try { result = factory(); }
    catch (error) {
      unavailable = true; el.dataset.render = 'fallback';
      console.error('3D model:', error);
      return;
    }
    const install = (raw) => {
      if (generation !== modelGeneration) { dispose(raw); return; }
      loading = false;
      if (!el.isConnected) { dispose(raw); return; }
      model = prepareModel(raw);
      el.dataset.modelReady = 'true';
      fitModel();
      schedule();
    };
    if (result && typeof result.then === 'function') {
      loading = true;
      result.then(install).catch((error) => {
        if (generation !== modelGeneration) return;
        loading = false; unavailable = true; el.dataset.modelReady = 'false'; el.dataset.render = 'fallback';
        console.error('3D model:', error);
      });
    } else install(result);
  }

  function orbit() {
    const pitch = rad(tilt), azimuth = rad(yaw);
    away.set(Math.sin(azimuth) * Math.cos(pitch), Math.sin(pitch), Math.cos(azimuth) * Math.cos(pitch));
    right.set(away.z, 0, -away.x).normalize();
    up.crossVectors(away, right);
    const vertical = Math.tan(rad(camera.fov / 2));
    const horizontal = vertical * width / height;
    const framing = kind === 'keyboard' ? .91 : .90;
    let distance = 1;
    for (const corner of corners) {
      const edge = Math.max(Math.abs(corner.dot(right)) / horizontal, Math.abs(corner.dot(up)) / vertical);
      distance = Math.max(distance, corner.dot(away) + edge / framing);
    }
    camera.aspect = width / height;
    camera.position.copy(center).addScaledVector(away, distance / zoom);
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    reset.hidden = yaw === origin.yaw && tilt === origin.tilt && Math.abs(zoom - 1) < .001;
  }

  function draw(now) {
    frame = 0;
    const w = measuredWidth, hgt = measuredHeight;
    if (!factory || !active() || !w || !hgt) { lastPaint = 0; return; }
    if (!renderer) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'default' });
      } catch (error) {
        unavailable = true;
        el.dataset.render = 'fallback';
        console.warn('WebGL:', error.message);
        return;
      }
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
      el.dataset.render = '3d';
    }
    if (!model) {
      rebuild();
      if (!model) { lastPaint = 0; return; }
    }
    if (w !== width || hgt !== height) {
      width = w; height = hgt;
      renderer.setSize(width, height, false);
      cameraDirty = true;
    }
    if (zoomDelta) {
      const next = clamp(zoom * Math.exp(-zoomDelta * .001), .62, 2.8);
      cameraDirty ||= next !== zoom;
      zoom = next;
      zoomDelta = 0;
    }
    if (!cameraDirty && !poseDirty && !poseMoving && !shadowsDirty) return;
    if (cameraDirty) { orbit(); cameraDirty = false; }
    if (poseDirty || poseMoving) {
      poseDirty = false;
      poseMoving = updatePose(now);
    }
    if (shadowsDirty) {
      renderer.shadowMap.needsUpdate = true;
      shadowsDirty = false;
    }
    renderer.render(scene, camera);
    if (poseMoving) schedule(); else lastPaint = 0;
  }

  function updatePose(now) {
    const elapsed = lastPaint ? clamp(now - lastPaint, 1, 40) : 16;
    lastPaint = now;
    let moving = false;
    for (const [id, until] of pressUntil) {
      if (until <= now) pressUntil.delete(id);
      else if (!pressed.has(id)) moving = true;
    }
    const isPressed = (id) => pressed.has(id) || pressUntil.has(id);
    const trigger = (id) => clamp(axes?.[id] ?? Number(isPressed(id)), 0, 1);
    const leftStick = stickVector(axes, 'left'), rightStick = stickVector(axes, 'right');
    for (const [id, part] of model.controls) {
      const down = isPressed(id);
      const strength = id.endsWith('Trigger') ? trigger(id) : Number(down);
      const target = (part.travel ?? .044) * strength;
      const previous = part.motion;
      part.motion = ease(previous, target, elapsed, 23);
      moving ||= part.motion !== target;
      if (part.motion !== previous) {
        part.object.position.copy(part.position).addScaledVector(part.axis || DOWN, part.motion);
        shadowsDirty = true;
      }

      const level = down ? .70 : selected.has(id) || focused === id ? .34 : hover === id ? .19 : marks[id]?.t === 'none' ? 0 : marks[id] ? .11 : 0;
      part.pairs.forEach((material, original) => {
        material.emissive.copy(original.emissive);
        material.emissiveIntensity = original.emissiveIntensity;
        if (level) { material.emissive.copy(accent); material.emissiveIntensity = level; }
        if (material.color) {
          material.color.copy(original.color);
          if (level) material.color.lerp(accent, down ? .37 : .15);
          if (marks[id]?.t === 'none' && !down) material.color.multiplyScalar(.57);
        }
      });
      part.glows?.forEach((glow) => {
        glow.visible = level > 0 && !(kind === 'controller' && down && part.physical && !part.showPressGlow);
        if (glow.material?.color) glow.material.color.copy(accent);
        if (glow.material?.emissive) glow.material.emissive.copy(accent);
        if (glow.material?.emissiveIntensity !== undefined) glow.material.emissiveIntensity = down ? .55 : .26;
      });
    }
    let geometryChanged = false;
    for (const group of model.motionGroups) {
      const strength = group.trigger ? trigger(group.trigger) : Number(group.keys.some(isPressed));
      const target = group.travel * strength;
      const previous = group.motion;
      const previousX = group.tiltX ?? 0, previousY = group.tiltY ?? 0;
      group.motion = ease(previous, target, elapsed, target > previous ? 12 : 24);
      moving ||= group.motion !== target;
      let targetX = (group.hinge ?? 0) * strength, targetY = 0;
      if (group.stickSide || group.rocker) {
        const prefix = group.rocker ? 'dpad' : group.stickSide + 'Stick';
        const analog = group.rocker ? null : group.stickSide === 'left' ? leftStick : rightStick;
        const x = analog?.[0] ?? Number(isPressed(prefix + 'Right')) - Number(isPressed(prefix + 'Left'));
        const y = analog?.[1] ?? Number(isPressed(prefix + 'Down')) - Number(isPressed(prefix + 'Up'));
        const angle = group.rocker ? .23 : .47;
        targetX = y * angle;
        targetY = x * angle;
      }
      group.tiltX = ease(previousX, targetX, elapsed, 19);
      group.tiltY = ease(previousY, targetY, elapsed, 19);
      moving ||= group.tiltX !== targetX || group.tiltY !== targetY;
      const moved = group.motion !== previous || group.tiltX !== previousX || group.tiltY !== previousY;
      if (!moved) continue;
      shadowsDirty = true;
      if (group.object) {
        group.object.position.copy(group.position).addScaledVector(group.axis, group.motion);
        group.object.rotation.set(group.tiltX, group.tiltY, 0);
      } else geometryChanged = true;
    }
    if (geometryChanged) model.deform();
    if (model.pose) {
      model.pose(pressed, { left: leftStick, right: rightStick });
      shadowsDirty = true;
    }
    return moving;
  }

  function pick(event) {
    if (!model || !width) return null;
    const area = canvas.getBoundingClientRect();
    point.set((event.clientX - area.left) / area.width * 2 - 1, 1 - (event.clientY - area.top) / area.height * 2);
    ray.setFromCamera(point, camera);
    const hits = ray.intersectObjects(model.meshes, false);
    for (const hit of hits) {
      for (let node = hit.object; node; node = node.parent) {
        if (model.nodes.has(node)) return model.nodes.get(node);
      }
      if (materialsOf(hit.object).every((material) => material && !material.transparent)) return null;
    }
    return null;
  }

  const resetOrbit = () => { yaw = origin.yaw; tilt = origin.tilt; zoom = 1; zoomDelta = 0; invalidateCamera(); };
  reset.addEventListener('click', resetOrbit);

  function bindCanvas(target) {
    target.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      target.focus({ preventScroll: true });
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, tilt, dragged: false };
      target.setPointerCapture(event.pointerId);
    });
    target.addEventListener('pointermove', (event) => {
      if (pointer?.id === event.pointerId) {
        const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
        if (!pointer.dragged && Math.hypot(dx, dy) < 5) return;
        pointer.dragged = true;
        yaw = pointer.yaw - dx * .47;
        tilt = clamp(pointer.tilt + dy * .35, 12, 85);
        target.classList.add('orbiting');
        if (hover !== null) { hover = null; invalidatePose(); }
        invalidateCamera();
      } else if (interactive) {
        const id = pick(event);
        if (hover !== id) { hover = id; target.title = choiceText.get(id) || t('three.drag'); invalidatePose(); }
      }
    });
    function end(event, canceled) {
      if (pointer?.id !== event.pointerId) return;
      if (interactive && !pointer.dragged && !canceled) {
        const id = pick(event);
        if (id !== null && choiceIds.has(id)) onPick?.(choiceIds.get(id), event);
      }
      pointer = null;
      target.classList.remove('orbiting');
    }
    target.addEventListener('pointerup', (event) => end(event, false));
    target.addEventListener('pointercancel', (event) => end(event, true));
    target.addEventListener('lostpointercapture', (event) => end(event, true));
    target.addEventListener('pointerleave', () => {
      if (hover !== null) { hover = null; target.title = t('three.drag'); invalidatePose(); }
    });
    function cameraWheel(event) {
      if (!event.deltaY) return;
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? measuredHeight : 1;
      event.preventDefault();
      event.stopPropagation();
      zoomDelta += event.deltaY * scale;
      schedule();
    }
    target.addEventListener('focus', () => target.addEventListener('wheel', cameraWheel, { passive: false }));
    target.addEventListener('blur', () => target.removeEventListener('wheel', cameraWheel));
    target.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: [-11, 0], ArrowRight: [11, 0], ArrowUp: [0, 7], ArrowDown: [0, -7] }[event.key];
      if (event.key === 'Home') { event.preventDefault(); resetOrbit(); return; }
      if (!step) return;
      event.preventDefault();
      yaw += step[0]; tilt = clamp(tilt + step[1], 12, 85); invalidateCamera();
    });
    target.addEventListener('webglcontextlost', (event) => {
      if (target !== canvas) return;
      event.preventDefault();
      lost = true;
      el.dataset.render = 'fallback';
    });
    target.addEventListener('webglcontextrestored', () => {
      if (target !== canvas) return;
      lost = false; el.dataset.render = '3d'; shadowsDirty = true; invalidateCamera();
    });
  }
  bindCanvas(canvas);
  new ResizeObserver(([entry]) => {
    measuredWidth = Math.round(entry.contentRect.width);
    measuredHeight = Math.round(entry.contentRect.height);
    schedule();
  }).observe(surface);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    updateActivity();
  }).observe(el);

  return {
    el, setChoices, labels,
    setModel(id, build) {
      if (id === modelId) return;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      pressUntil.clear();
      modelId = id; factory = build; unavailable = false;
      removeModel();
      el.dataset.model = String(id);
      // A previous renderer hides the stage while its replacement loads. Start
      // loading from the visible diagram without waiting on that stage's size.
      if (renderer && !lost) rebuild();
      invalidatePose();
    },
    press(id, value) {
      if (value) pressed.add(String(id)); else pressed.delete(String(id));
      invalidatePose();
    },
    held(ids) {
      if (kind === 'controller' && !reducedMotion.matches) {
        const until = performance.now() + 85;
        ids?.forEach((id) => { if (!pressed.has(String(id))) pressUntil.set(String(id), until); });
      }
      pressed.clear(); ids?.forEach((id) => pressed.add(String(id)));
      invalidatePose();
    },
    axes(values) { axes = values; invalidatePose(); },
    cameraView(name) {
      if (kind !== 'controller' || !CONTROLLER_VIEWS[name]) return;
      [yaw, tilt] = CONTROLLER_VIEWS[name];
      zoom = 1;
      zoomDelta = 0;
      invalidateCamera();
    },
    select(ids) { selected = new Set([...ids].map(String)); invalidatePose(); },
    mark(next) { marks = next || {}; invalidatePose(); },
    effect(callback) { if (model) { callback(model); shadowsDirty = true; schedule(); } },
  };
}
