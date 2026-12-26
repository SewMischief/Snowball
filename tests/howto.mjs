// How to play check: opens the panel in the real game, plays every row, and makes sure each demo really shows its point
// and that a paused match comes back untouched.
// Run: node tests/howto.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
// the page's own loop is off: run(s) steps the game and notes what happened
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.G={
 go(m,n,k){mode=m;setMap(k);start();pracOpen=storyOpen=false;$('pready').hidden=$('story').hidden=true;for(let i=0;i<n;i++){update();render()}$('pause').click();for(let i=0;i<60;i++)update()},
 run(s){const r={red:0,fresh:0,was:0,words:'',far:0,yaw:0,top:0,low:1,ammo:[],gold:0,cocoa:0,mom:0,piles:0,maps:[],zoom:0,looks:[],down:0,emotes:0,path:0,loops:0},y0=camYaw,x0=player.x,z0=player.z;let P=player;
   for(let i=0;i<Math.round(s/STEP);i++){update();render();r.red=Math.max(r.red,teamScore[0]);if(r.was&&!teamScore[0])r.fresh++;r.was=teamScore[0];for(const f of fts)if(!r.words.includes(f.d.textContent))r.words+=f.d.textContent+'|';for(const b of balls)if(b.owner===player)r.far=Math.max(r.far,Math.hypot(b.p.x-player.x,b.p.z-player.z));
     r.yaw=Math.max(r.yaw,Math.abs(angD(y0,camYaw)));r.top=Math.max(r.top,player.y-(player.gh||0));r.low=Math.min(r.low,1-player.crouch);if(r.ammo.at(-1)!==player.ammo)r.ammo.push(player.ammo);r.gold|=player.gold?1:0;r.cocoa|=player.cocoa>0?1:0;r.mom|=moms.some(m=>m.on&&m.kid===player)?1:0;r.piles=Math.max(r.piles,PILES.length);if(!r.maps.includes(curMap))r.maps.push(curMap);r.zoom=Math.max(r.zoom,zoomNow||0);const L=player.look.hatStyle;if(!r.looks.includes(L))r.looks.push(L);if(player.state==='down')r.down++;r.emotes=Math.max(r.emotes,embs.length);r.path=Math.max(r.path,Math.hypot(player.x-x0,player.z-z0))}
   r.kids=Math.max(...Object.values(KB).map(K=>K.n/(K.m.instanceMatrix.count)));return r},
 pelt(){let d=0;for(let n=0;n<8;n++){for(const c of chars)if(c.team!==player.team&&c.state==='up'){c.ammo=3;aiThrow(c,player)}for(let i=0;i<30;i++){update();if(player.state==='down')d++}}return d},
 draw(){camDt=1/60;for(let i=0;i<100;i++)render();draw(scene,cam);draw(scene,cam)},desk(v){desk(v)},net(v){NET.on=v},tilt(v){OPT.aimTilt=v;optUI()},opt(o){Object.assign(OPT,o);optUI()},
 get s(){return JSON.stringify({state,mode,curMap,matchT,teamScore,myPts,score,camYaw,aimDist,playTime,ko:[updModes.ko,updModes.kt,updModes.pt],tk:[tkStep.o,tkStep.t],pkT,PK:PK.map(p=>[p.kind,p.x]),PILES:PILES.map(p=>[p.x,p.z,p.n]),flags:flags.map(f=>[f.state,f.pos.x,f.pos.z,f.carrier&&chars.indexOf(f.carrier),f.g.visible,f.beam.visible]),moms:moms.map(m=>m.on&&[m.x,m.z,m.state,chars.indexOf(m.kid),m.g.visible]),posts:POSTS.map(p=>[p.own,p.v,p.flag.position.y,p.beam.visible]),
  balls:balls.length,plows:plows.map(p=>p.x),words:fts.length,snow:forts.map(f=>f.snow),mounds:MOUNDS.length,ammo:$('ammo').querySelectorAll('.full').length,shown:[0,1,2,3].map(i=>$('s'+i).textContent+$('t'+i).style.display),props:scene.children.map(o=>o.visible?1:0).join(''),kb:Object.values(KB).map(K=>[K.n,K.on]),stk:Object.keys(STKS),chars:chars.map(c=>[c.x,c.y,c.z,c.a,c.state,c.ammo,c.team,c.hits,c.lives,!!c.flag])})},
 get auto(){return stage&&stage.auto},get on(){return!!stage}};window.requestAnimationFrame=()=>0;`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const diff=(a,b)=>{a=JSON.parse(a);b=JSON.parse(b);return Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])).map(k=>`${k}: ${JSON.stringify(a[k])} -> ${JSON.stringify(b[k])}`).join('\n')};
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':x)};
// what each row has to show, how long to watch, and when to take its picture
const ROWS={moves:{hRun:[3,r=>r.path>2,.6],hLook:[2.5,r=>r.yaw>.5,.9],hScoop:[4,r=>[0,2,4,5].every(n=>r.ammo.includes(n)),1],hThrow:[3.6,r=>/\+1/.test(r.words),2.1],hFar:[4,r=>r.far>25,1.3],hHop:[3,r=>r.top>.8&&r.low<.5,.7]},
 games:{hFight:[6,r=>r.red>=3&&/streak/.test(r.words),3.9],hFlags:[18,r=>/Got the Blue flag/.test(r.words)&&/Flag captured/.test(r.words),5],hHill:[8,r=>/King of the Hill/.test(r.words),5.5],hTramp:[7,r=>/Trampoline king/.test(r.words)&&r.top>2,5],hStreet:[5,r=>/\+1/.test(r.words),2.6],hChaos:[11,r=>r.mom,4],hCrew:[5,r=>r.emotes>=2,1.5]},
 solo:{hRunHouses:[6,r=>/Cocoa time/.test(r.words)&&r.path>2,2],hPractice:[6,r=>r.far>8,1.4],hBowl:[9.5,r=>/Bigger/.test(r.words)&&r.path>20,4],hZom:[11,r=>/Lumpy|Wobble|Crumble/.test(r.words),4],hAmb:[8,r=>r.words.length>3,3.6],hBuild:[12,r=>/belly/i.test(r.words),4],hStory:[8,r=>/is ours/.test(r.words),4],hSiege:[9.5,r=>/5 of 6/.test(r.words)&&r.top>3.2,4]},
 extras:{hGold:[6,r=>r.gold&&/GOLDEN! .*\+[36]/.test(r.words),3],hCocoa:[8,r=>r.cocoa&&r.path>8,3.5],hStack:[4,r=>/Fort refill/.test(r.words)&&r.ammo.includes(5),2],hPile:[8,r=>r.piles===1&&/ready-made/.test(r.words),3],hTour:[9.6,r=>['pond','market','castle','train'].every(m=>r.maps.includes(m)),3.4],hZoom:[4,r=>r.zoom>.9,2.8],hTilt:[4,r=>r.yaw>.15,1.4],hGnome:[5,r=>r.looks.length===4,1.8]}};
await Promise.all([['iPad',{width:1180,height:820}],['iPhone',{width:844,height:390}],['iPhone back',{width:844,height:390},1],['iPad back',{width:1180,height:820},1]].map(async([name,vp,back])=>{
  const c=await br.newContext({viewport:vp,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message+e.stack));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100});await p.waitForTimeout(1200);await p.evaluate(()=>G.desk(false));
  const run=s=>p.evaluate(s=>G.run(s),s),snap=async n=>{if(shots){await p.evaluate(()=>G.draw());await p.waitForTimeout(300);await p.screenshot({path:`${shots}/${name}-${n}.png`})}};
  const tab=t=>p.tap(`#howTabs [data-t=${t}]`),row=k=>p.tap(`.set[data-k=${k}] .sh`);
  if(!back){
    if(shots)await snap('front');const front=await p.evaluate(()=>G.s);await p.tap('#howBtn');
    ok(name+' says How to play',await p.locator('#opts h2').innerText().then(t=>/How to play/.test(t)&&!/Cozy/.test(t)).catch(()=>false)||name==='iPhone');
    for(const t in ROWS){await tab(t);const rows=Object.keys(ROWS[t]);ok(`${name} ${t}: every row is tested`,await p.locator(`[data-tab=${t}] .set`).count()===rows.length);
      for(const k of rows){const[s,good,at]=ROWS[t][k];await row(k);const fit=await p.evaluate(()=>{const c=document.querySelector('#opts .card'),l=c.getBoundingClientRect().left;return{fit:c.scrollHeight-c.clientHeight,wide:[...c.querySelectorAll('button')].filter(e=>e.offsetWidth&&(e.scrollWidth>e.clientWidth+1||e.firstElementChild&&e.firstElementChild.offsetHeight>26&&e.matches('.sh'))).map(e=>e.textContent),under:['bThrow','bScoop','bJump','stick'].filter(i=>document.getElementById(i).getBoundingClientRect().right>l+1)}});
        ok(`${name} ${k}: fits`,fit.fit<=1&&!fit.wide.length&&!fit.under.length,fit);
        if(shots){await run(at);await snap(k);await row(k)}
        const r=await run(s);ok(`${name} ${k}: shows it`,good(r),r);ok(`${name} ${k}: you never get knocked over`,!r.down,r.down);ok(`${name} ${k}: room for every gnome`,r.kids<=1,r.kids)}}
    // a stray snowball never spoils a demo, even with everyone throwing at you; once you take over, it counts again
    for(const k of['hHill','hStory','hFlags']){await tab(k==='hStory'?'solo':'games');await row(k);await run(.5);const d=await p.evaluate(()=>G.pelt());ok(`${name} ${k}: snowballs can't knock you over in a demo`,!d,d)}
    // it loops, you can take over, and it carries on after a rest
    await tab('games');await row('hFight');const twice=await run(13);ok(name+' demo starts over with a fresh score',twice.fresh>0,twice);
    await p.mouse.move(vp.width*.3,vp.height*.5);await p.mouse.down();ok(name+' touch takes over',await p.evaluate(()=>G.auto===false));await p.mouse.up();await p.evaluate(()=>G.desk(false));ok(name+' snowballs count once you take over',await p.evaluate(()=>G.pelt())>0);await run(4.6);ok(name+' demo carries on after a rest',await p.evaluate(()=>G.auto));
    // the shortcuts go to the right place, and settings and how-to each remember where you were
    await tab('extras');await row('hTilt');await p.tap('[data-k=hTilt] [data-go]');ok(name+' shortcut opens Tilt aim',await p.locator('.set.open[data-k=aimTilt]').isVisible());
    await p.tap('#odone');await p.tap('#howBtn');ok(name+' how-to remembers its row',await p.locator('.set.open[data-k=hTilt]').isVisible());
    await row('hGnome');await p.tap('[data-k=hGnome] [data-go]');ok(name+' shortcut opens My gnome',await p.locator('#looks').isVisible()&&!await p.evaluate(()=>G.on));await p.tap('#lookX');
    await p.tap('#howBtn');await tab('games');await row('hCrew');await p.tap('[data-k=hCrew] [data-go]');ok(name+' shortcut opens Play together',await p.locator('#crew').isVisible());await p.tap('#crBack');
    // computers get the mouse and keyboard words; a linked match keeps going, so there is no demo
    await p.tap('#howBtn');await tab('moves');await row('hScoop');ok(name+' touch words',await p.locator('[data-k=hScoop] .touch').isVisible()&&!await p.locator('[data-k=hScoop] .keys').isVisible());
    await p.evaluate(()=>G.desk(true));ok(name+' keyboard words',!await p.locator('[data-k=hScoop] .touch').isVisible()&&await p.locator('[data-k=hScoop] .keys').isVisible());if(shots)await snap('keys');await p.evaluate(()=>G.desk(false));
    await p.tap('#odone');await p.evaluate(()=>G.net(true));await p.tap('#howBtn');ok(name+' linked match: words only',!await p.evaluate(()=>G.on));await p.tap('#odone');await p.evaluate(()=>G.net(false));
    const after=await p.evaluate(()=>G.s);const strip=s=>{const o=JSON.parse(s);delete o.camYaw;delete o.props;delete o.ammo; /* the ball row is empty until a first match */ return JSON.stringify(o)};ok(name+' front page comes back the same',strip(after)===strip(front),diff(front,after));
    // other ways to hold it: right thumb, big buttons, fixed stick, no aiming help
    await p.evaluate(()=>G.opt({hand:1,size:2,stick:1,aim:0,layout:1,power:1}));await p.tap('#howBtn');for(const[t,k]of[['games','hFight'],['games','hHill'],['extras','hGold']]){await tab(t);await row(k);const r=await run(ROWS[t][k][0]);ok(`${name} ${k} with other settings`,k==='hFight'?r.red>0:ROWS[t][k][1](r),r)}
  }else{await p.tap('#howBtn'); // first look: whatever is made on first use is made now
    for(const t in ROWS){await tab(t);for(const r in ROWS[t]){await row(r);await run(r==='hTour'?9:1)}}await p.tap('#odone');
   for(const[m,k]of[['fight','yard'],['ctf','yard'],['tramp','yard'],['koth','pond'],['koth','market'],['koth','park'],['street','alley'],['chaos','chaos'],['war','trench'],['siege','siege'],['practice','field'],['bowl','bowl'],['zom','zed'],['amb','road'],['build','build'],['run','blocks'],['fight','train']]){const at=m+' on '+k;await p.evaluate(([m,k])=>G.go(m,k==='train'?1100:900,k),[m,k]);
    const pic=()=>p.evaluate(()=>{G.draw();const c=document.getElementById('c'),k=document.createElement('canvas');k.width=236;k.height=164;const x=k.getContext('2d');x.drawImage(c,0,0,236,164);return[...x.getImageData(0,0,236,164).data]});
    const pa=await pic(),a=await p.evaluate(()=>G.s);await p.tap('#howBtn');
    for(const[t,s]of name==='iPad back'?[['games',['hFight','hHill','hChaos']],['solo',['hStory','hSiege','hZom']],['extras',['hGold','hGnome']]]:[['games',['hFlags','hTramp','hStreet']],['solo',['hPractice','hBowl']],['extras',['hPile','hTour','hStack']]]){await tab(t);for(const r of s){await row(r);await run(r==='hTour'||r==='hChaos'?9:5)}}
    const kids=(await run(.1)).kids;await p.tap('#odone');const pb=await pic(),b=await p.evaluate(()=>G.s);ok(`${name} ${at}: match is the same after`,a===b,diff(a,b));ok(`${name} ${at}: room for every gnome`,kids<=1,kids);
    const off=pa.filter((v,i)=>Math.abs(v-pb[i])>40).length/pa.length;ok(`${name} ${at}: picture is the same after`,off<.03,off);await p.evaluate(()=>{document.getElementById('play').click()});await run(1)}}
  await c.close()}));
await br.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
