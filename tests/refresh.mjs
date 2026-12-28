// Refresh / update (Cozy Controls, Game): brings in a newer version, keeps saved things and other games' offline copies, and is safe with no internet.
// Uses the real sw.js on a small local site with GitHub's 10 minute browser cache. Run: node tests/refresh.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const v=/C='snowball-(v\d+)'/.exec(fs.readFileSync(path.join(root,'sw.js'),'utf8'))[1],V2='v9998',V3='v9999';
const types={'.html':'text/html','.js':'text/javascript','.png':'image/png'};
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.G={go(){mode='fight';setMap('yard');start();for(let i=0;i<60;i++){update();render()}$('pause').click()},draw(){for(let i=0;i<30;i++)render();draw(scene,cam)},host(on){NET.role=on?1:0}};window.requestAnimationFrame=()=>0;`;
// each device gets its own site: live = the version it serves, broken = one file is missing
const site=async()=>{const S={live:v,broken:false};
  S.srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],n=u==='/snowball/'?'index.html':u.replace('/snowball/','');let b;
    try{if(!u.startsWith('/snowball/')||S.broken&&n==='link.js')throw 0;b=fs.readFileSync(path.join(root,n))}catch{r.writeHead(404).end();return}
    if(n==='index.html')b=b.toString().replace('/*HOOK*/',HOOK).replace(`<div id="ver" aria-hidden="true">${v}`,`<div id="ver" aria-hidden="true">${S.live}`).replace("location.protocol==='https:'",'true');
    if(n==='link.js')b=b+`\n//${S.live}`;
    if(n==='sw.js')b=b.toString().replace('snowball-'+v,'snowball-'+S.live);
    r.writeHead(200,{'content-type':types[path.extname(n)]||'application/octet-stream','cache-control':'max-age=600'}).end(q.method==='HEAD'?undefined:b)});
  await new Promise(r=>S.srv.listen(0,r));S.port=S.srv.address().port;S.url=`http://localhost:${S.port}/snowball/`;
  S.down=()=>new Promise(r=>{S.srv.close(r);S.srv.closeAllConnections()});S.up=()=>new Promise(r=>S.srv.listen(S.port,r));return S};
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
await Promise.all([['iPad',{width:1180,height:820}],['iPhone',{width:844,height:390}],['iPhone tall',{width:390,height:844}]].map(async([name,vp])=>{
  const S=await site(),c=await br.newContext({viewport:vp,hasTouch:true,deviceScaleFactor:shots?2:1}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await c.route(/jsdelivr|fonts\.g/,r=>r.abort());
  const ready=()=>p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100}),ver=()=>p.textContent('#ver'),label=()=>p.textContent('#upBtn em');
  const says=t=>p.waitForFunction(t=>document.querySelector('#upBtn em').textContent===t,t,{timeout:15000,polling:50}).then(()=>true,()=>false);
  const open=async()=>{await p.tap('#optBtn');await p.tap('#tabs [data-t=game]')};
  const gone=()=>p.evaluate(()=>window.same=1),again=async()=>{await p.waitForFunction(()=>!window.same,null,{timeout:60000,polling:100});await ready()};
  const snap=async n=>{if(shots){await p.evaluate(()=>G.draw());await p.screenshot({path:`${shots}/${name}-${n}.png`})}};
  const caches_=()=>p.evaluate(async()=>{const k=(await caches.keys()).sort(),m=k.find(x=>x.startsWith('snowball-')),l=await(await caches.open(m)).match('link.js');return{k,link:(await l.text()).split('//').pop()}});
  await p.goto(S.url);await ready();await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{polling:100});
  await p.evaluate(async()=>{localStorage.setItem('sbCamp','{"1":1}');localStorage.setItem('sbOpts','{"zoom":35}');for(const k of['dodgy-v3','field-day-v2'])await(await caches.open(k)).put('x',new Response('x'))});
  await open();const box=await p.evaluate(()=>{const b=document.getElementById('upBtn'),r=b.getBoundingClientRect(),c=document.querySelector('#opts .card').getBoundingClientRect();return{h:r.height,row:document.querySelector('.set[data-k=speed] .sh').getBoundingClientRect().height,in:r.left>=c.left&&r.right<=c.right&&r.bottom<=innerHeight}});
  ok(`${name} the button shows this version and fits`,await label()===v&&box.h>box.row-.5&&box.in,[await label(),box]);await snap('settings');
  // nothing new: it still loads the page again
  await gone();await p.tap('#upBtn');await again();ok(name+' same version: loads again',await ver()===v,await ver());
  // no internet: stays put, then still opens offline
  await S.down();await open();await gone();await p.tap('#upBtn');ok(name+' no internet: says so',await says('No internet'),await label());await snap('offline');
  ok(name+' no internet: the game stays open, and the button comes back',await p.evaluate(()=>window.same===1&&!document.getElementById('upBtn').disabled)&&await says(v));
  await p.reload();await ready();ok(name+' no internet: the game still opens',await ver()===v,await ver());await S.up();
  // a new version that only half arrives changes nothing
  S.live=V2;S.broken=true;await open();await gone();await p.tap('#upBtn');ok(name+' half a download: says try again',await says('Try again'),await label());let k=await caches_();
  ok(name+' half a download: the old copy is whole',k.k.includes('snowball-'+v)&&k.link===v,k);S.broken=false;
  // mid match it asks first
  await p.tap('#odone');await p.evaluate(()=>G.go());await open();await says(v);await p.tap('#upBtn');const ask=await label();await p.waitForTimeout(500);
  const fit=await p.evaluate(()=>{const b=document.getElementById('upBtn');return b.scrollWidth<=b.clientWidth});ok(name+' in a match: asks first',/End match/.test(ask)&&fit&&await p.evaluate(()=>window.same===1),[ask,fit]);await snap('match');
  ok(name+' in a match: forgets the first tap after a while',await says(v));
  // the new version, with a second tap
  await p.tap('#upBtn');await p.tap('#upBtn');await again();k=await caches_();
  ok(name+' new version arrives, all of it',await ver()===V2&&k.link===V2,[await ver(),k]);
  ok(name+" only Snowball's old copy is gone",k.k.join()===['dodgy-v3','field-day-v2','snowball-'+V2].join(),k.k);
  ok(name+' Story progress and settings are kept',await p.evaluate(()=>localStorage.getItem('sbCamp')==='{"1":1}'&&JSON.parse(localStorage.getItem('sbOpts')).zoom===35));
  // linked with friends counts as a match; and right after a publish, the 10 minute browser cache doesn't hide it
  S.live=V3;await p.evaluate(()=>G.host(true));await open();await p.tap('#upBtn');ok(name+' playing together: asks first',/End match/.test(await label()),await label());await gone();await p.tap('#upBtn');await again();ok(name+' right after another publish: newest version',await ver()===V3,await ver());
  // the game stays open while a newer version comes out: the gear turns red when you come back to it, and Update is the first thing behind it
  const V4='v10000',V5='v10001',back=()=>p.evaluate(()=>{const n=Date.now;Date.now=()=>n()+60000*(window.later=(window.later||0)+1);document.dispatchEvent(new Event('visibilitychange'));Date.now=n}),red=()=>p.evaluate(()=>document.body.classList.contains('newer'));
  const turns=()=>p.waitForFunction(()=>document.body.classList.contains('newer'),null,{timeout:8000,polling:50}).then(()=>true,()=>false);
  await back();await p.waitForTimeout(400);ok(name+' newest already: the gear stays plain',!await red());
  S.live=V4;await back();ok(name+' a newer version: the gear turns red',await turns());await snap('new');
  const page=await p.evaluate(()=>window.same=1);await p.waitForTimeout(500);ok(name+' and it never reloads by itself',page===1&&await p.evaluate(()=>window.same===1)&&await ver()===V3);
  await p.tap('#optBtn');const first=await p.evaluate(()=>{const s=document.querySelector('#opts [data-tab=game]'),b=document.getElementById('upBtn'),r=b.getBoundingClientRect();return{shown:b.checkVisibility()&&r.top>=0&&r.bottom<=innerHeight,first:s.firstElementChild.contains(b),fits:b.scrollWidth<=b.clientWidth,text:b.textContent}});
  ok(name+' Update is the first thing behind it',first.shown&&first.first&&first.fits&&first.text==='Update Snowball'+V3+' → '+V4,first);await snap('new-settings');
  await S.down();await p.tap('#upBtn');ok(name+' update with no internet: says so and stays',await says('No internet')&&await p.evaluate(()=>window.same===1));await S.up();
  await says(V3+' → '+V4);await p.tap('#upBtn');await again();ok(name+' one more tap updates, and the gear is plain again',await ver()===V4&&!await red(),await ver());
  await p.evaluate(()=>{document.querySelectorAll('.ov').forEach(o=>o.hidden=true);G.go()});S.live=V5;await back();await turns();await snap('new-paused');
  await p.tap('#optBtn');await gone();await p.tap('#upBtn');await p.waitForTimeout(400);ok(name+' paused match: asks before updating',/End match/.test(await label())&&await p.evaluate(()=>window.same===1),await label());await p.tap('#upBtn');await again();ok(name+' and the second tap updates',await ver()===V5,await ver());
  await S.down();await p.reload();await ready();ok(name+' and the new version opens offline',await ver()===V5,await ver());
  await c.close()}));
await br.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
