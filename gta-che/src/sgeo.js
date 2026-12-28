import * as T from 'three';
import {col,Geo} from './geo.js';
const sg=(v,k)=>Math.sign(v)*Math.pow(Math.abs(v),2/k);
/** Сглаженная геометрия: оболочки по кольцам, округлые тела, кости для анимации */
export class SG{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.si=[];this.sw=[];this.i=[]}
  /** Сетка nu x nv. P,C,B: функции точки, цвета и костей; нормали сглаживаются, ориентация наружу */
  grid(nu,nv,P,C,B,o={}){const b=this.p.length/3,w=nu+1,V=[],N=[];let mx=0,my=0,mz=0;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=P(i,j);V.push(q);N.push([0,0,0]);mx+=q[0];my+=q[1];mz+=q[2]}mx/=V.length;my/=V.length;mz/=V.length;const F=[];let or=0;
    const f=(a,c,d)=>{const A=V[a],K=V[c],D=V[d],ux=K[0]-A[0],uy=K[1]-A[1],uz=K[2]-A[2],vx=D[0]-A[0],vy=D[1]-A[1],vz=D[2]-A[2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];if(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])<1e-10)return;for(const k of[a,c,d])for(let e=0;e<3;e++)N[k][e]+=n[e];or+=n[0]*(A[0]-mx)+n[1]*(A[1]-my)+n[2]*(A[2]-mz);F.push(a,c,d)};
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i;f(a,a+1,a+w+1);f(a,a+w+1,a+w)}if(!o.open)for(let j=0;j<=nv;j++){const a=N[j*w],c=N[j*w+nu];for(let e=0;e<3;e++)a[e]=c[e]=a[e]+c[e]}
    const s=(o.or||or)<0?-1:1;V.forEach((q,k)=>{const n=N[k],l=(Math.hypot(...n)||1)*s,i=k%w,j=k/w|0,c=col(C(i,j)),z=B?B(i,j):[0,0,0];this.p.push(...q);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.u.push(o.us?i/nu*o.us:i/nu*2,o.vs?q[1]*o.vs:q[1]*3);this.c.push(c[0],c[1],c[2]);this.si.push(z[0],z[1],0,0);this.sw.push(1-z[2],z[2],0,0)});
    for(let k=0;k<F.length;k+=3)s>0?this.i.push(b+F[k],b+F[k+1],b+F[k+2]):this.i.push(b+F[k],b+F[k+2],b+F[k+1]);return this}
  /** Труба по кольцам [y,rx,rz,x,z,цвет,кость0,кость1,вес1,степень]; bands: [[y0,y1,цвет]] */
  tube(R,{seg=12,bands=[],fold=0,tilt=0,quilt=0}={}){R=R.slice().sort((a,b)=>a[0]-b[0]);const ys=[];for(const[a,b]of bands)ys.push(a-.0006,a+.0006,b-.0006,b+.0006);const lo=R[0][0],hi=R[R.length-1][0];
    for(const y of ys){if(y<=lo||y>=hi)continue;let k=0;while(R[k+1][0]<y)k++;const a=R[k],b=R[k+1],t=(y-a[0])/(b[0]-a[0]||1),m=a.map((v,e)=>typeof v==='number'&&typeof b[e]==='number'&&e<5?v+(b[e]-v)*t:v);if(a[6]===b[6]&&a[7]===b[7])m[8]=(a[8]||0)+((b[8]||0)-(a[8]||0))*t;m[0]=y;R.splice(k+1,0,m)}
    const cc=y=>{let c=null;for(const b of bands)if(y>b[0]&&y<b[1])c=b[2];return c};const n=R.length;
    return this.grid(seg,n+1,(i,j)=>{const cap=j===0||j===n+1,r=R[Math.min(Math.max(j-1,0),n-1)],a=i/seg*Math.PI*2,k=r[9]||2.2,s=Math.sin(a),c=Math.cos(a);let f=1;if(fold)f+=fold*(Math.sin(r[0]*95+a*2)+.6*Math.sin(r[0]*47-a*3));const q=cap?0:f;return[(r[3]||0)+sg(s,k)*r[1]*q,r[0]+(cap?0:tilt*c),(r[4]||0)+sg(c,k)*r[2]*q]},(i,j)=>{const r=R[Math.min(Math.max(j-1,0),n-1)],c=col(cc(r[0])??r[5]),a=i/seg*6.283,m=1+(fold?1.6*fold*Math.sin(r[0]*95+a*2):0);return[c[0]*m,c[1]*m,c[2]*m]},(i,j)=>{const r=R[Math.min(Math.max(j-1,0),n-1)];if(r[10]){const s=Math.sin(i/seg*Math.PI*2);return[0,s>0?7:9,r[10]*Math.min(1,Math.abs(s)*1.6)]}return[r[6]||0,r[7]??r[6]??0,r[8]||0]})}
  /** Сверхэллипсоид: k=2 шар, k=6 коробка со скруглением */
  ball(x,y,z,rx,ry,rz,c,{k=2,kv=k,seg=10,rg=6,b=0,rot=0}={}){const S=Math.sin(rot),K=Math.cos(rot);return this.grid(seg,rg,(i,j)=>{const a=i/seg*6.28318,v=-Math.PI/2+j/rg*Math.PI,q=sg(Math.max(Math.cos(v),0),kv),X=sg(Math.sin(a),k)*q*rx,Z=sg(Math.cos(a),k)*q*rz;return[x+X*K+Z*S,y+sg(Math.sin(v),kv)*ry,z-X*S+Z*K]},()=>c,()=>[b,b,0])}
  /** Добавить гранёные детали */
  hard(f,b=0){const g=new Geo;f(g);const o=this.p.length/3;for(const k of['p','n','u','c'])for(const v of g[k])this[k].push(v);for(let i=0;i<g.p.length/3;i++){this.si.push(b,b,0,0);this.sw.push(1,0,0,0)}for(const v of g.i)this.i.push(v+o);return this}
  build(skin){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));if(skin){g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.sw,4))}g.setIndex(this.i);return g}
}
