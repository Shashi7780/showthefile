import { formatEther } from 'ethers';
export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const bnb = (wei: string | bigint) => formatEther(wei).replace(/\.0$/, '');
export const hour = (s: number) => new Date(s * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
export const when = (s: number) => { const d = new Date(s * 1000); return (d.toDateString() === new Date().toDateString() ? 'today' : d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })) + ' at ' + hour(s); };
export const day = (s: number) => new Date(s * 1000).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });
export const host = (b: string) => b.replace(/^https:\/\//, '').replace(/\/$/, '');
/** A draw comes every 200 blocks, about 90 seconds on this network (measured: 0.45 s a block). */
export function often(odds: number) {
  const m = odds * 1.5; if (m < 60) return `about every ${m < 2 ? '90 seconds' : `${Math.round(m)} minutes`}`;
  const h = m / 60; if (h < 23) return h < 1.5 ? 'about once an hour' : `about every ${Math.round(h)} hours`;
  return h < 36 ? 'about once a day' : `about every ${Math.round(h / 24)} days`;
}
