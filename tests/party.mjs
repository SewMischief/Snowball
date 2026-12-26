// The party games: a computer plays each one from start to finish, on every difficulty.
// Run: node tests/party.mjs [bowl|zom|amb|build|run]
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname,only=process.argv[2];
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*',/,'');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async g=>{const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>ok(g+' no page error',false,e.message));
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);
  await p.tap('#play');await p.tap(`#modes [data-g=${g}]`);await p.tap('#pickGo');ok(g+' starts from the menu',await p.E(`return state==='play'&&mode==='${g}'&&!!GM`));return p};
const leave=async(p,g)=>{ok(g+' end card',await p.locator('#over').isVisible());await p.tap('#toMenu');await p.E(`mode='fight';setMap('yard');start();for(let i=0;i<60;i++){update();render()}`);
  ok(g+' leaves nothing behind',await p.E(`return !GM&&!document.body.classList.contains('party')&&bT.textContent.includes('Throw')&&player.gr&&npcs.length===NPCS`))};
const TESTS={
  async bowl(){const p=await open('bowl');
    const play=(d,steer)=>p.E(`diff='${d}';start();let n=0,odd=0,big=0;while(state==='play'&&n++<20000){if(GM.phase==='aim'&&GM.t>.2){throwDown();for(let i=0;i<65;i++)update();throwUp()}joy.dx=${steer}?bowlAim():0;update();if(n%6===0)render();if(GM){big=Math.max(big,GM.r);if(!isFinite(GM.x+GM.z+GM.r)||Math.abs(GM.x)>BHILL.hw||GM.pins.some(q=>Math.abs(q.x)>BHILL.hw||q.z>BHILL.back))odd++}}joy.dx=0;return{over:state==='over',pts:myPts,s:n/60,odd,big,rounds:GM.done.length}`);
    for(const d of['easy','normal','hard']){const r=await play(d,true);ok('bowl '+d+' steering',r.over&&!r.odd&&r.rounds===5&&r.pts>25&&r.big>1.8&&r.s<150,r)}
    const r=await play('easy',false);ok('bowl without steering still scores',r.over&&!r.odd&&r.pts>12,r);await leave(p,'bowl')},
  async zom(){const p=await open('zom');
    // build at a spot, the way a player would
    await p.E(`window.build=(x,z)=>{const w=[player.x,player.z];player.x=x;player.z=z+2.3;camYaw=Math.PI;zomStack();[player.x,player.z]=w}`);
    const walk=xs=>p.E(`start();GM.snow=99;for(const x of ${JSON.stringify(xs)})for(let r=0;r<2;r++)build(x,0);GM.t=1e9;update();const n0=GM.stacks.size,f=zomAdd(0,0);f.x=0;f.z=-9;npcs.forEach(c=>c.leaving=true);player.x=20;player.z=14;let at=null,n=0,odd=0;while(n++<60*60&&GM.foes.length&&f.z<6){update();for(const c of npcs)c.brain.cd=9;if(at===null&&f.z>-1)at=f.x;if(GM.solid[zAt(f.x,f.z)])odd++}return{n0,left:GM.stacks.size,at,z:f.z,s:n/60,odd}`);
    let r=await walk([-10,-8,-6,-4,-2,0,2,6,8,10]);ok('zombies walk around to the gap',r.n0===10&&r.left===10&&Math.abs(r.at-4)<1.2&&r.z>=6&&!r.odd,r);
    r=await walk([-10,-8,-6,-4,-2,0,2,4,6,8,10]);ok('with no gap, they burst through',r.n0===11&&r.left===10&&r.z>=6&&r.s>8,r);
    const play=(d,aim)=>p.E(`diff='${d}';start();let n=0,t=0,odd=0;while(state==='play'&&n++<60*600){const Q=GM;if(Q.phase==='prep'){if(n%20===0)for(const x of[-8,-6,8,6,-2,4,-4])if(Q.snow&&!Q.stacks.has(x+',0')){build(x,0);break}Q.t=Math.min(Q.t,4)}
      if(player.state==='up'&&${aim}){t-=STEP;const f=Q.foes.slice().sort((a,b)=>Math.hypot(a.x,a.z-21)-Math.hypot(b.x,b.z-21))[0];if(player.ammo<1)doScoop();else if(f&&t<=0&&Math.hypot(f.x-player.x,f.z-player.z)<24){t=1/${aim};camYaw=Math.atan2(f.x-player.x,f.z-player.z);assist=f;fire(false,.3)}}
      update();if(n%10===0)render();if(GM)for(const f of GM.foes)if(!isFinite(f.x+f.z))odd++}return{over:state==='over',cook:GM.cook,wave:GM.wave,s:n/60,odd,my:myPts}`);
    r=await play('normal',.8);ok('zombies: a good player saves cookies',r.over&&r.cook>5&&r.wave===5&&!r.odd,r);
    r=await play('normal',0);ok('zombies: standing still loses',r.over&&r.cook===0&&!r.odd,r);
    // looking at How to play in the middle of a game keeps your stacks solid
    r=await p.E(`start();build(0,4);const n=walls.length;$('pause').click();tuneOn(true,true);const m=walls.length;tuneOn(false);$('menu').hidden=true;return[n,m,walls.length,GM.stacks.size]`);ok('zombies: stacks survive How to play',r[0]===r[2]&&r[1]!==r[0]&&r[3]===1,r);
    await p.E(`state='play';GM.cook=0;update()`);await leave(p,'zom');ok('zombies: no stacks left in other games',await p.E(`mode='zom';setMap('zed');const n=WORLDS.zed.walls.length;reset();const k=walls.length;mode='fight';setMap('yard');reset();return k===n`))},
  async amb(){const p=await open('amb');await p.E(`for(let i=0;i<20;i++){update();render()}`);
    // where a spot on the snow is on the screen
    const at=(x,z)=>p.E(`const v=new V(${x},0,${z}).project(cam),r=cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]`),tap=async(x,z)=>{await p.touchscreen.tap(...await at(x,z));await p.E('update();render()')};
    const n=()=>p.E(`return GM.items.map(o=>[o.k,+o.x.toFixed(1),+o.z.toFixed(1),o.hid])`);
    await tap(7.8,-1);let r=await n();ok('ambush: tap puts you down',r.length===1&&r[0][0]==='you'&&Math.abs(r[0][1]-7.8)<.3&&Math.abs(r[0][2]+1)<.3&&!r[0][3],r);
    await tap(0,5);r=await n();ok('ambush: nothing goes on the road',r.length===1,r);
    await p.tap('#tray [data-k=wall]');await tap(6.4,-1);r=await n();ok('ambush: a wall hides you',r.length===2&&r[1][0]==='wall'&&r[0][3],r);
    ok('ambush: no throwing or running while you plan',await p.E(`throwDown();keys.KeyW=true;for(let i=0;i<20;i++)update();keys.KeyW=false;return !holding&&Math.abs(player.x-7.8)<.3`)&&await p.locator('#bThrow').isHidden());
    const w0=await p.E('return walls.length');await p.tap('#ready');r=await p.E(`update();return{plan:GM.plan,left:AMB_KIT.map(k=>ambLeft(k[0])),up:chars.filter(c=>!c.ride&&!c.leaving).length,walls:walls.length}`);ok('ambush: Ready fills in the rest',!r.plan&&r.left.every(n=>!n)&&r.up===5&&r.walls===w0+3,r);ok('ambush: the buttons come back',await p.locator('#bThrow').isVisible()&&await p.locator('#tray').isHidden());
    const play=(d,aim,open)=>p.E(`diff='${d}';start();let n=0,t=0,odd=0;while(state==='play'&&n++<60*400){const Q=GM;if(Q.phase==='plan'){if(${open}&&!Q.round)for(const z of[-6,-2,2,6])ambPut('pal',6.5,z);ambGo()}
      if(${aim}&&Q.phase==='go'&&player.state==='up'){t-=STEP;let f=null,bd=12;for(const o of[...Q.riders.filter(c=>c.ride&&!c.leaving&&c.state==='up'),...Q.foes.filter(f=>f.state==='up')]){const e=Math.hypot(o.x-player.x,o.z-player.z);if(e<bd){bd=e;f=o}}
        if(player.ammo<1)doScoop();else if(f&&t<=0){t=1/${aim};camYaw=Math.atan2(f.x-player.x,f.z-player.z);assist=f;fire(false,.3)}}
      update();if(n%10===0)render();if(chars.some(c=>!isFinite(c.x+c.y+c.z)))odd++}return{over:state==='over',stars:GM.stars,rounds:GM.done.length,s:n/60,odd}`);
    r=await play('normal',.8,false);ok('ambush: hidden and throwing wins',r.over&&r.rounds===4&&r.stars>=2&&!r.odd,r);
    r=await play('normal',0,true);ok('ambush: out in the open and idle loses',r.over&&r.stars<2&&!r.odd,r);
    await leave(p,'amb');ok('ambush: no walls left behind',await p.E(`mode='amb';setMap('road');reset();const k=walls.length;mode='fight';setMap('yard');reset();return k===WORLDS.road.walls.length&&document.getElementById('tray').hidden&&!document.body.classList.contains('plan')`))},
  async build(){const p=await open('build');
    // roll over the closest fresh snow until the ball is big enough, then push it home
    await p.E(`window.roll=want=>{let n=0,odd=0;while(GM.phase!=='dress'&&n++<60*200){const Q=GM;if(Q.phase==='roll'){let gx=0,gz=0;if(buildPct()<want){let bd=1e9;for(let z=-3;z<13;z++)for(let x=-11;x<11;x++){if(!Q.fresh[x+17+(z+10)*34]||Math.hypot(x,z)<3.6)continue;const dx=x+.5-Q.x,dz=z+.5-Q.z,d=Math.hypot(dx,dz)-(dx*Q.vx+dz*Q.vz)*.12;if(d<bd){bd=d;gx=x+.5;gz=z+.5}}}
      const dx=gx-Q.x,dz=gz-Q.z,l=Math.hypot(dx,dz)||1;joy.dx=dx/l;joy.dy=dz/l}update();if(n%10===0)render();if(!isFinite(GM.x+GM.z+GM.r)||Math.abs(GM.x)>13||GM.z>14.5||GM.z<-6)odd++}joy.dx=joy.dy=0;return{phase:GM.phase,sizes:GM.sizes.map(r=>+r.toFixed(2)),s:n/60,odd}}`);
    let r=await p.E(`start();GM.fresh.fill(0);for(let i=0;i<60*5;i++){const Q=GM,l=Math.hypot(Q.x,Q.z)||1;joy.dx=-Q.x/l;joy.dy=-Q.z/l;update()}joy.dx=joy.dy=0;return{i:GM.i,r:GM.r}`);ok('snowman: a tiny ball is not a belly',r.i===0&&r.r<.8,r);
    r=await p.E(`start();return roll(1)`);ok('snowman: three balls stack up',r.phase==='dress'&&r.sizes[0]>=1.4&&r.sizes[1]>=1&&r.sizes[2]>=.7&&r.s<120&&!r.odd,r);
    await p.E('for(let i=0;i<200;i++){update();render()}');
    // tap every part until it is what Mom asked for, then call her
    const wish=await p.E('return GM.wish');for(const k of['eyes','nose','mouth','scarf','arms','hat'])for(let i=0;i<(wish[k]||1);i++)await p.tap(`#tray [data-k=${k}]`);
    r=await p.E('return{on:GM.me.on,s:buildScore()}');ok('snowman: tapping parts puts them on',r.s.wish===3&&r.s.parts===6&&r.s.all>=95,r);
    await p.tap('#ready');r=await p.E(`let n=0;while(state==='play'&&n++<60*20){update();if(n%10===0)render()}return{over:state,win:GM.win,s:n/60}`);ok('snowman: a wish granted wins',r.over==='over'&&r.win&&r.s<14,r);
    r=await p.E(`diff='hard';start();const a=roll(.45);buildJudge();while(state==='play')update();return{a,win:GM.win,pts:GM.score.all}`);ok('snowman: small and bare loses',!r.win&&r.pts<45,r);
    ok('snowman: the picture is not blocked by old buttons',await p.locator('#tray').isHidden()&&await p.locator('#ready').isHidden());await leave(p,'build')},
  async run(){const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),q=await c.newPage();await q.goto(`http://localhost:${srv.address().port}/`);await q.waitForSelector('#load',{state:'detached',timeout:60000});
    ok('run: the game opens on it',await q.evaluate(()=>window.E(`mode==='run'&&curMap==='blocks'`)));await q.tap('#play');await q.tap('#pickGo');ok('run: Play starts it right away',await q.evaluate(()=>window.E(`state==='play'&&mode==='run'&&!!GM`)));await c.close();
    const p=await open('run');
    // walk everywhere from the start: every ring, both streets, and the yards behind and between the houses are open
    let r=await p.E(`const W=85,H=243,seen=new Uint8Array(W*H),at=(x,z)=>Math.round(x+42)+Math.round(z+121)*W,free=(x,z)=>{const o={x,z,y:0};pushOut(o,.4);return Math.hypot(o.x-x,o.z-z)<.05},Q=[[0,-113]];seen[at(0,-113)]=1;while(Q.length){const[x,z]=Q.pop();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=z+b;if(Math.abs(u)>42||Math.abs(v)>121||seen[at(u,v)]||!free(u,v))continue;seen[at(u,v)]=1;Q.push([u,v])}}
      const near=(x,z)=>{for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)if(Math.abs(x+i)<43&&seen[at(x+i,z+j)])return true;return false};let shut=0,open=0,all=0;for(let z=-120;z<=120;z++)for(let x=-42;x<=42;x++)if(free(x,z)){all++;if(seen[at(x,z)])open++}for(const mz of RNMID)for(const x of[-39,-20,0,20,39])for(const d of[-12,0,12])if(!near(x,Math.round(mz+d)))shut++;
      return{rings:GM.stops.filter(s=>!near(Math.round(s.x),Math.round(s.z))).length,shut,part:open/all,long:EDGE.blocks[1]*2,men:WORLDS.blocks.group.children.length}`);
    ok('run: every ring and yard can be walked to',!r.rings&&!r.shut&&r.part>.97&&r.long>240,r);
    // a computer walks to the next house, throws at Blue gnomes in sight, and waits in the ring
    await p.E(`window.bot=(side,max=60*400)=>{start();let n=0,t=0,odd=0,still=0,sum=0,stuck=0,back=0,ran=0;while(state==='play'&&n++<max){const G=GM,L=G.stops.filter(q=>q.i===G.next),q=L[L.length>1?(side==='mix'?G.next%2:side):0],w=rnRoute(player,q),dx=w.x-player.x,dz=w.z-player.z,l=Math.hypot(dx,dz)||1,there=Math.hypot(q.x-player.x,q.z-player.z)<1.2,h=G.hp,k=G.next;
      let f=null,d=17;for(const c of npcs)if(c.team&&!c.leaving&&c.state==='up'){const e=Math.hypot(c.x-player.x,c.z-player.z);if(e<d&&!blocked2D(player.x,player.z,c.x,c.z,player.y,c.y)){d=e;f=c}}
      camYaw=f?Math.atan2(f.x-player.x,f.z-player.z):Math.atan2(dx,dz);t-=STEP;if(f){if(player.ammo<1)doScoop();else if(t<=0){t=1;assist=f;aimDist=clamp(d,6,42);fire(false,.3)}}
      const mx=there?0:dx/l,mz=there?0:dz/l;joy.dx=-Math.cos(camYaw)*mx+Math.sin(camYaw)*mz;joy.dy=-(Math.sin(camYaw)*mx+Math.cos(camYaw)*mz);if(player.state==='up'&&!there&&player.mv<1.5){if(++still>15&&player.gr){doJump();still=0}}else still=0;
      update();if(n%10===0)render();if(GM.hp>h&&GM.next===k){back++;if(Math.hypot(player.x-GM.back.x,player.z-GM.back.z)>3)odd++}
      if(n%6===0)for(const c of npcs){if(c.away||c.state!=='up')continue;sum++;if(Math.hypot(c.mx,c.mz)>.5&&c.mv<1)stuck++;if(!isFinite(c.x+c.y+c.z)||Math.abs(c.x)>43.2||Math.abs(c.z)>122.6)odd++}}
      joy.dx=joy.dy=0;return{over:state==='over',s:n/60,next:GM.next,houses:GM.houses,odd,stuck:100*stuck/sum,back,gnomes:npcs.length}}`);
    for(const[d,s]of[['easy',0],['easy','"mix"'],['normal',1],['hard','"mix"']]){r=await p.E(`$('over').hidden=true;diff='${d}';return bot(${s})`);ok(`run ${d}, ${s===0?'left street':s===1?'right street':'switching streets'}`,r.over&&r.next===6&&r.houses>=6&&!r.odd&&r.stuck<9&&r.gnomes===19,r)}
    // Blue gnomes keep a house shut until they are sent home, and a house of a later stop stays shut
    r=await p.E(`$('over').hidden=true;diff='easy';start();for(let i=0;i<30;i++)update();const q=GM.stops[0],far=GM.stops[4],hold=(q,n)=>{for(let i=0;i<n;i++){rnPlace(player,q.x,q.z);player.inv=9;update()}};hold(far,150);const early=far.got;hold(q,60);const foe=npcs.find(c=>c.team&&!c.leaving);rnPlace(foe,q.x+4,q.z);foe.inv=99;hold(q,5);const v0=q.v;for(const c of npcs)if(c.team&&!c.leaving&&c!==foe)rnOut(c);let shut=true;for(let i=0;i<120;i++){rnPlace(foe,q.x+4,q.z);hold(q,1);if(q.got)shut=false}rnOut(foe);hold(q,130);return{early,shut,got:q.got,next:GM.next,hp:GM.hp}`);
    ok('run: send Blue home, then the house opens',!r.early&&r.shut&&r.got&&r.next===1,r);
    // out of hearts: back at the last house with full hearts. A house left out earlier still counts
    r=await p.E(`const a={...GM.back};rnPlace(player,20,-30);player.inv=0;GM.hp=1;const ball={p:player.pts[1].clone(),v:new V(0,0,-14),owner:npcs.find(c=>c.team),judged:new Set()};onHit(player,ball,'body');for(let i=0;i<200&&GM.hp<=0;i++)update();const hp=GM.hp,d=Math.hypot(player.x-a.x,player.z-a.z);const q=GM.stops[1];for(const c of npcs)if(c.team&&!c.leaving)rnOut(c);for(let i=0;i<130;i++){rnPlace(player,q.x,q.z);player.inv=9;update()}return{hp,d,extra:q.got,houses:GM.houses,next:GM.next}`);
    ok('run: hearts run out, back to the last house',r.hp===5&&r.d<2.5,r);ok('run: the other house is a bonus',r.extra&&r.houses===2&&r.next===1,r);
    await p.E(`GM.next=5;for(const c of npcs)if(c.team)rnHide(c);GM.sent={5:99};const q=GM.stops[10];for(let i=0;i<130&&state==='play';i++){rnPlace(player,q.x,q.z);player.inv=9;update()}`);await leave(p,'run')}};
await Promise.all(Object.keys(TESTS).filter(k=>!only||k===only).map(k=>TESTS[k]()));
await b.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
