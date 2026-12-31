import * as T from 'three';
import {Geo,clamp,lerp} from './geo.js';
import {E} from './relief.js';

const RAIL=.14, GAP=.85;
const WIN=0x1a2830, STEEL=0x3a3e42, DARK=0x1c1e20, SNOW=0xe8eef4;

function dens(rawPts,max=8){
  const o=[];
  for(let i=0;i<rawPts.length;i++){
    const x=rawPts[i][0],z=rawPts[i][1];
    if(o.length){
      const l=o[o.length-1],L=Math.hypot(x-l[0],z-l[1]),n=Math.floor(L/max);
      for(let k=1;k<=n;k++)o.push([lerp(l[0],x,k/(n+1)),lerp(l[1],z,k/(n+1))]);
    }
    o.push([x,z]);
  }
  return o;
}
function cumOf(P){const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return c}
function at(P,cum,s){
  s=clamp(s,0,cum[cum.length-1]-1e-4);
  let i=1;while(i<cum.length-1&&cum[i]<s)i++;
  const a=P[i-1],b=P[i],t=(s-cum[i-1])/(cum[i]-cum[i-1]||1);
  return[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
}
function closestS(P,cum,x,z){
  let bd=1e9,bs=0;
  for(let i=1;i<P.length;i++){
    const a=P[i-1],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;
    const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1);
    const px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(px-x,pz-z);
    if(d<bd){bd=d;bs=cum[i-1]+Math.hypot(px-a[0],pz-a[1])}
  }
  return{d:bd,s:bs};
}
function nearPt(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])<1.6}

function stitch(rails){
  const segs=rails.map(r=>dens(r,10)).filter(P=>P.length>1);
  const used=new Uint8Array(segs.length),out=[];
  for(let i=0;i<segs.length;i++){
    if(used[i])continue;
    let P=segs[i].map(p=>p.slice());used[i]=1;
    let grew=true;
    while(grew){
      grew=false;
      for(let j=0;j<segs.length;j++){
        if(used[j])continue;
        const Q=segs[j];
        if(nearPt(P[P.length-1],Q[0])){P=P.concat(Q.slice(1));used[j]=1;grew=true}
        else if(nearPt(P[P.length-1],Q[Q.length-1])){P=P.concat(Q.slice(0,-1).reverse());used[j]=1;grew=true}
        else if(nearPt(P[0],Q[Q.length-1])){P=Q.slice(0,-1).concat(P);used[j]=1;grew=true}
        else if(nearPt(P[0],Q[0])){P=Q.slice(1).reverse().concat(P);used[j]=1;grew=true}
      }
    }
    out.push(P);
  }
  return out;
}

function stamp(dst,src,x,y,z,h,pit){
  const ch=Math.cos(h),sh=Math.sin(h),cp=Math.cos(pit),sp=Math.sin(pit),base=dst.p.length/3;
  const rot=(lx,ly,lz)=>{
    const y1=ly*cp-lz*sp,z1=ly*sp+lz*cp;
    return[lx*ch+z1*sh,y1,-lx*sh+z1*ch];
  };
  for(let i=0;i<src.p.length;i+=3){
    const q=rot(src.p[i],src.p[i+1],src.p[i+2]);
    dst.p.push(x+q[0],y+q[1],z+q[2]);
    const n=rot(src.n[i],src.n[i+1],src.n[i+2]);
    dst.n.push(n[0],n[1],n[2]);
    dst.u.push(src.u[i/3*2],src.u[i/3*2+1]);
    dst.c.push(src.c[i],src.c[i+1],src.c[i+2]);
  }
  for(const k of src.i)dst.i.push(base+k);
}

