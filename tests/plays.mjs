// The play counter: what the game sends, what the counter keeps, and that the game plays the same when the counter is blocked, broken, or never answers.
// The game runs at the real address, but every request is answered here, so nothing reaches the live site or the live counter. Run: node tests/plays.mjs
import{createRequire}from'node:module';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';import{DatabaseSync}from'node:sqlite';
const{chromium,devices}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),read=f=>fs.readFileSync(path.join(root,f));
const worker=(await import('data:text/javascript,'+encodeURIComponent(read('counter/worker.js')))).default;
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const SITE='https://sewmischief.com',day=new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});
// a real SQLite database behind the same calls D1 has
const store=()=>{const s=new DatabaseSync(':memory:');s.exec(read('counter/schema.sql')+'');return{s,prepare:q=>({bind:(...a)=>({q,a})}),batch:async l=>l.map(x=>s.prepare(x.q).run(...x.a)),all(){return s.prepare('SELECT kind,name,n FROM plays WHERE day=? ORDER BY kind,name').all(day).map(r=>r.kind+' '+r.name+' '+r.n)}}};
const send=(DB,body,h={})=>worker.fetch(new Request('https://x/',{method:'POST',body,headers:{origin:SITE,...h}}),{DB});

/* the counter */
{const D=store(),st=async(...a)=>(await send(D,...a)).status;
  ok('counts an open, a player, and a game',await st('{"d":"ipad","o":1,"p":1,"g":"run"}')===204&&D.all().join()==='game run 1,open ipad 1,player ipad 1',D.all());
  await st('{"d":"ipad","g":"run"}');ok('the next game adds only a game',D.all().join()==='game run 2,open ipad 1,player ipad 1',D.all());
  const was=D.all().join(),r=[await st('{"d":"ipad","g":"run"}',{origin:'https://elsewhere.com'}),await st('hello'),await st('null'),await st('{"d":"fridge","o":1}'),await st('{"d":"ipad","g":"<b>"}'),await st('{"d":"ipad"}'),await st('{"d":"ipad","g":"run","x":"'+'y'.repeat(300)+'"}'),(await worker.fetch(new Request('https://x/'),{DB:D})).status];
  ok('turns away other sites, nonsense, and long messages',r.join()==='403,400,400,400,400,400,413,405'&&D.all().join()===was,r);
  D.s.exec("UPDATE plays SET n=1000 WHERE kind='game'");await st('{"d":"ipad","g":"run"}');ok('a total stops at 1000 a day',D.all()[0]==='game run 1000',D.all());
  ok('a broken database gives an error, not a crash',(await send({prepare:D.prepare,batch:async()=>{throw 0}},'{"d":"ipad","o":1}')).status===503);
  const src=read('index.html')+'',modes=Object.keys(Function('return'+/const MODE_T=(\{[^}]*\})/.exec(src)[1])()),G=Function('return'+/const GAMES=(\[[^\]]*\])/.exec(read('counter/worker.js')+'')[1])();
  ok('knows every mode in the game',[...modes,'mom','dad','sis','bro'].every(m=>G.includes(m)),modes.filter(m=>!G.includes(m)))}

/* the game */
const HOOK=`renderer.render=()=>{};window.E=c=>eval(c);window.requestAnimationFrame=()=>0;`,types={'.html':'text/html','.js':'text/javascript','.png':'image/png'};
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const open=async({as='ipad',reply='ok',host=SITE,robot=false}={})=>{const D=store(),sent=[],net={reply},ua={ipad:['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',5],iphone:[devices['iPhone 15'].userAgent,5],android:[devices['Pixel 7'].userAgent,5],computer:['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',0]}[as];
  const c=await br.newContext({viewport:{width:1180,height:820},hasTouch:true,userAgent:ua[0],serviceWorkers:'block'}),errs=[];
  await c.addInitScript(([n,robot])=>{Object.defineProperty(navigator,'maxTouchPoints',{get:()=>n});Object.defineProperty(navigator,'webdriver',{get:()=>robot})},[ua[1],robot]);
  await c.route('**/*',async r=>{const u=new URL(r.request().url());
    if(u.host.endsWith('workers.dev')){const q=r.request();sent.push({body:q.postData(),cookie:(await q.allHeaders()).cookie});
      if(net.reply==='never')return;if(net.reply==='blocked')return r.abort();if(net.reply==='broken')return r.fulfill({status:500,headers:{'access-control-allow-origin':SITE}});
      const a=await send(D,q.postData(),{origin:(await q.allHeaders()).origin||''});return r.fulfill({status:a.status,headers:Object.fromEntries(a.headers)})}
    if(u.origin!==host)return r.abort();const n=u.pathname.replace('/snowball/','')||'index.html';let b;try{b=read(n)}catch(e){return r.fulfill({status:404})}
    return r.fulfill({contentType:types[path.extname(n)]||'application/octet-stream',body:n==='index.html'?(b+'').replace('/*HOOK*/',HOOK):b})});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  const load=async()=>{await p.goto(host+'/snowball/');await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:30000,polling:100});await p.waitForTimeout(300)};await load();
  return{D,sent,net,errs,p,c,load,E:async x=>{const r=await p.evaluate(x=>window.E(x),x);await p.waitForTimeout(200);return r}}};
