import {K,edge,off} from './kit.js';
import {rng} from './geo.js';

/* Двухэтажные частные дома на месте безликих двухэтажек.
   Кластер у Соборной горки: квартал между площадью Революции и спуском к Октябрьскому мосту
   (улицы Труда и Дзержинского, Красный переулок, Карла Либкнехта).
   Улица Монтклер в city.json есть только в списке имён: её дома южнее края карты (z > 3863). */
export const cottage=new Set([
  1776,1777,1784,1785,1786,1787,1788,
  1822,1823,1824,1825,
  1947,1952,1953,1955,1956,1957,1958,1959,1960,1961,1962,1963,1964,1965,1967,
  1970,1971,1972,1975,1976,
  3598,3681,4357,4358,5121
]);

export const COTTAGE_H=6.55;
const SIDE=[0xc5d5dc,0xb7ccd6,0xd2dee4,0xaec6d1,0xc9d6dc,0xbfd0d4,0xd5e0e4];
const ROOF=0x3a3e44,ROOF2=0x32363c,SNOW=0xe7eef3,TRIM=0xf4f1ea,PLINTH=0xcfc6b8;
const BRICK=0x8d4a3c,STONE=0x8f5348,IRON=0x1c1e22,CAP=0x2a2826;

function obb(P){
  let bi=0,bl=0;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>bl){bl=L;bi=i}}
  const a=P[bi],c=P[(bi+1)%P.length],ux=(c[0]-a[0])/bl,uz=(c[1]-a[1])/bl,vx=-uz,vz=ux;
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
  for(const p of P){const u=p[0]*ux+p[1]*uz,v=p[0]*vx+p[1]*vz;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
  return{ux,uz,vx,vz,u0,u1,v0,v1,L:u1-u0,W:v1-v0,cu:(u0+u1)/2,cv:(v0+v1)/2};
}
const at=(o,u,v)=>[o.cu*o.ux+o.cv*o.vx+o.ux*u+o.vx*v, o.cu*o.uz+o.cv*o.vz+o.uz*u+o.vz*v];

function roadFace(C,b){
  let best=null;
  for(let i=0;i<b.footprint.length;i++){
    const e=edge(b.footprint,i);if(e.L<3.4)continue;
    const q=C.nearestRoad(e.c[0]+e.nx*7,e.c[1]+e.nz*7,48),s=q?q.d:48;
    if(!best||s<best.s)best={s,e,i};
  }
  return best;
}

function walls(C,b,H,col,face,opt){
  const P=b.footprint,n=P.length;
  for(let i=0;i<n;i++){
    const e=edge(P,i),L=e.L;if(L<.35)continue;
    const k=new K(C,e.c[0],e.c[1],Math.atan2(e.nx,e.nz),b.center);
    k.wall(0,L,0,H,0,col,'plank',.55);
    const u=k.p(0,0,0),v=k.p(L,0,0);C.ao(...b.center,[u[0],u[2]],[v[0],v[2]],k.s,k.c);
    k.plate(L/2,0,L+.16,.55,.08,PLINTH);
    k.plate(L/2,H-.16,L+.2,.16,.12,TRIM);
    const street=face&&i===face.i;
    if(L<2.4)continue;
    const rows=[{y:1.15,h:2.05},{y:3.85,h:1.95}];
    for(const fl of rows){
      const nb=Math.max(1,Math.round((L-1.1)/1.65)),sp=(L-1.1)/nb;
      for(let q=0;q<nb;q++){
        const a=.55+sp*(q+.5);
        if(street&&fl.y<2&&opt.garage&&Math.abs(a-L*.28)<1.3)continue;
        if(street&&fl.y<2&&Math.abs(a-L*.62)<1.15)continue;
        if(street&&fl.y>3&&opt.balcony&&Math.abs(a-L*.62)<1.2)continue;
        k.win(a,fl.y,Math.min(.72,sp*.62),fl.h,'rect',{fr:.13,fc:TRIM,sill:1,d:.08});
      }
    }
    if(street){
      if(opt.garage&&L>8)k.win(L*.28, .15, 2.35, 2.25, 'door', {fr:.12, fc:TRIM, tint:0x3a4046, lit:0});
      k.win(L*.62, .2, 1.05, 2.35, 'door', {fr:.14, fc:TRIM, tint:0x4a382c, lit:0});
      if(opt.balcony&&L>7){
        const a=L*.62;
        k.box(a,3.55, .55, 2.3, .12, 1.15, 0xd8d2c8);
        k.box(a,3.67, 1.05, 2.2, .9, .06, IRON);
        for(const s of[-1,1])k.box(a+s*1.05,3.67,.55,.06,.9,1.05,IRON);
        for(let t=-.9;t<=.9;t+=.28)k.box(a+t,3.67,1.08,.035,.82,.035,IRON);
      }
    }
  }
}

