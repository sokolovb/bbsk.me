import {E} from './relief.js';
import * as T from 'three';
import {Geo,rnd,pick,clamp,lerp,angd,mul} from './geo.js';
import {glow,sign} from './textures.js';
import {hdGeo} from './carhd.js';
// Собственные вымышленные модели. len,wid,h - габариты; vmax м/с
export const SPEC={
  yagorba:{n:'Ягорба-06',len:4.1,wid:1.64,hood:.86,roof:1.42,cab:[-1.35,-.72,.62,.98],trunk:.9,mass:1050,vmax:39,acc:7.2,grip:7.5,w:.29,cols:[0xc8b98a,0x8f2f2a,0xe6e2d8,0x3f6a8c,0x4f6b4a,0x7a8a92],round:0,f:5},
  sheksna:{n:'Шексна 110',len:4.35,wid:1.72,hood:.84,roof:1.44,cab:[-1.6,-.95,.35,1.15],trunk:.98,mass:1150,vmax:46,acc:8.6,grip:8.6,w:.3,cols:[0x9aa3a8,0x2b3a4a,0x6a1f2a,0x1f5a4a,0xd8d8d4,0x222428],round:.08,f:5},
  hatch:{n:'Белка',len:3.6,wid:1.58,hood:.82,roof:1.42,cab:[-1.66,-1.3,.4,.98],trunk:.9,mass:900,vmax:41,acc:8,grip:8.4,w:.28,cols:[0xd8a02a,0xb43a2c,0x3a7a9c,0xe8e4da,0x5a8a4a],round:.05,f:3},
  les:{n:'Лесовик 4x4',len:3.9,wid:1.78,hood:1.12,roof:1.9,cab:[-1.8,-1.76,.42,.66],trunk:1.12,mass:1700,vmax:35,acc:7,grip:8,w:.38,cols:[0x4f5f3c,0x6a6f5a,0xe0ddd2,0x7a3a2a],round:0,f:3,lift:.14},
  gt:{n:'Рысь GT',len:4.35,wid:1.84,hood:.74,roof:1.2,cab:[-1.5,-.72,.2,1],trunk:.86,mass:1200,vmax:61,acc:13.5,grip:10.5,w:.32,cols:[0xe0621c,0x17181b,0xf0c020,0xb01c28,0xe8e8ea],round:.12,f:1,spoil:1},
  marsh:{n:'Маршрутка «Молния»',len:5.4,wid:1.95,hood:1.15,roof:2.35,cab:[-2.66,-2.62,1.45,2.1],trunk:1.1,mass:2300,vmax:33,acc:5.6,grip:7,w:.34,cols:[0xf0c030,0xf0eee6,0xe8a020],round:0,f:3,van:1},
  truck:{n:'Прокатчик-55',len:7,wid:2.3,hood:1.3,roof:2.5,cab:[1.2,1.25,2.75,3.1],trunk:.9,mass:6000,vmax:28,acc:4.6,grip:6.6,w:.48,cols:[0x2f5a80,0xc8672a,0x6a7278],round:0,f:1,truck:1},
  police:{n:'Патруль ДПС',len:4.4,wid:1.74,hood:.86,roof:1.46,cab:[-1.6,-.95,.35,1.15],trunk:1,mass:1300,vmax:52,acc:10.5,grip:9.6,w:.31,cols:[0xf2f2ee],round:.06,f:0,pol:1},
  tram:{n:'Трамвай',len:14.5,wid:2.5,roof:3.1,mass:18000,vmax:14,acc:1,grip:9,w:.4,cols:[0xc93a2c],f:0,tram:1}};
