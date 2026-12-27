// Is the contract on the chain built from this source? Run "npx hardhat build" first.
import { FUND, json, rpcs } from './lib.mjs';
const a = json('artifacts/src/MirrorFund.sol/MirrorFund.json'), live = (await rpcs[0].getCode(FUND)).slice(2); let here = a.deployedBytecode.slice(2);
for (const l of Object.values(a.immutableReferences ?? {}).flat()) here = here.slice(0, l.start * 2) + live.slice(l.start * 2, (l.start + l.length) * 2) + here.slice((l.start + l.length) * 2); // the signer's address is filled in at deployment
console.log(here === live ? 'exactly the same code' : 'DIFFERENT', live.length / 2, 'bytes'); process.exit(here === live ? 0 : 1);
