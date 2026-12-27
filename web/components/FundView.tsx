'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { formatEther, parseEther } from 'ethers';
import { SEND_TIME, at, ours, read, type Site } from '@/lib/chain';
import { api, send, Stop, type Signer } from '@/lib/flow';
import type { Answer } from '@/lib/prove';
import type { Tape as T } from '@/lib/tape';
import { bnb, day, host, often, short, when } from '@/lib/words';
import { title } from './Home';
import { Note } from './Note';
import { Tape, siteName } from './Tape';
import { useFund, useRun, type Live } from './useFund';
import { NeedWallet, useWallet } from './Wallet';

export function FundView({ id }: { id: number }) {
  const { view, problem, load } = useFund(id), t = view?.fund.terms;
  if (!view || !t) return <div className="w head"><h1>{problem ? 'No fund to show' : title(id)}</h1><p role="status">{problem || 'Reading the fund.'}</p>{problem && <p><Link href="/">Back to the start</Link></p>}</div>;
  const ended = t.endsAt <= Date.now() / 1000, passed = view.sites.reduce((s, x) => s + x.passed, 0);
  return <>
    <div className="w head"><h1>{title(id)}</h1><p>{t.pieces} public {t.pieces === 1 ? 'file' : 'files'}. Each website is asked {often(t.odds)}, by chance. {ended ? `The fund ended on ${day(t.endsAt)}.` : `The fund runs until ${day(t.endsAt)}.`}</p>
      {ours(view.fund.owner) && <p>We opened this fund ourselves, to test the whole path.</p>}
      {!ended && <div className="row"><Link className="b" href={`/f/${id}/host`}>Host these files</Link></div>}</div>
    <Tape view={view} />
    <div className="w"><dl className="nums" style={{ marginBlock: 0 }}>{[[bnb(view.fund.left), 'test BNB left'], [bnb(t.pay), 'test BNB per pass'], [String(passed), passed === 1 ? 'pass so far' : 'passes so far'], [`${Math.round(t.window / 60)} min`, 'to be proved']].map(([b, s]) => <div key={s}><dt className="none">{s}</dt><dd style={{ margin: 0 }}><b>{b}</b>{s}</dd></div>)}</dl></div>
    <div className="w sec"><h2>Websites</h2><Sites view={view} load={load} /></div>
    <div className="w sec two"><div className="stack"><h2>Files</h2>{view.files ? <ul className="names">{view.files.map(f => { const s = view.sites.find(s => s.approved && !s.left); return <li key={f.name}>{s ? <a href={s.base + f.name} rel="noreferrer">{f.name}</a> : f.name}</li>; })}</ul> : <p>The names appear when a website with the folder joins. The contract already holds their fingerprints.</p>}</div>
      <div className="stack"><h2>Checks</h2><Checks view={view} load={load} ended={ended} /></div></div>
    <div className="w sec two"><Money view={view} load={load} ended={ended} /><div className="stack"><h2>Who runs it</h2><p>Opened by {short(view.fund.owner)}. The owner chooses which websites are checked. The owner cannot stop a payment that was earned, or take money out before the end date.</p></div></div>
  </>;
}