const detail=new T.MeshLambertMaterial({vertexColors:true}),paints=new Map;
const paint=(c,d=0)=>{const k=c+'|'+d;if(!paints.has(k))paints.set(k,new T.MeshStandardMaterial({color:new T.Color(c).multiplyScalar(1-d*.35),metalness:.25,roughness:.34+d*.5,envMapIntensity:.9}));return paints.get(k)};
const glass=0x1d2a33;const hdD=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15}),hdG=new T.MeshStandardMaterial({color:0x2c3a42,roughness:.06,metalness:.3,transparent:true,opacity:.58,envMapIntensity:1.5,depthWrite:false}),hdS=new T.MeshLambertMaterial({vertexColors:true,emissive:0x10161c});const cache={};
export class VehicleAssets{constructor(){this.head=new T.MeshBasicMaterial({color:0xfff3cf});this.tail=new T.MeshBasicMaterial({color:0x8a1410})}}
function wheelGeo(r){const G=new Geo,w=r*.62,n=12;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=(x,q,t)=>[x,Math.cos(t)*q,Math.sin(t)*q];G.quad(p(-w/2,r,a),p(-w/2,r,b),p(w/2,r,b),p(w/2,r,a),0x1b1b1c);for(const s of[-1,1]){const A=p(s*w/2,r,a),B=p(s*w/2,r,b),C=p(s*w/2,r*.62,b),D=p(s*w/2,r*.62,a);s>0?G.quad(D,C,B,A,0x232324):G.quad(A,B,C,D,0x232324);const o=[s*w*.4,0,0];const E=p(s*w/2,r*.62,a),F=p(s*w/2,r*.62,b),k=i%3?0xa9adb0:0x5b5f63;s>0?G.tri(o,F,E,k):G.tri(o,E,F,k)}}for(let i=1;i<G.i.length;i+=3)0;return G.build()}
function carGeo(k){if(cache[k])return cache[k];const s=SPEC[k],P=new Geo,D=new Geo,L=s.len/2,W=s.wid/2,y0=.24+(s.lift||0),wy=s.w;const hl=[],tl=[];
  // сечение: профиль по z [z, y низ, y верх, полуширина]
  const loft=(G,S,c,top=.9)=>{for(let i=0;i<S.length-1;i++){const a=S[i],b=S[i+1];const q=(s,x,y)=>[x,y,s[0]];for(const m of[-1,1]){const A=q(a,m*a[3],a[1]),B=q(b,m*b[3],b[1]),C=q(b,m*b[3]*(b[4]||top),b[2]),E=q(a,m*a[3]*(a[4]||top),a[2]);m>0?G.quad(B,A,E,C,c):G.quad(A,B,C,E,c)}const at=(s,m)=>q(s,m*s[3]*(s[4]||top),s[2]);G.quad(at(a,-1),at(b,-1),at(b,1),at(a,1),c)}
    const a=S[0],b=S[S.length-1],q=(s,m,t)=>[m*s[3]*(t?(s[4]||top):1),t?s[2]:s[1],s[0]];G.quad(q(a,1,0),q(a,-1,0),q(a,-1,1),q(a,1,1),c);G.quad(q(b,-1,0),q(b,1,0),q(b,1,1),q(b,-1,1),c)};
  if(s.tram){P.box(0,.5,0,2.46,1,14.2,0xffffff,0,1,.98);P.box(0,2.45,0,2.46,.5,14,0xffffff,0,.92,.98);D.box(0,1.5,0,2.4,.96,14,glass);for(let z=-6.6;z<=6.7;z+=1.32)for(const m of[-1,1])P.box(m*1.2,1.5,z,.08,.96,.2,0xffffff);D.box(0,2.95,0,2,.22,9,0x8a8f92);D.beam([0,3.1,-1],[0,4.4,.6],.07,0x333333);D.beam([0,4.4,.6],[0,5.1,-.5],.07,0x333333);D.box(0,5.1,-.5,1.6,.05,.1,0x333333);D.box(0,.15,-4.3,1.7,.5,2.2,0x222222);D.box(0,.15,4.3,1.7,.5,2.2,0x222222);D.box(0,1.02,0,2.5,.14,14.1,0xf2ead8);for(const m of[-1,1]){hl.push([m*.8,.95,7.12]);tl.push([m*.8,.95,-7.1])}}
  else if(s.truck){loft(P,[[1.05,.7,2.3,W,.96],[1.3,.7,s.roof,W,.93],[2.75,.7,s.roof-.08,W,.92],[3.15,.7,1.5,W,.97],[3.45,.7,1.4,W*.97,.97]],0xffffff);D.quad([-W*.86,1.55,3.2],[W*.86,1.55,3.2],[W*.8,2.35,2.88],[-W*.8,2.35,2.88],glass);for(const m of[-1,1])D.box(m*(W-.06),1.6,2.1,.1,.62,.95,glass);D.box(0,.6,-1.2,1.2,.3,5,0x2a2a2a);D.box(0,.95,-1.25,2.36,.14,4.5,0x6a5238);for(const m of[-1,1])D.box(m*1.14,1.09,-1.25,.08,.75,4.5,0x7a7468);D.box(0,1.09,-3.46,2.3,.75,.08,0x7a7468);D.box(0,1.09,.98,2.3,1.1,.08,0x7a7468);for(let i=0;i<3;i++)D.lathe(0,1.1,-2.7+i*1.5,[[.02,0],[.68,.01],[.68,.95],[.3,.96],[.3,.4]],12,[0x8f959a,0x9aa0a5,0xa9afb4,0x44484c]);D.box(0,.5,3.5,W*2,.32,.16,0x2b2b2b);for(const m of[-1,1]){hl.push([m*.85,1.02,3.47]);tl.push([m*.95,.85,-3.54])}}
  else{const[c0,c1,c2,c3]=s.cab,h=s.hood,t=s.trunk,r=s.round;
    loft(P,[[-L,y0+.12,t-.1-r,W*.93,.94],[-L+.12,y0,t,W*.98,.95],[c0,y0,t+.02,W,.95],[c3,y0,h+.04,W,.95],[L-.18,y0,h-.09-r,W*.97,.94],[L,y0+.1,h-.2-r*1.4,W*.9,.94]],0xffffff);
    const top=s.van?.95:.82,cb=W*.95;loft(D,[[c0+.01,t,t+.02,cb,1],[c1,t,s.roof-.05,cb,top],[c2,h,s.roof-.05,cb,top],[c3-.01,h,h+.03,cb,1]],glass);
    P.box(0,s.roof-.06,(c1+c2)/2,cb*2*top+.04,.08,c2-c1+.1,0xffffff,0,.94,.96);// крыша
    for(const m of[-1,1]){const X=y=>m*(lerp(cb,cb*top,clamp((y-h)/(s.roof-h),0,1))+.012);P.beam([X(h),h,c3-.03],[X(s.roof),s.roof-.05,c2],.08,0xffffff);P.beam([X(h),t,c0+.03],[X(s.roof),s.roof-.05,c1],s.van?.1:.14,0xffffff);const n=s.van?3:1;for(let i=1;i<=n;i++){const z=lerp(c1,c2,i/(n+1))-(n>1?0:.08);P.beam([X(h),h,z],[X(s.roof),s.roof-.05,z],.085,0xffffff)}
      if(s.van&&k==='marsh')D.box(m*(W+.0),1.02,-.6,.02,.09,3.4,0x26333c);
      D.box(m*(W+.06),h+.04,c3-.28,.17,.13,.1,0x1c1c1c);for(const z of[(c1+c2)/2+.2,(c1+c2)/2-.75])D.box(m*(W*.975),h-.14,z,.03,.03,.16,0x2c2c2c);D.box(m*W*.985,y0+.16,0,.035,.06,s.len*.6,0x2a2a2a);
      for(const z of[L*.63,-L*.62]){const n=9,R=wy+.075;for(let i=0;i<n;i++){const a=i/n*Math.PI,b=(i+1)/n*Math.PI,x=m*(W+.004);const A=[x,wy+Math.sin(a)*R,z+Math.cos(a)*R],B=[x,wy+Math.sin(b)*R,z+Math.cos(b)*R],C=[x,wy,z];m>0?D.tri(C,B,A,0x101010):D.tri(C,A,B,0x101010)}}
      hl.push([m*W*.68,h-.14-r,L+.0]);tl.push([m*W*.72,t-.24-r,-L-.01])}
    const ch=k==='yagorba'||k==='les'?0xb9bdc0:0x2c2d2f;D.box(0,y0+.06,L-.02,W*1.9,.17,.16,ch);D.box(0,y0+.08,-L+.02,W*1.9,.17,.16,ch);D.box(0,h-.22-r,L-.02,W*.85,.15,.06,0x17181a);D.box(0,y0+.1,L+.06,.5,.11,.02,0xf4f4f0);D.box(0,y0+.12,-L-.07,.5,.11,.02,0xf4f4f0);
    if(s.spoil){P.box(0,t+.2,-L+.2,W*1.7,.05,.3,0xffffff);for(const m of[-1,1])P.box(m*W*.6,t,-L+.2,.06,.2,.16,0xffffff);for(const x of[-.22,.22])D.box(x,s.hood-.005,.9+.55,.2,.02,1.15,0x17181b);}
    if(k==='les'){D.box(0,s.roof+.02,-.7,W*1.4,.06,1.9,0x2c2c2c);D.lathe(0,.85,-L-.16,[[.02,0],[.32,.01],[.32,.2],[.02,.21]],10,0x222222)}
    if(s.pol){for(const m of[-1,1])D.box(m*W*.985,.56,0,.04,.17,s.len*.86,0x2456a8);D.box(0,h+.0,L*.68,W*1.2,.012,.12,0x2456a8);D.box(0,s.roof+.02,-.3,1.1,.05,.24,0x222222)}}
  const box=(l,w,h2,d)=>{const G=new Geo;for(const p of l)G.box(p[0],p[1]-h2/2,p[2],w,h2,d,0xffffff);return G.build()};const big=s.tram||s.truck;
  return cache[k]={P:P.build(),D:D.build(),H:box(hl,big?.3:.28,.17,.07),Tl:box(tl,big?.24:.26,.13,.06),W:wheelGeo(s.w),hl,tl}}
