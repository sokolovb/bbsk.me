import {E} from './relief.js';
import * as T from 'three';
import {Game} from './game.js';
import {Hud} from './hud.js';
const $=i=>document.getElementById(i);
const r=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.toneMapping=T.NoToneMapping;
const hud=new Hud,G=window.G=new Game(r,hud);let state='load',map=false;
const Q={low:{cars:14,parked:9,peds:16,view:560,pr:1,lod:.45,det:20,tr:34},mid:{cars:24,parked:16,peds:28,view:850,pr:1.5,lod:1,det:130,tr:62},high:{cars:32,parked:22,peds:38,view:1250,pr:2,lod:1.7,det:280,tr:95}};
function quality(k){const q=Q[k];G.q={...q};G.city.detR=q.det;if(G.city.tr){G.city.tr.R=q.tr;G.city.tr.last=[1e9,1e9]}if(G.snow)G.snow.g.setDrawRange(0,k==='low'?2200:5200);r.setPixelRatio(Math.min(devicePixelRatio,q.pr));size();try{localStorage.gpq=k}catch{}document.querySelectorAll('[data-q]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.q===k))}
function size(){r.setSize(innerWidth,innerHeight,false);G.camera.aspect=innerWidth/innerHeight;G.camera.updateProjectionMatrix();if(map)hud.bigMap(G,true)}
addEventListener('resize',size);
function lock(){try{const p=$('c').requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch{}}
function menuButtons(){const s=G.readSave();$('nw').classList.toggle('on',!!s&&state==='menu');$('saveNote').classList.toggle('on',!!s&&state==='menu');$('go').textContent=state==='pause'?'Продолжить':s?'Продолжить':'Играть'}
function play(mode){if(state==='load')return;if(state==='menu'){if(mode==='cont'&&G.readSave())G.applySave();else G.newGame()}state='play';document.body.className='play';G.audio.init();G.audio.mute(false);lock();last=performance.now()}
function pause(){if(state!=='play')return;state='pause';document.body.className='pause';G.keys={};G.fire=G.rmb=false;map=false;hud.bigMap(G,false);G.audio.mute(true);document.exitPointerLock&&document.exitPointerLock();menuButtons()}
$('go').onclick=()=>play(state==='menu'&&G.readSave()?'cont':'new');$('nw').onclick=()=>play('new');document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>quality(b.dataset.q));$('sens').oninput=e=>G.sens=+e.target.value;$('vol').oninput=e=>{G.audio.vol=+e.target.value};
let hadLock=false;document.addEventListener('pointerlockchange',()=>{const l=!!document.pointerLockElement;if(hadLock&&!l&&state==='play'&&!map)pause();hadLock=l});
addEventListener('blur',()=>{G.keys={};G.fire=G.rmb=false});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('keydown',e=>{if(state!=='play'){if(e.code==='Enter'&&state!=='load'&&document.activeElement.tagName!=='BUTTON')play(state==='menu'&&G.readSave()?'cont':'new');return}if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','AltLeft'].includes(e.code)||(e.ctrlKey&&e.code!=='KeyR'))e.preventDefault();if(e.repeat)return;G.keys[e.code]=true;
  switch(e.code){case'KeyF':case'Enter':G.tryCar();break;case'KeyE':G.saveGame();break;case'KeyR':G.player.car?G.radio():G.reload();break;case'KeyH':if(G.player.car){G.player.car.s.tram?G.audio.bell():G.audio.honk(G.pos,G.pos);for(const m of G.peds)if(!m.cop&&G.dist(m,G.pos)<14)m.flee=2.5}break;case'KeyV':G.mode=(G.mode+1)%3;break;case'KeyG':if(G.player.car?.s.pol)G.player.car.siren=!G.player.car.siren;break;case'KeyM':map=!map;hud.bigMap(G,map);break;case'KeyP':case'Escape':map?(map=false,hud.bigMap(G,false)):pause();break;case'Digit1':G.select(0);break;case'Digit2':G.select(1);break;case'Digit3':G.select(2);break;case'Digit4':G.select(3)}});
addEventListener('keyup',e=>{G.keys[e.code]=false});
let drag=false;$('c').addEventListener('mousedown',e=>{if(state!=='play')return;if(!document.pointerLockElement){lock();drag=true}if(e.button===0){G.fire=true;G.fired=0}if(e.button===2)G.rmb=true});addEventListener('mouseup',e=>{drag=false;if(e.button===0)G.fire=false;if(e.button===2)G.rmb=false});
addEventListener('mousemove',e=>{if(state==='play'&&!map&&(document.pointerLockElement||drag))G.mouse(clampM(e.movementX),clampM(e.movementY))});const clampM=v=>Math.abs(v)>350?0:v;
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('wheel',e=>{if(state==='play'&&!map)G.cycle(e.deltaY>0?1:-1)},{passive:true});
let last=performance.now(),oa=0;G.fps=60;
function frame(t){requestAnimationFrame(frame);let dt=Math.min((t-last)/1000,.1);last=t;if(!(dt>0))dt=.001;if(state==='load')return;G.fps+=(1/Math.max(dt,.001)-G.fps)*.05;
  if(state==='play'&&!map){const n=dt>.034?Math.ceil(dt/.034):1;for(let i=0;i<n;i++)G.update(dt/n);hud.draw(G,dt)}else if(state==='menu'){oa+=dt*.06;const b=G.city.model.poi['Воскресенский собор'];G.world.time=16.1;const by=E(...b);G.world.update(0,{x:b[0],y:by,z:b[1]},1200);G.world.env(r,G.city);G.snow.update(dt,G.camera,.3,r.domElement.height);G.city.night.value=G.world.night;G.city.update(b[0],b[1],dt,1100);G.camera.position.set(b[0]+Math.sin(oa)*62,by+27,b[1]+Math.cos(oa)*62);G.camera.lookAt(b[0],by+10,b[1])}
  r.render(G.scene,G.camera)}
requestAnimationFrame(frame);let q0='mid';try{q0=localStorage.gpq||'mid'}catch{}
G.load((p,s)=>{$('bar').style.width=p*100+'%';$('ls').textContent=s}).then(()=>{state='menu';document.body.className='menu';quality(Q[q0]?q0:'mid');menuButtons();if(location.hash==='#play')play('new')}).catch(e=>{console.error(e);$('ls').textContent=location.protocol==='file:'?'Откройте игру через локальный сервер, см. README':'Не удалось загрузить: '+e.message});
