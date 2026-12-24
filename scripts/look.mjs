// Pictures of the island, for the one who is changing it: npm run look, or npm run look -- winter
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright')); // finds one that is installed for the whole computer, too
} catch {
  console.error('This needs Playwright:\n  npm install --no-save playwright && npx playwright install chromium');
  process.exit(1);
}
const seasons = process.argv.slice(2).length ? process.argv.slice(2) : ['winter', 'spring', 'summer', 'halloween'];
mkdirSync('shots', { recursive: true });
const server = await createServer({ server: { port: 4400 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const VIEWS = {
  night: {},
  day: { set: { day: true } },
  close: { set: { zoom: 3, yaw: 0.5, pitch: 0.42 } },
  phone: { size: { width: 390, height: 844 } },
};
await Promise.all(
  seasons.map(async (season) => {
    for (const [name, { size = { width: 1280, height: 800 }, set }] of Object.entries(VIEWS)) {
      const page = await browser.newPage({ viewport: size });
      page.on('pageerror', (e) => console.error(season, name, e.message));
      page.on('console', (m) => m.type() === 'error' && console.error(season, name, m.text()));
      await page.goto(`${server.resolvedUrls.local[0]}?season=${season}#held`);
      await page.waitForFunction(() => window.island);
      await page.evaluate((o) => {
        if (o) island.set(o);
        island.at(3.3);
      }, set);
      await page.waitForTimeout(set?.day ? 1600 : 500); // the sky takes a moment to turn
      await page.screenshot({ path: `shots/${season}-${name}.png` });
      await page.close();
    }
  }),
);
await browser.close();
await server.close();
console.log(`${seasons.length * Object.keys(VIEWS).length} pictures in shots/`);
