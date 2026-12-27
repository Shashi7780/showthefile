// Opens a fund for the eight early RFC notes. node scripts/open-fund.mjs <1 in how many draws> <days> <most passes per website> <test BNB>
import { call, ethers, face, fund, json, other, payee, rpcs } from './lib.mjs'; import { tree } from '../web/lib/set.ts';
const [odds, days, limit, money] = process.argv.slice(2), list = json('web/lib/first-set.json'), w = other(), endsAt = Math.floor(Date.now() / 1000) + days * 86400;
const r = await call(w, 'openFund', [{ root: tree(list).root, pieces: list.length, odds, window: 600, limit, endsAt, pay: ethers.parseEther('0.000001') }], ethers.parseEther(money));
const id = face.parseLog(r.logs[0]).args.fund; console.log('fund', String(id)); for (const k of ['pages', 'vercel']) console.log(k, await fund.walletFile(id, payee(k).address)); console.log('left', ethers.formatEther(await rpcs[0].getBalance(w.address))); process.exit(0);