for(const as of['ipad','iphone','android','computer']){const g=await open({as});ok(as+': opening counts one device',g.D.all().join()===`open ${as} 1`,g.D.all());
  if(as==='ipad'){
    await g.E("$('ezBtn').click()");ok('Mom mode counts a player and a Mom game',g.D.all().join()==='game mom 1,open ipad 1,player ipad 1',g.D.all());
    await g.E("$('pause').click();$('play').click()");ok('pausing and going back is not a new game',g.D.all()[0]==='game mom 1',g.D.all());
    await g.E("ezOff();mode='fight';setMap('yard');start()");await g.load();await g.E("$('dadBtn').click()");
    ok('the same device counts once a day, every game counts',g.D.all().join()==='game dad 1,game fight 1,game mom 1,open ipad 1,player ipad 1',g.D.all());
    await g.E("dadOff();NET.role=2;countPlay('fight');NET.role=0");ok('a friend who joined does not count the game again',g.D.all().join().includes('game fight 1'),g.D.all());
    await g.E("saveLS('sbDay',{o:'2020-01-01',p:'2020-01-01'});COUNTER.busy={};countPlay('run')");ok('a new day counts the device again',g.D.all().join().includes('open ipad 2,player ipad 2'),g.D.all());
    const keys=new Set(g.sent.flatMap(s=>Object.keys(JSON.parse(s.body))));ok('sends only device kind, first time today, and mode, and no cookies',[...keys].sort().join()==='d,g,o,p'&&g.sent.every(s=>!s.cookie),[...keys]);
    ok('the device keeps only the day',await g.E("localStorage.sbDay")===JSON.stringify({o:day,p:day}),await g.E("localStorage.sbDay"))}
  ok(as+': no page error',!g.errs.length,g.errs);await g.c.close()}
{const g=await open({reply:'broken'});await g.E("start()");ok('not counted while the counter is broken',!g.D.all().length&&!await g.E("localStorage.sbDay||''"));g.net.reply='ok';await g.E("start()");ok('counted once it works again',g.D.all().join()==='game run 1,open ipad 1,player ipad 1',g.D.all());await g.c.close()}
{const g=await open({robot:true});await g.E("start()");ok('tests are never counted',!g.sent.length,g.sent);await g.c.close()}
{const g=await open({host:'https://example.com'});await g.E("start()");ok('copies somewhere else are never counted',!g.sent.length,g.sent);await g.c.close()}
{const g=await open();await g.c.setOffline(true);const n=g.sent.length;await g.E("start()");ok('offline sends nothing, and the game starts',g.sent.length===n&&await g.E("state")==='play'&&!g.errs.length,g.errs);await g.c.close()}
// the same random numbers must give the same game, whatever the counter does
{const SEED="{let s=7;Math.random=()=>{s=s*16807%2147483647;return s/2147483647};let t=1e6;performance.now=()=>t+=.01;Date.now=()=>t}",PLAY="mode='fight';setMap('yard');start();for(let i=0;i<600;i++){update();render()}JSON.stringify(chars.map(c=>[c.x,c.z,c.a,c.ammo]).concat([teamScore]))",out={};
  for(const reply of['ok','blocked','broken','never']){const g=await open({reply});await g.E(SEED);out[reply]=await g.E(PLAY);ok(`counter ${reply}: no page error`,!g.errs.length,g.errs);await g.c.close()}
  ok('the game plays exactly the same if the counter is blocked, broken, or never answers',out.ok.length>200&&new Set(Object.values(out)).size===1,Object.values(out).map(x=>x.slice(0,80)))}
await br.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
