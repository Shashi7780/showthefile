// Looks at a website that wants to join, then asks Primus to prove its wallet file and to try its biggest file.
import { NextRequest, NextResponse } from 'next/server';
import { getAddress, isAddress } from 'ethers';
import { at, read, validId } from '@/lib/chain';
import { getFile, getView, listOf, sha } from '@/lib/fetch';
import { fail, guard } from '@/lib/guard';
import { busy, full, noProofsLeft, prove } from '@/lib/prove';
import { goodBase, WALLET_FILE } from '@/lib/set';
export const maxDuration = 120;
export async function POST(req: NextRequest) {
  const g = guard(req, 'join', 12); if (g) return g;
  const b = await req.json().catch(() => null);
  if (!b || !validId(b.fund) || !isAddress(b.payee) || !goodBase(b.base)) return fail('input', 400);
  const payee = getAddress(b.payee), v = await getView(Number(b.fund)).catch(() => undefined);
  if (v === undefined) return fail('chain', 502); if (!v) return fail('missing', 404);
  if (v.fund.terms.endsAt <= Date.now() / 1000) return fail('ended', 409);
  // Its address and wallet are public, so without this anyone could make us spend proofs on it again and again.
  if (v.sites.some(s => s.base === b.base && s.payee === payee)) return fail('already', 409);
  const files = await listOf(v.fund, [{ base: b.base }, ...v.sites]); if (!files) return fail('list', 409);
  const text: string = await read(p => at(p).walletFile(v.fund.id, payee)).catch(() => ''); if (!text) return fail('chain', 502);
  // A plain look first. It is free, and it says exactly which file is wrong.
  const look = async (name: string, ok: (b: Buffer) => boolean) => { try { const f = await getFile(b.base, name); return { name, state: f.status !== 200 ? `answered ${f.status}` : ok(f.body) ? 'ok' : 'different' }; } catch (e) { return { name, state: (e as Error).message === 'too slow' ? 'too slow' : 'no answer' }; } };
  let lineEnd = false; const seen = [await look(WALLET_FILE, x => { const t = x.toString('utf8'); lineEnd = t === text + '\n'; return lineEnd || t === text; })];
  for (let i = 0; i < files.length; i += 6) seen.push(...await Promise.all(files.slice(i, i + 6).map(p => look(p.name, x => sha(x) === p.sha256))));
  const wrong = seen.filter(s => s.state !== 'ok'); if (wrong.length) return NextResponse.json({ error: 'files', wrong, total: seen.length }, { status: 409 });
  if (await noProofsLeft()) return fail('quota', 503);
  if (full()) return fail('full', 503);
  if (busy()) return fail('busy', 503);
  try {
    const big = [...files].sort((x, y) => y.size - x.size)[0], t = await prove(b.base + big.name, payee);
    if (t.sha256 !== big.sha256) return fail('different', 409);
    const w = await prove(b.base + WALLET_FILE, payee);
    return NextResponse.json({ payee, base: b.base, lineEnd, timestampMs: w.timestampMs, signature: w.signature });
  } catch (e) { const m = (e as Error)?.message; return fail(m === 'setup' || m === 'quota' ? m : 'primus', 502); }
}
