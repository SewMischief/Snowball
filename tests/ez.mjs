// Mom mode: Cocoa Run with the normal joystick and buttons, but it aims by itself and is easier. Nothing of it stays behind in the other games.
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
  const press=async q=>{await p.locator(q).waitFor();await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.animationName==='pop').map(a=>a.finished.catch(()=>{})))); /* a card still popping in would be measured in the wrong spot */const l=await p.locator(q).elementHandle();await l.waitForElementState('stable');const b=await p.locator(q).boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(60)},opts=await E('JSON.stringify(OPT)');
  await E(`mode='ctf';selMap='yard';LEV=8;0`);await press('#ezBtn');is('one tap starts it',await E(`state==='play'&&ez&&mode==='run'&&!lvOn()`));await run(90);await shot('play');
  is('the normal buttons are there, without Jump (flick the stick)',await p.evaluate(()=>['stick','bThrow','bScoop','pause','ammo'].every(i=>document.getElementById(i).checkVisibility())&&!document.getElementById('bJump').checkVisibility()));
  // the stick walks, and the view turns along
  const y0=await E('camYaw'),z0=await E('[player.x,player.z]'),st=await p.locator('#stick').boundingBox(),s=await c.newCDPSession(p),at=[st.x+st.width/2,st.y+st.height/2];
  await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:at[0],y:at[1],id:1}]});await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:at[0]+st.width*.4,y:at[1]-st.width*.3,id:1}]});await run(60);
  is('the stick walks, and the view turns with you',await E(`Math.hypot(player.x-(${z0[0]}),player.z-(${z0[1]}))>3&&Math.abs(angD(${y0},camYaw))>.3`),[z0,await E('[player.x,player.z,camYaw]')]);
  await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await run(5);
  // auto aim: a real tap on Throw, with a Blue gnome strolling on any side of you
  await E(`window.MISS=EZ.miss;EZ.miss=[[99,0]];balls=[];rnPlace(player,0,-113);player.inv=1e9;player.mx=player.mz=0;npcs.forEach(c=>rnHide(c));GM.comeT=1e9;0`);
  const aim=[];for(const[x,z]of[[0,-103],[7,-108],[-7,-108],[8,-114],[0,-94],[-5,-99]]){const w=await E(`(()=>{const c=npcs.find(c=>c.team);c.leaving=c.away=false;c.lives=99;rnPlace(c,${x},${z});c.inv=0;camYaw=0;balls=[];player.ammo=5;score[0]=0;return blocked2D(player.x,player.z,c.x,c.z,0,0)})()`);await run(12);await press('#bThrow');await run(130);if(!w)aim.push([x,z,await E('score[0]')]);await E('npcs.forEach(c=>{if(c.team)rnHide(c)});0')}
  is('one tap on Throw hits, wherever they are',aim.length>3&&aim.filter(a=>a[2]).length>=aim.length-1,aim);
  // close always hits, from the middle about 1 in 5 goes just past them, and from far away 2 in 5
  const rate=await E(`(()=>{EZ.miss=window.MISS;const o=[],keep=rnGuards,c=npcs.find(c=>c.team);rnGuards=()=>{};for(const d of[3,7,12,21]){let h=0;const N=250;for(let k=0;k<N;k++){rnPlace(player,-20,-10);balls=[];c.leaving=c.away=false;c.lives=99;rnPlace(c,-20,-10+d);c.inv=0;player.ammo=5;assist=c;fire(false,0);for(let i=0;i<130;i++){updBalls();if(c.state!=='up'){h++;break}}}o.push(1-h/N)}rnHide(c);rnGuards=keep;balls=[];return o})()`);
  is('close throws always hit, middle ones miss 1 in 5, and far ones 2 in 5',!rate[0]&&!rate[1]&&rate[2]>.1&&rate[2]<.31&&rate[3]>.28&&rate[3]<.52,rate);
  await E('player.ammo=0;0');await run(300);is('snow refills by itself',await E('player.ammo')===5);
  // whole games (a throw at somebody who already has a ball coming does not count) by somebody who only follows the arrow and taps Throw, in Mom mode and in the normal easy game
  const play=e=>E(`(()=>{const o=[];BESTS={};localStorage.removeItem('sbBest');for(let g=0;g<3;g++){start(${e});let n=0,th=0,down=0,was='up',life=0,h=0;while(state==='play'&&n<60*600){const q=GM.stops.find(q=>q.i===GM.next&&Math.hypot(q.x-player.x,q.z-player.z)<3),a=angD(camYaw,q?Math.atan2(q.x-player.x,q.z-player.z):GM.arrow.rotation.y),foe=GM.won||q&&Math.hypot(q.x-player.x,q.z-player.z)<1.5;if(${!e})camYaw+=clamp(a,-1,1)*STEP;joy.dx=foe?0:-Math.sin(a);joy.dy=foe?0:-Math.cos(a);
    if(n%60===0){if(assist&&player.ammo>0&&player.state==='up'&&!balls.some(b=>b.owner===player&&b.tgt===assist))th++;throwDown()}if(n%60===4)throwUp();if(${!e}&&player.ammo<1&&n%30===10)doScoop();h=GM.hp;update();aimSolve();if(h<=0&&GM.hp>0)life++;if(n%3===0)render();if(was==='up'&&player.state==='down')down++;was=player.state;n++}
    o.push({s:Math.round(n/60),th,hits:score[0],down,life,over:state==='over',houses:GM.houses})}joy.dx=joy.dy=0;return o})()`);
  const L=await play(true);const best=await E(`localStorage.sbBest||''`);await shot('win');
  if(name==='iPad'){const N=await play(false),sum=(L,k)=>L.reduce((a,g)=>a+g[k],0);if(process.env.SHOW)console.log('normal',JSON.stringify(N));is('hardly ever knocked down, and hits more than in the normal game',sum(L,'down')<=3&&sum(L,'hits')>sum(N,'hits'),[L,N]);await E(`mode='ctf';LEV=8;0`);await E(`state='menu';$('over').hidden=true;$('menu').hidden=false;0`);await press('#ezBtn');await E(`soloOver(true,'a','b');0`)}
  if(process.env.SHOW)console.log(name,JSON.stringify(L));is('following the arrow and tapping Throw wins',L.every(g=>g.over&&g.houses>=6),L);is('most throws hit',L.reduce((a,g)=>a+g.hits,0)/L.reduce((a,g)=>a+g.th,0)>.5,L);is('best time stays yours',!best,best);
  await press('#again');is('Play again stays in Mom mode',await E(`state==='play'&&ez&&score[0]===0`));
  const sp=await E(`(()=>{const a=playTime;acc=0;let t=last;for(let i=0;i<120;i++)F(t+=1000/60);last=performance.now();return(playTime-a)/2/GSPD[OPT.speed]})()`);is('a bit slower',Math.abs(sp-.85)<.03,sp);
  // out again: your own game, difficulty, and settings are back
  await press('#pause');await run(1);await shot('pause');await press('#pickBtn');is('New game shows your own pick',await E(`PICK.mode==='ctf'&&PICK.LEV===8`));await press('#pickBack');await press('#play');is('and back again is still Mom mode',await E(`state==='play'&&ez`));
  await press('#pause');await press('#pickBtn');await press('#pickGo');await run(30);is('a normal game after it is normal',await E(`state==='play'&&!ez&&mode==='ctf'&&LEV===8&&throwWobble(0)>0&&!document.body.classList.contains('ez')`)&&await E('JSON.stringify(OPT)')===opts);
  await press('#pause');await press('#ezBtn');await E(`soloOver(true,'a','b');0`);await press('#toMenu');is('Cocoa break puts it all back',await E(`state==='menu'&&!ez&&mode==='ctf'&&LEV===8&&curMap==='yard'`));
  await c.close()}));
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
