// Puts page pictures side by side. node sheet.mjs out.png height name name ...
import fs from 'fs'; import path from 'path'; import { here, launch } from './lib.mjs';
const [out, h, ...names] = process.argv.slice(2), d = path.join(here, 'shots/'), b = await launch(), g = await b.newPage({ viewport: { width: 1900, height: 1000 } });
await g.setContent(`<body style="margin:0;display:flex;gap:14px;background:#d0a;align-items:start">${names.map(n => `<div style="flex:1;max-height:${h}px;overflow:hidden"><img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(d + n + '.png', 'base64')}"></div>`).join('')}`); await g.locator('body').screenshot({ path: d + out }); await b.close(); process.exit(0);
