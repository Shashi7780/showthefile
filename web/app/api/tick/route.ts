// Wakes the watcher. Safe for anyone to call: it does nothing unless chance has chosen a website, and runs once at a time.
// With ?quick it answers at once and works on afterwards, for schedulers that do not wait long.
import { after, NextRequest, NextResponse } from 'next/server';
import { tick, watchState } from '@/lib/watch';
export const dynamic = 'force-dynamic'; export const maxDuration = 120;
export async function POST(req: NextRequest) {
  if (!req.nextUrl.searchParams.has('quick')) return NextResponse.json(await tick());
  after(() => tick().then(() => {})); return NextResponse.json({ state: watchState().state });
}
