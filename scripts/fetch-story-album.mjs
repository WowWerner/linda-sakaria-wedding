#!/usr/bin/env node
/**
 * Imports a shared Google Photos album into the site.
 *
 *   npm run story:fetch -- "https://photos.app.goo.gl/xxxx"
 *
 * - Reads every photo's "taken" timestamp + timezone from the shared-album page.
 * - Downloads three self-hosted WebP sizes per photo into public/story/
 *   (Google resizes + encodes server-side, so no local image tooling is needed):
 *     {id}-480.webp  thumbnails, timeline, distant gallery-room frames
 *     {id}-1024.webp gallery-room close-ups, mobile lightbox
 *     {id}-2048.webp desktop lightbox and "Save photo"
 * - Writes src/features/story/photos.json (dates, sizes and a ~400-byte blur placeholder).
 *   No Google URLs end up in the site bundle.
 *
 * Re-running is safe: existing files are skipped, removed photos are reported.
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public', 'story');
const MANIFEST = path.join(ROOT, 'src', 'features', 'story', 'photos.json');
const SIZES = [480, 1024, 2048];
const LQIP_SIZE = 20;
const CONCURRENCY = 6;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const VIDEO_KEY = '76647426';

const fail = (msg) => {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
};

async function resolveAlbum(link) {
  // Short links (photos.app.goo.gl) redirect to photos.google.com/share/<albumId>?key=<key>
  const res = await fetch(link, { redirect: 'follow', headers: { 'user-agent': 'curl/8' } });
  if (!res.ok) fail(`Album link returned HTTP ${res.status}`);
  const url = new URL(res.url);
  const albumId = url.pathname.split('/share/')[1]?.split('/')[0];
  const key = url.searchParams.get('key');
  if (!albumId || !key) fail('That link does not look like a shared Google Photos album.');
  return { albumId, key, pageUrl: url.toString() };
}

function parseInitData(html, dsKey) {
  const re = new RegExp(`AF_initDataCallback\\(\\{key: '${dsKey}'.*?data:([\\s\\S]*?), sideChannel: \\{\\}\\}\\);</script>`);
  const m = html.match(re);
  if (!m) return null;
  return JSON.parse(m[1]);
}

async function fetchNextPage(albumId, key, token) {
  // Same RPC the Photos web app uses to page through a shared album.
  const req = JSON.stringify([[['snAcKc', JSON.stringify([albumId, token, null, key]), null, 'generic']]]);
  const res = await fetch('https://photos.google.com/_/PhotosUi/data/batchexecute', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8', 'user-agent': UA },
    body: new URLSearchParams({ 'f.req': req }),
  });
  if (!res.ok) throw new Error(`page request failed (HTTP ${res.status})`);
  const text = await res.text();
  const line = text.split('\n').find((l) => l.includes('"wrb.fr"'));
  if (!line) throw new Error('unexpected page response');
  const payload = JSON.parse(JSON.parse(line)[0][2]);
  return { items: payload[1] ?? [], token: payload[2] || '' };
}

function toPhoto(item) {
  const [gid, media, ts, , tzMs] = item;
  const extra = item.find((x) => x && typeof x === 'object' && !Array.isArray(x)) ?? {};
  if (VIDEO_KEY in extra) return null;
  const [url, w, h] = media;
  return {
    id: createHash('sha1').update(gid).digest('hex').slice(0, 10),
    url,
    ts,
    tz: Math.round((tzMs ?? 0) / 60000),
    w,
    h,
  };
}

async function download(url, file) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (file) await writeFile(file, buf);
      return buf;
    } catch (err) {
      if (attempt === 3) throw new Error(`${path.basename(file ?? 'lqip')}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
  return null;
}

async function pool(items, worker) {
  let next = 0;
  let done = 0;
  const run = async () => {
    while (next < items.length) {
      const i = next++;
      await worker(items[i], i);
      done += 1;
      process.stdout.write(`\r  ${done}/${items.length} photos`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, run));
  process.stdout.write('\n');
}

async function main() {
  const link = process.argv[2];
  if (!link) fail('Usage: npm run story:fetch -- "<shared Google Photos album link>"');

  console.log('→ Resolving album link');
  const { albumId, key, pageUrl } = await resolveAlbum(link);

  const html = await (await fetch(pageUrl, { headers: { 'user-agent': UA } })).text();
  const data = parseInitData(html, 'ds:1');
  if (!data) fail('Could not read the album. Is it still shared with "anyone with the link"?');

  const items = [...(data[1] ?? [])];
  const expected = data[3]?.[21] ?? items.length;
  let token = data[2] || '';
  while (token) {
    try {
      const page = await fetchNextPage(albumId, key, token);
      items.push(...page.items);
      token = page.token;
    } catch (err) {
      console.warn(`  ! Stopped paging early (${err.message}). Got ${items.length} of ${expected}.`);
      break;
    }
  }

  if (items.length < expected) {
    fail(`Only ${items.length} of ${expected} album items could be read. Nothing was changed; try again or report this.`);
  }

  const photos = items.map(toPhoto).filter(Boolean).sort((a, b) => a.ts - b.ts);
  const skippedVideos = items.length - photos.length;
  console.log(`→ ${photos.length} photos${skippedVideos ? ` (${skippedVideos} videos skipped)` : ''}, album reports ${expected} items`);

  await mkdir(OUT_DIR, { recursive: true });
  const manifest = [];
  await pool(photos, async (p, i) => {
    for (const size of SIZES) {
      const file = path.join(OUT_DIR, `${p.id}-${size}.webp`);
      if (!existsSync(file)) await download(`${p.url}=s${size}-rw`, file);
    }
    const lqip = await download(`${p.url}=s${LQIP_SIZE}-rw`);
    manifest[i] = { id: p.id, ts: p.ts, tz: p.tz, w: p.w, h: p.h, lqip: `data:image/webp;base64,${lqip.toString('base64')}` };
  });

  const keep = new Set(photos.flatMap((p) => SIZES.map((s) => `${p.id}-${s}.webp`)));
  const stale = (await readdir(OUT_DIR)).filter((f) => f.endsWith('.webp') && !keep.has(f));
  if (stale.length) console.log(`  ! ${stale.length} files in public/story are no longer in the album (left in place).`);

  await writeFile(MANIFEST, `${JSON.stringify({ fetchedAt: new Date().toISOString(), photos: manifest }, null, 1)}\n`);
  console.log(`✔ Wrote ${path.relative(ROOT, MANIFEST)} and ${photos.length * SIZES.length} images in public/story/`);
}

main().catch((err) => fail(err.message));
