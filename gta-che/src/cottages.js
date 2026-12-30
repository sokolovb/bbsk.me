import {K,edge,off,house,fence} from './kit.js';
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

const FAC=[
  {m:'brick',col:0xa85a42,trim:0xf0e6d8},
  {m:'brick',col:0xb56a4a,trim:0xf4efe6},
  {m:'brick',col:0x8d4e3a,trim:0xefe4d4},
  {m:'stuc',col:0xe6d3b0,trim:0xf7f2e8},
  {m:'stuc',col:0xd7c2a2,trim:0xf4efe6},
  {m:'stuc',col:0xc5d2c0,trim:0xf4f1ea},
  {m:'stuc',col:0xe4ddd2,trim:0xffffff},
  {m:'stuc',col:0xd9c7b4,trim:0xf6f0e6},
  {m:'plank',col:0xc4a070,trim:0xf3ead8},
  {m:'plank',col:0x8aafc0,trim:0xf2f6f8},
  {m:'plank',col:0xb7c4a4,trim:0xf4f1e6},
  {m:'plank',col:0xd0b48a,trim:0xf7f1e4}
];
const ROOF=[0x6a3830,0x3e4c46,0x4a5560,0x7a4034,0x3c4e3a,0x5a4638,0x6a3030,0x3a4550,0x5c3a32];
const DOOR=[0x5a3828,0x3e4a40,0x6a4030,0x2f3c48,0x704830];

function roadFace(C,b){
  let best=null;
  for(let i=0;i<b.P.length;i++){
    const e=edge(b.P,i);if(e.L<3.4)continue;
    const q=C.nearestRoad(e.c[0]+e.nx*7,e.c[1]+e.nz*7,48),s=q?q.d:48;
    if(!best||s<best.s)best={s,e,i};
  }
  return best;
}

function porch(C,b,face,trim,door){
  if(!face||face.e.L<4.6)return;
  const e=face.e,k=new K(C,e.c[0],e.c[1],Math.atan2(e.nx,e.nz),b.c),c=e.L/2;
  k.box(c,0,1.15,2.6,.28,1.7,0xb7b1a6);
  k.box(c,.28,.85,2.2,.16,1.15,0xc4beb2);
  k.win(c,.5,1.15,2.25,'door',{fr:.16,tint:door,lit:0});
  for(const s of[-1,1])k.box(c+s*1.05,.28,1.85,.12,2.35,.12,trim);
  k.box(c,2.6,1.15,2.7,.12,1.9,trim);
  k.quad([c-1.45,2.72,2.15],[c+1.45,2.72,2.15],[c+1.45,3.15,.15],[c-1.45,3.15,.15],0x5a463c);
  k.quad([c-1.45,2.78,2.2],[c+1.45,2.78,2.2],[c+1.45,3.22,.2],[c-1.45,3.22,.2],0xeef3f8);
}

function plot(C,b,face){
  const P=b.P;if(P.length<3)return;
  let ring;
  try{ring=off(P,2.6)}catch{return}
  const pts=ring.map(p=>[p[0],p[1]]);
  pts.push(pts[0].slice());
  const skip=face?face.i:-1;
  const kept=[];
  for(let i=0;i<pts.length-1;i++){
    if(i===skip){if(kept.length>1)fence(C,kept,{h:1.35,step:2.4,col:0x6a5848,cap:0x5a4a3c,pw:.16,base:0x8a8074,bar:0x3a332c});kept.length=0;continue}
    if(!kept.length)kept.push(pts[i]);
    kept.push(pts[i+1]);
  }
  if(kept.length>1)fence(C,kept,{h:1.35,step:2.4,col:0x6a5848,cap:0x5a4a3c,pw:.16,base:0x8a8074,bar:0x3a332c});
}

function one(C,bi){
  const b=C.d.bld[bi];if(!b||!b.P||b.P.length<3)return;
  const q=rng(bi*17+3),f=FAC[q()*FAC.length|0],roof=ROOF[q()*ROOF.length|0],door=DOOR[q()*DOOR.length|0];
  const H=6.35,face=roadFace(C,b);
  C.lift(b.L,()=>{
    house(C,bi,{h:H,m:f.m,col:f.col,base:[.42,0x8a847a],corn:[.22,.18,f.trim],step:2.7,
      floors:[{y:1.05,w:1.05,h:1.55,t:'rect',fr:.14,fc:f.trim,sill:1},{y:3.55,w:1.05,h:1.5,t:'rect',fr:.14,fc:f.trim,sill:1}],
      roof:{rise:2.15+q()*.45,col:roof,over:.48,inset:3.4},
      pass:(a,L,e,fl)=>!!(face&&fl.y<2&&Math.abs(e.nx-face.e.nx)+Math.abs(e.nz-face.e.nz)<.08&&Math.abs(a-L/2)<1.35)});
    porch(C,b,face,f.trim,door);
    const e=edge(b.P,0),x=b.c[0]-e.nx*1.4,z=b.c[1]-e.nz*1.4;
    C.geo(...b.c,'plain').box(x,H+.15,z,.55,1.55,.55,0x8a4a38,Math.atan2(e.nx,e.nz));
  });
  plot(C,b,face);
}

export function buildCottages(C){
  for(const bi of cottage){
    try{one(C,bi)}catch(err){console.error('коттедж',bi,err)}
  }
}
