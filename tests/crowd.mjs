// Bad guys all around from the first second, and everybody misses more, so the games stay as hard as before.
// Run: node tests/crowd.mjs
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async()=>{const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));await p.route(/jsdelivr|fonts\.g/,r=>r.abort());
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);
  // the same dice every time
  await p.E(`window.go=(m,L=4,ch=0,seed=5)=>{let s=seed;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
      ezOff();dadOff();kinOff();LEV=L;CH=ch;mode=m;setMap(modeMap());start();storyOpen=false;$('story').hidden=true;$('menu').hidden=$('pick').hidden=$('over').hidden=true};
    window.far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);window.baddies=()=>npcs.filter(c=>c.team!==player.team&&!c.leaving&&!c.away&&!c.gone);window.sec=(s,f)=>{for(let i=0;i<60*s&&state==='play';i++){player.inv=9;update();if(f)f(i)}}`);return p};
const run=async()=>{const p=await open();
  let r=await p.E(`const o=[];for(let g=0;g<5;g++){go('run',4,0,g);update();const F=baddies();o.push([F.length,F.filter(c=>far(c,player)<45).length,Math.min(...F.map(c=>far(c,player))),F.filter(c=>c.loose&&GM.stops.some(q=>far(c,q)<8)).length])}return o`);
  ok('Cocoa Run: 24 bad guys are out in the first second, all around, and nobody right next to you',r.every(q=>q[0]===24&&q[1]>=9&&q[2]>13&&!q[3]),r);
  r=await p.E(`go('run');const G=GM,q=G.stops.find(q=>q.i===G.next),o={};for(const c of npcs)if(c.team){if(c.loose){c.ai=false;c.mx=c.mz=0}else rnHide(c)}const c=npcs.find(c=>c.loose);rnPlace(c,q.x+3,q.z);rnPlace(player,q.x,q.z);G.sent={0:99,1:99};const h=G.houses,near=far(c,q),l=c.loose;sec(5);return{loose:l,near,got:G.houses-h}`);
  ok('one on the loose next to a porch does not keep you from the cocoa',r.loose&&r.near<8&&r.got===1,r);
  r=await p.E(`go('run');sec(1);const c=npcs.filter(c=>c.loose).sort((a,b)=>far(a,player)-far(b,player))[0],lives=c.lives,out=[];onHit(c,{owner:player,p:c.pts[1].clone(),v:new V(0,0,9),pw:.5},'body');sec(2.5);const home=c.leaving;
    let min=99,most=0;const was=new Map(npcs.map(c=>[c,c.away||c.leaving]));for(const f of npcs.filter(c=>c.loose&&!c.leaving).slice(0,8)){f.lives=0;rnOut(f)}const low=baddies().length;npcs.forEach(c=>was.set(c,c.away||c.leaving));
    sec(12,()=>{for(const c of npcs){const w=c.away||c.leaving;if(c.team&&was.get(c)&&!w)min=Math.min(min,far(c,player));was.set(c,w)}most=Math.max(most,baddies().length)});return{lives,home,low,back:baddies().length,most,min}`);
  ok('one hit sends one on the loose home, and others come out of doors farther up, never more than 24',r.lives===1&&r.home&&r.low<=16&&r.back>=22&&r.most<=24&&r.min>17,r);
  r=await p.E(`go('run',2);sec(1);const n=()=>[...new Set(npcs.filter(c=>c.loose&&!c.leaving).map(c=>c.lives))].join(),a=n();$('pause').click();setLev(10);$('play').click();const b=n(),g=Math.max(...npcs.filter(c=>c.team&&!c.leaving&&!c.loose).map(c=>c.lives));return{a,b,g}`);
  ok('another level in the middle: the ones on the loose still go home after one hit',r.a==='1'&&r.b==='1'&&r.g>1,r);
  r=await p.E(`go('run');for(let i=0;i<5;i++)rnVisit(GM.stops.find(q=>q.i===GM.next));sec(1);const q=GM.stops.find(q=>q.i===5);rnPlace(player,q.x,q.z);npcs.forEach(c=>{if(c.team&&!c.loose)rnHide(c)});GM.sent={4:99,5:99};sec(3);return GM.won?baddies().length:'did not win'`);ok('after the last house everybody goes home',r===0,r);
  r=await p.E(`const o={};for(const[k,id]of[['Mom','ez'],['Dad','dad'],['Sister','sis'],['Brother','bro']]){ezOff();dadOff();kinOff();LEV=0;$('menu').hidden=false;$('over').hidden=$('pick').hidden=true;state='menu';$(id+'Btn').click();sec(1);o[k]=[npcs.filter(c=>c.loose).length,baddies().length]}ezOff();dadOff();kinOff();return o`);
  ok('Mom mode stays calm, Dad and Brother mode are full of bad guys, too, and Sister mode has its own',r.Mom[0]===0&&r.Mom[1]<=14&&['Dad','Brother'].every(k=>r[k][0]>5&&r[k][1]===20)&&r.Sister[0]===0&&r.Sister[1]===12,r);
  r=await p.E(`go('run');for(const c of npcs)if(c.team){rnHide(c);c.loose=false}GM.demo=true;rnLoose(true);return npcs.filter(c=>c.loose).length`);ok('nobody is on the loose in How to play',r===0,r);
  await p.context().close()};
