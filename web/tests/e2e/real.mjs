// Real testnet, real Primus, through the pages, with test wallets. node tests/e2e/real.mjs open|host|approve|check|clear|collect [base]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { createHash } from 'crypto';
import { OTHER, check, ethers, face, finish, fund, launch, mined, payee, push, rpcs, sleep, wallet } from './lib.mjs';
const [what, B = 'http://localhost:4340'] = process.argv.slice(2), b = await launch(), ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1100, height: 900 } }), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stf-'));
const errors = []; const page = async (u, w, plan) => { const p = await wallet(ctx, w, plan), g = await ctx.newPage(); g.on('pageerror', e => errors.push(e.message)); g.on('console', m => m.type() === 'error' && !/40[49]|status of 4/.test(m.text()) && errors.push(m.text())); await g.goto(B + u); return [g, p]; };
const unzip = f => JSON.parse(execFileSync('python', ['-I', '-c', 'import zipfile,json,sys,hashlib;z=zipfile.ZipFile(sys.argv[1]);print(json.dumps({n:[hashlib.sha256(z.read(n)).hexdigest(),z.read(n).decode("latin1") if n.startswith("mirror") else ""] for n in z.namelist()}))', f]));
const sha = s => createHash('sha256').update(s).digest('hex');
if (what === 'open') {
  const f = ['one.txt', 'two.txt', 'three.txt'].map((n, i) => { const q = path.join(tmp, n); fs.writeFileSync(q, `ShowTheFile test file ${i + 1}\n`); return q; }), big = path.join(tmp, 'big.txt'), html = path.join(tmp, 'page.html'); fs.writeFileSync(big, 'x'.repeat(8001)); fs.writeFileSync(html, '<p>');
  const [g, p] = await page('/open', OTHER, { chain: '0x38', reject: 1 }); await g.setInputFiles('#files', [...f, big, html]);
  await g.getByText('Too big.').waitFor(); check('a file that is too big and a web page are refused with a reason', await g.getByText('Web pages and JSON files').count() === 1); check('no opening until they are gone', await g.getByText('Remove the files that cannot be checked.').count() === 1);
  await g.getByRole('button', { name: 'Remove big.txt' }).click(); await g.getByRole('button', { name: 'Remove page.html' }).click(); await g.fill('#money', '0,00001'); await g.getByText('Enough for 10 passes').waitFor(); await g.selectOption('#odds', '960'); await g.selectOption('#days', '7');
  await g.getByRole('button', { name: 'Connect Test Wallet' }).click(); await g.getByRole('button', { name: 'Switch to BNB Testnet' }).click(); const go = g.getByRole('button', { name: 'Open the fund' }); await go.click(); await g.getByText('You closed the wallet request.').waitFor(); check('a closed wallet request is said plainly and nothing is lost', await g.getByText('one.txt, ').count() === 1);
  await go.click(); await g.getByRole('heading', { name: /Fund \d+ is open/ }).waitFor({ timeout: 60000 }); const id = +(await g.locator('h1').innerText()).match(/\d+/)[0], c = await fund.funds(id); check(`fund ${id} is on the chain with 3 files and its money`, c.terms.pieces === 3n && c.owner === OTHER.address && c[2] === ethers.parseEther('0.00001'), p.sent[0].h);
  const [d] = await Promise.all([g.waitForEvent('download'), g.getByRole('button', { name: 'Download the folder' }).click()]), z = path.join(tmp, 'o.zip'); await d.saveAs(z); const u = unzip(z); check('the folder has the files unchanged and their list', f.every(x => u[path.basename(x)][0] === sha(fs.readFileSync(x))) && JSON.parse(u['mirror-files.json'][1]).length === 3);
  await g.getByRole('link', { name: `Go to fund ${id}` }).click(); await g.getByText('The names appear when').waitFor(); await g.fill('#add', '0.000002'); await g.getByRole('button', { name: 'Add money' }).click(); await g.getByText('Added. Thank you.').waitFor({ timeout: 60000 }); check('money added', (await fund.funds(id))[2] === ethers.parseEther('0.000012'), p.sent[1].h);
}
if (what === 'host') {
  const me = payee('pages').address, [g, p] = await page('/f/4/host', OTHER); await g.fill('#payee', '0x12'); await g.getByText('This is not a wallet address').waitFor(); await g.fill('#payee', me);
  const [d] = await Promise.all([g.waitForEvent('download'), g.getByRole('button', { name: 'Download the folder' }).click()]), z = path.join(tmp, 'h.zip'); await d.saveAs(z); const u = unzip(z), set = JSON.parse(fs.readFileSync(new URL('../../lib/first-set.json', import.meta.url)));
  check('the folder holds the 8 real files, the list and my wallet file', set.every(s => u[s.name][0] === s.sha256) && u['mirror-wallet.txt'][1] === await fund.walletFile(4, me) && Object.keys(u).length === 10);
  await g.fill('#url', 'https://shashi7780.github.io/showthefile-files/vercel/'); await g.getByRole('button', { name: 'Check my website' }).click(); await g.getByRole('alert').filter({ hasText: 'not right yet' }).waitFor({ timeout: 40000 }); check('a wrong folder is explained file by file', await g.getByRole('alert').getByText('mirror-wallet.txt').count() === 1, (await g.getByRole('alert').filter({ hasText: 'not right' }).innerText()).split('\n')[0]);
  await g.fill('#url', 'shashi7780.github.io/showthefile-files/pages/index.html'); await g.getByText('We will check https://shashi7780.github.io/showthefile-files/pages/').waitFor(); const [r] = await Promise.all([g.waitForResponse(r => r.url().endsWith('/api/join') && r.status() !== 409, { timeout: 100000 }), g.getByRole('button', { name: 'Check my website' }).click()]), j = await r.json();
  check('Primus proved the wallet file through the page', /^0x[0-9a-f]{130}$/.test(j.signature), JSON.stringify({ status: r.status(), error: j.error }));
  const data = face.encodeFunctionData('join', [4, j.base, j.payee, j.lineEnd, j.timestampMs, j.signature]), next = await fund.siteCount() + 1n; check('the live contract would take it as the next website', BigInt(await rpcs[0].call({ from: OTHER.address, to: fund.target, data })) === next, 'website ' + next);
  const forged = face.encodeFunctionData('join', [4, j.base, OTHER.address, j.lineEnd, j.timestampMs, j.signature]); check('the same proof with my own wallet is refused', await rpcs[0].call({ from: OTHER.address, to: fund.target, data: forged }).then(() => false, e => face.parseError(e.data)?.name === 'NotSignedByPrimus'));
  await g.getByRole('button', { name: 'Connect Test Wallet' }).click(); await g.getByRole('button', { name: 'Join the fund' }).click(); await g.getByText('You joined.').waitFor({ timeout: 60000 }); check('joined for the first time from the page', (await fund.sites(await fund.siteAt(ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256', 'string'], [4, j.base]))))).joinedMs === BigInt(j.timestampMs), p.sent[0].h);
}
if (what === 'approve') {
  const [g, p] = await page('/f/4', OTHER); await g.getByRole('button', { name: 'Connect Test Wallet' }).first().click(); await g.getByRole('button', { name: 'Approve' }).first().click(); await g.getByText('Its draws start now.').waitFor({ timeout: 60000 }); check('the owner approved a waiting website from the page', (await fund.sites(p.sent[0].args[0])).approved, p.sent[0].h);
}
if (what === 'check') {
  const [g, p] = await page('/f/1', OTHER); await g.getByText('does not start checks by itself').waitFor({ timeout: 30000 }); const c = g.getByRole('button', { name: 'Connect Test Wallet' }); await c.first().click();
  const s = g.getByRole('button', { name: /^Start the check of/ }).first(); let done = false;
  for (let k = 0; k < 3 && !done; k++) { await s.waitFor({ timeout: 100000 }); await s.click(); const t = await g.getByText(/The payment is credited to its wallet|That draw is over|not possible right now|could not read/).first(); await t.waitFor({ timeout: 100000 }); const x = await t.innerText(); done = /credited/.test(x); console.log(x); }
  check('a visitor started and proved a check with their own wallet', done, p.sent.map(x => x.name + ' ' + x.h).join(' '));
}
if (what === 'clear') {
  const [g, p] = await page('/f/1', OTHER); await g.getByRole('button', { name: 'Connect Test Wallet' }).first().click(); const s = g.getByRole('button', { name: /^Clear the late check of/ });
  for (await s.first().waitFor({ timeout: 40000 }); await s.count();) { const n = p.sent.length; await s.first().click(); await g.getByText('Cleared.').waitFor({ timeout: 60000 }); check('a late check was cleared', !(await fund.sites(p.sent[n].args[0])).open, p.sent[n].h); await sleep(2500); }
}
if (what === 'collect') {
  const w = payee('pages'), o = await fund.owed(w.address), gas = await rpcs[0].getBalance(w.address); if (gas < 20_000_000_000_000n) await mined(await push(OTHER, { to: w.address, value: 30_000_000_000_000n }));
  const before = await rpcs[0].getBalance(w.address), [g, p] = await page('/f/1', w); await g.getByRole('button', { name: 'Connect Test Wallet' }).first().click(); await g.getByRole('button', { name: /^Collect/ }).click(); await g.getByText('Collected.').waitFor({ timeout: 60000 }); await sleep(1500);
  const r = await mined(p.sent[0].h), after = await rpcs[0].getBalance(w.address); check(`the website’s wallet collected ${ethers.formatEther(o)} test BNB`, o > 0n && after - before === o - r.gasUsed * r.gasPrice && await fund.owed(w.address) === 0n, p.sent[0].h);
}
check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | ')); await b.close(); finish();
