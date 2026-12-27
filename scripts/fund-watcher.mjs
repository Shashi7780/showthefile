// Gives the watcher's wallet a little test BNB. node scripts/fund-watcher.mjs 0.0002
import { ethers, other, readEnv, rpcs, send } from './lib.mjs';
const to = new ethers.Wallet(readEnv('web/.env.local').WATCH_KEY).address; await send(other(), { to, value: ethers.parseEther(process.argv[2]) }, 'sent'); console.log('watcher has', ethers.formatEther(await rpcs[0].getBalance(to))); process.exit(0);
