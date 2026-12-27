import { NextRequest, NextResponse } from 'next/server';
export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const seen = new Map<string, number[]>();
/** Refuses other websites' pages, and more than `max` requests in ten minutes from one address. */
export function guard(req: NextRequest, what: string, max: number) {
  const from = req.headers.get('sec-fetch-site');
  if (from && from !== 'same-origin') return fail('origin', 403);
  const who = what + (req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'), now = Date.now(), recent = (seen.get(who) ?? []).filter(t => now - t < 600_000);
  if (recent.length >= max) return fail('limit', 429);
  if (seen.size > 5000) seen.clear();
  seen.set(who, [...recent, now]); return null;
}
