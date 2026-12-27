import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { chromium } from 'playwright-core'; import { ethers } from 'ethers'; import { createRequire } from 'module';
export { ethers }; export const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, '../..'), root = path.join(web, '..');
export const FUND = '0x9DdF84Bd3DC6f657538004C6fe35E9b90d3a539A', face = new ethers.Interface(JSON.parse(fs.readFileSync(path.join(web, 'lib/abi.json'))));
export const rpcs = ['https://bsc-testnet-rpc.publicnode.com', 'https://data-seed-prebsc-1-s1.bnbchain.org:8545'].map(u => new ethers.JsonRpcProvider(u, 97, { staticNetwork: true, batchMaxCount: 1 })), fund = new ethers.Contract(FUND, face, rpcs[0]);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const env = Object.fromEntries([...fs.readFileSync(path.join(root, '.env'), 'utf8').matchAll(/^([A-Z_0-9]+)=(.*)$/gm)].map(m => [m[1], m[2].trim()])), ws = Object.values(env).filter(v => /^(0x)?[0-9a-f]{64}$/i.test(v)).map(v => new ethers.Wallet(v));
export const OTHER = ws.find(w => w.address === '0x8F41046d7d18347cd40CA048bFd50F470350c7a9'), payee = k => new ethers.Wallet(ethers.id(`showthefile test website ${k} ${env.MAIN_KEY}`));
const first = async f => { let e; for (const p of rpcs) try { return await f(p); } catch (x) { e = x; } throw e; }, used = new Map();
export async function push(w, t) {
  const n = Math.max(...await Promise.all(rpcs.map(p => p.getTransactionCount(w.address, 'pending').catch(() => 0))), used.get(w.address) ?? 0); used.set(w.address, n + 1); setTimeout(() => used.delete(w.address), 25000).unref();
  const gasLimit = t.gas ? BigInt(t.gas) : (await first(p => p.estimateGas({ ...t, from: w.address }))) * 13n / 10n, raw = await w.signTransaction({ to: t.to, data: t.data ?? '0x', value: t.value ?? 0n, nonce: n, gasLimit, gasPrice: (await first(p => p.getFeeData())).gasPrice, chainId: 97, type: 0 });
  await Promise.any(rpcs.map(p => p.send('eth_sendRawTransaction', [raw]))); return ethers.keccak256(raw);
}
export const mined = async h => { for (let i = 0; i < 40; i++) { for (const p of rpcs) { const r = await p.getTransactionReceipt(h).catch(() => null); if (r) { if (!r.status) throw new Error('reverted ' + h); return r; } } await sleep(1200); } throw new Error('not mined'); };
/** A wallet for tests: signs outside the page with a test key. `plan.fake` records a transaction and sends nothing. */
export async function wallet(ctx, w, plan = {}) {
  plan.chain ??= '0x61'; plan.sent = [];
  await ctx.exposeFunction('__wallet', async (method, params) => { const no = (code, message) => ({ error: { code, message } }); try { switch (method) {
    case 'eth_requestAccounts': case 'eth_accounts': return { ok: [w.address] }; case 'eth_chainId': return { ok: plan.chain }; case 'wallet_switchEthereumChain': plan.chain = params[0].chainId; return { ok: null };
    case 'eth_sendTransaction': { if (plan.reject > 0) { plan.reject--; return no(4001, 'no'); } const t = params[0], c = face.parseTransaction({ data: t.data }); if (plan.fake) { plan.sent.push({ name: c.name, args: c.args }); return { ok: '0x' + 'cd'.repeat(32) }; } const h = await push(w, { to: t.to, data: t.data, value: BigInt(t.value || 0), gas: t.gas }); plan.sent.push({ name: c.name, args: c.args, h }); return { ok: h }; }
    default: return { ok: await first(p => p.send(method, params ?? [])) }; } } catch (e) { return no(-32000, String(e.message).slice(0, 200)); } });
  await ctx.addInitScript(() => { const p = { f: {}, on(e, f) { (this.f[e] ??= []).push(f); }, removeListener(e, f) { this.f[e] = (this.f[e] || []).filter(x => x !== f); }, request: async ({ method, params }) => { const r = await window.__wallet(method, params); if (r.error) throw Object.assign(new Error(r.error.message), r.error); if (method === 'wallet_switchEthereumChain') (p.f.chainChanged || []).forEach(f => f(params[0].chainId)); return r.ok; } };
    const say = () => window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: { info: { uuid: 't', name: 'Test Wallet', rdns: 'test.wallet' }, provider: p } })); window.addEventListener('eip6963:requestProvider', say); say(); });
  return plan;
}
export const launch = () => chromium.launch({ channel: 'msedge', headless: true });
let bad = 0; export const check = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'pass' : 'FAIL', n, ok && typeof x !== 'string' ? '' : x); }; export const finish = () => { console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0); };
export const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
