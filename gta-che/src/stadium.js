import * as T from 'three';
import {K,house} from './kit.js';
import {rng,mul,rnd,pick,angd} from './geo.js';
/* Стадион «Металлург» зимой: каток на месте поля и дорожки, сугробы, три низкие трибуны
   (западная 3915, восточная 3916, северная дугой 3917) и пристройка ДЮСШ вдоль
   бульвара Доменщиков. Оси стадиона привязаны к полю на карте:
   a — вдоль поля (на север), b — поперёк (на восток). */
const PCX=-1073.07,PCZ=-520.4,UX=.2302,UZ=-.9731,VX=.9731,VZ=.2302,RY=Math.atan2(VX,UX);
const TC=[7.1,-3.5],TS=42,ROI=44.4;           // ось катка, прямой участок, радиус (шире старой дорожки 42)
const MASTS=[[82,30],[82,-37],[-80,30],[-80,-37]];
const W2=(a,b)=>[PCX+a*UX+b*VX,PCZ+a*UZ+b*VZ];
const sport=C=>{if(!C.mats.sport)C.mats.sport=new T.MeshLambertMaterial({vertexColors:true});return 'sport'};
const inPoly=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],d=P[j][0],e=P[j][1];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
/** Точка на круге катка: s — путь вдоль капсулы радиуса r, возвращает [x,z,tx,tz] (касательная для роста s) */
export const STAD=[PCX,PCZ];
export const SKATE_R=[ROI-3.0,ROI-6.2];
export function skateAt(s,r){const L1=2*TS,A=Math.PI*r,T=2*L1+2*A;s%=T;if(s<0)s+=T;let a,b,da,db;
  if(s<L1){a=TC[0]-TS+s;b=TC[1]+r;da=1;db=0}
  else if(s<L1+A){const th=Math.PI/2-(s-L1)/r;a=TC[0]+TS+r*Math.cos(th);b=TC[1]+r*Math.sin(th);da=Math.sin(th);db=-Math.cos(th)}
  else if(s<2*L1+A){a=TC[0]+TS-(s-L1-A);b=TC[1]-r;da=-1;db=0}
  else{const th=-Math.PI/2-(s-2*L1-A)/r;a=TC[0]-TS+r*Math.cos(th);b=TC[1]+r*Math.sin(th);da=Math.sin(th);db=-Math.cos(th)}
  return [PCX+a*UX+b*VX,PCZ+a*UZ+b*VZ,da*UX+db*VX,da*UZ+db*VZ];
}
/** Деревья внутри стадиона (поле, дорожка, трибуны, пристройка) не растут */
export function onStadiumGround(C,x,z){
  const dx=x-PCX,dz=z-PCZ,a=dx*UX+dz*UZ,b=dx*VX+dz*VZ;
  if(a>101||a<-115||b>70||b<-74)return false;
  const ca=Math.max(TC[0]-TS,Math.min(TC[0]+TS,a));
  if(Math.hypot(a-ca,b-TC[1])<ROI+1.2)return true;
  for(const id of[3915,3916,3917]){
    const b=C.model.buildings[id];if(!b||!b.footprint.length)continue;
    const P=b.footprint;
    if(inPoly(P,x,z))return true;
  }
  return false;
}
/** Каток вместо беговой дорожки (шире неё), сугробы в центре бывшего поля, прожекторные мачты */
function field(C){
  const sm=sport(C);
  C.lift(null,()=>{
    const G=C.geo(PCX,PCZ,sm),Pw=p=>W2(p[0],p[1]);
    // замкнутый контур капсулы катка: дуги концов и прямые с шагом ~9 м (чтобы следовать рельефу)
    const loop=(r,n=20)=>{const P=[],add=p=>{const q=P[P.length-1];if(!q||Math.hypot(q[0]-p[0],q[1]-p[1])>1e-3)P.push(p)};
      for(let i=0;i<=n;i++){const t=-Math.PI/2+i/n*Math.PI;add([TC[0]+TS+r*Math.cos(t),TC[1]+r*Math.sin(t)])}
      for(let a=TC[0]+TS-9;a>TC[0]-TS+4;a-=9)add([a,TC[1]+r]);
      for(let i=0;i<=n;i++){const t=Math.PI/2+i/n*Math.PI;add([TC[0]-TS+r*Math.cos(t),TC[1]+r*Math.sin(t)])}
      for(let a=TC[0]-TS+9;a<TC[0]+TS-4;a+=9)add([a,TC[1]-r]);
      if(P.length>1&&Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<1e-3)P.pop();
      return P};
    const ring=(A,B,y,cl)=>{for(let i=0;i<A.length;i++){const j=(i+1)%A.length;G.poly([Pw(A[i]),Pw(A[j]),Pw(B[j]),Pw(B[i])],y,cl)}};
    // лёд и снежный бортик вокруг
    G.poly(loop(ROI).map(Pw),.10,0xbcd7e6);
    ring(loop(ROI+.8),loop(ROI),.13,0xe9eef3);
    // блестящие пятна на льду
    for(const[ca,cb,Ra,Rb,cl]of[[-30,-5,20,11,0xc9e0ee],[25,10,18,12,0xd0e4f0],[45,-20,12,9,0xc4dcec],[0,-30,22,8,0xd2e6f1],[-50,15,12,10,0xc9e0ee]]){
      const P=[];for(let j=0;j<18;j++){const t=j/18*6.28318;P.push(W2(ca+Math.cos(t)*Ra,cb+Math.sin(t)*Rb))}G.poly(P,.11,cl);
    }
    // сугробы в центре поля
    const drift=(ca,cb,Ra,Rb,h,cl,seed)=>{const r=rng(seed),n=14,rings=4,ph=r()*6.28318;
      const P=(k,j)=>{const a=j/n*6.28318,f=k/rings,q=1+.18*Math.sin(a*2+ph)+.1*Math.cos(a*3+ph*2),rr=f*q;
        const[x,z]=W2(ca+Math.cos(a)*Ra*rr,cb+Math.sin(a)*Rb*rr);
        return[x,.20+h*(1-f*f),z]};
      const bands=[cl,mul(cl,.985),mul(cl,.96),mul(cl,.93)],c0=P(0,0);
      for(let j=0;j<n;j++){
        G.tri(c0,P(1,j+1),P(1,j),bands[0]);
        for(let k=1;k<rings;k++)G.quad(P(k,j),P(k,j+1),P(k+1,j+1),P(k+1,j),bands[k]);
      }};
    let sd=11;
    for(const[ca,cb,Ra,Rb,h,cl]of[
      [2,0,12,7.5,1.5,0xf0f4f8],[-22,-12,8,5.5,1.1,0xe8eef5],[28,14,9,6,1.25,0xf2f6f9],
      [-10,18,7,4.5,.95,0xe6edf4],[18,-18,8.5,5,1.05,0xedf2f7],[-34,14,6,4,.85,0xe9eff5],
      [40,2,6.5,5,.9,0xf1f5f9],[-30,-22,5.5,4,.75,0xe5ecf3],[8,24,6,3.5,.8,0xeef3f7],
      [-4,-26,7,4,.85,0xe8eef4],[-18,2,5,3.5,.8,0xf2f5f9],[22,-2,5.5,3.5,.8,0xeaf0f6]
    ])drift(ca,cb,Ra,Rb,h,cl,sd++);
    // прожекторные мачты по углам территории
    const k=new K(C,PCX,PCZ,RY,[PCX,PCZ]);
    for(const[a,b]of MASTS){const H=26,q=k.p(a,0,b),dr=Math.atan2(PCX-q[0],PCZ-q[2])-RY;
      k.box(a,0,b,2.2,.5,2.2,0x9ea5aa,{m:'stuc'});
      k.box(a,0,b,1.5,H,1.5,0xbcc2c7,{tw:.3,td:.3,m:'stuc'});
      k.box(a,H-.1,b,2.8,.3,2.8,0x9ea5aa,{m:'stuc'});
      k.box(a,H+.2,b,8.6,3.4,.6,0x8c959c,{r:dr,m:'stuc'});
      const at=(x,z)=>[a+x*Math.cos(dr)+z*Math.sin(dr),b-x*Math.sin(dr)+z*Math.cos(dr)];
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){const[da,db]=at(-2.7+i*1.8,.36);k.box(da,H+.72+j*.95,db,1.35,.72,.16,0xfff3bf,{r:dr,m:sm})}
      C.addCyl(q[0],q[2],1.3);
    }
  });
}
/** Низкая трибуна: ступени-террасы с сиденьями, задняя стена, торцы */
function stand(C,b,o){
  const{a0,a1,bIn,bOut,rows,rise,h0}=o,s=Math.sign(bOut-bIn),L=a1-a0,ac=(a0+a1)/2,D=Math.abs(bOut-bIn),dR=D/rows;
  const k=new K(C,PCX,PCZ,RY,b.c),bBack=bOut-s*.22,top=i=>h0+(i+1)*rise,Hw=top(rows-1)+.75;
  for(let i=0;i<rows;i++){
    const bf=bIn+s*i*dR,bc=(bf+bBack)/2,d=Math.abs(bBack-bf),y=top(i);
    k.box(ac,0,bc,L,y,d,i%2?0xd0d3d5:0xc7cacd,{m:'stuc'});
    k.box(ac,y,bf+s*dR*.55,L-4,.44,.42,i%4===3?0xe7eaec:0x2f63a8,{m:'stuc'});
  }
  // передняя полоса и бортик
  k.box(ac,.45,bIn-s*.05,L-1,1.0,.1,0x305f9f,{m:'stuc'});
  k.box(ac,top(0)-.12,bIn-s*.03,L+.1,.12,.2,0xf0f2f3,{m:'stuc'});
  // задняя стена с козырьком и защитным экраном
  k.box(ac,0,bOut-s*.1,L,Hw,.2,0xdfe0dd,{m:'stuc'});
  k.box(ac,Hw,bOut-s*.1,L+.12,.2,.36,0xb6bbc0,{m:'stuc'});
  k.box(ac,Hw+.2,bOut-s*.1,L-3,1.0,.06,0x9fb4c6,{m:'stuc'});
  // торцы
  for(const aE of[a0+.15,a1-.15]){k.box(aE,0,(bIn+bOut)/2,.3,Hw-.1,D,0xdfe0dd,{m:'stuc'});k.box(aE,Hw-.1,(bIn+bOut)/2,.4,.2,D+.1,0xb6bbc0,{m:'stuc'})}
  // ворота снаружи
  for(const a of[a0+16,a1-16])k.box(a,0,bOut+s*.12,3.0,2.6,.1,0x3a434c,{m:'stuc'});
  // комментаторская кабина
  if(o.press){const bpc=bOut-s*2.2,y=top(rows-1);
    k.box(ac,y,bpc,12,2.5,2.4,0xe3e5e6,{m:'stuc'});
    k.box(ac,y+.7,bpc-s*1.22,10.6,1.45,.1,0x3b5a7c,{m:'stuc'});
    k.box(ac,y+2.5,bpc,12.6,.22,2.9,0xc9ccd0,{m:'stuc'});
  }
}
/** Пристройка ДЮСШ вдоль бульвара Доменщиков: вход с южного торца */
function annex(C){
  const fam=0xe6dfce,trim=0xf2ede1,blue=0x2e5d96,south=e=>e.nx*(-UX)+e.nz*(-UZ)>.8;
  house(C,3917,{h:8.6,col:fam,flat:1,base:[1.05,0x9ea3a6],bands:[[4.12,.34,.18,blue],[8.0,.35,.24,trim]],corn:[.6,.45,trim],step:3.6,
    floors:[{y:1.5,w:1.9,h:2.25,t:'wide',fr:.14,fc:0xf5f1e7,d:.12},{y:5.0,w:1.6,h:2.05,t:'rect',fr:.14,fc:0xf5f1e7,d:.1}],
    pass:(a,L,e,f)=>south(e)&&f.y<3&&Math.abs(a-L/2)<7.4,
    face:(k,L,e)=>{
      if(!south(e)||L<20)return;
      const c=L/2;
      k.plate(c,0,13.4,4.1,.32,blue,'stuc');
      for(const d of[-3.9,0,3.9])k.win(c+d,.28,3.0,2.95,'grid',{b:.34,fr:0,tint:0x8ab4e6,lit:.85});
      k.plate(c,3.9,14.2,.44,3.0,trim,'stuc');
      for(const s of[-1,1])k.box(c+s*5.9,0,2.6,.36,3.9,.36,trim,{m:'stuc'});
      k.box(c,0,1.7,14.6,.26,3.4,0xa5a9ac,{m:'stuc'});
      for(let u=-13;u<=13;u+=2.6)k.box(c+u,8.6,.16,.14,2.5,.14,0x8f979d,{m:'stuc'});
      k.text('СТАДИОН «МЕТАЛЛУРГ»',c,10.45,.3,31,3.1,null,'#27568f',1.3);
    }});
}
export function buildStadium(C,part,b){
  if(part==='w'){field(C);stand(C,b,{a0:-68,a1:72.6,bIn:-50,bOut:-67,rows:6,rise:.72,h0:1.05,press:1})}
  else if(part==='e')stand(C,b,{a0:-66,a1:72,bIn:45,bOut:63,rows:6,rise:.72,h0:1.05});
  else if(part==='a')annex(C);
}

