import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ensureFonts } from './canvasTextures';
import { buildHall } from './hall';
import { computeStops, HALL, nearestStop, planHall, poseAt, viewFor, type View } from './plan';
import { TextureStream } from './textureStream';
import type { RoomEngine, RoomInput, RoomState, RoomStop } from './types';

const MAX_SPEED = 38; // m/s while gliding
const JUMP_FADE = 26; // longer jumps fade through black instead of a dizzying rush
const DRAG_GAIN_TOUCH = 0.012; // metres per pixel
const DRAG_GAIN_MOUSE = 0.008;
const WHEEL_GAIN = 0.006;

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export async function createRoom(canvas: HTMLCanvasElement, input: RoomInput): Promise<RoomEngine> {
  await ensureFonts();

  const mobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.22;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 80);
  camera.rotation.order = 'YXZ';

  const stream = new TextureStream({
    src: input.src,
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    ahead: mobile ? 20 : 26,
    behind: 6,
    near: mobile ? 3.6 : 7,
    concurrency: mobile ? 3 : 4,
  });

  const plan = planHall(input.photos, input.chapters.length);
  const size = () => {
    const r = canvas.parentElement?.getBoundingClientRect();
    return { w: Math.max(1, Math.round(r?.width ?? window.innerWidth)), h: Math.max(1, Math.round(r?.height ?? window.innerHeight)) };
  };
  const initial = size();
  const hall = buildHall(scene, plan, input, stream, {
    reflect: !mobile,
    reflectRes: [Math.round(initial.w * 0.5), Math.round(initial.h * 0.5)],
    mobile,
  });

  let view: View = viewFor(initial.w / initial.h);
  let stops: RoomStop[] = computeStops(plan, view);
  let s = stops[0].d - 2.5; // start a few steps back and glide in
  let target = stops[0].d;
  let paused = false;
  let disposed = false;
  let raf = 0;
  let lastState = '';
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  const clampD = (d: number) => Math.min(stops[stops.length - 1].d, Math.max(stops[0].d, d));

  const resize = () => {
    const { w, h } = size();
    renderer.setSize(w, h, false);
    const next = viewFor(w / h);
    camera.aspect = w / h;
    camera.fov = next.vfov;
    camera.updateProjectionMatrix();
    const atStop = nearestStop(stops, target);
    view = next;
    hall.applyView(view);
    stops = computeStops(plan, view);
    target = stops[Math.min(atStop, stops.length - 1)].d;
    s = clampD(s);
  };
  resize();
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);

  // ---- Movement -----------------------------------------------------------------------------
  let fading = false;
  const glideTo = (d: number) => {
    const goal = clampD(d);
    if (Math.abs(goal - s) < JUMP_FADE || fading) {
      target = goal;
      return;
    }
    fading = true;
    canvas.style.transition = 'opacity 260ms ease';
    canvas.style.opacity = '0';
    window.setTimeout(() => {
      if (disposed) return;
      s = clampD(goal - Math.sign(goal - s) * 3.5);
      target = goal;
      canvas.style.opacity = '1';
      fading = false;
    }, 280);
  };
  const goToStop = (i: number) => glideTo(stops[Math.max(0, Math.min(stops.length - 1, i))].d);
  const step = (dir: 1 | -1) => goToStop(nearestStop(stops, target) + dir);
  const goToChapter = (ci: number) => {
    const i = stops.findIndex((st) => st.kind === 'gate' && st.chapterIndex === ci);
    if (i >= 0) goToStop(i);
  };
  const goToPhoto = (pi: number, instant = false) => {
    const i = stops.findIndex((st) => st.photoIndex === pi);
    if (i < 0) return;
    if (instant) {
      s = stops[i].d;
      target = stops[i].d;
    } else goToStop(i);
  };

  /** After a gesture: settle on the nearest stop, but always move at least one stop if the guest clearly swiped. */
  const settle = (from: number, projected: number) => {
    const start = nearestStop(stops, from);
    let i = nearestStop(stops, projected);
    const moved = projected - stops[start].d;
    if (i === start && Math.abs(moved) > 0.3) i = start + Math.sign(moved);
    goToStop(i);
  };

  // ---- Input --------------------------------------------------------------------------------
  let gestureFrom: number | null = null;
  let wheelTimer = 0;
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (paused) return;
    input.onInteract();
    const dy = (e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY) + (e.deltaMode === 1 ? e.deltaX * 32 : e.deltaX) * 0.6;
    if (gestureFrom === null) gestureFrom = target;
    target = clampD(target + dy * WHEEL_GAIN);
    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => {
      settle(gestureFrom ?? target, target);
      gestureFrom = null;
    }, 170);
  };

  let drag: { id: number; x: number; y: number; t: number; from: number; lastY: number; lastT: number; vel: number; gain: number; moved: number } | null = null;
  const onDown = (e: PointerEvent) => {
    if (paused || drag) return;
    canvas.setPointerCapture(e.pointerId);
    const gain = e.pointerType === 'mouse' ? DRAG_GAIN_MOUSE : DRAG_GAIN_TOUCH;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), from: target, lastY: 0, lastT: performance.now(), vel: 0, gain, moved: 0 };
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = drag.x - e.clientX;
    const dy = drag.y - e.clientY;
    const along = dy + dx * 0.7;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved > 6) input.onInteract();
    target = clampD(drag.from + along * drag.gain);
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastT);
    drag.vel = 0.8 * (((along - drag.lastY) * drag.gain) / dt) * 1000 + 0.2 * drag.vel;
    drag.lastY = along;
    drag.lastT = now;
  };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hitAt = (clientX: number, clientY: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(hall.hitTargets, false)[0];
    return hit && hit.distance < 14 ? (hit.object.userData.photoIndex as number) : null;
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    const quick = performance.now() - d.t < 450;
    if (d.moved < 8 && quick) {
      const pi = hitAt(e.clientX, e.clientY);
      if (pi === null) return;
      input.onInteract();
      const i = stops.findIndex((st) => st.photoIndex === pi);
      if (i >= 0 && Math.abs(stops[i].d - s) < 0.6) input.onOpenPhoto(pi);
      else goToStop(i);
      return;
    }
    const recent = performance.now() - d.lastT < 80 ? d.vel : 0;
    settle(d.from, target + recent * 0.28);
  };
  let hoverFrame = 0;
  const onHover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || drag || hoverFrame) return;
    hoverFrame = requestAnimationFrame(() => {
      hoverFrame = 0;
      canvas.style.cursor = hitAt(e.clientX, e.clientY) === null ? 'grab' : 'pointer';
    });
  };
  const onKey = (e: KeyboardEvent) => {
    if (paused) return;
    // Let focused buttons and links handle their own keys.
    if (e.target instanceof Element && e.target.closest('button, a, input, textarea, select')) return;
    const next = ['ArrowDown', 'ArrowRight', 'PageDown', ' '];
    const prev = ['ArrowUp', 'ArrowLeft', 'PageUp'];
    if (next.includes(e.key)) step(1);
    else if (prev.includes(e.key)) step(-1);
    else if (e.key === 'Home') goToStop(0);
    else if (e.key === 'End') goToStop(stops.length - 1);
    else if (e.key === 'Enter') {
      const st = stops[nearestStop(stops, s)];
      if (st.photoIndex !== null) input.onOpenPhoto(st.photoIndex);
      return;
    } else return;
    e.preventDefault();
    input.onInteract();
  };

  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onHover);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey);
  const onContextLost = (e: Event) => {
    e.preventDefault();
    input.onState({ stop: -1, kind: 'entrance', chapterIndex: 0, photoIndex: null, progress: 0, settled: false });
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  // ---- Loop ---------------------------------------------------------------------------------
  const clock = new THREE.Clock();
  let time = 0;
  const emit = () => {
    const i = nearestStop(stops, s);
    const st = stops[i];
    const state: RoomState = {
      stop: i,
      kind: st.kind,
      chapterIndex: st.chapterIndex,
      photoIndex: st.photoIndex,
      progress: (s - stops[0].d) / Math.max(1, stops[stops.length - 1].d - stops[0].d),
      settled: Math.abs(st.d - s) < 0.25 && Math.abs(target - s) < 0.05,
    };
    const key = `${state.stop}|${state.settled}|${state.progress.toFixed(3)}`;
    if (key !== lastState) {
      lastState = key;
      input.onState(state);
    }
  };

  const tick = () => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (paused || document.hidden) return;
    time += dt;

    const diff = target - s;
    const stepD = diff * (1 - Math.exp(-dt * 4.2));
    const cap = MAX_SPEED * dt;
    s += Math.max(-cap, Math.min(cap, stepD));
    if (Math.abs(target - s) < 0.0005) s = target;

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const pose = poseAt(stops, s);
    camera.position.set(pose.x, HALL.EYE + Math.sin(time * 0.8) * 0.008, -s);
    camera.rotation.set(pose.pitch - pointer.y * 0.025, pose.yaw - pointer.x * 0.05, 0);

    hall.update(time, s, pose.x);
    stream.update(s);
    renderer.render(scene, camera);
    emit();
  };
  raf = requestAnimationFrame(tick);

  return {
    goToStop,
    goToChapter,
    goToPhoto,
    step,
    setPaused: (p) => {
      paused = p;
      if (!p) clock.getDelta();
    },
    chapterMarks: () => {
      const first = stops[0].d;
      const span = Math.max(1, stops[stops.length - 1].d - first);
      return stops.filter((st) => st.kind === 'gate').map((st) => (st.d - first) / span);
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(hoverFrame);
      window.clearTimeout(wheelTimer);
      ro.disconnect();
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onHover);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      stream.dispose();
      hall.dispose();
      envTex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
