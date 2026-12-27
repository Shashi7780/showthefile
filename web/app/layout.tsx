import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Nav } from '@/components/Nav';
import { WalletProvider } from '@/components/Wallet';
import { EXPLORER, FUND } from '@/lib/chain';
export const metadata: Metadata = { title: { default: 'ShowTheFile', template: '%s | ShowTheFile' }, description: 'A fund that pays ordinary websites to serve public files. Chance asks for one. No proof, no payment.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#e6e7ea' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to the content</a><WalletProvider><header className="w"><Nav /></header><main id="main">{children}</main></WalletProvider>
    <footer><div className="w row"><span>Runs on BNB testnet. The money is not real.</span><a href={`${EXPLORER}/address/${FUND}`}>The contract</a><a href="https://docs.primuslabs.xyz">Proofs by Primus</a></div></footer></body></html>;
}
