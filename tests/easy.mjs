// The easy start: every game opens very easy on Easy and gets harder as you do well. Also: hopping off a trampoline.
// Run: node tests/easy.mjs
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*',/,'');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const p=await(await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})).newPage();p.on('pageerror',e=>ok('no page error',false,e.message));
const load=async()=>{await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000})},E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);
await load();
const go=(m,d=0)=>`mode='${m}';LEV=${d};setMap(modeMap());start();$('story').hidden=true;storyOpen=false;`,foe=`const f=npcs.find(c=>c.team!==player.team);`;
const HIT=`const hit=(by,c)=>{c.inv=0;c.state='up';c.lives=9;onHit(c,{owner:by,p:c.pts[1].clone(),v:new V(0,0,9),judged:new Set(),pw:0},'body')};`;

// every game: very easy at first, the normal Easy at the top, and Normal and Hard are left alone
for(const m of['fight','ctf','koth','street','war','siege','run','globe','table','moon']){
  const r=await E(`LVS={};${go(m)}${foe}const a=[lv,aiD(f)],top=(lv=1,aiD(f));lv=0;const mate=npcs.find(c=>c.team===player.team),m0=mate&&aiD(mate).cd,m1=(lv=1,mate&&aiD(mate).cd);lv=0;LEV=6;const n0=JSON.stringify(aiD(f));lv=1;return{a,top,plain:JSON.stringify(aiD0(f))===n0&&JSON.stringify(aiD(f))===n0,same:m0===m1}`);
  ok(m+' opens easier than Easy',r.a[0]===0&&r.a[1].dodge===0&&(['war','siege'].includes(m)?r.a[1].cd===r.top.cd:r.a[1].cd>r.top.cd*1.9),r);ok(m+': Normal and your friends stay the same',r.plain&&r.same,r)}
let r=await E(`const o=[];for(const v of[0,1]){LVS={run:v};${go('run')}o.push(npcs.filter(c=>c.team&&!c.leaving&&!c.loose).length)}return o`);ok('Cocoa Run starts with fewer gnomes at the houses',r[0]<r[1]&&r[0]>=4,r);
r=await E(`const o=[];for(const v of[0,1]){LVS={zom:v,yeti:v,sling:v,bowl:v};${go('zom')}zomWave();const z=GM.queue.length+GM.foes.length;${go('yeti')}const y=GM.max;${go('sling')}const s=GM.left;${go('bowl')}o.push([z,y,s,GM.bumps.length])}return o`);
ok('fewer snowmen after the cookies, a weaker Yeti, more slingshot turns, fewer rocks',r[0][0]<r[1][0]&&r[0][1]<r[1][1]&&r[0][2]>r[1][2]&&r[0][3]<r[1][3],r);

// it climbs in small steps, drops a little when you get hit, never leaves 0 to 1, and is kept for each game
r=await E(`LVS={};${HIT}${go('fight')}${foe}hit(player,f);const a=lv;hit(player,f);const b=lv;hit(f,player);const c=lv;hit(f,player);hit(f,player);const d=lv;for(let i=0;i<80;i++)hit(player,f);return[a,b,c,d,lv]`);ok('small steps up, a little down, and it stops at both ends',r[0]===.02&&r[1]===.04&&r[2]<r[1]&&r[3]===0&&r[4]===1,r);
await load();r=await E(`${go('fight')}const a=lv;${go('koth')}return[a,lv]`);ok('it is still there after closing the game, and every game has its own',r[0]===1&&r[1]===0,r);
r=await E(`LVS={};${HIT}const o=[];for(const[m,d]of[['fight',6],['practice',0]]){${go('XX').replace("'XX'",'m').replace('LEV=0','LEV=d')}${foe}hit(player,f);o.push(lvOn(),Object.keys(LVS).length)}$('toMenu').click();$('ezBtn').click();o.push(lvOn(),by(1,2,2,2,2));$('toMenu').click();return o`);ok('off on Normal, in Practice, and in Mom mode',!r[0]&&!r[1]&&!r[2]&&!r[3]&&!r[4]&&r[5]===2,r);
r=await E(`localStorage.sbLv='oops';return 1`);await load();ok('a broken save starts over',await E(`${go('fight')}return lv===0`));

