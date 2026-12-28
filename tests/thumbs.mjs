// Bugs found on 12-28 by playing every game with real fingers: one test per fix. Each one failed on v72.
// Run: node tests/thumbs.mjs [another index.html] [test names, with commas]   (about a minute)
import{open,ok,wait,done,SIZES}from'./bench.mjs';
const T={};
// ---- the fingers themselves: the stick, Throw, and Move my buttons
{const box=(p,id)=>p.evaluate(id=>{const b=document.getElementById(id).getBoundingClientRect();return{l:b.left,t:b.top,r:b.right,b:b.bottom,x:(b.left+b.right)/2,y:(b.top+b.bottom)/2,w:b.width}},id);
const adjust=(p,size=1)=>p.E(`LAYOUT={};OPT.size=${size};OPT.stick=0;optUI();$('pause').click();adjustOn(true);return 0`),finish=p=>p.E(`adjustOn(false);tuneOn(false);$('play').click();return 0`);
Object.assign(T,{
  async hop(index){const p=await open({index});await p.go('run');
    // a hit in the first blink of a flick hop
    let r=await p.E(`npcs.forEach(n=>{n.brain.cd=1e9});for(let i=0;i<40;i++)update();joy.id=5;joy.dy=-1;for(let i=0;i<30;i++)update();swipeJump();update();update();joy.id=null;joy.dy=0;player.inv=player.hideT=0;npcs.forEach(n=>{n.x=70;n.z=70});
      onHit(player,{p:player.pts[2].clone(),v:new V(9,0,0),owner:npcs[0]},'body');const down=player.state;let n=0;while(player.state!=='up'&&n++<900)update();for(let i=0;i<30;i++)update();const{x,z}=player;for(let i=0;i<120;i++)update();return{down,up:player.state,ran:Math.hypot(player.x-x,player.z-z)}`);
    ok('hit at the start of a hop: you stand still after getting up',r.down==='down'&&r.up==='up'&&r.ran<.2,r);
    // a hop that lands at once on a low step: two real spots, one in the Market and one at the Pond
    for(const[map,x,z,a]of[['market',-22.9,-30.4,2.355],['pond',-31.9,-1.9,5.495]]){await p.go('fight',null,`selMap='${map}';`);
      r=await p.E(`npcs.forEach(c=>{c.brain.cd=99;c.x=300;c.z=300});const a=${a},s=Math.sin(a),c=Math.cos(a);Object.assign(player,{x:${x},z:${z},y:0,vx:s*8,vz:c*8,vy:0,gr:true,gh:0,state:'up',scoopT:0,jumpDir:null,airT:0,inv:99,hop:null,boing:null,a});camYaw=a;joy.id=5;joy.dx=0;joy.dy=-1;dirHist.length=0;for(let i=0;i<12;i++)dirHist.push([s,c]);
        swipeJump();for(let i=0;i<70;i++)update();joy.id=null;joy.dy=0;for(let i=0;i<60;i++)update();const{x,z}=player;joy.id=5;joy.dx=0;joy.dy=1;for(let i=0;i<40;i++)update();joy.id=null;joy.dy=0;return{push:!!player.jumpDir,back:Math.round(((player.x-x)*s+(player.z-z)*c)*10)/10}`);
      ok('a hop onto a low step ('+map+'): the stick still steers you',!r.push&&r.back<-1,r)}
    await p.go('run');await p.E('npcs.forEach(n=>{n.brain.cd=99;n.x=70;n.z=70});for(let i=0;i<30;i++)update();return 0');
    r=await p.E(`Object.assign(player,{jumpDir:null,hop:null});joy.id=5;joy.dy=-1;for(let i=0;i<20;i++)update();swipeJump();joy.dy=0;joy.dx=0;let t=0,far=0;const{x,z}=player;for(let i=0;i<20;i++){update();if(!player.gr)t++}joy.id=null;return{t,far:Math.hypot(player.x-x,player.z-z)}`);
    ok('and a flick hop still carries you',r.t>15&&r.far>1.5,r);await p.close2()},
  async grab(index){const p=await open({index});await p.go('fight');await adjust(p);await wait(100);const o={};
    for(const id of['stick','ammo','score']){const a=await box(p,id);await p.down(1,a.x,a.y);await p.move(1,a.x+(id==='stick'?40:-40),a.y+(id==='score'?40:-40),4);await p.up(1);const b=await box(p,id);o[id]=Math.round(Math.hypot(b.x-a.x,b.y-a.y))}
    ok('Move my buttons: the stick, the snowball count, and the score can be dragged',Object.values(o).every(d=>d>45&&d<70),o);await finish(p);await p.close2()},
  async jump(index){const p=await open({index});await p.go('fight');for(const size of[0,2]){await adjust(p,size);await wait(100);const o={};
      for(const id of['bScoop','bThrow']){const a=await box(p,id);await p.down(1,a.x,a.y);await p.move(1,a.x-50,a.y-60,5);const b=await box(p,id);await p.up(1);o[id]=[Math.round(b.x-a.x),Math.round(b.y-a.y)]}
      ok((size?'big':'small')+' buttons stay under the finger while you move them',Object.values(o).every(([x,y])=>Math.abs(x+50)<6&&Math.abs(y+60)<6),o);await finish(p)}await p.close2()},
  async turn(index){const p=await open({index});await p.go('fight');for(const[a,b]of[[SIZES.phoneSide,SIZES.phoneUp],[SIZES.phoneUp,SIZES.phoneSide],[SIZES.padSide,SIZES.padUp]]){await p.turn(...a);await adjust(p);await wait(80);
      for(const[id,d]of[['bThrow',10],['bScoop',-10]]){const m=await box(p,id);await p.down(1,m.x,m.y);await p.move(1,m.x+d,m.y+12,4);await p.up(1)}await finish(p);const was=await box(p,'bThrow');await p.turn(...b);await wait(80);
      const o={};for(const id of['bThrow','bScoop']){const q=await box(p,id);o[id]=[Math.round(q.r-b[0]),Math.round(q.b-b[1]),Math.round(q.l),Math.round(q.t)]}
      ok(`moved buttons stay on the screen after a turn to ${b.join('x')}`,Object.values(o).every(([r,b,l,t])=>r<=1&&b<=1&&l>=-1&&t>=-1),o);await p.turn(...a);await wait(80);const now=await box(p,'bThrow');ok('and go back to their spot when you turn back',Math.hypot(now.x-was.x,now.y-was.y)<2,[was.x,was.y,now.x,now.y])}await p.close2()},
  async cancel(index){const p=await open({index});await p.go('fight');await adjust(p);await wait(60);const a=await box(p,'bThrow');await p.down(1,a.x,a.y);await p.move(1,a.x-120,a.y-60,4);await p.cancel();await wait(40);
    const r=await p.evaluate(()=>[JSON.parse(localStorage.sbLayout||'{}').bThrow,document.querySelectorAll('.btn.lift').length]);ok('a move that the system cuts off is still saved',!!r[0]&&!r[1],r);await finish(p);await p.close2()},
  async zone(index){const p=await open({index,w:390,h:844});await p.go('fight');for(const st of[0,1]){await p.E(`OPT.stick=${st};LAYOUT={stick:{x:.4,y:.5}};optUI();return 0`);await wait(30);const s=await box(p,'stick');await p.down(1,s.x+20,s.y);await p.move(1,s.x+50,s.y,3);const r=await p.E('return[joy.id!==null,look.id!==null,joy.dx]');await p.up(1);
      ok((st?'fixed':'floating')+' stick moved to the middle still runs',r[0]&&!r[1]&&r[2]>.3,r)}
    await p.down(1,330,300);await p.move(1,350,300);const r=await p.E('return[joy.id!==null,look.id!==null]');await p.up(1);ok('and beside it the view still turns',!r[0]&&r[1],r);await p.close2()},
  // a button gets smaller while you press it and grows back after: a quick second tap near its edge went to the snow beside it
  async edge(index){const p=await open({index,gap:0});for(const[n,w,h]of[['upright',390,844],['sideways',844,390]]){await p.turn(w,h);await p.go('run');await p.E(`npcs.forEach(n=>{n.brain.cd=1e9});player.inv=1e9;player.ammo=5;document.body.classList.add('jb');return 0`);
      const miss=await p.evaluate(()=>{const o=[];for(const id of['bThrow','bScoop','bJump']){const e=document.getElementById(id),b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,R=b.width/2*.97,see=k=>{for(let a=0;a<360;a+=15){const c=a*Math.PI/180,t=document.elementFromPoint(x+Math.cos(c)*R,y+Math.sin(c)*R);if(!e.contains(t))o.push([id,k,a].join(' '))}},
            at=(k,...T)=>{e.offsetWidth;const A=e.getAnimations({subtree:true});for(const t of T){for(const q of A){q.pause();q.currentTime=t}see(k+t)}for(const q of A)q.finish()};
          see('before');e.classList.add('press');at('press',0,20,60,120);e.classList.remove('press');at('lift',0,10,30,60,100,150);see('after')}return o});
      ok(n+': Throw, Scoop, and Jump can be touched up to their edge, also while they grow back',!miss.length,[miss.length,...miss.slice(0,6)]);
      const m=await box(p,'bThrow');for(const[dx,dy]of[[-1,0],[0,-1]]){await p.E('player.ammo=5;return 0');const x=m.x+dx*m.w*.485,y=m.y+dy*m.w*.485;await p.down(1,x,y);await wait(220);await p.up(1);await p.down(2,x,y);await wait(30);await p.up(2);const left=await p.E('return player.ammo');
        ok(`${n}: two quick taps on the ${dx?'left':'top'} edge of Throw are two throws`,left===3,left);await wait(250)}}await p.close2()},
  async slide(index){const p=await open({index});for(const lay of[1,0]){await p.go('fight');await p.E(`OPT.layout=${lay};optUI();npcs.forEach(n=>n.brain.cd=99);player.inv=99;return 0`);await p.steps(40);
      const a=await p.mid('#bScoop'),b=await p.mid('#bThrow'),mine=()=>p.E('return[player.ammo,holding,charge]');
      await p.E('player.ammo=0;updAmmo();return 0');await p.down(3,a.x,a.y);for(let i=1;i<=3;i++){await p.move(3,a.x+(b.x-a.x)*i/3,a.y+(b.y-a.y)*i/3);await p.steps(2)}await p.steps(45);const h=await mine();await p.up(3);const e=await mine();
      ok((lay?'Quick thumb':'Classic')+': a fast slide from Scoop to Throw winds up and throws',h[1]&&h[2]>.2&&e[0]===h[0]-1,{h,e})}
    await p.E('player.ammo=0;updAmmo();return 0');await p.tapAt(...Object.values(await p.mid('#bScoop')).slice(0,2),4,20);await p.steps(2);const t=await p.mid('#bThrow');await p.tapAt(t.x,t.y,5,20);await p.steps(40);const n=await p.E('return player.ammo');ok('Scoop and Throw tapped right after each other throw once',n===1,n);
    await p.steps(60);await p.E('player.ammo=0;updAmmo();return 0');await p.tapAt(t.x,t.y,6,20);await p.steps(40);const z=await p.E('return[player.ammo,holding]');ok('Throw with empty hands and no scoop still throws nothing',z[0]===0&&!z[1],z);await p.close2()}
});}

