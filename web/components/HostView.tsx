'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getAddress, isAddress } from 'ethers';
import { at, read } from '@/lib/chain';
import { api, say, send } from '@/lib/flow';
import { goodBase, LIST_FILE, tidyBase, WALLET_FILE, type Piece } from '@/lib/set';
import { bnb, often, short } from '@/lib/words';
import { save, zip } from '@/lib/zip';
import { title } from './Home';
import { Note } from './Note';
import { useFund, useRun } from './useFund';
import { NeedWallet, useWallet } from './Wallet';
type Ok = { payee: string; base: string; lineEnd: boolean; timestampMs: number; signature: string };
export function HostView({ id }: { id: number }) {
  const { view, problem, load } = useFund(id), w = useWallet(), a = useRun(), b = useRun(), c = useRun(), [payee, setPayee] = useState(''), [url, setUrl] = useState(''), [ok, setOk] = useState<Ok | null>(null), [wrong, setWrong] = useState<{ name: string; state: string }[]>([]), [joined, setJoined] = useState(false);
  useEffect(() => { if (w.address) setPayee(p => p || w.address!); }, [w.address]);
  if (!view) return <div className="w head"><h1>Host the files</h1><p role="status">{problem || 'Reading the fund.'}</p></div>;
  const t = view.fund.terms, good = isAddress(payee.trim()), base = tidyBase(url), ended = t.endsAt <= Date.now() / 1000;
  if (ended) return <div className="w head"><h1>This fund has ended</h1><p><Link href="/#funds">See the other funds</Link></p></div>;
  const get = () => a.run(async tell => {
    tell('Getting the files and checking each one.'); const me = getAddress(payee.trim()), text: string = await read(p => at(p).walletFile(id, me)), e = new TextEncoder(), wallet = { name: WALLET_FILE, data: e.encode(text) };
    let r: { list: Piece[]; files: { name: string; data: string }[] } | null = null; try { r = await api(`/api/files?fund=${id}`); } catch (x) { if (!['missing', 'gone'].includes((x as any).why)) throw x; }
    if (!r) { save(`fund-${id}-wallet.zip`, zip([wallet])); return `No website serves these files yet, so this holds only ${WALLET_FILE}. Ask the fund’s owner, ${short(view.fund.owner)}, for the other files and put them all in one folder.`; }
    save(`fund-${id}.zip`, zip([...r.files.map(f => ({ name: f.name, data: Uint8Array.from(atob(f.data), x => x.charCodeAt(0)) })), { name: LIST_FILE, data: e.encode(JSON.stringify(r.list, null, 1)) }, wallet])); return `Saved fund-${id}.zip with ${r.files.length + 2} files. Unzip it before you upload it.`;
  });
  const check = () => b.run(async tell => { setOk(null); setWrong([]); setJoined(false); tell('Looking at every file, then asking Primus to read two of them. This takes about 40 seconds.');
    try { setOk(await api<Ok>('/api/join', { fund: id, base, payee: payee.trim() })); return 'Everything is right, and Primus can read your website. Do the last step within 15 minutes.'; } catch (e: any) { if (e.why === 'files') { setWrong(e.data.wrong); return; } throw e; } });
  return <><div className="w head"><h1>Host the files</h1><p className="thin">You put {t.pieces} small files on your website. Chance asks for one of them {often(t.odds)}. Each time Primus proves you served it, {title(id)} credits {bnb(t.pay)} test BNB to your wallet.</p></div>
    <div className="w sec"><ol className="steps thin">
      <li><div className="form"><h3>Choose the wallet that gets paid</h3><label htmlFor="payee">Wallet address<small>On BNB testnet. The website’s wallet file will name it.</small><input id="payee" value={payee} onChange={e => { setPayee(e.target.value); setOk(null); }} spellCheck={false} autoComplete="off" placeholder="0x…" /></label>{payee.trim() && !good && <p className="problem">This is not a wallet address. It starts with 0x and has 42 characters.</p>}</div></li>
      <li><div className="stack"><h3>Get the folder</h3><p>It holds the public files, their list, and your wallet file. Do not edit them, or the fingerprints will not match.</p><button disabled={!good || a.busy} onClick={get}>Download the folder</button><Note note={a.note} /></div></li>
      <li><div className="stack"><h3>Put it on your website</h3><p>Upload every file into one folder. Any host with https works if it serves plain files, such as GitHub Pages or Vercel. No login page, and no forwarding to another address.</p></div></li>
      <li><div className="form"><h3>Check it</h3><label htmlFor="url">Address of the folder<small>The page where the files are, for example https://files.example.org/notes/</small><input id="url" inputMode="url" value={url} onChange={e => { setUrl(e.target.value); setOk(null); }} spellCheck={false} autoComplete="off" /></label>
        {url.trim() && !goodBase(base) && <p className="problem">Use an https address with a normal host name. The folder may have letters, numbers, dots, dashes and underscores only.</p>}{url.trim() && goodBase(base) && base !== url.trim() && <p className="soft">We will check {base}</p>}
        <div className="stack"><button disabled={!good || !goodBase(base) || b.busy} onClick={check}>Check my website</button><Note note={b.note} />{wrong.length > 0 && <div role="alert" className="box stack"><p className="problem">{wrong.length === 1 ? 'One file is not right yet.' : `${wrong.length} files are not right yet.`}</p><ul className="names" style={{ display: 'grid' }}>{wrong.map(x => <li key={x.name}>{x.name}: {x.state === 'different' ? 'its content is different' : x.state === 'answered 404' ? 'not found' : x.state}</li>)}</ul></div>}</div></div></li>
      <li><div className="stack"><h3>Join the fund</h3>{joined ? <><p className="good" role="status">You joined. The fund’s owner now decides if your website is checked.</p><Link className="b" href={`/f/${id}`}>Go to the fund</Link></> : !ok ? <p>This opens when the check is done.</p> : <NeedWallet why="Connect a wallet to send this. It pays a small test network fee. The money still goes to the wallet you named."><p>This records your website, {ok.base}, and your wallet, {short(ok.payee)}. Both are public.</p><button disabled={c.busy} onClick={() => c.run(async tell => { tell('Confirm it in your wallet.'); await send(w.signer!, 'join', [id, ok.base, ok.payee, ok.lineEnd, ok.timestampMs, ok.signature]); setJoined(true); load(true); })}>Join the fund</button></NeedWallet>}<Note note={c.note} /></div></li>
    </ol></div></>;
}