// trampolines: push the stick and you are off, let go (or only rest your thumb on it) and you keep bouncing
const ride=x=>E(`const o=[];for(const m of['run','fight']){${go('run').replace("'run'",'m')}npcs.length=0;chars=[player];if(m==='run')rnGuards=()=>{};for(const t of tramps.slice(0,5)){Object.assign(player,{x:t.x,z:t.z,y:t.h+1,vx:0,vz:0,vy:0,gr:false,state:'up',jumpDir:null,boing:null,stT:0});camYaw=0;let n=0,at=0;joy.dx=joy.dy=0;while(n++<480){player.inv=9;player.idle=0;const push=${x};joy.dy=push;if(!at&&push===-1)at=n;update();if(Math.hypot(player.x-t.x,player.z-t.z)>t.r)break}o.push([n,at])}}joy.dy=0;return o`);
r=await ride('0');ok('let go: you keep bouncing',r.every(q=>q[0]>=480),r);
r=await ride('.35*Math.sin(n/9)');ok('a resting thumb: you keep bouncing',r.every(q=>q[0]>=480),r);
r=await ride('n>200?-1:0');ok('push the stick: you are off within a second',r.every(q=>q[0]-q[1]<60),r);
// every game that has them: from any side, a short push gets you off, and running straight at one never stops you
for(const[n,x]of[['Mom mode','setMap(modeMap());start(true)'],['Dad mode',"setMap(modeMap());start('dad')"],['Sister mode',"setMap(modeMap());start('sis')"],['Brother mode',"setMap(modeMap());start('bro')"],['Cocoa Run','setMap(modeMap());start()'],...[['fight','yard'],['ctf','yard'],['fight','park'],['koth','park'],['koth','pond'],['fight','market'],['fight','castle'],['fight','train']].map(([m,l])=>[m+' '+l,`mode='${m}';selMap=selHill='${l}';setMap(modeMap());start()`])]){
  r=await E(`mode='run';LEV=0;$('over').hidden=true;${x};const keep=rnGuards;rnGuards=()=>{};npcs.length=0;chars=[player];let off=0,thru=0,N=0,M=0;
  for(const t of tramps.slice(0,8))for(let k=0;k<8;k++){const a=k*Math.PI/4,put=(x,z,y,gr)=>{Object.assign(player,{x,z,y,vx:0,vz:0,vy:0,gr,state:'up',scoopT:0,jumpDir:null,boing:null,hop:null,stT:0,slideT:0});camYaw=a;joy.dx=joy.dy=0;state='play';playTime=20},go=()=>{player.inv=9;player.idle=0;state='play';if(GM)GM.hp=5;update()};
    put(t.x,t.z,t.h+1,false);for(let i=0;i<100;i++)go();for(let i=0;i<60;i++){joy.dy=i<18?-1:0;go()}N++;if(Math.hypot(player.x-t.x,player.z-t.z)>t.r)off++;
    const X=t.x-Math.sin(a)*4,Z=t.z-Math.cos(a)*4,s={x:X,z:Z,y:0};if(groundAt(X,Z,3)>.1||(pushOut(s,.5),Math.hypot(s.x-X,s.z-Z)>.05))continue;
    put(X,Z,0,true);joy.dy=-1;M++;for(let i=0;i<180;i++){go();if((player.x-t.x)*Math.sin(a)+(player.z-t.z)*Math.cos(a)>t.r){thru++;break}}}
  joy.dy=0;rnGuards=keep;return[curMap,N,off,M,thru]`);ok(n+': no way to get stuck on a trampoline',r[1]>7&&r[2]===r[1]&&r[3]>2&&r[4]===r[3],r)}
await b.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
