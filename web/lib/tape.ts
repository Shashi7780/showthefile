// Server only. What every draw in a stretch of time did, worked out from public blocks and the contract's records.
import { DRAW_EVERY, FUND_BLOCK, block, drawOf, face, latestDraw, logs, read, leftThen, siteThen } from './chain.ts';
import { getView } from './fetch.ts';
export const LENGTH = 36;
/** stopped: no check was possible, because of the website's limit or an empty fund. */
/** out: not in the fund yet, or not any more. rest: not asked. skipped: asked, but the check was never started. */
export type State = 'out' | 'stopped' | 'rest' | 'ready' | 'skipped' | 'running' | 'passed' | 'failed';
export type Draw = { block: number; time: number; state: State; piece?: number; tx?: string; proofMs?: number };
export type Tape = { from: number; end: number; now: number; latest: boolean; lanes: { site: number; draws: Draw[] }[] };
type Ev = { name: string; site: number; block: number; tx: string; by?: number };

export function build(sites: { id: number; approved: boolean; left: boolean; open: boolean; passed: number; lastBlock: number }[], terms: { odds: number; pieces: number; endsAt: number; limit: number }, bs: { n: number; hash: string; time: number }[], evs: Ev[], now: number, empty = false): Tape['lanes'] {
  const lastStart = Math.max(0, ...sites.map(s => s.lastBlock));
  return sites.map(s => {
    const mine = evs.filter(e => e.site === s.id), ap = mine.find(e => e.name === 'Approved')?.block ?? 0, le = mine.find(e => e.name === 'Left')?.block ?? (s.left || !s.approved ? 0 : Infinity);
    return { site: s.id, draws: bs.map(b => {
      const base = { block: b.n, time: b.time };
      const st = mine.find(e => e.name === 'Started' && e.by === b.n);
      if (st) {
        const next = mine.filter(e => (e.name === 'Passed' || e.name === 'NotProved') && e.block >= st.block).sort((x, y) => x.block - y.block)[0];
        const piece = drawOf(b.hash, s.id, terms).piece;
        return { ...base, piece, state: next ? (next.name === 'Passed' ? 'passed' : 'failed') : s.open && s.lastBlock === b.n ? 'running' : 'failed', tx: next?.tx ?? st.tx } as Draw;
      }
      if (b.n <= ap || b.n > le || b.time >= terms.endsAt) return { ...base, state: 'out' } as Draw;
      if (!s.open && ((s.passed >= terms.limit && b.n > s.lastBlock) || (empty && b.n > lastStart))) return { ...base, state: 'stopped' } as Draw;
      const d = drawOf(b.hash, s.id, terms);
      if (!d.yes) return { ...base, state: 'rest' } as Draw;
      return { ...base, piece: d.piece, state: b.n === now && !s.open && s.lastBlock < b.n ? 'ready' : 'skipped' } as Draw;
    }) };
  });
}
const kept = new Map<string, { at: number; v: Promise<Tape | null> }>();
export function getTape(id: number, end?: number): Promise<Tape | null> {
  const key = `${id}:${end ?? ''}`, c = kept.get(key);
  if (c && Date.now() - c.at < (end ? 600_000 : 8000)) return c.v;
  const v = (async () => {
    const view = await getView(id); if (!view) return null;
    const head = await read(p => p.getBlockNumber()), now = latestDraw(head), last = end ? Math.min(Math.floor(end / DRAW_EVERY) * DRAW_EVERY, now) : now;
    const ns = Array.from({ length: LENGTH }, (_, i) => last - DRAW_EVERY * (LENGTH - 1 - i)).filter(n => n >= FUND_BLOCK), bs: { n: number; hash: string; time: number }[] = [];
    for (let i = 0; i < ns.length; i += 6) bs.push(...await Promise.all(ns.slice(i, i + 6).map(async n => ({ n, ...await block(n) }))));
    if (!bs.length) return null;
    // A check may finish well after its draw, so look a little past the end.
    const evs = (await logs(ns[0], last === now ? head : last + 3000, head)).flatMap(l => { const p = face.parseLog(l); if (!p) return [];
      const site = p.name === 'Joined' ? 0 : Number(p.args.site ?? 0); return site ? [{ name: p.name, site, block: l.blockNumber, tx: l.transactionHash, by: p.name === 'Started' ? Number(p.args.causedBy) : undefined }] : []; });
    // For an older stretch, use what was true at its end, not what is true today.
    const sites = [];
    for (const s of view.sites) sites.push(last === now ? s : { ...s, ...await siteThen(s.id, last) });
    const left = last === now ? view.fund.left : await leftThen(id, last), empty = BigInt(left) < BigInt(view.fund.terms.pay);
    return { from: ns[0], end: last, now, latest: last === now, lanes: build(sites, view.fund.terms, bs, evs, now, empty) };
  })();
  if (kept.size > 300) kept.clear();
  kept.set(key, { at: Date.now(), v }); v.catch(() => kept.delete(key)); return v;
}
