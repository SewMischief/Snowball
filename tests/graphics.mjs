// The nicer look (v78): how much every layout draws, plain houses far away, the ground last, gnome parts sent to the screen in order, and evening light.
// Run: node tests/graphics.mjs [another index.html]   (about 20 seconds)
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
const page0=fs.readFileSync(process.argv[2]||root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;window.REAL=renderer.render.bind(renderer);window.DRAW=false;renderer.render=(s,c)=>{if(DRAW)REAL(s,c)};').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/g,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*'/,"'./camera-controls.module.min.js'");
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async()=>{const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|404/.test(m.text()))ok('no drawing error',false,m.text().slice(0,300))});
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x).catch(e=>({err:e.message.slice(0,200)}));return p};
const go=(m,x='')=>`$('menu').hidden=true;mode='${m}';${x}setMap(modeMap());start();if(!$('story').hidden)$('stGo').click();for(let i=0;i<60;i++)frame(last+1000/60);`;
const T={
  // more than this and an older phone starts to struggle. v72 drew up to 460,000 triangles
  async budget(){const p=await open();for(const[n,m,x]of[['Cocoa Run','run',''],['Backyard','fight',"selMap='yard';"],['Forest','fight',"selMap='forest';"],['Pond','fight',"selMap='pond';"],['Market','fight',"selMap='market';"],['Ice castle','fight',"selMap='castle';"],['Train','fight',"selMap='train';"],['Snowy Street','street',''],['Castle siege','siege',''],['Story','war','CH=0;']]){
    const r=await p.E(`${go(m,x)}DRAW=true;frame(last+17);frame(last+17);DRAW=false;const i=renderer.info.render;$('menu').hidden=false;return{tri:i.triangles,calls:i.calls}`);ok(`${n}: at most 500,000 triangles and 200 drawings`,r.tri>1e4&&r.tri<5e5&&r.calls<200,r)}},
  async houses(){const p=await open(),r=await p.E(`${go('run')}for(let i=0;i<16;i++)frame(last+1000/60);const p=cam.position,H=WORLDS.blocks.houses.map(([m,x,z,near,far])=>[Math.hypot(x-p.x,z-p.z),m.geometry===far,near.attributes.position.count/3,far.attributes.position.count/3]);return{n:H.length,wrong:H.filter(([d,f])=>d<COTFAR-4&&f||d>COTFAR+1&&!f),far:H.filter(h=>h[1]).length,near:H.filter(h=>!h[1]).length,big:Math.max(...H.map(h=>h[3])),full:H[0][2]}`);
    ok('Cocoa Run: near houses have every detail, and far ones a plain shape',r.n>20&&!r.wrong.length&&r.far&&r.near,r);ok('a far house has under a quarter of the triangles',r.big<r.full/4,r)},
  async order(){const p=await open(),r=await p.E(`${go('run')}let g=0,road=null;WORLDS.blocks.group.traverse(m=>{if(!m.isMesh)return;const s=m.geometry.parameters;if(s&&s.width===700)g=m.renderOrder;if(s&&s.width===88&&m.material.map)road=m.renderOrder});return{g,road}`);
    ok('the ground is drawn after what stands on it, and the painted streets just before it',r.g===1&&r.road<1&&r.road>0,r)},
  async gnomes(){const p=await open(),r=await p.E(`${go('fight',"selMap='yard';")}for(const c of chars.slice(4,9)){c.state='down';c.t=9}for(let i=0;i<20;i++)frame(last+1000/60);const out=[];
      for(const k in KB){const K=KB[k];if(!K.M)continue;const a=K.m.instanceMatrix.array,b=K.M.instanceMatrix.array,seen=[];for(let s=0;s<K.n;s++)if(a[s*16]||a[s*16+1]||a[s*16+2])seen.push(s);let same=k==='star'&&!seen.length||K.M.count===seen.length||k==='star';
        if(K.M.count===seen.length)seen.forEach((s,i)=>{for(let j=0;j<16;j++)if(a[s*16+j]!==b[i*16+j])same=false;const c=K.m.instanceColor,d=K.M.instanceColor;if(c&&d)for(let j=0;j<3;j++)if(c.array[s*3+j]!==d.array[i*3+j])same=false});out.push([k,K.n,seen.length,K.M.count,same])}return{out,n:chars.length}`);
    ok('gnomes: only the parts you can see are drawn, in the right spot and color',!r.err&&r.out.length>5&&r.out.every(o=>o[4])&&r.out.some(o=>o[3]<o[1]),r)},
  async evening(){const p=await open();for(const[n,m,x]of[['Cocoa Run','run',''],['Backyard','fight',"selMap='yard';"]]){const r=await p.E(`setEvening(0);${go(m,x)}const W=WORLDS[curMap],v=()=>{let k=0;scene.traverseVisible(m=>{if(m.isMesh&&m.material.transparent&&m.geometry.attributes.color&&m.geometry.attributes.color.itemSize===4&&m.renderOrder<=0&&m.geometry.attributes.position.count>200)k++});return k};const day=v();setEvening(1);for(let i=0;i<30;i++)frame(last+1000/60);const eve=v();setEvening(0);frame(last+17);return{lamps:W.lamps.length,day,eve}`);
    ok(`${n}: lamps and windows warm the snow in the evening only`,r.lamps>3&&r.eve>r.day,r)}}};
const L=Object.entries(T);let k=0;await Promise.all([0,1].map(async()=>{while(k<L.length)await L[k++][1]()}));
await b.close();srv.close();console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
