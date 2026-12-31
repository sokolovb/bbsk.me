import * as T from 'three';
import {Geo,lerp,mul} from './geo.js';
import {E} from './relief.js';
import {sign,glow} from './textures.js';
import {own,buildSights} from './buildings.js';
import {buildLadya} from './ladya.js';
import {buildRechVokzal} from './rechvokzal.js';
/** Ориентированный прямоугольник здания: центр, угол, длина, ширина */
function obb(P){let bi=0,bl=0;P.forEach((a,i)=>{const b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>bl){bl=l;bi=i}});const a=P[bi],b=P[(bi+1)%P.length],ux=(b[0]-a[0])/bl,uz=(b[1]-a[1])/bl;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of P){const u=p[0]*ux+p[1]*uz,v=-p[0]*uz+p[1]*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const u=(u0+u1)/2,v=(v0+v1)/2;return{x:u*ux-v*uz,z:u*uz+v*ux,ang:Math.atan2(ux,uz),L:u1-u0,W:v1-v0,ux,uz}}
const onion=(r)=>[[r*.72,0],[r,r*.5],[r*.92,r*.95],[r*.5,r*1.5],[r*.14,r*2],[.02,r*2.5]];
function church(G,P,wall,dome,five=true){const o=obb(P);if(Math.abs(o.ux)<Math.abs(o.uz)&&o.L<o.W*1.25){}const{ux,uz,ang}=o,L=Math.max(o.L,9),W=Math.max(o.W,7),at=(u,v)=>[o.x+ux*u-uz*v,o.z+uz*u+ux*v],k=Math.min(1.5,Math.max(.6,W/15));
  const bl=L*.5,bw=Math.min(W*.86,bl*1.1),h=11*k;const B=(u,v,y,w,hh,d,c,t=1)=>{const[x,z]=at(u,v);G.box(x,y,z,w,hh,d,c,ang,t,t)};
  B(L*.1,0,0,bw,h,bl,wall);B(L*.1,0,h,bw+.8,.5,bl+.8,0xffffff);B(L*.1,0,h+.5,bw+.4,1.8*k,bl+.4,0x4f6b5c,.45);B(L*.42,0,0,bw*.7,h*.6,L*.16,wall);B(-L*.24,0,0,bw*.8,h*.55,L*.24,wall);B(-L*.24,0,h*.55,bw*.85,1.4,L*.25,0x4f6b5c,.4);
  for(const s of[-1,1])for(let i=0;i<3;i++)for(const y of[.18,.56]){B(L*.1+(i-1)*bl*.3,s*(bw/2+.03),h*y,.12,h*.24,bl*.1,0x25323c);B(L*.1+(i-1)*bl*.3,s*(bw/2+.0),h*y-.2,.1,h*.24+.4,bl*.1+.5,0xffffff)}
  const D=(u,v,r,y,dh)=>{const[x,z]=at(u,v);G.lathe(x,y,z,[[r*.72,0],[r*.72,dh]],10,wall);G.lathe(x,y+dh,z,onion(r),12,dome);const t=y+dh+r*2.4;G.box(x,t,z,.14,2*k,.14,0xe8c050);G.box(x,t+1.1*k,z,1.1*k,.14,.14,0xe8c050,ang);G.box(x,t+.6*k,z,.6*k,.12,.12,0xe8c050,ang)};
  D(L*.1,0,2.1*k,h+1.6*k,3.6*k);if(five)for(const a of[-1,1])for(const b of[-1,1])D(L*.1+a*bl*.3,b*bw*.3,1.25*k,h+.9*k,2.6*k);
  const tw=Math.min(6*k,W*.5),u=-L*.42;B(u,0,0,tw,9*k,tw,wall);B(u,0,9*k,tw+.6,.5,tw+.6,0xffffff);B(u,0,9.4*k,tw*.84,7*k,tw*.84,wall);for(const s of[-1,1]){B(u,s*(tw*.42+.02),11*k,.12,4*k,tw*.36,0x2a3036);B(u+s*(tw*.42+.02),0,11*k,tw*.36,4*k,.12,0x2a3036)}B(u,0,16.4*k,tw*.95,.5,tw*.95,0xffffff);const[tx,tz]=at(u,0);G.lathe(tx,16.9*k,tz,[[tw*.44,0],[tw*.1,6*k]],8,0x4f6b5c);G.lathe(tx,22.6*k,tz,onion(1*k),10,dome);G.box(tx,24.8*k,tz,.12,1.8*k,.12,0xe8c050);G.box(tx,25.8*k,tz,1*k,.12,.12,0xe8c050,ang)}
