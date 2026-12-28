// Bugs found on 12-26: cards left open, Play together corners, a Story win at the buzzer, and the top row on upright phones.
// And on 12-28: things one game left behind for the next, and words that did not match the buttons.
// Run: node tests/hunt.mjs   (about 15 seconds)
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.E=x=>eval(x);window.requestAnimationFrame=()=>0;renderer.render=()=>{};').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*',/,'');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async(w=844,h=390)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);return p};
const go=(m,x='')=>`mode='${m}';${x}setMap(modeMap());start();`,shown=`['menu','over','book','crew','pick','prac','pready','story'].filter(k=>!$(k).hidden).join()`,esc=`dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));dispatchEvent(new KeyboardEvent('keyup',{code:'Escape'}));`;
// a stand-in for the link between two devices: every message is kept, and the test carries it over
const wire=`window.OUT=[];NET.room={j:(m,to)=>OUT.push([m,to]),s(){},i(){},leave(){}};`,friend=wire+`NET.role=2;NET.code=[1,2,3,4];netGot({k:'host',v:NET_V,pic:'🐻'},'h');netGot({k:'yes',tok:'t',pic:'🐧',n:''},'h');`;
const knock=id=>`netGot({k:'knock',v:NET_V,pic:'🦊',look:lookPack(),n:'',tok:null},'${id}');netAdmit('${id}');`;
const T={
  async cards(){const p=await open();
    for(const[m,card]of[['practice','pready'],['war','story'],['siege','story']]){let r=await p.E(`$('menu').hidden=true;${go(m)}${esc}return{state,shown:${shown}}`);ok(m+': Escape does not open the menu under a card',r.state==='play'&&r.shown===card,r);
      r=await p.E(`${go('fight')}const t=playTime;for(let i=0;i<20;i++)frame(performance.now()+i*17);return{shown:${shown},moved:playTime>t}`);ok(m+': its card never freezes the next game',!r.shown&&r.moved,r)}},
  async story(){const p=await open(),r=await p.E(`${go('war','CH=0;')}$('stGo').click();for(const i of[1,2,3]){POSTS[i].own=0;POSTS[i].v=1}update();matchT=.5;while(state==='play')update();return{won:W.won,res:$('res').textContent}`);ok('story: a third post in the last second wins',r.won,r);
    const q=await p.E(`$('over').hidden=true;${go('war','CH=0;')}$('stGo').click();matchT=.1;while(state==='play')update();return W.won`);ok('story: running out of time still loses',!q)},
  async friend(){const p=await open();let r=await p.E(`${go('siege')}$('stGo').click();$('pause').click();${friend}netGot({k:'bye'},'h');return{state,shown:${shown},on:$('modes').querySelector('.on').dataset.g,note:$('crewNote').hidden}`);
    ok('friend: the host closing brings back the menu, even from Castle siege',r.state==='menu'&&r.shown==='menu'&&r.on==='war'&&!r.note,r);
    r=await p.E(`${friend}netGot({k:'start',tc:[0,1,2,6],mode:'fight',map:'yard',hill:'park',eve:false,diff:'easy',sp:1,t:60,pk:[],piles:[]},'h');$('pause').click();$('menu').hidden=true;$('book').hidden=false;netGot({k:'end',s:[1,2,3,4],b:[['🐻',3,'Ann'],['🐧',12,'']]},'h');const S=[...$('board').querySelectorAll('span')];return{shown:${shown},text:$('board').textContent,rows:S.map(s=>s.textContent)}`);
    ok('friend: only the end card shows when a match ends',r.shown==='over',r);ok('friend: animal, name, and hits stay together',r.rows.join('|')==='🐻 Ann: 3|🐧 12',r)},
  async host(){const p=await open();
    let r=await p.E(`${go('run')}${wire}NET.role=1;NET.code=[1,2,3,4];${knock('a')}GM.time=60;rnOver();OUT.length=0;$('again').click();return{on:NET.on,state,shown:${shown},mode:picked().mode,sent:OUT.map(o=>o[0].k)}`);
    ok('host: Snow more after a one-player game asks for a game everybody can play',!r.on&&r.state==='menu'&&r.shown==='pick'&&r.mode==='fight'&&!r.sent.includes('start'),r);
    r=await p.E(`$('pick').hidden=true;NET.npc=false;${go('fight')}OUT.length=0;${knock('b')}const late=OUT.filter(o=>o[1]==='b').map(o=>o[0].k),n=chars.length;matchT=.01;update();OUT.length=0;$('again').click();return{late,n,next:OUT.filter(o=>o[1]==='b').map(o=>o[0].k),n2:chars.length}`);
    ok('host: Just us, a late friend waits for the next match',r.late.join()==='yes'&&r.n===2,r);ok('host: and plays in it',r.next.includes('start')&&r.next.includes('hum')&&r.n2===3,r);
    r=await p.E(`NET.npc=true;$('over').hidden=true;${go('fight')}OUT.length=0;${knock('c')}return OUT.filter(o=>o[1]==='c').map(o=>o[0].k)`);ok('host: with dwarves, a late friend plays right away',r.includes('start')&&r.includes('hum'),r)},
  async dad(){const p=await open(),r=await p.E(`const pips=()=>[...document.querySelectorAll('#ammo span')].filter(e=>e.checkVisibility()).length;$('dadBtn').click();const a=pips();$('pause').click();stageOn();stageOff();$('play').click();return[a,pips(),player.ammo]`);
    ok('Dad mode: still one snowball spot after closing settings',r.join()==='1,1,1',r)},
  async left(){const p=await open(),next=`$('pause').click();$('pickBtn').click();$('modes').querySelector('[data-g=fight]').click();$('pickGo').click();`;
    let r=await p.E(`$('ezBtn').click();GM.free=true;document.body.classList.add('free');say('Cocoa from Mom!');stageOn();stageOff();const kept=document.body.classList.contains('free');${next}return{kept,mode,scoop:$('bScoop').checkVisibility(),pips:[...$('ammo').children].filter(e=>e.checkVisibility()).length,words:$('banner').classList.contains('show')}`);
    ok('Mom mode: endless snowballs stay after closing settings',r.kept,r);ok('and the next game has its Scoop button and 5 snowball spots',r.mode==='fight'&&r.scoop&&r.pips===5,r);ok('and no words from the last game',!r.words,r);
    r=await p.E(`const j=()=>$('bJump').childNodes[1].data,o=[];$('toMenu').click();$('sisBtn').click();o.push(j());$('pause').click();stageOn();stageOff();$('play').click();o.push(j());$('toMenu').click();o.push(j());${go('zom')}o.push(j());$('toMenu').click();return o`);ok('Sister mode: the button still says Slide after closing settings',r.join()==='Slide,Slide,Jump,Stack',r);
    r=await p.E(`const o=[],hint=()=>{tipT=0;playTime=70;tipDone.throw=tipDone.fast=true;updTip();return $('tip').textContent},d=document.body.classList;TIPS_N=0;${go('fight')}TIPS_N=0;d.remove('desk');for(OPT.flick of[0,1]){optUI();o.push(hint())}d.add('desk');o.push(hint());d.remove('desk');return o`);ok('the hop hint matches how you hop',/^Tap Jump/.test(r[0])&&/^Flick/.test(r[1])&&/^Press Space/.test(r[2]),r)},
  async pips(){for(const[w,h]of[[844,390],[390,844]]){const p=await open(w,h),r=await p.E(`${go('fight')}const b=$('ammo').getBoundingClientRect(),c=[...$('ammo').children].map(e=>e.getBoundingClientRect());return[c[0].left-b.left,b.right-c[4].right,c[1].left-c[0].right,c[0].width-c[0].height]`);ok('all 5 snowball spots fit, '+w+' wide',r[0]>1.5&&r[1]>1.5&&r[2]>1&&Math.abs(r[3])<.5,r)}},
  async top(){const p=await open(390,844);for(const[w,h]of[[390,844],[320,568]]){await p.setViewportSize({width:w,height:h});for(const big of[0,1])for(const hand of[0,1])for(const m of['fight','street','war','run']){
      const r=await p.E(`OPT.text=${big};OPT.hand=${hand};optUI();$('hud').classList.remove('bigmap');${go(m)}$('story').hidden=true;storyOpen=false;for(let i=0;i<5;i++)update();teamScore=[28,10,12,34];updScore();if(mode==='fight'){player.gold=true;player.cocoa=5;updPerk()}if(GM){GM.extra=9;GM.houses=11;rnStep()}
        const L=['score','goal','perk','obj','emo','pause','vw'].map(i=>[i,$(i).getBoundingClientRect()]).filter(q=>q[1].width),out=[];for(const[i,a]of L){if(a.left<0||a.right>innerWidth)out.push(i+' off');for(const[j,c]of L)if(i<j&&Math.min(a.right,c.right)-Math.max(a.left,c.left)>3&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>3)out.push(i+' on '+j)}
        for(const e of $('score').children)if(e.offsetWidth&&e.getBoundingClientRect().right>$('score').getBoundingClientRect().right+2)out.push('score cut');return out`);ok(`top row ${w} wide${big?', big text':''}${hand?', right thumb':''}, ${m}`,!r.length,r)}}}};
await Promise.all(Object.values(T).map(f=>f()));
await b.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
