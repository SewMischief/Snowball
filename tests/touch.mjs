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
  // the browser forgets to say that a finger lifted, like an iPhone or iPad does after a system swipe or an alert
  await p.addInitScript(()=>{window.lose=[];for(const n of['pointerup','pointercancel','lostpointercapture','touchend','touchcancel'])addEventListener(n,e=>{if(lose.includes(n))e.stopImmediatePropagation()},true)});
  const ALL=['pointerup','pointercancel','lostpointercapture','touchend','touchcancel'],lost=async(pt,l=ALL)=>{await p.evaluate(l=>{window.lose=l},l);await touch('touchEnd',[pt]);await wait(40);await p.evaluate(()=>{window.lose=[]})};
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
  is('you are knocked over',await E(`player.state==='down'`),await E('player.state'));got=await tap('#pause',1);is('pause works while knocked over',got==='pause'&&await E(`state==='paused'`),got);await lift();

  // lost fingers: the stick, the view, and the buttons must all let go
  const T=(id,x,y)=>({x:width*x,y:height*y,id}),down=async(...f)=>{await touch('touchStart',f);await wait(30)},move=async(...f)=>{await touch('touchMove',f);await wait(30)},up=async f=>{await touch('touchEnd',[f]);await wait(40)};
  const held=()=>E('[joy.id,look.id,tj.id,scoopHeld,holding].map(x=>x===null?0:+!!x).join("")'),run=()=>E('Math.hypot(joy.dx,joy.dy)'),yaw=()=>E('camYaw');
  await go();await down(T(11,.2,.7));await move(T(11,.26,.7));is('the stick runs',await run()>.3);await lost(T(11,.26,.7));
  let y=await yaw();await down(T(12,.2,.7));await move(T(12,.2,.6));is('after a lost lift, the stick is the stick again',await E('joy.id!==null&&look.id===null&&joy.dy<-.3&&Math.abs(joy.dx)<.1'),await held());
  is('and it does not turn the view',await yaw()===y);await up(T(12,.2,.6));is('and it lets go',await held()==='00000'&&await run()===0,await held());

  await go();await down(T(13,.5,.4));await lost(T(13,.5,.4));y=await yaw();await down(T(14,.5,.4));await move(T(14,.6,.4));is('a lost view finger does not block the next one',await yaw()!==y);await up(T(14,.6,.4));is('and the view lets go',await held()==='00000',await held());

  // the other finger stays: only the lost one is dropped
  await go();await down(T(15,.2,.7));await down(T(15,.2,.7),T(16,.5,.4));await lost(T(16,.5,.4));await move(T(15,.26,.7));await wait(30);
  is('a lost view finger goes, the thumb on the stick stays',await held()==='10000'&&await run()>.3,await held());await up(T(15,.26,.7));
  await go();await down(T(17,.2,.7));await move(T(17,.26,.7));await down(T(17,.26,.7),T(18,.5,.4));await lost(T(17,.26,.7));await up(T(18,.5,.4));is('lifting another finger frees a lost stick',await held()==='00000'&&await run()===0,await held());

  // Safari takes the finger away and only says that the capture is gone
  await go();await down(T(19,.2,.7));await move(T(19,.26,.7));await lost(T(19,.26,.7),ALL.filter(n=>n!=='lostpointercapture'));is('losing the capture stops the run at once',await held()==='00000'&&await run()===0,await held());

  await go();const th={...await mid('#bThrow'),id:21};await down(th);await move({...th,x:th.x-30});is('Throw is held',await held()==='00101',await held());await lost(th);const n=await E('player.ammo');
  await down({...th,id:22});is('after a lost lift, that ball flies on the next press, and Throw is held again',await held()==='00101'&&await E('Math.abs(tj.dx)<.05&&player.ammo')===n-1,await held());await up({...th,id:22});is('and the new press throws once',await held()==='00000'&&await E('player.ammo')===n-2,await held());
  await go();const sc={...await mid('#bScoop'),id:23};await down(sc);await lost(sc);await down(T(24,.5,.4));is('a lost Scoop lets go',await E('!scoopHeld'));await up(T(24,.5,.4));

  // leaving the app
  await go();await down(T(25,.2,.7));await move(T(25,.26,.7));await E(`dispatchEvent(new Event('blur'));0`);is('leaving the app lets go of the stick',await held()==='00000'&&await run()===0,await held());await up(T(25,.26,.7));

  // nothing lost: both thumbs keep working through every lift and tap
  await go();await down(T(26,.2,.7));await move(T(26,.26,.7));await down(T(26,.26,.7),T(27,.5,.4));await up(T(27,.5,.4));await down(T(26,.26,.7),T(28,.55,.4));await move(T(26,.26,.7),T(28,.27,.68));await wait(30);
  is('two real fingers are both kept, even close together',await held()==='11000'&&await run()>.3,await held());await up(T(26,.26,.7));is('and each lifts on its own',await held()==='01000',await held());await up(T(28,.27,.68));

  // Pause never misses: a sliding finger, a tap just beside it, a tap the system takes away
  const pz=async(n,f,g=f,held,end='touchEnd')=>{await go();if(held)await down(thumb);const h=held?[thumb]:[],a={...await mid('#pause'),id:31};await p.evaluate(()=>{clicks.length=0});
    await touch('touchStart',[...h,{...a,x:a.x+f[0],y:a.y+f[1]}]);await wait(20);if(f!==g){await touch('touchMove',[...h,{...a,x:a.x+g[0],y:a.y+g[1]}]);await wait(20)}
    await touch(end,end==='touchCancel'?[]:[{...a,x:a.x+g[0],y:a.y+g[1]}]);await wait(80);if(held&&end!=='touchCancel')await lift();const cl=await p.evaluate(()=>clicks.join());is('Pause works '+n,await E(`state==='paused'&&$('opts').hidden`)&&cl==='pause',cl)};
  await pz('with a plain tap',[0,0]);await pz('with a sliding finger',[-8,0],[-20,14]);await pz('with a sliding finger and the thumb down',[-8,0],[-20,14],1);await pz('just beside the button',[0,34]);await pz('when the system takes the finger away',[0,0],[0,0],0,'touchCancel');
  await go();{const a={...await mid('#emo'),id:32};await touch('touchStart',[a]);await touch('touchMove',[{...a,x:a.x+16}]);await wait(20);await touch('touchEnd',[{...a,x:a.x+16}]);await wait(80);is('emotes open once with a sliding finger',await E(`!$('emoTray').hidden`))}

  // tilt aim on: dragging and tilting add up, with or without snow in hand
  const rad=.2,near=(a,b)=>Math.abs(a-b)<.02;for(const t of[1,2])for(const thr of[0,1]){await go();await E(`OPT.aimTilt=${t};OPT.aimTiltK=1;OPT.look=1;npcs.forEach(n=>n.brain.cd=99);player.inv=99;0`);
    const f=T(33,.6,.35),h={...await mid('#bThrow'),id:34},o=thr?[h]:[];if(thr)await down(h);const a=await yaw();await down(...o,f);await move(...o,{...f,x:f.x+50});const b=await yaw();
    await E(`TILT.yaw+=${rad}*180/Math.PI;update();0`);const m=await yaw();await move(...o,{...f,x:f.x+100});const e=await yaw(),name=`tilt ${t}, Throw ${thr?'held':'free'}: `;
    is(name+'dragging turns the view',a-b>.2,a-b);is(name+(t===2||thr?'tilting adds to the drag':'tilt waits for Throw'),near(m-b,t===2||thr?rad:0),m-b);is(name+'and the drag goes on',near(m-e,a-b),[m-e,a-b]);await up({...f,x:f.x+100});if(thr)await up(h)}
  await go();await E('OPT.aimTilt=1;player.ammo=0;updAmmo();0');{const h={...await mid('#bThrow'),id:35},a=await yaw();await down(h);await move({...h,x:h.x-40});is('dragging Throw turns the view with no snow too',await yaw()-a>.1);await up({...h,x:h.x-40})}
  await E('OPT.aimTilt=0;0');await c.close()}

try{await Promise.all([device('iPhone',750,342),device('iPad',1180,820)])}catch(e){ok('ran to the end',false,e.message)}
await br.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
