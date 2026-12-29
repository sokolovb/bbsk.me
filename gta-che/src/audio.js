import {rng,clamp} from './geo.js';
/** Весь звук синтезируется: моторы, сирены, выстрелы и оригинальная генеративная музыка */
export const STATIONS=[null,
 {n:'ВОЛГО-БАЛТ FM',d:'танцевальные хиты',bpm:126,k:0,say:['Волго-Балт эф эм. Дискотека двухтысячных, танцует весь Череповец!','Мороз крепчает, а Волго-Балт греет. С наступающим, Череповец!']},
 {n:'РАДИО ТРАССА',d:'песни для тех, кто за рулём',bpm:112,k:1,say:['Радио Трасса. Ровной дороги, водитель!','Радио Трасса напоминает: на дорогах гололёд, держите дистанцию!']},
 {n:'ДВОР FM',d:'гитара у подъезда',bpm:92,k:2,say:['Двор эф эм. Для тех, кто вырос в этом дворе. Привет Джиму и всей компании!','Вы слушаете Двор эф эм. Соседи тоже слушают.']}];
export class Audio{
  constructor(){this.vol=.8;this.st=2}
  init(){if(this.c)return void this.c.resume();const c=this.c=new(window.AudioContext||window.webkitAudioContext);const m=this.m=c.createGain();m.gain.value=this.vol;const cp=c.createDynamicsCompressor();m.connect(cp);cp.connect(c.destination);
    const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=n;
    const loop=(f,q,type='bandpass')=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(m);s.start();return{f:b,g}};
    this.skid=loop(1500,3);this.wind=loop(320,.4,'lowpass');this.wind.g.gain.value=.035;
    const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=400;const eg=c.createGain();eg.gain.value=0;lp.connect(eg);eg.connect(m);this.eo=[['sawtooth',1,.5],['square',.5,.35],['sawtooth',1.51,.16]].map(([t,k,v])=>{const o=c.createOscillator(),g=c.createGain();o.type=t;g.gain.value=v;o.connect(g);g.connect(lp);o.start();return[o,k]});this.elp=lp;this.eg=eg;
    const so=c.createOscillator(),sg=c.createGain(),lf=c.createOscillator(),lg=c.createGain();so.type='triangle';so.frequency.value=950;lf.type='sine';lf.frequency.value=.45;lg.gain.value=380;lf.connect(lg);lg.connect(so.frequency);sg.gain.value=0;so.connect(sg);sg.connect(m);so.start();lf.start();this.sg=sg;
    this.rg=c.createGain();this.rg.gain.value=0;const de=c.createDelay(1),df=c.createGain();de.delayTime.value=.31;df.gain.value=.3;this.rg.connect(m);this.fx=c.createGain();this.fx.connect(this.rg);this.fx.connect(de);de.connect(df);df.connect(de);de.connect(this.rg);this.step=0;this.nt=0}
  set(p,v,k=.08){p.setTargetAtTime(v,this.c.currentTime,k)}
  mute(b){if(b&&window.speechSynthesis)speechSynthesis.cancel();if(this.c)this.set(this.m.gain,b?0:this.vol,.05)}
  frame(G){if(!this.c)return;const car=G.player.car;if(car&&!car.wreck){const s=Math.abs(car.f)/car.s.vmax,gear=Math.min(4,s*5.2|0),r=clamp(s*5.2-gear,0,1),rp=.22+(gear?.25+r*.55:r*.8)+Math.max(car.thr,0)*.1,b=car.s.tram?70*(1+s*1.9):(car.s.mass>4000?34:car.type==='gt'?58:46)*(1+rp*2.1);for(const[o,k]of this.eo)this.set(o.frequency,b*k,.05);this.set(this.elp.frequency,260+rp*900+Math.max(car.thr,0)*700);this.set(this.eg.gain,.09+Math.max(car.thr,0)*.07);this.set(this.skid.g.gain,car.skid?.16:0,.04)}else{this.set(this.eg.gain,0,.06);this.set(this.skid.g.gain,0,.05)}
    let d=1e9;for(const c of G.cars)if(c.siren&&!c.wreck)d=Math.min(d,G.dist(c,G.pos));this.set(this.sg.gain,clamp(.085*(1-d/170),0,.085),.15);
    const st=STATIONS[this.st];const on=car&&st;this.set(this.rg.gain,on?.42:0,.12);if(on)this.music(st)}
  env(g,t,a,v,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d)}
  tone(t,f,type,v,d,o={}){const c=this.c,s=c.createOscillator(),g=c.createGain();s.type=type;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d*.8);if(o.det)s.detune.value=o.det;this.env(g,t,o.a||.004,v,d);let n=s;if(o.lp){const b=c.createBiquadFilter();b.type='lowpass';b.frequency.setValueAtTime(o.lp,t);b.frequency.exponentialRampToValueAtTime(Math.max(120,o.lp*.3),t+d);b.Q.value=o.q||2;s.connect(b);n=b}n.connect(g);g.connect(o.out||this.m);s.start(t);s.stop(t+d+.1)}
  noise(t,f,q,v,d,o={}){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;const b=c.createBiquadFilter();b.type=o.type||'bandpass';b.frequency.setValueAtTime(f,t);if(o.to)b.frequency.exponentialRampToValueAtTime(o.to,t+d);b.Q.value=q;const g=c.createGain();this.env(g,t,.002,v,d);s.connect(b);b.connect(g);g.connect(o.out||this.m);s.start(t,Math.random());s.stop(t+d+.1)}
  /** Голос ведущего: системный синтез речи, если есть русский голос */
  say(s){const y=window.speechSynthesis;if(!y)return;y.cancel();if(!s)return;const v=y.getVoices().find(v=>/^ru/i.test(v.lang));if(!v)return;const u=new SpeechSynthesisUtterance(s.say[Math.random()*s.say.length|0]);u.voice=v;u.lang=v.lang;u.rate=1.12;u.volume=this.vol*.8;y.speak(u)}
  // Мелодии строятся случайным блужданием по гамме от зерна такта, готовых тем здесь нет
  music(S){const c=this.c,q=60/S.bpm/4;if(this.nt<c.currentTime-.3)this.nt=c.currentTime+.05;while(this.nt<c.currentTime+.18){this.tick(S,this.step++,this.nt,q);this.nt+=q}}
  tick(S,i,t,q){const o=this.fx,s=i%16,bar=i>>4,ph=bar>>2,R=rng(S.k*971+ph*37+s*5+(bar%2)*211),P=rng(S.k*53+(bar%8)*7+(bar>>5)*13),hz=n=>55*2**(n/12),sc=[0,2,3,5,7,8,10],nt=(d,oc)=>hz(sc[((d%7)+7)%7]+12*(oc+Math.floor(d/7)));
    const kick=(v=.5)=>this.tone(t,150,'sine',v,.24,{to:42,out:o}),hat=(v)=>this.noise(t,8500,1,v,.05,{type:'highpass',out:this.rg}),sn=(v)=>{this.noise(t,1900,.7,v,.17,{out:o});this.tone(t,210,'triangle',v*.6,.1,{to:130,out:o})};const root=[0,5,3,4,0,2,5,4][(P()*8|0)];
    // танцевальный поп: прямая бочка, бас в слабую долю, аккорды и лид
    if(S.k===0){if(s%4===0)kick(.6);if(s%4===2)hat(.14);if(s%8===4)sn(.22);if(s%4===2)this.tone(t,nt(root,1),'sawtooth',.2,q*1.6,{lp:900,out:o});if([0,3,6,10,12].includes(s))for(const k of[0,2,4])this.tone(t,nt(root+k,3),'sawtooth',.03,q*1.6,{lp:3200,out:o});if(bar%8>1&&R()<(s%4===0?.7:.3))this.tone(t,nt(root+(R()*6|0),4),'square',.035,q*1.8,{lp:3600,out:o})}
    // дорожная эстрада: бас-аккорд и «баян» с биением
    if(S.k===1){if(s%8===0){kick(.42);this.tone(t,nt(root,1),'triangle',.3,q*3,{out:o})}if(s%8===4){kick(.2);this.tone(t,nt(root+4,0),'triangle',.3,q*3,{out:o})}if(s%4===2){hat(.08);for(const k of[0,2,4])this.tone(t,nt(root+k,2),'square',.022,q*1.3,{lp:1900,out:o})}if(s===4||s===12)sn(.13);if(s%2===0&&R()<(s%4===0?.8:.38)&&bar%4!==3){const f=nt(root+(R()*6|0),3);for(const d of[-9,9])this.tone(t,f,'sawtooth',.03,q*(s%4===0?3.4:1.7),{lp:2300,a:.03,det:d,out:o})}}
    if(S.k===2){const a=[0,4,2,4,7,4,2,4][(i%8)];if(s%2===0)this.tone(t,nt(root+a/1,s%8===0?1:2),'triangle',.2,q*3.4,{lp:2600,out:o});if(s%2===0)this.tone(t,nt(root+a,2)*2.001,'sine',.03,q*2,{out:o});if(s%8===0)this.tone(t,nt(root,1),'triangle',.26,q*5,{out:o});if(s%8===4)this.noise(t,1200,1,.07,.07,{out:o});if(s%4===0&&R()<.62&&bar%4!==3)this.tone(t,nt(root+4+(R()*5|0),2),'sawtooth',.05,q*4.4,{lp:1300,a:.06,det:R()*8,out:o})}}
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