// ---- Cocoa Run
{Object.assign(T,{
  async lastCocoa(index){const p=await open({index}),R=[];for(const k of[null,'ez','dad','bro']){await p.go('run',k);
      // a half second past the full one, where rounding up and rounding down differ
      R.push(await p.E(`for(const c of npcs)if(c.team)rnHide(c);GM.sent={5:99};GM.next=5;GM.houses=5;for(const q of GM.stops)q.got=q.i<5;rnPlace(player,0,109.6);playTime=65.7*(ez?EZ.speed:1)-1.5;let n=0;while(!GM.won&&n++<300)update();for(let i=0;i<30;i++)update();render();
        const top=$('goal').textContent,arrow=GM.arrow.visible,clock=$('goal').querySelector('.ck').textContent;for(let i=0;i<300&&state==='play';i++)update();return{top,arrow,clock,card:$('resSub').textContent,state}`))}
    ok('the top line counts the last cocoa',R.every((r,i)=>i===1?/6 of 6/.test(r.top):/🏠 6/.test(r.top)),R);ok('its clock says the same as the end card',R.every(r=>r.state==='over'&&r.card.includes(' '+r.clock+'.')),R);ok('and no arrow shows after the last cocoa',R.every(r=>!r.arrow),R);await p.close2()},
});}

