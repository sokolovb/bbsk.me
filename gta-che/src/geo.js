import * as T from 'three';
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const angd=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const cc=new Map();
export function col(h){if(typeof h!=='number')return h;let c=cc.get(h);if(!c){const k=new T.Color(h);c=[k.r,k.g,k.b];cc.set(h,c)}return c}
export const mul=(h,k)=>{const c=col(h);return[c[0]*k,c[1]*k,c[2]*k]};
/** Накопитель треугольников с цветом вершин */
export class Geo{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.sg=[]}
  get empty(){return !this.i.length}
  v(x,y,z,nx,ny,nz,u,v,c){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,v);this.c.push(c[0],c[1],c[2]);return this.p.length/3-1}
  // a,b,c,d против часовой, нормаль считается сама
  quad(a,b,c,d,color,uv){color=col(color);
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=d[0]-a[0],wy=d[1]-a[1],wz=d[2]-a[2];
    let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    uv=uv||[0,0,1,0,1,1,0,1];const k=this.v(...a,nx,ny,nz,uv[0],uv[1],color);
    this.v(...b,nx,ny,nz,uv[2],uv[3],color);this.v(...c,nx,ny,nz,uv[4],uv[5],color);this.v(...d,nx,ny,nz,uv[6],uv[7],color);
    this.i.push(k,k+1,k+2,k,k+2,k+3)}
  tri(a,b,c,color){color=col(color);
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2];
    let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    const k=this.v(...a,nx,ny,nz,0,0,color);this.v(...b,nx,ny,nz,1,0,color);this.v(...c,nx,ny,nz,1,1,color);this.i.push(k,k+1,k+2)}
  /** Коробка: центр низа, размеры, поворот вокруг Y, сужение верха */
  box(x,y,z,w,h,d,color,ry=0,tw=1,td=1,ox=0,oz=0){const c=Math.cos(ry),s=Math.sin(ry);
    const q=(lx,ly,lz)=>[x+lx*c+lz*s,y+ly,z-lx*s+lz*c];const a=w/2,b=d/2,A=a*tw,B=b*td;
    const v=[q(-a,0,-b),q(a,0,-b),q(a,0,b),q(-a,0,b),q(-A+ox,h,-B+oz),q(A+ox,h,-B+oz),q(A+ox,h,B+oz),q(-A+ox,h,B+oz)];
    this.quad(v[3],v[2],v[6],v[7],color);this.quad(v[1],v[0],v[4],v[5],color);this.quad(v[2],v[1],v[5],v[6],color);
    this.quad(v[0],v[3],v[7],v[4],color);this.quad(v[7],v[6],v[5],v[4],color);this.quad(v[0],v[1],v[2],v[3],color)}
  /** Тело вращения: профиль [[r,y],...] */
  lathe(x,y,z,prof,seg,color){for(let j=0;j<prof.length-1;j++){const[r0,y0]=prof[j],[r1,y1]=prof[j+1],cl=Array.isArray(color)&&Array.isArray(color[0])?color[j%color.length]:typeof color==='function'?color(j):color;
    for(let i=0;i<seg;i++){const a=i/seg*6.28318,b=(i+1)/seg*6.28318,P=(r,yy,t)=>[x+Math.sin(t)*r,y+yy,z+Math.cos(t)*r];
      if(r1<1e-3)this.tri(P(r0,y0,a),P(r0,y0,b),P(r1,y1,a),cl);else if(r0<1e-3)this.tri(P(r0,y0,a),P(r1,y1,b),P(r1,y1,a),cl);
      else this.quad(P(r0,y0,a),P(r0,y0,b),P(r1,y1,b),P(r1,y1,a),cl)}}}
  /** Балка между двумя точками */
  beam(a,b,w,color){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=new T.Vector3(dx,dy,dz).normalize();
    const s=new T.Vector3().crossVectors(d,Math.abs(d.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(w/2),t=new T.Vector3().crossVectors(s,d).normalize().multiplyScalar(w/2);
    const f=(p,i,j)=>[p[0]+s.x*i+t.x*j,p[1]+s.y*i+t.y*j,p[2]+s.z*i+t.z*j];const o=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let k=0;k<4;k++){const m=o[k],n=o[(k+1)%4];this.quad(f(a,...n),f(a,...m),f(b,...m),f(b,...n),color)}}
  poly(pts,y,color,uvs=.1){color=col(color);const f=T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(p[0],p[1])),[]);
    const k=this.p.length/3;for(const p of pts)this.v(p[0],y,p[1],0,1,0,p[0]*uvs,p[1]*uvs,color);
    for(const[a,b,c]of f){const A=pts[a],B=pts[b],C=pts[c];((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0)?this.i.push(k+a,k+c,k+b):this.i.push(k+a,k+b,k+c)}}
  build(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}
}