export const skaterBehavior={
  key:'skate',center:STAD,range:230,quota:.4,interval:.3,
  spawn(m){const r=pick(SKATE_R),dr=Math.random()<.5?1:-1,k={s:rnd(4*42+2*Math.PI*r),r,dir:dr,v:rnd(3.4,5.8),t:rnd(9),p0:rnd(6.28)};m.anim='skate';m.behavior='skate';m.sk=k;const q=skateAt(k.s,r);m.x=q[0];m.z=q[1];m.y=0;m.h=Math.atan2(q[2]*dr,q[3]*dr)},
  step(m,dt,io){const k=m.sk;if(m.dead||m.stun>0){if(m.dead){m.deadT=(m.deadT||0)+dt;if(m.deadT>20)m.rm=1}else m.stun-=dt;m.sp=0;io.slide(m,dt);if(m.animate)m.animate(dt);return}
    k.t+=dt;const v=k.v*(1+.2*Math.sin(k.t*.6+k.p0));k.s+=v*k.dir*dt;const q=skateAt(k.s,k.r);m.x=q[0];m.z=q[1];m.y=0;
    const tx=q[2]*k.dir,tz=q[3]*k.dir,a=Math.atan2(tx,tz);m.h+=angd(m.h,a)*Math.min(1,dt*5);m.sp=v;m.vx=tx*v;m.vz=tz*v;if(m.animate)m.animate(dt)}
};
