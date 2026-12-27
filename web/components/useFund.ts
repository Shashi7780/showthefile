'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { View } from '@/lib/fetch';
import { api, say } from '@/lib/flow';
export type Live = View & { watch: string; paused?: boolean };
export function useFund(id: number) {
  const [view, setView] = useState<Live | null>(null), [problem, setProblem] = useState(''), had = useRef(false);
  const load = useCallback(async (fresh = false) => { try { setView(await api<Live>(`/api/fund?id=${id}${fresh ? '&fresh' : ''}`)); had.current = true; setProblem(''); } catch (e) { if (!had.current) setProblem(say(e)); } }, [id]);
  useEffect(() => { load(); const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 15_000); return () => clearInterval(t); }, [load]);
  // An open page also wakes the watcher, which may start a check that chance has chosen.
  const on = !!view && view.watch !== 'off';
  useEffect(() => { if (!on) return; const go = () => { if (document.visibilityState === 'visible') fetch('/api/tick', { method: 'POST' }).catch(() => {}); }; go(); const t = setInterval(go, 30_000); return () => clearInterval(t); }, [on]);
  return { view, problem, load };
}
/** Runs one action at a time and keeps its last message on screen. */
export function useRun() {
  const [busy, setBusy] = useState(false), [note, setNote] = useState<{ text: string; bad?: boolean; good?: boolean } | null>(null);
  const run = useCallback(async (what: (tell: (t: string) => void) => Promise<string | void>) => { setBusy(true); setNote(null); try { const t = await what(text => setNote({ text })); setNote(t ? { text: t, good: true } : null); } catch (e) { setNote({ text: say(e), bad: true }); } finally { setBusy(false); } }, []);
  return { busy, note, run, setNote };
}
