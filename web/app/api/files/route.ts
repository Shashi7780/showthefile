// The fund's files, so a new website can host them. Every byte is checked against the fund's fingerprints first.
import { NextRequest, NextResponse } from 'next/server';
import { validId } from '@/lib/chain';
import { getFile, getView, sha } from '@/lib/fetch';
import { fail, guard } from '@/lib/guard';
export const dynamic = 'force-dynamic'; export const maxDuration = 60;
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('fund'); if (!validId(id)) return fail('input', 400);
  const g = guard(req, 'files', 12); if (g) return g;
  const v = await getView(Number(id)).catch(() => undefined); if (v === undefined) return fail('chain', 502);
  if (!v?.files) return fail('missing', 404);
  const out: { name: string; data: string }[] = [], from = v.sites.filter(s => !s.left).slice(0, 5);
  for (let i = 0; i < v.files.length; i += 6) out.push(...(await Promise.all(v.files.slice(i, i + 6).map(async p => {
    for (const s of from) try { const f = await getFile(s.base, p.name); if (f.status === 200 && sha(f.body) === p.sha256) return [{ name: p.name, data: f.body.toString('base64') }]; } catch { /* next website */ }
    return [];
  }))).flat());
  return out.length === v.files.length ? NextResponse.json({ list: v.files, files: out }) : fail('gone', 409);
}
