# Evidence

BNB testnet, 27 December 2026. Contract [0x9DdF84Bd3DC6f657538004C6fe35E9b90d3a539A](https://testnet.bscscan.com/address/0x9DdF84Bd3DC6f657538004C6fe35E9b90d3a539A). All websites and wallets here are our own.

| Claim | Evidence |
|---|---|
| A GitHub Pages site joined, was asked for rfc28.txt and was credited | [joined](https://testnet.bscscan.com/tx/0x5c14fdadba75c25901ed56548564b123b5a3be374eef22e10a91148e46406ab2), [approved](https://testnet.bscscan.com/tx/0x2662579f578cea54ece5126ca055d528606ecb2e2af386350a0b995444ea06c6), [asked](https://testnet.bscscan.com/tx/0xa4fb10c4d344556c83e8353c12c78cea9dd76f3670daf17f2a74f6c8433e3351), [credited](https://testnet.bscscan.com/tx/0x370743a097cd3033f6cafb9c50cf42fe9f5ddf1106e3e3db4d66a0e917c409f7) |
| A Vercel site did the same with rfc27.txt | [joined](https://testnet.bscscan.com/tx/0xde9fb2bc295dbb81c1b3443227f4838a93066d4e8a281b760f0735006c105aa1), [asked](https://testnet.bscscan.com/tx/0xa5852b3e80918aa8538a148d2b41fee21ee0504c398907fd028e86d65a03352a), [credited](https://testnet.bscscan.com/tx/0x6f310102e578e8d37abf26fa02dafcc9f190f8e1f639064e9e4f7932dd2360f5) |
| The server starts and proves checks alone, on both | GitHub Pages: [asked](https://testnet.bscscan.com/tx/0x7007e8db98ca808e7a5b2a62dcb86a7ca534bf356363b4cb728729d715fbaeb1), [credited](https://testnet.bscscan.com/tx/0xc53faf3750509f09382dde22df13f33f03bbe36bd3b7c1a3ad0eb46b4e0eb971). Vercel: [asked](https://testnet.bscscan.com/tx/0xedc689bd66b69dd81f424a1b8cfbaaf1b8549bd1d2f85183236befe16ea140a8), [credited](https://testnet.bscscan.com/tx/0x0fe5dd79c07af3e79eedc225d9e09214c9f98ced595519f378433058148305f2) |
| A visitor can run a check from the page | [asked](https://testnet.bscscan.com/tx/0x71133535cad6e209e235ff9b0c9aef5d039bc7e8a9af74c7c4351d677668ec83), [credited](https://testnet.bscscan.com/tx/0x0d0ac6608e573e4ca23c5bf3316a9f5d75fa09a94e1bcfa3e96db508fad8239a) |
| A website can join for the first time, and be approved, from the pages (fund 4) | [joined](https://testnet.bscscan.com/tx/0x1ca385fb303809aba64ec59467878a38773134917c0c85c3b1277ea24480de9d), [approved](https://testnet.bscscan.com/tx/0xc48db8e7e28f655f47b54f579e11af11913f5211c2d7b0ea15e25d2c64c29597) |
| The website's wallet can collect | [collected](https://testnet.bscscan.com/tx/0xd65624d19f3f4b7077902fc7c2b86b94c29ca7201aa6e1c0d302bd687221d704) |
| A fund can be opened and topped up from the page | [opened](https://testnet.bscscan.com/tx/0xa7dc3dd442e3459a3848213fdbeb90ecff11ab8fc038f96ec806b17f5ff88f34), [money added](https://testnet.bscscan.com/tx/0x1f111ff0e3fb7eafcb0c9548114caa7d716c26902b313c5aab98e86dfa232966) |
| Cheats with real Primus proofs are refused: another file, a proof from before the check, the same file from another website | `pieces/real-vercel.json` has the proofs and the contract's answers. They were asked as read-only calls, so there are no transactions |
| The live site on Vercel can make a Primus proof | On 27 December it returned a proof of rfc10.txt with the right fingerprint. The free proofs ran out before a whole check was finished there, so **there is no transaction for this yet** |
| The contract on the chain is this source | `npx hardhat build`, then `node scripts/same-code.mjs` compares every byte |
| The contract's rules hold | `npm test`: 24 tests, one with 200 random runs. `node scripts/mutants.mjs` removes 14 safety rules one at a time, and the tests fail each time |
| The app's file proofs fit the contract, also for uneven lists | `test/TreeVectors.sol`, made from the app's code, for 1, 2, 3, 5, 6 and 7 files |
| The server routes hold against simple attacks | `web/tests/attack.mjs`: private network addresses, odd web addresses, other websites calling us, too many tries |
| The pages fit three screen sizes and pass an automatic accessibility check | `web/tests/e2e/looks.mjs`, 8 pages with axe. It does not replace a person with a screen reader |

**Not shown on testnet yet:** a paid check in fund 4, a paid check made through the live site, ending a website, clearing a late check and closing a fund from the pages. Their requests were recorded and checked, and the contract tests cover what they do. No website of someone else has joined. Nobody outside the project has audited the contract.
