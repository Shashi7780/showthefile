// Server only: the one place that uses the Primus app secret.
import { createRequire } from 'module';
import { sleep, type Fund, type Site } from './chain.ts';
import { tree, type Piece } from './set.ts';
let kit: Promise<any> | undefined, line: Promise<unknown> = Promise.resolve(), waiting = 0, lastEnd = 0;
export const busy = () => waiting >= 4;
// One proof takes 7 to 10 seconds of processor time (measured 27 December 2026). Vercel's free plan has 4 hours a month,
// so there each running copy makes at most 40 a day. PROOFS_PER_DAY changes that. 0 means no limit.
const MOST = Number(process.env.PROOFS_PER_DAY ?? (process.env.VERCEL ? 40 : 0)); let made: number[] = [];
export const full = () => { made = made.filter(t => Date.now() - t < 86_400_000); return MOST > 0 && made.length >= MOST; };
/** Primus gives each App ID a number of proofs, 100 for free. True only when Primus says that none are left. */
let asked: { at: number; none: Promise<boolean> } | undefined;
export function noProofsLeft() {
  const appId = process.env.PRIMUS_APP_ID; if (!appId) return Promise.resolve(false);
  if (!asked || Date.now() - asked.at > 60_000) {
    const { getAppQuote } = createRequire(import.meta.url)('@primuslabs/zktls-core-sdk/dist/api');
    asked = { at: Date.now(), none: Promise.race([getAppQuote({ appId }), sleep(4000)]).then((r: any) => r?.rc === 0 && !!r.result && !(Number(r.result.remainingQuota) > 0), () => false) };
  }
  return asked.none;
}
const spent = (e: any) => ['-1002003', '-1002004', '-1002005'].includes(String(e?.code));
async function start() {
  const id = process.env.PRIMUS_APP_ID, secret = process.env.PRIMUS_APP_SECRET;
  if (!id || !secret) throw new Error('setup');
  const { PrimusCoreTLS } = createRequire(import.meta.url)('@primuslabs/zktls-core-sdk'), z = new PrimusCoreTLS();
  // The hub sometimes shows a secret without its first zero.
  await z.init(id, /^0x[0-9a-f]{63}$/i.test(secret) ? '0x0' + secret.slice(2) : secret, 'wasm');
  return z;
}
export type Proof = { timestampMs: number; signature: string; sha256: string };
/** Primus signs the file's fingerprint only. Its kit makes one proof at a time and needs a short rest between two. */
export async function prove(url: string, payee: string, tries = 2): Promise<Proof> {
  waiting++;
  const mine = line.then(async () => {
    for (let i = 1; ; i++) try {
      if (full()) throw new Error('full');
      if (await noProofsLeft()) throw new Error('quota');
      made.push(Date.now());
      await sleep(Math.max(0, lastEnd + 4000 - Date.now()));
      const z = await (kit ??= start().catch(e => { kit = undefined; throw e; }));
      const r = z.generateRequestParams({ url, method: 'GET', header: {}, body: '' }, [{ keyName: 'piece', parseType: 'json', parsePath: '$' }], payee);
      r.setAttMode({ algorithmType: 'proxytls' }); r.setAttConditions([[{ field: 'piece', op: 'SHA256' }]]);
      const a = await z.startAttestation(r, 35_000);
      return { timestampMs: Number(a.timestamp), signature: a.signatures[0] as string, sha256: String(JSON.parse(a.data)['SHA256($)']) };
    } catch (e) { if (spent(e)) throw new Error('quota'); if (i >= tries || ['setup', 'full', 'quota'].includes((e as Error)?.message)) throw e; } finally { lastEnd = Date.now(); }
  });
  line = mine.catch(() => {});
  try { return await mine; } finally { waiting--; }
}
export type Answer = { name: string; sha256Hash: string; path: string[]; timestampMs: number; signature: string };
const ready = new Map<string, Promise<Answer>>();
/** The answer the contract wants for the check that is running. Asked again, it gives the same proof, so no proof is wasted. */
export function answer(f: Fund, s: Site, files: Piece[]): Promise<Answer> {
  const k = `${s.id} ${s.startedAt}`, had = ready.get(k); if (had) return had;
  if (ready.size > 200) ready.clear();
  const a = make(f, s, files); ready.set(k, a); a.catch(() => ready.delete(k)); return a;
}
async function make(f: Fund, s: Site, files: Piece[]): Promise<Answer> {
  const p = files[s.piece], a = await prove(s.base + p.name, s.payee);
  if (a.sha256 !== p.sha256) throw new Error('different');
  return { name: p.name, sha256Hash: '0x' + p.sha256, path: tree(files).path(s.piece), timestampMs: a.timestampMs, signature: a.signature };
}