let beamG,beamM,sirenG,polT,polG;
const driverParts={
  head:new T.SphereGeometry(1,10,8),body:new T.SphereGeometry(1,10,8),
  arm:new T.CylinderGeometry(.055,.065,.34,6),neck:new T.CylinderGeometry(.07,.075,.1,7),
  hair:new T.SphereGeometry(1,8,6),
  mat:[0x293947,0x564139,0x37453b,0x654536].map(color=>new T.MeshLambertMaterial({color})),
  skin:[0xc98e69,0xd6a17a,0xb97855,0xe0b18a].map(color=>new T.MeshLambertMaterial({color})),
  dark:new T.MeshLambertMaterial({color:0x302a27})
};
function makeDriver(s,variant){
  const root=new T.Group(),shirt=driverParts.mat[variant],skin=driverParts.skin[variant];
  const add=(geo,mat,x,y,z,sx,sy,sz,rz=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=rz;root.add(m)};
  const z=s.cab[2]+(s.cab[1]-s.cab[2])*.34,y=Math.min(s.hood,s.trunk)-.03;
  // Компактный силуэт за рулём, на водительской стороне (+X).
  add(driverParts.body,shirt,.34,y+.16,z,.22,.27,.16);
  add(driverParts.neck,skin,.34,y+.38,z+.015,1,1,1);
  add(driverParts.head,skin,.34,y+.53,z+.035,.14,.17,.14);
  add(driverParts.hair,driverParts.dark,.34,y+.64,z+.025,.145,.075,.14);
  add(driverParts.arm,shirt,.2,y+.21,z+.2,1,1,1,-.42);
  add(driverParts.arm,shirt,.43,y+.21,z+.2,1,1,1,.42);
  add(driverParts.arm,skin,.13,y+.07,z+.32,.78,.72,.8,-.52);
  add(driverParts.arm,skin,.49,y+.07,z+.32,.78,.72,.8,.52);
  root.renderOrder=3;return root;
}
export class Car{
  constructor(view,type,color){this.view=view;this.scene=view.scene;this.type=type;this.s=SPEC[type];view.buildCar(this,color);this.x=this.y=this.z=0;this.h=0;this.vx=this.vz=this.vy=0;this.steer=0;this.hp=1000;this.roll=0;this.pit=0;this.spin=0;this.thr=0;this.brk=0;this.str=0;this.hb=0;this.driver=null;this.dmg=0;this.rx=0;this.t=0;this.siren=false;this.fire=0;this.f=0;this.l=0}
  /** Подробная модель вблизи */
  lod(d,max){this.view.lodCar(this,d,max)}
  get speed(){return Math.hypot(this.vx,this.vz)}
  get mass(){return this.s.mass}
  remove(){this.view.removeCar(this);this.gone=true}
  hurt(d){if(this.wreck||this.s.tram)return;this.hp-=d;const k=clamp((1000-this.hp)/900,0,1),q=Math.round(k*4)/4;if(q!==this.dmg){this.dmg=q;this.view.paintCar(this)}}
  toWreck(){this.wreck=true;this.lod(1e9,1);this.hp=0;this.siren=false;this.view.wreckCar(this)}
  /** Аркадная физика: продольная скорость f, боковая l */
  physics(dt,C){const s=this.s;this.t+=dt;const sh=Math.sin(this.h),ch=Math.cos(this.h);let f=this.vx*sh+this.vz*ch,l=-this.vx*ch+this.vz*sh;const gs=C.ground(this.x,this.z,this.y),g=gs.height,air=this.y>g+.25,wet=g<-1.9&&this.y<-1.2;
    if(this.wreck)this.thr=this.str=0,this.brk=.5;
    if(!air&&!wet){const ice=gs.onIce,slick=ice?.26:.66,tr=ice?.42:.8;if(this.thr>0){f+=s.acc*tr*this.thr*(1-clamp(f/s.vmax,0,1)**1.6)*(f<0?2:1)*dt}else if(this.thr<0){f+=f>.4?this.thr*(ice?4.2:6)*dt:s.acc*.6*this.thr*(1-clamp(-f/11,0,1))*dt}
      if(this.brk){const b=this.brk*(ice?4:15)*dt;f=Math.abs(f)<b?0:f-Math.sign(f)*b}if(this.hb)f-=clamp(f,-1,1)*7*dt;f-=f*(.06+.0012*Math.abs(f))*dt;if(this.thr||Math.abs(f)>.4)f+=7.5*Math.sin(this.pit)*dt;if(!this.thr)f-=clamp(f,-1,1)*1.1*dt;
      const G=s.grip*(this.hb?.24:1)*slick;const dl=G*(1+Math.abs(l)*.18)*1.4*dt;l=Math.abs(l)<dl?0:l-Math.sign(l)*dl;
      const ms=lerp(.62,.075,clamp(Math.abs(f)/42,0,1)**.62);this.steer+=clamp(this.str*ms-this.steer,-dt*3.2,dt*3.2);let yaw=-f*Math.tan(this.steer)/(s.len*.625);const mx=s.grip*(ice?.75:1.25)/Math.max(Math.abs(f),3);yaw=clamp(yaw,-mx,mx)*(this.hb&&Math.abs(f)>5?1.75:1);this.yr=lerp(this.yr||0,yaw,Math.min(1,dt*9));this.skid=this.hb&&Math.abs(f)>6||Math.abs(l)>3.2;this.acc=dt>0?(f-this.f)/dt:0}
    else if(wet){f*=1-dt*1.6;l*=1-dt*1.6;this.yr=0;this.sink=(this.sink||0)+dt;this.skid=false}else this.skid=false;
    this.h+=(this.yr||0)*dt;const S=Math.sin(this.h),Cc=Math.cos(this.h);this.f=f;this.l=l;this.vx=f*S-l*Cc;this.vz=f*Cc+l*S;
    const ox=this.x,oz=this.z;const ok=C.step(this,this.x+this.vx*dt,this.z+this.vz*dt);if(!ok&&dt>0){const k=this.speed;const ax=(this.x-ox)/dt,az=(this.z-oz)/dt;this.vx=ax*.75;this.vz=az*.75;if(k>7)this.bump(k*.5)}
    // стены: три круга вдоль кузова
    const r=s.wid*.5,off=s.len/2-r;for(const k of[off,0,-off]){const o={x:this.x+S*k,z:this.z+Cc*k,y:this.y},px=o.x,pz=o.z,n=C.collide(o,r);if(n){this.x+=o.x-px;this.z+=o.z-pz;const vn=this.vx*n[0]+this.vz*n[1];if(vn<0){this.vx-=n[0]*vn*1.25;this.vz-=n[1]*vn*1.25;this.h+=clamp((S*n[1]-Cc*n[0])*Math.sign(k)*vn*.006,-.05,.05)*-1;if(vn<-4)this.bump(-vn)}}}
    // высота
    const g2=C.ground(this.x,this.z,this.y).height;if(this.y>g2+.02&&this.vy<=0||this.vy>0){this.vy-=20*dt;this.y+=this.vy*dt;if(this.y<=g2){if(this.vy<-9)this.bump(-this.vy*.9);this.y=g2;this.vy=0}else if(this.y-g2<.35&&this.vy>-3&&!air){this.y=g2;this.vy=0}}else{this.y=g2;this.vy=0}
    if(wet){this.y=Math.max(g2,-1.5-(this.sink||0)*.55)}}
  bump(v){this.hurt(Math.max(0,v-3)**1.35*4.2);this.onBump&&this.onBump(this,v)}
  pose(dt,C){const s=this.s,S=Math.sin(this.h),Cc=Math.cos(this.h),L=s.len*.32,ga=C.ground(this.x+S*L,this.z+Cc*L,this.y+.5),gb=C.ground(this.x-S*L,this.z-Cc*L,this.y+.5),a=ga.height,b=gb.height,dk=ga.onDeck,fx=this.x+S*L,fz=this.z+Cc*L,bx=this.x-S*L,bz=this.z-Cc*L,e0=E(this.x,this.z),w2=s.wid*.5,sr=dk?0:Math.atan2(E(this.x+Cc*w2,this.z-S*w2)-E(this.x-Cc*w2,this.z+S*w2),s.wid);this.sr=(this.sr||0)+(sr-(this.sr||0))*Math.min(1,dt*9);let tp=-Math.atan2(clamp(a+E(fx,fz)-b-E(bx,bz),-2,2),2*L);if(this.y>Math.max(a,b)+.4)tp=clamp(-this.vy*-.02,-.3,.3);this.pit+=(tp-this.pit)*Math.min(1,dt*9);this.view.poseCar(this,dt)}
}