function wheel(G,x,y,z,r,w,col){
  const n=10;
  for(let i=0;i<n;i++){
    const a=i/n*6.2832,b=(i+1)/n*6.2832;
    const p=(s,t)=>[x+s*w/2,y+Math.cos(t)*r,z+Math.sin(t)*r];
    G.quad(p(-1,a),p(1,a),p(1,b),p(-1,b),col);
    G.tri([x-w/2,y,z],p(-1,b),p(-1,a),col);
    G.tri([x+w/2,y,z],p(1,a),p(1,b),0x6d7174);
  }
}
function wheels(G,len,wid,r=.48){
  const zb=len*.32;
  for(const z of[-zb,zb])G.box(0,.28,z,wid*.78,.22,2.25,DARK);
  for(const z of[-zb,-zb+.74,zb-.74,zb])for(const m of[-1,1]){
    wheel(G,m*(wid/2-.02),r,z,r,.14,0x2a2c2e);
    G.box(m*(wid/2-.02),r-.06,z,.16,.12,.12,0x9aa0a4);
  }
}

function emuCar(kind,cab){
  const G=new Geo,len=19.6,wid=3.42,body=kind==='ed'?0xc5ccd0:0x2f6a45,stripe=kind==='ed'?0xb4232c:0xe0c24a,roof=0x8b9094;
  wheels(G,len,wid,.5);
  G.box(0,.55,0,wid-.18,.42,len-.5,STEEL);
  G.box(0,.97,0,wid,2.55,len-.35,body);
  G.box(0,3.52,0,wid-.08,.18,len-.4,stripe);
  G.box(0,3.7,0,wid-.22,.28,len-.7,roof);
  G.box(0,3.96,0,wid-.7,.08,len-1.4,SNOW);
  for(const m of[-1,1]){
    G.box(m*(wid/2+.01),1.85,0,.04,.08,len-.8,stripe);
    for(let z=-7.4;z<=7.4;z+=1.85)G.box(m*(wid/2+.02),2.15,z,.05,.95,1.15,WIN);
    for(const z of[-4.6,4.6])G.box(m*(wid/2+.03),1.15,z,.06,2.05,.95,0x243038);
  }
  if(cab){
    G.box(0,2.35,len/2-.12,wid-.3,1.15,.18,WIN);
    G.box(0,1.15,len/2-.08,wid-.5,.7,.12,0x2a3236);
    for(const m of[-1,1])G.box(m*.85,1.55,len/2-.02,.28,.22,.08,0xffe7a0);
    G.box(0,4.15,2.2,.12,.9,.12,STEEL);
    G.beam([0,4.55,1.4],[0,5.15,2.6],.07,STEEL);
    G.beam([-1.1,5.15,2.6],[1.1,5.15,2.6],.06,0x55585c);
  }else{
    G.box(0,2.2,len/2-.1,1.1,1.5,.12,0x2a3338);
    G.box(0,2.2,-len/2+.1,1.1,1.5,.12,0x2a3338);
  }
  G.box(0,.72,len/2+.12,wid*.7,.22,.28,DARK);
  G.box(0,.72,-len/2-.12,wid*.7,.22,.28,DARK);
  return{G,len,wid,h:4.3};
}

function coach(){
  const G=new Geo,len=24.5,wid=3.12,body=0xcfd5d8,stripe=0xb4232c,roof=0x8a9094;
  wheels(G,len,wid,.48);
  G.box(0,.52,0,wid-.16,.4,len-.4,STEEL);
  G.box(0,.92,0,wid,2.45,len-.3,body);
  G.box(0,2.05,0,wid+.02,.16,len-.5,stripe);
  G.box(0,3.37,0,wid-.18,.26,len-.55,roof);
  G.box(0,3.62,0,wid-.65,.08,len-1.6,SNOW);
  for(const m of[-1,1]){
    for(let z=-10;z<=10;z+=1.7)G.box(m*(wid/2+.02),2.35,z,.05,.85,1.05,WIN);
    for(const z of[-10.6,10.6])G.box(m*(wid/2+.03),1.12,z,.06,2.05,.9,0x2a3338);
  }
  G.box(0,2.15,len/2-.08,1.05,1.45,.1,WIN);
  G.box(0,2.15,-len/2+.08,1.05,1.45,.1,WIN);
  G.box(0,.7,len/2+.1,wid*.68,.2,.26,DARK);
  G.box(0,.7,-len/2-.1,wid*.68,.2,.26,DARK);
  return{G,len,wid,h:3.8};
}

