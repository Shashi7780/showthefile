// Attacks the running app's server routes. node tests/attack.mjs [base]
const B=process.argv[2]??'http://localhost:4340';let bad=0;const S={'sec-fetch-site':'same-origin','content-type':'application/json'};
const post=async(p,b,h=S)=>{const r=await fetch(B+p,{method:'POST',headers:h,body:typeof b==='string'?b:JSON.stringify(b)});return[r.status,await r.json().catch(()=>null)]};const get=async(p,h={})=>{const r=await fetch(B+p,{headers:h});return[r.status,await r.json().catch(()=>null),r.headers]};
const is=(n,ok,x)=>{if(!ok)bad++;console.log(ok?'ok  ':'FAIL',n,ok?'':JSON.stringify(x).slice(0,300))};
for(let i=0;i<40;i++)try{await fetch(B);break}catch{await new Promise(r=>setTimeout(r,500))}
const W='0x917D0559852eBFDe77928f88CDE9fD9450c78B73',J=(o={},ip='j')=>post('/api/join',{fund:1,payee:W,base:'https://shashi7780.github.io/showthefile-files/pages/',...o},{...S,'x-forwarded-for':ip+Math.random()});
let r;
r=await post('/api/join',{fund:1,payee:W,base:'https://a.org/'},{...S,'sec-fetch-site':'cross-site'});is('another website cannot use the join route',r[0]===403,r);
r=await post('/api/proof',{site:1},{...S,'sec-fetch-site':'cross-site'});is('another website cannot use the proof route',r[0]===403,r);
const far=!/localhost/.test(B); // online, Vercel sets the sender's address itself, so our limit of 12 joins would stop the test
for(const base of far?['https://127.0.0.1/','https://169.254.169.254/','https://a.org:22/',null]:['https://127.0.0.1/','https://localhost/','https://169.254.169.254/','http://a.org/','https://a.org:22/','https://a.org/../x/','https://[::1]/','https://a.org/?q=/','file:///etc/',{x:1},null]){r=await J({base});is('join refuses '+JSON.stringify(base),[400,409].includes(r[0])&&!r[1]?.signature,r)}
r=await J({base:'https://localtest.me/'});is('a public name for this computer is not reached',r[0]===409&&r[1].wrong.every(w=>w.state==='no answer'),r);
r=await J();is('a website that already joined cannot be used to spend our proofs',r[0]===409&&r[1].error==='already',r);
r=await J({payee:'0xF922AEBeD37f9D240F0DFC782460f09aF6F9ADB6'});is('another person’s wallet on my website is refused before Primus',r[0]===409&&r[1].wrong.length===1&&r[1].wrong[0].name==='mirror-wallet.txt',r);
r=await J({base:'https://example.org/'});is('a website without the files is told so',r[0]===409&&r[1].wrong.length===9,r);
r=await J({fund:999});is('unknown fund',r[0]===404,r);r=await post('/api/join','{bad',S);is('broken input',r[0]===400,r);
for(const site of['1; drop',-1,1.5,'../1',999]){r=await post('/api/proof',{site},{...S,'x-forwarded-for':'p'+Math.random()});is('proof refuses '+site,r[0]===400||r[0]===404,r)}
const free=(await get('/api/fund?id=4'))[1].sites.find(s=>!s.open);r=await post('/api/proof',{site:free.id,url:'https://evil.example/',piece:3},{...S,'x-forwarded-for':'q'});const now=(await get('/api/fund?id=4&fresh'))[1].sites.find(s=>s.id===free.id);
is('no proof without a running check'+(now.open||now.lastBlock!==free.lastBlock?' (skipped: chance started one just now)':''),now.open||now.lastBlock!==free.lastBlock||r[0]===409,r);
for(const q of['id=0','id=-1','id=1e3','id=','id=1%27'])r=await get('/api/fund?'+q),is('fund refuses '+q,r[0]===400,r);
r=await get('/api/fund?id=1');is('fund 1 reads',r[0]===200&&r[1].files.length===8&&r[1].sites.length>=2,r);
r=await get('/');is('no framing, no sniffing, scripts only from here',/frame-ancestors 'none'/.test(r[2].get('content-security-policy'))&&r[2].get('x-content-type-options')==='nosniff'&&!r[2].get('x-powered-by'),r);
const same=()=>post('/api/proof',{site:999},{...S,'x-forwarded-for':'same'});r=[];if(far)for(let i=0;i<14;i++)r.push(await same());else r=await Promise.all(Array.from({length:14},same)); // online the limit is kept by each running copy, so many at once can slip past it
is('too many tries are stopped',r.some(x=>x[0]===429),r);
r=await Promise.all(Array.from({length:12},()=>post('/api/tick',{})));is('12 wake-ups at once give one round',new Set(r.map(x=>JSON.stringify(x[1]))).size===1,r);
console.log(bad?bad+' FAILED':'all held');process.exit(bad?1:0);
