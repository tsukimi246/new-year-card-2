'use strict';
(()=>{
 const $=s=>document.querySelector(s), dialog=$('#miniDialog'), title=$('#miniTitle'), status=$('#miniStatus'), body=$('#miniBody'), reset=$('#miniReset');let active='',clean=()=>{};const icon=name=>'<svg aria-hidden="true" viewBox="0 0 64 64"><use href="#i-'+name+'"/></svg>', yes=()=>window.holidaySound?.sparkle();
 const labels={sumo:'Снежное сумо',slingshot:'Подарочный выстрел',reindeer:'Слизарио: оленья упряжка',piano:'Новогодняя музыкальная студия'};
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const msg=t=>status.textContent=t;
 function record(key,score,low=false){try{let old=Number(localStorage.getItem('winter2-'+key)||0);let best=low?(old?Math.min(old,score):score):Math.max(old,score);localStorage.setItem('winter2-'+key,best);return best}catch{return score}}
 function open(k){clean();active=k;title.textContent=labels[k];body.innerHTML='';msg('');if(!dialog.open)dialog.showModal();games[k]();}
 function close(){clean();clean=()=>{};active='';if(dialog.open)dialog.close()}
 document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>open(b.dataset.game));$('#miniClose').onclick=close;dialog.addEventListener('close',()=>{clean();clean=()=>{};active=''});reset.onclick=()=>{if(active)open(active)};
 function makeGrid(cols){let el=document.createElement('div');el.className='mini-grid';el.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';body.append(el);return el}
 function tile(label){let b=document.createElement('button');b.type='button';b.className='mini-tile';b.setAttribute('aria-label',label);return b}
 const games={
 };
 // Extra games share the same dialog, but each cleans up its own controls and animation.
 function stage(label,height=330){
  const arena=document.createElement('div');arena.className='mini-arena';arena.style.height=height+'px';const c=document.createElement('canvas');c.tabIndex=0;c.setAttribute('aria-label',label);arena.append(c);body.append(arena);const w=Math.max(280,arena.clientWidth||480),h=arena.clientHeight||height;c.width=w;c.height=h;return {arena,c,g:c.getContext('2d'),w,h}
 }
 function disk(g,x,y,r,color){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill()}
 function giftBox(g,x,y,size,color='#b34c43'){g.save();g.translate(x,y);g.fillStyle=color;g.fillRect(-size/2,-size/2,size,size);g.fillStyle='#f0cb78';g.fillRect(-2,-size/2,4,size);g.fillRect(-size/2,-2,size,4);g.strokeStyle='#e7bb72';g.strokeRect(-size/2,-size/2,size,size);g.restore()}
 function snowy(g,w,h){g.fillStyle='#163a4d';g.fillRect(0,0,w,h);g.fillStyle='#d5e7ee';g.fillRect(0,h*.74,w,h*.26);for(let i=0;i<38;i++)disk(g,(i*71)%w,(i*43)%h,1.3,'#e5f1f3a0')}
 function keyControls(c,keys){
  // Physical positions work regardless of the current keyboard layout.
  const codes={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'arrowup',ArrowDown:'arrowdown',ArrowLeft:'arrowleft',ArrowRight:'arrowright',Space:' '};
  const russian={'ц':'w','ф':'a','ы':'s','в':'d'};
  const legacy={87:'w',65:'a',83:'s',68:'d',38:'arrowup',40:'arrowdown',37:'arrowleft',39:'arrowright',32:' '};
  const keyOf=e=>codes[e.code]||legacy[e.keyCode||e.which]||russian[(e.key||'').toLowerCase()]||(e.key||'').toLowerCase();
  const valid=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '];
  const press=e=>{const k=keyOf(e);if(valid.includes(k)){e.preventDefault();keys.add(k)}};
  const release=e=>{const k=keyOf(e);if(valid.includes(k)){e.preventDefault();keys.delete(k)}};
  const blur=()=>keys.clear();window.addEventListener('keydown',press,true);window.addEventListener('keyup',release,true);document.addEventListener('keydown',press,true);document.addEventListener('keyup',release,true);window.addEventListener('blur',blur);c.focus({preventScroll:true});
  return()=>{window.removeEventListener('keydown',press,true);window.removeEventListener('keyup',release,true);document.removeEventListener('keydown',press,true);document.removeEventListener('keyup',release,true);window.removeEventListener('blur',blur);keys.clear()}
 }
 function mobilePad(keys,bindings,name){const pad=document.createElement('div');pad.className='touch-pad';pad.setAttribute('aria-label',name);Object.entries(bindings).forEach(([label,k])=>{let b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',name+' '+label);b.onpointerdown=e=>{e.preventDefault();keys.add(k);try{b.setPointerCapture(e.pointerId)}catch{}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(k);pad.append(b)});return pad}
 games.sumo=()=>{
  const {c,g,w,h}=stage('Снежное сумо: WASD против стрелок',305),keys=new Set(),unbind=keyControls(c,keys);
  const controls=document.createElement('div');controls.className='sumo-controls';controls.append(mobilePad(keys,{'↑':'w','←':'a','↓':'s','→':'d'},'Красный'),mobilePad(keys,{'↑':'arrowup','←':'arrowleft','↓':'arrowdown','→':'arrowright'},'Синий'));body.append(controls);
  const radius=Math.min(w,h)*.42,center={x:w/2,y:h/2},r=18,players=[{color:'#b94342',wins:0},{color:'#397b9b',wins:0}];let until=0,frame=0,last=performance.now(),done=false,round=1;
  function place(){players.forEach((p,i)=>{p.x=center.x+(i?1:-1)*radius*.48;p.y=center.y;p.vx=p.vy=0});until=performance.now()+850}
  place();
  function draw(){snowy(g,w,h);disk(g,center.x,center.y,radius+8,'#92c4d5');disk(g,center.x,center.y,radius,'#e9f4f6');g.strokeStyle='#8da6b6';g.lineWidth=2;g.beginPath();g.arc(center.x,center.y,radius*.7,0,Math.PI*2);g.stroke();g.strokeStyle='#9fb7c3';g.setLineDash([6,7]);g.beginPath();g.moveTo(center.x,center.y-radius);g.lineTo(center.x,center.y+radius);g.stroke();g.setLineDash([]);
   players.forEach(p=>{disk(g,p.x+2,p.y+5,r,'#46667444');disk(g,p.x,p.y,r,p.color);disk(g,p.x,p.y-7,8,'#e9c69e');g.fillStyle='#f7e8d0';g.fillRect(p.x-15,p.y+1,30,4);g.fillStyle=p.color;g.beginPath();g.moveTo(p.x-10,p.y-11);g.lineTo(p.x,p.y-26);g.lineTo(p.x+10,p.y-11);g.fill();disk(g,p.x,p.y-26,3,'#fffae9')})
  }
  function finish(i){players[i].wins++;yes();if(players[i].wins>=3){done=true;msg((i?'Синий':'Красный')+' победил со счётом '+players[0].wins+' : '+players[1].wins+'!')}else{round++;place();msg('Раунд '+round+' · '+players[0].wins+' : '+players[1].wins)}}
  function loop(now){let dt=Math.min(.04,(now-last)/1000);last=now;if(!done&&now>until){players.forEach((p,i)=>{let l=i?'arrowleft':'a',rr=i?'arrowright':'d',u=i?'arrowup':'w',d=i?'arrowdown':'s';let dx=Number(keys.has(rr))-Number(keys.has(l)),dy=Number(keys.has(d))-Number(keys.has(u)),n=Math.hypot(dx,dy)||1;p.vx+=dx/n*520*dt;p.vy+=dy/n*520*dt;p.vx*=Math.pow(.12,dt);p.vy*=Math.pow(.12,dt);p.x+=p.vx*dt;p.y+=p.vy*dt;});let a=players[0],b=players[1],dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy)||.01;if(dist<2*r){let nx=dx/dist,ny=dy/dist,over=2*r-dist;a.x-=nx*over*.5;a.y-=ny*over*.5;b.x+=nx*over*.5;b.y+=ny*over*.5;const impact=Math.max(70,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny+68);a.vx-=nx*impact*.6;a.vy-=ny*impact*.6;b.vx+=nx*impact*.6;b.vy+=ny*impact*.6;}
  const outside=players.map(p=>Math.hypot(p.x-center.x,p.y-center.y)>radius+r*.3);if(outside[0]&&outside[1]){place();msg('Оба вылетели! Повтор раунда.')}else if(outside[0])finish(1);else if(outside[1])finish(0)}
  draw();if(!done)frame=requestAnimationFrame(loop)}
  msg('Красный: WASD. Синий: стрелки. До трёх побед.');frame=requestAnimationFrame(loop);clean=()=>{cancelAnimationFrame(frame);unbind()}
 };
 games.reindeer=()=>{
  const {c,g,w,h}=stage('Оленья упряжка, управляется указателем и стрелками',335),keys=new Set(),unbind=keyControls(c,keys);
  let frame=0,last=performance.now(),score=0,done=false,angle=0,aim={x:w*.8,y:h*.5},player={x:w*.3,y:h*.5,a:0,path:[],length:2,color:'#ad714a'},bots=[{x:w*.7,y:h*.23,a:2.6,path:[],length:3,color:'#89715b'},{x:w*.72,y:h*.75,a:-2.6,path:[],length:3,color:'#a38357'}],food=[];
  const spawn=()=>({x:16+Math.random()*(w-32),y:16+Math.random()*(h-32)});for(let i=0;i<17;i++)food.push(spawn());
  function steer(e){let r=c.getBoundingClientRect();aim={x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height}}c.addEventListener('pointermove',steer);c.addEventListener('pointerdown',steer);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function segments(p){const a=[];let cursor=0,last=p;for(const pos of p.path){cursor+=distance(last,pos);last=pos;if(cursor>=23*(a.length+1)){a.push(pos);if(a.length>=p.length)break}}return a}
  function move(p,desired,dt,speed){let delta=Math.atan2(Math.sin(desired-p.a),Math.cos(desired-p.a));p.a+=Math.max(-3.2*dt,Math.min(3.2*dt,delta));p.path.unshift({x:p.x,y:p.y});if(p.path.length>420)p.path.pop();p.x+=Math.cos(p.a)*speed*dt;p.y+=Math.sin(p.a)*speed*dt}
  function drawReindeer(p){const seg=segments(p);g.strokeStyle='#8b6445';g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y);seg.forEach(t=>g.lineTo(t.x,t.y));g.stroke();seg.forEach((t,i)=>{g.fillStyle=i%2?'#b84342':'#356f75';g.fillRect(t.x-10,t.y-7,20,14);g.strokeStyle='#e9c77c';g.strokeRect(t.x-10,t.y-7,20,14);g.fillStyle='#e1bb69';g.fillRect(t.x-2,t.y-7,4,14)});
   g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle=p.color;g.beginPath();g.ellipse(-4,0,13,9,0,0,Math.PI*2);g.fill();disk(g,8,0,7,'#c38b63');disk(g,14,0,3,'#cb3e37');g.strokeStyle='#ead0a2';g.lineWidth=2.5;g.beginPath();g.moveTo(6,-6);g.lineTo(1,-15);g.lineTo(8,-11);g.lineTo(11,-16);g.moveTo(6,6);g.lineTo(1,15);g.lineTo(8,11);g.lineTo(11,16);g.stroke();g.restore()}
  function draw(){g.fillStyle='#d8edf0';g.fillRect(0,0,w,h);g.strokeStyle='#adcbd4';g.lineWidth=1;for(let x=0;x<w;x+=30){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=0;y<h;y+=30){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}food.forEach((f,i)=>giftBox(g,f.x,f.y,13,['#b44242','#479083','#ad8343'][i%3]));bots.forEach(drawReindeer);drawReindeer(player)}
  function resetBot(b){b.x=w*.3+Math.random()*w*.4;b.y=h*.2+Math.random()*h*.6;b.path=[];b.length=3;b.a=Math.random()*6.28}
  function loop(now){let dt=Math.min(.045,(now-last)/1000);last=now;let dx=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a')),dy=Number(keys.has('arrowdown')||keys.has('s'))-Number(keys.has('arrowup')||keys.has('w'));angle=dx||dy?Math.atan2(dy,dx):Math.atan2(aim.y-player.y,aim.x-player.x);move(player,angle,dt,Math.min(105,79+score*1.5));
   bots.forEach(b=>{let nearest=food.reduce((a,f)=>distance(f,b)<distance(a,b)?f:a,food[0]);let desired=Math.atan2(nearest.y-b.y,nearest.x-b.x);if(b.x<20||b.x>w-20||b.y<20||b.y>h-20)desired=Math.atan2(h/2-b.y,w/2-b.x);move(b,desired,dt,58);if(b.x<5||b.x>w-5||b.y<5||b.y>h-5)resetBot(b)});
   [player,...bots].forEach(p=>food.forEach((f,i)=>{if(distance(p,f)<14){p.length=Math.min(15,p.length+1);food[i]=spawn();if(p===player){score++;yes();}}}));
   let wall=player.x<9||player.x>w-9||player.y<9||player.y>h-9,hitBot=bots.some(b=>distance(player,b)<16||segments(b).some(t=>distance(player,t)<12)),own=segments(player).slice(3).some(t=>distance(player,t)<10);
   if(wall||hitBot||own){done=true;msg('Упряжка остановилась. Подарков: '+score+' · Рекорд: '+record('reindeer',score));}else msg('Подарков: '+score+' · Длина упряжки: '+player.length+' · Курсор / стрелки');
   draw();if(!done)frame=requestAnimationFrame(loop)}
  draw();frame=requestAnimationFrame(loop);clean=()=>{cancelAnimationFrame(frame);unbind()}
 };

 games.slingshot=()=>{
  const {c,g,w,h}=stage('Подарочный выстрел: потяните подарок назад и отпустите',320);
  const base={x:Math.min(75,w*.16),y:h*.58},ground=h-24,gravity=350;let projectile=null,drag=null,shots=6,score=0,frame=0,last=performance.now(),done=false;
  const blocks=[];for(let col=0;col<2;col++)for(let row=0;row<3;row++)blocks.push({x:w*.76+col*28,y:ground-14-row*28,vx:0,vy:0,active:true,fallen:false});blocks.push({x:w*.76+14,y:ground-98,vx:0,vy:0,active:true,fallen:false,head:true});
  function point(e){let r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height}}
  function clampDrag(p){let dx=p.x-base.x,dy=p.y-base.y,dist=Math.hypot(dx,dy);if(dist>82){dx*=82/dist;dy*=82/dist}return{x:base.x+dx,y:base.y+dy}}
  c.onpointerdown=e=>{if(done||projectile||!shots)return;let p=point(e);if(Math.hypot(p.x-base.x,p.y-base.y)>55)return;drag=clampDrag(p);try{c.setPointerCapture(e.pointerId)}catch{}};
  c.onpointermove=e=>{if(drag)drag=clampDrag(point(e))};c.onpointercancel=()=>drag=null;c.onpointerup=e=>{if(!drag)return;drag=clampDrag(point(e));let dx=base.x-drag.x,dy=base.y-drag.y;if(Math.hypot(dx,dy)>9){projectile={x:drag.x,y:drag.y,vx:dx*6.2,vy:dy*6.2};shots--;}drag=null};
  function draw(){snowy(g,w,h);g.fillStyle='#d6e8ed';g.fillRect(0,ground,w,h-ground);g.lineCap='round';g.lineWidth=8;g.strokeStyle='#9c6e49';g.beginPath();g.moveTo(base.x,ground);g.lineTo(base.x,base.y);g.lineTo(base.x-18,base.y-27);g.moveTo(base.x,base.y);g.lineTo(base.x+18,base.y-27);g.stroke();if(!projectile&&shots&&!done){let p=drag||base;g.lineWidth=3;g.strokeStyle='#b8413c';g.beginPath();g.moveTo(base.x-18,base.y-27);g.lineTo(p.x,p.y);g.lineTo(base.x+18,base.y-27);g.stroke();giftBox(g,p.x,p.y,22);if(drag){let vx=(base.x-p.x)*6.2,vy=(base.y-p.y)*6.2;for(let t=.12;t<1.6;t+=.12){let x=p.x+vx*t,y=p.y+vy*t+gravity*t*t/2;if(y>ground)break;disk(g,x,y,2,'#fff6db')}}}blocks.filter(b=>b.active).forEach(b=>{if(b.head){disk(g,b.x,b.y,13,'#78a766');disk(g,b.x-4,b.y-2,2,'#f9df84');disk(g,b.x+4,b.y-2,2,'#f9df84')}else{g.fillStyle='#b8d7e2';g.fillRect(b.x-13,b.y-13,26,26);g.strokeStyle='#6b9eb1';g.lineWidth=2;g.strokeRect(b.x-13,b.y-13,26,26);g.strokeStyle='#eff9f9';g.beginPath();g.moveTo(b.x-9,b.y-9);g.lineTo(b.x+9,b.y+9);g.stroke()}});if(projectile)giftBox(g,projectile.x,projectile.y,20,'#b44b40')}
  let settle=0;
  function loop(now){let dt=Math.min(.035,(now-last)/1000);last=now;if(projectile){let p=projectile;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=gravity*dt;for(let b of blocks){if(b.active&&!b.fallen&&Math.hypot(p.x-b.x,p.y-b.y)<25){b.fallen=true;b.vx=p.vx*.48;b.vy=p.vy*.35-55;score++;yes();p.vx*=.78;p.vy*=.65;for(let n of blocks.filter(n=>!n.fallen&&Math.abs(n.x-b.x)<32&&n.y<b.y+3)){n.fallen=true;n.vx=p.vx*.32;n.vy=-70;score++}}}if(p.y>ground+15||p.x>w+24||p.x<-25){projectile=null;settle=now+750}}
  for(let b of blocks){if(b.fallen&&b.active){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=gravity*dt;if(b.y>=ground-10){b.active=false}}}
  if(!projectile&&(!shots||blocks.every(b=>b.fallen))&&now>=settle){done=true;msg((blocks.every(b=>b.fallen)?'Башни разрушены!':'Подарки закончились.')+' Очки: '+score+' / '+blocks.length+' · Рекорд: '+record('slingshot',score))}else msg('Подарков: '+shots+' · Сбито: '+score+' / '+blocks.length+' · Потяни и отпусти');
  draw();if(!done)frame=requestAnimationFrame(loop)}
  draw();frame=requestAnimationFrame(loop);clean=()=>cancelAnimationFrame(frame)
 };
 // A small original sequencer: notes are entered by the player, with a synthesized sound.
 games.piano=()=>{
  window.holidaySound?.pauseMusic();
  msg('Играй на пианино, рисуй ноты и набивай биты в драм-секвенсоре.');
  const notes=[261.63,293.66,329.63,349.23,392,440,493.88,523.25],labels=['До','Ре','Ми','Фа','Соль','Ля','Си','До²'],keyNames=['A','S','D','F','G','H','J','K'];let cells=Array.from({length:8},()=>Array(16).fill(false)),buttons=[],step=-1,tick=null,playing=false,tempo=108;
  const studio=document.createElement('div');studio.className='piano-studio';body.append(studio);
  const keys=document.createElement('div');keys.className='studio-keys';studio.append(keys);const keyButtons=[];
  function playNote(n,velocity=1){window.holidaySound?.note(notes[n],.3,velocity);let k=keyButtons[n];k.classList.add('played');setTimeout(()=>k.classList.remove('played'),200)}
  notes.forEach((f,i)=>{const k=document.createElement('button');k.type='button';k.className='studio-key';k.innerHTML='<b>'+labels[i]+'</b><small>'+keyNames[i]+'</small>';k.setAttribute('aria-label',labels[i]);k.onclick=()=>playNote(i);keys.append(k);keyButtons.push(k)});
  const roll=document.createElement('div');roll.className='piano-roll';studio.append(roll);
  for(let n=7;n>=0;n--){const row=document.createElement('div');row.className='roll-row';let caption=document.createElement('span');caption.textContent=labels[n];row.append(caption);buttons[n]=[];for(let j=0;j<16;j++){let b=document.createElement('button');b.type='button';b.className='roll-cell';b.setAttribute('aria-label',labels[n]+', шаг '+(j+1));b.setAttribute('aria-pressed','false');b.onclick=()=>{cells[n][j]=!cells[n][j];b.classList.toggle('on',cells[n][j]);b.setAttribute('aria-pressed',String(cells[n][j]));if(cells[n][j])playNote(n)};row.append(b);buttons[n].push(b)}roll.append(row)}
  const drumNames=[['kick','Kick'],['808','808 Bass'],['snare','Snare'],['clap','Clap'],['hat','Closed Hat'],['openhat','Open Hat'],['perc','Perc']];
  const drumCells=drumNames.map(()=>Array(16).fill(false)),drumButtons=[];
  const drumTitle=document.createElement('h3');drumTitle.className='drum-title';drumTitle.textContent='TRAP DRUM KIT';studio.append(drumTitle);
  const drumRoll=document.createElement('div');drumRoll.className='piano-roll drum-roll';studio.append(drumRoll);
  drumNames.forEach(([id,label],n)=>{const row=document.createElement('div');row.className='roll-row';const pad=document.createElement('button');pad.type='button';pad.className='drum-pad';pad.textContent=label;pad.setAttribute('aria-label','Прослушать '+label);pad.onclick=()=>window.holidaySound?.drum(id);row.append(pad);drumButtons[n]=[];for(let j=0;j<16;j++){let b=document.createElement('button');b.type='button';b.className='roll-cell drum-cell';b.setAttribute('aria-label',label+', шаг '+(j+1));b.setAttribute('aria-pressed','false');b.onclick=()=>{drumCells[n][j]=!drumCells[n][j];b.classList.toggle('on',drumCells[n][j]);b.setAttribute('aria-pressed',String(drumCells[n][j]));if(drumCells[n][j])window.holidaySound?.drum(id)};row.append(b);drumButtons[n].push(b)}drumRoll.append(row)});
  const controls=document.createElement('div');controls.className='studio-controls';studio.append(controls);const mk=(name,fn)=>{const b=document.createElement('button');b.type='button';b.className='outline';b.textContent=name;b.onclick=fn;controls.append(b);return b};
  function highlight(j){for(const matrix of [buttons,drumButtons])for(const row of matrix)for(let k=0;k<16;k++)row[k].classList.toggle('beat',k===j)}
  function stop(){clearInterval(tick);tick=null;playing=false;step=-1;highlight(-1);play.textContent='Воспроизвести'}
  function beat(){step=(step+1)%16;highlight(step);const count=cells.filter(row=>row[step]).length,dcount=drumCells.filter(row=>row[step]).length;const velocity=count>3?.65:count>1?.85:1;for(let n=0;n<8;n++)if(cells[n][step])playNote(n,velocity);for(let n=0;n<drumNames.length;n++)if(drumCells[n][step])window.holidaySound?.drum(drumNames[n][0],dcount>3?.65:dcount>1?.82:1)}
  function toggle(){if(playing){stop();return}playing=true;play.textContent='Пауза';step=-1;beat();tick=setInterval(beat,60000/tempo/2)}
  const play=mk('Воспроизвести',toggle);mk('Очистить',()=>{stop();cells.forEach(row=>row.fill(false));drumCells.forEach(row=>row.fill(false));refresh()});mk('Пример',()=>{stop();cells.forEach(row=>row.fill(false));drumCells.forEach(row=>row.fill(false));[[0,0],[2,2],[4,4],[5,6],[4,8],[2,10],[1,12],[0,14]].forEach(([n,j])=>cells[n][j]=true);[[0,0],[0,6],[0,10],[1,0],[1,8],[2,4],[2,12],[3,4],[3,12],[4,0],[4,2],[4,4],[4,6],[4,8],[4,10],[4,12],[4,14],[4,15],[5,7],[6,11]].forEach(([n,j])=>drumCells[n][j]=true);refresh();msg('Пример бита: измени ноты и ударные, затем нажми «Воспроизвести».')});
  function refresh(){[[cells,buttons],[drumCells,drumButtons]].forEach(([matrix,ui])=>matrix.forEach((row,n)=>row.forEach((v,j)=>{ui[n][j].classList.toggle('on',v);ui[n][j].setAttribute('aria-pressed',String(v))})))}
  const label=document.createElement('label');label.className='studio-tempo';label.textContent='Темп: 108 BPM ';let range=document.createElement('input');range.type='range';range.min='60';range.max='180';range.value='108';range.setAttribute('aria-label','Темп BPM');const value=document.createElement('span');value.textContent='108 BPM';label.textContent='Темп ';label.append(range,value);studio.append(label);range.oninput=()=>{tempo=Number(range.value);value.textContent=tempo+' BPM';if(playing){clearInterval(tick);tick=setInterval(beat,60000/tempo/2)}};
  const volumeLabel=document.createElement('label');volumeLabel.className='studio-tempo';volumeLabel.textContent='Громкость ';const volume=document.createElement('input');volume.type='range';volume.min='0';volume.max='150';volume.value=String(window.holidaySound?.getVolume?.()??100);volume.setAttribute('aria-label','Громкость студии');const volText=document.createElement('span');volText.textContent=volume.value+'%';volumeLabel.append(volume,volText);studio.append(volumeLabel);volume.oninput=()=>{window.holidaySound?.setVolume(Number(volume.value));volText.textContent=volume.value+'%'};
  let codes=['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK'];const press=e=>{if(e.repeat||e.target===range||e.target===volume)return;let i=codes.indexOf(e.code);if(i<0)i=keyNames.indexOf((e.key||'').toUpperCase());if(i>=0){e.preventDefault();playNote(i)}};window.addEventListener('keydown',press,true);
  clean=()=>{stop();window.removeEventListener('keydown',press,true);window.holidaySound?.resumeMusic()};
 };
})();

