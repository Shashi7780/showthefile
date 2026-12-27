// Asks Primus to prove the file that a running check wants. Only the contract decides which file, never the caller.
import { NextRequest, NextResponse } from 'next/server';
import { getSite, validId } from '@/lib/chain';
import { getView } from '@/lib/fetch';
import { fail, guard } from '@/lib/guard';
import { answer, busy, full } from '@/lib/prove';
export const maxDuration = 90;
export async function POST(req: NextRequest) {
  const g = guard(req, 'proof', 10); if (g) return g;
  const b = await req.json().catch(() => null); if (!validId(b?.site)) return fail('input', 400);
  const s = await getSite(Number(b.site)).catch(() => undefined); if (s === undefined) return fail('chain', 502);
  const v = s && await getView(s.fund, 0).catch(() => undefined); if (!s || !v) return fail('missing', 404);
  if (!s.open || Date.now() / 1000 > s.startedAt + v.fund.terms.window) return fail('closed', 409);
  if (!v.files) return fail('list', 409);
  if (full()) return fail('full', 503);
  if (busy()) return fail('busy', 503);
  try { return NextResponse.json(await answer(v.fund, s, v.files)); } catch (e) { const m = (e as Error)?.message; return fail(m === 'setup' || m === 'different' || m === 'quota' ? m : 'primus', m === 'different' ? 409 : 502); }
}
