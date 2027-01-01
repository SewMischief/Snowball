// The main menu: every button is big, fully in view, and easy to tell apart, on every screen, paused or not, with normal or big text.
// Run: node tests/menu.mjs [folder for screenshots]
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const srv=http.createServer((q,r)=>{let b;const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const c=await br.newContext({viewport:{width:1180,height:820},hasTouch:true,deviceScaleFactor:shots?2:1}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));
await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>!document.getElementById('load')&&!document.getElementById('menu').hidden,null,{timeout:120000,polling:100});
await p.addStyleTag({content:'button,.card{transition:none!important;animation:none!important}'});
const look=()=>p.evaluate(()=>{const card=document.querySelector('#menu .card'),k=card.getBoundingClientRect(),odd=[],B=[...card.querySelectorAll('button')].filter(b=>b.checkVisibility()).map(b=>[b.id,b.getBoundingClientRect(),b]);
  for(const[id,r,b]of B){const small=b.classList.contains('corner')?44:id==='play'?64:52;if(r.height<small||r.width<small)odd.push(id+' is small');
    if(r.top<k.top||r.bottom>k.bottom||r.left<k.left||r.right>k.right||r.bottom>innerHeight)odd.push(id+' is cut off');if(b.scrollWidth>b.clientWidth)odd.push(id+' words do not fit');
    for(const[i2,q]of B)if(i2!==id&&r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top)odd.push(id+' covers '+i2)}
  const rg=document.createRange();rg.selectNodeContents(card.querySelector('h1'));for(const t of rg.getClientRects())for(const[id,q]of B)if(t.width>2&&t.left<q.right-2&&t.right>q.left+2&&t.top<q.bottom-2&&t.bottom>q.top+2)odd.push(id+' covers the title');
  return{n:B.length,odd,scroll:card.scrollHeight-card.clientHeight}});
for(const[name,width,height]of[['iPad',1180,820],['iPad tall',820,1180],['iPhone',844,390],['iPhone tall',390,844],['iPhone tall in Safari',390,664],['small iPhone',667,331],['small iPhone tall',375,553]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(150);
  for(const paused of[false,true])for(const big of[false,true])for(const upd of[false,true]){
    await p.evaluate(([a,b,u])=>{const $=i=>document.getElementById(i);$('play').textContent=a?'Back to the snow!':'Play';$('pickBtn').hidden=!a;document.body.classList.toggle('big',b);
      document.body.classList.toggle('newer',u)},[paused,big,upd]);
    const r=await look(),n=`${name}${paused?' paused':''}${big?' big text':''}${upd?' update':''}`;ok(n+': big buttons, all in view',r.n===(paused?11:10)&&!r.odd.length&&r.scroll<=1,r);
    if(paused)ok(n+': the way out is right under Back to the snow, just as wide',await p.evaluate(()=>{const[a,b]=['play','pickBtn'].map(i=>document.getElementById(i).getBoundingClientRect());return Math.abs(a.left-b.left)<1&&Math.abs(a.width-b.width)<1&&b.top>=a.bottom&&b.top-a.bottom<20}));
    if(shots)await p.screenshot({path:`${shots}/${n.replace(/ /g,'-')}.png`})}}
await p.evaluate(()=>{document.body.classList.remove('big');document.body.classList.remove('newer');document.getElementById('pickBtn').hidden=true});
for(const[b,to]of[['lookBtn','looks'],['howBtn','opts'],['crewBtn','crew'],['optBtn','opts'],['bookBtn','book'],['play','pick']]){await p.tap('#'+b);ok(b+' opens its page',await p.evaluate(t=>!document.getElementById(t).hidden,to));
  if(to==='opts')await p.tap('#odone');await p.evaluate(()=>document.querySelectorAll('.ov').forEach(o=>o.hidden=o.id!=='menu'))}
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