// how often they miss
const miss=async()=>{const p=await open();
  let r=await p.E(`go('run',4);const L=npcs.filter(c=>c.team),me=player;L.forEach((c,i)=>{c.leaving=i>7;c.loose=i<6;plantAt(c,me.x+i-4,me.z+9)});function plantAt(c,x,z){c.x=x;c.z=z}
    const six=missing(L[0],me);L.slice(0,8).forEach(c=>c.loose=false);const none=missing(L[0],me);L.slice(0,8).forEach(c=>c.loose=true);const all=missing(L[0],me);const pal=npcs.find(c=>!c.team),a=missing(pal,L[0]);L[0].loose=false;return{six,none,all,pal:a,goal:missing(pal,L[0])}`);
  ok('they miss as often as there are bad guys on the loose around you, friends only miss the ones on the loose more',Math.abs(r.six-.75)<.01&&r.none===0&&r.all===.92&&r.pal>.5&&r.goal===0,r);
  // the misses really go past, and the others still hit
  r=await p.E(`go('run',4);const o={},f=npcs.find(c=>c.team),real=missing,X=player.x,Z=player.z;for(const[k,m]of[['past',1],['aimed',0]]){missing=()=>m;let hits=0,n=0,near=0;
      for(let t=0;t<220;t++){for(const c of npcs)if(c!==f){c.leaving=c.away=true}f.loose=false;f.leaving=f.away=false;f.lives=9;rnPlace(player,X,Z);rnPlace(f,X,Z+12);f.ammo=3;player.inv=0;balls.length=0;const was=score[1];f.brain.target=player;aiThrow(f,player);const B=balls.slice();n+=B.length;let best=9;
        for(let i=0;i<90&&B.some(b=>!b.dead);i++){player.hideT=0;updBalls();for(const b of B)best=Math.min(best,b.p.distanceTo(player.pts[1]))}hits+=score[1]>was||player.state!=='up';if(best<4)near++}
      o[k]={hits:hits/220,near:near/220,n}}missing=real;return o`).catch(e=>e.message);
  ok('a throw that is meant to miss flies past you, close by',r.past&&r.past.hits<.03&&r.past.near>.9&&r.aimed.hits>.15,r);
  await p.context().close()};
const story=async()=>{const p=await open();
  let r=await p.E(`const o=[];for(let ch=0;ch<3;ch++){go('war',4,ch);const F=()=>npcs.filter(c=>c.team===1),me=chars.filter(c=>c.team===0).length,all=F().length,L=F().filter(c=>c.loose),close=Math.min(...L.map(c=>far(c,player)));let ring=0,n=0,near=0,k=0,atk=0;
      sec(13,i=>{if(i%20)return;k++;near+=F().filter(c=>far(c,player)<30).length;for(const c of F())if(c.loose){n++;if(POSTS.some(q=>inPost(c,q)))ring++}if(ch===0)atk+=F().some(c=>!c.loose&&c.ord&&c.ord.k==='atk')});o.push({me,all,loose:L.length,close,ring:ring/n,near:near/k,atk})}return o`);
  ok('Story: all 24 bad guys are there from the first second, you still start with 5 friends',r.every(q=>q.me===6&&q.all===24&&q.loose===18&&q.close>9),r);
  ok('Story: many of them are close to you',r.every(q=>q.near>5),r);ok('Story: the ones on the loose stay out of the rings',r.every(q=>q.ring<.01),r);
  r=await p.E(`go('war',4,0);const q=POSTS[3];for(const c of npcs){c.ai=false;c.mx=c.mz=0;c.inv=99}const L=npcs.filter(c=>c.loose).slice(0,4);L.forEach((c,i)=>{c.x=q.x+i*.5;c.z=q.z;setPose(c,1)});const v=q.v,own=q.own;sec(4,()=>L.forEach((c,i)=>{c.x=q.x+i*.5;c.z=q.z;c.vx=c.vz=0}));return{moved:Math.abs(q.v-v),own:own===q.own,b:q.b}`);
  ok('Story: and do not count there',r.moved===0&&r.own&&r.b===0,r);await p.context().close()};
