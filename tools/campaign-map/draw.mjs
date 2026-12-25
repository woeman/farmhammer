// Draws a campaign map's pictures into assets/map/ and prints where the pins go:
//   node tools/campaign-map/draw.mjs [farm | windmill | masters] [scale]
// The windmill's land also gets three small pictures of the mill as it grows, to lay over the big one.
// Needs Playwright. The browser makes the WebP files itself.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url), land = process.argv[2] ?? 'farm', scale = process.argv[3] ?? '1';
/** The part of the picture with the mill in it, in hundredths: left, top, width, height. src/ui/campaign.css has the same numbers. */
const MILL = [28, 0, 58, 22];
const SHOTS = land === 'farm' ? [['held', 'held'], ['won', 'won']] : land === 'masters' ? [['masters-held', 'held'], ['masters-won', 'won']]
  : [['windmill-held', 'held&stage=0'], ['windmill-won', 'won&stage=3'], ...[1, 2, 3].map((n) => [`windmill-mill-${n}`, `won&stage=${n}`, MILL])];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  // The game's models load from paths beside index.html, so serve them there too.
  const file = path.includes('/assets/') ? path.slice(path.indexOf('assets/')) : path.slice(1);
  try { const body = await readFile(new URL(file, root)); response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body); } catch { response.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(SHOTS.map(async ([name, side, crop]) => {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
  await page.goto(`http://localhost:${server.address().port}/tools/campaign-map/index.html?${side}&land=${land}&scale=${scale}`);
  await page.waitForFunction('globalThis.map', null, { timeout: 400000 });
  const result = await page.evaluate(async (crop) => {
    if (map.error) return map;
    const image = new Image(); image.src = map.picture(); await image.decode();
    const [x, y, w, h] = (crop ?? [0, 0, 100, 100]).map((n, i) => Math.round((n / 100) * (i % 2 ? image.height : image.width)));
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    canvas.getContext('2d').drawImage(image, -x, -y);
    return { pins: map.pins, file: canvas.toDataURL('image/webp', 0.82) };
  }, crop);
  if (result.error) throw new Error(result.error);
  const bytes = Buffer.from(result.file.split(',')[1], 'base64');
  await writeFile(new URL(`assets/map/${name}.webp`, root), bytes);
  console.log(name, `${Math.round(bytes.length / 1024)} KB`, name.endsWith('won') ? JSON.stringify(result.pins) : '');
  await page.close();
}));
await browser.close();
server.close();
