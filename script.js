'use strict';
(()=> {
 const $=s=>document.querySelector(s), intro=$('#intro'), hunt=$('#hunt'), lose=$('#lose'), victory=$('#victory'), win=$('#win'), world=$('#world'), ctx=world.getContext('2d'), timer=$('#timer'), status=$('#status');
 let HUNT_SECONDS=30;
 let decoys=[],tracked=0,dashUntil=0,dashCooldown=0,misses=0,finishSeconds=0;
 let victoryTimer=0;
 let mode='intro', unlocked=false, W=1,H=1,dpr=1, last=0,startTime=0,hit=0,frame=0,seed=1,rand=Math.random, target, beam={x:0,y:0,active:false}, dog, dogSeen=false,dogHeld=0,assistEnd=0,eyesUntil=0,nextEyes=0,lastSec=-1,blindUntil=0,flashUntil=0,footTime=0,down=null,marks=[],trees=[],specks=[],breadcrumbs=[];
 let sound=true, audio=null,master=null,volume=100,musicId=null,musicStep=0,musicOn=true;
 const Audio=window.AudioContext||window.webkitAudioContext;
 function unlock(){if(!audio&&Audio){audio=new Audio();master=audio.createGain();master.gain.value=volume/100*2.15;const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=16;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.15;master.connect(limiter);limiter.connect(audio.destination);}if(audio?.state==='suspended')audio.resume().catch(()=>{});}
 function setVolume(v){volume=Math.max(0,Math.min(150,Number(v)||0));if(master)master.gain.value=volume/100*2.15;return volume}
 function output(){return master||audio.destination}
 function tone(freq,duration=.12,vol=.035,type='sine',delay=0,end=null){if(!sound||!audio)return;const t=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,t);if(end)osc.frequency.exponentialRampToValueAtTime(end,t+duration);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(vol,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);osc.connect(gain);gain.connect(output());osc.start(t);osc.stop(t+duration+.01);}
 function snowStep(){if(!sound||!audio)return;const t=audio.currentTime,b=audio.createBuffer(1,Math.floor(audio.sampleRate*.095),audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2)*.24;const n=audio.createBufferSource(),g=audio.createGain(),f=audio.createBiquadFilter();n.buffer=b;f.type='lowpass';f.frequency.value=1300;g.gain.value=.12;n.connect(f);f.connect(g);g.connect(output());n.start(t);}
 function laugh(){tone(220,.11,.08,'triangle',0,160);tone(250,.12,.08,'triangle',.13,180);tone(195,.19,.07,'triangle',.27,105);}
 function bark(){tone(150,.12,.12,'sawtooth',0,75);tone(190,.11,.08,'triangle',.15,87);}
 function sparkle(){[523,740,880].forEach((n,i)=>tone(n,.25,.07,'sine',i*.06))}
 // Original short bell motif; no borrowed melody or recording. Opt-in sound controls.
 const melody=[659.25,783.99,587.33,698.46,880,783.99,523.25,659.25,493.88,587.33,698.46,659.25,392,523.25,587.33,440,523.25,659.25,587.33,392,493.88,587.33,659.25,523.25];
 function stopMusic(){clearInterval(musicId);musicId=null}
 function startMusic(){stopMusic();if(!sound||!musicOn||!audio||mode!=='win')return;musicStep=0;const play=()=>{const f=melody[musicStep%melody.length];tone(f,.48,.055,'sine');tone(f*2,.24,.018,'sine');if(musicStep%3===0)tone([130.81,146.83,164.81,110,130.81,98,146.83,130.81][Math.floor(musicStep/3)%8],.85,.032,'triangle');musicStep++};play();musicId=setInterval(play,335)}
 function updateSound(){for(const el of [$('#soundIntro'),$('#soundHunt')]){el.setAttribute('aria-pressed',String(sound));el.textContent=el.id==='soundIntro'?(sound?'Звук включён':'Звук выключен'):(sound?'Звук: вкл':'Звук: выкл')}$('#win [data-action=music]').setAttribute('aria-pressed',String(sound&&musicOn));}
 function toggleSound(){sound=!sound;if(sound)unlock();else stopMusic();updateSound();if(mode==='win')startMusic();}
 $('#soundIntro').onclick=$('#soundHunt').onclick=toggleSound;
 function screen(name){mode=name;for(const [n,e] of [['candle',$('#candle')],['intro',intro],['hunt',hunt],['lose',lose],['victory',victory],['win',win]])e.hidden=n!==name;if(name!=='win')stopMusic();if(name==='win'){window.scrollTo(0,0);requestAnimationFrame(layoutRoom);}}
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),hyp=Math.hypot, between=(a,b)=>a+rand()*(b-a);
 function localRand(s){return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
 function view(){let r=world.getBoundingClientRect();return {w:r.width||innerWidth,h:r.height||innerHeight}}
 function resize(){if(mode!=='hunt')return;const oldW=W,oldH=H,{w,h}=view();W=w;H=h;dpr=Math.min(devicePixelRatio||1,2);world.width=Math.round(W*dpr);world.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(target){target.x=target.x/oldW*W;target.y=target.y/oldH*H;beam.x=beam.x/oldW*W;beam.y=beam.y/oldH*H;surface();target.x=clamp(target.x,32,W-32);target.y=clamp(target.y,116,H-85);chooseGoal(target);} }
 window.addEventListener('resize',resize,{passive:true});
 function surface(){const r=localRand(seed);trees=Array.from({length:Math.max(14,Math.floor(W/52))},(_,i)=>({x:r()*W,y:H*(.27+r()*.7),scale:.45+r()*1.35,tint:r(),layer:i%3})).sort((a,b)=>a.y-b.y);specks=Array.from({length:Math.floor(W*H/2800)},()=>({x:r()*W,y:110+r()*(H-170),size:r()*2.2+.65,a:r()*.45+.15}));marks=Array.from({length:12},(_,i)=>({x:W*(.12+r()*.76),y:135+r()*Math.max(30,H-245),r:r()*6.28,kind:i%3}));dog={x:rand()<.5?W*.1:W*.9,y:Math.max(145,H*.79)}}
 function chooseGoal(t){const pad=Math.min(48,W*.12);let tries=0,nx,ny;do{nx=between(pad,W-pad);ny=between(Math.min(H*.29,124),Math.max(Math.min(H*.29,124)+8,H-100));tries++}while(hyp(nx-t.x,ny-t.y)<Math.min(W,H)*.27&&tries<12);t.gx=nx;t.gy=ny; }
 function spawn(near=null){let t={x:between(W*.15,W*.85),y:between(Math.min(H*.3,145),Math.max(Math.min(H*.3,145)+10,H*.78)),gx:0,gy:0,vx:0,vy:0};if(near){for(let i=0;i<10&&hyp(t.x-near.x,t.y-near.y)<Math.min(W,H)*.42;i++){t.x=between(W*.14,W*.86);t.y=between(Math.min(H*.3,145),Math.max(Math.min(H*.3,145)+10,H*.78))}}chooseGoal(t);return t}
 function resetHUD(){hit=0;misses=0;finishSeconds=0;$('#hitCount').textContent='0 / 3';[...$('#hitPips').children].forEach(i=>i.classList.remove('on'));timer.textContent='00:'+String(HUNT_SECONDS).padStart(2,'0');timer.parentElement.classList.remove('danger');$('#timebar').style.width='100%';$('#stageLabel').textContent='Следуй за следами'}
 function start(){const value=Number(document.querySelector('input[name=difficulty]:checked')?.value);HUNT_SECONDS=[15,30,45].includes(value)?value:30;unlock();cancelAnimationFrame(frame);screen('hunt');resetHUD();target=null;resize();seed=Math.floor(rand()*1e8);surface();target=spawn();beam={x:W/2,y:H/2,active:true};dogSeen=false;dogHeld=0;assistEnd=0;eyesUntil=0;decoys=[];tracked=0;dashUntil=0;dashCooldown=0;blindUntil=0;flashUntil=0;lastSec=-1;breadcrumbs=[];down=null;startTime=performance.now();last=startTime;nextEyes=startTime+700;status.textContent='Зелёные глаза могут быть обманкой. Ищи настоящего Гринча!';$('#hintArrow').hidden=true;world.focus({preventScroll:true});frame=requestAnimationFrame(loop)}
 $('#start').onclick=$('#restart').onclick=$('#tryAgain').onclick=start;
 $('#playAgain').onclick=()=>{screen('intro');$('#returnHome').hidden=!unlocked};
 $('#grinchBag').onclick=()=>{screen('intro');$('#returnHome').hidden=!unlocked};
 document.querySelectorAll('input[name=difficulty]').forEach(input=>input.addEventListener('change',()=>{if(input.checked){$('#briefTime').textContent=input.value+' секунд';HUNT_SECONDS=Number(input.value)}}));
 $('#backStart').onclick=$('#returnHome').onclick=()=>{screen(unlocked?'win':'intro');if(unlocked)startMusic()};
 function aim(x,y){beam.x=clamp(x,0,W);beam.y=clamp(y,0,H);beam.active=true;const t=performance.now();if(t-footTime>230){snowStep();footTime=t}}
 function coordinates(e){const r=world.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
 world.addEventListener('pointermove',e=>{if(mode!=='hunt')return;let p=coordinates(e);aim(p.x,p.y);if(down)down.moved=Math.max(down.moved,hyp(p.x-down.x,p.y-down.y));});
 world.addEventListener('pointerdown',e=>{if(mode!=='hunt')return;e.preventDefault();unlock();const p=coordinates(e);aim(p.x,p.y);down={...p,moved:0};try{world.setPointerCapture(e.pointerId)}catch{}});
 world.addEventListener('pointerup',e=>{if(mode!=='hunt')return;const p=coordinates(e);aim(p.x,p.y);if(down&&down.moved<20)shoot();down=null});
 world.addEventListener('pointercancel',()=>{down=null});
 world.addEventListener('keydown',e=>{if(mode!=='hunt')return;let x=beam.x,y=beam.y;switch(e.key){case'ArrowLeft':x-=24;break;case'ArrowRight':x+=24;break;case'ArrowUp':y-=24;break;case'ArrowDown':y+=24;break;case' ':case'Enter':e.preventDefault();shoot();return;default:return}e.preventDefault();aim(x,y)});
 function message(text){status.textContent=text}
 function lightRadius(){return clamp(Math.min(W,H)*.087,34,65)-hit*3}
 function hitRadius(){return clamp(Math.min(W,H)*.040,19,29)-hit*2}
 function shoot(){const now=performance.now();if(now<blindUntil)return;const dist=hyp(beam.x-target.x,beam.y-target.y);if(dist<=hitRadius()+5){hit++;flashUntil=now+350;sparkle();$('#hitCount').textContent=hit+' / 3';[...$('#hitPips').children].slice(0,hit).forEach(i=>i.classList.add('on'));if(hit===3){finishSeconds=Math.max(0,Math.ceil(HUNT_SECONDS-(now-startTime)/1000));end(true);return;}$('#stageLabel').textContent=hit===1?'Он ускорился!':'Последний шанс!';message(hit===1?'Первое попадание. Гринч бежит быстрее!':'Два попадания. Теперь он ещё проворнее!');blindUntil=now+330;target=spawn(target);nextEyes=now+650;eyesUntil=now+350;decoys=[];tracked=0;dashUntil=0;}else{misses++;startTime-=1000;laugh();message('Промах! −1 секунда. Гринч смеётся.');flashUntil=now+120;blindUntil=now+370;}}
 function revealPostcard(){if(mode!=='victory')return;clearTimeout(victoryTimer);$('#giftShower').replaceChildren();resetCandle();sparkle();}
 function giftVictory(){
  clearTimeout(victoryTimer);$('#finishTime').textContent='Осталось '+finishSeconds+' сек.';screen('victory');const shower=$('#giftShower');shower.replaceChildren();
  const amount=innerWidth<600?55:85;
  for(let i=0;i<amount;i++){const gift=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS('http://www.w3.org/2000/svg','use');gift.classList.add('burst-gift');gift.setAttribute('viewBox','0 0 64 64');u.setAttribute('href','#i-gift');gift.append(u);
   const angle=i/amount*Math.PI*2+between(-.18,.18),spread=between(.45,1.05),dx=Math.cos(angle)*innerWidth*.56*spread,dy=Math.sin(angle)*innerHeight*.63*spread;gift.style.setProperty('--dx',dx+'px');gift.style.setProperty('--dy',dy+'px');gift.style.setProperty('--sz',between(innerWidth<600?27:38,innerWidth<600?66:92)+'px');gift.style.setProperty('--spin',between(-300,300)+'deg');gift.style.setProperty('--hue',[0,0,45,95,170,235,285][i%7]+'deg');gift.style.setProperty('--delay',between(480,980)+'ms');shower.append(gift);
  }
  sparkle();tone(145,.44,.07,'triangle',.48,70);[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.38,.037,'sine',.64+i*.11));
  victoryTimer=setTimeout(revealPostcard,window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?850:4700);
 }
 $('#skipVictory').onclick=revealPostcard;
 function end(ok){cancelAnimationFrame(frame);$('#hintArrow').hidden=true;if(ok){giftVictory();}else{$('#loseHits').textContent=hit+' / 3';$('#loseMisses').textContent=misses;$('#loseNote').textContent=hit===2?'«Почти поймал! Но мешок всё равно мой.» — Гринч':hit===1?'«А ты не сдаёшься, да?» — Гринч':'«Подарочки теперь мои!» — Гринч';laugh();screen('lose');}}
 function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
 function ellipse(x,y,rx,ry,r,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
 function line(x1,y1,x2,y2,stroke,w=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke()}
 function poly(points,fill,stroke=null,w=1){ctx.beginPath();ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
 function pine(x,y,s,t){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ellipse(0,-2,31,9,0,'#203c36aa');ctx.fillStyle='#594d3d';ctx.fillRect(-3,-29,6,26);let c=t>.5?'#234b40':'#18382f';poly([[-37,-12],[0,-110],[37,-12]],c,'#9cc0a02a');poly([[-30,-33],[0,-124],[30,-33]],c);poly([[-23,-58],[0,-140],[23,-58]],c);poly([[-16,-87],[0,-143],[16,-87]],'#66918366');line(-33,-13,15,-9,'#adcbbb75',3);ctx.restore()}
 function footprint(x,y,r,a=.55){ctx.save();ctx.translate(x,y);ctx.rotate(r);ellipse(-4,-2,4,8,-.25,'rgba(39,70,62,'+a+')');ellipse(9,8,4,8,.3,'rgba(39,70,62,'+a+')');ctx.restore()}
 function gift(x,y,s=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#9d3e37';ctx.fillRect(-12,-10,24,20);ctx.fillStyle='#edc57d';ctx.fillRect(-2,-10,4,20);ctx.fillRect(-14,-12,28,5);ctx.strokeStyle='#e2b764';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-12);ctx.bezierCurveTo(-15,-14,-13,-23,0,-12);ctx.bezierCurveTo(13,-23,15,-14,0,-12);ctx.stroke();ctx.restore()}
 function grinch(x,y,r,onlyEyes=false){ctx.save();ctx.translate(x,y);ctx.scale(r/29,r/29);if(onlyEyes){ctx.shadowColor='#9ce86c';ctx.shadowBlur=15;ellipse(-8,-10,8,3,-.25,'#c7ff58');ellipse(8,-10,8,3,.25,'#c7ff58');ctx.shadowBlur=0;ctx.restore();return;}
 // Original stylized furry green robber with a red winter coat and sack.
 ellipse(2,26,29,8,0,'#0c201888');ellipse(20,1,18,24,.25,'#8e5e3a');ellipse(19,1,14,21,.25,'#b67e4a');line(25,-18,6,-5,'#725137',4);
 poly([[-17,-1],[17,-1],[22,23],[5,26],[0,17],[-5,26],[-23,23]],'#a13e37','#f0cfa0',1.8);ellipse(-15,25,8,4,-.14,'#335c28');ellipse(15,25,8,4,.14,'#335c28');ellipse(-22,8,7,5,.65,'#82a847');
 let grad=ctx.createLinearGradient(-24,-38,24,0);grad.addColorStop(0,'#c0d56f');grad.addColorStop(1,'#537739');ctx.beginPath();ctx.moveTo(-20,-8);ctx.quadraticCurveTo(-31,-22,-19,-34);ctx.lineTo(-8,-29);ctx.lineTo(-2,-38);ctx.lineTo(6,-30);ctx.quadraticCurveTo(23,-36,25,-20);ctx.quadraticCurveTo(25,-6,9,1);ctx.quadraticCurveTo(-10,6,-20,-8);ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle='#365829';ctx.lineWidth=2;ctx.stroke();
 poly([[-23,-29],[-9,-42],[5,-36],[15,-24]],'#a74538');line(-23,-28,15,-23,'#f5e3c2',5);circle(-8,-43,5,'#f4dfbf');
 ellipse(-8,-15,7,4,.25,'#e0e563');ellipse(9,-15,7,4,-.25,'#e0e563');circle(-7,-15,2.4,'#352c19');circle(8,-15,2.4,'#352c19');line(-15,-21,-4,-17,'#274c29',3);line(15,-21,4,-17,'#274c29',3);ctx.beginPath();ctx.moveTo(-12,-6);ctx.quadraticCurveTo(2,3,14,-8);ctx.strokeStyle='#263a22';ctx.lineWidth=2.3;ctx.stroke();ctx.restore()}
 function maxDog(x,y){ctx.save();ctx.translate(x,y);let s=clamp(W/650,.8,1.25);ctx.scale(s,s);ellipse(-3,19,30,7,0,'#153e3180');ellipse(1,4,25,14,0,'#ad8051');ellipse(-17,5,8,12,.15,'#89643a');ellipse(16,-11,15,16,.22,'#bb925e');ellipse(30,-3,14,8,.1,'#e1bf8b');ellipse(9,-16,6,15,-.3,'#765136');circle(24,-14,2.5,'#19170f');circle(36,-4,4,'#2c251d');line(17,-4,12,7,'#ad3f36',4);circle(14,7,3,'#edc981');line(-20,12,-21,25,'#976c44',7);line(13,13,16,24,'#976c44',7);line(-22,1,-34,-10,'#b68859',5);ctx.restore();}
 function scene(now){ctx.clearRect(0,0,W,H);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#202e39');sky.addColorStop(.38,'#385051');sky.addColorStop(.39,'#75918b');sky.addColorStop(1,'#b1c6b8');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);circle(W*.76,H*.15,Math.min(50,W*.09),'#d0d6b5');poly([[0,H*.43],[W*.18,H*.18],[W*.35,H*.4],[W*.58,H*.19],[W*.77,H*.42],[W,H*.24],[W,H*.54],[0,H*.53]],'#526e69');poly([[0,H*.43],[W*.18,H*.18],[W*.23,H*.29],[W*.18,H*.26],[W*.14,H*.31]],'#b2c8bc');
 ctx.beginPath();ctx.moveTo(0,H*.66);ctx.quadraticCurveTo(W*.42,H*.35,W,H*.57);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fillStyle='#b8cdbb';ctx.fill();
 for(const p of specks){circle(p.x,p.y,p.size,'rgba(236,246,236,'+p.a+')')}
 for(const t of trees)if(t.layer!==2)pine(t.x,t.y,t.scale,t.tint);
 for(let i=0;i<marks.length;i++){let p=marks[i];if(p.kind===0)footprint(p.x,p.y,p.r,.43);else if(p.kind===1){ellipse(p.x,p.y+5,9,4,0,'#466b60');circle(p.x,p.y,7,'#9e4940');circle(p.x-2,p.y-2,2,'#d7ab7c');line(p.x,p.y-7,p.x+2,p.y-11,'#e6c382',2);}else gift(p.x,p.y,.55)}
 breadcrumbs.forEach((p,i)=>footprint(p.x,p.y,p.a,(i+1)/breadcrumbs.length*.75));maxDog(dog.x,dog.y);
 for(const t of trees)if(t.layer===2)pine(t.x,t.y,t.scale,t.tint);
 grinch(target.x,target.y,hitRadius()+3);
 const radius=lightRadius(), darkness=ctx.createRadialGradient(beam.x,beam.y,Math.max(3,radius*.65),beam.x,beam.y,radius);darkness.addColorStop(0,'rgba(0,0,0,.03)');darkness.addColorStop(.4,'rgba(0,0,0,.17)');darkness.addColorStop(1,'rgba(0,0,0,.985)');ctx.fillStyle=beam.active?darkness:'#000';ctx.fillRect(0,0,W,H);
 if(now<eyesUntil){if(hyp(target.x-beam.x,target.y-beam.y)>radius*.75)grinch(target.x,target.y,hitRadius(),true);for(const d of decoys)if(hyp(d.x-beam.x,d.y-beam.y)>radius*.8)grinch(d.x,d.y,hitRadius()*.92,true);}
 if(now<assistEnd){ctx.save();ctx.strokeStyle='#b8fb84';ctx.lineWidth=3;ctx.setLineDash([6,7]);ctx.beginPath();ctx.arc(target.x,target.y,hitRadius()+14,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);let dx=target.x-dog.x,dy=target.y-dog.y,angle=Math.atan2(dy,dx);ctx.translate(dog.x+Math.cos(angle)*40,dog.y+Math.sin(angle)*40);ctx.rotate(angle);poly([[0,-8],[40,-8],[40,-18],[65,0],[40,18],[40,8],[0,8]],'#ccf89a');ctx.restore();}
 ctx.save();ctx.strokeStyle='#ffe1a76b';ctx.lineWidth=1;ctx.beginPath();ctx.arc(beam.x,beam.y,radius,0,Math.PI*2);ctx.stroke();line(beam.x-10,beam.y,beam.x-4,beam.y,'#ffecbb',1.3);line(beam.x+4,beam.y,beam.x+10,beam.y,'#ffecbb',1.3);line(beam.x,beam.y-10,beam.x,beam.y-4,'#ffecbb',1.3);line(beam.x,beam.y+4,beam.x,beam.y+10,'#ffecbb',1.3);ctx.restore();
 if(now<flashUntil){ctx.fillStyle='rgba(245,219,152,'+(flashUntil-now)/2000+')';ctx.fillRect(0,0,W,H)}
 }
 let trailAt=0;
 function loop(now){if(mode!=='hunt')return;const dt=Math.min(.05,(now-last)/1000);last=now;let remain=HUNT_SECONDS-(now-startTime)/1000;if(remain<=0){timer.textContent='00:00';end(false);return}let sec=Math.ceil(remain);if(sec!==lastSec){lastSec=sec;timer.textContent=Math.floor(sec/60).toString().padStart(2,'0')+':'+(sec%60).toString().padStart(2,'0');tone(sec<10?1100:600,.05,sec<10?.07:.025,'triangle');timer.parentElement.classList.toggle('danger',sec<10)}$('#timebar').style.width=remain/HUNT_SECONDS*100+'%';
 let dx=target.gx-target.x,dy=target.gy-target.y,d=hyp(dx,dy);if(d<25||rand()<dt*.55){chooseGoal(target);dx=target.gx-target.x;dy=target.gy-target.y;d=hyp(dx,dy)}let pace=clamp(W*.27,160,265)+hit*79;
 if(hyp(target.x-beam.x,target.y-beam.y)<lightRadius()*.87){tracked+=dt;}else tracked=0;
 if(tracked>.31&&now>dashCooldown){
  const a=Math.atan2(target.y-beam.y,target.x-beam.x)+between(-.5,.5);
  target.gx=clamp(target.x+Math.cos(a)*lightRadius()*2.2,32,W-32);
  target.gy=clamp(target.y+Math.sin(a)*lightRadius()*2.2,Math.min(115,H*.27),H-78);
  dx=target.gx-target.x;dy=target.gy-target.y;d=hyp(dx,dy);dashUntil=now+570;dashCooldown=now+1400-hit*180;tracked=0;message('Гринч заметил фонарик и сделал рывок!');
 }
 const speed=pace*(1+.13*Math.sin(now/310))*(now<dashUntil?1.62:1);let vx=dx/Math.max(1,d)*speed,vy=dy/Math.max(1,d)*speed;target.vx+=(vx-target.vx)*Math.min(1,dt*9);target.vy+=(vy-target.vy)*Math.min(1,dt*9);target.x=clamp(target.x+target.vx*dt,27,W-27);target.y=clamp(target.y+target.vy*dt,Math.min(115,H*.27),H-78);
 if(now-trailAt>255){breadcrumbs.push({x:target.x-target.vx*.12,y:target.y+16,a:Math.atan2(target.vy,target.vx)+Math.PI/2});if(breadcrumbs.length>13)breadcrumbs.shift();trailAt=now}
 if(now>nextEyes){eyesUntil=now+Math.max(170,440-hit*115);nextEyes=now+between(1700,2900)-hit*200;decoys=Array.from({length:hit+2},()=>{let x=between(W*.08,W*.92),y=between(Math.min(H*.3,135),Math.max(Math.min(H*.3,135)+10,H*.78));for(let i=0;i<8&&hyp(x-target.x,y-target.y)<lightRadius()*2;i++){x=between(W*.08,W*.92);y=between(Math.min(H*.3,135),Math.max(Math.min(H*.3,135)+10,H*.78));}return{x,y}});}
 if(!dogSeen&&hyp(dog.x-beam.x,dog.y-beam.y)<Math.min(W,H)*.10){dogHeld+=dt;if(dogHeld>.42){dogSeen=true;assistEnd=now+2000;bark();message('Ты нашёл Макса! Он показывает, куда бежит Гринч.');$('#hintArrow').hidden=false;}}else dogHeld=0;if(now>assistEnd)$('#hintArrow').hidden=true;
 scene(now);frame=requestAnimationFrame(loop)}
 const countdown=$('#newyearClock');function updateNewYear(){const now=new Date(),date=new Date(2027,0,1),delta=Math.floor(Math.max(0,date-now)/1000);countdown.textContent=delta<=0?'С Новым 2027 годом!':Math.floor(delta/86400)+' д.  '+Math.floor(delta%86400/3600).toString().padStart(2,'0')+' ч.  '+Math.floor(delta%3600/60).toString().padStart(2,'0')+' м.  '+(delta%60).toString().padStart(2,'0')+' с.'}updateNewYear();setInterval(updateNewYear,1000);
 function showLetter(text){const dialog=$('#cardDialog');$('#letterText').textContent=text;if(!dialog.open)dialog.showModal();sparkle();burst(90);}
 $('#closeLetter').onclick=()=>$('#cardDialog').close();
 $('#nameForm').onsubmit=e=>{e.preventDefault();unlock();const n=$('#nameInput').value.trim();const greeting=(n?n+', с Новым годом!':'С Новым годом!')+' Пусть 2027 принесёт тёплые встречи, смелые мечты, настоящих друзей и удивительные подарки.';$('#greet').textContent=greeting;showLetter(greeting);};
 const wishes=['Пусть самые смелые мечты станут планами, а планы — реальностью.','В новом году ты найдёшь то, что давно искал.','Пусть дом будет полон смеха и тепла.','Всё лучшее ещё впереди. И пусть удача будет на твоей стороне.','Пусть каждый день подарит маленькое чудо.','Смело открывай новые двери. За ними настоящие приключения.'];
 let snow=true,lights=true,snowLevel=2,fireplace=true;
 for(let i=0;i<120;i++){let p=document.createElement('span');p.className='snowbit';let s=between(2,8);p.style.cssText='left:'+between(0,100)+'%;width:'+s+'px;height:'+s+'px;animation-duration:'+between(2.8,9)+'s;animation-delay:-'+between(0,10)+'s';$('#snowfall').append(p)}
 const fx=$('#celebration'), fc=fx.getContext('2d');let particles=[],fxFrame=0,fxLast=0;
 function fxSize(){const plane=$('#windowPlane');const width=Math.max(1,Math.round(plane.clientWidth||300)),height=Math.max(1,Math.round(plane.clientHeight||230));if(fx.width!==width||fx.height!==height){fx.width=width;fx.height=height}}
 function burst(count=140,palette=null){if(mode!=='win')return;fxSize();const colors=palette||['#ffc86b','#fff5d5','#fa695c','#a8f4d0','#b8caff'],groups=4;
  for(let n=0;n<groups;n++){const x=between(fx.width*.16,fx.width*.84),y=between(fx.height*.12,fx.height*.69),color=colors[n%colors.length];for(let i=0;i<Math.floor(count/groups);i++){const angle=between(0,Math.PI*2),speed=between(12,Math.min(fx.width,fx.height)*.68);particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:between(.6,2.1),c:color,life:between(.8,2.1),rot:0})}}
  if(!fxFrame){fxLast=performance.now();fxFrame=requestAnimationFrame(drawFX)}tone(392,.2,.04,'triangle');tone(659,.25,.028,'sine',.055)
 }
 function drawFX(t){let dt=Math.min(.05,(t-fxLast)/1000);fxLast=t;fc.clearRect(0,0,fx.width,fx.height);particles=particles.filter(p=>p.life>0);for(const p of particles){const oldX=p.x,oldY=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=36*dt;p.vx*=.99;p.life-=dt;fc.globalAlpha=clamp(p.life,0,1);fc.strokeStyle=p.c;fc.lineWidth=p.r;fc.shadowColor=p.c;fc.shadowBlur=6;fc.beginPath();fc.moveTo(oldX-p.vx*.04,oldY-p.vy*.04);fc.lineTo(p.x,p.y);fc.stroke();}fc.globalAlpha=1;fc.shadowBlur=0;fxFrame=particles.length&&mode==='win'?requestAnimationFrame(drawFX):0;if(!fxFrame)fc.clearRect(0,0,fx.width,fx.height)}
 const room=$('#treeScene');let santaActive=false,santaTimer=0,santaGiftTimer=0;
 function layoutRoom(){const r=room.getBoundingClientRect();if(!r.width||!r.height)return;const ratio=1672/941,photoW=Math.max(r.width,r.height*ratio),photoH=photoW/ratio,ox=(r.width-photoW)/2,oy=(r.height-photoH)/2;
  const place=(selector,x,y,w,h=null,clampOn=false)=>{const el=$(selector);if(!el)return;let left=ox+x*photoW,top=oy+y*photoH,width=w*photoW,height=h===null?null:h*photoH;
   if(clampOn){left=clamp(left,8,Math.max(8,r.width-width-8));top=clamp(top,8,Math.max(8,r.height-(height||width)-8));}
   Object.assign(el.style,{left:left+'px',top:top+'px',right:'auto',bottom:'auto',width:width+'px'});if(height!==null)el.style.height=height+'px';};
  place('#windowPlane',.392,.166,.273,.382);
  place('.window-object',.392,.166,.273,.382);
  place('.fireplace-object',.087,.47,.155,.245);
  place('.music-object',.235,.255,.055,.10,true);
  place('.lights-object',.716,.19,.15,.23,true);
  place('.wish-object',.055,.79,.073,.12,true);
  place('.fire-object',.57,.57,.047,.10,true);
  place('.gift-object',.43,.78,.073,.12,true);
  place('#santaVisit',.105,.43,.20,.43,true);
  place('#santaGifts',.20,.74,.15,.15,true);
  const sack=$('#grinchBag');sack.style.left=clamp(ox+.86*photoW,90,r.width-90)+'px';sack.style.top=clamp(oy+.48*photoH,180,r.height-170)+'px';sack.style.width=Math.max(68,Math.min(122,photoW*.073))+'px';
  const gifts=$('.presents');let gw=Math.min(r.width*.46,photoW*.32),gx=clamp(ox+.65*photoW,8,r.width-gw-8);gifts.style.width=gw+'px';gifts.style.left=gx+'px';gifts.style.right='auto';gifts.style.bottom='4%';gifts.style.top='auto';fxSize();
 }
 window.addEventListener('resize',()=>{if(mode==='win')layoutRoom()},{passive:true});if(window.ResizeObserver)new ResizeObserver(()=>{if(mode==='win')layoutRoom()}).observe(room);
 function visitSanta(){if(santaActive)return;santaActive=true;const santa=$('#santaVisit'),gifts=$('#santaGifts');clearTimeout(santaTimer);clearTimeout(santaGiftTimer);santa.hidden=false;santa.classList.remove('arriving');void santa.offsetWidth;santa.classList.add('arriving');$('#wish').textContent='Тише! Дед Мороз спускается через дымоход...';tone(230,.18,.07,'triangle',0,95);santaGiftTimer=setTimeout(()=>{gifts.hidden=false;gifts.classList.remove('gift-drop');void gifts.offsetWidth;gifts.classList.add('gift-drop');sparkle();$('#wish').textContent='Дед Мороз оставил тебе подарки у камина!';},1550);santaTimer=setTimeout(()=>{santa.hidden=true;santaActive=false;},3700);}
 $('#santaPresent').onclick=()=>{unlock();sparkle();$('#wish').textContent='Подарок Деда Мороза: пусть новый год будет счастливым!';burst(120)};
 document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{unlock();switch(b.dataset.action){
 case'lights':lights=!lights;$('#treeScene').classList.toggle('lights-off',!lights);b.setAttribute('aria-pressed',String(lights));$('#wish').textContent=lights?'Гирлянда зажглась. Проведи по лампочкам!':'Гирлянда погасла.';break;
 case'snow':snowLevel=(snowLevel+1)%3;snow=snowLevel!==0;$('#snowfall').hidden=!snow;$('#snowfall').classList.toggle('heavy',snowLevel===2);b.setAttribute('aria-pressed',String(snow));$('#wish').textContent=['Снег за окном остановился.','За окном мягко падает снег.','За окном настоящая метель!'][snowLevel];document.querySelectorAll('.snowbit').forEach((fl,i)=>fl.hidden=snowLevel===1&&i>48);break;
 case'fireplace':fireplace=!fireplace;b.setAttribute('aria-pressed',String(fireplace));if(fireplace){$('#wish').textContent='Камин снова согревает домик.';sparkle()}else visitSanta();break;
 case'fire':burst(220);$('#wish').textContent='Пусть этот салют озарит твои мечты!';break;
 case'gift':$('#wish').textContent='В твоём подарке — '+['счастье на весь год!','неожиданное приключение!','встреча с хорошим другом!','большая удача!'][Math.floor(rand()*4)];burst(90);sparkle();break;
 case'music':musicOn=!(musicOn&&sound);if(musicOn)sound=true;updateSound();startMusic();break;
 case'wish':const wish=wishes[Math.floor(rand()*wishes.length)];$('#wish').textContent=wish;showLetter(wish);break;
 }});
 $('#snowfall').classList.add('heavy');
 const snowBank=document.createElement('span');snowBank.className='window-snowbank';$('#snowfall').append(snowBank);let depth=4;setInterval(()=>{if(mode==='win'&&snow){depth=Math.min(13,depth+(snowLevel===2?2:1));snowBank.style.height=depth+'%'}},3500);
 document.querySelectorAll('.present-game').forEach(el=>el.addEventListener('click',()=>{unlock();el.classList.add('opened');sparkle()}));
 const notes=[261.63,293.66,329.63,349.23,392,440,493.88,523.25],secrets=[{notes:[0,2,4,5,4,2,0],maxGap:1400,maxTotal:8400,title:'Волшебная мелодия',fast:false},{notes:[0,1,2,3,4],maxGap:700,maxTotal:2100,title:'Быстрая искра',fast:true}],found=new Set();let sequence=[],lastNote=-1,lastNoteAt=0;
 function pianoNote(f,d=.25,velocity=1){unlock();tone(f,d,.2*velocity,'triangle');tone(f*2,Math.min(.15,d),.038*velocity,'sine');}
 function updateSecrets(){const el=$('#garlandSecrets');el.textContent='Найдено секретов: '+found.size+' / '+secrets.length;}
 function ringBulb(b){
  if(!lights||mode!=='win')return;unlock();const i=Number(b.dataset.note),now=performance.now();
  if(lastNote===i&&now-lastNoteAt<150)return;const gap=now-lastNoteAt;if(gap>1450)sequence=[];lastNote=i;lastNoteAt=now;
  pianoNote(notes[i]);b.classList.add('note-on');setTimeout(()=>b.classList.remove('note-on'),220);sequence.push({i,t:now});sequence=sequence.slice(-7);
  for(const secret of secrets){const trial=sequence.slice(-secret.notes.length);
   if(trial.length!==secret.notes.length||trial.at(-1).t-trial[0].t>secret.maxTotal||!trial.every((note,j)=>note.i===secret.notes[j]&&(j===0||note.t-trial[j-1].t<=secret.maxGap)))continue;
   found.add(secret.title);updateSecrets();sequence=[];
   if(secret.fast){burst(310,['#9be9ff','#a8f4d0','#fff5d5','#cee1ff']);setTimeout(()=>burst(200,['#9be9ff','#a8f4d0','#fff5d5']),240);$('#wish').textContent='Быстрая искра! Морозные фейерверки вспыхнули за окном.';}
   else{burst(350);setTimeout(()=>burst(180),400);$('#wish').textContent='Волшебная мелодия найдена! В небе над домиком праздничный салют.';}
   sparkle();break;
  }
 }
 updateSecrets();
 document.querySelectorAll('.bulb').forEach(b=>{b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')ringBulb(b)});b.addEventListener('pointerdown',()=>ringBulb(b));b.addEventListener('click',e=>{if(e.detail===0)ringBulb(b)});});
 const garland=$('#musicalGarland');garland.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&e.buttons){const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('.bulb');if(b)ringBulb(b)}});
 // Light three candles before the room opens. Pointer hover or touch-hold is enough.
 const candle=$('#candle'),wicks=[...document.querySelectorAll('[data-wick]')];let lit=0,lightFrame=0,lightTimer=0,lightPoint={x:innerWidth/2,y:innerHeight*.55,active:false},holding=null,heldAt=0,lightDone=false;
 function setLight(x,y){const r=candle.getBoundingClientRect();lightPoint={x:x-r.left,y:y-r.top,active:true};candle.style.setProperty('--cx',lightPoint.x+'px');candle.style.setProperty('--cy',lightPoint.y+'px');}
 function candleFinish(){if(lightDone)return;lightDone=true;candle.classList.add('is-lit');$('#candleCount').textContent='Все 3 свечи горят!';sparkle();lightTimer=setTimeout(()=>{if(mode!=='candle')return;unlocked=true;$('#returnHome').hidden=false;lights=true;$('#treeScene').classList.remove('lights-off');$('#win [data-action=lights]').setAttribute('aria-pressed','true');screen('win');startMusic();burst(120)},window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?150:1400)}
 function lightWick(w){if(mode!=='candle'||lightDone||w.classList.contains('lit'))return;w.classList.add('lit');w.setAttribute('aria-label','Свеча зажжена');lit++;holding=null;$('#candleCount').textContent=lit+' из 3 свечей';sparkle();if(lit===3)candleFinish()}
 function candleLoop(now){if(mode!=='candle')return;const r=candle.getBoundingClientRect(),radius=Math.min(innerWidth,innerHeight)*.15+lit*48+Math.sin(now/135)*5;candle.style.setProperty('--radius',Math.max(58,radius)+'px');candle.style.setProperty('--ambient',String(Math.max(.12,.99-lit*.22)));
   let near=null;for(const w of wicks){const b=w.getBoundingClientRect(),wx=b.left-r.left+b.width/2,wy=b.top-r.top+b.height*.4;const close=lightPoint.active&&hyp(lightPoint.x-wx,lightPoint.y-wy)<Math.max(38,b.width*.6);w.classList.toggle('in-reach',close);if(close&&!w.classList.contains('lit'))near=w;}
   if(near!==holding){holding=near;heldAt=now;}if(holding&&now-heldAt>=500)lightWick(holding);if(!lightDone)lightFrame=requestAnimationFrame(candleLoop);
 }
 function resetCandle(){clearTimeout(lightTimer);cancelAnimationFrame(lightFrame);screen('candle');lit=0;lightDone=false;holding=null;lightPoint={x:innerWidth/2,y:innerHeight*.52,active:false};candle.classList.remove('is-lit');wicks.forEach((w,i)=>{w.classList.remove('lit','in-reach');w.setAttribute('aria-label','Свеча '+(i+1))});$('#candleCount').textContent='0 из 3 свечей';candle.style.setProperty('--cx','50%');candle.style.setProperty('--cy','52%');lightFrame=requestAnimationFrame(candleLoop)}
 candle.addEventListener('pointermove',e=>setLight(e.clientX,e.clientY));candle.addEventListener('pointerdown',e=>{unlock();setLight(e.clientX,e.clientY);});candle.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){lightPoint.active=false;holding=null;}});candle.addEventListener('pointercancel',()=>{lightPoint.active=false;holding=null;});candle.addEventListener('pointerleave',()=>{lightPoint.active=false;holding=null;});
 wicks.forEach(w=>{w.addEventListener('click',e=>{if(e.detail===0){unlock();const rect=w.getBoundingClientRect();setLight(rect.left+rect.width/2,rect.top+rect.height*.4);lightWick(w)}});w.addEventListener('focus',()=>{const r=w.getBoundingClientRect();setLight(r.left+r.width/2,r.top+r.height*.4)})});
 $('#relight').onclick=()=>resetCandle();
 screen('intro');
 function drumNoise(duration,volume,filterType,freq,delay=0){
  if(!sound||!audio)return;const t=audio.currentTime+delay,b=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1);const src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();src.buffer=b;f.type=filterType;f.frequency.value=freq;f.Q.value=.8;g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);src.connect(f);f.connect(g);g.connect(output());src.start(t);src.stop(t+duration+.01);
 }
 function drumSound(name,v=1){unlock();if(!sound||!audio)return;switch(name){
 case'kick':tone(140,.24,.31*v,'sine',0,43);tone(300,.032,.055*v,'triangle',0,75);break;
 case'808':tone(72,.54,.24*v,'sine',0,42);tone(144,.12,.025*v,'triangle',0,84);break;
 case'snare':drumNoise(.19,.18*v,'bandpass',1700);tone(190,.095,.075*v,'triangle',0,110);break;
 case'clap':[0,.014,.028].forEach(t=>drumNoise(.045,.15*v,'bandpass',1250,t));drumNoise(.14,.11*v,'highpass',1900,.04);break;
 case'hat':drumNoise(.055,.105*v,'highpass',6800);break;
 case'openhat':drumNoise(.28,.11*v,'highpass',5400);break;
 case'perc':tone(780,.075,.09*v,'triangle',0,380);tone(1130,.035,.025*v,'sine',0,720);break;
 }}
 window.holidaySound={sparkle,tone,snowStep,note:pianoNote,drum:drumSound,pauseMusic:stopMusic,resumeMusic:startMusic,setVolume,getVolume:()=>volume};
})();

