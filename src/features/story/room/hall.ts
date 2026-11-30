import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  beamTexture,
  finaleTexture,
  floorTexture,
  gateTexture,
  glowTexture,
  grainTexture,
  innerShadowTexture,
  titleTexture,
} from './canvasTextures';
import { FINALE, FRAME, HALL, type HallPlan, type View } from './plan';
import type { TextureStream } from './textureStream';
import type { RoomInput } from './types';

const FOG = '#15110d';
const DEPTH = 0.04;

type Built = {
  hitTargets: THREE.Object3D[];
  applyView: (view: View) => void;
  update: (t: number, camD: number, camX: number) => void;
  dispose: () => void;
};

function frameGeometry(ow: number, oh: number, iw: number, ih: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-ow / 2, -oh / 2);
  shape.lineTo(ow / 2, -oh / 2);
  shape.lineTo(ow / 2, oh / 2);
  shape.lineTo(-ow / 2, oh / 2);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-iw / 2, -ih / 2);
  hole.lineTo(-iw / 2, ih / 2);
  hole.lineTo(iw / 2, ih / 2);
  hole.lineTo(iw / 2, -ih / 2);
  hole.closePath();
  shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 1,
  });
}

function lampGeometry() {
  const bar = new THREE.CylinderGeometry(0.018, 0.022, 1, 12);
  bar.rotateZ(Math.PI / 2);
  bar.translate(0, 0, 0.16);
  const armL = new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6);
  armL.rotateX(Math.PI / 2.6);
  armL.translate(-0.3, -0.03, 0.08);
  const armR = armL.clone();
  armR.translate(0.6, 0, 0);
  return mergeGeometries([bar, armL, armR]) ?? bar;
}

