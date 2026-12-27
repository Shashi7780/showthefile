# How it is built

| Part | Where | Job |
|---|---|---|
| Contract | `src/MirrorFund.sol` | Holds the money, picks by chance, checks proofs, credits pay |
| Pages | `web/app`, `web/components` | Open a fund, host files, watch the tape, start checks |
| Server routes | `web/app/api` | Read the chain, look at websites, ask Primus |
| Watcher | `web/lib/watch.ts` | Starts chosen checks, gets them proved, clears late ones |

There is no database. Everything on the pages comes from the chain or from the websites, and is checked.

## What the contract checks before it pays

1. A check of this website is open. It was started from the newest draw, and that draw chose this website.
2. The file is the one the draw asked for, and it is in the fund's list (a Merkle proof).
3. Primus signed that this exact address returned this exact fingerprint, for this website's wallet.
4. The proof was made after the check started, in time, and is newer than the last one.

**One draw every 200 blocks.** In our first draft, several blocks could be used at once, so a website with only some files could wait for one it had. A test showed it. Now there is nothing to choose from.

**A website that skips files it lacks** simply is not paid for them. With 2 of 8 files it would earn about a quarter (simulation). The tape shows its unused draws.

## What Primus signs

Primus opens the connection to the website and signs the SHA-256 of the answer, not the content, together with the web address, the wallet and the time. The contract knows only the public signing address, `0x5Ed3176045F68617B0958a61ac1868875C98C14d`.

## What the server is trusted with

It holds the Primus secret and a small test wallet for network fees. It cannot make a false proof, choose the file, or receive a website's pay. If it stops, anyone can start checks with their own wallet, but proofs need a server with a Primus App ID. Money left in a fund goes back to its owner after the end date.

The server reads websites that strangers name. So it accepts only https addresses with a public host name, checks the network address at the moment it connects, follows no redirects, and stops at 20,000 bytes.

**Known weak spots**
- Limits on tries, and the rule of one watcher round at a time, are kept in memory. On hosts that run several copies, two rounds could collide and waste a little gas. On Vercel, 14 requests sent at the same moment were not limited, while requests sent one after another were.
- One Primus proof takes 7 to 10 seconds of processor time on our computer. So the watcher should not run on a small free host, and each copy on Vercel makes at most 40 proofs a day.
- Every check needs a Primus proof, and an App ID has 100 for free. The server asks Primus how many are left and pauses at zero. Fund 4 with two websites would need about 190 a day.
- Joining spends two proofs. A website that already joined cannot be used to repeat it, but someone with their own copy of the files could, within the limits.
- Records older than an hour come from a slow free server, about 15 seconds.
- `npm audit` reports `elliptic`, which comes with the Primus kit's old ethers 5, and `zod` in Hardhat, which is used only for building and testing. Our own code signs with ethers 6.
