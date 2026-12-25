// Draws the campaign map's two pictures into assets/map/ and prints where the pins go:
//   node tools/campaign-map/draw.mjs [scale]
// Needs Playwright. The browser makes the WebP files itself.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url), scale = process.argv[2] ?? '1';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  // The game's models load from paths beside index.html, so serve them there too.
  const file = path.includes('/assets/') ? path.slice(path.indexOf('assets/')) : path.slice(1);
  try { const body = await readFile(new URL(file, root)); response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body); } catch { response.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const side of ['held', 'won']) {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
  await page.goto(`http://localhost:${server.address().port}/tools/campaign-map/index.html?${side}&scale=${scale}`);
  await page.waitForFunction('globalThis.map', null, { timeout: 400000 });
  const result = await page.evaluate(async () => {
    if (map.error) return map;
    const image = new Image(); image.src = map.picture(); await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    canvas.getContext('2d').drawImage(image, 0, 0);
    return { pins: map.pins, file: canvas.toDataURL('image/webp', 0.82) };
  });
  if (result.error) throw new Error(result.error);
  const bytes = Buffer.from(result.file.split(',')[1], 'base64');
  await writeFile(new URL(`assets/map/${side}.webp`, root), bytes);
  console.log(side, `${Math.round(bytes.length / 1024)} KB`, side === 'won' ? JSON.stringify(result.pins) : '');
  await page.close();
}
await browser.close();
server.close();