// ---- Zombies and Snowman
{const zom=`$('menu').hidden=$('over').hidden=true;mode='zom';setMap(modeMap());start();for(let i=0;i<10;i++)update();`;
const dress=`$('menu').hidden=$('over').hidden=true;mode='build';setMap(modeMap());start();for(let i=0;i<5;i++)update();GM.sizes=[1.5,1.1,.8];buildDress();for(let i=0;i<3;i++)update();`;
Object.assign(T,{
  // four sides, three high, is only 12 of the first 14 blocks
  async shut(index){const p=await open({w:844,h:390,index,gap:4});
    for(const[n,high]of[['three high',3],['one high, on a computer (Space stacks there)',1]]){
      const r=await p.E(`${zom}for(const s of[...GM.stacks.keys()])GM.stacks.delete(s);player.x=0;player.z=-4;player.y=0;for(let k=0;k<${high};k++)for(const a of[0,1,2,3]){player.x=0;player.z=-4;camYaw=a*Math.PI/2;zomStack()}return[GM.stacks.size,GM.snow]`);
      // a real thumb pushes the stick to one side, for two seconds, and nobody flicks
      await p.down(1,150,280);await p.move(1,190,280,6);await p.steps(120);await p.up(1);const d=await p.E('return Math.hypot(player.x,player.z+4)');
      ok(`Zombies: you can get out of a ring of your own stacks, ${n}`,r[0]===4&&d>3,[r,d])}
    // not closed in: pushing against a stack still stops you, no hop
    const r=await p.E(`${zom}player.x=0;player.z=-4;camYaw=0;for(let k=0;k<3;k++)zomStack();return GM.stacks.size`);await p.down(1,150,280);await p.move(1,150,240,6);let up=0;for(let i=0;i<20;i++){await p.steps(6);up=Math.max(up,await p.E('return player.y'))}await p.up(1);ok('Zombies: a single stack still stops you',r===1&&up<.1,[r,up]);await p.close2()},
  async helper(index){const p=await open({w:844,h:390,index,gap:4});
    const r=await p.E(`${zom}for(let i=0;i<120;i++)update();const n=[0,0,0,0];GM.snow=99;for(const c of npcs)for(let k=0;k<3;k++){player.x=zGrid(c.post[0]);player.z=zGrid(c.post[1])-2.3;camYaw=0;zomStack()}player.x=0;player.z=-20;const seen=new Set();for(let i=0;i<4;i++){const f=zomAdd(0,0);f.x=i*3-4.5;f.z=6;f.hp=99;f.sp=0}GM.phase='wave';GM.queue=[];for(let i=0;i<1500;i++){player.inv=9;update();for(const b of balls)if(!seen.has(b)){seen.add(b);const k=npcs.indexOf(b.owner);if(k>=0)n[k]++}}return{n,y:npcs.map(c=>+c.y.toFixed(1))}`);
    ok('Zombies: all four helpers still throw after you stack on their spots',r.n.every(x=>x>1),r);
    const q=await p.E(`${zom}player.x=10;player.z=0;camYaw=0;zomStack();return GM.stacks.size`);ok('Zombies: stacks still go everywhere else',q===1,q);await p.close2()},
  async spinHead(index){for(const[n,w,h]of[['iPhone upright',390,844],['iPhone sideways',844,390],['iPad',1180,820]]){const p=await open({w,h,index,gap:4});await p.E(dress+'return 0');await p.frames(120);
      const head=await p.E(`const v=new V(0,GM.me.y[2],0).project(cam);return(1-v.y)/2`),o=[];for(const f of[head-.08,head,.5,.65]){await p.E('GM.spin=0;return 0');await p.down(1,w*.45,h*f);await p.move(1,w*.45+60,h*f,6);o.push(await p.E('return GM.spin'));await p.up(1)}
      ok(`Snowman, ${n}: a drag turns it just as far by its head as by its belly`,o.every(s=>s>.05&&s<o[3]*1.5&&s>o[3]*.5),o.map(x=>+x.toFixed(2)));await p.close2()}},
  async tray(index){const p=await open({w:844,h:390,index,gap:4});await p.E(dress+'return 0');
    for(const[n,w,h]of[['iPhone sideways',844,390],['iPhone sideways in Safari',750,342],['small iPhone sideways',667,375],['iPhone upright',390,844],['small iPhone upright',375,667],['narrow phone upright',360,780]])for(const side of w>h?[0,1]:[0]){await p.turn(w,h);
      await p.E(`document.body.classList.toggle('lefty',!!${side});for(const k of SNOW_KEYS)GM.wear[k]=Math.min(3,SNOW_PARTS[k].length-2);buildTray();update();return 0`);
      const r=await p.evaluate(()=>{const q=s=>[...document.querySelectorAll(s)].map(e=>e.getBoundingClientRect()),R=q('#tray,#tray button,#ready'),[d]=q('#ready'),[t]=q('#tray');return{off:R.some(b=>b.left<0||b.right>innerWidth),over:t.left<d.right&&d.left<t.right&&t.top<d.bottom&&d.top<t.bottom,t:[t.left,t.right],d:[d.left,d.right]}});
      ok(`Snowman, ${n}${side?', left-handed':''}: the parts are all on the screen, and Done is beside them`,!r.off&&!r.over,r)}await p.close2()},
  async flick(index){const p=await open({w:390,h:844,index,gap:4});await p.E(`$('menu').hidden=true;mode='build';setMap(modeMap());start();for(let i=0;i<5;i++)update();window.BOING=0;const o=sfx.boing;sfx.boing=()=>{BOING++};return 0`);
    await p.down(1,100,600);for(let i=0;i<3;i++){await p.move(1,100,540,3);await p.frames(12);await p.move(1,100,660,3);await p.frames(12);await wait(370)}await p.up(1);const r=await p.E('return[BOING,player.duckT||0]');ok('Snowman: a quick push on the stick makes no jump or duck',!r[0]&&!r[1],r);await p.close2()}});}

