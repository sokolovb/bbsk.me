/** Проезды сквозь дома: данные из data/arches.json, контур режется на фасадах. */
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

/** Интервалы проёмов на ребре i полигона P, в метрах от начала ребра. */
export function edgeGaps(P,i,list){
  if(!list||!list.length) return [];
  const a=P[i], c=P[(i+1)%P.length], L=Math.hypot(c[0]-a[0],c[1]-a[1])||1e-6;
  const ux=(c[0]-a[0])/L, uz=(c[1]-a[1])/L, gaps=[];
  for(const r of list){
    const open=r.ea===i?r.wa:r.eb===i?r.wb:0;
    if(!open) continue;
    const px=r.ea===i?r.ax:r.bx, pz=r.ea===i?r.az:r.bz;
    const s=(px-a[0])*ux+(pz-a[1])*uz, half=open/2;
    gaps.push([Math.max(0,s-half), Math.min(L,s+half), r.h]);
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

export function inCorridor(r,x,z,pad=.25){
  const dx=r.bx-r.ax, dz=r.bz-r.az, L2=dx*dx+dz*dz||1e-9;
  let t=((x-r.ax)*dx+(z-r.az)*dz)/L2;
  if(t<-.08||t>1.08) return false;
  t=Math.max(0,Math.min(1,t));
  return Math.hypot(r.ax+dx*t-x, r.az+dz*t-z) <= r.w/2+pad;
}

export function nearMouth(r,x,z,rad){
  return Math.hypot(x-r.ax,z-r.az)<rad || Math.hypot(x-r.bx,z-r.bz)<rad;
}