function Sites({ view, load }: { view: Live; load: (f?: boolean) => Promise<void> }) {
  const w = useWallet(), r = useRun(), me = w.address, owner = me === view.fund.owner, live = view.sites.filter(s => s.approved && !s.left), gone = view.sites.filter(s => s.left), wait = view.sites.filter(s => !s.approved && !s.left);
  const act = (name: string, args: unknown[], done: string) => r.run(async tell => { if (!w.signer) { if (w.address) await w.switchNetwork(); throw new Stop('input'); } tell('Confirm it in your wallet.'); await send(w.signer, name, args); await load(true); return done; });
  const card = (s: Site) => <li className="card" key={s.id}><h3>{siteName(s.base)}</h3><a href={s.base} rel="noreferrer">{host(s.base)}</a>
    <p>{s.passed} shown, {s.notProved} not proved.{s.open ? ' A check is running now.' : s.startedAt ? ` Last check ${when(s.startedAt)}.` : s.approved ? ' Not asked yet.' : ''}{s.passed >= view.fund.terms.limit ? ' It has reached its limit of paid checks.' : ''}</p><p className="soft">Paid to {short(s.payee)}{me === s.payee ? ', which is you' : ''}.{ours(s.payee) ? ' This is our own test website.' : ''}</p>
    {(owner || me === s.payee) && !s.left && <div className="row">{owner && !s.approved && <button className="small" disabled={r.busy} onClick={() => act('approve', [s.id, s.payee], `${siteName(s.base)} is in. Its draws start now.`)}>Approve</button>}
      <End busy={r.busy} name={siteName(s.base)} go={() => act('endSite', [s.id], `${siteName(s.base)} is out of the fund.`)} /></div>}</li>;
  return <><Note note={r.note} />{live.length ? <ul className="list two" style={{ gap: 12 }}>{live.map(card)}</ul> : <p>No website has been approved yet.</p>}
    {wait.length > 0 && <><h3>Waiting for the owner</h3><p className="soft">These websites proved that they serve the files and named their own wallet. Look at each one before you approve it.</p><ul className="list two" style={{ gap: 12 }}>{wait.slice(0, 40).map(card)}</ul></>}
    {gone.length > 0 && <details><summary>{gone.length} left the fund</summary><ul className="list">{gone.slice(0, 40).map(card)}</ul></details>}</>;
}
/** Ending is for good, so it asks once more, in place. */
function End({ busy, name, go }: { busy: boolean; name: string; go: () => void }) {
  const [sure, setSure] = useState(false);
  return sure ? <><span>This cannot be undone.</span><button className="small" disabled={busy} onClick={() => { setSure(false); go(); }}>Yes, end it</button><button className="small q" onClick={() => setSure(false)}>Keep it</button></> : <button className="small q" disabled={busy} onClick={() => setSure(true)} aria-label={`End checks of ${name}`}>End its checks</button>;
}

function Checks({ view, load, ended }: { view: Live; load: (f?: boolean) => Promise<void>; ended: boolean }) {
  const [tape, setTape] = useState<T | null>(null), r = useRun(), w = useWallet(), now = Date.now() / 1000;
  useEffect(() => { const go = () => { if (document.visibilityState === 'visible') api<T>(`/api/tape?fund=${view.fund.id}`).then(setTape).catch(() => {}); }; go(); const t = setInterval(go, 12_000); return () => clearInterval(t); }, [view.fund.id]);
  const t = view.fund.terms, enough = BigInt(view.fund.left) >= BigInt(t.pay);
  const open = view.paused ? [] : view.sites.filter(s => s.open && now <= s.startedAt + t.window), late = view.sites.filter(s => s.open && now > s.startedAt + t.window + SEND_TIME);
  const paused = !!view.paused, ready = paused || ended || !enough ? [] : view.sites.filter(s => !s.open && !s.left && s.passed < t.limit && tape?.lanes.find(l => l.site === s.id)?.draws.at(-1)?.state === 'ready');
  const prove = async (s: Site, g: Signer, tell: (t: string) => void) => { tell('Primus is reading the file. This takes about 15 seconds.'); const a = await api<Answer>('/api/proof', { site: s.id }); tell('Proved. Confirm the second step in your wallet.'); await send(g, 'prove', [s.id, a]); await load(true); return `${siteName(s.base)} showed ${a.name}. The payment is credited to its wallet.`; };
  const say = { watching: 'Our server is watching the draws while this page is open.', new: 'Our server is starting to watch the draws.', empty: 'Our server has run out of test BNB for fees. Anyone can start checks with their own wallet.', trouble: 'Our server had a problem in its last round. Anyone can start checks with their own wallet.' }[view.watch] ?? 'This website does not start checks by itself. Our watcher may run elsewhere, and anyone can start checks with their own wallet.';
  return <>{paused ? <p><b>Checks are paused.</b> This app has used all its Primus proofs. Until Primus gives it more, draws show as asked but never started. Earlier payments are safe.</p> : <p>{say} The website is paid, whoever starts the check.</p>}
    {!paused && !ready.length && !open.length && !late.length && <p className="soft">{ended ? 'The fund has ended, so there are no new checks.' : !enough ? 'The fund has too little money for another check.' : 'Nothing to do right now. The next draw comes within 90 seconds.'}</p>}
    {ready.length + open.length + late.length > 0 && <NeedWallet why="Connect a wallet to do this step yourself.">
      {ready.map(s => <button key={s.id} disabled={r.busy} onClick={() => r.run(async tell => { tell('Confirm the first step in your wallet.'); await send(w.signer!, 'start', [s.id, tape!.now]); await load(true); return prove(s, w.signer!, tell); })}>Start the check of {siteName(s.base)}</button>)}
      {open.map(s => <button key={s.id} disabled={r.busy} onClick={() => r.run(tell => prove(s, w.signer!, tell))}>Prove {siteName(s.base)}</button>)}
      {late.map(s => <button key={s.id} className="q" disabled={r.busy} onClick={() => r.run(async tell => { tell('Confirm it in your wallet.'); await send(w.signer!, 'clear', [s.id]); await load(true); return 'Cleared. The money is back in the fund.'; })}>Clear the late check of {siteName(s.base)}</button>)}
    </NeedWallet>}<Note note={r.note} /></>;
}

