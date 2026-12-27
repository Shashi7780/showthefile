'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { HOME, ours, type Fund } from '@/lib/chain';
import { api, say } from '@/lib/flow';
import { bnb, day, often } from '@/lib/words';
import { Tape } from './Tape';
import { useFund } from './useFund';
export const title = (id: number) => id === 4 ? 'Early internet notes' : id === 1 ? 'Early internet notes, first test' : id === 3 ? 'Early internet notes, once an hour' : `Fund ${id}`;
export function Home() {
  const { view, problem } = useFund(HOME), [list, setList] = useState<{ count: number; funds: Fund[] } | null>(null), [bad, setBad] = useState('');
  useEffect(() => { api<{ count: number; funds: Fund[] }>('/api/funds').then(setList).catch(e => setBad(say(e))); }, []);
  return <>
    <div className="w top"><h1>Show the file. <br />Get paid.</h1><div><p>A fund pays ordinary websites to serve public files. Every 90 seconds, chance may ask for one. If Primus proves the website served it, the fund pays.</p><div className="row"><Link className="b" href="/open">Open a fund</Link><Link className="b q" href={`/f/${HOME}/host`}>Host these files</Link></div></div></div>
    {view?.paused && <div className="w" style={{ paddingBottom: 26 }}><p><b>Checks are paused.</b> This app has used all its Primus proofs, so nothing new can be proved until Primus gives it more. <Link href="/f/1">See the paid checks in our first test</Link></p></div>}
    {view ? <Tape view={view} /> : <section className="tape"><div className="w"><p className="read"><b>{problem ? 'No answer' : 'Reading the fund'}</b><span>{problem || 'This takes a few seconds.'}</span></p></div></section>}
    <div className="w sec" id="funds" style={{ paddingTop: 44 }}><h2>Funds</h2>
      {list ? <ul className="list">{[...list.funds].sort((a, b) => +(b.id === HOME) - +(a.id === HOME)).map(f => <li key={f.id}><Link className="card go" href={`/f/${f.id}`}><span><h3>{title(f.id)}</h3><span className="soft">{f.terms.pieces} {f.terms.pieces === 1 ? 'file' : 'files'}, asked {often(f.terms.odds)}, until {day(f.terms.endsAt)}.{ours(f.owner) ? ' Opened by us, as a test.' : ''}</span></span><span>{bnb(f.left)} test BNB left</span></Link></li>)}</ul> : <p role="status">{bad || 'Reading the funds.'}</p>}
    </div>
    <div className="w sec two"><div className="stack"><h2>What a pass means</h2><p>At that moment, this website gave Primus exactly the file the draw asked for.</p></div><div className="stack"><h2>What it does not mean</h2><p>It does not prove the website keeps its own copy, or that everyone can reach it. <Link href="/how#limits">All the limits</Link></p></div></div>
  </>;
}