function passLoco(){
  const G=new Geo,len=19.2,wid=3.14,body=0xb4232c,roof=0x6e7478;
  wheels(G,len,wid,.52);
  G.box(0,.55,0,wid-.1,.5,len-.3,STEEL);
  G.box(0,1.05,0,wid,2.55,len-2.4,body);
  G.box(0,1.05,len/2-1.15,wid,2.7,2.2,body);
  G.box(0,1.05,-len/2+1.15,wid,2.7,2.2,body);
  G.box(0,3.6,0,wid-.15,.28,len-.5,roof);
  G.box(0,3.86,0,wid-.6,.08,len-1.8,SNOW);
  G.box(0,2.55,0,wid+.02,.18,len-2.6,0xe8e4da);
  for(const s of[-1,1]){
    G.box(0,2.45,s*(len/2-.18),wid-.4,1.05,.12,WIN);
    for(const m of[-1,1])G.box(m*.9,1.55,s*(len/2-.04),.3,.22,.08,0xffe7a0);
    G.box(0,4.2,s*3.4,.12,1,.12,STEEL);
    G.beam([0,4.7,s*2.6],[0,5.25,s*3.8],.07,STEEL);
    G.beam([-1.15,5.25,s*3.8],[1.15,5.25,s*3.8],.06,0x55585c);
  }
  for(const m of[-1,1])for(let z=-5;z<=5;z+=2.2)G.box(m*(wid/2+.02),2.35,z,.05,.7,.9,WIN);
  G.box(0,.78,len/2+.12,wid*.72,.24,.3,DARK);
  G.box(0,.78,-len/2-.12,wid*.72,.24,.3,DARK);
  return{G,len,wid,h:5.3};
}

function frtLoco(){
  const G=new Geo,len=17.2,wid=3.18,body=0x2d6b3c,roof=0x5c6468;
  wheels(G,len,wid,.54);
  G.box(0,.58,0,wid-.08,.52,len-.25,STEEL);
  G.box(0,1.1,0,wid,2.7,len-2.6,body);
  G.box(0,1.1,len/2-1.2,wid,2.85,2.3,body);
  G.box(0,1.1,-len/2+1.2,wid,2.85,2.3,body);
  G.box(0,3.8,0,wid-.12,.3,len-.45,roof);
  G.box(0,4.08,0,wid-.55,.08,len-1.6,SNOW);
  G.box(0,2.35,0,wid+.03,.2,len-2.8,0xe0c24a);
  for(const s of[-1,1]){
    G.box(0,2.55,s*(len/2-.16),wid-.35,1.1,.12,WIN);
    for(const m of[-1,1])G.box(m*.92,1.6,s*(len/2-.04),.32,.24,.08,0xffe7a0);
    G.box(0,4.35,s*2.8,.12,1.05,.12,STEEL);
    G.beam([0,4.85,s*2],[0,5.4,s*3.3],.07,STEEL);
    G.beam([-1.2,5.4,s*3.3],[1.2,5.4,s*3.3],.06,0x55585c);
  }
  G.box(0,.8,len/2+.12,wid*.74,.24,.3,DARK);
  G.box(0,.8,-len/2-.12,wid*.74,.24,.3,DARK);
  return{G,len,wid,h:5.5};
}

function gondola(cargo){
  const G=new Geo,len=13.92,wid=3.18,body=0x6a4030;
  wheels(G,len,wid,.46);
  G.box(0,.5,0,wid-.1,.38,len-.25,STEEL);
  G.box(0,.88,0,wid,1.55,len-.2,body);
  G.box(0,.88,0,wid-.28,1.35,len-.5,0x3a2a22);
  const heap=cargo==='ore'?0x6a3024:cargo==='scrap'?0x5a5348:0x1a1a1c;
  G.box(0,2.15,0,wid-.5,.55,len-1.1,heap,0,.85,.92);
  if(cargo==='scrap'){
    G.box(.4,2.45,1.2,.8,.35,1.4,0x7a7060);
    G.box(-.5,2.4,-1.6,1.1,.3,.9,0x4a5560);
    G.box(.2,2.55,-.2,.5,.4,.6,0x8a4030);
  }
  G.box(0,.68,len/2+.08,wid*.7,.18,.22,DARK);
  G.box(0,.68,-len/2-.08,wid*.7,.18,.22,DARK);
  return{G,len,wid,h:2.8};
}

