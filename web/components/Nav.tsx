'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export function Nav() {
  const p = usePathname(), on = (h: string) => p === h ? 'page' as const : undefined;
  return <nav aria-label="Main"><Link className="logo" href="/">ShowTheFile</Link><Link href="/#funds">Funds</Link><Link href="/open" aria-current={on('/open')}>Open a fund</Link><Link href="/how" aria-current={on('/how')}>How it works</Link></nav>;
}