// ---- Test levels
{const page=(index,o={})=>open({w:844,h:390,index,gap:5,...o});
// a fresh castle with the first gnome in the sling, and a finger that pulls it back
const sling=async p=>{await p.go('sling');await p.frames(40)},pull=async p=>{await p.down(1,600,180);await p.move(1,440,240,6);await p.frames(1)},look=p=>p.E('return[GM.phase,GM.shots,Math.hypot(...GM.pull)>.9].join()');
Object.assign(T,{
  async L1_slingshot_keeps_its_gnome(index){const p=await page(index);
    await sling(p);await pull(p);ok('slingshot: a pull shows',await look(p)==='aim,0,true',await look(p));await p.up(1);await p.frames(1);ok('slingshot: letting go flings',(await look(p)).startsWith('fly,1'),await look(p));
    await sling(p);await pull(p);await p.cancel();await p.frames(1);ok('slingshot: a pull the system takes away flings nobody',await look(p)==='aim,0,false',await look(p));
    await sling(p);await pull(p);await p.hide();await p.show();await p.up(1);await p.E(`$('play').click();return 0`);await p.frames(2);ok('slingshot: leaving the app in the middle of a pull flings nobody',await look(p)==='aim,0,false',await look(p));
    await sling(p);await pull(p);{const m=await p.mid('#pause');await p.down(2,m.x,m.y);await p.up(2)}await p.up(1);await p.E(`$('play').click();return 0`);await p.frames(2);ok('slingshot: Pause in the middle of a pull flings nobody',await look(p)==='aim,0,false',await look(p));
    await pull(p);await p.up(1);await p.frames(1);ok('slingshot: and the next pull works',(await look(p)).startsWith('fly,1'),await look(p));await p.close2()},
  async L2_slingshot_early_pull(index){const p=await page(index);await sling(p);await p.E(`GM.phase='next';GM.pt=.3;return 0`);await p.down(1,600,180);await p.move(1,570,190,3);await p.frames(20);await p.move(1,410,240,6);await p.frames(1);const a=await look(p);await p.up(1);await p.frames(1);
    ok('slingshot: a pull that starts a moment too early still counts',a==='aim,0,true'&&(await look(p)).startsWith('fly,1'),[a,await look(p)]);await p.close2()},
  async L3_steer_in_the_air(index){const p=await page(index),flick=async()=>{await p.down(1,150,300);await p.move(1,150,262,3);await p.frames(20);await p.move(1,150,258);await p.move(1,150,200)};
    for(const g of['moon','globe']){await p.go(g);await p.E(`for(const c of npcs)c.away=true;player.x=-6;player.z=${g==='moon'?-24:-15};player.inv=99;camYaw=0;joy.lastSwipe=0;${g==='globe'?"GM.phase='warn';GM.sh=.6":''};return 0`);
      await flick();const up=await p.E('return!!player.jumpDir&&player.vy>0');await p.frames(50);await p.move(1,215,262,3);const x=await p.E('return player.x');await p.frames(50);const r=await p.E('return[player.x,player.y>.5,player.gr]');await p.up(1);
      ok(g+': you can steer in the air after a flick jump',up&&r[1]&&!r[2]&&Math.abs(r[0]-x)>2,[up,x,r])}await p.close2()},
  async L4_ceilings(index){const p=await page(index);const jump=(m,x,z)=>p.E(`$('menu').hidden=true;mode='${m==='moon'?'moon':'fight'}';selMap='${m==='moon'?'yard':m}';setMap(modeMap());start();for(const c of npcs)c.away=true;Object.assign(player,{x:${x},z:${z},y:0,gh:0,gr:true,vx:0,vz:0,vy:0,inv:99});for(let i=0;i<5;i++)update();const X=player.x,Z=player.z;let top=0,far=0;doJump();for(let i=0;i<300;i++){update();top=Math.max(top,player.y);far=Math.max(far,Math.hypot(player.x-X,player.z-Z))}return[+top.toFixed(2),+far.toFixed(2),player.gr,Math.abs(X-(${x}))<.1]`);
    for(const[m,x,z,n]of[['moon',1.2,.8,'a moon rock'],['pond',1,.4,"the pond's bridge"],['castle',.6,9.6,'a castle gate']]){const r=await jump(m,x,z);ok('a jump under '+n+' bumps your head and does not throw you aside',r[0]>.05&&r[1]<.2&&r[2]&&r[3],r)}await p.close2()},
  async L5_roll_flick(index){const p=await page(index);await p.go('roll');await p.E('window.SND=0;const o=tone;const b=sfx.boing;sfx.boing=()=>{SND++;b()};return 0');await p.frames(20);await p.down(1,150,310);await p.move(1,150,300);await p.move(1,150,240);await p.frames(2);const a=await p.E('return SND');await p.up(1);await p.E('joy.lastSwipe=0;return 0');await p.down(1,150,240);await p.move(1,150,250);await p.move(1,150,310);await p.frames(2);const b=await p.E('return player.duckT>0');await p.up(1);
    ok('roll it up: a quick push is not a jump or a duck',a===0&&!b,[a,b]);await p.go('moon');await p.frames(20);const c=await p.E('return player.gr');ok('and other games still jump',c,c);await p.close2()},
  async L7_slingshot_in_view(index){const p=await page(index);for(const[n,w,h]of[['iPhone upright',390,844],['iPhone sideways',844,390],['iPad upright',820,1180],['iPad sideways',1180,820]]){await p.turn(w,h);await sling(p);await p.E('GM.n=4;slingBuild();GAMES.sling.down(0,0,0);GAMES.sling.drag(-9,0,-.5);return 0');await p.frames(20);
    const r=await p.E(`const x=(X,Y)=>(new V(X,Y,0).project(cam).x+1)/2*SW,c=slingFace();return[x(c.pts[2].x-.5,c.pts[2].y),x(17.7,1),SW].map(Math.round)`);ok('slingshot: the pulled gnome and the whole last castle are on the screen, '+n,r[0]>=0&&r[1]<=r[2],r)}await p.close2()},
  async L6_roll_click(index){const p=await page(index,{ctx:{hasTouch:false,isMobile:false}});await p.go('roll');await p.frames(20);const r=await p.E(`throwDown();const a=fts.map(f=>f.d.textContent).join();return a`);ok('roll it up: a click does not ask for snow',!r,r);await p.close2()}});}

// ---- Castle siege
{// one snowball from the other team hits you
const HURT=`{const f=npcs.find(c=>c.team===1);player.inv=player.hideT=0;onHit(player,{owner:f,p:player.pts[1].clone(),v:new V(0,0,-9),pw:.5},1)}`;
const FIGHT='sgOpen();for(let i=0;i<60;i++)update();';
const LAST=FIGHT+'player.lives=1;'+HURT+'let n=0;while(!player.gone&&n++<600)update();';
Object.assign(T,{
  // "Switch to someone else?" stayed on the screen in the next game, whichever it was, and its buttons did nothing
  async swapCard(index){const p=await open({w:390,h:844,index});const out=[];
    for(const g of['fight','siege']){await p.go('siege');await p.E(FIGHT+HURT+'for(let i=0;i<30;i++)update();return 0');const on=await p.mid('#swap');
      await p.tap('#pause');await p.tap('#pickBtn');await wait(40);if(g==='siege'){await p.tap('#modes [data-g=war]');await p.tap('#chapters button:nth-child(4)')}else await p.tap('#modes [data-g=fight]');await p.tap('#pickGo');if(g==='siege')await p.tap('#stGo');await p.frames(60);
      const r=await p.E(`return[state,mode,!!(GM&&GM.pick)]`),card=await p.mid('#swap');out.push([on.seen,...r,card.w])}
    ok('siege: the switch card does not follow you into the next game',out.every(o=>o[0]&&o[1]==='play'&&!o[3]&&!o[4])&&out[0][2]==='fight'&&out[1][2]==='siege',out);
    // and it is still there after a look at the settings in the same battle, and still works
    await p.go('siege');await p.E(FIGHT+HURT+'for(let i=0;i<30;i++)update();return 0');await p.tap('#pause');await p.tap('#optBtn');await p.frames(30);await p.tap('#odone');await p.tap('#play');await p.frames(5);const m=await p.mid('#swap button:nth-of-type(2)');if(m&&m.w)await p.tapAt(m.x,m.y);
    const r=await p.E(`return[player!==GM.main,!GM.pick,$('swap').hidden]`);ok('siege: the switch card still works after a look at the settings',r.every(Boolean),r);await p.close2()},
  // out of lives: snow kept spraying from the spot where your gnome had already left, until you picked somebody
  async goneSpray(index){const p=await open({index});await p.go('siege');
    const r=await p.E(LAST+`const gone=!!player.gone,x=player.x;let k=0;const was=splat.n;for(let i=0;i<120&&player.gone;i++){for(const q of parts)q.was=q.life;update();if(parts.filter(q=>q.life>q.was&&Math.hypot(q.m.position.x-x,q.m.position.z-player.z)<2).length>5)k++}return{gone,k}`);
    ok('siege: no snow sprays where your gnome went home',r.gone&&r.k<5,r);await p.close2()},
  // and the Throw button still threw snowballs from there, with nobody standing there
  async goneThrow(index){const p=await open({index});await p.go('siege');const a=await p.E(LAST+`return[!!player.gone,player.ammo,!!GM.pick]`);
    const m=await p.mid('#bThrow');await p.down(2,m.x,m.y);await p.steps(10);await p.up(2);const b=await p.E(`return[balls.filter(b=>b.owner===player).length,player.ammo]`);
    ok('siege: a gnome who went home throws no snowballs',a[0]&&a[2]&&!b[0]&&b[1]===a[1],{a,b});
    // the next gnome throws right away
    const s=await p.mid('#swap button:nth-of-type(1)');await p.tapAt(s.x,s.y);const c=await p.E('return[player.leaving||0,player.ammo]');await p.down(2,m.x,m.y);await p.steps(10);await p.up(2);const d=await p.E('return player.ammo');ok('siege: and the next one throws right away',!c[0]&&d===c[1]-1,{c,d});await p.close2()}});}

