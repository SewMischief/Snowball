// Floating words, the arrow over your own gnome, and big text: words never cover each other, the score, or the buttons, and big text fits.
// Run: node tests/words.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.G={
 go(m,k){mode=m;setMap(k);start();pracOpen=storyOpen=false;$('pready').hidden=$('story').hidden=true;for(let i=0;i<90;i++){update();render()}},
 big(v){OPT.text=v;optUI()},zoom(v){OPT.zoom=v;for(let i=0;i<60;i++)render()},
 // a busy moment: words at the same spot, one twice, one up by the score, one near the edge, one off screen
 pile(){const P=player.pts[0],F=[Math.sin(camYaw),Math.cos(camYaw)],at=(a,b,h)=>new V(P.x+F[0]*a-F[1]*b,h,P.z+F[1]*a+F[0]*b);
  for(const t of['Snow angel! So cozy!','Oof!','Brain freeze!','Oof!'])floatText(P.clone().add(new V(0,1.3,0)),t,'#c8402f');for(let i=0;i<4;i++)render()},
 top(){for(const y of[.93,.9,.87]){const v=new V(0,y,.9).unproject(cam);floatText(v,'Ice to meet you! '+y,'#2f6fd0')}for(let i=0;i<4;i++)render()},
 edge(){const v=new V(-.98,.2,.9).unproject(cam),w=new V(-1.3,.2,.9).unproject(cam);floatText(v,'I am at the very edge!','#2f6fd0');floatText(w,'You cannot see me','#2f6fd0');for(let i=0;i<4;i++)render()},
 run(n){for(let i=0;i<n;i++){update();render()}},
 clear(){for(let i=0;i<100;i++)render()},draw(){for(let i=0;i<3;i++)draw(scene,cam)},
 get x(){return state},hide(){$('opts').hidden}};window.requestAnimationFrame=()=>0;`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
await Promise.all([['iPad',{width:1180,height:820}],['iPhone',{width:844,height:390}],['iPhone tall',{width:390,height:844}]].map(async([name,vp])=>{
  const c=await br.newContext({viewport:vp,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100});
  const snap=async n=>{if(shots){await p.evaluate(()=>G.draw());await p.screenshot({path:`${shots}/${name}-${n}.png`})}};
  // tight = a small screen with little free room: older words may wait, and one may cross your gnome
  // rectangles of every word, and what each one touches
  const look=()=>p.evaluate(()=>{const R=e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]},panel=document.getElementById('opts').hidden?null:document.querySelector('#opts .card'),upright=panel&&panel.getBoundingClientRect().left<innerWidth/3,W=!panel||upright?innerWidth:panel.getBoundingClientRect().left+1,hit=(a,b)=>a[0]<b[2]-1&&a[2]>b[0]+1&&a[1]<b[3]-1&&a[3]>b[1]+1;
    const w=[...document.querySelectorAll('.ft')].filter(e=>e.style.display!=='none').map(e=>[e.textContent,R(e)]),h=['score','pause','emo','obj','perk','bThrow','bScoop','bJump','tryMe','me'].map(i=>[i,document.getElementById(i)]).filter(q=>q[1].offsetWidth).map(([i,e])=>[i,R(e)]);if(upright)h.push(['the panel',R(panel)]);const bad=[];
    w.forEach(([t,r],i)=>{if(r[0]<0||r[1]<0||r[2]>W||r[3]>innerHeight)bad.push(t+' leaves the screen');for(const[u,q]of[...w.slice(i+1),...h])if(hit(r,q))bad.push(t+' on '+u)});return{words:w.map(q=>q[0]),bad}});
  for(const big of[0,1])for(const[m,k]of[['fight','yard'],['war','trench']]){const at=`${name} ${m}${big?' big text':''}`;await p.evaluate(([b,m,k])=>{G.big(b);G.go(m,k);G.clear()},[big,m,k]);
    for(const z of[0,50,100]){await p.evaluate(z=>{G.zoom(z);G.clear();G.pile()},z);let r=await look();const tight=vp.height<560&&(z===100||big&&z)||vp.width<480;if(tight)r.bad=r.bad.filter(t=>!t.endsWith(' on me'));ok(`${at} zoom ${z}: words are apart, no doubles, nothing covered`,r.words.length>=(tight?1:2)&&!r.bad.length,r);if(z===0)await snap(m+(big?'-big':''));else await snap(m+'-zoom'+(big?'-big':''));
      await p.evaluate(()=>{G.clear();G.top()});r=await look();if(tight)r.bad=r.bad.filter(t=>!t.endsWith(' on me'));ok(`${at} zoom ${z}: words stay off the score`,r.words.length>=(tight?1:2)&&!r.bad.length,r);
      await p.evaluate(()=>{G.clear();G.edge()});r=await look();ok(`${at} zoom ${z}: edge word fits, off-screen word hides`,r.words.length===1&&!r.bad.length,r)}
    const me=await p.evaluate(()=>{const e=document.getElementById('me').getBoundingClientRect();return[e.left>0&&e.right<innerWidth&&e.top>0&&e.bottom<innerHeight,Math.abs((e.left+e.right)/2-innerWidth/2)]});ok(at+': arrow is on you',me[0]&&me[1]<60,me)}
  // big text: every card stays on screen, and no button's words spill out
  await p.evaluate(()=>{G.zoom(0);G.go('fight','yard')});await p.click('#pause');
  for(const id of['menu','pick','prac','looks','crew','book','over','story','pready']){const r=await p.evaluate(id=>{document.querySelectorAll('.ov').forEach(o=>o.hidden=o.id!==id);const c=document.querySelector('#'+id+' .card'),b=c.getBoundingClientRect();
      return{in:b.left>=0&&b.top>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1,side:c.scrollWidth-c.clientWidth,wide:[...c.querySelectorAll('button')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent)}},id);
    ok(`${name} big text: ${id} card fits`,r.in&&r.side<=1&&!r.wide.length,r);await p.waitForTimeout(shots?320:0);if(shots)await p.screenshot({path:`${shots}/${name}-card-${id}.png`})}
  await p.evaluate(()=>document.querySelectorAll('.ov').forEach(o=>o.hidden=o.id!=='menu'));await p.click('#optBtn');await p.waitForTimeout(320);
  for(const t of['view','aim','buttons','game']){await p.click(`#tabs [data-t=${t}]`);const r=await p.evaluate(()=>{const c=document.querySelector('#opts .card'),b=c.getBoundingClientRect();return{side:c.scrollWidth-c.clientWidth,wide:[...c.querySelectorAll('button')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent),
      under:['bThrow','bScoop','bJump',...innerWidth>480?['stick']:[]].filter(i=>{const r=document.getElementById(i).getBoundingClientRect();return r.right>b.left+1&&r.top<b.bottom-1})}});ok(`${name} big text settings, ${t}: fits, buttons stay clear`,r.side<=1&&!r.wide.length&&!r.under.length,r);if(shots)await p.screenshot({path:`${shots}/${name}-set-${t}.png`})}
  // How to play with big text: every row fits beside the buttons, and the words in its little show stay apart
  await p.click('#odone');for(const f of['menu'])await p.evaluate(f=>document.querySelectorAll('.ov').forEach(o=>o.hidden=o.id!==f),f);await p.click('#howBtn');await p.waitForTimeout(320);
  for(const t of['moves','games','solo','extras']){await p.click(`#howTabs [data-t=${t}]`);for(const k of await p.evaluate(t=>[...document.querySelectorAll(`[data-tab=${t}] .set`)].map(e=>e.dataset.k),t)){await p.click(`.set[data-k=${k}] .sh`);
      const fit=await p.evaluate(()=>{const c=document.querySelector('#opts .card'),b=c.getBoundingClientRect();return{side:c.scrollWidth-c.clientWidth,wide:[...c.querySelectorAll('button')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent),under:['bThrow','bScoop','bJump',...innerWidth>480?['stick']:[]].filter(i=>{const r=document.getElementById(i).getBoundingClientRect();return r.right>b.left+1&&r.top<b.bottom-1})}});
      const seen=[];let words=0;for(let i=0;i<8;i++){await p.evaluate(()=>G.run(35));const r=await look();words+=r.words.length;seen.push(...r.bad.filter(q=>!q.endsWith(' on me')));if(shots&&i===4)await p.screenshot({path:`${shots}/${name}-how-${k}.png`})}
      ok(`${name} big text how-to, ${k}: fits, and words stay apart (${words} seen)`,fit.side<=1&&!fit.wide.length&&!fit.under.length&&!seen.length,{fit,seen})}}
  await p.click('#odone');await p.evaluate(()=>document.querySelectorAll('.ov').forEach(o=>o.hidden=o.id!=='menu'));await p.click('#optBtn');await p.click('#tabs [data-t=view]');await p.click('.set[data-k=text] .sh');await p.click('[data-o=text] button:nth-child(1)');ok(name+' Text size turns big text off and saves it',await p.evaluate(()=>!document.body.classList.contains('big')&&JSON.parse(localStorage.sbOpts).text===0));
}));
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
