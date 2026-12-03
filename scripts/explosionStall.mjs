// Measures the frame stall a goose explosion causes in a real match: the longest frame in the
// seconds after each blast, against a quiet stretch with no blast, and how many shader programs the
// renderer compiled because of it. Needs `npm run dev -- --port <port> --strictPort` running.
//   node scripts/explosionStall.mjs --port 5191 --blasts 3      (one at a time)
//   node scripts/explosionStall.mjs --port 5191 --together 1    (every goose in the same frame)
import { chromium } from '@playwright/test';

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, word, i, all) => {
  if (word.startsWith('--')) pairs.push([word.slice(2), all[i + 1] ?? '']);
  return pairs;
}, []));
const port = args.port ?? '5173';
const blasts = Number(args.blasts ?? 3);

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 960, height: 540 },
  storageState: { cookies: [], origins: [{ origin: `http://localhost:${port}`, localStorage: [{ name: 'fps-game-settings-v1', value: JSON.stringify({ graphicsQuality: 'low' }) }] }] },
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
await page.goto(`http://localhost:${port}/`);
await page.getByRole('button', { name: 'PLAY', exact: true }).click();
await page.getByRole('button', { name: 'Start Match', exact: true }).click();
await page.waitForFunction(() => window.__gameDebug !== undefined, undefined, { timeout: 180000 });
await page.evaluate(() => window.__gameDebug.setPlayerInvulnerable(true));
// Frame timer: every animation frame's gap, kept in the page.
await page.evaluate(() => {
  window.__frames = [];
  let last = performance.now();
  const tick = (now) => { window.__frames.push(now - last); last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
await page.waitForTimeout(8000);

/** The longest frame and the frame count over `ms` milliseconds from now. */
async function window_(ms) {
  await page.evaluate(() => { window.__frames.length = 0; });
  await page.waitForTimeout(ms);
  return page.evaluate(() => ({ maxMs: Math.round(Math.max(0, ...window.__frames)), frames: window.__frames.length }));
}

const quiet = await window_(3000);
console.log(`quiet 3 s: longest frame ${quiet.maxMs} ms over ${quiet.frames} frames, programs ${await page.evaluate(() => window.__gameDebug.getProgramCount())}`);
if (args.together) {
  // Every goose at once, in the same frame, as a Horde wave reaching the squad.
  const before = await page.evaluate(() => window.__gameDebug.getProgramCount());
  const count = await page.evaluate(() => { let n = 0; while (window.__gameDebug.explodeGoose()) n++; return n; });
  const after = await window_(3000);
  const programs = await page.evaluate(() => window.__gameDebug.getProgramCount());
  console.log(`${count} blasts at once: longest frame ${after.maxMs} ms over ${after.frames} frames, programs ${before} -> ${programs}`);
}
for (let i = 1; i <= (args.together ? 0 : blasts); i++) {
  const before = await page.evaluate(() => window.__gameDebug.getProgramCount());
  const at = await page.evaluate(() => window.__gameDebug.explodeGoose());
  if (!at) { console.log(`blast ${i}: no goose left to explode`); break; }
  const after = await window_(3000);
  const programs = await page.evaluate(() => window.__gameDebug.getProgramCount());
  console.log(`blast ${i}: longest frame ${after.maxMs} ms over ${after.frames} frames, programs ${before} -> ${programs}`);
}
if (errors.length) console.log('page errors:', errors);
await browser.close();
