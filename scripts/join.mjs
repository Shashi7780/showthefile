// Joins our own test website to a fund with a real Primus proof, then approves it. Needs the app running on this computer.
// node scripts/join.mjs pages|vercel <web address> [fund]
import { call, ethers, fund, other, payee } from './lib.mjs';
const [k, base, id = '3'] = process.argv.slice(2), r = await fetch('http://localhost:4340/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fund: id, base, payee: payee(k).address }) }), j = await r.json();
if (!r.ok) { console.log('not joined', JSON.stringify(j)); process.exit(1); }
await call(other(), 'join', [id, base, j.payee, j.lineEnd, j.timestampMs, j.signature]); const site = await fund.siteAt(ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256', 'string'], [id, base]))); await call(other(), 'approve', [site, j.payee]); console.log('website', String(site)); process.exit(0);
