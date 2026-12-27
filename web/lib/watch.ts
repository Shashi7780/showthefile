// Server only. Starts checks that chance has chosen, gets them proved, and clears the ones that ran out of time.
// It can only do what anyone can do. Its wallet pays the network fee and can never receive a website's money.
import { Contract, Transaction, Wallet, type TransactionReceipt } from 'ethers';
import { FUND, HOME, SEND_TIME, block, drawOf, face, latestDraw, providers, read, revertName, sleep } from './chain.ts';
import { getView } from './fetch.ts';
import { answer, noProofsLeft } from './prove.ts';
export const watched = () => (process.env.WATCH_FUNDS || String(HOME)).split(',').map(Number).filter(n => n > 0).slice(0, 10);
export type Did = { site: number; did: string; tx?: string };
let running: Promise<{ did: Did[]; state: string }> | undefined, lastAt = 0, lastState = 'new';
export const watchState = () => ({ state: process.env.WATCH_KEY ? lastState : 'off', at: lastAt });
const LOW = 20_000_000_000_000n; // about one check's fee

async function push(w: Wallet, name: string, args: unknown[]): Promise<TransactionReceipt> {
  const p = providers[0], c = new Contract(FUND, face, w), tx = await c[name].populateTransaction(...args);
  const [gas, price, nonce] = await Promise.all([p.estimateGas({ ...tx, from: w.address }), p.getFeeData().then(f => f.gasPrice ?? 100_000_000n), p.getTransactionCount(w.address, 'pending')]);
  const raw = await w.signTransaction({ ...tx, gasLimit: gas * 13n / 10n, gasPrice: price, nonce, chainId: 97, type: 0 }), hash = Transaction.from(raw).hash!;
  // Free servers sometimes drop a transaction, so both get it.
  const r = await Promise.allSettled(providers.map(q => q.send('eth_sendRawTransaction', [raw])));
  if (r.every(x => x.status === 'rejected') && !r.some(x => /known|already/i.test(String((x as PromiseRejectedResult).reason?.error?.message)))) throw new Error('not sent');
  for (let i = 0; i < 30; i++) { const m = (await Promise.all(providers.map(q => q.getTransactionReceipt(hash).catch(() => null)))).find(Boolean); if (m) { if (!m.status) throw new Error('refused'); return m; } await sleep(1000); }
  throw new Error('no receipt');
}
async function round(ends: number) {
  const did: Did[] = [], key = process.env.WATCH_KEY; if (!key) return { did, state: 'off' };
  const w = new Wallet(key, providers[0]); const none = await noProofsLeft(); let state = none ? 'quota' : 'watching';
  for (const id of watched()) {
    const v = await getView(id, 0); if (!v?.files) continue;
    const t = v.fund.terms, open = v.sites.filter(s => s.open).map(s => ({ s, piece: s.piece, startedAt: s.startedAt }));
    const safe = async (site: number, what: () => Promise<void>) => { try { await what(); } catch (e) { did.push({ site, did: 'stopped: ' + (revertName(e) ?? String((e as Error)?.message ?? 'Primus').slice(0, 60)) }); } };
    // First start everything that is chosen: a draw lasts about 90 seconds. Proving comes after, because it has minutes.
    for (const s of v.sites.filter(s => s.approved && !s.open && !s.left && s.passed < t.limit)) await safe(s.id, async () => {
      if (none || Date.now() / 1000 >= t.endsAt || BigInt(v.fund.left) < BigInt(t.pay)) return;
      const n = latestDraw(await read(p => p.getBlockNumber())); if (n <= s.lastBlock || !drawOf((await block(n)).hash, s.id, t).yes) return;
      if (await read(p => p.getBalance(w.address)) < LOW) { state = 'empty'; return; }
      const m = await push(w, 'start', [s.id, n]); did.push({ site: s.id, did: 'started', tx: m.hash });
      const e = m.logs.map(l => face.parseLog(l)).find(l => l?.name === 'Started')!; // from our own receipt: other servers may lag
      open.push({ s, piece: Number(e.args.piece), startedAt: Number(e.args.answerBy) - t.window });
    });
    for (const { s, piece, startedAt } of open.sort((x, y) => x.startedAt - y.startedAt)) {
      if (Date.now() > ends) return { did, state };
      await safe(s.id, async () => {
        const now = Date.now() / 1000;
        if (now > startedAt + t.window + SEND_TIME) did.push({ site: s.id, did: 'not proved', tx: (await push(w, 'clear', [s.id])).hash });
        else if (!none && now <= startedAt + t.window) did.push({ site: s.id, did: 'passed', tx: (await push(w, 'prove', [s.id, await answer(v.fund, { ...s, piece, startedAt }, v.files!)])).hash });
      });
    }
  }
  return { did, state };
}
/** One round at a time, at most every 10 seconds, however many people ask. */
export function tick(seconds = 75) {
  if (running) return running;
  if (Date.now() - lastAt < 10_000) return Promise.resolve({ did: [] as Did[], state: lastState });
  lastAt = Date.now();
  return running = round(Date.now() + seconds * 1000).then(r => { lastState = r.state; return r; }, () => { lastState = 'trouble'; return { did: [] as Did[], state: 'trouble' }; }).finally(() => { running = undefined; lastAt = Date.now(); });
}