// ---- every game
{Object.assign(T,{
  async balls(index){const p=await open({index});await p.go('fight',null,"selMap='yard';diff='normal';");
    const r=await p.E(`for(let i=0;i<60*20&&(i<900||balls.length<4);i++)update();matchT=.001;update();const n=balls.length,at=balls.map(b=>b.p.clone()),L=balls.slice(),sc=teamScore.join();for(let i=0;i<30;i++)update();const hang=L.filter((b,i)=>balls.includes(b)&&b.p.distanceTo(at[i])<.05).length;for(let i=0;i<240;i++)update();return{state,n,hang,left:balls.length,same:sc===teamScore.join()}`);
    ok('snowballs in the air come down when the game ends',r.state==='over'&&r.n>0&&!r.hang&&!r.left&&r.same,r);await p.close2()},
  async street(index){const p=await open({index});await p.go('street');let r=await p.E(`for(let i=0;i<30;i++)update();matchT=.001;update();return[...$('rank').children].map(d=>d.textContent)`);
    ok('the end card of Street lists its two teams',r.length===2,r);
    await p.go('fight',null,"selMap='yard';");r=await p.E(`for(let i=0;i<30;i++)update();myPts=1;matchT=.001;update();const a=$('resSub').textContent;return[a,$('rank').children.length]`);
    ok('and Fight still lists four',r[1]===4,r);ok('1 point, not 1 points',/scored 1 point\b/.test(r[0]),r);await p.close2()}});}

