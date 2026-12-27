// Puts a new copy on BNB testnet, trusting Primus's real signing key. Run "npx hardhat build" first.
import { ethers, json, main, send } from './lib.mjs';
const a = json('artifacts/src/MirrorFund.sol/MirrorFund.json'), t = await new ethers.ContractFactory(a.abi, a.bytecode).getDeployTransaction('0x5Ed3176045F68617B0958a61ac1868875C98C14d');
console.log('contract', (await send(main(), t, 'deploy')).contractAddress); process.exit(0);
