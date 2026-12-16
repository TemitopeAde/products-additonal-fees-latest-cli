// Renders frames.html into App Market images. Run: node render.mjs (needs playwright-core + Chrome).
import { chromium } from 'playwright-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '../export');
const ids = ['01-main', '02-category', '03-product', '04-custom', '05-overview', '06-languages'];
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });

async function render(id, scale, file, type = 'png') {
  const p = await b.newPage({ viewport: { width: 1300, height: 1000 }, deviceScaleFactor: scale });
  await p.goto(`file://${here}/frames.html?f=${id}`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.locator(`#f-${id}`).screenshot({ path: path.join(out, file), type, ...(type === 'jpeg' ? { quality: 92 } : {}) });
  await p.close();
}
for (const id of ids) await render(id, 2, `${id}.png`);            // 2400x1800, 4:3
await render('banner', 1, 'banner-540x360.jpg', 'jpeg');            // exact spec
await render('banner', 2, 'banner-1080x720.jpg', 'jpeg');           // sharper option
await b.close();