// ---- Play together
{// a stand-in for the link: every message that goes out is kept in OUT
const wire=`window.OUT=[];NET.room={j:(m,to)=>OUT.push([m,to]),s(){},i(){},leave(){}};`;
const host=ids=>`${wire}NET.role=1;NET.code=[1,2,3,4];for(const id of ${JSON.stringify(ids)}){netGot({k:'knock',v:NET_V,pic:'🦊',look:lookPack(),n:'',tok:null},id);netAdmit(id)}`;
const friend=(o='')=>`${wire}NET.role=2;NET.code=[1,2,3,4];netGot({k:'host',v:NET_V,pic:'🐻'},'h');netGot({k:'yes',tok:'t',pic:'🐧',n:''},'h');netGot({k:'start',tc:[0,1,2,6],mode:'fight',map:'yard',hill:'park',eve:false,diff:'easy',sp:1,t:60,pk:[],piles:[],${o}},'h');netGot({k:'hum',h:[[0,'🐻',0,''],[1,'🐧',0,''],[2,'🦊',0,'']],me:1},'h');`;
// what the host sends 20 times a second: where everybody is. o: {id:{ep,down}}, gone: ids that are not there any more
const snap=(t,o={},gone=[])=>`{const L=chars.filter(c=>!${JSON.stringify(gone)}.includes(c.id)),O=${JSON.stringify(o)},a=new Int16Array(4+L.length*ROW);a[0]=${t}&0xffff;a[1]=${t}>>16;a[2]=L.length;L.forEach((c,i)=>{const q=O[c.id]||{};a.set([c.id|(q.down?256:0),1,c.x*100,c.y*100,c.z*100,c.a*1e4,q.ep||1,c.ammo|(10<<8)],4+i*ROW)});netSnap(a.buffer)}`;
Object.assign(T,{
  async pausedFriend(index){const p=await open({index});await p.E(friend());const ball=i=>`netGot({k:'ball',i:${i},o:5,p:[0,2,${i}/9],v:[0,3,1],s:1,f:0,g:0,w:0},'h');`;
    const live=await p.E(ball(1)+'return balls.length');ok("friend: snowballs of others fly while you play",live===1,live);await p.E('balls.length=0;return 0');
    await p.tap('#pause');let s='';for(let i=2;i<60;i++)s+=ball(i);await p.E(s);await p.tap('#play');const r=await p.E('return[state,balls.length]');ok('friend: no pile of old snowballs in the air after a pause',r[0]==='play'&&r[1]===0,r);
    await p.E('balls.length=0;return 0');await p.hide();await p.E(s);await p.show();const w=await p.E('return[state,balls.length]');ok('friend: nor after switching apps',w[0]==='play'&&w[1]===0,w);await p.close2()},
  async heldThrow(index){const p=await open({index});await p.E(friend()+snap(100)+snap(150)+'for(let i=0;i<20;i++)update();return 0');const m=await p.mid('#bThrow');await p.down(5,m.x,m.y);await p.steps(70);const a=await p.E('return[holding,charge>=1,player.state]');ok('friend: holding Throw charges it',a.join()==='true,true,up',a);
    await p.E(`netGot({k:'hit',i:9,c:1,o:5,w:'body',p:[player.x,1,player.z],v:[9,0,0],u:1,n:0,st:1,s:[0,1,0,0],l:10,f:0,g:0,q:0},'h');`+snap(200,{1:{down:1}})+`for(let i=0;i<48;i++)update();`+snap(900,{1:{ep:2}})+snap(950,{1:{ep:2}})+'for(let i=0;i<70;i++)update();return 0');
    const up=await p.E('return[player.state,holding]');await p.up(5);const r=await p.E(`return[OUT.filter(q=>q[0].k==='throw').length,bT.classList.contains('full'),bT.style.getPropertyValue('--c')]`);ok('friend: a Throw held through a knockdown still throws',up[0]==='up'&&r[0]===1,[up,r]);ok('friend: and the button goes dark again',!r[1]&&+r[2]===0,r);
    // out of lives in a street fight: you take over a teammate, and nothing stays lit
    await p.steps(60);await p.E('player.ammo=5;return 0');await p.down(6,m.x,m.y);await p.steps(70);await p.E(`netGot({k:'hum',h:[[0,'🐻',0,''],[9,'🐧',0,'']],me:9},'h')`);await p.up(6);const q=await p.E(`return[player.id,holding,bT.classList.contains('full'),+bT.style.getPropertyValue('--c')]`);ok('friend: nothing stays lit when you become somebody else',q.join()==='9,false,false,0',q);await p.close2()},
  async tags(index){const p=await open({index});await p.E(friend()+snap(100)+snap(150)+'for(let i=0;i<10;i++)frame(last+17);return 0');const see=`return tags.filter(o=>o.d.style.visibility!=='hidden').map(o=>o.d.textContent).join()`,vis=`for(const o of tags){o.c.x=player.x;o.c.z=player.z}0;`;
    const a=await p.E(`return tags.map(o=>o.d.textContent).join()`);await p.E(snap(200,{},[2])+snap(250,{},[2])+'for(let i=0;i<20;i++)frame(last+17);return 0');const b=await p.E(`return tags.filter(o=>!chars.includes(o.c)&&o.d.style.visibility!=='hidden').map(o=>o.d.textContent).join()`);
    ok("a friend's picture leaves together with the gnome",a.includes('🦊')&&!b,[a,b]);await p.close2()},
  async backLate(index){const p=await open({index});await p.E(host(['a'])+`$('menu').hidden=true;mode='fight';selMap='yard';setMap(modeMap());start();for(let i=0;i<30;i++)update();window.TOK=NET.peers.get('a').tok;netGone('a');teamScore=[3,1,0,0];matchT=.01;update();0`);
    const r=await p.E(`const st=state;OUT.length=0;netGot({k:'knock',v:NET_V,pic:'🦊',look:lookPack(),n:'',tok:TOK},'a2');return[st,OUT.filter(q=>q[1]==='a2').map(q=>q[0].k),(OUT.find(q=>q[0].k==='end')||[{}])[0].s]`);ok('host: a friend who comes back after the end gets the end card',r[0]==='over'&&r[1].includes('end')&&r[2]&&r[2][0]===3,r);
    const again=await p.E(`OUT.length=0;start();return OUT.filter(q=>q[1]==='a2').map(q=>q[0].k)`);ok('host: and is in the next match',again.includes('start')&&again.includes('hum'),again);await p.close2()},
  async seats(index){const p=await open({index});const r=await p.E(host(['a','b','c'])+`$('menu').hidden=true;mode='fight';selMap='yard';setMap(modeMap());start();for(let i=0;i<30;i++)update();netGone('a');OUT.length=0;netGot({k:'knock',v:NET_V,pic:'🦊',look:lookPack(),n:'',tok:null},'a2');netAdmit('a2');
      const back=OUT.filter(q=>q[1]==='a2').map(q=>q[0].k);OUT.length=0;netGot({k:'knock',v:NET_V,pic:'🐸',look:lookPack(),n:'',tok:null},'d');netAdmit('d');return{back,fifth:OUT.filter(q=>q[1]==='d').map(q=>q[0].k),n:[...NET.peers.values()].filter(q=>q.ok).length,mine:chars.filter(c=>c.peer).length}`);
    ok('host: a friend who opened the game anew gets back in',r.back.includes('yes')&&r.back.includes('start'),r);ok('host: but a fifth person does not',r.fifth.join()==='no'&&r.n===3&&r.mine===3,r);await p.close2()},
  async wentHome(index){const p=await open({index});
    // sent home from ten places in the street: everybody finds the door
    const n=await p.E(host(['a','b'])+`NET.npc=false;$('menu').hidden=true;mode='street';setMap(modeMap());const out=[];for(let k=0;k<10;k++){start();for(let i=0;i<30;i++)update();const c=player;c.x=(k%2?-1:1)*(1+k%4);c.z=-50+k*11;pushOut(c,.45);c.y=c.gh=groundAt(c.x,c.z,2);setPose(c,1);c.prev.forEach((q,i)=>q.copy(c.pts[i]));c.lives=1;c.inv=c.hideT=0;const o=chars.find(n=>n.team!==c.team);
      onHit(c,{p:c.pts[1].clone(),v:new V(9,0,0),owner:o},'body');for(let i=0;i<1200&&!c.gone;i++)update();out.push(c.gone?1:0)}return out`);ok('host: sent home for good, the gnome finds the door',!n.includes(0),n);
    const r=await p.E(`start();for(let i=0;i<30;i++)update();const c=player,d=DOORS[0];c.x=d[0]-Math.sign(d[0])*2;c.z=d[1];setPose(c,1);c.prev.forEach((q,i)=>q.copy(c.pts[i]));c.lives=1;c.inv=c.hideT=0;const o=chars.find(n=>n.team!==c.team);onHit(c,{p:c.pts[1].clone(),v:new V(9,0,0),owner:o},'body');for(let i=0;i<900;i++)update();return[state,!!player.gone,parts.filter(q=>q.life>0).length,matchT|0]`);
    ok('host: no endless burst of snow at the door',r[0]==='play'&&r[1]&&r[2]<120,r);
    await p.E('player.ammo=5;balls.length=0;return 0');const m=await p.mid('#bThrow');await p.tapAt(m.x,m.y);const t=await p.E('return[state,balls.length,player.ammo]');ok('host: and nobody throws from behind the door',t[0]==='play'&&t[1]===0,t);await p.close2()},
  async nobodyThere(index){const p=await open({index});let r=await p.E(host([])+`NET.npc=false;$('menu').hidden=true;mode='fight';selMap='yard';setMap(modeMap());start();for(let i=0;i<60;i++)update();return chars.length`);ok('host: Just us with nobody there still has somebody to play with',r===16,r);
    r=await p.E(`netGot({k:'knock',v:NET_V,pic:'🦊',look:lookPack(),n:'',tok:null},'a');netAdmit('a');for(let i=0;i<30;i++)update();const late=[chars.length,chars.filter(c=>c.peer).length];start();return[...late,chars.length,chars.filter(c=>c.peer).length]`);ok('host: a late friend gets in, and the next match is just you two',r.join()==='16,1,2,1',r);await p.close2()},
  async linkTap(index){const p=await open({index});await p.route('**/link.js',r=>r.fulfill({contentType:'text/javascript',body:'export const joinRoom=()=>({makeAction:()=>({send:async()=>{},onMessage(){}}),onPeerJoin(){},onPeerLeave(){},onError(){},leave:async()=>{}})'}));await p.route('**/backup.js',r=>r.fulfill({contentType:'text/javascript',body:'export const seenReset=()=>{},watchedPeer=()=>undefined,seen={me:{},them:{}},backup=async()=>({look(){},leave(){},boards:()=>[0,0]})'}));
    await p.go('run');await p.evaluate(()=>{location.hash='#join=1-2-3-4'});await p.waitForFunction(()=>!document.getElementById('crew').hidden);const a=await p.E('return state');ok('a join link opened during a game pauses it',a==='paused',a);
    await p.tap('#crBack');await p.tap('#crBack');await p.tap('#play');const b=await p.E(`return[state,mode,$('menu').hidden,$('pick').hidden,$('hud').hidden]`);ok('and you can go back to your game',b.join()==='play,run,true,true,false',b);await p.close2()},
  async ownPicks(index){const p=await open({index});const r=await p.E(`diff='easy';selMap='forest';pickUI();`+friend(`diff:'hard',eve:true,mode:'ctf'`)+snap(100)+`for(let i=0;i<10;i++)update();const g=[diff,eve];netGot({k:'bye'},'h');return{g,after:[diff,eve,selMap,mode,state,!$('menu').hidden]}`);
    ok("friend: after the game your own picks are back, not the host's",r.g.join()==='hard,true'&&r.after.join()==='easy,false,forest,run,menu,true',r);await p.close2()},
});}

