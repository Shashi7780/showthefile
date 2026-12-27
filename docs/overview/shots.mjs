// node docs/overview/shots.mjs [address] -> the pictures used in the PDF, from the running app
import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const { chromium } = createRequire(fileURLToPath(new URL('../../web/package.json', import.meta.url)))('playwright-core'), base = process.argv[2] ?? 'http://localhost:4340', out = n => fileURLToPath(new URL(`img/${n}.png`, import.meta.url));
const b = await chromium.launch({ channel: 'msedge' }), shot = async (n, url, w, h) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); await p.goto(base + url); await p.waitForTimeout(9000); await p.screenshot({ path: out(n) }); console.log(n); await p.close(); };
await Promise.all([shot('fund1', '/f/1', 1200, 900), shot('host', '/f/4/host', 760, 900)]); await b.close();
