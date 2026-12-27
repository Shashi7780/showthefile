// Shared by the scripts. Keys come from .env and are never printed.
import fs from 'fs'; import { ethers } from 'ethers';
export { ethers }; export const url = p => new URL('../' + p, import.meta.url), json = p => JSON.parse(fs.readFileSync(url(p)));
export const readEnv = p => fs.existsSync(url(p)) ? Object.fromEntries([...fs.readFileSync(url(p), 'utf8').matchAll(/^([A-Z_0-9]+)=(.*)$/gm)].map(m => [m[1], m[2].trim()])) : {};
export const FUND = '0x9DdF84Bd3DC6f657538004C6fe35E9b90d3a539A', face = new ethers.Interface(json('web/lib/abi.json'));
export const rpcs = ['https://bsc-testnet-rpc.publicnode.com', 'https://data-seed-prebsc-1-s1.bnbchain.org:8545'].map(u => new ethers.JsonRpcProvider(u, 97, { staticNetwork: true, batchMaxCount: 1 })), fund = new ethers.Contract(FUND, face, rpcs[0]);
const env = readEnv('.env'); export const main = () => new ethers.Wallet(env.MAIN_KEY), other = () => new ethers.Wallet(env.OTHER_KEY), payee = k => new ethers.Wallet(ethers.id(`showthefile test website ${k} ${env.MAIN_KEY}`));
export const sleep = ms => new Promise(r => setTimeout(r, ms)); const used = new Map();
/** Signs once and sends the same bytes to both free servers, which sometimes drop a transaction. */
export async function send(w, t, label = '') {
  const nonce = Math.max(...await Promise.all(rpcs.map(p => p.getTransactionCount(w.address, 'pending').catch(() => 0))), used.get(w.address) ?? 0), gasPrice = (await rpcs[0].getFeeData()).gasPrice;
  const gasLimit = (await rpcs[0].estimateGas({ ...t, from: w.address })) * 13n / 10n, raw = await w.signTransaction({ value: 0n, ...t, nonce, gasLimit, gasPrice, chainId: 97, type: 0 }), hash = ethers.keccak256(raw);
  used.set(w.address, nonce + 1); await Promise.any(rpcs.map(p => p.send('eth_sendRawTransaction', [raw])));
  for (let i = 0; i < 50; i++) { for (const p of rpcs) { const r = await p.getTransactionReceipt(hash).catch(() => null); if (r) { if (!r.status) throw new Error('refused ' + hash); console.log(label, hash, 'gas', String(r.gasUsed)); return r; } } await sleep(1200); }
  throw new Error('no receipt ' + hash);
}
export const call = (w, name, args, value = 0n) => send(w, { to: FUND, data: face.encodeFunctionData(name, args), value }, name);