export const vehicleRender={
  build(color,assets){const s=this.s,g=carGeo(this.type);this.color=color??pick(s.cols);const r=this.root=new T.Group;r.rotation.order='YXZ';this.body=new T.Group;r.add(this.body);this.pm=new T.Mesh(g.P,paint(this.color));const d=this.dtm=new T.Mesh(g.D,detail);this.lowg=g;for(const m of[this.pm,d]){m.castShadow=true;m.receiveShadow=true;this.body.add(m)}
    this.hm=new T.Mesh(g.H,assets.head);this.tm=new T.Mesh(g.Tl,assets.tail);this.body.add(this.hm,this.tm);this.wh=[];
    if(!s.tram)for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const w=new T.Mesh(g.W,detail);w.position.set(a*(s.wid/2-s.w*.24),s.w,b>0?s.len*.315:-s.len*.31);w.rotation.order='YXZ';w.castShadow=true;r.add(w);this.wh.push(w)}
    if(!beamG){beamG=new T.PlaneGeometry(9,17);beamG.rotateX(-Math.PI/2);beamG.translate(0,.14,9);beamM=new T.MeshBasicMaterial({map:glow('255,240,205'),transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-10,polygonOffsetUnits:-44})}
    this.bm=new T.Mesh(beamG,beamM);this.bm.position.z=s.len/2-1.5;this.bm.renderOrder=4;r.add(this.bm);
    if(s.pol){sirenG=sirenG||new T.BoxGeometry(.5,.13,.2);this.sl=[0xff2a1a,0x2a5aff].map((c,i)=>{const m=new T.Mesh(sirenG,new T.MeshBasicMaterial({color:c}));m.position.set(i?.27:-.27,s.roof+.12,-.3);this.body.add(m);return m})}
    if(s.pol){polT=polT||['ПОЛИЦИЯ','ДПС'].map(t=>new T.MeshLambertMaterial({map:sign(t,'#2456a8','#ffffff')}));polG=polG||[new T.PlaneGeometry(1.9,.24),new T.PlaneGeometry(1.1,.2)];for(const m of[-1,1]){const q=new T.Mesh(polG[0],polT[0]);q.position.set(m*(s.wid/2+.012),.64,0);q.rotation.y=m*Math.PI/2;this.body.add(q)}const q=new T.Mesh(polG[1],polT[1]);q.rotation.set(-Math.PI/2,0,0);q.position.set(0,s.hood+.055,s.len*.33);this.body.add(q)}
    this.hasVisualDriver=!s.tram;
    this.driverMesh=this.hasVisualDriver?makeDriver(s,Math.random()*driverParts.mat.length|0):null;
    if(this.driverMesh)this.body.add(this.driverMesh);
    this.scene.add(r);},
  lod(d,max){const h=d<(this.hd?max+6:max)&&!this.wreck;this.pm.castShadow=this.dtm.castShadow=d<85;if(h===this.hd)return;this.hd=h;const q=hdGeo(this.type,this.s),g=h?q:this.lowg;this.pm.geometry=g.P;this.dtm.geometry=g.D;this.dtm.material=h?hdD:detail;this.hm.geometry=g.H;this.tm.geometry=g.Tl;for(const w of this.wh){w.geometry=g.W;w.material=h?hdD:detail}
    if(h&&!this.gm){this.gm=new T.Mesh(q.G,hdG);this.gm.renderOrder=5;this.body.add(this.gm)}if(h&&!this.sm&&(this.parked||this.s.tram||this.snow)){this.sm=new T.Mesh(q.S,hdS);this.sm.receiveShadow=true;this.body.add(this.sm)}if(this.gm)this.gm.visible=h;if(this.sm)this.sm.visible=h},
  pose(night,dt){const e0=E(this.x,this.z),s=this.s;this.root.position.set(this.x,this.y+e0,this.z);this.root.rotation.set(this.pit,this.h,this.sr);
    if(!this.wreck){const tr=clamp((this.yr||0)*this.f*.0062,-.09,.09);this.roll+=(tr-this.roll)*Math.min(1,dt*7);const ac=clamp((this.acc||0)*-.0035,-.05,.05);this.rx+=(ac-this.rx)*Math.min(1,dt*7);this.body.rotation.z=this.roll;this.body.rotation.x=this.rx}
    this.spin+=this.f/s.w*dt;this.wh.forEach((w,i)=>{w.rotation.y=i<2?-this.steer:0;w.rotation.x=this.spin});if(this.driverMesh)this.driverMesh.visible=this.hasVisualDriver&&(this.driver==='npc'||this.driver==='cop')&&!this.wreck;const on=night>.25&&!this.wreck&&(this.driver||s.tram);this.bm.visible=on;
    if(this.sl)this.sl.forEach((m,i)=>{const f=this.siren&&!this.wreck&&((this.t*7|0)%2===i);m.material.color.setHex(f?(i?0x5a8aff:0xff4030):(i?0x14245a:0x5a1410))})},
  paint(){this.pm.material=paint(this.color,this.dmg)},
  wreck(){this.pm.material=paint(0x1b1a19);this.hm.visible=this.tm.visible=false;for(const m of this.sl||[])m.visible=false;this.body.rotation.z=rnd(-.06,.06)},
  remove(){this.scene.remove(this.root);if(this.sl)for(const m of this.sl)m.material.dispose()}
};
