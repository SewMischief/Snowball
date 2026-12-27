// Dad mode: one massive snowball at a time, one throw takes out a crowd, whole games can be won, and leaving puts everything back.
// Run: node tests/dad.mjs [folder for screenshots]
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.E=x=>eval(x);window.D=()=>{render();draw(scene,cam)};window.requestAnimationFrame=()=>0;`;
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
// an empty stretch of street with you, and Blue gnomes at the given spots ahead of you
const SET=`const go=n=>{for(let i=0;i<n;i++){update();if(state!=='play')break;aimSolve();if(i%3===0)render()}},set=(L,gap=0)=>{start();walls.length=0;wallGrid();for(const c of npcs){if(c.team)rnHide(c);else{rnPlace(c,player.x-40,-100);c.brain.cd=1e9}}GM.tick=1e9;GM.plowT=1e9;rnPlace(player,20,-60);camYaw=player.a=0;player.inv=99;const F=npcs.filter(c=>c.team).slice(0,L.length);F.forEach((c,i)=>{c.leaving=c.away=false;c.at=0;c.lives=2;c.ep++;rnPlace(c,20+L[i][0],-60+L[i][1]);c.inv=0;c.post={x:c.x,z:c.z};c.brain.cd=1e9});return F};`;
const open=async(name,width,height)=>{const c=await br.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:shots?2:1}),p=await c.newPage();p.on('pageerror',e=>ok(name+': no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:120000,polling:100});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),SET+x);
  p.shot=async n=>{if(!shots)return;await p.evaluate(()=>{D();D()});await p.waitForTimeout(400);await p.screenshot({path:`${shots}/${name.replaceAll(' ','-')}-${n}.png`})};return p};
const play=async(name,w,h)=>{const p=await open(name,w,h),press=async q=>{const b=await p.locator(q).boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(60)},is=(n,v,x)=>ok(name+': '+n,v,x);await p.shot('0menu');
  await p.tap('#dadBtn');is('one tap starts it, holding one snowball',await p.E(`return state==='play'&&mode==='run'&&dadOn()&&player.ammo===1&&document.body.classList.contains('dad')`));
  is('the snowball count shows one spot',await p.evaluate(()=>[...document.querySelectorAll('#ammo span')].filter(e=>e.checkVisibility()).length)===1);
  // a crowd, thrown at with a real finger on the Throw button
  await p.E(`window.F=set([[-1.6,12],[0,13],[1.6,12.4],[.8,14.6],[-1,15]]);go(8);render()`);await p.shot('1hold');
  const b=await p.locator('#bThrow').boundingBox(),s=await p.context().newCDPSession(p),at={x:b.x+b.width/2,y:b.y+b.height/2,id:1};await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]});await p.E('go(26)');await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  is('letting go of Throw throws it',await p.E(`return balls.filter(b=>b.big).length===1&&player.ammo===0`));await p.E('go(20)');await p.shot('2fly');
  // Scoop right away: the next one waits for the first to burst
  const one=await p.E(`throwDown();const empty=!holding;let n=0,early=false,hits=0,f=0;while(f++<240){if(player.ammo<1)doScoop();go(1);const o=balls.filter(b=>b.big).length;n=Math.max(n,o);if(o&&player.ammo)early=true;if(f===${32}){window.K=1;break}}return{empty,n,early}`);await p.shot('3hit');
  const two=await p.E(`let n=0,early=false,f=0;while(f++<150){if(player.ammo<1)doScoop();go(1);const o=balls.filter(b=>b.big).length;n=Math.max(n,o);if(o&&player.ammo)early=true}return{n,early,ammo:player.ammo,piles:PILES.length}`);
  is('never two at a time, and Throw waits for Scoop',one.empty&&one.n<=1&&two.n<=1&&!one.early&&!two.early&&two.ammo===1&&!two.piles,[one,two]);
  const got=await p.E(`return[score[0],F.filter(c=>c.leaving).length]`);is('one throw takes out at least 3 of 5, and they go home',got[0]>=3&&got[1]===got[0],got);
  await p.E('doScoop();go(60)');is('no second one while you hold one',await p.E('return player.ammo===1&&!PILES.length'));
  await p.E('player.ammo=0;doScoop();go(24);render()');await p.shot('4scoop');
  await press('#pause');is('pause offers to leave',await p.evaluate(()=>document.getElementById('pickBtn').textContent==='Leave Dad mode'&&!document.getElementById('dadBtn').checkVisibility()));await p.shot('5pause');await press('#pickBtn');
  is('leaving puts the normal game back',await p.E(`return state==='menu'&&!DAD.on&&mode==='run'&&!document.body.classList.contains('dad')&&player.ammo===5`));
  await p.tap('#play');await p.tap('#pickGo');is('and normal snowballs are normal',await p.E(`go(5);fire(false,.3);return player.ammo===4&&!balls.some(b=>b.big)&&maxReach(1)===54`));await p.context().close()};
const rules=async()=>{const p=await open('rules',844,390);await p.tap('#dadBtn');
  let r=await p.E(`const o=[];for(let g=0;g<20;g++){set([[-1.5,12],[0,12.5],[1.5,12],[0,14.5]]);go(6);fire(false,.3);go(130);o.push(score[0])}return o`);ok('20 throws at a crowd of 4: 3 or more on average',r.reduce((a,b)=>a+b)/20>=3,r);
  r=await p.E(`const F=set([[0,12]]);const m=npcs.find(c=>!c.team);rnPlace(m,20.5,-49);m.inv=0;go(2);rnPlace(m,20.5,-49);fire(false,.3);let down=0;for(let i=0;i<100;i++){go(1);if(m.state!=='up')down++}return{down,hit:score[0]}`);ok('your own team stays on its feet',!r.down&&r.hit===1,r);
  r=await p.E(`const F=set([[0,30]]);let y=9,rolled=0;rnPlace(F[0],20,-20);aimDist=12;assist=null;const b=new V(0,0,11);player.ammo=1;throwBall(player,b,false,.3);const z=[];while(balls.some(b=>b.big)){const q=balls.find(b=>b.big);if(q.roll>=0){rolled+=STEP*Math.hypot(q.v.x,q.v.z);y=Math.min(y,q.p.y)}update()}return{rolled,y}`);ok('it lands on the snow and rolls on',r.rolled>5&&r.y>.7,r);
  r=await p.E(`start();const h=WORLDS.blocks.hide[0],F=npcs.find(c=>c.team);rnPlace(F,h.x,h.z+h.hz+.8);F.leaving=F.away=false;F.inv=0;const b={p:new V(h.x,1,h.z-h.hz-.6),v:new V(),owner:player,judged:new Set(),big:true,m:ballObj(1)};dadBoom(b);const far=Math.hypot(F.x-b.p.x,F.z-b.p.z);return{hit:F.state!=='up',far}`);ok('a burst does not reach through a house',!r.hit,r);
  r=await p.E(`set([]);walls.push({x:20,z:-52,hx:2,hz:.45,h:.9,y0:0,stand:true});wallGrid();player.ammo=1;throwBall(player,new V(0,1,9),false,.3);let z=-60;while(balls.some(b=>b.big)){z=balls.find(b=>b.big).p.z;update()}return z`);ok('it hops over a low snow wall',r>-50,r);await p.context().close()};
// a computer plays: walks to the next house, scoops, and throws at whoever is close
const game=async(d,side)=>{const p=await open('game '+d,844,390);await p.tap('#dadBtn');
  const r=await p.E(`diff='${d}';$('over').hidden=true;start();let n=0,odd=0,two=0,still=0,back=0,th=0,multi=0,out=0;const cnt=new Set();while(state==='play'&&n++<60*400){const G=GM;if(G.won){joy.dx=joy.dy=0;update();continue}const L=G.stops.filter(q=>q.i===G.next),q=L[L.length>1?${side}:0],w=rnRoute(player,q),dx=w.x-player.x,dz=w.z-player.z,l=Math.hypot(dx,dz)||1,there=Math.hypot(q.x-player.x,q.z-player.z)<1.2,h=G.hp;
    let f=null,e0=16;for(const c of npcs)if(c.team&&!c.leaving&&c.state==='up'){const e=Math.hypot(c.x-player.x,c.z-player.z);if(e<e0&&!blocked2D(player.x,player.z,c.x,c.z,player.y,c.y)){e0=e;f=c}}
    camYaw=f?Math.atan2(f.x-player.x,f.z-player.z):Math.atan2(dx,dz);if(player.ammo<1)doScoop();else if(f&&player.state==='up'&&player.scoopT<=0){assist=f;aimDist=clamp(e0,6,42);fire(false,.3);th++}
    const mx=there?0:dx/l,mz=there?0:dz/l;joy.dx=-Math.cos(camYaw)*mx+Math.sin(camYaw)*mz;joy.dy=-(Math.sin(camYaw)*mx+Math.cos(camYaw)*mz);if(player.state==='up'&&!there&&player.mv<1.5&&player.scoopT<=0){if(++still>15&&player.gr){doJump();still=0}}else still=0;
    const B=balls.filter(b=>b.big);update();if(n%10===0)render();if(B.length>1||player.ammo>1)two++;for(const b of B)if(b.dead&&!cnt.has(b)){cnt.add(b);if(b.n>1)multi++;if(b.n)out++}if(G.hp>h)back++;for(const c of chars)if(!isFinite(c.x+c.y+c.z))odd++}
    joy.dx=joy.dy=0;return{over:state==='over',houses:GM.houses,s:Math.round(n/60),odd,two,back,th,hit:out,multi,pts:score[0],best:+loadBest('sbDad'),run:loadBest('sbRun')}`);
  if(process.env.SHOW&&!r.over)console.log(await p.E(`return JSON.stringify({p:[player.x,player.z,player.y,player.state,player.ammo,player.scoopT,player.mv],n:GM.next,q:GM.stops.filter(q=>q.i===GM.next).map(q=>[q.x,q.z,q.foe]),b:balls.filter(b=>b.big).length,f:npcs.filter(c=>c.team&&!c.away).map(c=>[c.x|0,c.z|0,c.state,c.at,c.leaving,c.brain.awe])})`));if(process.env.SHOW)console.log(d,side,JSON.stringify(r));ok(`a whole game, ${d}: won, one at a time, crowds go down together`,r.over&&r.houses>=6&&!r.odd&&!r.two&&r.multi>=3&&r.best>0&&!r.run,r);await p.context().close()};
await Promise.all([play('iPad',1180,820),play('iPhone',844,390),play('iPhone tall',390,844),rules(),game('easy',0),game('normal',1),game('hard',0)].map(q=>q.catch(e=>ok('ran to the end',false,e.message))));
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
