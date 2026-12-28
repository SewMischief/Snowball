// Throw must work however a phone reports the lift: late, to another part of the page, with the finger still on its list, or not at all.
// Real touches on an upright iPhone in Mom mode; the test then hides or changes what the browser says about the lift.
// Run: node tests/throw.mjs [another index.html]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),page0=process.argv[2]||path.join(root,'index.html');
const HOOK=`renderer.render=()=>{};window.E=x=>eval(x);window.requestAnimationFrame=()=>0;`,types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=u==='/'?page0:path.join(root,u);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(u==='/')b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const is=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))},wait=ms=>new Promise(r=>setTimeout(r,ms));

async function device(name,kind){
  const c=await br.newContext({viewport:{width:402,height:874},hasTouch:true,isMobile:true}),p=await c.newPage(),s=await c.newCDPSession(p),E=x=>p.evaluate(x=>window.E(x),x);
  // what the browser says about a lift: lose = never said, astray = said to another part of the page, early = the capture goes first, ghost = the finger stays on the list,
  // iphone = as iPhones do it (WebKit bug 220196): when the finger did not move, the lift goes to whatever is under it, not to the button that holds it
  await p.addInitScript(()=>{window.say={lose:[],astray:false,early:false,ghost:null,iphone:false};
    for(const n of['pointerup','pointercancel','lostpointercapture','touchend','touchcancel'])addEventListener(n,e=>{if(e.fake)return;
      if(say.lose.includes(n)){e.stopImmediatePropagation();return}
      const send=(type,to)=>{const f=new PointerEvent(type,{pointerId:e.pointerId,pointerType:e.pointerType,clientX:e.clientX,clientY:e.clientY,bubbles:true,cancelable:true});f.fake=true;to.dispatchEvent(f)};
      if(n==='pointerup'&&say.astray){e.stopImmediatePropagation();send('pointerup',document.body)}
      if(n==='pointerup'&&say.iphone){e.stopImmediatePropagation();send('pointerup',document.elementFromPoint(e.clientX,e.clientY))}
      if(n==='pointerup'&&say.early)send('lostpointercapture',document.getElementById('bThrow'))},true);
    const real=Object.getOwnPropertyDescriptor(TouchEvent.prototype,'touches').get;Object.defineProperty(TouchEvent.prototype,'touches',{get(){const t=[...real.call(this)];if(say.ghost)t.push(say.ghost);return t}})});
  p.on('pageerror',e=>is(name+': no page error',false,e.message));await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:90000,polling:100});
  await E(`window.N=0;{const t=throwBall;throwBall=function(c,...a){if(c===player)N++;return t(c,...a)}};0`);
  const touch=(type,...pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts}),mid=q=>p.evaluate(q=>{const b=document.querySelector(q).getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}},q);
  const say=o=>p.evaluate(o=>Object.assign(say,{lose:[],astray:false,early:false,ghost:null,iphone:false},o),o),run=n=>E(`for(let i=0;i<${n};i++)update();0`);
  const start=async()=>{await say({});await E(`if(tj.id!==null)letGo(tj.id,true);0`);await E(kind==='mom'?`$('ezBtn').click();0`:`ezOff();mode='fight';setMap(modeMap());start();0`);await E(`for(const c of npcs)c.brain.cd=99;player.inv=99;N=0;0`);await run(20)};
  const full=async()=>{await E(`player.ammo=5;updAmmo();0`)},look=()=>E(`({n:N,held:holding,lit:bT.className.replace('btn','').trim(),id:tj.id===null?0:1})`),free=o=>!o.held&&!o.id&&!o.lit;
  let id=100;const T=await(async()=>{await start();return mid('#bThrow')})(),S=await mid('#bScoop'),J={x:90,y:690};
  // press Throw for so many steps of the game (6 = a tap, 80 = past the full charge), then lift
  const press=async(steps,to=T)=>{const f={...T,id:++id};await touch('touchStart',f);await run(steps);if(to!==T)await touch('touchMove',{...to,id:f.id});await touch('touchEnd',{...to,id:f.id});await wait(30);return f};
  const ALL=['pointerup','pointercancel','lostpointercapture','touchend','touchcancel'];const t=(n,v,x)=>is(name+': '+n,v,x);let o;

  // nothing special: one throw for every press
  await full();await press(6);o=await look();t('a tap throws once',o.n===1&&free(o),o);
  await full();await press(80);o=await look();t('a full charge throws once',o.n===2&&free(o),o);
  await full();await press(80,{x:T.x-200,y:T.y-160});o=await look();t('a drag off the button throws once',o.n===3&&free(o),o);
  await full();{const f={...T,id:++id};await touch('touchStart',f);await run(80);await touch('touchCancel');await wait(30);o=await look();t('a touch the phone takes away throws once',o.n===4&&free(o),o)}
  await full();{const j={...J,id:++id},f={...T,id:++id};await touch('touchStart',j);await touch('touchMove',{...j,y:j.y-20});await touch('touchStart',{...j,y:j.y-20},f);await run(40);await touch('touchEnd',f);await wait(30);o=await look();t('with a thumb on the stick it throws once',o.n===5&&free(o)&&await E('joy.id!==null'),o);await touch('touchEnd',{...j,y:j.y-20});await wait(30)}
  await full();{const f={...T,id:++id},g={x:T.x+14,y:T.y+10,id:++id};await touch('touchStart',f);await wait(40);await touch('touchStart',f,g);await run(20);await touch('touchEnd',g);await run(10);await touch('touchEnd',f);await wait(30);o=await look();t('a thumb that lands as two touches throws once',o.n===6&&free(o),o)}
  await full();for(let i=0;i<4;i++){await press(3);await wait(20)}o=await look();t('four quick taps throw four times',o.n===10&&free(o),o);

  // a press near the edge: the pressed button gets smaller, so on an iPhone the lift can go to the snow behind it. This made Throw stop working for good in v72
  for(const[b,m,does]of[['bThrow',T,'throws once'],['bScoop',S,'lets go of Scoop']]){await start();await say({iphone:true});const R=await E(`$('${b}').getBoundingClientRect().width/2`);let good=0,off=[];
    for(let a=0;a<360;a+=30){const x=m.x+Math.cos(a/57.3)*R*.97,y=m.y+Math.sin(a/57.3)*R*.97;if(x>400||y>872){good++;continue}
      await wait(200);if(!await E(`$('${b}').contains(document.elementFromPoint(${x},${y}))`)){off.push('not on it: '+a);continue}
      await full();await E(`N=0;0`);const f={x,y,id:++id};await touch('touchStart',f);const d=await E(b==='bThrow'?'holding':'scoopHeld');await run(6);await wait(200);await touch('touchEnd',f);await wait(20);
      const o=await look();if(d&&(b==='bThrow'?o.n===1&&free(o):!await E(`scoopHeld||bS.classList.contains('press')`)))good++;else off.push([a,d,o])}
    t(`a press near the edge of ${b.slice(1)} ${does}, all around`,good===12,off)}

  // the phone tells another part of the page that the finger lifted
  await start();await say({astray:true});for(let i=0;i<4;i++){await full();await press(i%2?80:6);await wait(230)}o=await look();t('a lift told to another part of the page still throws, every time',o.n===4&&free(o),o);
  {const j={...J,id:++id};await touch('touchStart',j);await touch('touchMove',{...j,y:j.y-30});await run(5);const a=await E('Math.hypot(player.mx,player.mz)');await touch('touchEnd',{...j,y:j.y-30});await wait(30);await run(2);const b=await E('[joy.id,player.mx,player.mz]');t('and the stick stops too',a>.3&&b.every(q=>!q),[a,b]);
   const f={...S,id:++id};await touch('touchStart',f);await run(3);const c=await E('scoopHeld');await touch('touchEnd',f);await wait(30);t('and Scoop too',c&&!await E('scoopHeld'),c)}
  // the snow of a planning game, too
  await E(`mode='sling';setMap(modeMap());start();0`);await run(5);{const f={x:200,y:480,id:++id},pid=()=>E('planPid');await touch('touchStart',f);const a=await pid();await touch('touchEnd',f);await wait(30);const b=await pid();t('and the snow in Slingshot',a!==null&&b===null,[a,b])}
  // the phone takes the capture away before it says that the finger lifted
  await start();await say({early:true});for(let i=0;i<4;i++){await full();await press(i%2?80:6);await wait(230)}o=await look();t('a lift that starts with a lost capture still throws, every time',o.n===4&&free(o),o);

  // a second finger on a held Throw, like a palm, on a phone that says everything: one ball, whichever lifts first
  for(const k of[0,1]){await start();await full();const f={...T,id:++id},g={x:T.x+20,y:T.y+16,id:++id};await touch('touchStart',f);await run(20);await wait(260);await touch('touchStart',f,g);await run(100);const a=await look();
    await touch('touchEnd',k?g:f);await wait(30);const b=await look();await run(100);await touch('touchEnd',k?f:g);await wait(30);o=await look();t(`a second finger on a held Throw, the ${k?'second':'first'} lifts first: one ball`,a.n===0&&a.held&&b.n===1&&o.n===1&&free(o)&&await E('tj.lost===null'),[a,b,o])}

  // the phone says nothing. The next finger down shows it: that ball flies, and the new press counts
  await start();await full();await say({lose:ALL});await press(80);o=await look();t('nothing said: Throw still waits',o.n===0&&o.held,o);
  await say({});{const f={...S,id:++id};await touch('touchStart',f);await wait(30);o=await look();t('nothing said: the next touch, on Scoop, lets the ball go',o.n===1&&free(o),o);await touch('touchEnd',f);await wait(30)}
  // every single time
  await start();await say({lose:ALL});for(let i=0;i<6;i++){await full();await press(80);await wait(230)}o=await look();t('nothing said, six times in a row: at least five balls fly',o.n>=5,o);
  await start();await say({lose:ALL});for(let i=0;i<6;i++){await full();await press(6);await wait(230)}o=await look();t('nothing said, six taps: at least five balls fly',o.n>=5,o);
  await say({});await full();await press(6);o=await look();t('and when the phone behaves again, all is normal',free(o),o);{const n=o.n;await full();await press(80);o=await look();t('one press, one ball again',o.n===n+1&&free(o),o)}

  // after one forgotten lift, a full charge flies by itself, so nobody has to press twice
  await start();await say({lose:ALL});await full();await press(6);await wait(230);await full();{const f={...T,id:++id};await touch('touchStart',f);await run(20);const a=await look();await run(80);const b=await look();t('after a forgotten lift, a full charge flies by itself',a.n===1&&a.held&&b.n===2&&free(b),[a,b]);await say({});await touch('touchEnd',f);await wait(30)}
  {const f={...T,id:++id};await full();await touch('touchStart',f);await run(200);const a=await look();t('and once a lift is heard, holding waits for you again',a.held&&a.n===2,a);await touch('touchEnd',f);await wait(30)}

  // the same when the finger slides from Scoop to Throw: one ball, not one more on every little move
  await start();await full();await say({lose:ALL});await press(6);await wait(230);await say({});{const f={...S,id:++id};await touch('touchStart',f);await full();await E('N=0;0');const at=i=>({...f,x:T.x+i,y:T.y});await touch('touchMove',at(0));await run(100);const a=await look();
    for(let i=1;i<5;i++){await touch('touchMove',at(i*3));await run(5)}await touch('touchEnd',at(12));await wait(30);o=await look();t('after a forgotten lift, a slide from Scoop to Throw throws once',a.n===1&&o.n===1&&free(o),[a,o])}

  // the finger is gone, but the phone keeps it on its list
  await start();await full();await say({lose:ALL});await press(80);await say({ghost:{identifier:7,clientX:T.x,clientY:T.y}});await wait(230);
  for(let i=0;i<4;i++){await full();await press(i%2?80:6);await wait(230)}o=await look();t('a finger that stays on the list does not block Throw',o.n>=4&&free(o),o);await say({});

  // pausing with a thumb still on Throw
  await start();await full();{const f={...T,id:++id};await touch('touchStart',f);await run(80);await E(`$('pause').click();0`);await touch('touchEnd',f);await wait(30);await E(`$('play').click();0`);await run(5);o=await look();t('a lift during a pause does not throw, and nothing is stuck',o.n===0&&free(o),o);await full();await press(6);o=await look();t('and Throw works after the pause',o.n===1&&free(o),o)}

  // leaving the app is not a throw
  await start();await full();{const f={...T,id:++id};await touch('touchStart',f);await run(80);await E(`dispatchEvent(new Event('blur'));0`);o=await look();t('leaving the app lets go without a throw',o.n===0&&free(o),o);await touch('touchEnd',f);await wait(30);o=await look();t('and the late lift does nothing',o.n===0&&free(o),o)}
  await full();await press(6);o=await look();t('and Throw works when you are back',o.n===1&&free(o),o);

  // the phone's own gestures (zoom, scroll, select, long press) stay away from the round buttons
  const own=await p.evaluate(()=>['bThrow','bScoop','bJump'].map(i=>{const b=document.getElementById(i),e=new Event('touchstart',{bubbles:true,cancelable:true});e.touches=[];b.dispatchEvent(e);return[i,getComputedStyle(b).touchAction,e.defaultPrevented]}));
  t('the phone keeps its own gestures off the round buttons',own.every(q=>q[1]==='none'&&q[2]),own);
  await c.close()}

try{await Promise.all([device('Mom mode','mom'),device('Fight','fight')])}catch(e){is('ran to the end',false,e.message)}
await br.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
