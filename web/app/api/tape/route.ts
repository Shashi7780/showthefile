import { NextRequest, NextResponse } from 'next/server';
import { validId } from '@/lib/chain';
import { fail, guard } from '@/lib/guard';
import { getTape } from '@/lib/tape';
export const dynamic = 'force-dynamic'; export const maxDuration = 60;
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, id = q.get('fund'), end = q.get('end');
  if (!validId(id) || (end !== null && !validId(end))) return fail('input', 400);
  if (end) { const g = guard(req, 'old', 40); if (g) return g; }
  try { const t = await getTape(Number(id), end ? Number(end) : undefined); return t ? NextResponse.json(t) : fail('missing', 404); } catch { return fail('chain', 502); }
}
