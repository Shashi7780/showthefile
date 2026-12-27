import { NextRequest, NextResponse } from 'next/server';
import { validId } from '@/lib/chain';
import { getView } from '@/lib/fetch';
import { fail } from '@/lib/guard';
import { noProofsLeft } from '@/lib/prove';
import { watched, watchState } from '@/lib/watch';
export const dynamic = 'force-dynamic'; export const maxDuration = 60;
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id'); if (!validId(id)) return fail('input', 400);
  try { const v = await getView(Number(id), req.nextUrl.searchParams.has('fresh') ? 1500 : 5000); return v ? NextResponse.json({ ...v, paused: await noProofsLeft(), watch: watched().includes(Number(id)) ? watchState().state : 'off' }) : fail('missing', 404); } catch { return fail('chain', 502); }
}