// ---- cards and the top row
{Object.assign(T,{
  // Story on an upright phone: the emote tray ran off the right side
  async emotesFit(index){const p=await open({w:390,h:844,index,gap:4});await p.go('war');for(const[w,h,big,map]of[[390,844,0,0],[375,667,1,0],[360,740,0,1]]){await p.turn(w,h);await p.E(`OPT.text=${big};optUI();$('hud').classList.toggle('bigmap',${!!map});$('emoTray').hidden=true;$('emo').click();return 0`);await wait(250);
      const r=await p.evaluate(()=>[...document.querySelectorAll('#emoTray button')].filter(b=>{const q=b.getBoundingClientRect(),x=q.x+q.width/2,t=x<innerWidth&&document.elementFromPoint(x,q.y+q.height/2);return q.right<=innerWidth&&q.bottom<=innerHeight&&(t===b||b.contains(t))}).length);
      ok(`Story, ${w} wide${big?', big text':''}${map?', big map':''}: all 6 emotes can be tapped`,r===6,r)}await p.close2()},
  // Story: the emote button, or the map, covered your team's score
  async scoreClear(index){const p=await open({w:820,h:1180,index,gap:4});await p.go('war');for(const[w,h,big,map,left]of[[820,1180,0,1,0],[820,1180,0,1,1],[744,1133,1,1,0],[667,375,1,0,0]]){await p.turn(w,h);await p.E(`OPT.text=${big};OPT.hand=${left};optUI();$('hud').classList.toggle('bigmap',${!!map});return 0`);await wait(60);
      const r=await p.evaluate(()=>{const b=i=>document.getElementById(i).getBoundingClientRect(),S=b('score');return[['emo','obj','pause'].filter(i=>{const q=b(i);return Math.min(q.right,S.right)-Math.max(q.left,S.left)>2&&Math.min(q.bottom,S.bottom)-Math.max(q.top,S.top)>2}).join(),S.width>0]});
      ok(`Story, ${w}x${h}${big?', big text':''}${left?', buttons on the left':''}: nothing covers the score`,!r[0]&&r[1],r)}await p.close2()},
  // Move my buttons after a game that hides some of them
  async adjustShows(index){const p=await open({w:844,h:390,index,gap:4});for(const m of['sling','build','bowl','fight']){await p.go(m);await p.E(`$('pause').click();$('optBtn').click();showSet('buttons','size');$('adjBtn').click();return 0`);
      const r=await p.evaluate(()=>['bThrow','bScoop','stick','ammo'].filter(i=>document.getElementById(i).offsetWidth>0).join());ok(`Move my buttons after ${m}: Throw, Scoop, the stick, and the snowballs are there`,r==='bThrow,bScoop,stick,ammo',r);
      if(m==='sling'){const a=await p.mid('#bThrow');await p.down(1,a.x,a.y);await p.move(1,a.x-150,a.y-60,4);await p.up(1);const b=await p.mid('#bThrow');ok('and Throw follows the finger',a.w>0&&Math.abs(b.x-a.x+150)<12,[a.x,b.x])}
      await p.E(`$('adjReset').click();$('adjDone').click();$('odone').click();return 0`)}await p.close2()},
  // buttons moved with the device one way must still be on the screen the other way
  async movedStay(index){const p=await open({w:844,h:390,index,gap:4});const off=()=>p.evaluate(()=>['bThrow','bScoop'].map(i=>{const b=document.getElementById(i).getBoundingClientRect();return[i,Math.round(Math.max(0,b.right-innerWidth,b.bottom-innerHeight,-b.left,-b.top))]}).filter(q=>q[1]>2).join(' '));
    for(const[a,b,n]of[[[844,390],[390,844],'moved sideways, then held upright'],[[390,844],[844,390],'moved upright, then held sideways']]){await p.turn(...a);await p.E(`$('optBtn').click();showSet('buttons','size');$('adjBtn').click();return 0`);
      for(const[id,x,y]of[['#bThrow',a[0]-2,a[1]-2],['#bScoop',a[0]-2,a[1]*.4]]){const m=await p.mid(id);await p.down(1,m.x,m.y);await p.move(1,x,y,4);await p.up(1)}
      await p.E(`$('adjDone').click();$('odone').click();return 0`);await p.go('fight');await p.turn(...b);const r1=await off();ok('buttons '+n+' in the middle of a game: on the screen',!r1,r1);
      await p.E(`$('pause').click();$('toMenu').click();return 0`);await p.turn(...a);await p.turn(...b);await p.go('fight');const r2=await off();ok('buttons '+n+' before a game: on the screen',!r2,r2);await p.E(`$('pause').click();$('toMenu').click();LAYOUT={};optUI();return 0`)}await p.close2()},
  // Join a game: every picture can be tapped. The panel only scrolls up and down, so nothing may stick out sideways
  async picturesFit(index){const p=await open({w:390,h:844,index,gap:4});await p.E(`$('crewBtn').click();$('crFind').click();return 0`);for(const[w,h,big]of[[390,844,1],[375,667,1],[360,740,1],[320,693,0]]){await p.turn(w,h);await p.E(`OPT.text=${big};optUI();return 0`);await wait(60);
      const r=await p.evaluate(()=>{const c=document.querySelector('#crew .card').getBoundingClientRect(),L=[...document.querySelectorAll('#crPad button')];return[L.length,L.filter(b=>{const q=b.getBoundingClientRect();return q.right>c.right||q.right>innerWidth}).length]});ok(`Join a game, ${w} wide${big?', big text':''}: no picture sticks out of the card`,r[0]>8&&!r[1],r)}await p.close2()}});}

