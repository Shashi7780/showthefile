# ShowTheFile

**Show the file. Get paid.** A fund that pays ordinary websites to serve important public files. Chance asks for one, Primus proves the website served it, and only then the contract pays.

Important files vanish when the one website that has them closes. With ShowTheFile, anyone can put money behind a set of files, and any website that can host plain files can earn it. The website needs no special software.

**Live: [showthefile-app.vercel.app](https://showthefile-app.vercel.app)** · [Overview (PDF)](docs/ShowTheFile-overview.pdf)

**Checks are paused since 27 December 2026.** Our Primus App ID has used its 100 free proofs. You can look at the tape and the transactions, but nothing new can be proved until Primus gives the app more.

Built with **Primus zkTLS** on BNB testnet. Not audited. The money is not real.

## How it works

1. **Someone opens a fund.** They choose up to 64 small files and put in test BNB. The contract keeps a fingerprint of the list, so nobody can swap a file later.
2. **Websites join.** A website hosts the files and one extra file that names its wallet. Primus proves that file, so nobody can join for a website they do not control. The fund's owner then approves it.
3. **Chance asks for a file.** Every 200 blocks, about 90 seconds, each website gets one draw. The block's own hash decides if the website is asked, and for which file.
4. **Primus proves it.** Primus reads the file from the website and signs its fingerprint. The contract checks the signature, the web address, the file and the time, then credits the payment.

The page shows every draw on a tape, also the ones nobody used. More in [ARCHITECTURE](docs/ARCHITECTURE.md).

## What works today

| | State |
|---|---|
| Joining, checking and paying two websites, on GitHub Pages and Vercel | Done on testnet with real Primus proofs. **Both websites are our own** |
| Checks started and proved by the server alone | Done, on both websites |
| Opening a fund, adding money, a visitor's own check, collecting pay | Done through the pages with test wallets |
| Other people's websites | **None yet** |

Every claim has a transaction or a test in [EVIDENCE](docs/EVIDENCE.md).

## What a pass does not tell you

- It does not prove that the website keeps its own copy, or that everyone can reach it. A website could answer only the checker, or switch on only when asked.
- "Not proved" does not mean the website was down. The cause can be Primus, or that nobody sent the proof.
- Someone must start each check within about 90 seconds of its draw. The server does it while something wakes it.
- A fund's owner can approve websites that they run themselves.
- It relies on one Primus signing key, and whoever makes a block could influence a draw. That is fine for test money, not for large sums.
- Files must be small, up to 8,000 bytes, and must be files you may share.

## Contract (BNB testnet, 97)

[`0x9DdF84Bd3DC6f657538004C6fe35E9b90d3a539A`](https://testnet.bscscan.com/address/0x9DdF84Bd3DC6f657538004C6fe35E9b90d3a539A). Nobody can change it or take money from it: no admin, no upgrades, no token, no fee of ours. Each fund has its own owner, who chooses its websites.

## Run it

Needs Node 22.

```sh
npm ci && npm test       # the contract

cd web
npm ci
cp .env.example .env.local   # then fill it in
npm run build
npm start                # http://localhost:4340
npm test                 # reads the public test network
```

The pages work without any keys, but new proofs need a Primus App ID and secret from the [Primus Developer Hub](https://dev.primuslabs.xyz). To start checks when no page is open, run `npm run watch` next to the app, on a computer that stays on. A proof takes 7 to 10 seconds of processor time, too much for a small free host. Each App ID has [100 free proofs](https://docs.primuslabs.xyz/enterprise/zk-tls-sdk/overview/). With no proofs left, the watcher starts no checks, so no fees are wasted.

## Similar projects

We looked on 27 December 2026 and found no other project that pays ordinary websites, with no special software, on proof that they served a file. AR.IO, Filecoin and Saturn pay people who run their software. We did not search X or GitHub code, and our searches for BTFS and Storj returned nothing.

[MIT](LICENSE). The font is Geist, under its own [licence](web/public/fonts/GEIST-LICENSE.txt).