function figure(G,x,y,z,s,c,ry=0,arm=0){const B=(dx,dy,dz,w,h,d,t=1)=>{const a=Math.cos(ry),b=Math.sin(ry);G.box(x+(dx*a+dz*b)*s,y+dy*s,z+(-dx*b+dz*a)*s,w*s,h*s,d*s,c,ry,t,t)};B(-.13,0,0,.2,.9,.26);B(.13,0,.05,.2,.9,.26);B(0,.75,0,.62,.75,.36,1.05);B(0,1.52,0,.24,.3,.26,.9);B(-.4,.85,.03,.16,.62,.2);if(arm){const a=Math.cos(ry),b=Math.sin(ry);G.beam([x+(.36*a)*s,y+1.4*s,z-(.36*b)*s],[x+(.5*a+.75*b)*s,y+(1.4+arm)*s,z+(-.5*b+.75*a)*s],.15*s,c)}else B(.4,.85,.03,.16,.62,.2)}
const ABS=()=>0;
export function buildLandmarks(C){const d=C.d,g=(x,z)=>C.geo(x,z,'plain'),poi=d.poi;C.signs=[];
  const put=(text,x,y,z,ry,w,h,bg,fg,em=1)=>{const t=sign(text,bg,fg),m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.25*em,transparent:!bg,alphaTest:bg?0:.35,side:T.DoubleSide}));m.position.set(x,y+C.Y(x,z),z);m.rotation.y=ry;C.chunk(x,z).g.add(m)};
  // узнаваемые здания по фотографиям, затем остальные храмы
  buildSights(C);C.model.buildings.forEach((b,i)=>{if(!b.flags||b.removed||own.has(i))return;const o=obb(b.footprint);if(o.L<6)return;C.lift(b.level,()=>church(g(...b.center),b.footprint,[0xf6f3ea,0xe9c9b0,0xdfe6ea][i%3],0xd8ab3c,o.L>16))});
  // свободная точка рядом с координатой
  const free=(x,z)=>{for(let r=0;r<60;r+=4)for(let a=0;a<6.28;a+=.7){const o={x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,y:0},q=C.nearestRoad(o.x,o.z,60);if(!C.collide(o,4)&&(!q||q.d>q.e.w/2+4)&&C.terrain(o.x,o.z)===0)return[o.x,o.z]}return[x,z]};
  const mon=(name,s,c,arm)=>{const p=free(...poi[name]);poi[name]=[Math.round(p[0]),Math.round(p[1])];const[x,z]=p,G=g(x,z);G.box(x,0,z,6,.3,6,0x8d8a86);G.box(x,.3,z,2.6,.5,2.6,0x6e5a55);G.box(x,.8,z,1.7,2.6,1.7,0x7c6660,0,.86,.86);figure(G,x,3.4,z,s,c,.6,arm);const w=1.3;for(const[a,b,e,f]of[[x-w,z-w,x+w,z-w],[x+w,z-w,x+w,z+w],[x+w,z+w,x-w,z+w],[x-w,z+w,x-w,z-w]])C.addWall(a,b,e,f,4)};
  mon('Памятник Верещагину',2.1,0x4e5a4c);mon('Памятник «Металлург»',2.6,0x9aa3a6,.7);
  // Парк Победы: танк на постаменте
  {const[x,z]=free(...poi['Парк Победы']),G=g(x,z),c=0x55643f;poi['Парк Победы']=[x|0,z|0];G.box(x,0,z,6,1.6,9,0x8f8a84,0,.9,.9);for(const s of[-1,1]){G.box(x+s*1.4,1.6,z,.7,.9,6.4,0x30332c,0,1,.86);for(let i=0;i<5;i++)G.box(x+s*1.78,1.75,z-2.4+i*1.2,.1,.6,.8,0x4a4f42)}G.box(x,2.2,z,2.7,.8,6,c,0,.86,.84);G.box(x,3,z-.3,2,.8,2.4,c,0,.75,.75);G.beam([x,3.4,z+.6],[x,3.9,z+5],.22,c);figure(G,x+9,0,z,0.01,c);G.box(x+11,0,z,1.4,17,1.4,0xb8b2a8,0,.35,.35);G.lathe(x+11,17,z,[[.01,0],[.7,.6],[.01,1.3]],5,0xe8c050);for(const[a,b,e,f]of[[x-3,z-4.5,x+3,z-4.5],[x+3,z-4.5,x+3,z+4.5],[x+3,z+4.5,x-3,z+4.5],[x-3,z+4.5,x-3,z-4.5]])C.addWall(a,b,e,f,5)}
  // стела на Соборной горке
  {const[x,z]=free(poi['Соборная горка'][0]+6,poi['Соборная горка'][1]+22),l=E(x,z);C.lift(()=>l,()=>{const G=g(x,z);G.box(x,-2,z,16,2.5,2,0x8d8a86);put('ЧЕРЕПОВЕЦ',x,1.9,z+.62,0,14,1.75,'#27333b','#ffb14a',1.5);G.box(x,.5,z,14.3,2.7,1.1,0x39464e)});C.addWall(x-7,z,x+7,z,3)}
  // травяная ладья в середине кольца Архангельская — Краснодонцев
  buildLadya(C);
  // плавучий речной вокзал у Соборной горки
  buildRechVokzal(C);
  // мост: вантовый пилон Октябрьского моста
  {const w=C.ways.filter(w=>w.bridge&&w.class===0&&w.vertexIds.length>10&&C.vh(w.vertexIds[w.vertexIds.length>>1])>=11.9&&Math.abs(C.vx(w.vertexIds[w.vertexIds.length>>1])-poi['Октябрьский мост'][0])<200);if(w.length){const ends=w.map(q=>{let a=q.vertexIds[0],b=q.vertexIds[q.vertexIds.length-1];if(C.vz(a)>C.vz(b))[a,b]=[b,a];return[C.vx(a),C.vz(a),C.vx(b),C.vz(b)]}),A=[0,1].map(i=>ends.reduce((s,e)=>s+e[i],0)/w.length),B=[2,3].map(i=>ends.reduce((s,e)=>s+e[i],0)/w.length),L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L,nx=-uz,nz=ux,ang=Math.atan2(ux,uz),G=C.lift(ABS,()=>C.geo(A[0],A[1],'far'));
    const t=L*.36,at=(s,v,y)=>[A[0]+ux*s+nx*v,y,A[1]+uz*s+nz*v],dk=s=>{const p=at(s,0,0);let b=1e9,h=12;for(const q of w)for(const v of q.vertexIds){const d=Math.hypot(C.vx(v)-p[0],C.vz(v)-p[2]);if(d<b){b=d;h=C.vh(v)+E(C.vx(v),C.vz(v))}}return h},H=dk(t),top=H+62;let hw=0;for(const q of w)hw=Math.max(hw,q.width/2+Math.hypot(ends[0][0]-A[0],ends[0][1]-A[1]));hw+=3;
    for(const s of[-1,1]){G.beam(at(t,s*(hw+2.5),-9),at(t,s*(hw+.6),H),4.2,0xd2d0ca);for(let q=0;q<9;q++){const y=v=>at(t,s*lerp(hw+.6,4.2,v/9),lerp(H,top,v/9));G.beam(y(q),y(q+1),3,q===2||q===5||q===8?0xb8483a:0xdfddd6)}const p=at(t,s*(hw+2),0);C.addCyl(p[0],p[2],2.4)}
    for(const y of[H-2.6,H+34,top-6])G.beam(at(t,-(y<H?hw+1:lerp(hw,4.2,(y-H)/(top-H))),y),at(t,(y<H?hw+1:lerp(hw,4.2,(y-H)/(top-H))),y),2.2,0xcfccc4);G.box(...at(t,0,top),10,2,4,0xd8553c,ang);
    for(const s of[-1,1])for(let i=1;i<=9;i++)for(const q of[-1,1]){const reach=q>0?L*.36:L*.3;G.beam(at(t+q*reach*i/9,s*hw,dk(t+q*reach*i/9)+.4),at(t,s*lerp(5.5,4.2,i/9),H+38+i*2.5),.24,0xe9e7e0)}
    poi['Октябрьский мост']=[Math.round(at(t,0,0)[0]),Math.round(at(t,0,0)[2])];C.bridge={A,B,t,L}}}
  // трубы комбината
  C.stacks=[];d.chim.forEach(([x,z,h],i)=>{const G=C.geo(x,z,'far'),r=h/22,n=8,pr=[];for(let k=0;k<=n;k++)pr.push([lerp(r,r*.5,k/n),h*k/n]);G.lathe(x,0,z,pr,12,j=>j>=n-4?(j%2?0xe9e4da:0xc6452f):i%3?0x9a8f86:0xa9694f);C.addCyl(x,z,r+.2);C.stacks.push([x,h+E(x,z),z])});
  // доменная печь: силуэт, хорошо видимый из центра
  const big=d.chim.filter(c=>c[1]<-1400&&c[0]>-3300).slice(8,10);for(const[cx,cz]of big){const x=cx+22,z=cz+14,G=C.geo(x,z,'far');G.lathe(x,0,z,[[9,0],[9,10],[11,16],[8,40],[5,46],[5,52]],12,[mul(0x7a4a38,1),mul(0x6a5a52,1),mul(0x8a5a42,1),mul(0x5a5552,1)]);for(const[a,b]of[[-13,-13],[13,-13],[13,13],[-13,13]])G.beam([x+a,0,z+b],[x+a*.6,62,z+b*.6],1.3,0x5c6a70);for(const y of[18,32,46,60])G.box(x,y,z,24-y*.12,.7,24-y*.12,0x4c585e);G.beam([x-60,0,z],[x-3,60,z],4,0x6d7a80);for(let k=0;k<3;k++)G.lathe(x+18+k*11,0,z+16,[[4.4,0],[4.4,34],[3,38],[.02,40]],10,0x8d8f90);C.addCyl(x,z,11)}
  // проходная
  {const p=poi['Центральная проходная «Северстали»'];put('ЦЕНТРАЛЬНАЯ ПРОХОДНАЯ',p[0],12.5,p[1]+14,0,30,3.75,'#1d2a33','#ffa030',1.6)}
  // дым
  const tx=glow('225,222,218');C.smoke=new T.Group();for(const[x,h,z]of C.stacks)for(let k=0;k<4;k++){const s=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false,fog:false,opacity:.3}));s.userData={x,h,z,t:k/4};C.smoke.add(s)}C.scene.add(C.smoke)}
export function updateSmoke(C,dt,tint){for(const s of C.smoke.children){const u=s.userData;u.t=(u.t+dt*.07)%1;const t=u.t;s.position.set(u.x+t*70,u.h+t*55,u.z+t*26);s.scale.setScalar(9+t*52);s.material.opacity=.38*Math.min(1,t*8)*(1-t);s.material.color.copy(tint)}}
