/** Проезды сквозь дома: данные из data/arches.json, контур режется на фасадах. */
export const FH=[3,3.6,3.05,3.05,3.05,7,3,3.6];
export const BW=[3.4,3.4,3.3,3.2,3.4,6,3.4,4];
const CLEAR=3.55;

export function decodeArches(rows){
  return (rows||[]).map(r=>({
    bi:r[0], ax:r[1]/10, az:r[2]/10, bx:r[3]/10, bz:r[4]/10,
    w:r[5]/10, h:r[6]/10, d:r[7], ea:r[8], eb:r[9], wa:r[10]/10, wb:r[11]/10
  }));
}

export function indexArches(list){
  const by=new Map;
  for(const a of list){let q=by.get(a.bi); if(!q) by.set(a.bi,q=[]); q.push(a)}
  return by;
}

function gridOf(L,st,h){
  const floors=Math.max(1,Math.round(h/FH[st]));
  const bays=Math.max(L<1.8?0:1,Math.round(L/BW[st]));
  return {floors,bays,floorH:h/floors,bayW:bays?L/bays:L};
}

/** Высота проёма — целое число этажей, не ниже просвета и с этажом над аркой. */
export function snapArchHeight(h,st){
  const {floors,floorH}=gridOf(8,st,h);
  if(floors<=1) return Math.max(2.4,h-1.15);
  let n=1;
  while(n<floors-1 && n*floorH<CLEAR) n++;
  if(n>=floors) n=floors-1;
  return n*floorH;
}

function bayCount(want,bayW,bays,drive){
  let n=Math.max(1,Math.round(want/bayW)||1);
  const minW=drive?3.6:2.6;
  while(n<bays && n*bayW<minW) n++;
  return Math.min(n,Math.max(1,bays));
}

/** Проём на ребре: целые пролёты, края на швах панелей. */
function snapOpening(P,edge,px,pz,want,st,h,drive){
  const a=P[edge], c=P[(edge+1)%P.length];
  const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1e-6;
  const ux=(c[0]-a[0])/L, uz=(c[1]-a[1])/L;
  const {bays,bayW}=gridOf(L,st,h);
  if(bays<1) return null;
  const s=(px-a[0])*ux+(pz-a[1])*uz;
  const n=bayCount(want||bayW,bayW,bays,drive);
  let k0=Math.round(s/bayW-n/2);
  k0=Math.max(0,Math.min(bays-n,k0));
  const s0=k0*bayW, s1=(k0+n)*bayW, mid=(s0+s1)/2;
  return {
    s0,s1,w:s1-s0,k0,k1:k0+n,
    x:a[0]+ux*mid, z:a[1]+uz*mid,
    p0:[a[0]+ux*s0, a[1]+uz*s0],
    p1:[a[0]+ux*s1, a[1]+uz*s1]
  };
}

function sideOrder(p0,p1,cx,cz,dx,dz){
  const c0=(p0[0]-cx)*dz-(p0[1]-cz)*dx;
  return c0>=0?[p0,p1]:[p1,p0];
}

function buildQuad(r){
  const dx=r.bx-r.ax, dz=r.bz-r.az, L=Math.hypot(dx,dz)||1;
  const ux=dx/L, uz=dz/L, nx=-uz, nz=ux;
  const pad=.42, out=1.05;
  const A=sideOrder(r.a0,r.a1,r.ax,r.az,dx,dz);
  const B=sideOrder(r.b0,r.b1,r.bx,r.bz,dx,dz);
  r.LA=A[0]; r.RA=A[1]; r.LB=B[0]; r.RB=B[1];
  const shift=(p,sx,sz)=>[p[0]+sx,p[1]+sz];
  // LA лежит со стороны −n, RA — со стороны +n; запас расширяет коридор наружу
  r.quad=[
    shift(r.LA,-ux*out-nx*pad,-uz*out-nz*pad),
    shift(r.RA,-ux*out+nx*pad,-uz*out+nz*pad),
    shift(r.RB, ux*out+nx*pad, uz*out+nz*pad),
    shift(r.LB, ux*out-nx*pad, uz*out-nz*pad)
  ];
}

/** Сдвинуть проём к сетке фасада этого дома. Коллизия и коридор читают уже эти края. */
export function snapArch(r,P,st,h){
  const A=snapOpening(P,r.ea,r.ax,r.az,r.wa||r.w,st,h,r.d);
  const B=snapOpening(P,r.eb,r.bx,r.bz,r.wb||r.w,st,h,r.d);
  if(!A||!B) return r;
  r.ax=A.x; r.az=A.z; r.bx=B.x; r.bz=B.z;
  r.wa=A.w; r.wb=B.w; r.w=Math.min(A.w,B.w);
  r.h=snapArchHeight(h,st);
  r.sa0=A.s0; r.sa1=A.s1; r.sb0=B.s0; r.sb1=B.s1;
  r.a0=A.p0; r.a1=A.p1; r.b0=B.p0; r.b1=B.p1;
  buildQuad(r);
  return r;
}

/** Интервалы проёмов на ребре i полигона P, в метрах от начала ребра. */
export function edgeGaps(P,i,list){
  if(!list||!list.length) return [];
  const a=P[i], c=P[(i+1)%P.length], L=Math.hypot(c[0]-a[0],c[1]-a[1])||1e-6;
  const ux=(c[0]-a[0])/L, uz=(c[1]-a[1])/L, gaps=[];
  for(const r of list){
    let s0,s1;
    if(r.ea===i && r.sa0!=null){s0=r.sa0; s1=r.sa1}
    else if(r.eb===i && r.sb0!=null){s0=r.sb0; s1=r.sb1}
    else{
      const open=r.ea===i?r.wa:r.eb===i?r.wb:0;
      if(!open) continue;
      const px=r.ea===i?r.ax:r.bx, pz=r.ea===i?r.az:r.bz;
      const s=(px-a[0])*ux+(pz-a[1])*uz, half=open/2;
      s0=Math.max(0,s-half); s1=Math.min(L,s+half);
    }
    gaps.push([Math.max(0,s0), Math.min(L,s1), r.h]);
  }
  gaps.sort((p,q)=>p[0]-q[0]);
  const out=[];
  for(const g of gaps){
    const prev=out[out.length-1];
    if(prev && g[0]<=prev[1]+.05){prev[1]=Math.max(prev[1],g[1]); prev[2]=Math.min(prev[2],g[2])}
    else out.push(g.slice());
  }
  return out;
}

function inQuad(x,z,q){
  let sign=0;
  for(let i=0;i<4;i++){
    const a=q[i], b=q[(i+1)%4];
    const c=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);
    if(Math.abs(c)<1e-7) continue;
    const s=c>0?1:-1;
    if(!sign) sign=s;
    else if(s!==sign) return false;
  }
  return true;
}

export function inCorridor(r,x,z,pad=.25){
  if(r.quad) return inQuad(x,z,r.quad);
  const dx=r.bx-r.ax, dz=r.bz-r.az, L2=dx*dx+dz*dz||1e-9;
  let t=((x-r.ax)*dx+(z-r.az)*dz)/L2;
  if(t<-.08||t>1.08) return false;
  t=Math.max(0,Math.min(1,t));
  return Math.hypot(r.ax+dx*t-x, r.az+dz*t-z) <= r.w/2+pad;
}

export function nearMouth(r,x,z,rad){
  const ra=Math.max(rad,(r.wa||r.w)/2+.45), rb=Math.max(rad,(r.wb||r.w)/2+.45);
  return Math.hypot(x-r.ax,z-r.az)<ra || Math.hypot(x-r.bx,z-r.bz)<rb;
}