function faceUp(G,pts,col){
  // pts: 3 or 4 world points; flip so the face looks upward or outward
  const a=pts[0],b=pts[1],c=pts[2];
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const ny=uz*vx-ux*vz;
  const P=ny<0?pts.slice().reverse():pts;
  if(P.length===3)G.tri(P[0],P[1],P[2],col);else G.quad(P[0],P[1],P[2],P[3],col);
}

function gableRoof(C,b,o,H,col,siding){
  const G=C.geo(...b.center,'stuc'),S=C.geo(...b.center,'plank'),ov=.38;
  const halfL=o.L/2+ov, halfW=o.W/2+ov;
  const rise=Math.max(3.8, Math.min(o.W*.9, 5.4));
  const P=(u,v,y)=>{const p=at(o,u,v);return[p[0],y,p[1]]};
  const eave=H-.28;
  const A=P(-halfL,-halfW,eave), B=P(halfL,-halfW,eave), Cc=P(halfL,halfW,eave), D=P(-halfL,halfW,eave);
  const R0=P(-halfL*.92,0,eave+rise), R1=P(halfL*.92,0,eave+rise);
  faceUp(G,[A,B,R1,R0],col); faceUp(G,[Cc,D,R0,R1],col);
  faceUp(G,[A,D,R0],col); faceUp(G,[B,Cc,R1],col);
  const snow=(P0,P1,R1,R0)=>{const m=(A,B,t)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t+.03,A[2]+(B[2]-A[2])*t];faceUp(G,[m(P0,R0,.55),m(P1,R1,.55),R1,R0],SNOW)};
  snow(A,B,R1,R0); snow(Cc,D,R0,R1);
  // фронтоны
  S.tri([A[0],eave,A[2]],[D[0],eave,D[2]],[R0[0],eave+rise-.04,R0[2]],siding);
  S.tri([B[0],eave,B[2]],[Cc[0],eave,Cc[2]],[R1[0],eave+rise-.04,R1[2]],siding);
  G.beam([R0[0],eave+rise+.05,R0[2]],[R1[0],eave+rise+.05,R1[2]],.14,SNOW);
  return{rise};
}

function crossGable(C,b,o,H,face,col,siding){
  if(!face)return;
  const e=face.e;
  const k=new K(C,e.c[0],e.c[1],Math.atan2(e.nx,e.nz),b.center);
  const n=e.L>28?3:e.L>16?2:1;
  const G=C.geo(...b.center,'stuc'), S=C.geo(...b.center,'plank');
  for(let i=0;i<n;i++){
    const a=e.L*(i+1)/(n+1), w=Math.min(5.2,e.L/(n+.8)), proj=2.1;
    const y0=H-.22, rise=3.05+(i%2)*.55, y1=y0+rise;
    const loc=(u,y,v)=>k.p(u,y,v);
    const A=loc(a-w/2,y0,.05), B=loc(a+w/2,y0,.05), Cc=loc(a+w/2,y0,proj), D=loc(a-w/2,y0,proj);
    const R0=loc(a,y1,.05), R1=loc(a,y1,proj);
    faceUp(G,[A,D,R1,R0],col); faceUp(G,[Cc,B,R0,R1],col);
    faceUp(G,[D,Cc,R1],col);
    const m=(P,Q,t)=>[P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t+.03,P[2]+(Q[2]-P[2])*t];
    faceUp(G,[m(A,R0,.5),m(D,R1,.5),R1,R0],SNOW);
    S.tri([D[0],y0,D[2]],[Cc[0],y0,Cc[2]],[R1[0],y1-.03,R1[2]],siding);
    const g=new K(C,(D[0]+Cc[0])/2,(D[2]+Cc[2])/2,Math.atan2(e.nx,e.nz),b.center);
    g.tri([-.5,y0+.4,.06],[.5,y0+.4,.06],[0,y0+1.2,.06],0x243038);
    g.tri([-.64,y0+.3,.03],[.64,y0+.3,.03],[0,y0+1.38,.03],TRIM);
  }
}

