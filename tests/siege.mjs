// Castle siege: building, the gate, stairways, two lives, switching gnomes, and whole battles.
// Run: node tests/siege.mjs [rules|battle] [easy|normal|hard]
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname,[,,only,level]=process.argv;
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/,'three.min.js').replace(/<link[^>]*fonts\.g[^>]*>/g,'');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));await p.route(/jsdelivr|fonts\.g/,r=>r.abort());
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);
  await p.E(`window.everybody=()=>{for(const T of[0,1]){const L=BENCH[T].splice(0);chars.push(...L);npcs.push(...L);if(L.length)sgJoin(L,T)}for(const c of npcs)c.loose=false};window.stepN=n=>{for(let i=0;i<n;i++)update()};window.plant=(c,x,z,y=0)=>{c.x=x;c.z=z;c.y=c.gh=y;c.vx=c.vz=c.vy=0;setPose(c,1);for(let i=0;i<11;i++)c.prev[i].copy(c.pts[i])};
    // everybody else stands still in a corner, so only what is tested happens
    window.calm=()=>{start();everybody();storyOpen=false;$('story').hidden=true;update();GM.t=1e9;for(const c of npcs){c.ai=false;c.sj='still';c.mx=c.mz=0;plant(c,(c.team?-1:1)*(12+c.id%6),sgZ(c.team,-22+c.id%4))}}`);
  await p.tap('#play');await p.tap('#modes [data-g=war]');await p.tap('#chapters button:nth-child(4)');await p.tap('#pickGo');return p};
