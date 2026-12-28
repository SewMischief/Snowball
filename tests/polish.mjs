// Bugs found on 12-28 (v72): frozen or lost Play together games, things left over from the last game, cards off the screen, and more.
// Run: node tests/polish.mjs [another index.html]   (about 15 seconds)
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
const page0=fs.readFileSync(process.argv[2]||root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;window.DRAWN=0;renderer.render=()=>{DRAWN++};').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/g,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*'/,"'./camera-controls.module.min.js'");
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async(o={})=>{const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,...o.ctx}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));if(o.init)await p.addInitScript(o.init);
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:o.wait||60000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);return p};
const go=(m,x='')=>`$('menu').hidden=true;mode='${m}';${x}setMap(modeMap());start();`;
// a stand-in for the link between two devices: every message is kept
const wire=`window.OUT=[];NET.room={j:(m,to)=>OUT.push([m,to]),s(){},i(){},leave(){}};`,friend=wire+`NET.role=2;NET.code=[1,2,3,4];netGot({k:'host',v:NET_V,pic:'🐻'},'h');netGot({k:'yes',tok:'t',pic:'🐧',n:''},'h');`;
const match=`netGot({k:'start',tc:[0,1,2,6],mode:'fight',map:'yard',hill:'park',eve:false,diff:'easy',sp:1,t:60,pk:[],piles:[]},'h');`;
const T={
  async friends(){const p=await open();let r=await p.E(`${friend}${match}$('menu').hidden=true;$('crew').hidden=false;crewView('crJoin');$('crBack').click();return{on:NET.on,role:NET.role}`);ok('friend: Back on the card keeps you in the match',r.on&&r.role===2,r);
    r=await p.E(`$('crRedo').click();return{role:NET.role,state}`);ok('friend: leaving on purpose goes back to the menu',!r.role&&r.state==='menu',r);
    r=await p.E(`${wire}NET.role=2;NET.code=[1,2,3,4];NET.cand='h';$('menu').hidden=true;$('crew').hidden=false;crewView('crWait');netGot({k:'no'},'h');return $('crMsg')?$('crMsg').checkVisibility():[...$('crew').querySelectorAll('*')].some(e=>!e.children.length&&e.checkVisibility()&&/full or closed/.test(e.textContent))`);ok('friend: turned away, and told why',r,r)},
  async host(){const p=await open(),r=await p.E(`${wire}NET.role=1;NET.code=[1,2,3,4];netGot({k:'knock',v:NET_V,pic:'🦊',look:lookPack(),n:'',tok:null},'a');netAdmit('a');${go('fight')}const c=chars.find(c=>c.peer),had=!!c;netLeave();return{had,ai:c&&c.ai,npc:npcs.includes(c),me:npcs.includes(player)}`);
    ok("host: closing the game gives a friend's gnome to the computer",r.had&&r.ai&&r.npc&&!r.me,r)},
  async leftovers(){const p=await open();let r=await p.E(`${go('fight',"selMap='yard';")}for(let i=0;i<30;i++)update();holding=true;charge=1;bT.classList.add('full');footprint(player);noSnow.t=doScoop.t=50;matchT=.01;update();const end=[state,holding,bT.classList.contains('full')];start();return{end,feet:fps.filter(m=>m.visible).length,t:[noSnow.t,doScoop.t]}`);
    ok('the Throw button is let go when a game ends',r.end.join()==='over,false,false',r);ok('a new game has no old footprints',!r.feet,r);ok('and its "no snow" words can show',r.t.join()==='0,0',r);
    r=await p.E(`${go('fight',"selMap='yard';")}floatText(new V(0,2,0),'hi');const f=fts[fts.length-1],a=f.life;camDt=.05;updFloat();const x=a-f.life;camDt=.01;updFloat();return[x,a-x-f.life]`);ok('floating words go by time, not by drawings',Math.abs(r[0]-.05)<1e-6&&Math.abs(r[1]-.01)<1e-6,r);
    r=await p.E(`player.gh=player.y=2;player.walkAmt=0;player.crouch=0;const L=pose(player).map(q=>q.y-2);player.y=player.gh=0;return L[8]`);ok('a gnome on a wall stands, not jumps',r<.12,r)},
  async over(){const p=await open(),r=await p.E(`${go('fight',"selMap='yard';")}for(let i=0;i<30;i++)update();lbFling(npcs[0],3,5,0);teamScore=[9,1,1,1];matchT=.01;update();const y=player.y;let up=0;for(let i=0;i<240;i++){update();if(player.y>y+.2)up++}return{state,up,down:chars.filter(c=>c.state!=='up').length,odd:chars.some(c=>!isFinite(c.x+c.y+c.z))}`);
    ok('the winners hop at the end, and everybody gets up',r.state==='over'&&r.up>0&&!r.down&&!r.odd,r);
    const v=await p.evaluate(()=>{const s=getComputedStyle(document.querySelector('#over .card'));return s.animationDelay});ok('the end card waits a moment',/1\.2s/.test(v),v)},
  async cards(){const p=await open({ctx:{viewport:{width:1180,height:820}},init:()=>{localStorage.sbPanels=JSON.stringify({over:{x:520,y:-390}})}});await p.setViewportSize({width:390,height:844});await p.E(`$('menu').hidden=true;$('over').hidden=false`);await p.waitForTimeout(150);
    const r=await p.evaluate(()=>{const c=document.querySelector("#over .card").getBoundingClientRect();return[c.left,c.right,c.top,innerWidth]});ok('a dragged card stays on the screen after a turn',r[0]<r[3]-20&&r[1]>20&&r[2]>-20,r)},
  async storage(){let p;try{p=await open({wait:15000,init:()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})}})}catch(e){}ok('the game opens when saving is blocked',!!p)},
  async away(){const p=await open(),hide=`Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;`;
    let r=await p.E(`${go('fight')}for(let i=0;i<20;i++)update();${hide}return{state,menu:!$('menu').hidden}`);ok('leaving the app pauses the game',r.state==='paused'&&r.menu,r);
    r=await p.E(`const n=()=>{const a=DRAWN,t=playTime;for(let i=1;i<=60;i++)frame(last+1000/60);return[DRAWN-a,playTime-t]};n();const a=n();$('play').click();n();return[a,n()]`);ok('a pause draws half as often',r[0][0]>=28&&r[0][0]<=32&&r[0][1]===0,r);ok('and play draws every time',r[1][0]===60&&Math.abs(r[1][1]-1)<.25,r)},
  async plows(){const p=await open(),r=await p.E(`${go('street')}const a=mkPlow(0,1).g.children[0].geometry,b=mkPlow(0,1).g.children[0].geometry;return a===b`);ok('snow plows share one model',r)},
};
await Promise.all(Object.entries(T).map(async([n,f])=>{try{await f()}catch(e){ok(n,false,e.message.slice(0,300))}}));
await b.close();srv.close();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
