import { AbiCoder, Contract, Interface, JsonRpcProvider, isError, keccak256, type Log } from 'ethers';
import abi from './abi.json' with { type: 'json' };
export const CHAIN_ID = 97, DRAW_EVERY = 200, SEND_TIME = 300;
export const FUND = (process.env.NEXT_PUBLIC_FUND_ADDRESS || '0x9DdF84Bd3DC6f657538004C6fe35E9b90d3a539A') as string;
export const FUND_BLOCK = 150_924_000; // just before it was made
/** The fund on the front page. */
export const HOME = Number(process.env.NEXT_PUBLIC_HOME_FUND || 3);
const OURS = ['0x615cdAcA2C2Cd2BFfBb23cbd8DEbca975D8822cE', '0x8F41046d7d18347cd40CA048bFd50F470350c7a9', '0x917D0559852eBFDe77928f88CDE9fD9450c78B73', '0xF922AEBeD37f9D240F0DFC782460f09aF6F9ADB6'];
/** Our own test wallets, so the pages can say which funds and websites are ours. */
export const ours = (wallet: string) => OURS.includes(wallet);
export const EXPLORER = 'https://testnet.bscscan.com';
export const RPCS = ['https://bsc-testnet-rpc.publicnode.com', 'https://data-seed-prebsc-1-s1.bnbchain.org:8545'];
export const face = new Interface(abi);
export const providers = RPCS.map(u => new JsonRpcProvider(u, CHAIN_ID, { staticNetwork: true, batchMaxCount: 1 }));
export const at = (p: JsonRpcProvider) => new Contract(FUND, face, p);
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const inTime = <T,>(p: Promise<T>, ms: number) => { let t: any; return Promise.race([p, new Promise<never>((_, no) => { t = setTimeout(() => no(new Error('timeout')), ms); })]).finally(() => clearTimeout(t)) as Promise<T>; };
/** Asks one public server, then the other. A clear "no" from the contract is an answer, not a failure. */
export async function read<T>(ask: (p: JsonRpcProvider) => Promise<T>, ms = 9000): Promise<T> {
  let last: unknown;
  for (const p of providers) try { return await inTime(ask(p), ms); } catch (e) {
    if (isError(e, 'CALL_EXCEPTION') && e.data && e.data !== '0x') throw e;
    last = e;
  }
  throw last;
}
export const revertName = (e: any): string | undefined => {
  const d = e?.data ?? e?.info?.error?.data;
  if (typeof d !== 'string' || d.length < 10) return undefined;
  try { return face.parseError(d)?.name; } catch { return undefined; }
};
export type Terms = { root: string; pieces: number; odds: number; window: number; limit: number; endsAt: number; pay: string };
export type Site = { id: number; base: string; payee: string; approved: boolean; left: boolean; open: boolean; piece: number; passed: number; notProved: number; startedAt: number; lastBlock: number; lastProofMs: number; joinedMs: number };
export type Fund = { id: number; owner: string; open: number; left: string; terms: Terms };
export const validId = (s: unknown) => /^[1-9]\d{0,8}$/.test(String(s));

export async function getFund(id: number): Promise<Fund | null> {
  const f = await read(p => at(p).funds(id)); if (BigInt(f.owner) === 0n) return null;
  const t = f.terms;
  return { id, owner: f.owner, open: Number(f.open), left: String(f[2]), terms: { root: t.root, pieces: Number(t.pieces), odds: Number(t.odds), window: Number(t.window), limit: Number(t.limit), endsAt: Number(t.endsAt), pay: String(t.pay) } };
}
export async function getSite(id: number): Promise<(Site & { fund: number }) | null> {
  const s = await read(p => at(p).sites(id)); if (s[0] === 0n) return null;
  return { fund: Number(s[0]), id, payee: s[1], approved: s[2], left: s[3], open: s[4], piece: Number(s[5]), passed: Number(s[6]), notProved: Number(s[7]), startedAt: Number(s[8]), lastBlock: Number(s[9]), lastProofMs: Number(s[10]), joinedMs: Number(s[11]), base: s[12] };
}
/** What was true about a website at an older block. Only the slow server remembers that. */
export const siteThen = (id: number, block: number) => inTime(at(old).sites(id, { blockTag: block }), 12000).then(s => ({ approved: s[2] as boolean, left: s[3] as boolean, open: s[4] as boolean, passed: Number(s[6]), lastBlock: Number(s[9]) }));
export const leftThen = (fund: number, block: number) => inTime(at(old).funds(fund, { blockTag: block }), 12000).then(f => String(f[2]));
const fundOf = new Map<number, number>(); // a site never moves to another fund
export async function getSites(fund: number): Promise<Site[]> {
  const n = Number(await read(p => at(p).siteCount())), ids = Array.from({ length: n }, (_, i) => i + 1).filter(i => (fundOf.get(i) ?? fund) === fund), out: Site[] = [];
  for (let i = 0; i < ids.length; i += 8) for (const s of await Promise.all(ids.slice(i, i + 8).map(getSite))) if (s) { fundOf.set(s.id, s.fund); if (s.fund === fund) out.push(s); }
  return out;
}
const co = AbiCoder.defaultAbiCoder();
/** The same sum as the contract's drawn(). Works for old blocks too, which the contract itself can no longer see. */
export function drawOf(blockHash: string, site: number, t: { odds: number; pieces: number }) {
  const h = (w: string) => BigInt(keccak256(co.encode(['bytes32', 'address', 'uint256', 'string'], [blockHash, FUND, site, w])));
  return { yes: h('when') % BigInt(t.odds) === 0n, piece: Number(h('which') % BigInt(t.pieces)) };
}
/** The one draw that can be used now, if its block is finished. */
export const latestDraw = (head: number) => Math.floor((head - 1) / DRAW_EVERY) * DRAW_EVERY;

const blocks = new Map<number, { hash: string; time: number }>();
export async function block(n: number) {
  const c = blocks.get(n); if (c) return c;
  const b = await read(async p => { const b = await p.getBlock(n); if (!b?.hash) throw new Error('no block'); return b; });
  if (blocks.size > 4000) blocks.clear();
  const v = { hash: b.hash!, time: b.timestamp }; blocks.set(n, v); return v;
}
// The fast free servers keep about an hour of records. Older ones come from a slow server: 1,000 blocks, once a second.
const old = new JsonRpcProvider('https://97.rpc.thirdweb.com', CHAIN_ID, { staticNetwork: true, batchMaxCount: 1 });
let line: Promise<unknown> = Promise.resolve();
export async function logs(from: number, to: number, head: number): Promise<Log[]> {
  const f = { address: FUND, fromBlock: from, toBlock: Math.min(to, head) };
  if (from > head - 7900) try { return await inTime(providers[0].getLogs(f), 9000); } catch { /* ask the slow one */ }
  const mine = line.then(async () => {
    const out: Log[] = [];
    for (let a = f.fromBlock; a <= f.toBlock; a += 990) for (let k = 0; ; k++) try { out.push(...await inTime(old.getLogs({ ...f, fromBlock: a, toBlock: Math.min(a + 989, f.toBlock) }), 12000)); await sleep(700); break; } catch (e) { if (k > 1) throw e; await sleep(3000); }
    return out;
  });
  line = mine.catch(() => {}); return mine;
}
