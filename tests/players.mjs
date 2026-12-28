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
  const shot=async n=>{if(!shots)return;await p.evaluate(()=>{D();D()});await p.waitForTimeout(450);await p.screenshot({path:`${shots}/${name.replaceAll(' ','-')}-${n}.png`})};
  const s=await c.newCDPSession(p),touch=(type,...pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))}),see=i=>p.evaluate(i=>document.getElementById(i).checkVisibility(),i);
  await E(`$('ezBtn').click();0`);await run(60);

  // 1. where the others are, in the first game and in the next ones
  for(const g of[1,2,3]){await run(g<3?540:300);const n=await E(`npcs.filter(c=>c.team&&!c.leaving).length`);is('game '+g+' has gnomes',n>=1,n);if(g<3)await E(`start(${g===1});0`)} // game 3 is a normal Cocoa Run
  await E(`$('toMenu').click();mode='run';diff='easy';setMap('blocks');start();${T0}for(const c of npcs)if(c.team){c.wind=0;c.ammo=0}player.inv=0;0`);
  const way=await E(`(()=>{const o=[],think=aiThink;for(const yaw of[0,1.5,3,-1.5]){camYaw=yaw;aiThink=()=>{};for(const c of npcs)if(c.team)c.mx=c.mz=0;for(let i=0;i<90;i++){render()}const f=FOE.c,b=$('foe').getBoundingClientRect(),on=npcs.some(c=>c.team&&!c.leaving&&foeSeen(c));
    // follow the badge on the screen for a moment: it has to bring you closer
    const q=new V(player.x,.8,player.z).project(cam),px=(q.x+1)/2*innerWidth,py=(1-q.y)/2*innerHeight,sx=b.left+b.width/2-px,sy=b.top+b.height/2-py,l=Math.hypot(sx,sy)||1,F=[Math.sin(yaw),Math.cos(yaw)],S=[-Math.cos(yaw),Math.sin(yaw)],mx=F[0]*-sy/l+S[0]*sx/l,mz=F[1]*-sy/l+S[1]*sx/l,d=Math.hypot(f.x-player.x,f.z-player.z);
    o.push({yaw,on,shown:!$('foe').hidden,closer:d-Math.hypot(f.x-player.x-mx*3,f.z-player.z-mz*3),inside:b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,on2:['bThrow','bScoop','ammo','pause','vw','goal'].filter(i=>{const q=$(i).getBoundingClientRect();return!$('foe').hidden&&b.left<q.right&&b.right>q.left&&b.top<q.bottom&&b.bottom>q.top})})}aiThink=think;return o})()`);
  is('the badge shows when nobody is on the screen, and points at the closest gnome',way.some(w=>w.shown)&&way.every(w=>w.on?!w.shown:w.shown&&w.closer>2.2&&w.inside&&!w.on2.length),way);
  await E(`camYaw=0;for(let i=0;i<90;i++)render();updTip();0`);await shot('badge');
  is('it goes away once you see one',await E(`(()=>{const c=npcs.find(c=>c.team&&!c.leaving);rnPlace(c,player.x+Math.sin(camYaw)*7,player.z+Math.cos(camYaw)*7);render();return $('foe').hidden})()`));
  const hid=await E(`(()=>{const c=npcs.find(c=>c.team&&!c.leaving),h=WORLDS.blocks.hide[4],put=()=>{for(let i=0;i<90;i++)render();return $('foe').hidden};for(const o of npcs)if(o.team&&o!==c)rnHide(o);rnPlace(player,h.x-8,h.z);camYaw=Math.PI/2;Object.assign(c,{x:h.x-3.6,z:h.z,y:0});const a=put();Object.assign(c,{x:h.x+3.6,z:h.z});return[a,put()]})()`);
  is('a gnome behind a house counts as out of sight, one in front of it does not',hid[0]&&!hid[1],hid);
  const left=await E(`(()=>{start();${T0}for(const c of npcs)if(c.team&&!c.leaving)rnOut(c);let n=0;for(let i=0;i<60*20;i++){player.inv=9;update();if(i>120&&!npcs.some(c=>c.team&&!c.leaving))n++}return[n,npcs.filter(c=>c.team&&!c.leaving).map(c=>c.at)]})()`);
  is('send everybody home and skip the cocoa: more come out, but not at the open house',left[0]<120&&left[1].length>0&&left[1].every(a=>a>0),left);

  // Mom mode: the Blue gnomes and friends wait along the way, spread out. Nobody chases you, pops up next to you, or throws from far away
  const out=await E(`(()=>{start(true);${T0}update();const F=npcs.filter(c=>c.team&&!c.away),M=npcs.filter(c=>!c.team&&!c.away),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),apart=Math.min(...F.flatMap((a,i)=>F.slice(i+1).map(b=>d(a,b)))),first=Math.min(...F.map(c=>d(c,player)));const at=F.map(c=>[c,c.x,c.z]);for(let i=0;i<60*15;i++)update();return{n:F.length,mates:M.length,apart,first,mate:Math.min(...M.map(c=>d(c,player))),moved:Math.max(...at.map(([c,x,z])=>Math.hypot(c.x-x,c.z-z)))}})()`);
  is('Mom mode: gnomes and friends are spread out, and wait where they are',out.n>=5&&out.mates>=2&&out.apart>12&&out.first>22&&out.mate>15&&out.moved<4,out);
  const meet=await E(`(()=>{const o=[];for(let g=0;g<2;g++){start(true);${T0}let n=0,far=0,wrong=0,pop=0,met=0,two=0,early=0,top=0,was=new Set,b0=0;const seen=new Set;while(state==='play'&&n<60*600){const f=assist&&Math.hypot(assist.x-player.x,assist.z-player.z)<12,q=GM.stops.find(q=>q.i===GM.next&&Math.hypot(q.x-player.x,q.z-player.z)<2),a=angD(camYaw,GM.arrow.rotation.y),still=GM.won||q||f;joy.dx=still?0:-Math.sin(a);joy.dy=still?0:-Math.cos(a);
    if(n%90===0&&f)throwDown();if(n%90===6)throwUp();const lv=GM.lv;top=Math.max(top,lv);update();aimSolve();if(n%3===0)render();const F=npcs.filter(c=>c.team&&!c.leaving);for(const c of F)if(!was.has(c)&&n>2&&Math.hypot(c.x-player.x,c.z-player.z)<20)pop++;was=new Set(F);const N=F.filter(c=>Math.hypot(c.x-player.x,c.z-player.z)<15);if(N.length)met++;if(N.length>1){two++;if(top<4)early++}for(const b of balls)if(b.owner&&b.owner.team&&!seen.has(b)){seen.add(b);if(!lv)b0++;if(Math.hypot(b.owner.x-player.x,b.owner.z-player.z)>17)far++}n++}
    o.push({over:state,s:n/60,hits:score[0],houses:GM.houses,pop,far,b0,met:met/n,two:two/n,early,balls:seen.size/(n/3600)})}joy.dx=joy.dy=0;$('over').hidden=true;return o})()`);
  is('follow the arrow: it leads to one gnome after the other, and to every cocoa',meet.every(m=>m.over==='over'&&m.houses>=6&&m.hits>=8&&m.met>.3),meet);is('one at a time, and nobody pops up next to you',meet.every(m=>!m.pop&&!m.early&&m.two<.3),meet);is('nobody throws at level 0, and later only when you are there',meet.every(m=>!m.b0&&!m.far&&m.balls<12),meet);
  const way2=await E(`(()=>{start(true);${T0}rnPlace(player,-20,-105);update();rnStep();const a=!!GM.foe,ca='#'+GM.arrow.material.color.getHexString(),blue=TEAMS[1].ink.toLowerCase(),q=GM.foe;q.lives=0;rnOut(q);rnStep();const b=GM.foe,cb=GM.arrow.material.color.getHexString();return{a,ca,blue,b,cb,badge:$('foe').hidden}})()`);
  is('the arrow is blue for a gnome, and orange for the cocoa',way2.a&&way2.ca===way2.blue&&!way2.b&&way2.cb==='ff8a00'&&way2.badge,way2);
  // the two corners where they used to turn back and forth forever, on the way around a house
  const round=await E(`(()=>{const o=[];for(const[x,z,gx,gz]of[[29,16.2,37.6,8.5],[28.9,-39.8,40.2,-51.8]]){start(true);${T0}for(const c of npcs)rnHide(c);rnPlace(player,gx+2,gz-8);const c=npcs.find(c=>c.team);c.slot=0;c.lives=9;c.at=0;c.post={x:gx,z:gz};c.leaving=c.away=false;c.ep++;Object.assign(c,{x,z,y:0,vx:0,vz:0,state:'up'});for(let i=0;i<240;i++){GM.comeT=1e9;GM.still=0;player.inv=9;c.brain.cd=9;c.brain.t=9;c.brain.wp={x:gx,z:gz};update()}o.push(Math.hypot(c.x-gx,c.z-gz))}return o})()`);
  is('gnomes find their way around a house',round.every(d=>d<3),round);

  // stand still for a long time with nobody around, and one strolls over. Walk again, and they wait again
  const sit=await E(`(()=>{start(true);${T0}let n=0,most=0;const at=[];while(n<60*90){if(n%90===0&&assist)throwDown();if(n%90===6)throwUp();update();aimSolve();if(n%3===0)render();most=Math.max(most,npcs.filter(c=>c.come&&!c.leaving).length);if(score[0]>at.length)at.push(Math.round(n/60));n++}start(true);${T0}for(let i=0;i<60*23;i++)update();const c=npcs.find(c=>c.come);joy.dy=-1;for(let i=0;i<30;i++)update();joy.dy=0;return{at,most,cups:GM.houses,stop:!!c&&!c.come}})()`);
  is('stand still for long: one strolls over, not before 20 seconds, and never two at once',sit.at.length>=2&&sit.at[0]>=20&&sit.most===1,sit);is('walk again, and they wait again',sit.stop,sit);is('the cocoa stays on the porch',!sit.cups,sit);
  if(shots){await E(`$('menu').hidden=true;$('hud').hidden=false;start(true);${T0}for(let i=0;i<60*8;i++){player.inv=0;update();aimSolve();render()}0`);await shot('come')}
  // it gets harder one small step at a time, only while you do well, and easier again after a hit
  const lv=await E(`(()=>{const o=[];start(true);${T0}const go=()=>{rnVisit(GM.stops.find(q=>q.i===GM.next));o.push(GM.lv)};score[0]=2;go();score[0]=4;go();go();rnHurt(player);o.push(GM.lv);start(true);o.push(GM.lv);return o})()`);
  is('Mom mode starts at level 0 and takes small steps',lv.join()==='1,2,2,1,0',lv);
  // once a game, near the end: a friend runs up, says it, and runs back inside. After that the snowballs never run out
  const love=await E(`(()=>{const o={says:0,min:9,from:0,inside:true};start(true);${T0}let n=0,at=0;while(state==='play'&&n<60*240){if(GM.love&&!GM.free){o.from=Math.max(o.from,Math.hypot(GM.love.x-player.x,GM.love.z-player.z));o.next=GM.next}
    {const f=!GM.free&&assist&&Math.hypot(assist.x-player.x,assist.z-player.z)<12,q=GM.stops.find(q=>q.i===GM.next&&Math.hypot(q.x-player.x,q.z-player.z)<2),a=angD(camYaw,GM.arrow.rotation.y),still=GM.won||q||f;joy.dx=still?0:-Math.sin(a);joy.dy=still?0:-Math.cos(a)}if(n%(GM.free?16:90)===0&&assist)throwDown();if(n%(GM.free?16:90)===6)throwUp();const f=GM.free;update();if(GM.free&&!f){at=n;o.says++;const b=embs.find(e=>e.c===GM.love);o.text=b&&b.d.textContent;render();embStep();const q=b.d.getBoundingClientRect();o.inside=q.left>=0&&q.right<=innerWidth&&q.top>=0;o.scoop=getComputedStyle($('bScoop')).display}if(GM.love)o.who=GM.love;if(at&&n-at===60*6)o.gone=!GM.love&&o.who.away;
    if(at)o.min=Math.min(o.min,player.ammo);aimSolve();if(n%3===0)render();n++}o.over=state;delete o.who;joy.dx=joy.dy=0;$('over').hidden=true;$('hud').hidden=false;start(true);o.again=[!!GM.free,document.body.classList.contains('free')].join();start();o.normal=npcs.every(c=>c.team||!c.away);return o})()`);
  is('near the end, a friend runs up and says I love you mom!',love.says===1&&love.text==='I love you mom!'&&love.next>=4&&love.from>9&&love.inside,love);is('and runs back inside, and snowballs never run out',love.gone&&love.min>=4&&love.scoop==='none'&&love.over==='over',love);is('the next game starts without it',love.again==='false,false'&&love.normal,love);

  // quiet: hardly a friend nearby, and words on the screen only now and then
  const calm=await E(`(()=>{start(true);${T0}let n=0,w=0,m=0,seen=new Set,fl=0;while(state==='play'&&n<60*75){const f=assist&&Math.hypot(assist.x-player.x,assist.z-player.z)<12,q=GM.stops.find(q=>q.i===GM.next&&Math.hypot(q.x-player.x,q.z-player.z)<2),a=angD(camYaw,GM.arrow.rotation.y),still=GM.won||q||f;joy.dx=still?0:-Math.sin(a);joy.dy=still?0:-Math.cos(a);if(n%90===0&&assist)throwDown();if(n%90===6)throwUp();update();aimSolve();if(n%3===0)render();m=Math.max(m,npcs.filter(c=>!c.team&&!c.leaving&&Math.hypot(c.x-player.x,c.z-player.z)<15).length);if(!GM.love&&!GM.free)fl+=fts.length+embs.length;if(tipEl.style.opacity>0){w++;seen.add(tipEl.textContent)}n++}joy.dx=joy.dy=0;$('over').hidden=true;return{mates:m,floating:fl,tips:w/n,seen:[...seen],top:$('goal').innerText.length}})()`);
  is('Mom mode is quiet: no crowd of friends, no floating words, few tips',calm.mates<=2&&!calm.floating&&calm.tips<.25&&calm.top<26,calm);
  // play again while aiming at somebody: auto aim must let go of the gnome from the last game
  is('a new game does not aim at a gnome from the last one',await E(`(()=>{start(true);${T0}rnPlace(player,-20,-103);for(let i=0;i<900&&!assist;i++){update();aimSolve();render()}const old=assist;for(let i=0;i<5;i++)aimSolve();start(true);${T0}rnPlace(player,20,-103);let bad=0,met=0;for(let i=0;i<60*12;i++){update();aimSolve();render();if(assist===old)bad++;if(assist&&chars.includes(assist))met++}return!!old&&!bad&&met>0})()`));

  // walk to a house instead: the ring still works
  const ring=await E(`(()=>{start(true);${T0}const q=GM.stops[0];rnPlace(player,q.x,q.z);let n=0;while(!GM.houses&&n<60*40){if(n%60===0&&assist)throwDown();if(n%60===6)throwUp();update();aimSolve();render();n++}return[GM.houses,GM.next,GM.stops[0].got]})()`);is('walking to a house still works',ring[0]===1&&ring[1]===1&&ring[2],ring);

  // 2. snow angels: only when you really do nothing
  const angel=(k='')=>E(`(()=>{start(${k});const keep=rnGuards;${ALONE}for(let i=0;i<60*4;i++)update();rnGuards=keep;for(const c of npcs)rnHide(c);return player.angel})()`),steps=n=>E(`(()=>{let a=0;for(let i=0;i<${n};i++){for(const c of npcs)if(!c.away)rnHide(c);update();a=Math.max(a,player.angel)}return a})()`);
  await angel();const x=width*.6,y=height*.35;await touch('touchStart',[x,y,3]);let most=0;for(let i=1;i<=12;i++){await touch('touchMove',[x+i*4,y,3]);most=Math.max(most,await steps(10))}await touch('touchEnd');most=Math.max(most,await steps(60));
  is('turning the view with a finger is not a snow angel',most===0,most);is('standing still still is one',await steps(60*6)>0);await angel('true');is('but not in Mom mode',await steps(60*6)===0);
  await angel();most=0;for(let i=0;i<12;i++){await E(`camYaw+=.08;0`);most=Math.max(most,await steps(10))}is('turning the view by tilting is not one either',most===0,most);
  await angel();await p.setViewportSize({width:height,height:width});most=await steps(120);await p.setViewportSize({width,height});is('turning the phone is not one either',most===0,most);

  // 3. no Jump button in Mom mode, as long as a flick of the stick jumps
  await E(`start(true);${T0}render();0`);is('no Jump button in Mom mode',!await see('bJump')&&await see('bThrow')&&await see('bScoop'));
  const st=await p.locator('#stick').boundingBox(),at=[st.x+st.width/2,st.y+st.height/2];let hop=0; // a flick is quick: on a busy computer it can take more than one try
  for(let k=0;k<4&&hop<=.2;k++){await touch('touchStart',[...at,1]);await touch('touchMove',[at[0],at[1]-60,1]);await run(3);hop=await E('player.y');await touch('touchEnd');await run(60)}is('a flick of the stick jumps',hop>.2,hop);
  await E(`OPT.flick=0;optUI();0`);is('with flicks turned off, the button is there',await see('bJump'));await E(`OPT.flick=1;optUI();start();0`);is('a normal game has none either',!await see('bJump'));

  // 4. a trampoline keeps you bouncing, by itself or with a flick each time, and lets go when you hold the stick
  if(name==='iPad'){const bounce=f=>E(`(()=>{const o=[],keep=rnGuards;for(const t of tramps){start(true);${ALONE}rnPlace(player,t.x,t.z);player.y=1.2;player.gr=false;camYaw=0;let b=0;for(let i=0;i<60*8;i++){const k=i%85;${f}const v=player.vy;update();if(player.vy>13&&v<=0)b++}o.push([b,+Math.hypot(player.x-t.x,player.z-t.z).toFixed(1)])}rnGuards=keep;joy.dx=joy.dy=0;return o})()`);
    const a=await bounce(''),b=await bounce('joy.dy=k>70&&k<83?-.9:0;if(k===73)swipeJump();'),d=await bounce('joy.dy=i>200?-1:0;');
    is('you keep bouncing',a.every(q=>q[0]>=5),a);is('with a flick each time, too',b.every(q=>q[0]>=5),b);is('hold the stick to get off',d.every(q=>q[1]>1.5),d)}

  // the way people really get on: run at it, flick up (or just walk into it), and keep the thumb on the stick
  if(name==='iPhone tall'){const ride=x=>E(`(()=>{const o=[],keep=rnGuards;for(const t of tramps){start(true);${T0}rnGuards=()=>{};for(const q of npcs)rnHide(q);const w=[[0,-1],[1,0],[-1,0],[0,1]].find(([a,b])=>[2.6,3.6,4.6,5.6].every(k=>{const s={x:t.x+a*k,z:t.z+b*k,y:0};pushOut(s,.5);return Math.hypot(s.x-t.x-a*k,s.z-t.z-b*k)<.05}));if(!w)continue;rnPlace(player,t.x+w[0]*5.6,t.z+w[1]*5.6);camYaw=Math.atan2(-w[0],-w[1]);let b=0,land=0;for(let i=0;i<600;i++){const d=Math.hypot(player.x-t.x,player.z-t.z);${x}const v=player.vy;update();if(player.vy>13&&v<=0){b++;land=land||i}}o.push([b,+Math.hypot(player.x-t.x,player.z-t.z).toFixed(1)])}rnGuards=keep;joy.dx=joy.dy=0;return o})()`),hop='if(!land&&d<3.4&&d>2&&player.gr)swipeJump();';
    for(const[n,x]of[['run, flick, and let go a second later','joy.dy=!land||i<land+60?-1:0;'+hop],['run, flick, and rest the thumb on the stick','joy.dy=!land?-1:.35*Math.sin(i/9);'+hop],['walk into it','joy.dy=!land?-1:0;']]){const a=await ride(x);is('trampoline: '+n+', and you keep bouncing',a.length>5&&a.every(q=>q[0]>=5),a)}
    const off=await ride('joy.dy=!land||i>300?-1:0;'+hop);is('trampoline: hold the stick again to get off',off.every(q=>q[0]>1&&q[1]>1.5),off)}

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
