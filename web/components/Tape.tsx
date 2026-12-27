'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { View } from '@/lib/fetch';
import type { Draw, Tape as T } from '@/lib/tape';
import { EXPLORER, FUND_BLOCK } from '@/lib/chain';
import { api, say } from '@/lib/flow';
import { bnb, host, hour, when } from '@/lib/words';

export const siteName = (b: string) => host(b).split('/')[0];
/** The signature of the whole app: every draw in a row, one lane per website. */
export function Tape({ view }: { view: View }) {
  const id = view.fund.id, sites = view.sites.filter(s => s.approved && !s.left).concat(view.sites.filter(s => s.approved && s.left)).slice(0, 8);
  const [tape, setTape] = useState<T | null>(null), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false), [site, setSite] = useState(sites[0]?.id ?? 0), [n, setN] = useState<number | null>(null);
  const end = useRef<number | undefined>(undefined), touched = useRef(false), turn = useRef(0);
  const load = useCallback(async (to?: number, pick?: number) => {
    const mine = ++turn.current; end.current = to; if (to) setBusy(true);
    try { const t = await api<T>(`/api/tape?fund=${id}${to ? `&end=${to}` : ''}`); if (mine !== turn.current) return; setTape(t); setProblem('');
      if (pick) setN(pick); else if (!touched.current) { const l = t.lanes.flatMap(l => l.draws.filter(d => d.state === 'passed').map(d => ({ s: l.site, d }))).sort((a, b) => b.d.block - a.d.block)[0]; if (l) { setSite(l.s); setN(l.d.block); } else setN(t.end); }
    } catch (e) { if (mine === turn.current) setProblem(say(e)); } finally { if (mine === turn.current) setBusy(false); }
  }, [id]);
  useEffect(() => { load(); const t = setInterval(() => { if (!end.current && document.visibilityState === 'visible') load(); }, 20_000); return () => clearInterval(t); }, [load]);
  const lanes = tape ? sites.map(s => ({ s, draws: tape.lanes.find(l => l.site === s.id)?.draws ?? [] })) : [], blocks = tape?.lanes[0]?.draws.map(d => d.block) ?? [];
  const at = Math.max(0, n === null ? blocks.length - 1 : blocks.indexOf(n) < 0 ? blocks.length - 1 : blocks.indexOf(n)), S = sites.find(s => s.id === site) ?? sites[0], d = lanes.find(l => l.s.id === S?.id)?.draws[at];
  const pick = (s: number, i: number) => { touched.current = true; setSite(s); setN(blocks[i]); };
  const lastCheck = Math.max(0, ...sites.filter(s => s.passed + s.notProved > 0).map(s => s.lastBlock)), step = 36 * 200;
  if (!sites.length) return <section className="tape"><div className="w"><p className="read"><b>No websites yet</b><span>The tape starts when the fund’s owner approves a website.</span></p></div></section>;
  return (
    <section className="tape" aria-label="Draws"><div className="w">
      <div className="read" aria-live="polite">{S && d ? <Read d={d} name={siteName(S.base)} file={d.piece === undefined ? '' : view.files?.[d.piece]?.name ?? `File ${d.piece + 1}`} pay={bnb(view.fund.terms.pay)} /> : <><b>{problem ? 'No answer' : 'Reading the draws'}</b><span>{problem || 'This takes a few seconds.'}</span></>}</div>
      <div aria-busy={busy} className={busy ? 'lanes old' : 'lanes'}>
        {(tape ? lanes : sites.map(s => ({ s, draws: [] as Draw[] }))).map(({ s, draws }) => (
          <div className="lane" key={s.id}><button className="who" aria-pressed={s.id === S?.id} onClick={() => { touched.current = true; setSite(s.id); }}>{siteName(s.base)}</button>
            <div className="t" onClick={e => { const i = (e.target as HTMLElement).dataset.i; if (i) pick(s.id, +i); }}>{draws.map((d, i) => <i key={d.block} data-i={i} className={d.state + (i === at && s.id === S?.id ? ' sel' : '')} />)}</div></div>))}
      </div>
      {blocks.length > 1 && <div className="ctl"><input type="range" id="draw" min={0} max={blocks.length - 1} value={at} onChange={e => pick(S!.id, +e.target.value)} aria-label="Look back through the draws" aria-valuetext={d ? `${hour(d.time)}, ${STATE[d.state]}` : ''} style={{ width: `calc(100% - ${100 / blocks.length}% + 16px)`, marginLeft: `calc(${50 / blocks.length}% - 8px)` }} />
        <div className="ends"><span>{when(tape!.lanes[0].draws[0].time)}</span><span>{tape!.latest ? 'now' : when(tape!.lanes[0].draws.at(-1)!.time)}</span></div></div>}
      <div className="row under">
        {tape && tape.end - step >= FUND_BLOCK && <button className="dark" disabled={busy} onClick={() => { touched.current = true; load(tape.end - step); }}>Earlier</button>}
        {tape && !tape.latest && <button className="dark" disabled={busy} onClick={() => { touched.current = true; tape.end + step >= tape.now ? load() : load(tape.end + step); }}>Later</button>}
        {tape && !tape.latest && <button className="dark" disabled={busy} onClick={() => { touched.current = false; load(); }}>Now</button>}
        {tape && lastCheck > 0 && (lastCheck < tape.from || lastCheck > tape.end) && <button className="dark" disabled={busy} onClick={() => { const s = sites.find(s => s.lastBlock === lastCheck)!; touched.current = true; setSite(s.id); load(Math.min(lastCheck + 12 * 200, tape.now), lastCheck); }}>Go to the last check</button>}
        {busy && <span role="status">Reading older records. This can take 15 seconds.</span>}{problem && tape && <span role="status">{problem}</span>}
      </div>
      <ul className="key"><li><i className="passed" />Shown, payment credited</li><li><i className="failed" />Started, not proved</li><li><i className="skipped" />Asked, but the check was never started</li><li><i className="running" />Asked now</li><li><i className="rest" />Not asked</li></ul>
    </div></section>
  );
}
const STATE: Record<Draw['state'], string> = { out: 'not in the fund', stopped: 'no check possible', rest: 'not asked', ready: 'asked now', skipped: 'asked, not started', running: 'check running', passed: 'shown', failed: 'not proved' };
function Read({ d, name, file, pay }: { d: Draw; name: string; file: string; pay: string }) {
  const see = d.tx && <a href={`${EXPLORER}/tx/${d.tx}`}>See the transaction</a>, t = hour(d.time);
  if (d.state === 'passed') return <><b>{file}</b><span>Shown by {name}, drawn at {t}. {pay} test BNB credited. {see}</span></>;
  if (d.state === 'running') return <><b>{file}</b><span>{name} was asked at {t}. Waiting for the proof. {see}</span></>;
  if (d.state === 'failed') return <><b>{file}</b><span>{name} was asked at {t}, but it was not proved in time. The cause can be the website, Primus, or that nobody sent the proof. {see}</span></>;
  if (d.state === 'ready') return <><b>{file}</b><span>{name} has just been drawn, at {t}. The check can start now.</span></>;
  if (d.state === 'skipped') return <><b>{file}</b><span>Drawn for {name} at {t}. The check was never started, so nothing was credited.</span></>;
  if (d.state === 'stopped') return <><b>No check</b><span>At {t}, {name} had reached its limit of paid checks, or the fund had no money for another one.</span></>;
  if (d.state === 'out') return <><b>Not in the fund</b><span>{name} was not taking part at {t}.</span></>;
  return <><b>No file</b><span>Chance did not ask {name} at {t}.</span></>;
}
