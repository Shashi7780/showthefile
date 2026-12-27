'use client';
// Sending from the visitor's own wallet, and saying plainly what went wrong.
import { type TransactionReceipt } from 'ethers';
import { FUND, face, providers, read, revertName, sleep } from './chain.ts';
export type Eip1193 = { request(a: { method: string; params?: unknown[] }): Promise<any>; on?(e: string, f: (...a: any[]) => void): void; removeListener?(e: string, f: (...a: any[]) => void): void };
export type Signer = { address: string; wallet: Eip1193 };
/** "unknown" means it may still go through, so it must never be repeated blindly. */
export class Stop extends Error { constructor(public why: string, public detail = '') { super(why); } }
const isNo = (e: any) => [e?.code, e?.info?.error?.code, e?.error?.code].some(c => c === 4001 || c === 'ACTION_REJECTED');
const words = (e: any) => String(e?.info?.error?.message ?? e?.error?.message ?? e?.shortMessage ?? e?.message ?? '');
export async function send(s: Signer, name: string, args: unknown[], value = 0n): Promise<TransactionReceipt> {
  const data = face.encodeFunctionData(name, args), tx = { from: s.address, to: FUND, data, value };
  let gas: bigint, price: bigint, balance: bigint;
  try { [gas, price, balance] = await read(p => Promise.all([p.estimateGas(tx), p.getFeeData().then(f => f.gasPrice ?? 100_000_000n), p.getBalance(s.address)]), 15000); }
  catch (e) { const n = revertName(e); if (n) throw new Stop('refused', n); if (/insufficient funds/i.test(words(e))) throw new Stop('funds'); throw new Stop('chain'); }
  gas = gas * 13n / 10n; if (balance < value + gas * price) throw new Stop('funds');
  let hash: string;
  try { hash = await s.wallet.request({ method: 'eth_sendTransaction', params: [{ from: s.address, to: FUND, data, value: '0x' + value.toString(16), gas: '0x' + gas.toString(16) }] }); }
  catch (e) { if (isNo(e)) throw new Stop('rejected'); if (/insufficient funds/i.test(words(e))) throw new Stop('funds'); throw new Stop('unknown'); }
  for (const end = Date.now() + 90_000; Date.now() < end; await sleep(1500)) {
    const r = (await Promise.all(providers.map(p => p.getTransactionReceipt(hash).catch(() => null)))).find(Boolean);
    if (r) { if (r.status === 0) throw new Stop('refused'); return r; }
  }
  throw new Stop('unknown', hash);
}
export async function api<T>(url: string, body?: unknown): Promise<T> {
  let r: Response; try { r = await fetch(url, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new Stop('offline'); }
  const j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Stop(j?.error ?? 'server'), { data: j }); return j as T;
}
const SAY: Record<string, string> = {
  rejected: 'You closed the wallet request. Nothing was sent.', funds: 'This wallet does not have enough test BNB for this.', chain: 'The test network did not answer. Nothing was sent. Try again in a minute.',
  unknown: 'We lost sight of this transaction. It may still go through, so check your wallet before you try again.', offline: 'The connection was lost. Try again.', limit: 'Too many tries. Wait ten minutes, then try again.',
  busy: 'Primus is busy with other checks. Try again in a minute.', primus: 'Primus could not read this website just now. That can be Primus or the website. Try again in a minute.', setup: 'This server has no Primus account set up yet.',
  different: 'Primus read something else than the expected file. The website may change files on the way.', closed: 'There is no check running, or its time is over.', list: 'The file list for this fund was not found. Put mirror-files.json in the same folder.',
  already: 'This website is already in the fund with this wallet. There is nothing left to do.', quota: 'This app has no Primus proofs left, so nothing can be proved right now. Your files and wallet are fine.', full: 'This server has made all its proofs for today. Try again tomorrow.',
  missing: 'This fund does not exist.', ended: 'This fund has ended.', gone: 'No website is serving all the files right now. Ask the fund’s owner for the folder.', input: 'Something in the form is not right.',
};
const NO: Record<string, string> = {
  NotNow: 'The contract says this is not possible right now. Someone else may have done it first.', NotChosen: 'That draw is over. Wait for the next one.', NotOwner: 'Only the fund’s owner can do this.', Empty: 'There is no money left for this.',
  LimitReached: 'This website has reached its limit of paid checks.', OutsideWindow: 'The proof came too late.', WrongPiece: 'That is not the file the check asked for.', NotSignedByPrimus: 'The contract did not accept the proof.', BadAddress: 'The contract does not accept this web address.', BadSetup: 'The contract does not accept these settings.',
};
export const say = (e: unknown) => e instanceof Stop ? (e.why === 'refused' ? NO[e.detail] ?? 'The contract refused this.' : SAY[e.why] ?? 'Something went wrong. Try again.') : 'Something went wrong. Try again.';
