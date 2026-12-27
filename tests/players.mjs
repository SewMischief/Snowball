// What players of Mom mode and Cocoa Run ran into: finding gnomes, snow angels, the Jump button, trampolines, the clock, and vanishing houses.
// Run: node tests/players.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.E=x=>eval(x);window.D=()=>draw(scene,cam);window.R=n=>{for(let i=0;i<n;i++){update();if(state!=='play')break;aimSolve();render()}};window.requestAnimationFrame=f=>{window.F=f;return 0};`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const T0=`joy.dx=joy.dy=0;look.id=null;`,ALONE=T0+`for(const c of npcs)rnHide(c);rnGuards=()=>{};`;
await Promise.all([['iPad',1180,820],['iPhone',844,390],['iPhone tall',390,844],['small iPhone tall',375,667],['big text',390,844,{v:4,text:1}],['narrow',360,640],['tiny',320,568,{v:4,text:1}]].map(async([name,width,height,saved])=>{
  const c=await br.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:shots?2:1}),p=await c.newPage(),is=(n,v,x)=>ok(name+': '+n,v,x),E=x=>p.evaluate(x=>window.E(x),x),run=n=>p.evaluate(n=>window.R(n),n);
  p.on('pageerror',e=>is('no page error',false,e.message));if(saved)await p.addInitScript(s=>{localStorage.sbOpts=s},JSON.stringify(saved));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:120000,polling:100});
  const shot=async n=>{if(!shots)return;await p.evaluate(()=>D());await p.waitForTimeout(450);await p.screenshot({path:`${shots}/${name.replaceAll(' ','-')}-${n}.png`})};
  const s=await c.newCDPSession(p),touch=(type,...pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))}),see=i=>p.evaluate(i=>document.getElementById(i).checkVisibility(),i);
  await E(`$('ezBtn').click();0`);await run(60);

  // 1. where the others are, in the first game and in the next ones
  for(const g of[1,2,3]){const n=await E(`npcs.filter(c=>c.team&&!c.leaving&&c.at===0).length`);is('game '+g+' has gnomes at the first stop',n>=2,n);if(g<3)await E(`start(${g===1});0`)} // game 3 is a normal Cocoa Run
  await E(`$('toMenu').click();$('ezBtn').click();${T0}for(const c of npcs)if(c.team){c.wind=0;c.ammo=0}player.inv=0;0`);
  const way=await E(`(()=>{const o=[];for(const yaw of[0,1.5,3,-1.5]){camYaw=yaw;aiThink=()=>{};for(const c of npcs)if(c.team)c.mx=c.mz=0;for(let i=0;i<90;i++){render()}const f=FOE.c,b=$('foe').getBoundingClientRect(),on=npcs.some(c=>c.team&&!c.leaving&&foeSeen(c));
    // follow the badge on the screen for a moment: it has to bring you closer
    const q=new V(player.x,.8,player.z).project(cam),px=(q.x+1)/2*innerWidth,py=(1-q.y)/2*innerHeight,sx=b.left+b.width/2-px,sy=b.top+b.height/2-py,l=Math.hypot(sx,sy)||1,F=[Math.sin(yaw),Math.cos(yaw)],S=[-Math.cos(yaw),Math.sin(yaw)],mx=F[0]*-sy/l+S[0]*sx/l,mz=F[1]*-sy/l+S[1]*sx/l,d=Math.hypot(f.x-player.x,f.z-player.z);
    o.push({yaw,on,shown:!$('foe').hidden,closer:d-Math.hypot(f.x-player.x-mx*3,f.z-player.z-mz*3),inside:b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,on2:['bThrow','bScoop','ammo','pause','vw','goal'].filter(i=>{const q=$(i).getBoundingClientRect();return!$('foe').hidden&&b.left<q.right&&b.right>q.left&&b.top<q.bottom&&b.bottom>q.top})})}return o})()`);
  is('the badge shows when nobody is on the screen, and points at the closest gnome',way.some(w=>w.shown)&&way.every(w=>w.on?!w.shown:w.shown&&w.closer>2.2&&w.inside&&!w.on2.length),way);
  await E(`camYaw=0;for(let i=0;i<90;i++)render();updTip();0`);await shot('badge');
  is('it goes away once you see one',await E(`(()=>{const c=npcs.find(c=>c.team&&!c.leaving);rnPlace(c,player.x+Math.sin(camYaw)*7,player.z+Math.cos(camYaw)*7);render();return $('foe').hidden})()`));
  const hid=await E(`(()=>{const c=npcs.find(c=>c.team&&!c.leaving),h=WORLDS.blocks.hide[4],put=()=>{for(let i=0;i<90;i++)render();return $('foe').hidden};for(const o of npcs)if(o.team&&o!==c)rnHide(o);rnPlace(player,h.x-8,h.z);camYaw=Math.PI/2;Object.assign(c,{x:h.x-3.6,z:h.z,y:0});const a=put();Object.assign(c,{x:h.x+3.6,z:h.z});return[a,put()]})()`);
  is('a gnome behind a house counts as out of sight, one in front of it does not',hid[0]&&!hid[1],hid);
  const left=await E(`(()=>{start(true);${T0}for(const c of npcs)if(c.team&&!c.leaving)rnOut(c);let n=0;for(let i=0;i<60*20;i++){player.inv=9;update();if(i>120&&!npcs.some(c=>c.team&&!c.leaving))n++}return[n,npcs.filter(c=>c.team&&!c.leaving).map(c=>c.at)]})()`);
  is('send everybody home and skip the cocoa: more come out, but not at the open house',left[0]<120&&left[1].length>0&&left[1].every(a=>a>0),left);

  // 2. snow angels: only when you really do nothing
  const angel=()=>E(`(()=>{start(true);const keep=rnGuards;${ALONE}for(let i=0;i<60*4;i++)update();rnGuards=keep;for(const c of npcs)rnHide(c);return player.angel})()`),steps=n=>E(`(()=>{let a=0;for(let i=0;i<${n};i++){for(const c of npcs)if(!c.away)rnHide(c);update();a=Math.max(a,player.angel)}return a})()`);
  await angel();const x=width*.6,y=height*.35;await touch('touchStart',[x,y,3]);let most=0;for(let i=1;i<=12;i++){await touch('touchMove',[x+i*4,y,3]);most=Math.max(most,await steps(10))}await touch('touchEnd');most=Math.max(most,await steps(60));
  is('turning the view with a finger is not a snow angel',most===0,most);is('standing still still is one',await steps(60*6)>0);
  await angel();most=0;for(let i=0;i<12;i++){await E(`camYaw+=.08;0`);most=Math.max(most,await steps(10))}is('turning the view by tilting is not one either',most===0,most);
  await angel();await p.setViewportSize({width:height,height:width});most=await steps(120);await p.setViewportSize({width,height});is('turning the phone is not one either',most===0,most);

  // 3. no Jump button in Mom mode, as long as a flick of the stick jumps
  await E(`start(true);${T0}render();0`);is('no Jump button in Mom mode',!await see('bJump')&&await see('bThrow')&&await see('bScoop'));
  const st=await p.locator('#stick').boundingBox(),at=[st.x+st.width/2,st.y+st.height/2];let hop=0; // a flick is quick: on a busy computer it can take more than one try
  for(let k=0;k<4&&hop<=.2;k++){await touch('touchStart',[...at,1]);await touch('touchMove',[at[0],at[1]-60,1]);await run(3);hop=await E('player.y');await touch('touchEnd');await run(60)}is('a flick of the stick jumps',hop>.2,hop);
  await E(`OPT.flick=0;optUI();0`);is('with flicks turned off, the button is there',await see('bJump'));await E(`OPT.flick=1;optUI();start();0`);is('and in a normal game',await see('bJump'));

  // 4. a trampoline keeps you bouncing, by itself or with a flick each time, and lets go when you hold the stick
  if(name==='iPad'){const bounce=f=>E(`(()=>{const o=[],keep=rnGuards;for(const t of tramps){start(true);${ALONE}rnPlace(player,t.x,t.z);player.y=1.2;player.gr=false;camYaw=0;let b=0;for(let i=0;i<60*8;i++){const k=i%85;${f}const v=player.vy;update();if(player.vy>13&&v<=0)b++}o.push([b,+Math.hypot(player.x-t.x,player.z-t.z).toFixed(1)])}rnGuards=keep;joy.dx=joy.dy=0;return o})()`);
    const a=await bounce(''),b=await bounce('joy.dy=k>70&&k<83?-.9:0;if(k===73)swipeJump();'),d=await bounce('joy.dy=i>200?-1:0;');
    is('you keep bouncing',a.every(q=>q[0]>=5),a);is('with a flick each time, too',b.every(q=>q[0]>=5),b);is('hold the stick to get off',d.every(q=>q[1]>1.5),d)}

  // 5. the clock, in real seconds, on the top line with room for everything
  await E(`start(true);${T0}for(let i=0;i<60*63*.85;i++){player.inv=9;player.idle=0;update()}GM.extra=6;GM.houses=11;rnStep();render();0`);const row=await p.evaluate(()=>{const g=document.getElementById('goal'),b=g.getBoundingClientRect(),q=g.querySelector('.ck'),k=q.getBoundingClientRect(),hit=['pause','emo'].filter(i=>{const r=document.getElementById(i).getBoundingClientRect();return r.width&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top});return{t:q.textContent,fits:g.scrollWidth<=g.clientWidth+1&&k.right<=b.right,hit,w:[g.scrollWidth,g.clientWidth]}});
  is('the clock runs in real seconds',/^1:0[23]$/.test(row.t),row);is('the top line fits',row.fits&&!row.hit.length,row);await shot('clock');

  // 6. bump into every house from every side: it stays, and only turns see-through when it is in the way of your gnome
  const H=await E(`(()=>{start(true);${T0}for(const c of chars)if(c!==player)rnHide(c);const o={n:0,gone:0,near:0,back:0,thru:0},keep=rnGuards;rnGuards=()=>{};for(const h of WORLDS.blocks.hide)for(const yaw of[0,1.5708,3.1416,-1.5708]){const F=[Math.sin(yaw),Math.cos(yaw)],put=k=>{player.x=h.x+F[0]*k;player.z=h.z+F[1]*k;player.y=0;player.state='up';camYaw=yaw;if(CC)CC.smoothTime=.0001;for(let i=0;i<4;i++){camDt=1;placeCamera()}cam.updateMatrixWorld(true);houseFade()};
    put(-3.6*h.h/6);o.n++;if(!h.m.visible)o.gone++;if(h.m.userData.thru)o.near++;put(3.6*h.h/6);if(!h.m.visible)o.gone++;if(h.m.userData.thru)o.back++;h.op=h.m.userData.op}rnGuards=keep;return o})()`);
  is('no house disappears',H.gone===0&&H.n>200,H);is('one in front of you stays solid',H.near===0,H);is('one between you and the camera turns see-through',H.back>H.n*.9,H);
  if(shots){await E(`start(true);${T0}const h=WORLDS.blocks.hide[4];rnPlace(player,h.x+3.7,h.z);camYaw=1.5708;player.inv=9;for(let i=0;i<60;i++){update();camYaw=1.5708;render()}0`);await shot('house')}
  await c.close()}));
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
