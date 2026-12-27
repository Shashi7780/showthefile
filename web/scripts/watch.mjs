// Keeps the watcher awake when no page is open. Usage: npm run watch -- http://localhost:4340 [minutes]
const [base = 'http://localhost:4340', min = '0'] = process.argv.slice(2), end = +min ? Date.now() + min * 60000 : Infinity;
while (Date.now() < end) {
  try { const r = await (await fetch(base + '/api/tick', { method: 'POST', signal: AbortSignal.timeout(130000) })).json(); if (r.did.length || r.state !== 'watching') console.log(new Date().toISOString(), r.state, ...r.did.map(d => `website ${d.site} ${d.did} ${d.tx ?? ''}`)); } catch (e) { console.log(new Date().toISOString(), 'no answer', e.message); }
  await new Promise(r => setTimeout(r, 25000));
}