export function buildHall(
  scene: THREE.Scene,
  plan: HallPlan,
  input: RoomInput,
  stream: TextureStream,
  opts: { reflect: boolean; reflectRes: [number, number]; mobile: boolean },
): Built {
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };
  const length = plan.endD + 14;
  const zMid = -length / 2 + 8;

  scene.background = new THREE.Color(FOG);
  scene.fog = new THREE.Fog(FOG, 6, opts.mobile ? 26 : 32);

  // ---- Shell: floor, walls, ceiling -------------------------------------------------------
  const floorTex = keep(floorTexture());
  floorTex.repeat.set(2, length / 5);
  const floorMat = keep(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: '#b69c80',
      roughness: 0.38,
      metalness: 0.05,
      transparent: opts.reflect,
      opacity: opts.reflect ? 0.84 : 1,
      envMapIntensity: 0.5,
    }),
  );
  const floorGeo = keep(new THREE.PlaneGeometry(HALL.W, length));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.002, zMid);
  floor.renderOrder = 1;
  scene.add(floor);

  if (opts.reflect) {
    const mirror = new Reflector(keep(new THREE.PlaneGeometry(HALL.W, length)), {
      textureWidth: opts.reflectRes[0],
      textureHeight: opts.reflectRes[1],
      color: 0x8a8580,
      clipBias: 0.003,
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set(0, 0, zMid);
    scene.add(mirror);
    disposables.push({ dispose: () => mirror.dispose() });
  }

  const wallTex = keep(grainTexture('#7a6a58', 14));
  wallTex.repeat.set(length / 3, 2);
  const wallMat = keep(new THREE.MeshStandardMaterial({ map: wallTex, color: '#4a3d31', roughness: 0.95 }));
  const wainMat = keep(new THREE.MeshStandardMaterial({ color: '#1d1712', roughness: 0.55, metalness: 0.1 }));
  const goldMat = keep(new THREE.MeshStandardMaterial({ color: '#d4b06a', metalness: 1, roughness: 0.3 }));
  const wallGeo = keep(new THREE.PlaneGeometry(length, HALL.H));
  const wainGeo = keep(new THREE.BoxGeometry(length, 1.05, 0.05));
  const railGeo = keep(new THREE.BoxGeometry(length, 0.03, 0.07));
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.rotation.y = side * -Math.PI / 2;
    wall.position.set((side * HALL.W) / 2, HALL.H / 2, zMid);
    const wain = new THREE.Mesh(wainGeo, wainMat);
    wain.rotation.y = Math.PI / 2;
    wain.position.set(side * (HALL.W / 2 - 0.025), 0.525, zMid);
    const rail = new THREE.Mesh(railGeo, goldMat);
    rail.rotation.y = Math.PI / 2;
    rail.position.set(side * (HALL.W / 2 - 0.035), 1.06, zMid);
    scene.add(wall, wain, rail);
  }

  const ceilMat = keep(new THREE.MeshStandardMaterial({ color: '#0e0b08', roughness: 1 }));
  const ceiling = new THREE.Mesh(keep(new THREE.PlaneGeometry(HALL.W, length)), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, HALL.H, zMid);
  scene.add(ceiling);

  const downGeo = keep(new THREE.CircleGeometry(0.07, 16));
  downGeo.rotateX(Math.PI / 2);
  const downMat = keep(new THREE.MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false }));
  const lightsPerRow = Math.ceil(length / 4.5);
  const downs = new THREE.InstancedMesh(downGeo, downMat, lightsPerRow * 2);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < lightsPerRow; i += 1) {
    for (const [k, x] of [-2.2, 2.2].entries()) {
      m4.makeTranslation(x, HALL.H - 0.01, 6 - i * 4.5);
      downs.setMatrixAt(i * 2 + k, m4);
    }
  }
  scene.add(downs);

  // ---- Frames -----------------------------------------------------------------------------
  const geoCache = new Map<string, THREE.BufferGeometry>();
  const cached = (key: string, make: () => THREE.BufferGeometry) => {
    let g = geoCache.get(key);
    if (!g) {
      g = make();
      geoCache.set(key, g);
      keep(g);
    }
    return g;
  };
  const mouldMat = keep(new THREE.MeshStandardMaterial({ color: '#cfa85c', metalness: 1, roughness: 0.28 }));
  const matMat = keep(new THREE.MeshStandardMaterial({ color: '#f1eadc', roughness: 0.92 }));
  const backMat = keep(new THREE.MeshStandardMaterial({ color: '#2a2119', roughness: 1 }));
  const shadowTex = keep(innerShadowTexture());
  const shadowMat = keep(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
  const plane = keep(new THREE.PlaneGeometry(1, 1));

  const beamTex = keep(beamTexture());
  const beamMat = keep(
    new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  const poolTex = keep(glowTexture('rgba(255,226,170,0.9)', 'rgba(255,210,140,0.25)'));
  const poolMat = keep(
    new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  const poolGeo = keep(new THREE.PlaneGeometry(1, 1));
  poolGeo.rotateX(-Math.PI / 2);

  const n = plan.frames.length;
  const lamps = new THREE.InstancedMesh(keep(lampGeometry()), goldMat, n);
  const beams = new THREE.InstancedMesh(plane, beamMat, n);
  const pools = new THREE.InstancedMesh(poolGeo, poolMat, n);
  beams.renderOrder = 3;
  pools.renderOrder = 2;
  const wireGeo = keep(new THREE.BufferGeometry());
  const wirePos = new Float32Array(n * 4 * 3);
  wireGeo.setAttribute('position', new THREE.BufferAttribute(wirePos, 3));
  const wires = new THREE.LineSegments(wireGeo, keep(new THREE.LineBasicMaterial({ color: '#8c7448', transparent: true, opacity: 0.55 })));

  const hitTargets: THREE.Object3D[] = [];
  const groups = plan.frames.map((f) => {
    const g = new THREE.Group();
    const mould = new THREE.Mesh(
      cached(`f${f.ow.toFixed(3)}x${f.oh.toFixed(3)}`, () => frameGeometry(f.ow, f.oh, f.w + 2 * FRAME.MAT, f.h + 2 * FRAME.MAT)),
      mouldMat,
    );
    const mat = new THREE.Mesh(plane, matMat);
    mat.scale.set(f.w + 2 * FRAME.MAT + 0.02, f.h + 2 * FRAME.MAT + 0.02, 1);
    mat.position.z = 0.008;
    const photoMat = keep(new THREE.MeshBasicMaterial({ color: '#ebe7e1', toneMapped: false }));
    const photo = new THREE.Mesh(plane, photoMat);
    photo.scale.set(f.w, f.h, 1);
    photo.position.z = 0.011;
    const shade = new THREE.Mesh(plane, shadowMat);
    shade.scale.copy(mat.scale);
    shade.position.z = 0.013;
    const back = new THREE.Mesh(plane, backMat);
    back.scale.set(f.ow, f.oh, 1);
    back.rotation.y = Math.PI;
    back.position.z = -0.016;
    g.add(mould, mat, photo, shade, back);
    g.position.set(0, HALL.FRAME_Y, -f.d);
    g.rotation.y = -f.side * FRAME.TURN;
    photo.userData.photoIndex = f.index;
    mat.userData.photoIndex = f.index;
    hitTargets.push(photo, mat);
    stream.add(f.index, photoMat, input.photos[f.index]?.lqip, f.d);
    scene.add(g);
    return g;
  });
  scene.add(lamps, beams, pools, wires);

  // ---- Chapter gates, entrance title, finale ----------------------------------------------
  const archGeo = keep(new THREE.TorusGeometry(2.35, 0.05, 12, 96, Math.PI));
  const postGeo = keep(new THREE.CylinderGeometry(0.05, 0.06, 1.95, 16));
  const textPlanes: THREE.Mesh[] = [];
  const addGate = (d: number, tex: THREE.Texture) => {
    const arch = new THREE.Mesh(archGeo, goldMat);
    arch.position.set(0, 1.95, -d - 0.6);
    scene.add(arch);
    for (const x of [-2.35, 2.35]) {
      const post = new THREE.Mesh(postGeo, goldMat);
      post.position.set(x, 0.975, -d - 0.6);
      scene.add(post);
    }
    const textMat = keep(new THREE.MeshBasicMaterial({ map: keep(tex), transparent: true, depthWrite: false, toneMapped: false }));
    const text = new THREE.Mesh(plane, textMat);
    text.position.set(0, HALL.TEXT_Y, -d);
    text.renderOrder = 4;
    textPlanes.push(text);
    scene.add(text);
  };
  addGate(plan.entranceD, titleTexture(input.title));
  plan.gates.forEach((d, ci) => addGate(d, gateTexture(input.chapters[ci])));

  const finale = new THREE.Group();
  const fw = FINALE.W;
  const fh = FINALE.H;
  const fow = fw + 2 * (FRAME.MAT + FRAME.BORDER);
  const foh = fh + 2 * (FRAME.MAT + FRAME.BORDER);
  const fMould = new THREE.Mesh(keep(frameGeometry(fow, foh, fw + 2 * FRAME.MAT, fh + 2 * FRAME.MAT)), mouldMat);
  const fMat = new THREE.Mesh(plane, matMat);
  fMat.scale.set(fw + 2 * FRAME.MAT + 0.02, fh + 2 * FRAME.MAT + 0.02, 1);
  fMat.position.z = 0.008;
  const fFace = new THREE.Mesh(plane, keep(new THREE.MeshBasicMaterial({ map: keep(finaleTexture(input.finale)), toneMapped: false })));
  fFace.scale.set(fw, fh, 1);
  fFace.position.z = 0.011;
  finale.add(fMould, fMat, fFace);
  finale.position.set(0, HALL.FRAME_Y, -plan.finaleD);
  scene.add(finale);
  const halo = new THREE.Mesh(plane, keep(new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
  halo.scale.set(5, 5, 1);
  halo.position.set(0, HALL.FRAME_Y, -plan.finaleD - 0.3);
  scene.add(halo);
  const finaleLight = new THREE.PointLight('#ffd9a0', 22, 9, 2);
  finaleLight.position.set(0, 3.2, -plan.finaleD + 1.6);
  scene.add(finaleLight);
  const endWall = new THREE.Mesh(keep(new THREE.PlaneGeometry(HALL.W, HALL.H)), wallMat);
  endWall.position.set(0, HALL.H / 2, -plan.endD);
  scene.add(endWall);

  // ---- Dust motes in the light ------------------------------------------------------------
  const dustCount = opts.mobile ? 160 : 320;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i += 1) {
    dustPos[i * 3] = (Math.random() - 0.5) * (HALL.W - 1);
    dustPos[i * 3 + 1] = 0.3 + Math.random() * (HALL.H - 0.6);
    dustPos[i * 3 + 2] = 4 - Math.random() * 26;
    dustSeed[i] = Math.random() * 100;
  }
  const dustGeo = keep(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    keep(
      new THREE.PointsMaterial({
        map: keep(glowTexture()),
        color: '#ffdcaa',
        size: opts.mobile ? 0.05 : 0.04,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  dust.renderOrder = 5;
  scene.add(dust);

  // ---- Light ------------------------------------------------------------------------------
  scene.add(new THREE.HemisphereLight('#ffe4bd', '#2a1f16', 0.55));
  const keyL = new THREE.PointLight('#ffd49a', 16, 14, 1.6);
  const keyR = new THREE.PointLight('#ffd49a', 16, 14, 1.6);
  const ahead = new THREE.PointLight('#ffcf8f', 20, 18, 1.6);
  scene.add(keyL, keyR, ahead);

  // ---- Layout that depends on the screen shape --------------------------------------------
  const tmp = new THREE.Object3D();
  const applyView = (view: View) => {
    plan.frames.forEach((f, i) => {
      const g = groups[i];
      g.position.x = f.side * view.lane;
      g.updateMatrixWorld();

      tmp.position.set(0, f.oh / 2 + 0.06, 0);
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(Math.max(0.35, f.ow * 0.55), 1, 1);
      tmp.updateMatrix();
      lamps.setMatrixAt(i, m4.multiplyMatrices(g.matrixWorld, tmp.matrix));

      tmp.position.set(0, 0.04, 0.12);
      tmp.scale.set(f.ow * 1.25, f.oh + 0.12, 1);
      tmp.updateMatrix();
      beams.setMatrixAt(i, m4.multiplyMatrices(g.matrixWorld, tmp.matrix));

      tmp.position.set(g.position.x * 0.92, 0.004, -f.d + 0.5);
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(f.ow * 2.4, 1, 2.2);
      tmp.updateMatrix();
      pools.setMatrixAt(i, tmp.matrix);

      // Two hanging wires from the top corners up to the ceiling.
      const top = new THREE.Vector3();
      for (const [k, sx] of [-0.42, 0.42].entries()) {
        top.set(sx * f.ow, f.oh / 2, -0.01).applyMatrix4(g.matrixWorld);
        const o = (i * 4 + k * 2) * 3;
        wirePos.set([top.x, top.y, top.z, top.x * 0.98 + (g.position.x * 0.02), HALL.H, top.z], o);
      }
    });
    lamps.instanceMatrix.needsUpdate = true;
    beams.instanceMatrix.needsUpdate = true;
    pools.instanceMatrix.needsUpdate = true;
    wireGeo.attributes.position.needsUpdate = true;
    wireGeo.computeBoundingSphere();
    lamps.computeBoundingSphere();
    beams.computeBoundingSphere();
    pools.computeBoundingSphere();
    for (const t of textPlanes) t.scale.set(view.textW, view.textW / 1.6, 1);
  };

  const update = (t: number, camD: number, camX: number) => {
    // Gate words appear as you approach and dissolve as you walk through them,
    // so a far gate never muddles the one in front of you.
    for (const text of textPlanes) {
      const dist = -text.position.z - camD;
      const far = Math.min(1, Math.max(0, (12.5 - dist) / 4));
      const near = Math.min(1, Math.max(0, (dist - 0.6) / 1.4));
      const opacity = far * near;
      const m = text.material as THREE.MeshBasicMaterial;
      m.opacity = opacity;
      text.visible = opacity > 0.01;
    }
    keyL.position.set(camX - 1.7, 3.7, -camD - 2.5);
    keyR.position.set(camX + 1.7, 3.7, -camD - 2.5);
    ahead.position.set(0, 3.4, -camD - 9);
    groups.forEach((g, i) => {
      if (Math.abs(-g.position.z - camD) < 24) g.rotation.z = Math.sin(t * 0.7 + i * 1.7) * 0.0035;
    });
    for (let i = 0; i < dustCount; i += 1) {
      const s = dustSeed[i];
      const o = i * 3;
      dustPos[o] += Math.sin(t * 0.25 + s) * 0.0012;
      dustPos[o + 1] += Math.cos(t * 0.21 + s * 1.3) * 0.0009 + 0.0004;
      if (dustPos[o + 1] > HALL.H - 0.2) dustPos[o + 1] = 0.3;
      const rel = -dustPos[o + 2] - camD;
      if (rel < -4) dustPos[o + 2] -= 26;
      else if (rel > 22) dustPos[o + 2] += 26;
    }
    dustGeo.attributes.position.needsUpdate = true;
  };

  return {
    hitTargets,
    applyView,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      lamps.dispose();
      beams.dispose();
      pools.dispose();
      downs.dispose();
    },
  };
}
