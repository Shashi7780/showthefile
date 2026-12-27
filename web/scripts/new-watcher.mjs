// Makes the watcher's own testnet wallet once. The key goes only into .env.local and is never shown.
import fs from 'fs'; import { Wallet } from 'ethers';
const f = new URL('../.env.local', import.meta.url), old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
const has = old.match(/^WATCH_KEY=(0x[0-9a-f]{64})$/m); const w = has ? new Wallet(has[1]) : Wallet.createRandom();
if (!has) fs.writeFileSync(f, old.replace(/^WATCH_KEY=.*\n?/m, '').replace(/\n*$/, '\n') + `WATCH_KEY=${w.privateKey}\nWATCH_FUNDS=1\n`);
console.log('Watcher wallet:', w.address);