function hopper(){
  const G=new Geo,len=14.7,wid=3.16,body=0x6d7378;
  wheels(G,len,wid,.46);
  G.box(0,.5,0,wid-.12,.36,len-.3,STEEL);
  G.box(0,.86,0,wid,2.35,len-.25,body,0,.92,.96);
  G.box(0,3.15,0,wid-.35,.22,len-.7,0x5a6064);
  G.box(0,3.35,0,wid-.9,.1,len-2.2,SNOW);
  for(const z of[-4.2,0,4.2])G.box(0,3.28,z,1.1,.12,1.3,0x4a5054);
  G.box(0,.7,len/2+.08,wid*.68,.18,.22,DARK);
  G.box(0,.7,-len/2-.08,wid*.68,.18,.22,DARK);
  return{G,len,wid,h:3.5};
}

function tank(){
  const G=new Geo,len=12.02,wid=3.05,R=1.38,L=10.4,y=1.62,seg=10,body=0x4e555c;
  wheels(G,len,wid,.46);
  G.box(0,.5,0,wid-.2,.34,len-.3,STEEL);
  for(let i=0;i<seg;i++){
    const a=i/seg*6.2832,b=(i+1)/seg*6.2832,p=(t,z)=>[Math.sin(t)*R,y+Math.cos(t)*R,z];
    G.quad(p(a,-L/2),p(b,-L/2),p(b,L/2),p(a,L/2),body);
  }
  for(const z of[-L/2,L/2]){
    const s=z<0?-1:1;
    for(let i=0;i<seg;i++){
      const a=i/seg*6.2832,b=(i+1)/seg*6.2832;
      const A=[Math.sin(a)*R,y+Math.cos(a)*R,z],B=[Math.sin(b)*R,y+Math.cos(b)*R,z];
      s>0?G.tri([0,y,z],A,B,0x3e444a):G.tri([0,y,z],B,A,0x3e444a);
    }
  }
  G.box(0,2.95,0,.7,.18,.7,0x3a4044);
  G.box(0,.7,len/2+.08,wid*.66,.18,.22,DARK);
  G.box(0,.7,-len/2-.08,wid*.66,.18,.22,DARK);
  return{G,len,wid,h:3.3};
}

function makeCar(kind){
  if(kind==='emu'||kind==='emuCab'||kind==='ed'||kind==='edCab'){
    const cab=kind.endsWith('Cab'),style=kind.startsWith('ed')?'ed':'er';
    return emuCar(style,cab);
  }
  if(kind==='coach')return coach();
  if(kind==='passLoco')return passLoco();
  if(kind==='frtLoco')return frtLoco();
  if(kind==='gondola'||kind==='ore'||kind==='scrap')return gondola(kind==='gondola'?'coal':kind);
  if(kind==='hopper')return hopper();
  if(kind==='tank')return tank();
  return coach();
}

const CONSIST={
  emu:['emuCab','emu','emu','emu','emu','emuCab'],
  ed:['edCab','ed','ed','ed','edCab'],
  pass:['passLoco','coach','coach','coach','coach','coach'],
  coal:['frtLoco','gondola','gondola','ore','gondola','scrap','gondola','ore'],
  mix:['frtLoco','hopper','tank','gondola','hopper','ore','tank','gondola'],
  tanks:['frtLoco','tank','tank','hopper','tank','gondola','tank']
};

function poseCar(P,cum,s,len){
  const bog=Math.min(len*.34,len/2-.4);
  const f=at(P,cum,s+bog),b=at(P,cum,s-bog),m=at(P,cum,s);
  const h=Math.atan2(f[0]-b[0],f[1]-b[1]);
  const yf=E(f[0],f[1]),yb=E(b[0],b[1]),ym=E(m[0],m[1]);
  const pit=-Math.atan2(yf-yb,bog*2);
  return{x:m[0],z:m[1],y:ym+RAIL,h,pit};
}

