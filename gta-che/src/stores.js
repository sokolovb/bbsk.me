import * as T from 'three';
import {E} from './relief.js';
import {sign,glow} from './textures.js';
/** Десять точек «Северный Градус» по районам карты */
export const STORE_SEEDS=[
  {d:'Центр',x:560,z:-300},
  {d:'Центр',x:520,z:40},
  {d:'Индустриальный',x:-980,z:160},
  {d:'Индустриальный',x:-1680,z:-720},
  {d:'Индустриальный',x:-2280,z:-1480},
  {d:'Заречье',x:1680,z:-420},
  {d:'Заречье',x:3480,z:-400},
  {d:'Заречье',x:3960,z:-1080},
  {d:'Зашекснинский',x:310,z:2360},
  {d:'Зашекснинский',x:-40,z:3460}
];
const pip=(x,z,P)=>{let k=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])k=!k;return k};
function free(G,x,z,r=.7){
  const C=G.city;if(C.terrain(x,z)<0||G.inside(x,z))return false;
  const o={x,z,y:0};if(C.collide(o,r))return false;
  const n=C.nearestRoad(x,z,22);if(n&&n.d<n.e.w/2+.55)return false;
  return true;
}
function pickSpot(G,seed,taken){
  const C=G.city;let best=null,bd=1e9;
  for(const b of C.d.bld){
    if(!b.P||Math.hypot(b.c[0]-seed.x,b.c[1]-seed.z)>280)continue;
    const P=b.P;
    for(let i=0;i<P.length;i++){
      const a=P[i],c=P[(i+1)%P.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<7.5)continue;
      const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;let nx=(c[1]-a[1])/L,nz=-(c[0]-a[0])/L;
      if(pip(mx+nx*.7,mz+nz*.7,P)){nx=-nx;nz=-nz}
      const road=C.nearestRoad(mx+nx*11,mz+nz*11,40);if(!road||road.e.c>2)continue;
      for(const dist of[2.3,3.1,4,5.2]){
        const x=mx+nx*dist,z=mz+nz*dist;if(!free(G,x,z,.75))continue;
        const nr=C.nearestRoad(x,z,24);if(!nr||nr.d>nr.e.w/2+7.5)continue;
        if(taken.some(s=>Math.hypot(s.x-x,s.z-z)<90))continue;
        const d=Math.hypot(x-seed.x,z-seed.z);if(d<bd){bd=d;best={x,z,nx,nz,mx,mz,ry:Math.atan2(nx,nz),d:seed.d}}
      }
    }
  }
  if(best)return best;
  for(let r=8;r<160;r+=6)for(let a=0;a<6.28;a+=.4){
    const x=seed.x+Math.sin(a)*r,z=seed.z+Math.cos(a)*r;if(!free(G,x,z,.8))continue;
    const nr=C.nearestRoad(x,z,28);if(!nr||nr.e.c>2||nr.d<nr.e.w/2+.6||nr.d>nr.e.w/2+8)continue;
    if(taken.some(s=>Math.hypot(s.x-x,s.z-z)<90))continue;
    const h=Math.atan2(C.vx(nr.e.b)-C.vx(nr.e.a),C.vz(nr.e.b)-C.vz(nr.e.a));
    return{x,z,nx:Math.sin(h+Math.PI/2),nz:Math.cos(h+Math.PI/2),mx:x,mz:z,ry:h+Math.PI/2,d:seed.d};
  }
  return null;
}
export function buildStores(G){
  const C=G.city,list=[],signT=sign('СЕВЕРНЫЙ ГРАДУС','#173044','#eaf6ff'),subT=sign('СОХРАНЕНИЕ','#0f1c26','#9ad7ff');
  const signM=new T.MeshLambertMaterial({map:signT,emissiveMap:signT,emissive:0xffffff,emissiveIntensity:.55,side:T.DoubleSide});
  const subM=new T.MeshLambertMaterial({map:subT,emissiveMap:subT,emissive:0xffffff,emissiveIntensity:.4,side:T.DoubleSide});
  const bodyM=new T.MeshLambertMaterial({color:0x1b3344}),trimM=new T.MeshLambertMaterial({color:0xd7e6ef}),glassM=new T.MeshLambertMaterial({color:0x8fb4c8,transparent:true,opacity:.55});
  const glowM=new T.SpriteMaterial({map:glow('150,220,255'),transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending});
  const ringM=new T.MeshBasicMaterial({color:0x9ad7ff,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide});
  STORE_SEEDS.forEach((seed,i)=>{
    const s=pickSpot(G,seed,list);if(!s){console.warn('нет места для магазина',seed);return}
    const g=new T.Group,gy=E(s.x,s.z),face=s.ry;
    const body=new T.Mesh(new T.BoxGeometry(5.2,3.05,.28),bodyM);body.position.set(s.mx+s.nx*.22,1.52,s.mz+s.nz*.22);body.rotation.y=face;body.castShadow=true;
    const glass=new T.Mesh(new T.BoxGeometry(2.15,1.55,.06),glassM);glass.position.set(s.mx+s.nx*.4,1.32,s.mz+s.nz*.4);glass.rotation.y=face;
    const door=new T.Mesh(new T.BoxGeometry(.95,2.05,.08),trimM);door.position.set(s.mx+s.nx*.42+Math.cos(face)*1.65,1.08,s.mz+s.nz*.42-Math.sin(face)*1.65);door.rotation.y=face;
    const fascia=new T.Mesh(new T.PlaneGeometry(4.8,.62),signM);fascia.position.set(s.mx+s.nx*.4,2.92,s.mz+s.nz*.4);fascia.rotation.y=face;
    const plate=new T.Mesh(new T.PlaneGeometry(1.9,.28),subM);plate.position.set(s.mx+s.nx*.42,2.42,s.mz+s.nz*.42);plate.rotation.y=face;
    const awn=new T.Mesh(new T.BoxGeometry(5.1,.07,.9),trimM);awn.position.set(s.mx+s.nx*.7,2.55,s.mz+s.nz*.7);awn.rotation.y=face;
    const mark=new T.Sprite(glowM.clone());mark.scale.setScalar(2.4);mark.position.set(s.x,1.15,s.z);
    const ring=new T.Mesh(new T.RingGeometry(.55,.82,22),ringM);ring.rotation.x=-Math.PI/2;ring.position.set(s.x,.08,s.z);
    g.add(body,glass,door,fascia,plate,awn,mark,ring);g.position.y=gy;G.scene.add(g);
    list.push({i,x:s.x,z:s.z,d:s.d,g,mark,ring,nx:s.nx,nz:s.nz});
  });
  G.stores=list;return list;
}
export function updateStores(G,dt){
  const t=performance.now()/1000;let near=null,nd=2.35;
  for(const s of G.stores||[]){
    const p=.72+.28*Math.sin(t*3+s.i);s.mark.material.opacity=.45+p*.45;s.mark.scale.setScalar(2.1+p*.7);s.ring.material.opacity=.28+p*.4;
    if(!G.player.car&&!G.player.out){const d=Math.hypot(G.player.x-s.x,G.player.z-s.z);if(d<nd){nd=d;near=s}}
  }
  G.nearStore=near;
}
