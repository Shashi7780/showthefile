'use client';
import Link from 'next/link';
import { useState } from 'react';
import { formatEther, parseEther } from 'ethers';
import { face } from '@/lib/chain';
import { send } from '@/lib/flow';
import { LIST_FILE, MAX_FILES, sha256hex, tree, whyNot, type Piece } from '@/lib/set';
import { day, often } from '@/lib/words';
import { save, zip } from '@/lib/zip';
import { Note } from './Note';
import { useRun } from './useFund';
import { NeedWallet, useWallet } from './Wallet';
type F = Piece & { data: Uint8Array<ArrayBuffer>; why: string | null };
const wei = (s: string) => { try { const v = parseEther(s.trim().replace(',', '.')); return v > 0n ? v : null; } catch { return null; } };
export function OpenView() {
  const w = useWallet(), r = useRun(), [files, setFiles] = useState<F[]>([]), [pay, setPay] = useState('0.000001'), [money, setMoney] = useState('0.0001'), [odds, setOdds] = useState(40), [days, setDays] = useState(30), [limit, setLimit] = useState('50'), [done, setDone] = useState(0);
  const add = async (l: FileList | null) => { const got = await Promise.all([...l ?? []].slice(0, 200).map(async f => { const data = f.size <= 100_000 ? new Uint8Array(await f.arrayBuffer()) : new Uint8Array(); return { name: f.name, size: f.size, data, sha256: await sha256hex(data), why: whyNot(f.name, f.size) }; })); setFiles(o => [...o.filter(x => !got.some(g => g.name === x.name)), ...got].sort((a, b) => a.name < b.name ? -1 : 1)); setDone(0); };
  const list = files.filter(f => !f.why).map(({ name, size, sha256 }) => ({ name, size, sha256 })), badFiles = files.filter(f => f.why), p = wei(pay), m = wei(money), n = Number(limit), checks = p && m ? m / p : 0n, end = Math.floor(Date.now() / 1000) + days * 86400;
  const need = !list.length ? 'Choose at least one file.' : badFiles.length ? 'Remove the files that cannot be checked.' : list.length > MAX_FILES ? `Choose at most ${MAX_FILES} files.` : !p ? 'Set the pay for one pass.' : !m || checks < 1n ? 'Put in enough for at least one pass.' : !(Number.isInteger(n) && n > 0 && n < 1e6) ? 'Set the most passes per website.' : '';
  const folder = () => save('files-to-host.zip', zip([...files.filter(f => !f.why).map(f => ({ name: f.name, data: f.data })), { name: LIST_FILE, data: new TextEncoder().encode(JSON.stringify(list, null, 1)) }]));
  if (done) return <div className="w head stack"><h1>Fund {done} is open</h1><p className="thin">Now it needs websites. Save the folder and give it to people who may want to host it, with the link to the fund. The names of the files show up when the first website joins.</p><div className="row"><button onClick={folder}>Download the folder</button><Link className="b q" href={`/f/${done}`}>Go to fund {done}</Link></div><p className="box">Keep the folder. The contract holds only the fingerprints, so nobody can get the files back from it.</p></div>;
  return <><div className="w head"><h1>Open a fund</h1><p className="thin">Choose the files the world should keep, and put in some test BNB. Websites that serve them are paid when they pass a check.</p></div>
    <div className="w sec"><ol className="steps thin">
      <li><div className="form"><h3>Choose the files</h3><label htmlFor="files">Up to {MAX_FILES} files, each at most 8,000 bytes<small>Plain text and small pictures work. Share only files that you may share: they will be public.</small><input id="files" type="file" multiple onChange={e => { add(e.target.files); e.target.value = ''; }} /></label>
        {files.length > 0 && <ul className="list" aria-label="Chosen files">{files.map(f => <li key={f.name} className="row"><span>{f.name}, {f.size.toLocaleString('en')} bytes</span><button type="button" className="small q" onClick={() => setFiles(o => o.filter(x => x !== f))} aria-label={`Remove ${f.name}`}>Remove</button>{f.why && <span className="problem">{f.why}</span>}</li>)}</ul>}</div></li>
      <li><div className="form"><h3>Set the pay</h3><div className="two"><label htmlFor="pay">Pay for one pass, in test BNB<input id="pay" inputMode="decimal" autoComplete="off" value={pay} onChange={e => setPay(e.target.value)} /></label><label htmlFor="money">Money to put in, in test BNB<input id="money" inputMode="decimal" autoComplete="off" value={money} onChange={e => setMoney(e.target.value)} /></label></div><p>{checks > 0n ? `Enough for ${checks.toLocaleString('en')} ${checks === 1n ? 'pass' : 'passes'}, shared by all websites.` : 'Both amounts must be above zero.'}</p></div></li>
      <li><div className="form"><h3>Set the rules</h3><div className="two"><label htmlFor="odds">How often each website is asked<select id="odds" value={odds} onChange={e => setOdds(+e.target.value)}>{[2, 10, 40, 160, 960].map(o => <option key={o} value={o}>{often(o)}</option>)}</select></label><label htmlFor="days">The fund runs for<select id="days" value={days} onChange={e => setDays(+e.target.value)}>{[7, 30, 90, 365].map(d => <option key={d} value={d}>{d} days</option>)}</select></label><label htmlFor="limit">Most passes for one website<input id="limit" inputMode="numeric" autoComplete="off" value={limit} onChange={e => setLimit(e.target.value)} /></label></div><p className="soft">Chance decides the moment, so these are averages. A website has 10 minutes to be proved. These rules cannot be changed later.</p></div></li>
      <li><div className="stack"><h3>Open it</h3>{need ? <p>{need}</p> : <><p>You put in {formatEther(m!)} test BNB for {list.length} {list.length === 1 ? 'file' : 'files'}. You cannot take it out before {day(end)}. What is left then goes back to you.</p>
        <NeedWallet why="Connect the wallet that will own the fund."><button disabled={r.busy} onClick={() => r.run(async tell => { tell('Confirm it in your wallet.'); const t = await send(w.signer!, 'openFund', [{ root: tree(list).root, pieces: list.length, odds, window: 600, limit: n, endsAt: Math.floor(Date.now() / 1000) + days * 86400, pay: p }], m!); setDone(Number(t.logs.map(l => face.parseLog(l)).find(l => l?.name === 'FundOpened')!.args.fund)); })}>Open the fund</button></NeedWallet></>}<Note note={r.note} /></div></li>
    </ol></div></>;
}