const castle=async()=>{const p=await open();
  const r=await p.E(`go('siege',4);const F=()=>npcs.filter(c=>c.team===1),all=F().length,me=chars.filter(c=>c.team===0).length,L=F().filter(c=>c.loose),n0=L.length;const inside=c=>[0,1].some(T=>sgL(T,c.z)<-.6);let inn=0,thr=0,k=0;
    sec(8,()=>{thr+=balls.length});const left=GM.left.join();sgOpen();let near=0,m=0;sec(30,i=>{if(i%20)return;m++;near+=F().filter(c=>far(c,player)<34).length;for(const c of F())if(c.loose){k++;if(inside(c))inn++}});return{all,me,n0,thr,left,inn:inn/k,near:near/m}`);
  ok('Castle siege: all 20 bad guys are there from the start, 14 of them in the valley',r.all===20&&r.me===6&&r.n0===14&&r.left==='40,40',r);ok('Castle siege: nobody throws before the gates open, and the ones on the loose stay out of the castles',r.thr===0&&r.inn<.02,r);
  await p.context().close()};
const zom=async()=>{const p=await open();
  let r=await p.E(`const o=[];for(const[w,L]of[[0,4],[2,4],[4,6],[4,10]]){go('zom',L,0,w+L);sec(1);GM.wave=w;GM.t=0;update();const F=GM.foes,q=GM.queue.length,want=Math.round(ZWAVES[w][0]*zomCrowd())+(w===4?1:0);const near=Math.min(...F.map(f=>far(f,ZSTAND))),me=Math.min(...F.map(f=>far(f,player)));sec(3);const still=F.filter(f=>f.wait>0).length;o.push({w,L,n:F.length,q,want,near,me,still})}return o`);
  ok('Zombies: a whole wave is there at once, 26 at most, and the rest comes in later',r.every(q=>q.n===Math.min(26,q.want)&&q.n+q.q===q.want),r);ok('Zombies: none of them starts near you or the cookies',r.every(q=>q.near>=21&&q.me>=12),r);
  // a wall with a gap at both ends, or with one in the middle: they all start in front of it, never on your side
  r=await p.E(`const o=[];for(let g=0;g<40;g++){go('zom',4,0,g);sec(.2);player.x=0;player.z=8;for(let x=-10;x<=10;x+=2){if(g%2?!x:Math.abs(x)>8)continue;const s={x,z:-13,n:3,hp:0,w:{x,z:-13,hx:1,hz:1,h:3*ZBLOCK,y0:0}};GM.stacks.set(x+',-13',s);walls.push(s.w)}
      wallGrid();GM.dirty=true;sec(.1);GM.t=0;update();const F=GM.foes;if(F.length!==Math.round(ZWAVES[0][0]*zomCrowd())||F.some(f=>f.z>-14))o.push([g,F.length,...F.map(f=>[f.x|0,f.z|0].join())].join(' '))}return o`);
  ok('Zombies: they start in front of your wall, also when it has a gap',!r.length,r);
  // one after the other, about as late as from the gate
  r=await p.E(`go('zom',6);sec(1);GM.wave=1;GM.t=0;update();GM.cook=GM.max=99;player.x=-34;player.z=34;for(const c of npcs)c.ai=false,c.brain.cd=1e9,c.post=[c.x,c.z];const at=new Map();let t=0;GM.foes.forEach(f=>f.t0=0);const all=GM.foes.slice();sec(90,i=>{for(const f of all)if(!at.has(f)&&Math.hypot(f.x-ZSTAND.x,f.z-ZSTAND.z)<4)at.set(f,i/60)});return[...at.values()].sort((a,b)=>a-b)`);
  ok('Zombies: they still reach the cookies one after the other',r.length>=8&&r[0]>12&&r[r.length-1]-r[0]>8,r);
  await p.context().close()};
await Promise.all([run(),miss(),story(),castle(),zom()].map(q=>q.catch(e=>ok('ran to the end',false,e.message))));
await b.close();srv.close();console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
