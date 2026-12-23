// Real touches: buttons and panels must work while another finger is still on the screen (a thumb on the stick), and right after a hit.
// Run: node tests/touch.mjs
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const HOOK=`renderer.render=()=>{};window.E=x=>eval(x);window.requestAnimationFrame=()=>0;`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))},wait=ms=>new Promise(r=>setTimeout(r,ms));

async function device(name,width,height){
  const c=await br.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage(),s=await c.newCDPSession(p),E=x=>p.evaluate(x=>window.E(x),x),is=(n,v,x)=>ok(name+': '+n,v,x);
  p.on('pageerror',e=>is('no page error',false,e.message));await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:90000,polling:100});
  await p.evaluate(()=>{window.clicks=[];addEventListener('click',e=>{const b=e.target.closest('button');clicks.push(b?b.id||b.textContent:e.target.tagName)},true)});
  const touch=(type,pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
  // touchEnd takes the fingers to lift; the rest stay down
  const thumb={x:width*.2,y:height*.7,id:1},hold=async()=>{await touch('touchStart',[thumb]);await wait(20)},lift=()=>touch('touchEnd',[thumb]);
  const mid=q=>p.evaluate(q=>{const e=typeof q==='string'?document.querySelector(q):q;e.scrollIntoView({block:'nearest'});const b=e.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2,id:2}},q);
  // one tap; held = the thumb stays down the whole time. Gives back what got clicked.
  const tap=async(q,held)=>{const a=await mid(q),h=held?[thumb]:[];await p.evaluate(()=>{clicks.length=0});await touch('touchStart',[...h,a]);await wait(40);await touch('touchEnd',[a]);await wait(80);return p.evaluate(()=>clicks.join())};
  const swipe=async(q,held,dx=0,dy=-60)=>{const a=await mid(q),h=held?[thumb]:[];await touch('touchStart',[...h,a]);for(let i=1;i<=6;i++){await touch('touchMove',[...h,{...a,x:a.x+dx*i/6,y:a.y+dy*i/6}]);await wait(16)}await touch('touchEnd',[{...a,x:a.x+dx,y:a.y+dy}]);await wait(80)};
  const top=()=>p.evaluate(()=>document.querySelector('#opts .card').scrollTop);
  const go=()=>E(`mode='fight';setMap(modeMap());start();for(let i=0;i<20;i++)update();0`);

  await go();await tap('#pause');is('pause works with no other finger down',await E(`state==='paused'`));
  await go();await hold();is('the thumb is on the stick',await E('joy.id!==null'));
  let got=await tap('#emo',1);is('emotes open once while running',got==='emo'&&await E(`!$('emoTray').hidden`),got);
  got=await tap('#pause',1);is('pause works once while running',got==='pause'&&await E(`state==='paused'`),got);
  got=await tap('#optBtn',1);is('the gear works with the thumb still down',got==='optBtn'&&await E(`!$('opts').hidden`),got);
  got=await tap('#tabs [data-t=buttons]',1);is('tabs work with the thumb still down',await E(`tab==='buttons'`),got);
  await p.evaluate(()=>{document.querySelector('#opts .card').style.maxHeight='220px'});
  await swipe('#opts [data-tab=buttons] .open .sh',1);is('the panel scrolls with the thumb still down',await top()>25,await top());
  const k=await E('setK');is('and that swipe is not a tap',k==='size',k);
  await lift();is('lifting the thumb lets go of the stick',await E('joy.id===null'));
  got=await tap('#tabs [data-t=view]');is('one finger still taps just once',got.split(',').length===1&&await E(`tab==='view'`),got);

  // sliders: up and down scrolls the panel, sideways moves the slider
  await p.evaluate(()=>{document.querySelector('#opts .card').scrollTop=0});const z=await E('OPT.zoom');
  await swipe('#zoom');is('a swipe up on a slider scrolls the panel',await top()>10,await top());is('and leaves the slider alone',await E('OPT.zoom')===z,await E('OPT.zoom'));
  await E(`OPT.zoom=50;optUI()`);await swipe('#zoom',0,60,0);is('a sideways drag still moves the slider',await E('OPT.zoom')>50,await E('OPT.zoom'));
  await tap('#odone');is('close works',await E(`$('opts').hidden`));

  // right after a real hit, knocked over, thumb still down
  await go();await hold();await E(`player.inv=0;onHit(player,{p:player.pts[2].clone(),v:new V(9,0,0),owner:npcs[0]},'body');for(let i=0;i<3;i++)update();0`);
  is('you are knocked over',await E(`player.state==='down'`),await E('player.state'));got=await tap('#pause',1);is('pause works while knocked over',got==='pause'&&await E(`state==='paused'`),got);await lift();await c.close()}

try{await Promise.all([device('iPhone',750,342),device('iPad',1180,820)])}catch(e){ok('ran to the end',false,e.message)}
await br.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
