// The game moved from /Snowball/ to /snowball/. Old links, old Home Screen icons, and old offline copies must keep working, with everything saved still there.
// The forwarding files belong to the sewmischief.com site, so this fetches the live ones; everything else is local. Run: node tests/moved.mjs [git commit of the game an old icon still has]
import{createRequire}from'node:module';import{execFileSync}from'node:child_process';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),rev=process.argv[2];
const live=f=>execFileSync('curl',['-sSf','https://sewmischief.com/Snowball/'+f]),FWD={'index.html':live(''),'sw.js':live('sw.js')};
const now=n=>fs.readFileSync(path.join(root,n)),old=n=>rev?execFileSync('git',['-C',root,'show',rev+':'+n],{maxBuffer:1e8,stdio:['ignore','pipe','ignore']}):now(n);
const ver=f=>/snowball-(v\d+)/.exec(f('sw.js'))[1],V=ver(now),V0=ver(old),types={'.html':'text/html','.js':'text/javascript','.png':'image/png'};
const HOOK=`renderer.render=()=>{};window.__E=x=>eval(x);`;
// one site per device: before the move the game is at /Snowball/, and after it the forwarding is there and the game is at /snowball/
const site=async()=>{const S={moved:false,live:V};S.srv=http.createServer((q,r)=>{let[,dir,n]=/^\/([^/]*)\/?([^?]*)/.exec(q.url);n=n||'index.html';let b;
    try{if(S.moved&&dir==='Snowball')b=FWD[n];else if(S.moved&&dir==='snowball')b=now(n);else if(!S.moved&&dir==='Snowball')b=old(n);if(!b)throw 0}catch{r.writeHead(404).end();return}
    if(n==='index.html'&&b!==FWD[n])b=b.toString().replace('/*HOOK*/',HOOK).replace("location.protocol==='https:'",'true').replace(`>${V}</div>`,`>${S.moved?S.live:V}</div>`);
    if(n==='sw.js'&&b!==FWD[n]&&S.moved)b=b.toString().replace('snowball-'+V,'snowball-'+S.live);
    r.writeHead(200,{'content-type':types[path.extname(n)]||'application/octet-stream','cache-control':'max-age=600'}).end(q.method==='HEAD'?undefined:b)});
  await new Promise(r=>S.srv.listen(0,r));S.port=S.srv.address().port;S.at=`http://localhost:${S.port}/`;
  S.down=()=>new Promise(r=>{S.srv.close(r);S.srv.closeAllConnections()});S.up=()=>new Promise(r=>S.srv.listen(S.port,r));return S};
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-features=WebRtcHideLocalIpsWithMdns']});
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const wait=(p,f,a,t=60000)=>p.waitForFunction(f,a,{timeout:t,polling:100}).then(()=>true,()=>false);
const relay=new Set(),nostr=ws=>{const o={ws,q:new Map()};relay.add(o);ws.onClose(()=>relay.delete(o));ws.onMessage(d=>{const m=JSON.parse(d);if(m[0]==='REQ'){o.q.set(m[1],m.slice(2));ws.send(JSON.stringify(['EOSE',m[1]]))}else if(m[0]==='CLOSE')o.q.delete(m[1]);
  else if(m[0]==='EVENT'){const e=m[1],t=e.tags.filter(t=>t[0]==='x').map(t=>t[1]);ws.send(JSON.stringify(['OK',e.id,true,'']));for(const s of relay)for(const[i,F]of s.q)if(F.some(f=>(!f.kinds||f.kinds.includes(e.kind))&&(!f['#x']||f['#x'].some(x=>t.includes(x)))))s.ws.send(JSON.stringify(['EVENT',i,e]))}})};
// icon = opened from the Home Screen. Closing and opening the page is closing and opening the app.
const device=async(name,icon)=>{const c=await br.newContext({viewport:{width:844,height:480}});await c.route(/jsdelivr|fonts\.g/,r=>r.abort());await c.routeWebSocket('ws://relay.test/',nostr);
  await c.addInitScript(icon=>{if(icon)Object.defineProperty(navigator,'standalone',{get:()=>true});window.SB_RELAYS=['ws://relay.test/'];window.SB_BOARDS=[];window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),16)},icon);
  const D={c,async open(u){if(D.p)await D.p.close();const p=D.p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));p.E=x=>p.evaluate(x=>__E(x),x);await p.goto(u);D.ran=await wait(p,()=>window.__E&&!document.getElementById('load'));return p}};return D};