const rules=async()=>{const p=await open(844,390);
  let r=await p.E(`return{m:mode,map:curMap,n:[0,1].map(t=>chars.filter(c=>c.team===t).length),b:BENCH.map(L=>L.length).join(),left:GM.left.join(),l:chars.every(c=>c.lives===2),story:storyOpen,ph:GM.phase}`);
  ok('starts from the Story tile, 6 against 20 with 2 lives each, and 14 more friends on their way',r.m==='siege'&&r.map==='siege'&&r.n[0]===6&&r.n[1]===20&&r.b==='14,0'&&r.left==='40,40'&&r.l&&r.story&&r.ph==='build',r);
  await p.tap('#stGo');await p.E('stepN(5);render()');ok('the letter closes, and you can build',await p.locator('#bBuild').isVisible()&&await p.locator('#ready').isVisible());
  // gnomes used to get stuck: called back into their own gate by a hiding spot there, holding each other back at a stairway, and pushing for the last step at a flag
  r=await p.E(`return COVERS.filter(c=>Math.abs(c.z)>SGZ-3).length`);ok('every hiding spot is out in the valley',r===0,r);
  r=await p.E(`calm();sgOpen();const c=npcs.find(c=>c.team===0);npcs.filter(c=>c.team===0).slice(-3).forEach(c=>c.sj='bld');c.sj='raid';plant(c,0,sgZ(0,-1.2),SGH);let n=0;while(n++<600&&sgL(0,c.z)<3){c.inv=9;update()}return n`);ok('a gnome over the gate hops down and heads out',r<600,r);
  r=await p.E(`calm();sgOpen();const q=sgStairs(1,4);while(!sgFull(q))sgAdd(q);const L=npcs.filter(c=>c.team===0).slice(0,2);npcs.filter(c=>c.team===0).slice(-3).forEach(c=>c.sj='bld');L.forEach((c,i)=>{c.sj='raid';plant(c,q.x+(i?.76:-.76),sgZ(1,7.62))});let n=0;while(n++<600){update();for(const c of L)c.inv=9,c.top=Math.max(c.top||0,c.gh)}return L.map(c=>c.top)`);
  ok('two friends side by side both get up the stairway',r.every(t=>t>3),r);
  r=await p.E(`calm();sgOpen();const L=npcs.filter(c=>c.team===0).slice(0,3);npcs.filter(c=>c.team===0).slice(-3).forEach(c=>c.sj='bld');L.forEach((c,i)=>{c.sj='raid';c.brain.fp={x:i*1.6-1.6,z:sgZ(1,SGFLAG)};plant(c,i*1.6-2.3,sgZ(1,SGFLAG))});npcs.forEach(c=>c.inv=99);GM.v[1]=-99;stepN(60);let walk=0;for(let i=0;i<120;i++){update();for(const c of L)if(Math.hypot(c.mx,c.mz)>.3)walk++}return walk/360`);
  ok('at a flag, friends stand still once they are there',r<.15,r);
  // real touches, while you build and in the battle: the stick runs, a drag looks around, and Throw throws
  for(const[name,w,h]of[['iPhone',844,390],['iPhone upright',390,844],['iPad',1180,820]]){await p.setViewportSize({width:w,height:h});await p.waitForFunction(h=>innerHeight===h,h);await p.waitForTimeout(250);
    const s=await p.context().newCDPSession(p),touch=(type,x,y)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:[{x,y,id:1}]});
    for(const ph of['build','fight']){await p.E(`calm();${ph==='fight'?'sgOpen();':''}camYaw=0;stepN(5);render()`);const sx=w*.2,sy=h*.75;
      await touch('touchStart',sx,sy);await touch('touchMove',sx,sy-45);const run=await p.E('const z=player.z;stepN(30);return player.z-z');await touch('touchEnd',sx,sy-45);const stop=await p.E('return joy.id===null&&joy.dy===0');
      await touch('touchStart',w*.6,h*.45);await touch('touchMove',w*.6+60,h*.45);await touch('touchEnd',w*.6+60,h*.45);const look=await p.E('const y=camYaw;camYaw=0;return y');
      const t=await p.locator('#bThrow').boundingBox(),am=await p.E('return player.ammo');await touch('touchStart',t.x+t.width/2,t.y+t.height/2);await p.E('stepN(20)');await touch('touchEnd',t.x+t.width/2,t.y+t.height/2);const threw=am-await p.E('stepN(20);return player.ammo');
      ok(`${name}, ${ph}: the stick, a drag, and Throw work by touch`,run>2&&stop&&Math.abs(look)>.2&&threw===1,{run,stop,look,threw})}}
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(250);
  r=await p.E(`calm();const g=$('stH');plant(player,0,sgZ(0,-3));keys.KeyW=true;camYaw=0;stepN(180);keys.KeyW=false;const shut=sgL(0,player.z);sgOpen();keys.KeyW=true;stepN(120);keys.KeyW=false;const out=sgL(0,player.z);
    const f=npcs.find(c=>c.team===1);plant(f,0,sgZ(0,4));f.inv=99;let m=9;for(let i=0;i<120;i++){f.vz=-6;f.z-=.05;update();m=Math.min(m,sgL(0,f.z))}return{shut,out,m}`);
  ok('the gate is shut while you build, and only lets its own team through',r.shut<0&&r.out>3&&r.m>0,r);
  r=await p.E(`calm();plant(player,6,sgZ(0,0),SGH);camYaw=0;stepN(3);const n=walls.length,s=sgSpot();sgBuild();sgBuild();const g=Object.values(GM.slots[0]).find(p=>p.n);const near=sgSpot();return{kind:s.kind,full:sgFull(g),walls:walls.length-n,bag:GM.bag,next:near.ok&&near.x!==g.x}`);
  ok('Wall fills a gap with two taps, then moves on to the next gap',r.kind==='gap'&&r.full&&r.walls>0&&r.bag===18&&r.next,r);
  await p.E(`calm();sgOpen();plant(player,-6,sgZ(1,9.5));camYaw=0;stepN(3);render()`);ok('at the other castle the button says Stairs',/Stairs/.test(await p.locator('#bBuild').innerText()));
  for(let i=0;i<6;i++){await p.tap('#bBuild');await p.E('stepN(6)')}
  r=await p.E(`const S=Object.values(GM.stairs[1]).filter(sgFull).length;camYaw=0;plant(player,-6,sgZ(1,8.5));keys.KeyW=true;let top=0;for(let i=0;i<420;i++){if(i%30===0)doJump();update();top=Math.max(top,player.gh)}keys.KeyW=false;return{S,top,at:sgAt(player.x,player.z,player.gh)}`);
  ok('six taps make a stairway that takes you over their wall',r.S===1&&r.top>3.3&&r.at[0]===1&&r.at[1]==='yard',r);
  r=await p.E(`const q=Object.values(GM.stairs[1])[0],n=q.n,foe=npcs.find(c=>c.team===1),me=player;sgChip(q,{owner:me,pw:1});const own=q.n;sgChip(q,{owner:foe,pw:0});const one=q.n;sgChip(q,{owner:foe,pw:0});const two=q.n;sgChip(q,{owner:foe,pw:1});return{n,own,one,two,three:q.n}`);
  ok('enemy snowballs knock blocks off: two hits, or one full throw',r.own===r.n&&r.one===r.n&&r.two===r.n-1&&r.three===r.n-2,r);
  // two lives, and changing gnomes
  await p.E(`calm();sgOpen();plant(player,0,0);stepN(5);const f=npcs.find(c=>c.team===1);const b={owner:f,p:player.pts[1].clone(),v:new V(0,0,-9),pw:.5};player.inv=0;onHit(player,b,1);update()`);
  r=await p.E(`return{l:player.lives,s:player.state,left:GM.left}`);ok('a hit costs one life',r.l===1&&r.s==='down'&&r.left[0]===39,r);
  ok('and offers a switch',await p.locator('#swap').isVisible()&&/Stay/.test(await p.locator('#swap').innerText()));
  await p.tap('#swap button:nth-of-type(2)');r=await p.E(`stepN(300);return{ch:player!==GM.main,main:GM.main.ai&&npcs.includes(GM.main),n:npcs.length,up:GM.main.state,me:chars.filter(c=>c===player).length,all:new Set(chars).size}`);
  ok('one tap makes you somebody else, and your gnome plays on',r.ch&&r.main&&r.n===39&&r.up==='up'&&r.all===40,r);
  r=await p.E(`const f=npcs.find(c=>c.team===1);for(let k=0;k<2;k++){GM.main.inv=99;player.inv=0;const was=player;onHit(player,{owner:f,p:player.pts[1].clone(),v:new V(0,0,-9),pw:.5},1);let n=0;while(player.state!=='up'&&n++<600)update()}update();return{l:player.lives,leaving:player.leaving,lost:GM.pick&&GM.pick.lost,first:GM.pick&&GM.pick.L[0]===GM.main}`);
  ok('out of lives: that gnome goes home, and your first gnome is offered first',r.l===0&&r.leaving&&r.lost&&r.first,r);
  r=await p.E(`stepN(60*8);return{back:player===GM.main,pick:!GM.pick,hid:$('swap').hidden,play:state,ctl:!player.ai&&!player.leaving}`);ok('if you do not choose, you are your first gnome again',r.back&&r.pick&&r.hid&&r.ctl&&r.play==='play',r);
  // How to play in the middle of a battle keeps everything
  r=await p.E(`GM.bag=9;plant(player,-6,sgZ(1,9.5));camYaw=0;stepN(3);sgBuild();sgBuild();const G=GM,n=walls.length,a=[GM.t,...GM.left,player.x];$('pause').click();tuneOn(true,true);const m=walls.length;tuneOn(false);$('menu').hidden=true;state='play';return{same:GM===G,n,m,k:walls.length,a,b:[GM.t,...GM.left,player.x]}`);
  ok('How to play in the middle keeps the battle as it was',r.same&&r.n===r.k&&r.m!==r.n&&JSON.stringify(r.a)===JSON.stringify(r.b),r);
  // winning, and leaving
  r=await p.E(`calm();sgOpen();plant(player,0,sgZ(1,SGFLAG));let n=0;while(state==='play'&&n++<60*40){player.inv=1;update()}return{state,s:n/60,won:GM.won,why:GM.why,camp:CAMP[3]}`);ok('holding the ring at their flag wins',r.state==='over'&&r.won&&r.why==='flag'&&r.s>10&&r.camp,r);
  r=await p.E(`calm();sgOpen();for(const c of chars)if(c.team===0&&c!==player){c.lives=0;sgHome(c)}player.lives=0;sgHome(player);let n=0;while(state==='play'&&n++<600)update();return{state,won:GM.won,why:GM.why}`);ok('everybody home for cocoa loses',r.state==='over'&&!r.won&&r.why==='out',r);
  await p.E('stepN(200)');await p.tap('#toMenu');r=await p.E(`const w=WORLDS.siege.walls.length;mode='fight';setMap('yard');start();for(let i=0;i<60;i++){update();render()}return{gm:!GM,cls:document.body.classList.contains('siege')||document.body.classList.contains('party'),n:npcs.length===NPCS,bb:getComputedStyle(bBuild).display,sw:$('swap').hidden}`);
  ok('nothing is left behind in other games',r.gm&&!r.cls&&r.n&&r.bb==='none'&&r.sw,r);
  r=await p.E(`mode='siege';setMap('siege');const w=WORLDS.siege.walls.length;reset();const k=walls.length;return{w,k,parts:GM?GM.parts.length:0}`);ok('a new battle starts with clean walls',r.w===r.k,r);
  // the buttons never cover each other
  for(const[w,h]of[[1180,820],[844,390],[667,375],[390,844],[375,667]])for(const cls of['','lefty','quick','big']){await p.setViewportSize({width:w,height:h});await p.waitForFunction(h=>innerHeight===h,h);await p.waitForTimeout(250);
    r=await p.E(`mode='siege';setMap('siege');calm();sgOpen();document.body.classList.remove('lefty','quick','big');${cls?`document.body.classList.add('${cls}');`:''}sgOffer(false);stepN(3);render();const R=e=>$(e).getBoundingClientRect(),out=[];const ids=['bThrow','bJump','bScoop','bBuild','pause','swap'].filter(i=>$(i)&&$(i).offsetWidth);
      for(let i=0;i<ids.length;i++){const a=R(ids[i]);if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)out.push(ids[i]+' off');for(let j=i+1;j<ids.length;j++){if(ids[i]==='bThrow'&&ids[j]==='bScoop')continue;const b=R(ids[j]),round=ids[i]!=='swap'&&ids[j]!=='swap';if(round?Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)<(a.width+b.width)/2-3:a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)out.push(ids[i]+' on '+ids[j])}}
      document.body.classList.remove('lefty','quick','big');return out`);ok(`buttons fit ${w}x${h} ${cls}`,!r.length,r)}};
