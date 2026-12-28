// The sheep by the first doghouse of Cocoa Run: it dozes, looks up, and can be petted from every side, in every mode that plays on that layout.
// Run: node tests/sheep.mjs
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname,page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const T0=`$('me').firstElementChild.style.animation='none';const run=n=>{for(let i=0;i<n;i++){for(const c of npcs)if(!c.copy)rnHide(c);update();render()}},by=(a,d=2.2)=>{rnPlace(player,SHEEP.x+Math.sin(a)*d,SHEEP.z+Math.cos(a)*d);run(20)};`;
for(const[name,width,height]of[['iPad',1180,820],['iPhone',844,390],['iPhone tall',390,844]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage(),is=(n,v,x)=>ok(name+': '+n,v,x);p.setDefaultTimeout(9000);p.on('pageerror',e=>is('no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});
  const E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),T0+x);await p.tap('#play');await p.tap('#pickGo');
  let r=await E(`rnPlace(player,-9,-109);run(200);const S=GM.sheep;return{hid:$('pet').hidden,shut:S.shut.visible&&!S.open.visible}`);is('it dozes, and there is no Pet button from far away',r.hid&&r.shut,r);
  r=await E(`by(.5);run(60);GM.sheep.t=1;run(1);const q=$('pet').getBoundingClientRect(),hit=[...document.querySelectorAll('#hud .btn,#stick,#pause,#vw,#emo,#score')].filter(e=>{const o=e.getBoundingClientRect();return o.width&&q.left<o.right&&q.right>o.left&&q.top<o.bottom&&q.bottom>o.top}).map(e=>e.id);return{hid:$('pet').hidden,awake:GM.sheep.open.visible,in:q.left>=0&&q.right<=innerWidth&&q.top>=0&&q.bottom<=innerHeight,tall:q.height,hit}`);
  is('close by it wakes up, and Pet shows clear of the other buttons',!r.hid&&r.awake&&r.in&&r.tall>=44&&!r.hit.length,r);
  await p.tap('#pet');r=await E(`const on=player.petT>0;run(60);return{on,hid:$('pet').hidden,d:shDist(),face:Math.abs(angD(player.a,Math.atan2(SHEEP.x-player.x,SHEEP.z-player.z))),hearts:GM.sheep.hearts.filter(h=>h.visible).length}`);
  is('a tap pets it: you step up, face it, and hearts float up',r.on&&r.hid&&r.d<1.35&&r.face<.2&&r.hearts>1,r);
  r=await E(`run(90);return{t:player.petT,hid:$('pet').hidden}`);is('then you can pet it again',!(r.t>0)&&!r.hid,r);
  r=await E(`start();run(2);const v=q=>{const w=new V(SHEEP.x+q,.5,SHEEP.z).project(cam);return(w.x+1)/2*innerWidth},y=(1-new V(SHEEP.x,.5,SHEEP.z).project(cam).y)/2*innerHeight;return{l:v(.6),r:v(-.6),y,d:shDist()}`);is('you see it from the start',r.l>0&&r.r<width&&r.y>0&&r.y<height*.7&&r.d<9,r);
  if(name!=='iPad'){await c.close();continue}
  r=await E(`const o=[];for(let k=0;k<12;k++)for(const y of[0,1.6,3.1,-1.6]){by(k*.5236);camYaw=y;if(!shCan()){o.push([k,'shut']);continue}shPet();let n=0;while(player.petT>0&&n++<300)update();if(n<115||n>125||shDist()>1.35)o.push([k,y,n,shDist()])}return o`);is('from every side, whichever way you look',!r.length,r);
  r=await E(`by(1);shPet();run(30);joy.dx=1;run(3);joy.dx=0;const push=player.petT;by(1);shPet();run(20);throwDown();run(2);throwUp();run(2);return{push,thr:player.petT}`);is('a push on the stick or a throw ends it',!(r.push>0)&&!(r.thr>0),r);
  r=await E(`const go=pet=>{player.petT=0;by(1);if(pet)shPet();run(40);player.inv=0;const f=npcs.find(c=>c.team),q=player.pts[1];balls.length=0;throwBall(f,new V(0,0,0));balls[0].p.copy(q);const hp=GM.hp;updBalls();return hp-GM.hp};return[go(true),go(false)]`);is('nobody can hit you while you pet it',r[0]===0&&r[1]===1,r);
  r=await E(`by(1);run(60);let min=9;for(let k=0;k<8;k++){rnPlace(player,SHEEP.x+Math.sin(k*.785)*2.4,SHEEP.z+Math.cos(k*.785)*2.4);for(let i=0;i<40;i++){camYaw=Math.atan2(SHEEP.x-player.x,SHEEP.z-player.z);joy.dy=-1;update();min=Math.min(min,shDist())}}joy.dy=0;return min`);is('nobody walks through it',r>.8,r);
  r=await E(`const o=[];for(let k=0;k<16;k++)for(const q of[0,.3,.6]){by(1);Object.assign(player,{x:SHEEP.x+Math.sin(k*.4)*q,z:SHEEP.z+Math.cos(k*.4)*q,y:2,gr:false,vx:0,vy:0,vz:0});let far=0,x=player.x,z=player.z;for(let i=0;i<60;i++){run(1);far=Math.max(far,Math.hypot(player.x-x,player.z-z));x=player.x;z=player.z}if(far>.2||shDist()<.9||!player.gr)o.push([k,q,far,shDist()])}return o`);is('land on it, and you slide off',!r.length,r);
  r=await E(`const o=[];for(const k of[1,2,3,5,6,7]){const a=k*.785;by(a,3.1);camYaw=a+Math.PI;joy.dy=-1;run(6);doJump();let slow=0,at=9;for(let i=0;i<40;i++){run(1);at=(player.x-SHEEP.x)*Math.sin(a)+(player.z-SHEEP.z)*Math.cos(a);if(Math.abs(at)<1.2&&player.mv<8)slow++}joy.dy=0;if(slow||at>-2)o.push([k,slow,at])}return o`);is('a hop takes you right over it',!r.length,r);
  r=await E(`const o=[],near=(m,q)=>{const a=m.geometry.attributes.position,v=new V();let d=9;for(let i=0;i<a.count;i++)d=Math.min(d,v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).distanceTo(q));return d};
    for(let k=0;k<24;k++)for(const y of[0,1.6]){player.petT=0;player.ammo=5;by(k*.2618,1.6);camYaw=y;shPet();run(70);const S=GM.sheep;scene.updateMatrixWorld();const hand=Math.min(near(S.body,player.pts[6]),near(S.head.children.find(m=>m.geometry===shG.head),player.pts[6]));if(!(player.petT>0)||player.walkAmt>.05||hand>.23||player.kid.snowball.visible||arc.visible)o.push([k,y,player.petT,player.walkAmt,hand,player.kid.snowball.visible,arc.visible])}run(80);return{o,after:player.kid.snowball.visible&&arc.visible}`);
  is('you stand still, with an empty hand on the wool, and no aim dots',!r.o.length&&r.after,r);
  r=await E(`const was=shBaa,o=[];shBaa=v=>o.push(v);start();run(30);const far=o.length;for(const d of[5,7,5,3,8,2.5]){by(-2.6,d);run(30)}const by1=o.length;shPet();shBaa=was;return{far,by1,o}`);is('one sleepy baa when you come close, and a real one when you pet it',!r.far&&r.by1===1&&r.o.length===2&&r.o[0]<.4&&r.o[1]===1,r);
  for(const id of['ezBtn','dadBtn','broBtn']){r=await E(`$('menu').hidden=false;if(!$('${id}'))return null;$('${id}').click();by(1);const can=shCan();$('pet').click();const on=player.petT>0;run(150);return{can,on,mode}`);is(id+' has the sheep too',r&&r.can&&r.on,r)}
  r=await E(`by(1);shPet();run(10);$('menu').hidden=false;$('sisBtn').click();for(let i=0;i<40;i++){update();render()}shPet();return{mode,hid:$('pet').hidden,pet:player.petT>0}`);is('no sheep in Sister mode, up on the trampolines',r.mode==='hop'&&r.hid&&!r.pet,r);
  r=await E(`by(1);shPet();run(10);ezOff();dadOff();kinOff();mode='fight';setMap('yard');start();for(let i=0;i<30;i++){update();render()}shPet();return{hid:$('pet').hidden,pet:player.petT>0}`);is('no button left over in other games',r.hid&&!r.pet,r);
  await c.close()}

// Real touches: petting never takes over Throw, Scoop, or the stick, and it works with a thumb still down
const wait=ms=>new Promise(r=>setTimeout(r,ms));
for(const[name,width,height]of[['iPhone',844,390],['iPad',1180,820],['iPhone tall',390,844]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage(),s=await c.newCDPSession(p),is=(n,v,x)=>ok(name+', touch: '+n,v,x);p.setDefaultTimeout(9000);p.on('pageerror',e=>is('no page error',false,e.message));
  await p.addInitScript(()=>{for(const n of['pointerup','pointercancel','lostpointercapture','touchend','touchcancel','click'])addEventListener(n,e=>{if(window.deaf)e.stopImmediatePropagation()},true)}); // deaf: nobody hears that a finger lifted
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});
  const E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),T0+x);await p.tap('#play');await p.tap('#pickGo');
  // touchEnd takes the fingers to lift; the rest stay down
  const touch=async(type,...pts)=>{await s.send('Input.dispatchTouchEvent',{type,touchPoints:pts});await wait(20)},mid=async(q,id)=>({...await E(`const b=$('${q}').getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}`),id});
  const go=(more='',a=1)=>E(`start(ez);player.inv=99;run(2);by(${a});${more};run(3)`),me=()=>E(`return{pet:player.petT>0,hold:holding,tj:tj.id,lit:bT.className.replace('btn','').trim(),ammo:player.ammo,joy:joy.id!==null,scoop:scoopHeld,hid:$('pet').hidden,d:+shDist().toFixed(2),yaw:+camYaw.toFixed(3)}`),run=n=>E(`run(${n})`);
  const free=q=>!q.hold&&q.tj===null&&!q.lit;let home={x:width*.2,y:height*.72};const thumb=(dx=0,dy=0)=>({x:home.x+dx,y:home.y+dy,id:1});
  const walk=()=>go(`rnPlace(player,SHEEP.x+Math.sin(1)*5,SHEEP.z+Math.cos(1)*5);camYaw=Math.atan2(SHEEP.x-player.x,SHEEP.z-player.z);run(20)`); // 5 steps away, looking at it

  // a thumb that rests on the stick
  await go();await touch('touchStart',thumb());await run(2);let f=await mid('pet',2);await touch('touchStart',thumb(),f);await touch('touchEnd',f);let r=await me();is('a tap on Pet works with a thumb on the stick',r.pet&&r.joy,r);
  await touch('touchMove',thumb(4,-5));await run(60);r=await me();is('and a thumb that only rests there does not end it',r.pet&&r.joy&&r.d<1.35,r);await touch('touchMove',thumb(0,-40));await run(2);r=await me();is('a push does',!r.pet&&r.joy,r);await touch('touchEnd',thumb(0,-40));
  // a thumb that runs up to the sheep and keeps pushing, also with a view that follows you (Mom mode, and "Where I face")
  for(const[how,set]of[['',''],[' with the view that follows you','OPT.face=1'],[' in Mom mode',`$('ezBtn').click()`]]){await E(set);await walk();await touch('touchStart',thumb());await touch('touchMove',thumb(0,-40));
    const near=await E(`let n=0;while(!shCan()&&n++<300)run(1);run(3);return[n,shDist(),$('pet').hidden]`);f=await mid('pet',2);await touch('touchStart',thumb(0,-40),f);await touch('touchEnd',f);r=await me();const yaw=r.yaw,on=r.pet;
    const w=await E(`let turn=0,far=0,a=Math.atan2(player.x-SHEEP.x,player.z-SHEEP.z);for(let i=0;i<100;i++){run(1);const q=Math.atan2(player.x-SHEEP.x,player.z-SHEEP.z);turn+=Math.abs(angD(a,q));a=q;if(i>45)far=Math.max(far,shDist(),player.mv)}return{turn,far}`);r=await me();
    is('run up, tap Pet, and keep pushing: it stays'+how,on&&r.pet&&!near[2]&&r.yaw===yaw&&r.d<1.35&&w.turn<2.2&&w.far<1.4,{near,on,yaw,r,w});
    const out=await E(`return-40*Math.sign(Math.sin(Math.atan2(player.x-SHEEP.x,player.z-SHEEP.z)-camYaw))`);await touch('touchMove',thumb(out,0));await run(1);const off=await me();await run(25);r=await me();is('then turn the stick to walk away'+how,!off.pet&&(/follows/.test(how)||r.d>1.6&&Math.abs(r.yaw-off.yaw)<2.6),[off,r]);await touch('touchEnd',thumb(out,0));
    await go();await touch('touchStart',thumb());await touch('touchMove',thumb(0,-40));await run(1);await E('shPet()');await run(5);const a=await me();await touch('touchMove',thumb());await run(2);const m=await me();await touch('touchMove',thumb(0,-40));await run(1);r=await me();is('or let go and push again'+how,a.pet&&m.pet&&!r.pet,[a,m,r]);await touch('touchEnd',thumb(0,-40))}
  await E(`ezOff();OPT.face=0;0`);
  // the view: your own finger still turns it
  await go('shPet()');const y0=(await me()).yaw,v={x:width*.6,y:height*.3,id:3};await run(5);await touch('touchStart',v);await touch('touchMove',{...v,x:v.x+50});await run(5);r=await me();is('you can look around while petting',r.pet&&Math.abs(r.yaw-y0)>.2,[y0,r]);await touch('touchEnd',{...v,x:v.x+50});

  // an iPhone may tell the lift to something else, or to nobody (see throw.mjs)
  {await go();f=await mid('pet',2);const T={...await mid('bThrow',4)},tap=async(q,n=0)=>{await touch('touchStart',q);if(n)await run(n);await touch('touchEnd',q);await wait(210);return me()};await p.evaluate(()=>{window.deaf=true});
    const a=await tap(f);await run(130);f=await mid('pet',2);const b=await tap(f);await run(130);const t=await tap(T,5);f=await mid('pet',2);const k=await tap({...f,x:f.x||width/2,y:f.y||height/3});await run(3);f=await mid('pet',2);const d=await tap(f);await p.evaluate(()=>{window.deaf=false});
    is('Pet and Throw work on a phone that never tells about a lift',a.pet&&b.pet&&t.hold&&!k.hold&&k.ammo===b.ammo-1&&d.pet,[a,b,t,k,d])}

  // Throw wins, in every button layout
  for(const[how,set]of[['',''],[', quick thumb','OPT.layout=1'],[', left hand','OPT.hand=1'],[', quick thumb and left hand','OPT.layout=OPT.hand=1'],[', big text and big buttons','OPT.text=1;OPT.size=2'],[', a stick that stays in place','OPT.stick=1']]){
    await E(`Object.assign(OPT,OPT0,{flick:1});${set};optUI()`);home=/stays/.test(how)?await mid('stick'):{x:width*(/left/.test(how)?.8:.2),y:height*.72};await go();f=await mid('pet',2);const T={...await mid('bThrow',4)},S={...await mid('bScoop',5)};
    await touch('touchStart',f);await touch('touchEnd',f);await run(30);const on=await me();await touch('touchStart',T);const at=await me();await run(20);const held=await me();await touch('touchEnd',T);const up=await me();await run(2);
    is('Throw ends petting at once, and throws when you let go'+how,on.pet&&!at.pet&&at.hold&&held.hold&&held.hid&&up.ammo===on.ammo-1&&free(up),[on,at,held,up]);
    await go('shPet()');await run(10);await touch('touchStart',T);await touch('touchEnd',T);r=await me();await run(1);is('a quick tap on Throw too'+how,!r.pet&&r.ammo===4&&free(r),r);
    await go('shPet()');await run(130);r=await me();await touch('touchStart',T);await run(5);await touch('touchEnd',T);const n=await me();is('Throw works right after petting'+how,!r.pet&&!r.hid&&n.ammo===r.ammo-1&&free(n),[r,n]);
    // Throw is held first
    await walk();await touch('touchStart',T);await touch('touchStart',T,thumb());await touch('touchMove',T,thumb(0,-40));const seen=await E(`let n=0,s=0;while(shDist()>1.5&&n++<300){run(1);if(!$('pet').hidden)s++}return[n,s]`);await touch('touchEnd',thumb(0,-40));r=await me();
    await touch('touchStart',T,f);await touch('touchEnd',f);const m=await me();await touch('touchEnd',T);await run(3);const e=await me();is('no Pet button while you hold Throw, and the throw goes on'+how,seen[0]<300&&!seen[1]&&r.hold&&r.hid&&!m.pet&&m.hold&&e.ammo===r.ammo-1&&free(e)&&!e.hid,[seen,r,m,e]);
    // a finger is on Pet, and another one presses Throw
    await go();await touch('touchStart',f);await touch('touchStart',f,T);await run(3);const two=await me();await touch('touchEnd',f);const one=await me();await run(3);await touch('touchEnd',T);r=await me();is('Throw wins over a finger that is already on Pet'+how,two.hold&&two.hid&&one.hold&&!one.pet&&r.ammo===two.ammo-1&&free(r),[two,one,r]);
    // Scoop is held
    await go('player.ammo=1');await touch('touchStart',S);await run(3);const sc=await me();await touch('touchStart',S,f);await touch('touchEnd',f);const sm=await me();await run(30);await touch('touchEnd',S);await run(20);r=await me();is('Scoop goes on under a tap where Pet was'+how,sc.scoop&&sc.hid&&!sm.pet&&sm.scoop&&r.ammo>2&&!r.scoop&&!r.hid,[sc,sm,r]);
    // the button goes away under your finger, and the next tap works again
    await go();await touch('touchStart',f);await E('rnPlace(player,-9,-109);run(20)');await touch('touchEnd',f);const gone=await me();await E('by(1);run(3)');f=await mid('pet',2);await touch('touchStart',f);await touch('touchEnd',f);r=await me();is('a finger on a Pet button that goes away does nothing, and the next tap pets'+how,gone.hid&&!gone.pet&&!gone.joy&&r.pet,[gone,r]);
    // the button never lies on another one, from all around the sheep
    r=await E(`start();const o=[];for(let k=0;k<12;k++){by(k*.5236);camYaw=k*2.1;run(25);const q=$('pet').getBoundingClientRect();if(!q.width){o.push([k,'hidden']);continue}if(q.left<0||q.right>innerWidth||q.top<0||q.bottom>innerHeight)o.push([k,'off the screen',q.top]);
      for(const i of['bThrow','bScoop','bJump','stick','ammo','pause','vw','emo','score','me']){const b=$(i).getBoundingClientRect();if(b.width&&q.left<b.right&&q.right>b.left&&q.top<b.bottom&&q.bottom>b.top)o.push([k,i])}}return o`);is('Pet never lies on another button, or on the arrow over your head'+how,!r.length,r)}
  // buttons you moved yourself, right to where Pet shows up
  await E(`Object.assign(OPT,OPT0);optUI()`);await go();f=await mid('pet',2);
  for(const i of['bThrow','bScoop','stick']){await E(`const e=$('${i}');LAYOUT={'${i}':{x:(${f.x}-e.offsetWidth/2)/innerWidth,y:(${f.y}-e.offsetHeight/2)/innerHeight}};optUI()`);await go();
    r=await E(`const q=$('pet').getBoundingClientRect(),b=$('${i}').getBoundingClientRect(),t=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return{pet:[q.top,q.bottom],btn:[b.top,b.bottom],clear:!q.width||q.left>=b.right||q.right<=b.left||q.top>=b.bottom||q.bottom<=b.top,top:'${i}'==='stick'?t===cv:$('${i}').contains(t)}`);is('a moved '+i+' keeps its place, and Pet makes room',r.clear&&r.top,r)}
  await E('LAYOUT={};optUI()');

  // petting is not standing around: no snow angel. A hop, a duck, and a scoop end it, one that was already going on does not
  r=await E(`start();by(1);let nap=0;for(let k=0;k<5;k++){shPet();for(let i=0;i<123;i++){run(1);if(player.angel>0)nap++}}return nap`);is('petting again and again is not a nap',r===0,r);
  r=await E(`start();const go=(f,g)=>{player.petT=0;by(1);run(60);if(g)g();shPet();run(20);const on=player.petT>0;f();run(3);return[on,player.petT>0]};return[go(doJump),go(doDuck),go(doScoop),go(()=>{},doDuck),go(()=>{},doScoop)]`);
  is('a hop, a duck, or a scoop ends it, an old one does not',r.slice(0,3).every(q=>q[0]&&!q[1])&&r.slice(3).every(q=>q[0]&&q[1]),r);
  if(name==='iPad'){r=await E(`$('broBtn').click();by(1);run(30);shPet();run(30);const on=npcs.filter(c=>c.copy&&c.petT>0).length;const odd=npcs.filter(c=>c.pts.some(q=>!isFinite(q.x+q.y+q.z))).length;run(120);return[on,npcs.filter(c=>c.copy&&c.petT>0).length,odd]`);is('the copycats copy that too',r[0]===4&&!r[1]&&!r[2],r)}
  await c.close()}
await b.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
