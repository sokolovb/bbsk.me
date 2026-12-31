import * as T from 'three';
import {rng,col} from './geo.js';
import {cv,tex,sign} from './textures.js';
/* Строительный набор для зданий, повторяющих настоящие: рисуем «как на чертеже фасада».
   Координаты фасада: a — вправо (если смотреть на стену), y — вверх, b — к зрителю. */
const r=rng(77);
export const E=[.97,.24],W=[-.97,-.24],N=[.24,-.97],S=[-.24,.97];
export const TY={rect:0,arch:1,wide:2,grid:3,door:4,panes:5,shop:6,fan:7};
// ---------- текстуры и материалы
function brickTex(){const q=rng(5),[c,g]=cv(256);g.fillStyle='#d9cfc8';g.fillRect(0,0,256,256);for(let y=0,k=0;y<256;y+=16,k++)for(let x=-16+(k%2)*16;x<256;x+=32){const v=178+q()*70|0;g.fillStyle=`rgb(${v},${v-6},${v-10})`;g.fillRect(x,y,30,14);if(x<0){g.fillRect(x+256,y,30,14)}}return tex(c)}
function plankTex(){const q=rng(6),[c,g]=cv(256);for(let y=0;y<256;y+=32){const v=222+q()*30|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,256,32);g.fillStyle='rgba(0,0,0,.42)';g.fillRect(0,y,256,3);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,y+4,256,4);for(let i=0;i<14;i++){g.fillStyle=`rgba(40,30,20,${q()*.1})`;g.fillRect(q()*256,y+5+q()*24,20+q()*70,1.5)}}return tex(c)}
function ribTex(){const[c,g]=cv(256);const l=g.createLinearGradient(0,0,32,0);l.addColorStop(0,'#8f8f8f');l.addColorStop(.2,'#fff');l.addColorStop(.7,'#dcdcdc');l.addColorStop(1,'#8f8f8f');for(let x=0;x<256;x+=32){g.save();g.translate(x,0);g.fillStyle=l;g.fillRect(0,0,32,256);g.restore()}return tex(c)}
function plasterTex(){const q=rng(8),[c,g]=cv(256);g.fillStyle='#f4f4f4';g.fillRect(0,0,256,256);for(let i=0;i<900;i++){const v=q()<.5;g.fillStyle=v?'rgba(120,120,120,.03)':'rgba(255,255,255,.16)';const s=2+q()*16;g.fillRect(q()*256,q()*256,s,s*.6)}return tex(c)}
/** Атлас окон: 8 видов x 4 варианта (2 тёмных, 2 светящихся ночью) */
function winAtlas(){const q=rng(21),A=cv(1024),B=cv(1024),g=A[1],e=B[1];e.fillStyle='#000';e.fillRect(0,0,1024,1024);
  for(let t=0;t<8;t++)for(let v=0;v<4;v++){const X=t*128,Y=v*256,w=128,h=256,arch=t===1||t===7,lit=v>1;for(const G of[g,e]){G.save();G.beginPath();if(arch){G.moveTo(X+2,Y+h);G.lineTo(X+2,Y+64);G.ellipse(X+64,Y+64,62,62,0,Math.PI,0);G.lineTo(X+126,Y+h)}else G.rect(X,Y,w,h);G.clip();G.translate(X,Y)}
    if(t===4){g.fillStyle='#d8d8d8';g.fillRect(0,0,w,h);g.strokeStyle='#555';g.lineWidth=6;for(const x of[6,68])for(const[y,k]of[[10,96],[116,54],[180,66]]){g.strokeRect(x+4,y,48,k);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+10,y+6,36,k-12)}g.fillStyle='#222';g.fillRect(62,0,4,h);g.fillStyle='#d8b050';g.fillRect(54,128,5,14)}
    else{const l=g.createLinearGradient(0,0,40,h);l.addColorStop(0,'#5d7186');l.addColorStop(.45,'#35424f');l.addColorStop(1,'#1f2831');g.fillStyle=l;g.fillRect(0,0,w,h);
      if(t!==3&&v%2){g.fillStyle='rgba(226,222,208,.55)';g.beginPath();g.moveTo(0,0);g.lineTo(46,0);g.quadraticCurveTo(34,120,14,h);g.lineTo(0,h);g.moveTo(w,0);g.lineTo(82,0);g.quadraticCurveTo(94,120,114,h);g.lineTo(w,h);g.fill()}
      if(lit||t===6){const k=e.createLinearGradient(0,0,0,h);k.addColorStop(0,v===2?'#ffd593':'#ffe6bd');k.addColorStop(1,v===2?'#b9742c':'#c29a5e');e.fillStyle=k;e.fillRect(0,0,w,h);e.fillStyle='rgba(90,40,10,.45)';e.fillRect(0,0,26,h);e.fillRect(102,0,26,h)}
      const bar=(x,y,a,b,c='#f3f1ec')=>{g.fillStyle=c;g.fillRect(x,y,a,b);e.fillStyle='#000';e.fillRect(x,y,a,b)};
      if(t===3){for(let x=0;x<=w;x+=32)bar(x-3,0,6,h,'#c9ced2');for(let y=0;y<=h;y+=64)bar(0,y-3,w,6,'#c9ced2')}
      else if(t===6){bar(0,0,w,9);bar(0,h-12,w,12);bar(0,0,7,h);bar(w-7,0,7,h);bar(61,0,6,h);bar(0,54,w,6)}
      else{bar(0,0,9,h);bar(w-9,0,9,h);bar(0,h-11,w,11);if(!arch)bar(0,0,w,10);
        if(t===2){bar(40,0,8,h);bar(82,0,7,h);bar(0,0,w,8)}else bar(60,arch&&t===1?0:0,9,h);
        if(t===0)bar(0,80,w,9);if(t===1)bar(0,66,w,10);if(t===5){bar(0,82,w,6);bar(0,166,w,6)}if(t===7)for(let y=64;y<h;y+=48)bar(0,y,w,6);
        if(arch){g.strokeStyle='#f3f1ec';g.lineWidth=16;g.beginPath();g.ellipse(64,64,62,62,0,Math.PI,0);g.stroke();e.strokeStyle='#000';e.lineWidth=16;e.beginPath();e.ellipse(64,64,62,62,0,Math.PI,0);e.stroke()}}
      g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,0,w,arch?0:14)}
    g.restore();e.restore()}
  const m=tex(A[0]),n=tex(B[0]);return[m,n]}
