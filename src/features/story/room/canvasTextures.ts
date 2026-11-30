import * as THREE from 'three';

/** Text and soft-light sprites drawn on canvases, so the room needs no extra image assets. */

const SERIF = '"Cormorant Garamond", Georgia, serif';
const SCRIPT = '"Pinyon Script", cursive';
const SANS = 'Jost, system-ui, sans-serif';

export async function ensureFonts() {
  if (!('fonts' in document)) return;
  await Promise.all([
    document.fonts.load(`500 200px ${SERIF}`),
    document.fonts.load(`italic 400 60px ${SERIF}`),
    document.fonts.load(`100px ${SCRIPT}`),
    document.fonts.load(`400 40px ${SANS}`),
  ]).catch(() => undefined);
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return { c, ctx };
}

function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const gold = (ctx: CanvasRenderingContext2D, y0: number, y1: number) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, '#fff1c9');
  g.addColorStop(0.45, '#e1c27a');
  g.addColorStop(0.75, '#b8954b');
  g.addColorStop(1, '#e8d29a');
  return g;
};

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  const chars = [...text];
  const width = chars.reduce((w, ch) => w + ctx.measureText(ch).width + spacing, -spacing);
  let cx = x - width / 2;
  for (const ch of chars) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, family: string, size: number, maxWidth: number, weight = '') {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && s > 20) {
    s -= 4;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

/** Chapter gate: big gold year, script title, small caps meta line. Aspect 1.6 : 1. */
export function gateTexture(opts: { label: string; title: string; meta: string }) {
  const W = 1024;
  const H = 640;
  const { c, ctx } = canvas(W, H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.shadowColor = 'rgba(255, 200, 110, 0.35)';
  ctx.shadowBlur = 24;
  const yearSize = fitFont(ctx, opts.label, SERIF, opts.label.length > 6 ? 170 : 240, W * 0.9, '500');
  ctx.font = `500 ${yearSize}px ${SERIF}`;
  ctx.fillStyle = gold(ctx, 60, 290);
  spaced(ctx, opts.label, W / 2, 285, yearSize * 0.04);

  ctx.shadowBlur = 12;
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  const titleSize = fitFont(ctx, opts.title, SCRIPT, 112, W * 0.92);
  ctx.font = `${titleSize}px ${SCRIPT}`;
  ctx.fillStyle = '#f7f0e1';
  ctx.textAlign = 'center';
  ctx.fillText(opts.title, W / 2, 450);

  ctx.shadowBlur = 0;
  ctx.font = `400 30px ${SANS}`;
  ctx.fillStyle = 'rgba(225, 203, 152, 0.9)';
  ctx.textAlign = 'left';
  spaced(ctx, opts.meta.toUpperCase(), W / 2, 545, 7);

  ctx.strokeStyle = 'rgba(207, 176, 108, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 150, 500);
  ctx.lineTo(W / 2 - 18, 500);
  ctx.moveTo(W / 2 + 18, 500);
  ctx.lineTo(W / 2 + 150, 500);
  ctx.stroke();
  ctx.fillStyle = '#cfb06c';
  ctx.save();
  ctx.translate(W / 2, 500);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();

  return toTexture(c);
}

/**
 * "Linda & Sakaria" in the script face, but with Cormorant's italic ampersand, which reads clearly as "&".
 * Centred on x; shrinks to fit maxWidth.
 */
function drawNames(ctx: CanvasRenderingContext2D, names: string, x: number, y: number, maxWidth: number, size: number) {
  const [a, b] = names.split(' & ');
  const parts = b === undefined ? [names] : [`${a} `, '&', ` ${b}`];
  const fontOf = (text: string, s: number) => (text === '&' ? `italic 400 ${s * 0.95}px ${SERIF}` : `${s}px ${SCRIPT}`);
  const widthAt = (s: number) =>
    parts.reduce((w, t) => {
      ctx.font = fontOf(t, s);
      return w + ctx.measureText(t).width;
    }, 0);
  let s = size;
  while (widthAt(s) > maxWidth && s > 24) s -= 4;
  let cx = x - widthAt(s) / 2;
  ctx.textAlign = 'left';
  for (const t of parts) {
    ctx.font = fontOf(t, s);
    ctx.fillText(t, cx, y);
    cx += ctx.measureText(t).width;
  }
}

/** Entrance title. Aspect 1.6 : 1. */
export function titleTexture(opts: { names: string; title: string; hint: string }) {
  const W = 1024;
  const H = 640;
  const { c, ctx } = canvas(W, H);
  ctx.textAlign = 'left';
  ctx.font = `400 34px ${SANS}`;
  ctx.fillStyle = 'rgba(225, 203, 152, 0.95)';
  spaced(ctx, opts.title.toUpperCase(), W / 2, 150, 16);

  ctx.shadowColor = 'rgba(255, 200, 110, 0.4)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = gold(ctx, 220, 400);
  drawNames(ctx, opts.names, W / 2, 360, W * 0.94, 170);
  ctx.textAlign = 'center';

  ctx.shadowBlur = 0;
  ctx.font = `italic 400 46px ${SERIF}`;
  ctx.fillStyle = 'rgba(247, 240, 225, 0.85)';
  ctx.fillText(opts.hint, W / 2, 490);
  return toTexture(c);
}

/** The last, empty frame: the wedding day. Aspect 3 : 4. */
export function finaleTexture(opts: { date: string; title: string; line: string }) {
  const W = 768;
  const H = 1024;
  const { c, ctx } = canvas(W, H);
  const bg = ctx.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H / 2, H * 0.75);
  bg.addColorStop(0, '#fffaf0');
  bg.addColorStop(1, '#efe5d1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = `500 64px ${SERIF}`;
  ctx.fillStyle = '#45423d';
  spaced(ctx, opts.date, W / 2, 380, 10);

  ctx.textAlign = 'center';
  const s = fitFont(ctx, opts.title, SCRIPT, 120, W * 0.88);
  ctx.font = `${s}px ${SCRIPT}`;
  ctx.fillStyle = gold(ctx, 440, 560);
  ctx.fillText(opts.title, W / 2, 540);

  ctx.font = `italic 400 40px ${SERIF}`;
  ctx.fillStyle = '#7d7972';
  wrap(ctx, opts.line, W / 2, 660, W * 0.76, 50);
  return toTexture(c);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

/** Soft round glow for dust motes and light pools. */
export function glowTexture(inner = 'rgba(255,236,200,1)', mid = 'rgba(255,214,150,0.35)') {
  const { c, ctx } = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/** Light falling from a picture lamp: narrow at the top, spreading and fading downwards. */
export function beamTexture() {
  const W = 128;
  const H = 256;
  const { c, ctx } = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,236,200,0.95)');
  g.addColorStop(0.3, 'rgba(255,222,165,0.4)');
  g.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, 0);
  ctx.lineTo(W * 0.7, 0);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.filter = 'blur(6px)';
  ctx.fill();
  return toTexture(c);
}

/** Soft dark edge inside a frame: the moulding's shadow on the mat. */
export function innerShadowTexture() {
  const S = 256;
  const { c, ctx } = canvas(S, S);
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(30,20,10,0.55)');
    g.addColorStop(1, 'rgba(30,20,10,0)');
    return g;
  };
  const e = 18;
  ctx.fillStyle = edge(0, 0, 0, e * 1.4);
  ctx.fillRect(0, 0, S, e * 1.4);
  ctx.fillStyle = edge(0, 0, e, 0);
  ctx.fillRect(0, 0, e, S);
  ctx.fillStyle = edge(S, 0, S - e, 0);
  ctx.fillRect(S - e, 0, e, S);
  ctx.fillStyle = edge(0, S, 0, S - e * 0.6);
  ctx.fillRect(0, S - e * 0.6, S, e * 0.6);
  return toTexture(c);
}

/** Subtle plaster / stone grain for walls and floor. */
export function grainTexture(base: string, contrast: number, size = 256) {
  const { c, ctx } = canvas(size, size);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * contrast;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  const t = toTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Long floor boards with soft seams. */
export function floorTexture() {
  const S = 512;
  const { c, ctx } = canvas(S, S);
  const boards = 6;
  for (let b = 0; b < boards; b += 1) {
    const x = (b * S) / boards;
    const tone = 34 + Math.random() * 10;
    ctx.fillStyle = `rgb(${tone + 10}, ${tone + 2}, ${tone - 6})`;
    ctx.fillRect(x, 0, S / boards, S);
    for (let k = 0; k < 40; k += 1) {
      ctx.strokeStyle = `rgba(${Math.random() > 0.5 ? '255,230,200' : '0,0,0'}, ${Math.random() * 0.05})`;
      ctx.lineWidth = Math.random() * 2;
      const gx = x + Math.random() * (S / boards);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 6, S * 0.3, gx - 6, S * 0.6, gx + 3, S);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x, 0, 2, S);
    const joint = Math.random() * S;
    ctx.fillRect(x, joint, S / boards, 2);
  }
  const t = toTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}