const battle=async d=>{const p=await open(1180,820);
  for(let g=0;g<4;g++){const r=await p.E(`LEV=${d};start();storyOpen=false;$('story').hidden=true;const who=[];let n=0,odd=0,stuck=0;while(state==='play'&&n++<60*480){update();if(n%30===0)render();if(n%60||!GM)continue;for(const c of chars){if(!isFinite(c.x+c.y+c.z)||Math.abs(c.x)>26||Math.abs(c.z)>67||c.y<-.5)odd++}
    if(GM.phase==='fight')for(const c of npcs){const m=c.mk;if(c.state!=='up'||c.leaving||c.sj==='def'||!m||Math.hypot(m.x-c.x,m.z-c.z)>1.2||Math.hypot(c.mx,c.mz)<.3)c.mk={x:c.x,z:c.z,n};else if(n-m.n>720){stuck++;if(who.length<6)who.push([c.sj,c.team,+c.x.toFixed(1),+c.z.toFixed(1),+c.gh.toFixed(1),c.brain.goal&&[+c.brain.goal.x.toFixed(1),+c.brain.goal.z.toFixed(1)],c.brain.phase])}}}return{over:state==='over',s:n/60|0,why:GM.why,won:GM.won,left:GM.left,odd,stuck,who}`);
    console.log('     ',JSON.stringify(r));ok(d+' battle ends by itself, nobody lost or stuck',r.over&&!r.odd&&!r.stuck&&r.s>90,r)}};
if(only!=='battle')await rules();if(only!=='rules')for(const d of level?[level]:[0,6,8])await battle(d);
await b.close();srv.close();console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