export function kitMats(C,env){const L=o=>new T.MeshLambertMaterial({vertexColors:true,...o}),m=C.mats;const[w,we]=winAtlas();m.brick=C.aoWall(L({map:brickTex()}));m.plank=C.aoWall(L({map:plankTex()}));m.stuc=C.aoWall(L({map:plasterTex()}));m.rib=C.snowy(L({map:ribTex()}));
  m.win=L({map:w,emissiveMap:we,emissive:0xffffff,emissiveIntensity:0,alphaTest:.5,reflectivity:.2,combine:T.MixOperation});C.lit.push(m.win);m.gold=L({emissive:0x4a3208});
  // купола: снег держится пятнами, ближе к макушке гуще
  m.dome=L({});m.dome.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vDn;varying vec3 vDp;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvDn=normalize(objectNormal).y;vDp=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDn;varying vec3 vDp;').replace('#include <color_fragment>','#include <color_fragment>\nfloat dn=sin(vDp.x*1.1+sin(vDp.z*1.3)*1.7)*sin(vDp.z*.9+vDp.y*1.1)*.6+sin(vDp.x*3.7+vDp.y*2.)*sin(vDp.z*3.1+vDp.x)*.25;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.82,.87),smoothstep(.72,1.12,vDn+dn*.2)*.85);')}}
// ---------- многоугольники: обход такой, что наружная нормаль ребра = (dz,-dx)
export const edge=(P,i)=>{const a=P[i],c=P[(i+1)%P.length],L=Math.hypot(c[0]-a[0],c[1]-a[1])||1e-6;return{a,c,L,nx:(c[1]-a[1])/L,nz:-(c[0]-a[0])/L}};
export function off(P,d){return P.map((p,i)=>{const e=edge(P,(i+P.length-1)%P.length),f=edge(P,i),k=Math.max(.35,1+e.nx*f.nx+e.nz*f.nz);return[p[0]+(e.nx+f.nx)/k*d,p[1]+(e.nz+f.nz)/k*d]})}
export function insetMax(P,want){let d=want;for(let t=0;t<24;t++,d*=.86){const Q=off(P,-d);let ok=true;for(let i=0;i<P.length&&ok;i++){const e=edge(P,i),f=edge(Q,i);if((Q[(i+1)%P.length][0]-Q[i][0])*(e.c[0]-e.a[0])+(Q[(i+1)%P.length][1]-Q[i][1])*(e.c[1]-e.a[1])<0)ok=false}if(ok)return d*.98}return .3}
/** Рабочая плоскость */
export class K{
  constructor(C,x,z,ry,ref){this.C=C;this.x=x;this.z=z;this.ry=ry;this.s=Math.sin(ry);this.c=Math.cos(ry);this.ref=ref||[x,z]}
  g(m='plain'){return this.C.geo(this.ref[0],this.ref[1],m)}
  p(a,y,b){return[this.x+a*this.c+b*this.s,y,this.z-a*this.s+b*this.c]}
  sub(a,b,dr=0){const q=this.p(a,0,b);return new K(this.C,q[0],q[2],this.ry+dr,this.ref)}
  box(a,y,b,w,h,d,cl,o={}){const q=this.p(a,y,b);this.g(o.m).box(q[0],y,q[2],w,h,d,cl,this.ry+(o.r||0),o.tw??1,o.td??1)}
  quad(A,B,D,F,cl,m,uv){this.g(m).quad(this.p(...A),this.p(...B),this.p(...D),this.p(...F),cl,uv)}
  tri(A,B,D,cl,m){this.g(m).tri(this.p(...A),this.p(...B),this.p(...D),cl)}
  wall(a0,a1,y0,y1,b,cl,m='stuc',k=.5){this.quad([a0,y0,b],[a1,y0,b],[a1,y1,b],[a0,y1,b],cl,m,[a0*k,y0*k,a1*k,y0*k,a1*k,y1*k,a0*k,y1*k])}
  /** Накладная плита: лицо и четыре торца */
  plate(a,y,w,h,d,cl,m,b=0){const x=a-w/2,X=a+w/2,Y=y+h,D=b+d;if(m)this.wall(x,X,y,Y,D,cl,m);else this.quad([x,y,D],[X,y,D],[X,Y,D],[x,Y,D],cl);this.quad([x,Y,D],[X,Y,D],[X,Y,b],[x,Y,b],cl);this.quad([x,y,b],[X,y,b],[X,y,D],[x,y,D],cl);this.quad([x,y,b],[x,y,D],[x,Y,D],[x,Y,b],cl);this.quad([X,y,D],[X,y,b],[X,Y,b],[X,Y,D],cl)}
  /** Арочная плита: верхняя четверть высоты — полуэллипс */
  archPlate(a,y,w,h,d,cl,b=0){const D=b+d,s=y+h*.75,R=h*.25,n=8,P=[[a-w/2,y],[a+w/2,y]];for(let i=0;i<=n;i++){const t=i/n*Math.PI;P.push([a+Math.cos(t)*w/2,s+Math.sin(t)*R])}
    this.quad([a-w/2,y,D],[a+w/2,y,D],[a+w/2,s,D],[a-w/2,s,D],cl);for(let i=0;i<n;i++)this.tri([a,s,D],[...P[2+i],D],[...P[3+i],D],cl);for(let i=0;i<P.length;i++){const u=P[i],v=P[(i+1)%P.length];if(Math.hypot(u[0]-v[0],u[1]-v[1])>.01)this.quad([...u,D],[...u,b],[...v,b],[...v,D],cl)}}
  /** Окно. o: fr ширина наличника, fc его цвет, tint оттенок, d вынос, sill, hood ('tri'|'flat'), lit 0..1 */
  win(a,y,w,h,t='rect',o={}){const b=o.b||0,d=o.d??.1,ar=t==='arch'||t==='fan',fr=o.fr??.2,fc=o.fc??0xf4f1ea;if(fr){if(ar)this.archPlate(a,y-fr*.4,w+fr*2,h+fr*1.6,d,fc,b);else this.plate(a,y-fr*.5,w+fr*2,h+fr*1.5,d,fc,null,b)}
    const v=r()<(o.lit??.58)?2+(r()*2|0):r()*2|0,ti=TY[t],D=b+(fr?d:0)+.03,u0=ti/8+.001,u1=(ti+1)/8-.001,v0=1-(v+1)/4+.001,v1=1-v/4-.001;this.quad([a-w/2,y,D],[a+w/2,y,D],[a+w/2,y+h,D],[a-w/2,y+h,D],o.tint??0xffffff,'win',[u0,v0,u1,v0,u1,v1,u0,v1]);
    if(o.sill)this.plate(a,y-fr*.5-.14,w+fr*2+.24,.14,d+.12,fc,null,b);if(o.hood==='tri')this.gable(a,y+h+fr+.1,w+fr*2+.4,.55,b,d+.16,fc);else if(o.hood)this.plate(a,y+h+fr+.12,w+fr*2+.3,.18,d+.18,fc,null,b)}
  gable(a,y,w,h,b,d,cl,m,rc){const x=a-w/2,X=a+w/2,D=b+d,Y=y+h;if(m)this.g(m).tri(this.p(x,y,D),this.p(X,y,D),this.p(a,Y,D),cl);else this.tri([x,y,D],[X,y,D],[a,Y,D],cl);this.quad([X,y,D],[X,y,b],[a,Y,b],[a,Y,D],rc??cl);this.quad([x,y,b],[x,y,D],[a,Y,D],[a,Y,b],rc??cl);this.quad([x,y,b],[X,y,b],[X,y,D],[x,y,D],cl)}
  /** Фронтон с карнизами по скатам */
  pediment(a,y,w,h,d,cl,tr,m){this.gable(a,y,w,h,0,d-.25,cl,m,tr);const n=.34;this.plate(a,y-n,w+.7,n,d,tr);for(const s of[-1,1]){const A=[a+s*(w/2+.35),y,d],B=[a,y+h+.2,d],q=(P,o)=>[P[0],P[1]+o,P[2]];if(s>0)this.quad(A,q(A,n),q(B,n),B,tr);else this.quad(q(A,n),A,B,q(B,n),tr);const A2=[A[0],A[1]+n,0],B2=[B[0],B[1]+n,0];s>0?this.quad(q(A,n),A2,B2,q(B,n),tr):this.quad(A2,q(A,n),q(B,n),B2,tr)}}
  ring(a,y,r0,r1,b,d,cl,n=12,t0=0,t1=Math.PI){const D=b+d,P=(R,t,z)=>[a+Math.cos(t)*R,y+Math.sin(t)*R,z];for(let i=0;i<n;i++){const t=t0+(t1-t0)*i/n,u=t0+(t1-t0)*(i+1)/n;this.quad(P(r0,t,D),P(r1,t,D),P(r1,u,D),P(r0,u,D),cl);this.quad(P(r1,t,D),P(r1,t,b),P(r1,u,b),P(r1,u,D),cl);if(r0>.05)this.quad(P(r0,t,b),P(r0,t,D),P(r0,u,D),P(r0,u,b),cl)}}
  disc(a,y,R,b,cl,n=20,m){for(let i=0;i<n;i++){const t=i/n*6.28319,u=(i+1)/n*6.28319;this.tri([a,y,b],[a+Math.cos(t)*R,y+Math.sin(t)*R,b],[a+Math.cos(u)*R,y+Math.sin(u)*R,b],cl,m)}}
  /** Тело вращения; smooth — сглаженные нормали */
  rev(a,y,b,prof,seg,cl,o={}){const G=this.g(o.m),rot=o.rot||0,cc=col(cl),n=prof.length,N=[];for(let j=0;j<n-1;j++){const dy=prof[j+1][1]-prof[j][1],dr=prof[j+1][0]-prof[j][0],l=Math.hypot(dy,dr)||1;N.push([dy/l,-dr/l])}
    for(let j=0;j<n-1;j++){let A=N[j],B=N[j];if(o.smooth){const av=(p,q)=>{const x=p[0]+q[0],z=p[1]+q[1],l=Math.hypot(x,z)||1;return[x/l,z/l]};if(j&&N[j-1][0]*A[0]+N[j-1][1]*A[1]>.55)A=av(A,N[j-1]);if(j<n-2&&N[j+1][0]*B[0]+N[j+1][1]*B[1]>.55)B=av(B,N[j+1])}
      for(let i=0;i<seg;i++){const t=rot+i/seg*6.28319,u=rot+(i+1)/seg*6.28319,m=(t+u)/2,V=(k,q,nn)=>{const p=this.p(a+Math.sin(q)*prof[k][0],y+prof[k][1],b+Math.cos(q)*prof[k][0]),w=o.smooth?q:m,na=Math.sin(w)*nn[0],nb=Math.cos(w)*nn[0];return G.v(...p,na*this.c+nb*this.s,nn[1],-na*this.s+nb*this.c,q*2,prof[k][1]*.5,cc)};const k0=V(j,t,A),k1=V(j,u,A),k2=V(j+1,u,B),k3=V(j+1,t,B);if(prof[j][0]>.001)G.i.push(k0,k1,k2);if(prof[j+1][0]>.001)G.i.push(k0,k2,k3)}}}
  column(a,b,y,h,R,cl){this.box(a,y,b,R*2.5,.35,R*2.5,cl);this.rev(a,y+.35,b,[[R*1.1,0],[R,.2],[R*.84,h-1],[R*.9,h-.85],[R*1.25,h-.5]],12,cl,{smooth:1});this.box(a,y+h-.2,b,R*2.7,.2,R*2.7,cl)}
  cross(a,y,b,s){for(const[u,v,w,h]of[[0,0,.13,2],[0,1.25,1,.13],[0,1.6,.5,.11],[0,.62,.6,.11]])this.box(a+u,y+v*s,b,w*s,h*s,.11*s,0xe9bd4e,{m:'gold'})}
  onion(a,y,b,R,cl,m){this.rev(a,y,b,[[R*.5,0],[R*.86,R*.3],[R,R*.75],[R*.88,R*1.2],[R*.5,R*1.65],[R*.18,R*2.05],[.02,R*2.6]],14,cl,{smooth:1,m});return y+R*2.45}
  dome(a,y,b,R,h,cl,m='dome',seg=24,top=0){const P=[];for(let i=0;i<=7;i++){const t=i/7*Math.PI/2;P.push([Math.max(top,Math.cos(t)*R),Math.sin(t)*h])}P[7][0]=Math.max(top,.001);this.rev(a,y,b,P,seg,cl,{smooth:1,m})}
  /** Прямоугольный объём; возвращает грани [перед, право, зад, лево] */
  block(a,b,w,d,y,h,cl,m){const F=[[a-w/2,b+d/2,0,w],[a+w/2,b+d/2,Math.PI/2,d],[a+w/2,b-d/2,Math.PI,w],[a-w/2,b-d/2,-Math.PI/2,d]].map(([u,v,q,L])=>{const k=this.sub(u,v,q);k.wall(0,L,y,y+h,0,cl,m);return{k,L}});return F}
  rect(a,b,w,d){return[[a+w/2,b+d/2],[a-w/2,b+d/2],[a-w/2,b-d/2],[a+w/2,b-d/2]].map(([u,v])=>{const q=this.p(u,0,v);return[q[0],q[2]]})}
  /** Крыша над многоугольником: свес, скаты, снежный верх */
  roof(P,y,o={}){const G=this.g('plain'),ov=o.over??.45,cl=o.col??0x6d6f72,O=off(P,ov);let mn=1e9;const c=[0,0];for(const p of P){c[0]+=p[0]/P.length;c[1]+=p[1]/P.length}for(let i=0;i<P.length;i++)mn=Math.min(mn,...[edge(P,i)].map(e=>{let m=0;for(const p of P)m=Math.max(m,-((p[0]-e.a[0])*e.nx+(p[1]-e.a[1])*e.nz));return m}));
    const d=insetMax(O,o.inset??mn/2+ov-.02),h=o.rise??Math.min(d*.42,4),I=off(O,-d),fa=o.fascia??.28;for(let i=0;i<P.length;i++){const j=(i+1)%P.length,q=(A,Y)=>[A[0],Y,A[1]];G.quad(q(O[j],y-fa),q(O[i],y-fa),q(O[i],y),q(O[j],y),cl);G.quad(q(O[j],y),q(O[i],y),q(I[i],y+h),q(I[j],y+h),cl);if(ov>.1)G.quad(q(O[i],y-fa),q(O[j],y-fa),q(P[j],y-fa),q(P[i],y-fa),0xd9d6cf)}
    this.g('roof').poly(I,y+h,0xeef3f8);return{h,d,c}}
  text(s,a,y,b,w,h,bg,fg,em=1){const t=typeof s==='string'?sign(s,bg,fg):s,m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.25*em,transparent:!bg,alphaTest:bg?0:.35,side:T.DoubleSide})),q=this.p(a,y,b);m.position.set(q[0],y+this.C.Y(q[0],q[2]),q[2]);m.rotation.y=this.ry;this.C.chunk(q[0],q[2]).g.add(m)}
}
/** Грань здания bi, смотрящая в сторону dir */
export function face(C,bi,dir){const b=C.model.buildings[bi];let best=null;for(let i=0;i<b.footprint.length;i++){const e=edge(b.footprint,i),q=e.nx*dir[0]+e.nz*dir[1];if(q>.75&&(!best||e.L*q>best.s))best={s:e.L*q,e}}const e=best.e;return{k:new K(C,e.c[0],e.c[1],Math.atan2(e.nx,e.nz),b.center),L:e.L}}
/** Грань, ближайшая к проезжей улице */
export function streetFace(C,bi,min=10){const b=C.model.buildings[bi];let best=null;for(let i=0;i<b.footprint.length;i++){const e=edge(b.footprint,i);if(e.L<min)continue;const q=C.nearestRoad((e.a[0]+e.c[0])/2+e.nx*14,(e.a[1]+e.c[1])/2+e.nz*14,150),s=q?q.d:150;if(!best||s<best.s)best={s,e}}const e=best.e;return{k:new K(C,e.c[0],e.c[1],Math.atan2(e.nx,e.nz),b.center),L:e.L}}
/** Дом по настоящему контуру: стены, ряды окон, пояски, карниз, крыша */
export function house(C,bi,o){const b=C.model.buildings[bi],P=o.P||b.footprint,H=o.h,m=o.m||'stuc',n=P.length,R=new K(C,...b.center,0);
  for(let i=0;i<n;i++){const e=edge(P,i),L=e.L;if(L<.3)continue;const k=new K(C,e.c[0],e.c[1],Math.atan2(e.nx,e.nz),b.center);
    const cw=o.corner&&L>3?o.corner[0]:0;if(o.low){k.wall(0,L,0,o.low[0],0,o.low[1],o.low[2]||m);k.wall(0,L,o.low[0],H,0,o.col,m)}else k.wall(0,L,o.y0||0,H,0,o.col,m);
    if(!o.y0){const u=k.p(0,0,0),v=k.p(L,0,0);C.ao(...b.center,[u[0],u[2]],[v[0],v[2]],k.s,k.c)}
    if(o.base)k.plate(L/2,0,L+.2,o.base[0],.1,o.base[1],o.base[2]);for(const[y,h,d,c]of o.bands||[])k.plate(L/2,y,L+d*2,h,d,c);if(o.corn)k.plate(L/2,H-o.corn[0],L+o.corn[1]*2,o.corn[0],o.corn[1],o.corn[2]);
    if(cw)for(const a of[cw/2,L-cw/2])k.plate(a,o.corner[3]||0,cw,H-(o.corner[3]||0),o.corner[2]||.12,o.corner[1]);
    if(o.dent&&L>2)for(let a=.5;a<L;a+=1)k.plate(a,H-(o.corn?.[0]||0)-.35,.42,.35,.22,o.dent);
    if(L>2.2&&!(o.skip&&o.skip(e,i)))for(const f of o.floors||[]){const st=f.step||o.step||3.2,mg=cw||.5,nb=Math.max(1,Math.round((L-mg*2)/st)),sp=(L-mg*2)/nb;for(let q=0;q<nb;q++){const a=mg+sp*(q+.5);if(o.pass&&o.pass(a,L,e,f))continue;k.win(a,f.y,Math.min(f.w,sp*.8),f.h,f.t,f)}if(o.pil&&f===o.floors[0])for(let q=1;q<nb;q+=o.pil[5]||1)k.plate(mg+sp*q,o.pil[3]||0,o.pil[0],(o.pil[4]||H)-(o.pil[3]||0),o.pil[1],o.pil[2])}
    o.face&&o.face(k,L,e,i)}
  const f=o.flat?null:R.roof(P,H,o.roof);if(o.flat)C.geo(...b.center,'roof').poly(P,H-.02,0xeef3f8);
  if(o.chim){const q=rng(bi);for(let i=0;i<o.chim;i++){const t=(i+.5)/o.chim,e=edge(P,o.chimEdge??longest(P)),x=e.a[0]+(e.c[0]-e.a[0])*t-e.nx*(3+q()),z=e.a[1]+(e.c[1]-e.a[1])*t-e.nz*(3+q());C.geo(...b.center,'plain').box(x,H,z,.8,2.6,.6,o.chimCol||0x9a4a38,Math.atan2(e.nx,e.nz))}}return R}
