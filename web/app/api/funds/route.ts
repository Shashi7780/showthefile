import { NextResponse } from 'next/server';
import { at, getFund, read, type Fund } from '@/lib/chain';
import { fail } from '@/lib/guard';
export const dynamic = 'force-dynamic';
let kept: { at: number; v: { count: number; funds: Fund[] } } | undefined;
export async function GET() {
  try {
    if (!kept || Date.now() - kept.at > 10_000) {
      const count = Number(await read(p => at(p).fundCount())), ids = Array.from({ length: Math.min(count, 24) }, (_, i) => count - i);
      kept = { at: Date.now(), v: { count, funds: (await Promise.all(ids.map(getFund))).filter(f => f !== null) } };
    }
    return NextResponse.json(kept.v);
  } catch { return kept ? NextResponse.json(kept.v) : fail('chain', 502); }
}