const save=p=>p.evaluate(async()=>{await navigator.serviceWorker.ready;localStorage.setItem('sbCamp','{"1":1}');localStorage.setItem('sbName','Pip');for(const k of['dodgy-v3','field-day-v2'])await(await caches.open(k)).put('x',new Response('x'))});
const kept=p=>p.evaluate(()=>localStorage.getItem('sbCamp')==='{"1":1}'&&localStorage.getItem('sbName')==='Pip'),shows=p=>p.evaluate(()=>document.getElementById('ver')?.textContent),where=p=>p.evaluate(()=>location.pathname+location.hash);
const others=p=>p.evaluate(async()=>{const k=await caches.keys();return k.includes('dodgy-v3')&&k.includes('field-day-v2')});

await Promise.all([
(async()=>{const S=await site(),D=await device('tab');let p=await D.open(S.at+'Snowball/');await save(p);S.moved=true;
  p=await D.open(S.at+'Snowball/');await wait(p,()=>location.pathname==='/snowball/'&&window.__E);ok('old link: goes to the new address',await where(p)==='/snowball/'&&await shows(p)===V,await where(p));
  ok('old link: saved things are there',await kept(p));await p.evaluate(()=>navigator.serviceWorker.ready);await wait(p,()=>navigator.serviceWorker.controller);
  ok("old link: the other games' offline copies are there",await others(p));await S.down();p=await D.open(S.at+'snowball/');ok('new address: opens with no internet',D.ran&&await shows(p)===V);
  p=await D.open(S.at+'Snowball/');ok('old link: opens with no internet',D.ran);await S.up();await D.c.close();await S.down()})(),
(async()=>{const S=await site(),D=await device('icon',true);let p=await D.open(S.at+'Snowball/');await save(p);S.moved=true;
  p=await D.open(S.at+'Snowball/');ok('old icon: opens the game in place',D.ran&&await where(p)==='/Snowball/'&&await shows(p)===V,await where(p));ok('old icon: saved things are there',await kept(p));
  await wait(p,async()=>(await navigator.serviceWorker.getRegistrations()).length===2);await wait(p,async()=>(await caches.keys()).includes('moved/Snowball/'));await p.waitForTimeout(1500);
  p=await D.open(S.at+'Snowball/');ok('old icon: opens again',D.ran&&await shows(p)===V);
  await S.down();p=await D.open(S.at+'Snowball/');ok('old icon: opens with no internet',D.ran&&await shows(p)===V&&await kept(p));await S.up();
  p=await D.open(S.at+'Snowball/');S.live='v9998';await p.evaluate(()=>{const n=Date.now;Date.now=()=>n()+60000;document.dispatchEvent(new Event('visibilitychange'));Date.now=n});
  ok('old icon: hears about a new version',await wait(p,()=>document.body.classList.contains('newer'),null,8000));
  await p.evaluate(()=>{window.same=1;document.getElementById('upBtn').click()});await wait(p,()=>!window.same&&window.__E&&!document.getElementById('load'));ok('old icon: Update brings it in',await shows(p)==='v9998',await shows(p));
  ok("old icon: saved things and the other games' offline copies are there",await kept(p)&&await others(p));
  await S.down();p=await D.open(S.at+'Snowball/');ok('old icon: the new version opens with no internet',D.ran&&await shows(p)==='v9998',D.ran&&await shows(p));await D.c.close()})(),
(async()=>{const S=await site(),D=await device('icon offline',true);let p=await D.open(S.at+'Snowball/');await save(p);S.moved=true;await S.down();
  p=await D.open(S.at+'Snowball/');ok('old icon, not online since the move: the old copy still opens',D.ran&&[V0,undefined].includes(await shows(p))&&await kept(p));await S.up();
  p=await D.open(S.at+'Snowball/');ok('and then the new one',D.ran&&await shows(p)===V);await D.c.close();await S.down()})(),
(async()=>{const S=await site();S.moved=true;const I=await device('host',true),D=await device('friend');let h=await I.open(S.at+'Snowball/');
  await h.evaluate(()=>{navigator.share=async o=>{window.sent=o.url}});await h.click('#crewBtn');await h.click('#crStart');await h.click('#crLink');const u=await h.evaluate(()=>window.sent),code=await h.E("NET.code.join('-')");
  ok('Play together from an old icon: sends the new address',u===S.at+'snowball/#join='+code,u);
  const a=await D.open(S.at+'Snowball/#join='+code);await wait(a,()=>location.pathname==='/snowball/'&&window.__E);await h.waitForSelector('#crList button.go',{timeout:40000}).catch(()=>{});ok('an old Play together link: asks to join the same game',await h.isVisible('#crList button.go'));
  await h.click('#crList button.go').catch(()=>{});ok('old address and new address play together',await wait(a,()=>__E('!!NET.host&&NET.way')==='direct',null,15000));
  await h.click('#crGo');await h.click('#modes [data-g=fight]');await h.click('#pickGo');ok('and a match starts',await wait(a,()=>__E("state==='play'&&NET.on"),null,10000));await I.c.close();await D.c.close();await S.down()})(),
]);
await br.close();console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