function addSolid(C,cars){
  for(const c of cars){
    const S=Math.sin(c.h),K=Math.cos(c.h),hw=c.wid/2,hl=c.len/2;
    const corner=(sx,sz)=>[c.x+S*sz+K*sx,c.z+K*sz-S*sx];
    const A=corner(-hw,-hl),B=corner(hw,-hl),D=corner(hw,hl),F=corner(-hw,hl);
    C.addWall(A[0],A[1],B[0],B[1],c.ht);
    C.addWall(B[0],B[1],D[0],D[1],c.ht);
    C.addWall(D[0],D[1],F[0],F[1],c.ht);
    C.addWall(F[0],F[1],A[0],A[1],c.ht);
  }
}

function hitsBuilding(C,x,z,r){
  const o={x,z,y:0};
  if(C.collide(o,r,false))return true;
  for(const b of C.model.buildings){
    if(b.removed||Math.hypot(b.center[0]-x,b.center[1]-z)>80)continue;
    let k=false;const P=b.footprint;if(!P||!P.length)continue;
    for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])k=!k;
    if(k)return true;
  }
  return false;
}

export function buildTrains(C){
  const poi=C.d.poi&&C.d.poi['Железнодорожный вокзал'];
  if(!poi||!C.model.rails.length)return;
  const paths=stitch(C.model.rails).map(P=>{
    const cum=cumOf(P),hit=closestS(P,cum,poi[0],poi[1]);
    return{P,cum,len:cum[cum.length-1],d:hit.d,s:hit.s,p:at(P,cum,hit.s)};
  }).filter(t=>t.d<88&&t.len>220).sort((a,b)=>a.d-b.d);

  const tracks=[];
  for(const t of paths){
    if(tracks.some(u=>Math.hypot(u.p[0]-t.p[0],u.p[1]-t.p[1])<5.1))continue;
    tracks.push(t);
    if(tracks.length>=6)break;
  }
  if(!tracks.length)return;

  const plan=[
    {kind:'emu',shift:0},
    {kind:'pass',shift:18},
    {kind:'ed',shift:-22},
    {kind:'coal',shift:8},
    {kind:'mix',shift:-14},
    {kind:'tanks',shift:26}
  ];

  const world=new Geo,placed=[];
  tracks.forEach((tr,ti)=>{
    const spec=CONSIST[plan[ti].kind],cars=spec.map(makeCar);
    const total=cars.reduce((s,c)=>s+c.len,0)+GAP*(cars.length-1);
    let s0=tr.s-total/2+plan[ti].shift;
    s0=clamp(s0,8,tr.len-total-8);
    // keep the consist on the rails and clear of station buildings
    for(let n=0;n<12;n++){
      let bad=false;
      let s=s0;
      for(const c of cars){
        const mid=s+c.len/2,p=poseCar(tr.P,tr.cum,mid,c.len);
        if(hitsBuilding(C,p.x,p.z,c.wid/2+.4)){bad=true;break}
        s+=c.len+GAP;
      }
      if(!bad)break;
      s0+=((n%2)?-1:1)*(12+n*4);
      s0=clamp(s0,8,tr.len-total-8);
    }
    let s=s0;
    for(const c of cars){
      const mid=s+c.len/2,p=poseCar(tr.P,tr.cum,mid,c.len);
      stamp(world,c.G,p.x,p.y,p.z,p.h,p.pit);
      placed.push({x:p.x,z:p.z,y:p.y-E(p.x,p.z),h:p.h,len:c.len,wid:c.wid,ht:c.h,kind:plan[ti].kind});
      s+=c.len+GAP;
    }
  });

  if(world.empty)return;
  const mesh=new T.Mesh(world.build(),C.mats.plain);
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  mesh.name='station-trains';
  C.scene.add(mesh);
  addSolid(C,placed);
  C.trains=placed;
  C.trainMesh=mesh;
}
