import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const ctx = await b.newContext({ viewport: { width: 1180, height: 1400 }, deviceScaleFactor: 2, locale: 'en-US' });
const open = async (s) => {
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:5199/?s=${s}`, { waitUntil: 'networkidle' });
  await p.waitForSelector('text=Fee options, text=Global', { timeout: 5000 }).catch(()=>{});
  await p.waitForTimeout(800);
  return p;
};
const acc = (p, name) => p.locator('button[data-slot="accordion-trigger"]', { hasText: name }).first().click();
const box = async (p, top, bottom, pad = 0) => {
  const a = await p.locator(top).first().boundingBox();
  const z = await p.locator(bottom).first().boundingBox();
  return { x: 0, y: Math.max(0, a.y - pad), width: 1180, height: z.y + z.height - a.y + pad * 2 };
};
const shot = (p, name, clip) => p.screenshot({ path: `screens/${name}.png`, clip });

// 1. Global: full top of dashboard with packaging + delivery open
{
  const p = await open('global');
  await acc(p, 'Delivery & Logistics'); await p.waitForTimeout(400);
  await shot(p, 'global', { x: 0, y: 0, width: 1180, height: 1300 });
  await p.close();
}
// 2. Category: pick Furniture, show add-ons
{
  const p = await open('targets');
  await p.getByRole('tab', { name: /Categories/ }).click(); await p.waitForTimeout(300);
  await p.getByRole('combobox').filter({ hasText: 'Select a category' }).click(); await p.waitForTimeout(900);
  await p.keyboard.type('Furniture'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  await acc(p, 'Packaging & Handling'); await acc(p, 'Product & Service Add-Ons');
  await acc(p, 'Delivery & Logistics'); await p.waitForTimeout(500);
  await shot(p, 'category', { x: 0, y: 0, width: 1180, height: 1400 });
  await p.close();
}
// 3. Product
{
  const p = await open('targets');
  await p.getByRole('tab', { name: /Products/ }).click(); await p.waitForTimeout(300);
  await p.getByRole('combobox').filter({ hasText: 'Select a product' }).click(); await p.waitForTimeout(900);
  await p.keyboard.type('Oak Dining'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  await acc(p, 'Packaging & Handling'); await acc(p, 'Product & Service Add-Ons'); await p.waitForTimeout(500);
  await shot(p, 'product', { x: 0, y: 0, width: 1180, height: 1400 });
  await p.close();
}
// 4. Custom fees
{
  const p = await open('custom');
  await acc(p, 'Packaging & Handling'); await p.waitForTimeout(500);
  await shot(p, 'custom', { x: 0, y: 0, width: 1180, height: 1400 });
  await p.close();
}
// 5. Overview
{
  const p = await open('targets');
  await p.getByRole('tab', { name: /Overview/ }).click(); await p.evaluate(() => document.activeElement.blur()); await p.mouse.move(1170, 990); await p.waitForTimeout(600);
  await shot(p, 'overview', { x: 0, y: 0, width: 1180, height: 1000 });
  await p.close();
}
// 6. Languages: French and Arabic (RTL)
for (const code of ['fr', 'ja']) {
  const c = await b.newContext({ viewport: { width: 1180, height: 1400 }, deviceScaleFactor: 2 });
  await c.addInitScript((l) => localStorage.setItem('products-additional-fees:dashboard-lang', l), code);
  const p = await c.newPage();
  await p.goto('http://localhost:5199/?s=global', { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
  await shot(p, 'lang-' + code, { x: 0, y: 0, width: 1180, height: 1300 });
  await c.close();
}
await b.close();
