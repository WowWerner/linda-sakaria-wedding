import * as THREE from 'three';

/**
 * Keeps GPU memory flat no matter how many photos the album has:
 * every frame starts with its ~400-byte blur placeholder; real images stream in by distance
 * (480px ahead, 1024px for the few frames right in front of you) and are released again behind you.
 */

type Size = 480 | 1024;
type Slot = {
  material: THREE.MeshBasicMaterial;
  placeholder: THREE.Texture;
  texture: THREE.Texture | null;
  size: Size | 0;
  /** Largest size currently being fetched. */
  loading: Size | 0;
  d: number;
};

export type StreamOptions = {
  src: (index: number, size: Size) => string;
  anisotropy: number;
  /** Range ahead/behind the camera (metres) in which 480px images are kept. */
  ahead: number;
  behind: number;
  /** Range in which the 1024px version is used. */
  near: number;
  concurrency: number;
};

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode().then(() => resolve(img), () => resolve(img)) : resolve(img));
    img.onerror = () => reject(new Error(`Could not load ${url}`));
    img.src = url;
  });

export class TextureStream {
  private slots = new Map<number, Slot>();
  private active = 0;
  private disposed = false;

  constructor(private opts: StreamOptions) {}

  add(index: number, material: THREE.MeshBasicMaterial, lqip: string | undefined, d: number) {
    const placeholder = new THREE.Texture();
    placeholder.colorSpace = THREE.SRGBColorSpace;
    if (lqip) {
      const img = new Image();
      img.onload = () => {
        placeholder.image = img;
        placeholder.needsUpdate = true;
      };
      img.src = lqip;
    }
    material.map = placeholder;
    material.needsUpdate = true;
    this.slots.set(index, { material, placeholder, texture: null, size: 0, loading: 0, d });
  }

  setDepth(index: number, d: number) {
    const slot = this.slots.get(index);
    if (slot) slot.d = d;
  }

  update(cameraD: number) {
    if (this.disposed) return;
    const { ahead, behind, near } = this.opts;
    const wanted: { index: number; size: Size; dist: number }[] = [];

    this.slots.forEach((slot, index) => {
      const rel = slot.d - cameraD;
      const dist = Math.abs(rel);
      const inRange = rel > -behind && rel < ahead;
      const want: Size | 0 = !inRange ? 0 : dist < near ? 1024 : 480;
      if (want === 0) {
        if (slot.texture && rel < -behind - 4) this.release(slot);
        if (slot.texture && rel > ahead + 8) this.release(slot);
        return;
      }
      if (slot.size >= want || slot.loading >= want) return;
      wanted.push({ index, size: want, dist });
    });

    wanted.sort((a, b) => a.dist - b.dist);
    for (const w of wanted) {
      if (this.active >= this.opts.concurrency) break;
      this.load(w.index, w.size);
    }
  }

  private release(slot: Slot) {
    slot.texture?.dispose();
    slot.texture = null;
    slot.size = 0;
    slot.material.map = slot.placeholder;
    slot.material.needsUpdate = true;
  }

  private async load(index: number, size: Size) {
    const slot = this.slots.get(index);
    if (!slot) return;
    slot.loading = Math.max(slot.loading, size) as Size;
    this.active += 1;
    try {
      const img = await loadImage(this.opts.src(index, size));
      // A sharper version may have landed while this one was in flight.
      if (this.disposed || slot.size >= size) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.opts.anisotropy;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.needsUpdate = true;
      slot.texture?.dispose();
      slot.texture = tex;
      slot.size = size;
      slot.material.map = tex;
      slot.material.needsUpdate = true;
    } catch {
      // Keep the placeholder; the next update will retry when the frame is still in range.
    } finally {
      if (slot.loading === size) slot.loading = 0;
      this.active -= 1;
    }
  }

  dispose() {
    this.disposed = true;
    this.slots.forEach((slot) => {
      slot.texture?.dispose();
      slot.placeholder.dispose();
    });
    this.slots.clear();
  }
}
