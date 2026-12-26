// Mom mode with real touches: one tap starts it, tapping a gnome throws, tapping the snow or the arrow walks, Throw always has a target, and you can't lose.
// Run: node tests/ez.mjs [folder for screenshots]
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
await Promise.all([['iPad',1180,820],['iPhone',844,390],['iPhone tall',390,844],['iPad own settings',820,1180,{v:4,hand:1,size:2,layout:1,aimTilt:2,text:1,zoom:0,speed:2,power:1}]].map(async([name,width,height,saved])=>{
  const c=await br.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:shots?2:1}),p=await c.newPage(),is=(n,v,x)=>ok(name+': '+n,v,x),E=x=>p.evaluate(x=>window.E(x),x),run=n=>p.evaluate(n=>window.R(n),n);
  p.on('pageerror',e=>is('no page error',false,e.message));if(saved)await p.addInitScript(s=>{localStorage.sbOpts=s},JSON.stringify(saved));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:120000,polling:100});
  const shot=async n=>{if(!shots)return;await p.evaluate(()=>D());await p.waitForTimeout(450);await p.screenshot({path:`${shots}/${name.replaceAll(' ','-')}-${n}.png`})};
  const tap=(x,y)=>p.touchscreen.tap(x,y),at=c=>E(`(()=>{const c=${c},q=new V(c.x,(c.y||0)+(c.kid?.9:0),c.z).project(cam);return[(q.x+1)/2*innerWidth,(1-q.y)/2*innerHeight]})()`);
  const press=async q=>{const b=await p.locator(q).boundingBox();await tap(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(60)};
  await run(1);await shot('menu');is('Mom mode fits on the first screen',await p.evaluate(()=>{const b=document.getElementById('ezBtn').getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight&&b.width>150}));
  const opts=await E('JSON.stringify(OPT)');
  await press('#ezBtn');is('one tap starts the game',await E(`state==='play'&&mode==='ez'&&curMap==='blocks'`));await run(90);
  const seen=await p.evaluate(()=>[...document.querySelectorAll('#hud button,#hud .btn,#stick,#ammo')].filter(e=>e.checkVisibility()).map(e=>e.id).join());is('only Throw and Pause show',seen==='pause,bThrow',seen);
  const fit=await p.evaluate(()=>{const R=i=>document.getElementById(i).getBoundingClientRect(),a=['tip','goal','bThrow','pause'].map(R);return{a:a.map(b=>[b.left,b.top,b.right,b.bottom].map(Math.round)),ok:a.every((b,i)=>b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&a.every((q,j)=>i===j||b.right<=q.left||b.left>=q.right||b.bottom<=q.top||b.top>=q.bottom))}});is('nothing overlaps or hangs off the screen',fit.ok,fit.a);
  const on=await E('npcs.filter(c=>{const q=new V(c.x,.9,c.z).project(cam);return Math.abs(q.x)<.95&&Math.abs(q.y)<.95}).length');is('at least 2 of the 4 gnomes are in view',on>=2,on);await shot('play');
  // tap a gnome. Sloppy: 25 px off
  await E('npcs.forEach(c=>{c.wind=0});GM.cd=1e9;balls=[];0');const i=await E('npcs.indexOf(assist)');let q=await at(`npcs[${i}]`);await tap(q[0]+25,q[1]);is('a tap near a gnome throws and does not walk',await E('balls.length===1&&balls[0].owner===player&&!GM.go'),await E('[balls.length,GM.go]'));
  await run(15);await shot('throw');await run(150);is('and it hits',await E('score[0]')===1,await E('score[0]'));
  await tap(q[0],q[1]);is('snowballs never run out',await E('player.ammo')===5);
  // tap the snow
  await E('GM.wait=0;balls=[];npcs.forEach((c,i)=>{c.x=player.x-6+i*4;c.z=player.z+16;c.brain.goal={x:c.x,z:c.z};c.brain.t=99});0');await run(60);
  const go=await E(`(()=>{const at=(x,y,z)=>{const q=new V(x,y,z).project(cam);return[(q.x+1)/2*innerWidth,(1-q.y)/2*innerHeight]};for(const[a,b]of[[-3,-1],[3,-1],[-2.5,2],[2.5,2],[-2,-2]]){const x=player.x+a,z=player.z+b,o={x,z,y:0},s=at(x,0,z),A=GM.arrow.position;pushOut(o,.8);if(Math.hypot(o.x-x,o.z-z)<.01&&s[0]>30&&s[0]<innerWidth-30&&Math.hypot(s[0]-at(A.x,A.y,A.z)[0],s[1]-at(A.x,A.y,A.z)[1])>70)return[x,z]}return[player.x,player.z-2]})()`);q=await at(`{x:${go[0]},z:${go[1]}}`);await tap(...q);is('a tap on the snow walks and does not throw',await E('!!GM.go&&!balls.length'));await run(10);await shot('walk');await run(150);
  const off=await E(`Math.hypot(player.x-(${go[0]}),player.z-(${go[1]}))`);is('you get there and stop',off<.8&&await E('!GM.go&&Math.hypot(player.vx,player.vz)<.3'),off);
  // the arrow walks to the next house all by itself, and so does a tap on the light over it
  await run(60);q=await at('({x:GM.arrow.position.x,z:GM.arrow.position.z})');await tap(...q);is('a tap on the arrow heads for the next house',await E('!!GM.go&&GM.stops.some(q=>q.i===0&&q.x===GM.go.x)&&!balls.some(b=>b.owner===player)'),await E('GM.go'));await run(120);await shot('street');
  // on foot from everywhere to everywhere: every house, from both streets, and across the yards
  const lost=await E(`(()=>{const o=[],S=GM.stops,P=[[0,-113],...S.map(q=>[q.x,q.z])];for(const[x,z]of P)for(const q of S){if(Math.abs(q.z-z)>60||Math.hypot(q.x-x,q.z-z)<3)continue;Object.assign(player,{state:'up',inv:99});rnPlace(player,x,z);GM.go={x:q.x,z:q.z};GM.slow=GM.sideT=0;GM.jam=null;let n=0;while(GM.go&&n++<3600){playerInput();updChar(player)}if(Math.hypot(player.x-q.x,player.z-q.z)>1)o.push([x,z,q.x,q.z,+player.x.toFixed(1),+player.z.toFixed(1),n])}return o})()`);if(process.env.SHOW)console.log('way ms',await E(`(()=>{const t=performance.now();for(let i=0;i<50;i++)ezWay({x:20,z:-100+i*4});return(performance.now()-t)/50})()`));is('you can walk between all the houses',!lost.length,lost);
  // the settings somebody saved stay out of it, and stay saved
  const yaw=await E('camYaw');await E('TILT.yaw=40;tiltStep();0');is('tilting does nothing',await E('camYaw')===yaw);
  // a snowman in the way: a high throw goes over
  const over=await E(`(()=>{let n=0;const s=score[0];walls.push({x:0,z:-107,hx:1,hz:1,h:2.8,y0:0,stand:false});wallGrid();for(const z of[-104,-101,-99,-97]){balls=[];score[0]=0;rnPlace(player,0,-113);player.inv=99;npcs.forEach((c,i)=>{rnPlace(c,i?i*3:0,i?-60:z);c.inv=0;c.brain.goal={x:c.x,z:c.z};c.brain.t=99});GM.wait=0;if(!ezHid(npcs[0]))return'free';ezThrow(npcs[0]);for(let i=0;i<150;i++)updChar(npcs[0]),updBalls();n+=score[0]>0}score[0]=s;walls.pop();wallGrid();return n})()`);is('a throw goes over a snowman',over===4,over);
  await press('#pause');await run(1);await shot('pause');is('pause works',await E(`state==='paused'`));const btns=await p.evaluate(()=>[...document.querySelectorAll('#menu button')].filter(e=>e.checkVisibility()).map(e=>e.id).join());is('pause offers only Back and Leave',btns==='play,pickBtn',btns);
  await press('#play');is('and back again',await E(`state==='play'`));
  // whole games: tap the arrow whenever you stand still, and Throw every 3 seconds
  const L=await E(`(()=>{const o=[];for(let g=0;g<3;g++){start();let n=0,th=0,down=0,was='up',hidden=0;while(state==='play'&&n<60*600){if(n%126===60){aimSolve();if(assist&&player.state==='up')th++;throwDown()}if(n%60===0&&!GM.go&&GM.next<6){const t=ezNext();GM.go={x:t.x,z:t.z};GM.slow=0}update();aimSolve();if(n%3===0)render();if(was==='up'&&player.state==='down')down++;was=player.state;n++;if(state==='play'&&!npcs.some(c=>{const q=new V(c.x,.9,c.z).project(cam);return Math.abs(q.x)<1&&Math.abs(q.y)<1&&!ezHouse(c)}))hidden++}
    o.push({s:Math.round(n/60/EZ.speed),th,hits:score[0],down,hidden:+(hidden/n).toFixed(2),over:state==='over',houses:GM.houses})}return o})()`);
  if(process.env.SHOW)console.log(name,JSON.stringify(L));
  is('every game ends with a win at six houses, most throws hit',L.every(g=>g.over&&g.houses===6)&&L.reduce((a,g)=>a+g.hits,0)/L.reduce((a,g)=>a+g.th,0)>.6,L);
  is('you get knocked over now and then, never all the time',L.every(g=>g.down*8<=g.s),L);is('somebody to throw at is mostly in view',L.every(g=>g.hidden<.3),L);
  await shot('win');is('the end card',await p.evaluate(()=>document.getElementById('res').textContent+'|'+document.getElementById('again').textContent)==='You did it!|Play again');
  await press('#again');is('Play again starts over',await E(`state==='play'&&mode==='ez'&&score[0]===0`));
  // a lost finger lets go
  await run(30);const s=await c.newCDPSession(p);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:width*.3,y:height*.85,id:1}]});is('a finger on the snow is held',await E('GM.pid!==null'));await E('letGo(GM.pid);0');is('and can be let go',await E('GM.pid===null'));await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  // the real clock
  const sp=await E(`(()=>{const a=playTime;acc=0;let t=last;for(let i=0;i<120;i++)F(t+=1000/60);last=performance.now();return(playTime-a)/2})()`);is('it runs at 70% speed',Math.abs(sp-.7)<.03,sp);
  await press('#pause');await press('#pickBtn');is('leaving puts the normal game back',await E(`state==='menu'&&mode==='run'&&!document.body.classList.contains('ez')`)&&await E('JSON.stringify(OPT)')===opts,await E('[state,mode,curMap]'));
  await press('#play');await press('#pickGo');await run(30);is('and a normal game works',await E(`state==='play'&&mode==='run'&&npcs.length===19&&$('stick').offsetWidth>0`));
  await c.close()}));
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