// ---- the second round
Object.assign(T,{
  // two fingers on two buttons of the first screen: only the first one that lifts counts. Both used to: the game ran behind the sticker book
  async twoButtons(index){const p=await open({w:390,h:844,index});for(const[a,b]of[['#bookBtn','#dadBtn'],['#dadBtn','#bookBtn'],['#play','#ezBtn']]){const m=await p.mid(a),n=await p.mid(b);await p.down(1,m.x,m.y);await p.down(2,n.x,n.y);await p.up(2);await p.up(1);await wait(60);
      const r=await p.E(`const ov=[...document.querySelectorAll('.ov')].filter(o=>o.checkVisibility()).map(o=>o.id);return[state,ov.join()]`);ok(`two fingers on ${a} and ${b}: one thing opens`,r[0]==='play'&&!r[1]||r[0]==='menu'&&r[1]&&!r[1].includes(','),r);
      await p.E(`for(const o of['book','pick'])$(o).hidden=true;if(state==='play')$('pause').click();$('toMenu').click();return 0`);await wait(30)}
    {const m=await p.mid('#lookBtn'),n=await p.mid('#howBtn');await p.down(1,m.x,m.y);await p.down(2,n.x,n.y);await p.up(2);await wait(60);await p.up(1);await wait(60);const r=await p.E(`return[!$('opts').hidden,$('looks').hidden]`);ok('two fingers on My gnome and How to play: only How to play opens',r[0]&&r[1],r);await p.E(`$('looks').hidden=true;tuneOn(false);return 0`)}
    // the thumb on the stick, and a button with another finger: still works
    await p.go('fight');await p.steps(20);await p.down(3,90,560);const e=await p.mid('#emo');await p.tapAt(e.x,e.y,4);const r=await p.E(`return!$('emoTray').hidden&&joy.id!==null`);ok('and a button still works with the thumb on the stick',r,r);await p.close2()},
  async evening(index){const p=await open({index,w:844,h:390});
    await p.go('koth');await p.frames(5);const st=()=>p.E("return [eve,state,PICK&&PICK.eve,[...$('when').children].findIndex(b=>b.classList.contains('on'))]");
    await p.E("$('pause').click();$('pickBtn').click();return 0");const s0=await st();
    await p.E("$('when').children[1].click();return 0");const a=await st();ok('evening: a pick behind a pause waits',s0[1]==='paused'&&a[0]===false&&a[3]===1,JSON.stringify([s0,a]));
    await p.E("$('pickBack').click();$('play').click();return 0");await p.frames(5);const c=await st();ok('evening: Back leaves the paused match in daylight',c[1]==='play'&&c[0]===false,JSON.stringify(c));
    await p.E("$('pause').click();$('pickBtn').click();$('when').children[1].click();$('pickGo').click();return 0");await p.frames(5);const b=await st();ok('evening: New game uses it',b[0]===true&&b[1]!=='paused',JSON.stringify(b));
    ok('evening: no errors',!p.errs.length,p.errs.join('|').slice(0,200));await p.close2()},
  async hopWords(index){const p=await open({index,w:844,h:390});
    const w=f=>p.E(`OPT.flick=${f};optUI();return document.querySelector('[data-k=hHop] .touch').textContent`);
    const r=[await w(0),await w(1),await w(2)];ok('hopWords: no flick is taught with Button',!/flick/i.test(r[0])&&/Jump/.test(r[0])&&/Flick/.test(r[1])&&/Flick/.test(r[2]),JSON.stringify(r));
    ok('hopWords: no errors',!p.errs.length,p.errs.join('|').slice(0,200));await p.close2()},
  // Scoop, then Throw at once, with a mouse, a key, or both thumbs: still held means it winds up
  async heldAfterScoop(index){const p=await open({index});await p.go('fight');const set=`npcs.forEach(n=>n.brain.cd=1e9);player.ammo=0;player.inv=99;balls.length=0;updAmmo();`,end=`const r=[holding,charge>.3,balls.length];keys.KeyF=scoopHeld=false;return r`;
    let r=await p.E(set+`doScoop();for(let i=0;i<4;i++)update();MS.free=true;msDown({button:0,preventDefault(){}});for(let i=0;i<50;i++)update();`+end);ok('a held mouse winds up after a scoop',r.join()==='true,true,0',r);
    r=await p.E(`dispatchEvent(new MouseEvent('mouseup',{button:0}));return[holding,balls.length]`);ok('and throws when it is let go',r.join()==='false,1',r);
    r=await p.E(set+`doScoop();for(let i=0;i<4;i++)update();msDown({button:0,preventDefault(){}});update();dispatchEvent(new MouseEvent('mouseup',{button:0}));let n=0;for(let i=0;i<40;i++){update();n=Math.max(n,balls.length)}return[holding,n]`);ok('a quick click after a scoop tosses',r.join()==='false,1',r);
    await p.E(set+'return 0');const a=await p.mid('#bScoop'),b=await p.mid('#bThrow');await p.down(1,a.x,a.y);await p.down(2,b.x,b.y);await p.steps(60);r=await p.E('return[holding,charge>.3]');ok('Scoop held with one thumb, Throw winds up with the other',r.join()==='true,true',r);await p.up(2);await p.up(1);r=await p.E('return[holding,balls.length,scoopHeld]');ok('and throws',r.join()==='false,1,false',r);await p.close2()},
  // joining a friend out of a family mode: your own picks come back, not Cocoa Run
  async familyPicks(index){const p=await open({index});for(const k of['ez','dad','bro']){const r=await p.E(`ezOff();dadOff();kinOff();mode='koth';selHill='pond';diff='hard';setMap(modeMap());$('${k}Btn').click();for(let i=0;i<5;i++)update();$('pause').click();window.OUT=[];NET.room={j(){},s(){},i(){},leave(){}};NET.role=2;NET.code=[1,2,3,4];netGot({k:'host',v:NET_V,pic:'🐻'},'h');netGot({k:'yes',tok:'t',pic:'🐧',n:''},'h');
      netGot({k:'start',tc:[0,1,2,6],mode:'fight',map:'yard',hill:'park',eve:false,diff:'easy',sp:1,t:60,pk:[],piles:[]},'h');for(let i=0;i<5;i++)update();const g=mode;netGot({k:'bye'},'h');return[g,mode,diff,selHill,state]`);ok(`friend: your own picks are back after ${k} and a friend's game`,r.join()==='fight,koth,hard,pond,menu',r)}await p.close2()},
  // the Story card on a sideways phone: its only button was out of sight, below the words
  async storyCard(index){const p=await open({w:874,h:402,index});for(const[m,x]of[['war','CH=0;'],['war','CH=2;'],['siege','']])for(const[w,h]of[[874,402],[667,375]]){await p.turn(w,h);await p.E(`$('menu').hidden=$('over').hidden=true;mode='${m}';${x}setMap(modeMap());start();return 0`);await wait(350);const b=await p.mid('#stGo'),r=await p.evaluate(()=>{const q=document.getElementById('stGo').getBoundingClientRect(),c=document.querySelector('#story .card');c.scrollTop=1e4;const n=document.getElementById('stN').getBoundingClientRect(),q2=document.getElementById('stGo').getBoundingClientRect();return[q.top>=0&&q.bottom<=innerHeight,n.bottom<=q2.top+2]});
      ok(`${m} ${x} ${w} wide: Charge is in sight, and all words can be read`,b.seen&&r[0]&&r[1],[b,r])}await p.close2()},
});

const[,,index,only]=process.argv,L=Object.keys(T).filter(k=>!only||only.split(',').includes(k)),ix=index&&index!=='-'?index:undefined;
// three at a time
await Promise.all([0,1,2].map(async()=>{while(L.length){const k=L.shift();try{await T[k](ix)}catch(e){ok(k+' ran to the end',false,e.message.slice(0,300))}}}));
await done();