function conservatory(C,b,face){
  if(!face||face.e.L<7)return;
  const e=face.e,k=new K(C,e.c[0],e.c[1],Math.atan2(e.nx,e.nz),b.center);
  const a=Math.min(e.L-2.2, Math.max(2.2,e.L*.78)), w=3.1, d=2.3, h=2.7;
  k.box(a,0,d/2+.05,w,.12,d,0xd5d0c6);
  for(const s of[-1,1])k.box(a+s*w/2, .12, d/2, .08, h, d, 0x2c3338);
  k.box(a,.12,d,.08,h,w,0x2c3338);
  // стекло
  const G=C.geo(...b.center,'plain2');
  const p=(u,y,v)=>{const q=k.p(u,y,v);return q};
  G.quad(p(a-w/2,.2,.08),p(a+w/2,.2,.08),p(a+w/2,h,.08),p(a-w/2,h,.08),0xb7d0dc);
  G.quad(p(a-w/2,.2,d),p(a+w/2,.2,d),p(a+w/2,h,d),p(a-w/2,h,d),0xc5dbe4);
  k.box(a,h,d/2,w+.15,.1,d+.15,0x3a4046);
  k.quad([a-w/2-.1,h+.12,d+.1],[a+w/2+.1,h+.12,d+.1],[a+w/2+.1,h+.12,-.05],[a-w/2-.1,h+.12,-.05],SNOW);
  const u=k.p(a-w/2,0,d), v=k.p(a+w/2,0,d);
  C.addWall(u[0],u[2],v[0],v[2],h);
}

function ironFence(C,pts,solid){
  C.lift(null,()=>{
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.4)continue;
      const n=Math.max(1,Math.round(L/2.7)),dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n,l=L/n,ry=Math.atan2(-dz,dx);
      for(let k=0;k<n;k++){
        const x=a[0]+dx*k,z=a[1]+dz*k,X=x+dx,Z=z+dz,mx=(x+X)/2,mz=(z+Z)/2;
        const q=C.nearestRoad(mx,mz,40);
        let bad=q&&q.d<q.e.w/2+1.6;
        for(const[u,v]of[[x,z],[mx,mz],[X,Z]])if(C.terrain(u,v)<-.05||C.collide({x:u,z:v,y:0},.35))bad=true;
        if(bad)continue;
        const G=C.geo(mx,mz,'plain');
        for(const[u,v] of [[x,z],[X,Z]]){
          G.box(u,0,v,.5,1.85,.5,BRICK,ry);
          G.box(u,1.85,v,.62,.12,.62,CAP,ry);
        }
        G.box(mx,0,mz,l,.42,.28,BRICK,ry);
        if(solid)G.box(mx,.42,mz,l,1.25,.16,STONE,ry);
        else{
          G.box(mx,1.55,mz,l,.05,.05,IRON,ry);
          G.box(mx,.7,mz,l,.05,.05,IRON,ry);
          for(let s=.18;s<l-.1;s+=.22)G.box(x+dx*s/l,.42,z+dz*s/l,.035,1.2,.035,IRON,ry);
        }
        C.pendWalls.push([x,z,X,Z,1.7]);
      }
    }
  });
}

function plot(C,b,solid){
  let ring;try{ring=off(b.footprint,2.8)}catch{return}
  const pts=ring.map(p=>[p[0],p[1]]);pts.push(pts[0].slice());
  ironFence(C,pts,solid);
}

function fir(C,x,z){
  if(C.terrain(x,z)<0||C.collide({x,z,y:0},.7))return;
  const q=C.nearestRoad(x,z,12);if(q&&q.d<q.e.w/2+1.2)return;
  const G=C.geo(x,z,'plain');
  G.lathe(x,0,z,[[.11,0],[.08,1.05]],5,0x4a382c);
  G.lathe(x,.7,z,[[1.05,0],[.12,2.15]],7,0x2c4a38);
  G.lathe(x,2.15,z,[[.78,0],[.08,1.7]],7,0x345640);
  G.lathe(x,3.45,z,[[.26,0],[.02,.42]],6,0xe7eef3);
  C.addCyl(x,z,.45);
}

function yardTrees(C,b,q){
  let ring;try{ring=off(b.footprint,1.5)}catch{return}
  const n=q()<.55?2:1;
  for(let i=0;i<n;i++){
    const p=ring[(q()*ring.length)|0];
    const x=p[0]+(q()-.5)*1.2,z=p[1]+(q()-.5)*1.2;
    fir(C,x,z);
  }
}

function one(C,bi){
  const b=C.model.buildings[bi];if(!b||b.footprint.length<3)return;
  const q=rng(bi*17+3), col=SIDE[q()*SIDE.length|0], face=roadFace(C,b);
  const H=COTTAGE_H, opt={garage:q()<.55, balcony:q()<.5, glass:q()<.45};
  const roof=q()<.5?ROOF:ROOF2, solid=q()<.34;
  const o=obb(b.footprint);
  C.lift(b.level,()=>{
    walls(C,b,H,col,face,opt);
    gableRoof(C,b,o,H,roof,col);
    crossGable(C,b,o,H,face,roof,col);
    if(opt.glass)conservatory(C,b,face);
  });
  plot(C,b,solid);
  yardTrees(C,b,q);
}

export function buildCottages(C){
  for(const bi of cottage){
    try{one(C,bi)}catch(err){console.error('коттедж',bi,err)}
  }
}
