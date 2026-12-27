# Notes for the Primus team

From building on BNB testnet with `@primuslabs/zktls-core-sdk` 0.3.9 in December 2026. Small samples, so please read them as hints, not as measurements of your service.

**What went well**
- Signing only a fingerprint of the answer. A public file can be proved without putting it on the chain.
- A proof of a small file usually took 7 to 16 seconds.
- Small pictures worked too, not only text.

**What we ran into**

| What | What we saw |
|---|---|
| Size | 13,408 bytes worked. 17,145 bytes timed out, one try. We found no written limit |
| Part of a file | A `Range` request, which returns code 206, is refused. So big files must be cut up first |
| Redirects | Refused (301). Fine for us, but worth writing down |
| Some websites | `ftp.gwdg.de` and `ftp.funet.fi` failed to connect. We do not know why |
| JSON files | A file with a JSON type lost its final line break before it was hashed, so the fingerprint differs from the file |
| Whole web pages | The path `$` gave a parse error on an HTML page |
| Quick repeats | "Too many requests" (00000) without a pause. Four seconds between proofs works for us |
| Free proofs | An App ID has 100. We saw no warning before the kit said "Trial quota exhausted". The kit's own quota request shows what is left, but we did not find it in the docs |
| Processor time | One small proof uses 7 to 10 seconds of processor time in `wasm` mode, close to the whole time it runs. That makes free hosting hard |
| App secret | The hub showed a secret without its first zero. The kit then failed until we put it back |

**What would help**
1. Write down the size limit and the pause needed between proofs.
2. Hash the raw bytes of the answer, whatever its type.
3. Allow code 206, so one part of a big file can be proved.
4. Sign the request headers, or say clearly that they are not signed. A contract cannot see what else was sent.
5. Publish which key signs App ID proofs on each network, and how a change would be announced.
6. Show the remaining proofs in the Developer Hub, and offer a test allowance for projects that check often.
7. Move the kit off ethers 5. It brings in an `elliptic` version that `npm audit` reports.
