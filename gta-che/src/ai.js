import {E} from './relief.js';
import {rnd,pick,clamp,lerp,angd} from './geo.js';
import {Car,SPEC} from './cars.js';
import {Person,COP,PEDS} from './people.js';
import {skateAt,SKATE_R,STAD} from './stadium.js';
const VC=[15,13,11,9],TYPES=['yagorba','yagorba','yagorba','sheksna','sheksna','sheksna','hatch','hatch','les','marsh','marsh','truck','gt'];
export class AI{
  constructor(G){this.G=G;this.C=G.city;this.ts=0;this.ps=0;this.parkT=0;this.trams=[]}
  // ---------- маршруты
  off(e,lane){if(e.one){const n=Math.max(1,Math.round(e.w/3.5));return((lane%n)+.5)*e.w/n-e.w/2}const n=Math.max(1,Math.floor(e.w/2/3.2));return((lane%n)+.5)*(e.w/2)/n}
  pt(e,s,lane){const C=this.C,ax=C.vx(e.a),az=C.vz(e.a),dx=(C.vx(e.b)-ax)/e.L,dz=(C.vz(e.b)-az)/e.L,o=this.off(e,lane);return[ax+dx*s-dz*o,az+dz*s+dx*o,dx,dz]}
  dir(e){const C=this.C;return Math.atan2(C.vx(e.b)-C.vx(e.a),C.vz(e.b)-C.vz(e.a))}
  next(e){const o=this.C.out[e.b];if(!o)return null;const d=this.dir(e);let best=null,bs=-1e9;for(const n of o){if(n.b===e.a)continue;const a=Math.abs(angd(d,this.dir(n)));if(a>2.5)continue;const s=rnd(2.2)-a*1.1-(n.c-e.c)*.35;if(s>bs){bs=s;best=n}}return best||o.find(n=>n.b===e.a)||null}
  path(from,x,z){const C=this.C,R=C.nearestRoad(x,z,260);if(!R)return null;const goal=R.e.a,gx=C.vx(goal),gz=C.vz(goal),open=[[0,from]],g=new Map([[from,0]]),par=new Map;let n=0;
    const push=(f,v)=>{let i=open.push([f,v])-1;while(i){const p=(i-1)>>1;if(open[p][0]<=open[i][0])break;[open[p],open[i]]=[open[i],open[p]];i=p}},pop=()=>{const t=open[0],l=open.pop();if(open.length){open[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=open.length)break;if(c+1<open.length&&open[c+1][0]<open[c][0])c++;if(open[i][0]<=open[c][0])break;[open[c],open[i]]=[open[i],open[c]];i=c}}return t};
    while(open.length&&n++<5000){const[,v]=pop();if(v===goal){const r=[R.e];let q=v;while(q!==from){const e=par.get(q);r.unshift(e);q=e.a}return r}const o=C.out[v];if(o)for(const e of o){const c=g.get(v)+e.L;if(c<(g.get(e.b)??1e9)){g.set(e.b,c);par.set(e.b,e);push(c+Math.hypot(C.vx(e.b)-gx,C.vz(e.b)-gz),e.b)}}}return null}
  // ---------- появление
  spawnEdge(M,r0,r1,min=3){const p=this.G.pos,cam=this.G.cam;for(let k=0;k<14;k++){const a=rnd(6.283),r=rnd(r0,r1),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;const L=this.C.near(M,x,z,20).filter(e=>e.L>min);if(!L.length)continue;const e=pick(L),s=rnd(e.L),X=lerp(this.C.vx(e.a),this.C.vx(e.b),s/e.L),Z=lerp(this.C.vz(e.a),this.C.vz(e.b),s/e.L),d=Math.hypot(X-p.x,Z-p.z);if(d<r0*.8||d>r1*1.25)continue;if(d<150&&Math.abs(angd(cam.yaw,Math.atan2(X-p.x,Z-p.z)))<.75&&this.C.spatial.ray(p.x,p.y+2,p.z,X,p.y+1.5,Z)>=1)continue;return[e,s]}return null}
  clear(x,z,r){for(const c of this.G.cars)if(Math.hypot(c.x-x,c.z-z)<r)return false;return true}
  addCar(type,e,s,lane){const p=this.pt(e,s,lane);if(!this.clear(p[0],p[1],9))return null;const c=new Car(this.G.scene,type);c.x=p[0];c.z=p[1];c.y=this.C.eh(e,s/e.L);c.h=Math.atan2(p[2],p[3]);c.ed=e;c.lane=lane;c.nx=[];c.mood=rnd(.8,1.15);c.driver='npc';const v=6;c.vx=p[2]*v;c.vz=p[3]*v;this.G.addCar(c);return c}
  spawnPolice(){const q=this.spawnEdge(this.C.dcell,90,170,8);if(!q)return;const c=this.addCar('police',...q,0);if(c){c.cop=true;c.crew=2;c.siren=true;c.chase=true;c.driver='cop'}}
  // ---------- основной шаг
  update(dt){const G=this.G,p=G.pos;this.ts-=dt;this.ps-=dt;this.parkT-=dt;
    let nt=0,np=0,nc=0,nk=0,cf=0;for(const c of G.cars){if(c===G.player.car||c.s.tram)continue;const d=Math.hypot(c.x-p.x,c.z-p.z);if(c.parked){nk++;if(d>230&&c!==G.lastCar)c.rm=1}else if(c.chase){nc++;if(d>380||(c.wreck&&d>120)||(!G.stars&&d>150))c.rm=1}else{nt++;if(d>330||(c.wreck&&d>140)||(c.off&&d>160&&c!==G.lastCar))c.rm=1}}
    for(const q of G.peds){const d=Math.hypot(q.x-p.x,q.z-p.z);if(q.skate){if(d>175)q.rm=1}else if(q.cop){cf++;if(d>150)q.rm=1}else{np++;if(d>135||(q.dead&&q.deadT>25))q.rm=1}}
    if(this.ts<0&&nt<G.q.cars){this.ts=.12;const q=this.spawnEdge(this.C.dcell,70,290,6);if(q){const pol=Math.random()<.06,c=this.addCar(pol?'police':pick(TYPES),...q,Math.random()*2|0);if(c&&pol){c.cop=true;c.crew=2}}}
    if(this.parkT<0&&nk<G.q.parked){this.parkT=.15;this.spawnParked()}
    if(this.ps<0&&np<G.q.peds){this.ps=.1;const q=this.spawnEdge(this.C.pcell,28,115,4);if(q){const[e,s]=q,m=new Person(G.scene);m.pe=e;m.side=pick([-1,1]);const t=this.ppt(m,e,s);m.x=t[0];m.z=t[1];m.y=this.C.eh(e,s/e.L);if(this.C.collide(m,.35)||this.C.terrain(m.x,m.z)<-.3&&m.y<.1){m.remove()}else{m.h=this.dir(e);m.v0=rnd(1.1,1.7);m.brave=Math.random()<.14;G.peds.push(m)}}}
    // конькобежцы на катке стадиона «Металлург»
    {const ns=G.peds.reduce((n,q)=>n+(q.skate?1:0),0);this.skT=(this.skT??0)-dt;
      if(this.skT<0&&Math.hypot(p.x-STAD[0],p.z-STAD[1])<230){this.skT=.3;const NSK=Math.round(G.q.peds*.4);
        if(ns<NSK){const m=new Person(G.scene),r=pick(SKATE_R),dr=Math.random()<.5?1:-1,k={s:rnd(4*42+2*Math.PI*r),r,dir:dr,v:rnd(3.4,5.8),t:rnd(9),p0:rnd(6.28)};
          m.skate=true;m.sk=k;const q=skateAt(k.s,r);m.x=q[0];m.z=q[1];m.y=0;m.h=Math.atan2(q[2]*dr,q[3]*dr);G.peds.push(m)}}}
    const want=[0,1,2,4,5,7][G.stars];if(G.stars&&nc<want&&(this.polT=(this.polT||0)-dt)<0){this.polT=1.6;this.spawnPolice()}
    for(const c of G.cars){if(c===G.player.car)continue;if(c.s.tram){this.tram(c,dt);continue}if(c.driver&&!c.wreck){c.chase&&G.stars?this.police(c,dt):this.drive(c,dt)}else{c.thr=0;c.str=0;c.brk=c.driver?0:.4;c.hb=0}
      if(c.parked&&c.speed<.05&&Math.hypot(c.x-p.x,c.z-p.z)>6&&c.settled){c.pose(dt,this.C.spatial);continue}c.settled=c.t>1;c.physics(dt,this.C.spatial);c.pose(dt,this.C.spatial)}
    for(const q of G.peds)q.skate?this.skater(q,dt):q.cop?this.copFoot(q,dt):this.ped(q,dt)}
  spawnParked(){const G=this.G,C=this.C,p=G.pos;for(let k=0;k<6;k++){const a=rnd(6.28),r=rnd(35,200),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,W=[];for(const e of C.near(this.C.pcell,x,z,24))if((e.c===4||e.c===3)&&e.L>9)W.push(e);if(!W.length)continue;const e=pick(W),s=rnd(3,e.L-3),sd=pick([-1,1]),h=this.dir(e),o=sd*(e.w/2+(e.c===4?1.1:-1)),X=lerp(C.vx(e.a),C.vx(e.b),s/e.L)-Math.cos(h)*o,Z=lerp(C.vz(e.a),C.vz(e.b),s/e.L)+Math.sin(h)*o;const y=C.vh(e.a);if(y>.3||!this.clear(X,Z,6)||C.terrain(X,Z)<0)continue;const t={x:X,z:Z,y};if(C.collide(t,2.4))continue;if(Math.hypot(X-p.x,Z-p.z)<70&&Math.abs(angd(G.cam.yaw,Math.atan2(X-p.x,Z-p.z)))<.8)continue;const c=new Car(G.scene,pick(TYPES));c.x=X;c.z=Z;c.y=y;c.h=h+(sd<0?Math.PI:0);c.parked=true;G.addCar(c);return}}
  // ---------- водитель
  drive(c,dt){const G=this.G,C=this.C;if(!c.ed){const n=C.nearestRoad(c.x,c.z,80);if(!n){c.thr=0;c.brk=1;return}c.ed=n.e;c.nx=[]}if(!c.nx)c.nx=[];
    const e=c.ed,ax=C.vx(e.a),az=C.vz(e.a),dx=(C.vx(e.b)-ax)/e.L,dz=(C.vz(e.b)-az)/e.L;let t=(c.x-ax)*dx+(c.z-az)*dz;let need=0;
    while(c.nx.length<7&&need++<8){const l=c.nx.length?c.nx[c.nx.length-1]:e,n=this.next(l);if(!n)break;c.nx.push(n)}
    if(t>e.L-.6){if(c.nx.length){c.ed=c.nx.shift()}else{c.rm=Math.hypot(c.x-G.pos.x,c.z-G.pos.z)>120;c.brk=1;c.thr=0;return}}
    if(!c.chase&&!c.yield)for(const o of G.cars)if(o.siren&&o!==c&&G.dist(o,c)<28&&!o.wreck){c.yield=2;break}c.yield=Math.max(0,(c.yield||0)-dt);
    const sp=Math.max(c.f,0);let LA=5+sp*.5+Math.max(t,0),q=c.ed===e?e:c.ed,i=0;if(q!==e)LA=5+sp*.5;while(LA>q.L&&i<c.nx.length){LA-=q.L;q=c.nx[i++]}const P=this.pt(q,Math.min(LA,q.L),c.lane);if(c.yield>0){P[0]-=P[3]*1.5;P[1]+=P[2]*1.5}
    let v=(c.siren?1.7:1)*VC[c.ed.c]*(c.mood||1)*(c.scared>0?1.7:1),D=Math.max(0,c.ed.L-t),l=c.ed;for(const n of c.nx){const th=Math.abs(angd(this.dir(l),this.dir(n)));if(th>.22){const vt=clamp(11-th*5.5,3.6,12);v=Math.min(v,Math.sqrt(vt*vt+9*D))}D+=n.L;l=n;if(D>60)break}
    c.scared=Math.max(0,(c.scared||0)-dt);if(!(c.ghost>0))v=Math.min(v,c.chase&&G.stars?Math.max(7,this.ahead(c,v)):this.ahead(c,v));else c.ghost-=dt;this.steerTo(c,P[0],P[1],v,dt);
    if(c.f<.6){c.stuck=(c.stuck||0)+dt;if(c.stuck>3&&!c.honked){c.honked=1;G.audio.honk(c,G.pos)}if(c.stuck>7){c.ghost=2.2;c.stuck=v>2?4:2;c.honked=0;c.tries=(c.tries||0)+1;if(v>2)c.back=1.1;if(c.tries>2&&Math.hypot(c.x-G.pos.x,c.z-G.pos.z)>60)c.rm=1}}else{c.stuck=0;c.honked=0}
    if(c.back>0){c.back-=dt;c.thr=-1;c.brk=0;c.str*=-1}}
  steerTo(c,x,z,v,dt){const a=angd(c.h,Math.atan2(x-c.x,z-c.z));c.str=clamp(-a*2.6,-1,1);const f=c.f;c.hb=0;if(f>v+.7){c.thr=0;c.brk=clamp((f-v)*.16,.08,1)}else{c.brk=0;c.thr=v<.4?0:clamp((v-f)*.35,.0,1);if(v<.4)c.brk=1}}
  ahead(c,v){const G=this.G,S=Math.sin(c.h),K=Math.cos(c.h),R=6+c.s.len/2+Math.max(c.f,0)*1.25;const chk=(o,half,w)=>{const dx=o.x-c.x,dz=o.z-c.z;if(!(Math.abs(dx)<=R+4&&Math.abs(dz)<=R+4)||Math.abs((o.y||0)-c.y)>3)return;const f=dx*S+dz*K,l=-dx*K+dz*S-c.steer*-f*.35*-1;if(f<=0||f>R+half||Math.abs(l)>w)return;v=Math.min(v,Math.max(0,(f-half-c.s.len/2-1.6)*.95+Math.max(0,(o.vx||0)*S+(o.vz||0)*K)*.55))};
    for(const o of G.cars)if(o!==c){const a=Math.abs(angd(c.h,o.h));chk(o,a<.6||a>2.5?o.s.len/2:o.s.wid/2+.4,c.s.wid/2+(a<.6||a>2.5?o.s.wid/2-.1:o.s.len/2-.2))}for(const o of G.peds)if(!o.dead)chk(o,.3,c.s.wid/2+.5);if(!G.player.car)chk(G.player,.3,c.s.wid/2+.5);return v}
  railPose(c){const C=this.C,fwd=C.railStep(c.re,c.s0,c.dr,4.5,0),bak=C.railStep(c.re,c.s0,c.dr,-4.5,0),a=C.railAt(fwd.re,fwd.s0),b=C.railAt(bak.re,bak.s0);c.x=(a[0]+b[0])/2;c.z=(a[1]+b[1])/2;c.y=(a[2]+b[2])/2+.1-E(c.x,c.z);c.h=Math.atan2(a[0]-b[0],a[1]-b[1]);c.vx=Math.sin(c.h)*(c.sv||0);c.vz=Math.cos(c.h)*(c.sv||0);c.f=c.sv||0;c.pit=-Math.atan2(a[2]-b[2],9);c.root.position.set(c.x,c.y+E(c.x,c.z),c.z);c.root.rotation.set(c.pit,c.h,0);c.bm.visible=this.G.night>.25}
  bindTram(c){const q=this.C.railSnap(c.x,c.z,c.h);if(!q)return;c.re=q.re;c.s0=q.s0;c.dr=q.dr;c.sv=c.sv||0;this.railPose(c)}
  /** Игрок: газ, тормоз, после остановки задний ход. На стрелке A/D выбирают путь */
  driveTram(c,dt,fw,sd,hb){const G=this.G,C=this.C;if(c.re==null)this.bindTram(c);if(c.re==null)return;let v=c.sv||0;c.sw=sd;c.thr=fw;c.hb=hb?1:0;
    if(hb)v-=clamp(v,-6*dt,6*dt);else if(!fw)v-=clamp(v,-.45*dt,.45*dt);else if(v*fw<-.05)v+=clamp(-v,-3.2*dt,3.2*dt);else{const m=fw>0?c.s.vmax:5.2;v+=fw*1.85*Math.max(0,1-(Math.abs(v)/m)**2)*dt}
    const w=Math.sign(v)||0;if(w){let gap=80;const S=Math.sin(c.h)*w,K=Math.cos(c.h)*w,nose=c.s.len/2;for(const o of G.cars){if(o===c)continue;const x=o.x-c.x,z=o.z-c.z,f=x*S+z*K;if(f>nose&&f<70&&Math.abs(x*K-z*S)<(o.s.tram?2.6:2.4)&&Math.abs((o.y||0)-c.y)<3)gap=Math.min(gap,f-nose-(o.s.tram?o.s.len/2:o.s.wid/2)-1.2)}
      for(const p of G.peds)if(!p.dead){const x=p.x-c.x,z=p.z-c.z,f=x*S+z*K;if(f>nose&&f<40&&Math.abs(x*K-z*S)<1.8)gap=Math.min(gap,f-nose-.8)}
      v=w*Math.min(Math.abs(v),Math.sqrt(6*Math.max(0,gap)))}
    const a0=C.railAt(c.re,c.s0),n=C.railStep(c.re,c.s0,c.dr,v*dt,sd),a1=C.railAt(n.re,n.s0),moved=Math.hypot(a1[0]-a0[0],a1[1]-a0[1]);if(Math.abs(v)*dt>.04&&moved<.01){v=0;if(!c.told){c.told=1;G.hud.toast('Тупик. S — назад, F — выйти')}}else if(moved>.4)c.told=0;
    c.re=n.re;c.s0=n.s0;c.dr=n.dr;c.sv=v;this.railPose(c)}
  tram(c,dt){const G=this.G,P=c.path;if(c.driver!=='npc'){c.sv=0;c.f=0;c.vx=c.vz=0;if(c.re!=null)this.railPose(c);if(G.dist(c,G.pos)>150){let bs=10,bd=1e9;for(let s=10;s<c.len-10;s+=8){let i=1;while(c.cum[i]<s)i++;const m=this.C.mid(P[i-1],P[i],(s-c.cum[i-1])/(c.cum[i]-c.cum[i-1]||1)),d=Math.hypot(m[0]-c.x,m[1]-c.z);if(d<bd){bd=d;bs=s}}if(bd<28){c.s0=bs;c.dr=1;c.re=null;c.driver='npc';c.wait=2;c.trav=0}else return}else return}let v=c.wait>0?0:9.5;c.wait-=dt;c.trav=(c.trav||0)+Math.abs(c.sv||0)*dt;if(c.trav>420){c.trav=0;c.wait=7}c.f=c.sv||0;if(v)v=this.ahead(c,v);c.sv=(c.sv||0)+clamp(v-(c.sv||0),-5*dt,1.4*dt);let m=c.sv*dt;const at=s=>{s=clamp(s,0,c.len-.01);let i=1;while(c.cum[i]<s)i++;const a=P[i-1],b=P[i],t=(s-c.cum[i-1])/(c.cum[i]-c.cum[i-1]||1);const m=this.C.mid(a,b,t);m[2]+=E(m[0],m[1]);return m};c.s0+=m*c.dr;if(c.s0>c.len-10){c.s0=c.len-10;c.sv=0;const e=at(c.s0),b0=at(10),p=G.pos,D=(q,o)=>Math.hypot(q[0]-o.x,q[1]-o.z);if(D(e,p)>300&&D(b0,p)>300&&!G.cars.some(o=>o!==c&&o.s.tram&&D(b0,o)<40)){c.s0=10;c.wait=5}}/* конечная: пока игрок не видит, трамвай уходит в начало линии */const a=at(c.s0+4.5*c.dr),b=at(c.s0-4.5*c.dr);c.x=(a[0]+b[0])/2;c.z=(a[1]+b[1])/2;c.y=(a[2]+b[2])/2+.1-E(c.x,c.z);c.h=Math.atan2(a[0]-b[0],a[1]-b[1]);c.vx=Math.sin(c.h)*c.sv;c.vz=Math.cos(c.h)*c.sv;c.root.position.set(c.x,c.y+E(c.x,c.z),c.z);c.root.rotation.set(-Math.atan2(a[2]-b[2],9),c.h,0);c.bm.visible=G.night>.25}
  initTrams(){const G=this.G;this.C.tramPaths.slice(0,4).forEach((P,k)=>{const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const len=cum[cum.length-1],n=k?(len>3000?2:1):4;for(let j=0;j<n;j++){const c=new Car(G.scene,'tram',0xc93a2c);Object.assign(c,{path:P,cum,len,s0:len*(j+.5)/n,dr:1,driver:'npc',wait:0});this.tram(c,.01);G.addCar(c)}})}
  // ---------- пешеход
  ppt(m,e,s){const C=this.C,ax=C.vx(e.a),az=C.vz(e.a),dx=(C.vx(e.b)-ax)/e.L,dz=(C.vz(e.b)-az)/e.L,o=e.c>=5?m.side*Math.min(.5,e.w*.25):(e.rev?-1:1)*m.side*(e.w/2+(e.c<4?1.15:.3));return[ax+dx*s-dz*o,az+dz*s+dx*o]}
  ped(m,dt){const G=this.G,C=this.C,p=G.player;if(m.dead){m.deadT=(m.deadT||0)+dt;m.sp=0;this.slide(m,dt);m.animate(dt);return}if(m.stun>0){m.stun-=dt;m.sp=0;this.slide(m,dt);m.animate(dt);if(m.stun<=0&&!m.angry)m.flee=9;return}
    let tx,tz,v=m.v0;if(m.angry&&!p.dead&&!p.car&&G.dist(m,p)<30){tx=p.x;tz=p.z;v=5;const d=G.dist(m,p);if(d<1.35){v=0;m.h+=angd(m.h,Math.atan2(p.x-m.x,p.z-m.z))*Math.min(1,dt*9);m.cd=(m.cd||0)-dt;if(m.cd<0){m.cd=rnd(.7,1.3);m.punch=.34;m.swing++;G.audio.punch();G.hurtPlayer(6,m)}}}
    else if(m.flee>0){m.flee-=dt;const t=m.threat||p;const a=Math.atan2(m.x-t.x,m.z-t.z)+(m.fa||(m.fa=rnd(-.7,.7)));tx=m.x+Math.sin(a)*6;tz=m.z+Math.cos(a)*6;v=5.4;if(m.flee<=0){m.fa=0;const L=C.near(C.pcell,m.x,m.z,40);let b=null,bd=1e9;for(const e of L){const d=C.edgeDist(e,m.x,m.z)[0];if(d<bd){bd=d;b=e}}m.pe=b||m.pe}}
    else{const e=m.pe;const E=this.ppt(m,e,e.L);tx=E[0];tz=E[1];if(Math.hypot(tx-m.x,tz-m.z)<.9){const o=(C.pout[e.b]||[]).filter(n=>n.b!==e.a);m.pe=o.length?pick(o):(C.pout[e.b]||[e]).find(n=>n.b===e.a)||e}}
    const a=Math.atan2(tx-m.x,tz-m.z);m.h+=angd(m.h,a)*Math.min(1,dt*7);m.sp+=(v-m.sp)*Math.min(1,dt*6);this.move(m,Math.sin(m.h)*m.sp*dt,Math.cos(m.h)*m.sp*dt,dt);if(m.hitw){m.hw=(m.hw||0)+dt;if(m.hw>1.2){m.hw=0;m.fa=rnd(-2.4,2.4);if(!m.flee){m.side*=-1;const o=C.pout[m.pe.a];m.pe=(o&&pick(o))||m.pe}}}m.animate(dt)}
  skater(m,dt){const k=m.sk;if(m.dead||m.stun>0){if(m.dead){m.deadT=(m.deadT||0)+dt;if(m.deadT>20)m.rm=1}else m.stun-=dt;m.sp=0;this.slide(m,dt);m.animate(dt);return}
    k.t+=dt;const v=k.v*(1+.2*Math.sin(k.t*.6+k.p0));k.s+=v*k.dir*dt;const q=skateAt(k.s,k.r);m.x=q[0];m.z=q[1];m.y=0;
    const tx=q[2]*k.dir,tz=q[3]*k.dir,a=Math.atan2(tx,tz);m.h+=angd(m.h,a)*Math.min(1,dt*5);m.sp=v;m.vx=tx*v;m.vz=tz*v;m.animate(dt)}
  slide(m,dt){if(Math.abs(m.kx)+Math.abs(m.kz)>.05){this.move(m,m.kx*dt,m.kz*dt,dt);const k=Math.exp(-dt*3.4);m.kx*=k;m.kz*=k}else this.move(m,0,0,dt)}
  move(m,dx,dz,dt){const C=this.C,S=C.spatial;S.step(m,m.x+dx,m.z+dz);m.hitw=!!S.collide(m,.32);const g=S.ground(m.x,m.z,m.y).height;m.vy-=19*dt;m.y+=m.vy*dt;if(m.y<=g||(m.vy<=0&&m.y-g<.3)){m.y=g;m.vy=0;m.air=false}else m.air=m.y-g>.35;
    m.swim=false;if(g<-2.6&&m.y<-2.7+.05){m.y=-2.7;m.vy=0;m.swim=!m.dead;m.air=false}}
  // ---------- полиция
  police(c,dt){const G=this.G,C=this.C,p=G.player,t=p.car||p,d=G.dist(c,t);c.siren=true;c.lo=(c.lo||0)-dt;if(c.lo<0){c.lo=.35;c.see=d<90&&C.spatial.ray(c.x,c.y+1.2,c.z,t.x,t.y+1.2,t.z)>=1;if(c.see)G.seen=0}
    const slow=!p.car||p.car.speed<2.5;if(!p.car&&d<95){if(d<(c.dm??1e9)-1.5){c.dm=d;c.nt=0}else c.nt=(c.nt||0)+dt}else{c.dm=1e9;c.nt=0}
    if(d<(p.car?9:15)&&slow&&c.see||c.nt>3.5){c.thr=0;c.brk=1;c.hb=0;c.str=0;if(c.speed<2.5&&c.crew>0){for(let i=0;i<c.crew;i++){const m=new Person(G.scene,COP),s=i?-1:1;m.cop=true;m.car=c;m.hp=80;m.x=c.x+Math.cos(c.h)*s*1.6;m.z=c.z-Math.sin(c.h)*s*1.6;m.y=c.y;m.h=c.h;m.setGun(G.stars>=4?3:2);G.peds.push(m)}c.crew=0;c.driver=null}return}
    if(d<45&&c.see||d<14){const k=clamp(d/28,0,.9),x=t.x+(t.vx||0)*k,z=t.z+(t.vz||0)*k;c.route=null;let v=clamp((p.car?p.car.speed+7:d*.9),5,c.s.vmax);const a=Math.abs(angd(c.h,Math.atan2(x-c.x,z-c.z)));v=Math.min(v,lerp(c.s.vmax,8,clamp(a*1.2,0,1)));this.steerTo(c,x,z,v,dt);if(a>1.9&&c.f>4)c.hb=1}
    else{c.rt=(c.rt||0)-dt;if(c.rt<0||!c.ed){c.rt=rnd(2.2,3.6);const n=C.nearestRoad(c.x,c.z,120);if(n){let s=n.e;const dd=Math.abs(angd(c.h,this.dir(s)));if(dd>1.7&&!s.one){const r=(C.out[s.b]||[]).find(q=>q.b===s.a);if(r)s=r}const r=this.path(s.b,t.x,t.z);if(r){c.ed=s;c.nx=r.slice(0,40)}}}c.mood=1.35;this.drive(c,dt);return}
    if(c.speed<1){c.stk=(c.stk||0)+dt;if(c.stk>1.6){c.back=1.2;c.stk=0}}else c.stk=0;if(c.back>0){c.back-=dt;c.thr=-1;c.brk=0;c.str*=-1}}
  copFoot(m,dt){const G=this.G,C=this.C,p=G.player;if(m.dead||m.stun>0){if(m.dead){m.deadT=(m.deadT||0)+dt;if(m.deadT>20)m.rm=1}else m.stun-=dt;m.sp=0;m.aim=0;this.slide(m,dt);m.animate(dt);return}
    const t=p.car||p,d=G.dist(m,t),h=m.car;let tx=t.x,tz=t.z,v=5.6;m.aim=0;
    if(h&&!h.wreck&&!h.gone&&!h.driver&&(!G.stars||d>(p.car?42:110))){tx=h.x;tz=h.z;if(G.dist(m,h)<3){h.crew++;h.driver='cop';h.ed=null;h.nx=[];if(!G.stars){h.siren=false;h.chase=false}else h.chase=true;m.rm=1;return}}
    else if(!G.stars){v=0;if(d>60)m.rm=1}
    else if(m.hitw&&(m.side2=(m.side2||0)+dt)>.5){m.side2=0;m.dn=(m.dn||0)+1;m.det=1.2+Math.min(m.dn,5)*.7;if(!m.ds||m.dn%3===0)m.ds=pick([-1,1])}
    else{m.lo=(m.lo||0)-dt;if(m.lo<0){m.lo=.3;m.see=d<70&&C.spatial.ray(m.x,m.y+1.5,m.z,t.x,t.y+1.1,t.z)>=1;if(m.see)G.seen=0}
      if(G.stars>=2&&m.see&&d<32&&d>2){m.aim=1;v=d>16?3.4:d>8?1.6:0;m.pitch=Math.atan2(m.y+E(m.x,m.z)-t.y-E(t.x,t.z),d);m.cd=(m.cd??rnd(.5,1))-dt;if(m.cd<0){m.cd=G.stars>=4?rnd(.18,.4):rnd(.7,1.4);m.recoil=1;const hit=Math.random()<clamp(.62-d*.013-(p.car?p.car.speed*.02:p.sp*.035),.08,.6);const sx=m.x+Math.sin(m.h)*.7,sz=m.z+Math.cos(m.h)*.7,sy=m.y+1.42+E(sx,sz),e=hit?0:1.1;G.tracer(sx,sy,sz,t.x+rnd(-e,e),t.y+E(t.x,t.z)+1+rnd(-e,e)*.5,t.z+rnd(-e,e));G.audio.shot(G.dist(m,G.pos),G.stars>=4);if(hit){if(p.car)p.car.hurt(26);if(!p.car||Math.random()<.3)G.hurtPlayer(G.stars>=4?5:7,m)}}}
      else if(d<1.8&&!p.dead){v=0;G.arrest(dt,m)}}
    if(m.det>0){m.det-=dt;v=5.6;m.aim=0}const a=Math.atan2(tx-m.x,tz-m.z)+(m.det>0?m.ds*1.5:0);m.h+=angd(m.h,a)*Math.min(1,dt*9);m.sp+=(v-m.sp)*Math.min(1,dt*7);this.move(m,Math.sin(m.h)*m.sp*dt,Math.cos(m.h)*m.sp*dt,dt);m.animate(dt)}
  scare(x,z,r){for(const m of this.G.peds)if(!m.cop&&!m.dead&&Math.hypot(m.x-x,m.z-z)<r){if(!m.angry){m.flee=rnd(6,12);m.threat={x,z}}}for(const c of this.G.cars)if(c.driver==='npc'&&Math.hypot(c.x-x,c.z-z)<r)c.scared=8}
}
