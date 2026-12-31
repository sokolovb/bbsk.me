import {clamp} from './geo.js';
/** Звуковые эффекты синтезируются; радио в машине играет реальные интернет-потоки станций Череповца */
export const STATIONS=[null,
 {n:'РАДИО ТРАНСМИТ',d:'104.6 FM · Череповец',u:'https://radio.transmit.ru/listen/transmit/transmit_192.mp3'},
 {n:'ДОРОЖНОЕ РАДИО',d:'103.9 FM · дорожные хиты',u:'https://dorognoe.hostingradio.ru/dorognoe'},
 {n:'РУССКОЕ РАДИО',d:'102.1 FM · русская поп-музыка',u:'https://rusradio.hostingradio.ru/rusradio128.mp3'},
 {n:'DFM',d:'87.5 FM · танцевальная музыка',u:'https://dfm.hostingradio.ru/dfm128.mp3'},
 {n:'РАДИО ШАНСОН',d:'105.0 FM · шансон',u:'https://chanson.hostingradio.ru:8041/chanson128.mp3'}];
export class Audio{
  constructor(o={}){this.vol=.8;this.st=1;this.muted=false;this.lastCar=false;this.el=null;this.elFactory=o.elFactory||(()=>new globalThis.Audio());this.timeoutMs=o.timeoutMs??8000;this.timer=null;this.activeUrl=null;this.wantPlaying=false;this.onFallback=o.onFallback||null}
  init(){if(this.c)return void this.c.resume();const c=this.c=new(window.AudioContext||window.webkitAudioContext);const m=this.m=c.createGain();m.gain.value=this.vol;const cp=c.createDynamicsCompressor();m.connect(cp);cp.connect(c.destination);
    const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=n;
    const loop=(f,q,type='bandpass')=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(m);s.start();return{f:b,g}};
    this.skid=loop(1500,3);this.wind=loop(320,.4,'lowpass');this.wind.g.gain.value=.035;
    const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=400;const eg=c.createGain();eg.gain.value=0;lp.connect(eg);eg.connect(m);this.eo=[['sawtooth',1,.5],['square',.5,.35],['sawtooth',1.51,.16]].map(([t,k,v])=>{const o=c.createOscillator(),g=c.createGain();o.type=t;g.gain.value=v;o.connect(g);g.connect(lp);o.start();return[o,k]});this.elp=lp;this.eg=eg;
    const so=c.createOscillator(),sg=c.createGain(),lf=c.createOscillator(),lg=c.createGain();so.type='triangle';so.frequency.value=950;lf.type='sine';lf.frequency.value=.45;lg.gain.value=380;lf.connect(lg);lg.connect(so.frequency);sg.gain.value=0;so.connect(sg);sg.connect(m);so.start();lf.start();this.sg=sg;
  }
  set(p,v,k=.08){p.setTargetAtTime(v,this.c.currentTime,k)}
  mute(b){this.muted=!!b;if(this.c)this.set(this.m.gain,b?0:this.vol,.05);this.radioTick(this.lastCar)}
  ensureRadioEl(){if(this.el)return this.el;const el=this.el=this.elFactory();const on=(ev,fn)=>{if(el.addEventListener)el.addEventListener(ev,fn);else el['on'+ev]=fn};on('playing',()=>{this.clearTimer();this.wantPlaying=false});on('error',()=>this.failRadio(this.activeUrl));return el}
  clearTimer(){if(this.timer){clearTimeout(this.timer);this.timer=null}}
  radioTick(car){this.lastCar=!!car;const st=STATIONS[this.st];
    if(this.muted||!this.lastCar||!st){const el=this.el;this.wantPlaying=false;this.clearTimer();if(el){el.volume=this.muted?0:this.vol;el.pause();if(!st){this.activeUrl=null;if(el.removeAttribute)el.removeAttribute('src');else el.src='';if(el.load)el.load()}}return}
    const el=this.ensureRadioEl();el.volume=this.vol;
    if(this.activeUrl!==st.u){this.activeUrl=st.u;el.src=st.u;if(el.load)el.load();this.requestPlay()}
    else if(!this.wantPlaying&&el.paused)this.requestPlay()}
  requestPlay(){const el=this.el,url=this.activeUrl;this.wantPlaying=true;this.clearTimer();const timer=setTimeout(()=>{if(this.activeUrl===url)this.failRadio(url)},this.timeoutMs);if(timer.unref)timer.unref();this.timer=timer;const p=el.play();if(p&&p.catch)p.catch(e=>{if(e&&e.name==='AbortError')return;this.failRadio(url)})}
  failRadio(url){if(this.muted||!this.lastCar)return;if(url!==undefined&&url!==this.activeUrl)return;if(this.st===0)return;this.clearTimer();this.wantPlaying=false;this.st=0;this.activeUrl=null;const el=this.el;if(el){el.pause();if(el.removeAttribute)el.removeAttribute('src');else el.src='';if(el.load)el.load()}if(this.onFallback)this.onFallback()}
  frame(G){const car=G.player.car;this.radioTick(!!car);if(!this.c)return;if(car&&!car.wreck){const s=Math.abs(car.f)/car.s.vmax,gear=Math.min(4,s*5.2|0),r=clamp(s*5.2-gear,0,1),rp=.22+(gear?.25+r*.55:r*.8)+Math.max(car.thr,0)*.1,b=car.s.tram?70*(1+s*1.9):(car.s.mass>4000?34:car.type==='gt'?58:46)*(1+rp*2.1);for(const[o,k]of this.eo)this.set(o.frequency,b*k,.05);this.set(this.elp.frequency,260+rp*900+Math.max(car.thr,0)*700);this.set(this.eg.gain,.09+Math.max(car.thr,0)*.07);this.set(this.skid.g.gain,car.skid?.16:0,.04)}else{this.set(this.eg.gain,0,.06);this.set(this.skid.g.gain,0,.05)}
    let d=1e9;for(const c of G.cars)if(c.siren&&!c.wreck)d=Math.min(d,G.dist(c,G.pos));this.set(this.sg.gain,clamp(.085*(1-d/170),0,.085),.15)}
  env(g,t,a,v,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d)}
  tone(t,f,type,v,d,o={}){const c=this.c,s=c.createOscillator(),g=c.createGain();s.type=type;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d*.8);if(o.det)s.detune.value=o.det;this.env(g,t,o.a||.004,v,d);let n=s;if(o.lp){const b=c.createBiquadFilter();b.type='lowpass';b.frequency.setValueAtTime(o.lp,t);b.frequency.exponentialRampToValueAtTime(Math.max(120,o.lp*.3),t+d);b.Q.value=o.q||2;s.connect(b);n=b}n.connect(g);g.connect(o.out||this.m);s.start(t);s.stop(t+d+.1)}
  noise(t,f,q,v,d,o={}){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;const b=c.createBiquadFilter();b.type=o.type||'bandpass';b.frequency.setValueAtTime(f,t);if(o.to)b.frequency.exponentialRampToValueAtTime(o.to,t+d);b.Q.value=q;const g=c.createGain();this.env(g,t,.002,v,d);s.connect(b);b.connect(g);g.connect(o.out||this.m);s.start(t,Math.random());s.stop(t+d+.1)}
  // ---------- эффекты
  v(d){return this.c?clamp(1-d/130,0,1)**1.6:0}
  shot(d,auto){const v=this.v(d);if(!v)return;const t=this.c.currentTime;this.noise(t,auto?1700:1200,.5,.75*v,.16,{to:260,type:'lowpass'});this.tone(t,170,'square',.22*v,.07,{to:55})}
  punch(){if(!this.c)return;const t=this.c.currentTime;this.noise(t,420,.8,.6,.09,{type:'lowpass'});this.tone(t,120,'sine',.4,.09,{to:55})}
  swing(){if(this.c)this.noise(this.c.currentTime,900,1.2,.1,.13,{to:2400})}
  crash(d,p){const v=this.v(d)*clamp(p/16,.15,1);if(!v)return;const t=this.c.currentTime;this.noise(t,700,.5,.8*v,.28,{type:'lowpass'});this.noise(t+.02,3400,3,.3*v,.34);this.tone(t,95,'triangle',.5*v,.18,{to:38})}
  boom(d){const v=this.v(d*.5);if(!v)return;const t=this.c.currentTime;this.noise(t,900,.4,1.3*v,1.5,{to:60,type:'lowpass'});this.tone(t,85,'sine',1*v,.9,{to:24})}
  honk(o,p){const v=this.v(Math.hypot(o.x-p.x,o.z-p.z)*1.4);if(!v)return;const t=this.c.currentTime;for(const f of[392,494])this.tone(t,f,'square',.05*v,.42,{lp:1800})}
  bell(){if(!this.c)return;const t=this.c.currentTime;for(const q of[0,.17,.34])for(const[f,v]of[[1180,.13],[1905,.07],[3120,.035]])this.tone(t+q,f,'sine',v,.5)}
  pick(){if(!this.c)return;const t=this.c.currentTime;[523,784,1046].forEach((f,i)=>this.tone(t+i*.06,f,'triangle',.16,.16))}
  save(){if(!this.c)return;const t=this.c.currentTime;[392,523,659].forEach((f,i)=>this.tone(t+i*.07,f,'sine',.14,.2))}
  click(){if(this.c)this.noise(this.c.currentTime,2600,4,.25,.04)}
  foot(run){if(this.c)this.noise(this.c.currentTime,run?520:380,1,.07,.05,{type:'lowpass'})}
  door(){if(!this.c)return;const t=this.c.currentTime;this.noise(t,500,1,.4,.08,{type:'lowpass'});this.tone(t,110,'sine',.3,.08,{to:60})}
}
