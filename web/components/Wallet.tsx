'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getAddress } from 'ethers';
import type { Eip1193, Signer } from '@/lib/flow';
import { short } from '@/lib/words';

type Found = { id: string; name: string; wallet: Eip1193 };
type Ctx = { found: Found[]; address: string | null; right: boolean; signer: Signer | null; problem: string; connect(f: Found): Promise<void>; switchNetwork(): Promise<void>; forget(): void };
const C = createContext<Ctx>(null!);
export const useWallet = () => useContext(C);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [found, setFound] = useState<Found[]>([]), [current, setCurrent] = useState<Found | null>(null);
  const [address, setAddress] = useState<string | null>(null), [chain, setChain] = useState(''), [problem, setProblem] = useState('');
  useEffect(() => {
    const add = (f: Found) => setFound(l => l.some(x => x.id === f.id || x.wallet === f.wallet) ? l : [...l, f]);
    const on = (e: any) => { const d = e.detail; if (d?.provider?.request) add({ id: String(d.info?.rdns ?? d.info?.uuid), name: String(d.info?.name ?? 'Wallet').slice(0, 40), wallet: d.provider }); };
    window.addEventListener('eip6963:announceProvider', on);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    const t = setTimeout(() => { const w = (window as any).ethereum; if (w?.request) add({ id: 'window', name: 'Browser wallet', wallet: w }); }, 300);
    return () => { clearTimeout(t); window.removeEventListener('eip6963:announceProvider', on); };
  }, []);
  // A wallet that is already allowed here connects without a pop-up.
  useEffect(() => {
    if (current || !found.length) return;
    let id: string | null = null; try { id = localStorage.getItem('showthefile:wallet'); } catch { /* none */ }
    const f = found.find(x => x.id === id);
    f?.wallet.request({ method: 'eth_accounts' }).then(a => { if (a?.[0]) { setAddress(getAddress(a[0])); setCurrent(f); } }).catch(() => {});
  }, [found, current]);
  useEffect(() => {
    if (!current) return;
    const w = current.wallet, acc = (a: string[]) => setAddress(a?.[0] ? getAddress(a[0]) : null), ch = (c: string) => setChain(String(c));
    w.request({ method: 'eth_chainId' }).then(ch).catch(() => {});
    w.on?.('accountsChanged', acc); w.on?.('chainChanged', ch);
    return () => { w.removeListener?.('accountsChanged', acc); w.removeListener?.('chainChanged', ch); };
  }, [current]);
  const connect = useCallback(async (f: Found) => {
    setProblem('');
    try {
      const a = await f.wallet.request({ method: 'eth_requestAccounts' });
      setAddress(getAddress(a[0])); setCurrent(f); try { localStorage.setItem('showthefile:wallet', f.id); } catch { /* none */ }
    } catch (e: any) { setProblem(e?.code === 4001 ? 'You closed the wallet request. Nothing happened.' : 'The wallet did not answer. Open it and try again.'); }
  }, []);
  const switchNetwork = useCallback(async () => {
    if (!current) return; setProblem('');
    const w = current.wallet;
    try {
      try { await w.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x61' }] }); }
      catch (e: any) {
        if (e?.code === 4001) throw e;
        await w.request({ method: 'wallet_addEthereumChain', params: [{ chainId: '0x61', chainName: 'BNB Smart Chain Testnet', nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 }, rpcUrls: ['https://bsc-testnet-rpc.publicnode.com'], blockExplorerUrls: ['https://testnet.bscscan.com'] }] });
      }
      setChain(await w.request({ method: 'eth_chainId' }));
    } catch { setProblem('The network was not changed. You can also choose BNB Smart Chain Testnet in the wallet itself.'); }
  }, [current]);
  const forget = useCallback(() => { setCurrent(null); setAddress(null); try { localStorage.removeItem('showthefile:wallet'); } catch { /* none */ } }, []);
  const right = Number(chain) === 97;
  const signer = useMemo(() => (current && address && right ? { address, wallet: current.wallet } : null), [current, address, right]);
  return <C.Provider value={{ found, address, right, signer, problem, connect, switchNetwork, forget }}>{children}</C.Provider>;
}

/** Shows its children only once a wallet is ready. Says what is missing otherwise. */
export function NeedWallet({ children, why }: { children: ReactNode; why: string }) {
  const w = useWallet();
  if (w.signer) return <>{children}</>;
  return (
    <div className="stack">
      {!w.address ? (<>
        <p>{why}</p>
        {w.found.length ? w.found.map(f => <button key={f.id} onClick={() => w.connect(f)}>Connect {f.name}</button>)
          : <p className="box">No wallet was found in this browser. Install one, such as MetaMask or Rabby, then reload this page. On a phone, open this page inside your wallet app.</p>}
      </>) : (<>
        <p>Your wallet <b>{short(w.address)}</b> is on another network. ShowTheFile runs on BNB Smart Chain Testnet, where the money is not real.</p>
        <button onClick={w.switchNetwork}>Switch to BNB Testnet</button>
      </>)}
      <p role="status" className={w.problem ? 'problem' : 'none'}>{w.problem}</p>
    </div>
  );
}
