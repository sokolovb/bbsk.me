/** Рельеф: высота земли над льдом Шексны. Игровая логика живёт в высотах НАД ЗЕМЛЁЙ, картинка прибавляет E(x,z) */
const S=8;let cur=null;

export function makeRelief(d,x0,z0,nx,nz){
  const W=nx*30+1,H=nz*30+1,A=new Float32Array(W*H),{0:w,1:h,2:st}=d.rg,G=new Float32Array(w*h),r=d.rh;
  for(let j=0,k=0;j<h;j++){let v=0;for(let i=0;i<w;i++,k++){v+=r[k];G[k]=v/10}}
  const K=t=>[-.5*t+t*t-.5*t*t*t,1-2.5*t*t+1.5*t*t*t,.5*t+2*t*t-1.5*t*t*t,-.5*t*t+.5*t*t*t],q=(v,m)=>v<0?0:v>m?m:v,T=new Float32Array(W*h);
  for(let i=0;i<W;i++){const f=Math.min(i*S/st,w-1.001),a=f|0,k=K(f-a);for(let j=0;j<h;j++){let s=0;for(let b=0;b<4;b++)s+=k[b]*G[j*w+q(a+b-1,w-1)];T[j*W+i]=s}}
  for(let j=0;j<H;j++){const f=Math.min(j*S/st,h-1.001),a=f|0,k=K(f-a);for(let i=0;i<W;i++){let s=0;for(let b=0;b<4;b++)s+=k[b]*T[q(a+b-1,h-1)*W+i];A[j*W+i]=s>0?s:0}}
  return(x,z)=>{let u=(x-x0)/S,v=(z-z0)/S;u=u<0?0:u>W-1.001?W-1.001:u;v=v<0?0:v>H-1.001?H-1.001:v;const i=u|0,j=v|0,k=j*W+i;u-=i;v-=j;const b=A[k+1],c=A[k+W];if(u+v<1){const a=A[k];return a+(b-a)*u+(c-a)*v}const dd=A[k+W+1];return dd+(c-dd)*(1-u)+(b-dd)*(1-v)}
}

export function initRelief(d,x0,z0,nx,nz){cur=makeRelief(d,x0,z0,nx,nz)}
export function E(x,z){return cur?cur(x,z):0}

/** Изгиб земли: насколько утопить снег, чтобы он не пробивал дороги */
export const bend=(x,z)=>{const e=E(x,z)*2;return Math.max(Math.abs(E(x-16,z)+E(x+16,z)-e),Math.abs(E(x,z-16)+E(x,z+16)-e))};
/** Плоскость под зданием: уклон не круче lim, верхний край утоплен не глубже .3 м */
export function level(P,c,lim=.02,Efn=E){const Q=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12));for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;Q.push([x-c[0],z-c[1],Efn(x,z)])}});
  let mx=0,mz=0,me=0;for(const q of Q){mx+=q[0]/Q.length;mz+=q[1]/Q.length;me+=q[2]/Q.length}let xx=1e-6,xz=0,zz=1e-6,xe=0,ze=0;for(const[x,z,e]of Q){const a=x-mx,b=z-mz,d=e-me;xx+=a*a;xz+=a*b;zz+=b*b;xe+=a*d;ze+=b*d}
  const D=xx*zz-xz*xz;let gx=0,gz=0;if(D>1e-3){gx=(xe*zz-ze*xz)/D;gz=(ze*xx-xe*xz)/D}const g=Math.hypot(gx,gz);if(g>lim){gx*=lim/g;gz*=lim/g}
  let mean=0,top=-1e9;for(const[x,z,e]of Q){const r=e-gx*x-gz*z;mean+=r/Q.length;top=Math.max(top,r)}const o=Math.max(mean,top-.3),L=(x,z)=>o+gx*(x-c[0])+gz*(z-c[1]);L.hang=0;for(const[x,z,e]of Q)L.hang=Math.max(L.hang,o+gx*x+gz*z-e);return L}
