import Link from 'next/link';
import { EXPLORER, FUND, HOME } from '@/lib/chain';
export const metadata = { title: 'How it works' };
export default function Page() {
  return <><div className="w head"><h1>How it works</h1><p className="thin">Important files vanish when the one website that has them closes. ShowTheFile pays ordinary websites to serve them, and pays only when they really did.</p></div>
    <div className="w sec"><ol className="steps thin">
      <li><div className="stack"><h3>Someone opens a fund</h3><p>They choose small public files and put in test BNB. The contract keeps a fingerprint of the files, so nobody can swap them later.</p></div></li>
      <li><div className="stack"><h3>Websites join</h3><p>A website hosts the files and one extra file that names its wallet. Primus proves that file, so nobody can join for a website they do not control. The fund’s owner then approves it.</p></div></li>
      <li><div className="stack"><h3>Chance asks for a file</h3><p>Every 200 blocks, about 90 seconds, each website gets one draw. The block’s own hash decides if the website is asked, and for which file. Nobody can know it before.</p></div></li>
      <li><div className="stack"><h3>Primus proves it, and the fund pays</h3><p>Primus reads the file from the website and signs its fingerprint. The contract compares it. If it is the right file, from the right website, in time, the pay is credited to the website’s wallet.</p></div></li>
    </ol></div>
    <div className="w sec" id="limits"><h2>What it cannot tell you</h2><ul className="thin" style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 12 }}>
      <li>It does not prove that a website keeps its own copy. Two websites could share one.</li>
      <li>It does not prove that everyone can reach the website. A website could answer only the checker.</li>
      <li>A draw is public. A website could switch on only when it is asked.</li>
      <li>“Not proved” does not mean the website was down. The cause can be Primus, or that nobody sent the proof.</li>
      <li>Someone must start each check. Draws that nobody used stay on the tape, so you can see them.</li>
      <li>A fund’s owner can approve websites that they run themselves. Look at the websites before you give money.</li>
      <li>It relies on one Primus signing key. If Primus changes it, this contract stops accepting new proofs.</li>
      <li>Whoever makes a block could influence a draw. That is fine for test money, not for large sums.</li>
      <li>Nobody outside the project has audited the contract. It runs on a test network only.</li>
    </ul></div>
    <div className="w sec"><h2>Check it yourself</h2><p className="thin">All payments are in <a href={`${EXPLORER}/address/${FUND}`}>the contract’s public record</a>. Old draws can be worked out by anyone from old block hashes. <Link href={`/f/${HOME}`}>See our test fund</Link></p></div></>;
}