export const longest=P=>{let j=0,l=0;for(let i=0;i<P.length;i++){const e=edge(P,i);if(e.L>l){l=e.L;j=i}}return j};
/** Ограда по точкам: столбы, цоколь, решётка. Не ставится на дорогах и в стенах */
export function fence(C,pts,o={}){return C.lift(null,()=>fence0(C,pts,o))}
function fence0(C,pts,o){const h=o.h||2,st=o.step||3.2;for(let i=0;i<pts.length-1;i++){const[a,b]=[pts[i],pts[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/st)),dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n,l=L/n;for(let k=0;k<n;k++){const x=a[0]+dx*k,z=a[1]+dz*k,X=x+dx,Z=z+dz,mx=(x+X)/2,mz=(z+Z)/2,q=C.nearestRoad(mx,mz,40);let bad=q&&q.d<q.e.w/2+2.4;for(const[u,v]of[[x,z],[mx,mz],[X,Z]])if(C.terrain(u,v)<-.05||C.collide({x:u,z:v,y:0},.4))bad=true;if(bad)continue;
    const G=C.geo(mx,mz,'plain'),ry=Math.atan2(-dz,dx);for(const[u,v]of[[x,z],[X,Z]]){G.box(u,0,v,o.pw||.55,h+.15,o.pw||.55,o.col||0xf2f0ea,ry);G.box(u,h+.15,v,(o.pw||.55)+.16,.14,(o.pw||.55)+.16,o.cap||0xe6e2d8,ry)}
    if(o.solid)G.box(mx,.1,mz,l,h*.86,.09,o.solid,ry);else{G.box(mx,0,mz,l,.4,.3,o.base||0xcfcac0,ry);G.box(mx,h-.25,mz,l,.07,.07,o.bar||0x23282c,ry);G.box(mx,.55,mz,l,.07,.07,o.bar||0x23282c,ry);for(let s=.3;s<l;s+=.45)G.box(x+dx*s/l,.4,z+dz*s/l,.05,h-.5,.05,o.bar||0x23282c,ry)}
    C.pendWalls.push([x,z,X,Z,h])}}}