function Money({ view, load, ended }: { view: Live; load: (f?: boolean) => Promise<void>; ended: boolean }) {
  const w = useWallet(), r = useRun(), [amount, setAmount] = useState(''), [owed, setOwed] = useState(0n), me = w.address, owner = me === view.fund.owner;
  const look = () => { if (me) read(p => at(p).owed(me)).then(x => setOwed(BigInt(x))).catch(() => {}); else setOwed(0n); };
  useEffect(look, [me, view]);
  return <div className="stack"><h2>Money</h2>
    {!ended && <p>Anyone can add test BNB. You cannot take it back. What is left at the end goes to the fund’s owner.</p>}{ended && <p>The fund has ended. {owner ? 'What is left can go back to you once no check is open.' : 'What is left goes back to its owner.'}</p>}
    <NeedWallet why="Connect a wallet to add money, or to collect what you earned."><p className="soft">Your wallet is {short(me ?? '')}. It has {formatEther(owed)} test BNB to collect here.</p>
      {owed > 0n && <button disabled={r.busy} onClick={() => r.run(async tell => { tell('Confirm it in your wallet.'); await send(w.signer!, 'withdraw', []); look(); return 'Collected. The test BNB is in your wallet.'; })}>Collect {formatEther(owed)} test BNB</button>}
      {!ended && <form onSubmit={e => { e.preventDefault(); r.run(async tell => { let v: bigint; try { v = parseEther(amount.trim().replace(',', '.')); } catch { throw new Stop('input'); } if (v <= 0n) throw new Stop('input'); tell('Confirm it in your wallet.'); await send(w.signer!, 'addMoney', [view.fund.id], v); await load(true); setAmount(''); return 'Added. Thank you.'; }); }}><label htmlFor="add">Amount in test BNB<input id="add" inputMode="decimal" autoComplete="off" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.0001" /></label><button className="q" disabled={r.busy || !amount.trim()}>Add money</button></form>}
      {ended && owner && BigInt(view.fund.left) > 0n && <button disabled={r.busy || view.fund.open > 0} onClick={() => r.run(async tell => { tell('Confirm it in your wallet.'); await send(w.signer!, 'close', [view.fund.id]); await load(true); look(); return 'Closed. You can now collect what was left.'; })}>Close the fund</button>}
    </NeedWallet><Note note={r.note} /></div>;
}
