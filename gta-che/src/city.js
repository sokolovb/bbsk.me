import * as T from 'three';
import {Geo,rng,col,mul,clamp,lerp,angd} from './geo.js';
import * as X from './textures.js';
import {buildLandmarks} from './landmarks.js';
import {own,gone,height} from './buildings.js';
import {cottage} from './cottages.js';
import {decodeArches,indexArches,edgeGaps,inCorridor,nearMouth} from './arches.js';
import {Trees} from './trees.js';
import {Street,signAtlas} from './street.js';
import {E,initRelief,bend,level} from './relief.js';
import {buildTrains} from './trains.js';
const ABS=()=>0;
export const CH=240,WATER=-1.7;
const COLD=new T.Color(0x8fc4ff),WARM=new T.Color(0xffffff);
const EC=16,SC=32,XC=64;
export class City{
  constructor(scene){this.scene=scene;this.mats={};this.night={value:0};this.street=new Street(this);this.detR=130}
  async load(url,prog=()=>{}){
    const d=this.d=await(await fetch(url)).json();const tick=async(p,s)=>{prog(p,s);await new Promise(r=>setTimeout(r,15))};
    try{const A=await(await fetch(url.replace(/city\.json(?:\?.*)?$/,'arches.json'))).json();d.arch=A.a||[]}catch{d.arch=[]}
    [this.x0,this.z0,this.x1,this.z1]=d.b;this.nx=Math.ceil((this.x1-this.x0)/CH);this.nz=Math.ceil((this.z1-this.z0)/CH);
    await tick(.15,'Замораживаем Шексну');this.initTerrain();initRelief(d,this.x0,this.z0,this.nx,this.nz);
    this.V=d.v;this.ways=d.ways;this.names=d.names;this.initGraph();
    this.cur=null;this.chunks=[];for(let i=0;i<this.nx*this.nz;i++){const g=new T.Group();g.matrixAutoUpdate=false;this.scene.add(g);this.chunks.push({g,geos:{},cx:this.x0+(i%this.nx+.5)*CH,cz:this.z0+((i/this.nx|0)+.5)*CH})}
    this.makeMats();
    await tick(.25,'Засыпаем газоны снегом');this.paintGround();this.buildGround();
    await tick(.4,'Кладём асфальт');this.lift(ABS,()=>this.buildRoads());
    await tick(.6,'Возводим пятиэтажки');this.buildBuildings();
    await tick(.75,'Ставим собор и трубы');buildLandmarks(this);
    await tick(.85,'Наряжаем ёлки');this.street.stops();this.street.drifts();this.street.newYear();this.flush();this.tr=new Trees(this);this.tr.build(this.renderer);this.buildLamps();this.street.finish();buildTrains(this);this.paintRoadsOnMap();
    await tick(.97,'Прогреваем мотор')}
  chunk(x,z){return this.chunks[clamp((z-this.z0)/CH|0,0,this.nz-1)*this.nx+clamp((x-this.x0)/CH|0,0,this.nx-1)]}
  geo(x,z,m){const c=this.chunk(x,z),g=c.geos[m]||(c.geos[m]=new Geo),q=g.sg;if(!q.length||q[q.length-1].c!==this.cur)q.push({s:g.p.length,c:this.cur});return g}
  /** Всё, что строится внутри fn, встаёт на уровень L(x,z); null = прямо на землю */
  lift(L,fn){const o=this.cur;this.cur=L;try{return fn()}finally{this.cur=o}}
  Y(x,z){return this.cur?this.cur(x,z):E(x,z)}
  // ---------- рельеф
  initTerrain(){const[w,h,s]=this.d.wg,a=new Uint8Array(w*h),r=this.d.wr;let k=0;for(let i=0;i<r.length;i+=2){a.fill(r[i],k,k+r[i+1]);k+=r[i+1]}this.dw=w;this.dh=h;this.ds=s;this.dep=a}
  terrain(x,z){const fx=(x-this.x0)/this.ds-.5,fz=(z-this.z0)/this.ds-.5,i=Math.floor(fx),j=Math.floor(fz);const D=(i,j)=>i<0||j<0||i>=this.dw||j>=this.dh?0:this.dep[j*this.dw+i];
    const u=fx-i,v=fz-j;return-1.15*lerp(lerp(D(i,j),D(i+1,j),u),lerp(D(i,j+1),D(i+1,j+1),u),v)}
  // ---------- граф дорог
  vx(i){return this.V[i*3]/10}vz(i){return this.V[i*3+1]/10}vh(i){return this.V[i*3+2]/10}
  addEdge(a,b,ha,hb,hw,br,way){const e={ax:a[0],az:a[1],bx:b[0],bz:b[1],ha,hb,hw,br,way,ya:ha+E(...a),yb:hb+E(...b)};const x0=Math.min(a[0],b[0])-hw,x1=Math.max(a[0],b[0])+hw,z0=Math.min(a[1],b[1])-hw,z1=Math.max(a[1],b[1])+hw;
    for(let i=Math.floor(x0/SC);i<=Math.floor(x1/SC);i++)for(let j=Math.floor(z0/SC);j<=Math.floor(z1/SC);j++){const k=i*4096+j;let c=this.spec.get(k);if(!c)this.spec.set(k,c=[]);c.push(e)}}
  initGraph(){this.spec=new Map;this.out=[];this.pout=[];this.dcell=new Map;this.pcell=new Map;const n=this.V.length/3;
    for(let i=0;i<n;i++){this.out.push(null);this.pout.push(null)}
    this.roads=new Map;// все проезжие рёбра для «ближайшей улицы»
    this.ways.forEach((w,wi)=>{const[c,nm,W,one,br,ids]=w;w.w=W/10;for(let i=0;i<ids.length-1;i++){const a=ids[i],b=ids[i+1],A=[this.vx(a),this.vz(a)],B=[this.vx(b),this.vz(b)],L=Math.hypot(A[0]-B[0],A[1]-B[1]);if(L<.05)continue;
        const ha=this.vh(a),hb=this.vh(b),mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;
        if(ha>.05||hb>.05||this.terrain(...A)<-.1||this.terrain(...B)<-.1||this.terrain(mx,mz)<-.1)this.addEdge(A,B,ha,hb,w.w/2+(c<=3?1.6:.3),br||(ha<.4&&hb<.4),wi);
        const put=(m,o,a,b,rev)=>{const e={a,b,L,c,w:w.w,one,wi,nm,rev};(m[a]||(m[a]=[])).push(e);return e};
        const cell=(M,e)=>{const k=Math.floor(mx/XC)*4096+Math.floor(mz/XC);let q=M.get(k);if(!q)M.set(k,q=[]);q.push(e)};
        if(c<=3){cell(this.dcell,put(this.out,0,a,b,0));if(!one)cell(this.dcell,put(this.out,0,b,a,1))}
        if(c>=2||c===1){const e=put(this.pout,0,a,b,0);put(this.pout,0,b,a,1);cell(this.pcell,e)}}})}
  /** Высота полотна над землёй в доле t отрезка: насыпи и мосты прямые, остальные дороги лежат на земле */
  mid(a,b,t){const x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t);return[x,z,Math.max(a[2],b[2])>.05?Math.max(0,lerp(a[2]+E(a[0],a[1]),b[2]+E(b[0],b[1]),t)-E(x,z)):0]}
  eh(e,t){return this.mid([this.vx(e.a),this.vz(e.a),this.vh(e.a)],[this.vx(e.b),this.vz(e.b),this.vh(e.b)],t)[2]}
  /** Абсолютная высота полотна в точке x,z при высоте h над осью cx,cz: дорога повторяет землю, мост не кренится */
  deckY(x,z,cx,cz,h){const k=h>1?1:h;return h+(k<1?E(x,z)*(1-k):0)+(k>0?E(cx,cz)*k:0)}
  relH(e,x,z,t){if(e.ha<=.05&&e.hb<=.05)return 0;const cx=e.ax+(e.bx-e.ax)*t,cz=e.az+(e.bz-e.az)*t,h=Math.max(0,e.ya+(e.yb-e.ya)*t-E(cx,cz));return this.deckY(x,z,cx,cz,h)-E(x,z)}
  near(M,x,z,R){const r=[],i0=Math.floor((x-R)/XC),i1=Math.floor((x+R)/XC),j0=Math.floor((z-R)/XC),j1=Math.floor((z+R)/XC);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const q=M.get(i*4096+j);if(q)for(const e of q)r.push(e)}return r}
  edgeDist(e,x,z){const ax=this.vx(e.a),az=this.vz(e.a),dx=this.vx(e.b)-ax,dz=this.vz(e.b)-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(e.L*e.L),0,1);return[Math.hypot(ax+dx*t-x,az+dz*t-z),t]}
  nearestRoad(x,z,R=200){let best=null,bd=1e9,bt=0;for(const e of this.near(this.dcell,x,z,R)){const[d,t]=this.edgeDist(e,x,z);if(d<bd){bd=d;best=e;bt=t}}return best&&{e:best,d:bd,t:bt}}
  streetAt(x,z){let b='',bd=60;for(const e of this.near(this.dcell,x,z,64)){if(!e.nm)continue;const d=this.edgeDist(e,x,z)[0]-e.w/2;if(d<bd){bd=d;b=this.names[e.nm]}}return b}
  /** Высота опоры под точкой при текущей высоте y */
  ground(x,z,y=0){let best=this.terrain(x,z);this.onDeck=false;this.onIce=best<=WATER;if(this.onIce)best=WATER;let cap=-99;const c=this.spec.get(Math.floor(x/SC)*4096+Math.floor(z/SC));if(c)for(const e of c){const dx=e.bx-e.ax,dz=e.bz-e.az,L2=dx*dx+dz*dz,t0=((x-e.ax)*dx+(z-e.az)*dz)/L2,t=clamp(t0,0,1),ox=e.ax+dx*t-x,oz=e.az+dz*t-z;if(ox*ox+oz*oz>e.hw*e.hw)continue;const h=this.relH(e,x,z,t);if(h>y+1.1)continue;if(t0<0||t0>1){if(h>cap)cap=h}else if(h>best){best=h;this.onDeck=true;this.onIce=false}}if(cap>best+(this.onDeck?1.5:0)){best=cap;this.onDeck=true;this.onIce=false}return best}
  /** насыпь преграждает путь на уровне y */
  bank(x,z,y){const c=this.spec.get(Math.floor(x/SC)*4096+Math.floor(z/SC));if(c)for(const e of c){if(e.br)continue;const dx=e.bx-e.ax,dz=e.bz-e.az,t=clamp(((x-e.ax)*dx+(z-e.az)*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(e.ax+dx*t-x,e.az+dz*t-z)<e.hw&&this.relH(e,x,z,t)>y+1.1)return true}return false}
  /** Перемещение с учётом ограждений мостов и насыпей. o: {x,z,y} */
  step(o,nx,nz){const m=12;nx=clamp(nx,this.x0+m,this.x1-m);nz=clamp(nz,this.z0+m,this.z1-m);const g0=this.ground(o.x,o.z,o.y),deck=this.onDeck&&g0>1.4;
    const ok=(x,z)=>{const g=this.ground(x,z,o.y);if(deck&&g<g0-1&&o.y<g0+1.3)return false;return g>.9||!this.bank(x,z,o.y)};
    if(ok(nx,nz)){o.x=nx;o.z=nz;return true}if(ok(nx,o.z))o.x=nx;else if(ok(o.x,nz))o.z=nz;return false}
  // ---------- столкновения со зданиями
  addWall(ax,az,bx,bz,h,y=-9){const s=[ax,az,bx,bz,h,y],n=Math.ceil(Math.hypot(bx-ax,bz-az)/6)+1;let last=-1;for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;const k=Math.floor(x/EC)*8192+Math.floor(z/EC);if(k===last)continue;last=k;let c=this.walls.get(k);if(!c)this.walls.set(k,c=[]);if(!c.includes(s))c.push(s)}}
  addCyl(x,z,r){const k=Math.floor(x/EC)*8192+Math.floor(z/EC);let c=this.cyls.get(k);if(!c)this.cyls.set(k,c=[]);c.push([x,z,r])}
  /** Выталкивает круг; возвращает нормаль контакта или null */
  collide(o,r,trees=true){let hit=null;const i0=Math.floor((o.x-r)/EC),i1=Math.floor((o.x+r)/EC),j0=Math.floor((o.z-r)/EC),j1=Math.floor((o.z+r)/EC);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=i*8192+j,c=this.walls.get(k);
      if(c)for(const s of c){if(o.y>s[4]-.3||o.y+1.5<s[5])continue;const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((o.x-s[0])*dx+(o.z-s[1])*dz)/(dx*dx+dz*dz),0,1),ex=o.x-s[0]-dx*t,ez=o.z-s[1]-dz*t,d=Math.hypot(ex,ez);if(d<r&&d>1e-6){o.x+=ex/d*(r-d);o.z+=ez/d*(r-d);hit=[ex/d,ez/d]}}
      const q=trees&&this.cyls.get(k);if(q&&o.y<4)for(const s of q){const ex=o.x-s[0],ez=o.z-s[1],d=Math.hypot(ex,ez),R=r+s[2];if(d<R&&d>1e-6){o.x+=ex/d*(R-d);o.z+=ez/d*(R-d);hit=[ex/d,ez/d]}}}
    return hit}
  /** Луч по стенам: доля пути до преграды 0..1 */
  ray(ax,ay,az,bx,by,bz){let best=1;const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.ceil(L/8)+1,seen=new Set;
    for(let i=0;i<=n;i++){const t=i/n;if(t-8/(L+.01)>best)break;const ci=Math.floor((ax+dx*t)/EC),cj=Math.floor((az+dz*t)/EC);for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const k=(ci+u)*8192+cj+v;if(seen.has(k))continue;seen.add(k);const c=this.walls.get(k);if(!c)continue;
      for(const s of c){const ex=s[2]-s[0],ez=s[3]-s[1],D=dx*ez-dz*ex;if(Math.abs(D)<1e-9)continue;const px=s[0]-ax,pz=s[1]-az,q=(px*ez-pz*ex)/D,w=(px*dz-pz*dx)/D;if(q>0&&q<best&&w>=0&&w<=1){const y=ay+(by-ay)*q;if(y<s[4]&&y>s[5])best=q}}}}
    return best}
  // ---------- материалы
  makeMats(){const L=o=>new T.MeshLambertMaterial(o);const m=this.mats;this.lit=[];
    for(let i=0;i<8;i++){const f=X.facade(i);m['f'+i]=this.aoWall(L({map:f.map,emissiveMap:f.emissiveMap,emissive:0xffffff,emissiveIntensity:0,vertexColors:true,normalMap:f.normalMap,normalScale:new T.Vector2(.9,.9),specularMap:f.specularMap,reflectivity:.55,combine:T.MixOperation}));this.lit.push(m['f'+i])}
    m.plain=this.snowy(L({vertexColors:true}));m.plain2=this.snowy(L({vertexColors:true,side:T.DoubleSide}));const sn=X.snow();m.snow=L({color:0xdde2e8,vertexColors:true,map:sn,emissive:0x0c1420});m.roof=L({color:0xd8dde3,vertexColors:true,map:sn});const sa=signAtlas();m.signs=L({vertexColors:true,map:sa,emissiveMap:sa,emissive:0xffffff,emissiveIntensity:.25});m.ao=new T.MeshBasicMaterial({map:X.shade(),color:0x1c2a3c,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-30});m.slush=L({map:X.slush(),transparent:true,depthWrite:false,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-28});
    m.far=this.snowy(L({vertexColors:true}));const fs=m.far.onBeforeCompile;m.far.customProgramCacheKey=()=>'far';m.far.onBeforeCompile=s=>{fs(s);s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','vFogDepth=-mvPosition.z*.27;')};
    const lay=(k,t,c=0xffffff)=>L({map:t,color:c,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-k,polygonOffsetUnits:-k*4});
    const a=X.asphalt(),tr=X.trodden();m.walk=lay(1,tr);m.foot=lay(2,tr);m.serv=lay(3,tr);m.road=lay(4,a);m.mark=lay(6,null)}
  /** Снег ложится на всё, что смотрит вверх */
  snowy(m){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vSn;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{vec3 w=objectNormal;\n#ifdef USE_INSTANCING\nw=mat3(instanceMatrix)*w;\n#endif\nvSn=normalize(w).y;}');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSn;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.8,.85),smoothstep(.34,.72,vSn)*.93);')};return m}
  /** Мягкое затемнение стен у земли и иней под крышей */
  aoWall(m){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float hy;varying float vHy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHy=hy;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHy;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.62,1.,smoothstep(0.,3.2,vHy));')};m.userData.hy=1;return m}
  flush(){const no=new Set(['walk','foot','serv','road','mark','ao','slush','snow','signs']);for(const c of this.chunks){for(const k in c.geos){const q=c.geos[k];if(q.empty)continue;let hy=null;if(this.mats[k].userData.hy){hy=new Float32Array(q.p.length/3);for(let i=0;i<hy.length;i++)hy[i]=q.p[i*3+1]}q.sg.forEach((s,i)=>{const L=s.c||E,n=q.sg[i+1]?.s??q.p.length;if(L!==ABS)for(let j=s.s;j<n;j+=3)q.p[j+1]+=L(q.p[j],q.p[j+2])});const m=new T.Mesh(q.build(),this.mats[k]);if(hy)m.geometry.setAttribute('hy',new T.BufferAttribute(hy,1));m.castShadow=!no.has(k);m.receiveShadow=true;m.renderOrder=k==='ao'?2:k==='slush'?1:0;m.matrixAutoUpdate=false;if(k==='far'){this.scene.add(m)}else c.g.add(m)}c.geos={}}}
  // ---------- земля
  paintGround(){const s=this.ms=.4,c=document.createElement('canvas');c.width=(this.x1-this.x0)*s|0;c.height=(this.z1-this.z0)*s|0;const g=c.getContext('2d');this.gc=c;g.fillStyle='#e3eaf0';g.fillRect(0,0,c.width,c.height);
    const C=['#dce4ea','#bcc1c5','#eaf0f5','#dde6ea','#d3dce3','#eef4f8'];this.areaPath=(g,p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo((p[i]-this.x0)*s,(p[i+1]-this.z0)*s);g.closePath()};
    for(const[k,p]of this.d.areas){g.fillStyle=C[k];this.areaPath(g,p);g.fill()}
    const r=rng(3);for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'rgba(110,135,165,.07)':'rgba(255,255,255,.16)';g.beginPath();g.arc(r()*c.width,r()*c.height,2+r()*12,0,7);g.fill()}
    // песок у воды
    g.fillStyle='rgba(205,218,228,.8)';for(let j=0;j<this.dh;j++)for(let i=0;i<this.dw;i++){const v=this.dep[j*this.dw+i];if(v>0&&v<3)g.fillRect(i*this.ds*s-1,j*this.ds*s-1,this.ds*s+2,this.ds*s+2)}}
  buildGround(){const t=new T.CanvasTexture(this.gc);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.flipY=false;const mat=new T.MeshLambertMaterial({map:t}),det=X.snow();
    mat.onBeforeCompile=s=>{s.uniforms.det={value:det};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D det;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=texture2D(det,vMapUv*vec2(1500.,1400.)).rgb*.46+texture2D(det,vMapUv*vec2(210.,196.)).rgb*.36;')};
    const W=this.x1-this.x0,H=this.z1-this.z0,gx=[];for(let j=0;j<30;j++)for(let i=0;i<30;i++){const k=j*31+i;gx.push(k,k+31,k+1,k+1,k+31,k+32)}const wt=X.ice();wt.repeat.set(W/46,H/46);this.wmat=new T.MeshPhongMaterial({color:0xbccbd4,map:wt,specular:0x4a5a66,shininess:90});
    for(const c of this.chunks){const x0=c.cx-CH/2,z0=c.cz-CH/2;let wet=false;for(let i=0;i<=30&&!wet;i++)for(let j=0;j<=30;j++)if(this.terrain(x0+i*8,z0+j*8)<0){wet=true;break}
      const n=30,N=n+1,p=new Float32Array(N*N*3),nn=new Float32Array(N*N*3),u=new Float32Array(N*N*2),ic=[];for(let j=0,k=0;j<=n;j++)for(let i=0;i<=n;i++,k++){const x=Math.min(x0+i*8,this.x1),z=Math.min(z0+j*8,this.z1),t=wet?this.terrain(x,z):0;p[k*3]=x;p[k*3+1]=E(x,z)+t-Math.min(.12,bend(x,z)*.08);p[k*3+2]=z;let a=E(x-8,z)-E(x+8,z),b=E(x,z-8)-E(x,z+8);if(wet){a+=2*(this.terrain(x-4,z)-this.terrain(x+4,z));b+=2*(this.terrain(x,z-4)-this.terrain(x,z+4))}const l=Math.hypot(a,16,b);nn[k*3]=a/l;nn[k*3+1]=16/l;nn[k*3+2]=b/l;u[k*2]=(x-this.x0)/W;u[k*2+1]=(z-this.z0)/H;
        if(wet&&i<n&&j<n&&Math.min(this.terrain(x,z),this.terrain(x+8,z),this.terrain(x,z+8),this.terrain(x+8,z+8),this.terrain(x+4,z+4))<-.8)ic.push(k,k+N,k+1,k+1,k+N,k+N+1)}
      const mk=(p,n,ix,mat)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));if(n)g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',uv);g.setIndex(ix);if(!n)g.computeVertexNormals();const m=new T.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;c.g.add(m)},uv=new T.BufferAttribute(u,2);mk(p,nn,gx,mat);
      // лёд: своя поверхность у реки и у каждого пруда
      if(ic.length){const q=p.slice();for(let k=0;k<N*N;k++)q[k*3+1]=E(q[k*3],q[k*3+2])+WATER;mk(q,null,ic,this.wmat)}}
    // поля за краем карты: от настоящей высоты края к ровной дали
    const gm=new T.MeshLambertMaterial({color:0xbcc3ca}),B=new Geo,R=[0,500,1500,4000],pt=(x,z,nx,nz,k)=>{const o=R[k],t=Math.min(1,o/1500);return[x+nx*o,lerp(E(x,z),12,t*t*(3-2*t))-(k?0:.05),z+nz*o]};
    const side=(ax,az,bx,bz,nx,nz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/24);for(let i=0;i<n;i++)for(let k=0;k<3;k++){const P=(t,k)=>pt(lerp(ax,bx,t/n),lerp(az,bz,t/n),nx,nz,k);B.quad(P(i,k),P(i+1,k),P(i+1,k+1),P(i,k+1),0xffffff)}};
    side(this.x0,this.z0,this.x1,this.z0,0,-1);side(this.x1,this.z0,this.x1,this.z1,1,0);side(this.x1,this.z1,this.x0,this.z1,0,1);side(this.x0,this.z1,this.x0,this.z0,-1,0);
    for(const[x,z,a,b]of[[this.x0,this.z0,-1,-1],[this.x1,this.z0,1,-1],[this.x1,this.z1,1,1],[this.x0,this.z1,-1,1]]){for(let k=0;k<3;k++){const o=R[k],q=R[k+1],e=o=>{const t=Math.min(1,o/1500);return lerp(E(x,z),12,t*t*(3-2*t))},V=(i,j)=>[x+a*i,e(Math.max(i,j)),z+b*j],w=[[V(o,0),V(q,0),V(q,q),V(o,o)],[V(0,o),V(o,o),V(q,q),V(0,q)]];for(const f of w)a*b>0?B.quad(f[3],f[2],f[1],f[0],0xffffff):B.quad(...f,0xffffff)}}
    gm.side=T.DoubleSide;this.scene.add(new T.Mesh(B.build(),gm))}
  // ---------- дороги
  /** Дробит ось дороги там, где земля гнётся */
  dens(P){const o=[P[0]],Y=p=>p[2]+E(p[0],p[1]),go=(a,b,L)=>{if(L>5){const m=this.mid(a,b,.5),q=this.mid(a,b,.25),w=this.mid(a,b,.75),A=Y(a),B=Y(b);if(L>40||Math.max(Math.abs(Y(m)-(A+B)/2),Math.abs(Y(q)-(A*3+B)/4),Math.abs(Y(w)-(A+B*3)/4))>.012){go(a,m,L/2);go(m,b,L/2);return}}o.push(b)};for(let i=1;i<P.length;i++)go(P[i-1],P[i],Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return o}
  strip(mat,P,hw,y,color,uvs=.3,off=0,vs=uvs){ // P: [x,z,h над землёй]
    if(P.length<2)return;P=this.dens(P);const n=P.length,cl=col(color),R=[];let L=0,bd=0;
    for(let i=0;i<n;i++){const a=P[Math.max(i-1,0)],b=P[i],c=P[Math.min(i+1,n-1)];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];const l1=Math.hypot(ux,uz),l2=Math.hypot(vx,vz);if(l1){ux/=l1;uz/=l1}if(l2){vx/=l2;vz/=l2}if(!l1){ux=vx;uz=vz}if(!l2){vx=ux;vz=uz}
      let tx=ux+vx,tz=uz+vz;const l=Math.hypot(tx,tz);if(l<.2){tx=ux;tz=uz}else{tx/=l;tz/=l}const k=Math.min(1/Math.max(tx*ux+tz*uz,.4),1.8),nx=-tz*k,nz=tx*k;L+=l1;const p=(o)=>{const X=b[0]+nx*o,Z=b[1]+nz*o;return[X,this.deckY(X,Z,b[0],b[1],b[2])+y,Z]};R.push({p,L});if(hw>2.5)bd=Math.max(bd,Math.abs(p(off)[1]-(p(off-hw)[1]+p(off+hw)[1])/2))}
    const m=bd>.05?4:bd>.012?2:1;let prev=null;for(let i=0;i<n;i++){const row=[];for(let k=0;k<=m;k++)row.push(R[i].p(off-hw+2*hw*k/m));if(prev){const a=P[i-1],b=P[i],G=this.geo((b[0]+a[0])/2,(b[1]+a[1])/2,mat),l0=R[i-1].L*vs,l1=R[i].L*vs;for(let k=0;k<m;k++){const u0=hw*2*uvs*k/m,u1=hw*2*uvs*(k+1)/m;G.quad(prev[k],prev[k+1],row[k+1],row[k],cl,[u0,l0,u1,l0,u1,l1,u0,l1])}}prev=row}}
  disc(mat,x,z,r,y,color,h=0){const G=this.geo(x,z,mat),c=col(color),k=G.v(x,E(x,z)+h+y,z,0,1,0,x*.3,z*.3,c),n=10;for(let i=0;i<=n;i++){const a=i/n*6.28318,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;G.v(px,this.deckY(px,pz,x,z,h)+y,pz,0,1,0,px*.3,pz*.3,c);if(i)G.i.push(k,k+i,k+i+1)}}
  buildRoads(){const deg=new Uint8Array(this.V.length/3);for(const w of this.ways)if(w[0]<=3){const s=w[5];s.forEach((v,i)=>deg[v]+=i&&i<s.length-1?2:1)}this.deg=deg;
    const mc=[0x85898e,0x8b8f94,0xa2a8ae,0xc3cad1];
    this.ways.forEach((w,wi)=>{const[c,,,one,br,ids]=w,W=w.w,P=ids.map(v=>[this.vx(v),this.vz(v),this.vh(v)]),hw=W/2,e0=P[0],e1=P[P.length-1];
      if(c===5){const wide=W>4;this.strip(wide?'walk':'foot',P,hw,.05,wide?0xd3dae0:0xc6ced5);this.elev(P,hw+.2,br,wi,c);return}
      if(c===4){this.strip('serv',P,hw,.06,0xc0c7cd);for(const e of[e0,e1])this.disc('serv',e[0],e[1],hw,.06,0xc0c7cd,e[2]);this.elev(P,hw+.2,br,wi,c);return}
      this.strip('walk',P,hw+(c?2.3:1.6),.03,c?0xd2d9df:0xc2c9cf);this.strip('road',P,hw,.09,mc[c]);for(const e of[e0,e1]){this.disc('road',e[0],e[1],hw,.09,mc[c],e[2]);this.disc('walk',e[0],e[1],hw+(c?2.3:1.6),.03,c?0xd2d9df:0xc2c9cf,e[2])}
      if(!br&&c)for(const s of[-1,1])this.strip('walk',P,.11,.075,0xaeb2b5,.3,s*(hw+.1));
      for(const s of[-1,1])this.strip('slush',P,.75,.1,0xdfe5ea,.6667,s*(hw-.35),.13);
      // разметка: прерывистая, с отступом от перекрёстков
      let dist=0;const lanes=one?Math.round(W/3.5):2*Math.max(1,Math.floor(hw/3.2)),offs=[];if(one)for(let i=1;i<lanes;i++)offs.push([-hw+W*i/lanes,0]);else{offs.push([0,c<=1?1:0]);for(let i=1;i<lanes/2;i++)for(const s of[-1,1])offs.push([s*hw*i/(lanes/2),0])}
      if(c<=1||W>10)for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<3){continue}const s0=deg[ids[i]]>2?hw+4:0,s1=L-(deg[ids[i+1]]>2?hw+4:0);const at=t=>this.mid(a,b,t/L);
        for(const[o,sol]of offs){if(sol){if(s1-s0>1)this.strip('mark',[at(s0),at(s1)],.09,.11,0xd9d6cc,.1,o)}else for(let t=s0;t+2.6<s1;t+=7)this.strip('mark',[at(t),at(t+2.6)],.08,.11,0xd9d6cc,.1,o)}
        if(c<=2&&deg[ids[i+1]]>2&&s1>s0+8&&!br&&b[2]<.2){const n=Math.floor(W/1.1);for(let k=0;k<n;k++)this.strip('mark',[at(s1+.3),at(s1+3)],.25,.115,0xe6e2d6,.1,-hw+(k+.5)*W/n)}}
      this.elev(P,hw+(c?1.6:1.5),br,wi,c)});
    this.rails()}
  otherDeck(x,z,h,wi){const c=this.spec.get(Math.floor(x/SC)*4096+Math.floor(z/SC));if(c)for(const e of c){if(e.way===wi)continue;const dx=e.bx-e.ax,dz=e.bz-e.az,t=clamp(((x-e.ax)*dx+(z-e.az)*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(e.ax+dx*t-x,e.az+dz*t-z)<e.hw-.25&&Math.abs(this.relH(e,x,z,t)-h)<1.4)return true}return false}
  elev(P,hw,br,wi,c){if(P.some(p=>p[2]>.05))P=this.dens(P);let pil=99;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(Math.max(a[2],b[2])<.25&&!br)continue;const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.1)continue;const nx=-dz/L*hw,nz=dx/L*hw,G=this.geo((a[0]+b[0])/2,(a[1]+b[1])/2,'plain2'),k=br?0x96938c:0x8b897b;
      const top=(p,x,z)=>this.deckY(x,z,p[0],p[1],p[2]),lo=(p,x,z)=>br?top(p,x,z)-1.1:Math.min(E(x,z),E(p[0],p[1]))+Math.min(0,this.terrain(p[0],p[1]))-.2,S={};for(const s of[-1,1]){const A=[a[0]+nx*s,a[1]+nz*s],B=[b[0]+nx*s,b[1]+nz*s],ya=top(a,...A),yb=top(b,...B);S[s]=[ya,yb];const q=[[A[0],lo(a,...A),A[1]],[B[0],lo(b,...B),B[1]],[B[0],yb+.02,B[1]],[A[0],ya+.02,A[1]]];s>0?G.quad(...q,k):G.quad(q[1],q[0],q[3],q[2],k);
        if(Math.max(a[2],b[2])>1.4||(br&&c<=5)){const n=Math.max(1,Math.round(L/4));for(let j=0;j<n;j++){const t0=j/n,t1=(j+1)/n,tm=(t0+t1)/2,hm=lerp(a[2],b[2],tm);if(hm<1.2&&!br)continue;const mx=lerp(A[0],B[0],tm),mz=lerp(A[1],B[1],tm);if(this.otherDeck(mx,mz,lerp(ya,yb,tm)-E(mx,mz),wi))continue;const p0=[lerp(A[0],B[0],t0),lerp(ya,yb,t0),lerp(A[1],B[1],t0)],p1=[lerp(A[0],B[0],t1),lerp(ya,yb,t1),lerp(A[1],B[1],t1)];
            G.box(p0[0],p0[1],p0[2],.12,1,.12,0x5c6a70);for(const y of[.5,1])G.beam([p0[0],p0[1]+y,p0[2]],[p1[0],p1[1]+y,p1[2]],.09,y===1?0xb9c2c4:0x7e8a8e)}}}
      pil+=L;if(br&&c<=4){const[l0,l1]=S[-1],[r0,r1]=S[1];G.quad([a[0]-nx,l0-1.1,a[1]-nz],[a[0]+nx,r0-1.1,a[1]+nz],[b[0]+nx,r1-1.1,b[1]+nz],[b[0]-nx,l1-1.1,b[1]-nz],0x7d7a74);if(a[2]>3&&pil>42){pil=0;const yt=a[2]+E(a[0],a[1]),bt=E(a[0],a[1])+this.terrain(a[0],a[1]);let under=false;for(const e of this.near(this.dcell,a[0],a[1],30)){if(this.vh(e.a)<a[2]-3&&this.edgeDist(e,a[0],a[1])[0]<e.w/2+2)under=true}if(under)pil=99;else G.box(a[0],bt-1,a[1],hw*1.3,yt-.1-bt,1.6,0x9a978f,Math.atan2(dx,dz))}}}}
  rails(){const dens=(p,max)=>{const o=[];for(let i=0;i<p.length;i+=2){const x=p[i]/10,z=p[i+1]/10;if(o.length){const l=o[o.length-1],L=Math.hypot(x-l[0],z-l[1]),n=Math.floor(L/max);for(let k=1;k<=n;k++)o.push([lerp(l[0],x,k/(n+1)),lerp(l[1],z,k/(n+1)),0])}o.push([x,z,0])}return o};
    const lift=P=>{for(const p of P){let b=99;const c=this.spec.get(Math.floor(p[0]/SC)*4096+Math.floor(p[1]/SC));if(c)for(const e of c){const dx=e.bx-e.ax,dz=e.bz-e.az,t=clamp(((p[0]-e.ax)*dx+(p[1]-e.az)*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(e.ax+dx*t-p[0],e.az+dz*t-p[1]);if(d<e.hw+9&&d<b&&e.hw>3){b=d;p[2]=Math.max(0,e.ya+(e.yb-e.ya)*t-E(p[0],p[1]));if(e.ha<=.05&&e.hb<=.05)p[2]=0}}}};
    this.tramPaths=[];this.rails=[];
    for(const r of this.d.rail){const P=dens(r,60);this.strip('serv',P,1.7,.02,0x7c746a);for(const s of[-.76,.76])this.strip('mark',P,.07,.13,0x8d8a88,.1,s)}
    for(const r of this.d.tram){const P=dens(r,14);lift(P);{const h=P.map(p=>p[2]),Y=P.map(p=>p[2]+E(p[0],p[1]));for(let k=0;k<2;k++)for(let i=1;i<P.length-1;i++)Y[i]=(Y[i-1]+Y[i]*2+Y[i+1])/4;P.forEach((p,i)=>{p[2]=Math.max(h[i-1]||0,h[i],h[i+1]||0)>.05?Math.max(0,Y[i]-E(p[0],p[1])):0})}this.strip('serv',P,1.6,.07,0x8c8983);for(const s of[-.76,.76])this.strip('mark',P,.06,.125,0xa8a6a4,.1,s);
      for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(Math.max(a[2],b[2])>.3)this.addEdge(a,b,a[2],b[2],3.6,1,-1)}this.elevTram(P);let L=0;for(let i=1;i<P.length;i++)L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);this.rails.push(P.map(p=>p.slice()));if(L>900)this.tramPaths.push(P)}
    this.buildRailNet()}
  /** Граф трамвайных путей: узлы на стыках, рёбра — куски полилиний */
  buildRailNet(){const R=this.rails,JOIN=7.5,D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const closest=(p,P)=>{let bd=1e9,bj=1,q=P[0];for(let j=1;j<P.length;j++){const a=P[j-1],b=P[j],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1),u=[a[0]+dx*t,a[1]+dz*t],d=D(p,u);if(d<bd){bd=d;bj=j;q=u}}return{d:bd,j:bj,q}};
    const insert=(P,q)=>{const c=closest(q,P);if(D(c.q,P[c.j-1])<1.1)return;if(D(c.q,P[c.j])<1.1)return;const a=P[c.j-1],b=P[c.j],t=D(a,c.q)/(D(a,b)||1);P.splice(c.j,0,[c.q[0],c.q[1],lerp(a[2]||0,b[2]||0,t)])};
    const pieces=R.map(P=>P.map(p=>p.slice())),joins=[];
    for(let i=0;i<pieces.length;i++)for(const p of[pieces[i][0],pieces[i][pieces[i].length-1]])for(let j=0;j<pieces.length;j++){if(i===j)continue;const c=closest(p,pieces[j]);if(c.d<JOIN)joins.push({j,q:c.q})}
    for(const L of joins)insert(pieces[L.j],L.q);
    const split=(p,line)=>{const P=pieces[line];if(D(p,P[0])<.25||D(p,P[P.length-1])<.25)return true;for(const L of joins)if(L.j===line&&D(p,L.q)<1.3)return true;for(let j=0;j<pieces.length;j++)if(j!==line&&(D(p,pieces[j][0])<JOIN||D(p,pieces[j][pieces[j].length-1])<JOIN))return true;return false};
    const edges=[];pieces.forEach((P,line)=>{let s=0;for(let k=1;k<P.length;k++)if(k===P.length-1||split(P[k],line)){const pts=P.slice(s,k+1),cum=[0];for(let t=1;t<pts.length;t++)cum.push(cum[t-1]+D(pts[t-1],pts[t]));if(cum[cum.length-1]>.8)edges.push({line,pts,cum,len:cum[cum.length-1],a:pts[0],b:pts[pts.length-1]});s=k}});
    const ep=[];edges.forEach((e,i)=>{ep.push({i,k:0,p:e.a});ep.push({i,k:1,p:e.b})});
    const par=ep.map((_,i)=>i),find=x=>par[x]===x?x:par[x]=find(par[x]);for(let i=0;i<ep.length;i++)for(let j=i+1;j<ep.length;j++)if(D(ep[i].p,ep[j].p)<JOIN)par[find(j)]=find(i);
    const grp=new Map;ep.forEach((e,i)=>{const r=find(i);if(!grp.has(r))grp.set(r,[]);grp.get(r).push(e)});
    const nodes=[...grp.values()].map(G=>{const n={x:0,z:0,out:[]};for(const e of G){n.x+=e.p[0];n.z+=e.p[1]}n.x/=G.length;n.z/=G.length;for(const e of G){const ed=edges[e.i];if(e.k)ed.nb=n;else ed.na=n;n.out.push(e.i)}return n});
    this.railNet={edges,nodes}}
  railAt(e,s){const ed=this.railNet.edges[e],q=ed.cum;s=clamp(s,0,ed.len);let i=1;while(i<q.length-1&&q[i]<s)i++;const a=ed.pts[i-1],b=ed.pts[i],t=(s-q[i-1])/(q[i]-q[i-1]||1),m=this.mid(a,b,t);m[2]+=E(m[0],m[1]);return m}
  railSnap(x,z,h){let best=null,bd=14;this.railNet.edges.forEach((ed,ei)=>{for(let i=1;i<ed.pts.length;i++){const a=ed.pts[i-1],b=ed.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);if(d<bd){bd=d;const s=ed.cum[i-1]+Math.hypot(dx,dz)*t,hd=Math.atan2(dx,dz);best={re:ei,s0:s,dr:Math.abs(angd(h,hd))<1.7?1:-1}}}});return best}
  /** Сдвиг вдоль рельсов; на стрелке A/D выбирают ветку, иначе едем по ходу */
  railStep(re,s0,dr,ds,sw){const N=this.railNet;let left=ds;for(let n=0;n<8&&Math.abs(left)>1e-4;n++){const e=N.edges[re],fwd=left>=0,td=fwd?dr:-dr;if(td>0){const room=e.len-s0;if(Math.abs(left)<=room){s0+=td*Math.abs(left);left=0;break}left-=(fwd?1:-1)*room;s0=e.len}else{const room=s0;if(Math.abs(left)<=room){s0+=td*Math.abs(left);left=0;break}left-=(fwd?1:-1)*room;s0=0}
      const node=td>0?e.nb:e.na;if(node.out.length<2){left=0;break}const h=this.railHead(re,s0,td),opts=[];for(const oi of node.out){if(oi===re)continue;const o=N.edges[oi],fromA=o.na===node;opts.push({oi,fromA,a:angd(h,this.railHead(oi,fromA?0:o.len,fromA?1:-1))})}
      if(!opts.length){left=0;break}let pick=opts[0];if(sw<0){for(const o of opts)if(o.a<pick.a)pick=o}else if(sw>0){for(const o of opts)if(o.a>pick.a)pick=o}else{for(const o of opts)if(Math.abs(o.a)<Math.abs(pick.a))pick=o}
      re=pick.oi;const into=pick.fromA?1:-1;dr=fwd?into:-into;s0=into>0?0:N.edges[re].len}return{re,s0,dr}}
  railHead(re,s0,dr){const ed=this.railNet.edges[re],a=this.railAt(re,clamp(s0+1.2*dr,0,ed.len)),b=this.railAt(re,clamp(s0-1.2*dr,0,ed.len));return Math.atan2(a[0]-b[0],a[1]-b[1])}
  elevTram(P){let run=[];const go=()=>{if(run.length>1){this.strip('serv',run,3.6,.0,0x8f8c86);this.elev(run,3.6,1,-1,9)}run=[]};for(const p of P)p[2]>.3?run.push(p):go();go()}
  // ---------- здания
  buildBuildings(){this.walls=new Map;this.cyls=new Map;const pal=[[0xc79a5b,0x8fa98c,0xa5714f,0x7fa3b5,0xd8c58f],[0xf0d08a,0xe8b98a,0xf2e0b0,0xdfa58a,0xbfd0b8,0xf1e9da,0xe9c9b0],[0xd9a58c,0xcf9a86,0xe2c8b0,0xf0ddd0],[0xf2f0ea,0xdfe6ea,0xf0e2cc,0xd8e0d4,0xe8d5cc],[0xf6e7d2,0xf0f0f0,0xe6cfb8],[0xa7b4ba,0x8fa1ad,0xc4b9a4,0x9c8f84,0xb06f52],[0xc6b8a8,0xb39d8b,0xd2cabd],[0xffffff,0xe7dccb,0xcfdbe2]];
    const fh=[3,3.6,3.05,3.05,3.05,7,3,3.6],bw=[3.4,3.4,3.3,3.2,3.4,6,3.4,4],roofc=[[0x7d4638,0x5d6b5a,0x70706e,0x8a5a3a],[0x8c4b3a,0x6e7a6a,0x808080],[0x77746f],[0x706e6a],[0x8a8783],[0x6d7276],[0x6a625a],[0x7b7d80]];
    const BP=[0x7d9aa6,0xb8a07a,0x9c7b68,0xd5d5cf,0x7f9a7c,0xc4b49a];const r=rng(12),pk=a=>a[r()*a.length|0];
    this.arch=decodeArches(this.d.arch);this.archBy=indexArches(this.arch);
    this.d.bld.forEach((b,bi)=>{const pp=b[4],q0=[];for(let i=0;i<pp.length;i+=2)q0.push([pp[i]/10,pp[i+1]/10]);b.L=level(q0,[q0.reduce((s,q)=>s+q[0],0)/q0.length,q0.reduce((s,q)=>s+q[1],0)/q0.length],own.has(bi)||cottage.has(bi)||b[3]?.012:.02);this.lift(b.L,()=>{const[st,H,,fl,p]=b;let h=height(bi)||H/10;const n=p.length/2,P=[];let cx=0,cz=0;for(let i=0;i<n;i++){P.push([p[i*2]/10,p[i*2+1]/10]);cx+=p[i*2]/10/n;cz+=p[i*2+1]/10/n}b.P=P;b.c=[cx,cz];
      // случайные числа тратим и на убранный дом, и на перестроенные павильоны, чтобы у остальных домов не менялись цвета и вывески
      if(gone.has(bi)||bi===2896||bi===2897){for(let i=0;i<4;i++)r();if(st===1||st===7)for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],L=Math.hypot(c[0]-a[0],c[1]-a[1]);this.street.shop(st,a,c,L,(c[1]-a[1])/L,-(c[0]-a[0])/L,true)}if(gone.has(bi)){b.P=[];return}}
      const mine=own.has(bi)||cottage.has(bi),skip=fl||mine;if(fl&&!mine)h=9;const gaps=skip?null:this.archBy.get(bi);const wh=cottage.has(bi)?6.4:h;
      for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];this.addSplitWall(a,c,wh,gaps?edgeGaps(P,i,gaps):null)}this.skirt(b,mine||fl||st===0||st===6?.03:.07,mine?0x8d8a84:0x77726a,gaps);
      if(gaps)for(const arch of gaps)this.drawArch(arch,h);
      if(cottage.has(bi)){for(let k=0;k<4;k++)r();if(st===1||st===7)for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],L=Math.hypot(c[0]-a[0],c[1]-a[1]);this.street.shop(st,a,c,L,(c[1]-a[1])/L,-(c[0]-a[0])/L,true)}}
      if(skip)return;
      const tint=mul(pk(pal[st]),.86+r()*.14),G=this.geo(cx,cz,'f'+st),Q=this.geo(cx,cz,'plain'),floors=Math.max(1,Math.round(h/fh[st])),R=pk(roofc[st]),SN=mul(0xf0f5f9,.94+r()*.06);let long=0,li=0;
      for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>long){long=L;li=i}const bays=Math.max(L<1.8?0:1,Math.round(L/bw[st])),u=bays/4||.02,o=(i*3%4)/4,v=floors/4,v0=st===5?1-v:0;const eg=gaps?edgeGaps(P,i,gaps):null;
        if(!eg||!eg.length)G.quad([c[0],0,c[1]],[a[0],0,a[1]],[a[0],h,a[1]],[c[0],h,c[1]],tint,[o,v0,o+u,v0,o+u,v0+v,o,v0+v]);
        else this.facadeGaps(G,a,c,L,h,tint,o,u,v,v0,eg);
        if(L>1.5){const nx=(c[1]-a[1])/L,nz=-(c[0]-a[0])/L;this.ao(cx,cz,c,a,nx,nz,eg);if((st===2||st===3)&&floors>1&&bays)this.street.wall(st,a,c,L,h,floors,bays,o,nx,nz,BP);if(st===1||st===2||st===7)this.street.shop(st,a,c,L,nx,nz)}
        if(st&&st!==6&&L>1){const nx=(c[1]-a[1])/L,nz=-(c[0]-a[0])/L;this.bandGaps(Q,a,c,L,nx,nz,.06,0,.6,0x77726a,eg);
          Q.quad([c[0]+nx*.25,h-.1,c[1]+nz*.25],[a[0]+nx*.25,h-.1,a[1]+nz*.25],[a[0]+nx*.25,h+.45,a[1]+nz*.25],[c[0]+nx*.25,h+.45,c[1]+nz*.25],mul(R,1.25))}}
      const gable=n===4&&(st===0||(st===1&&h<13))&&long<60;
      if(gable){const A=P[li],B=P[(li+1)%4],C=P[(li+2)%4],D=P[(li+3)%4],W=Math.hypot(C[0]-B[0],C[1]-B[1]),rh=Math.min(W*.33,4),hip=st===1?.3*W/long:0,m1=[(A[0]+D[0])/2,(A[1]+D[1])/2],m2=[(B[0]+C[0])/2,(B[1]+C[1])/2],E=[lerp(m1[0],m2[0],hip),h+rh,lerp(m1[1],m2[1],hip)],F=[lerp(m2[0],m1[0],hip),h+rh,lerp(m2[1],m1[1],hip)];
        const o=q=>{const dx=q[0]-cx,dz=q[1]-cz,l=Math.hypot(dx,dz);return[q[0]+dx/l*.5,h-.05,q[1]+dz/l*.5]},a=o(A),b2=o(B),c=o(C),d=o(D);Q.quad(b2,a,E,F,SN);Q.quad(d,c,F,E,SN);Q.tri(a,d,E,hip?SN:tint);Q.tri(c,b2,F,hip?SN:tint);for(const[u,v]of[[a,b2],[c,d]]){Q.beam([u[0],u[1]+.02,u[2]],[v[0],v[1]+.02,v[2]],.2,R)}if(st===0)Q.box(lerp(E[0],F[0],.3),h+rh-1,lerp(E[2],F[2],.3),.6,1.7,.6,0x8a5442)}
      else{this.geo(cx,cz,'roof').poly(P,h+.3,SN);
        if(st>=2&&st<=4&&h>13){const a=P[li],c=P[(li+1)%n],k=Math.floor(long/18),nx=(c[1]-a[1])/long,nz=-(c[0]-a[0])/long,an=Math.atan2(c[0]-a[0],c[1]-a[1]);for(let i=0;i<k;i++){const t=(i+.5)/k,x=lerp(a[0],c[0],t),z=lerp(a[1],c[1],t);this.street.entrance(x,z,Math.atan2(nx,nz),nx,nz);Q.box(x-nx*5,h,z-nz*5,2.4,1.9,2.4,0xa9a59d,an)}}
        if(st===5&&long>40){const a=P[li],c=P[(li+1)%n],nx=-(c[1]-a[1])/long,nz=(c[0]-a[0])/long,an=Math.atan2(c[0]-a[0],c[1]-a[1]);for(let t=12;t<long-8;t+=26)Q.box(lerp(a[0],c[0],t/long)+nx*9,h,lerp(a[1],c[1],t/long)+nz*9,5,2.6,14,0x87929a,an,.6)}}})})}
  /** Тень у стены ложится на землю, а не на пол дома */
  ao(cx,cz,c,a,nx,nz,gaps){this.lift(null,()=>{const G=this.geo(cx,cz,'ao'),L=Math.hypot(a[0]-c[0],a[1]-c[1])||1,n=Math.max(1,Math.ceil(L/10)),P=(t,o)=>[lerp(c[0],a[0],t)+nx*o,.13,lerp(c[1],a[1],t)+nz*o];for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n;if(gaps&&gaps.some(g=>{const s0=1-g[1]/L,s1=1-g[0]/L;return t1>s0&&t0<s1}))continue;G.quad(P(t0,2),P(t1,2),P(t1,0),P(t0,0),0xffffff,[0,0,1,0,1,1,0,1])}})}
  /** Цоколь до земли там, где дом стоит на склоне */
  skirt(b,o,cl,arch){if(b.L.hang<.04)return;const P=b.P,G=this.geo(...b.c,'plain');for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.05)continue;const nx=(c[1]-a[1])/L*o,nz=-(c[0]-a[0])/L*o,n=Math.max(1,Math.ceil(L/10)),V=t=>{const x=lerp(c[0],a[0],t)+nx,z=lerp(c[1],a[1],t)+nz;return[x,Math.min(0,E(x,z)-b.L(x,z))-.3,z]};const gaps=arch?edgeGaps(P,i,arch):null;for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n;if(gaps&&gaps.some(g=>{const s0=1-g[1]/L,s1=1-g[0]/L;return t1>s0&&t0<s1}))continue;const u=V(t0),v=V(t1);if(Math.min(u[1],v[1])>-.31)continue;G.quad(u,v,[v[0],.02,v[2]],[u[0],.02,u[2]],cl)}}}
  addSplitWall(a,c,h,gaps){if(!gaps||!gaps.length){this.addWall(a[0],a[1],c[0],c[1],h);return}const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;let s=0;const put=(s0,s1,hh,y)=>{if(s1-s0<.08)return;this.addWall(a[0]+(c[0]-a[0])*s0/L,a[1]+(c[1]-a[1])*s0/L,a[0]+(c[0]-a[0])*s1/L,a[1]+(c[1]-a[1])*s1/L,hh,y)};
    for(const g of gaps){put(s,g[0],h);put(g[0],g[1],h,g[2]);s=g[1]}put(s,L,h)}
  facadeGaps(G,a,c,L,h,tint,o,u,v,v0,gaps){const at=s=>[lerp(a[0],c[0],s/L),lerp(a[1],c[1],s/L)];const quad=(s0,s1,y0,y1)=>{if(s1-s0<.05||y1-y0<.05)return;const p0=at(s0),p1=at(s1),ua=o+u*(1-s1/L),ub=o+u*(1-s0/L),va=v0+v*y0/h,vb=v0+v*y1/h;G.quad([p1[0],y0,p1[1]],[p0[0],y0,p0[1]],[p0[0],y1,p0[1]],[p1[0],y1,p1[1]],tint,[ua,va,ub,va,ub,vb,ua,vb])};
    let s=0;for(const g of gaps){quad(s,g[0],0,h);quad(g[0],g[1],g[2],h);s=g[1]}quad(s,L,0,h)}
  bandGaps(Q,a,c,L,nx,nz,off,y0,y1,col,gaps){const at=s=>[lerp(a[0],c[0],s/L)+nx*off,lerp(a[1],c[1],s/L)+nz*off];const piece=(s0,s1)=>{if(s1-s0<.05)return;const p0=at(s0),p1=at(s1);Q.quad([p1[0],y0,p1[1]],[p0[0],y0,p0[1]],[p0[0],y1,p0[1]],[p1[0],y1,p1[1]],col)};
    if(!gaps||!gaps.length){piece(0,L);return}let s=0;for(const g of gaps){piece(s,g[0]);s=g[1]}piece(s,L)}
  drawArch(r,H){const dx=r.bx-r.ax,dz=r.bz-r.az,L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L,hw=r.w/2,G=this.geo((r.ax+r.bx)/2,(r.az+r.bz)/2,'plain'),inn=0x6d675f,ceil=0x5c5852;
    const P=(x,z,y)=>[x,y,z];
    for(const s of[-1,1]){const ax=r.ax+nx*hw*s,az=r.az+nz*hw*s,bx=r.bx+nx*hw*s,bz=r.bz+nz*hw*s;s>0?G.quad(P(ax,az,0),P(bx,bz,0),P(bx,bz,r.h),P(ax,az,r.h),inn):G.quad(P(bx,bz,0),P(ax,az,0),P(ax,az,r.h),P(bx,bz,r.h),inn);
      this.addWall(ax,az,bx,bz,H)}
    G.quad(P(r.ax+nx*hw,r.az+nz*hw,r.h),P(r.bx+nx*hw,r.bz+nz*hw,r.h),P(r.bx-nx*hw,r.bz-nz*hw,r.h),P(r.ax-nx*hw,r.az-nz*hw,r.h),ceil)}
  inPassage(x,z){if(!this.arch)return false;for(const r of this.arch)if(inCorridor(r,x,z))return true;return false}
  archMouth(x,z,rad=2.4){if(!this.arch)return false;for(const r of this.arch)if(nearMouth(r,x,z,rad))return true;return false}
  // ---------- деревья и фонари
  buildLamps(){const g=new Geo;g.lathe(0,0,0,[[.11,0],[.07,8]],5,0x6d7478);g.beam([0,7.9,0],[0,8.4,2],.09,0x6d7478);g.box(0,8.3,2.1,.32,.14,.8,0xd8d8d0);const geo=g.build();
    const pool=new T.PlaneGeometry(17,17);pool.rotateX(-Math.PI/2);pool.translate(0,.2,3);const halo=new T.PlaneGeometry(2.4,2.4);halo.translate(0,8.3,2.1);
    const gt=X.glow();this.poolMat=new T.MeshBasicMaterial({map:gt,color:0xffb866,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-9,polygonOffsetUnits:-40,fog:true});
    this.haloMat=new T.PointsMaterial({map:gt,color:0xffc680,size:3.2,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false});const by=new Map;
    for(const w of this.ways){if(w[0]>2&&!(w[0]===3&&w[1]))continue;const ids=w[5],step=w[0]<=1?34:42;let acc=step/2,s=1;for(let i=0;i<ids.length-1;i++){const ax=this.vx(ids[i]),az=this.vz(ids[i]),dx=this.vx(ids[i+1])-ax,dz=this.vz(ids[i+1])-az,L=Math.hypot(dx,dz);while(acc<L){const t=acc/L,k=(w[3]?1:s)*(w.w/2+1.2);s=-s;acc+=step;const x=ax+dx*t-dz/L*k,z=az+dz*t+dx/L*k,m0=this.mid([ax,az,this.vh(ids[i])],[ax+dx,az+dz,this.vh(ids[i+1])],t),h=this.deckY(x,z,m0[0],m0[1],m0[2]),fl=m0[2]<.3;const nr=this.nearestRoad(x,z,40);if(nr&&nr.d<nr.e.w/2+.4)continue;const c=this.chunk(x,z);if(!by.has(c))by.set(c,[]);by.get(c).push([x,h,z,Math.atan2((dz/L)*k,(-dx/L)*k),fl])}acc-=L}}
    const m=new T.Matrix4,q=new T.Quaternion,up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1);this.lampPos=[];
    for(const[c,L]of by){const I=new T.InstancedMesh(geo,this.mats.plain,L.length),J=new T.InstancedMesh(pool,this.poolMat,L.length),pp=[];L.forEach((p,i)=>{m.compose(new T.Vector3(p[0],p[1],p[2]),q.setFromAxisAngle(up,p[3]),one);I.setMatrixAt(i,m);if(p[4]){const e=m.elements,gx=(E(p[0]+8,p[2])-E(p[0]-8,p[2]))/16,gz=(E(p[0],p[2]+8)-E(p[0],p[2]-8))/16;for(const k of[0,4,8])e[k+1]+=gx*e[k]+gz*e[k+2]}J.setMatrixAt(i,m);pp.push(p[0]+Math.sin(p[3])*2.1,p[1]+8.25,p[2]+Math.cos(p[3])*2.1);this.addCyl(p[0],p[2],.12);if((i+(p[0]|0))%3===0)for(let k=0;k<8;k++){const a=k/8*6.283,X=Math.cos(p[3]),Z=-Math.sin(p[3]);this.lift(ABS,()=>this.street.bulb(p[0]+X*Math.cos(a)*.5,p[1]+6.2+Math.sin(a)*.5,p[2]+Z*Math.cos(a)*.5,k%2?COLD:WARM,.7))}});I.castShadow=true;for(const k of[I,J]){k.computeBoundingSphere();k.matrixAutoUpdate=false;c.g.add(k)}J.renderOrder=3;const pg=new T.BufferGeometry;pg.setAttribute('position',new T.Float32BufferAttribute(pp,3));c.g.add(new T.Points(pg,this.haloMat));c.pool=J}}
  // ---------- карта для интерфейса
  paintRoadsOnMap(){const s=this.ms,c=document.createElement('canvas');c.width=this.gc.width;c.height=this.gc.height;const g=c.getContext('2d');g.fillStyle='#4b565f';g.fillRect(0,0,c.width,c.height);const C=['#525d66','#4d5358','#58656f','#46565c','#55606a','#5d6b76'];for(const[k,p]of this.d.areas){g.fillStyle=C[k];this.areaPath(g,p);g.fill()}
    g.fillStyle='#8fb6c8';for(let j=0;j<this.dh;j++)for(let i=0;i<this.dw;i++)if(this.dep[j*this.dw+i])g.fillRect(i*this.ds*s,j*this.ds*s,this.ds*s+.6,this.ds*s+.6);
    g.fillStyle='#7d8488';for(const b of this.d.bld){g.beginPath();for(const p of b.P)g.lineTo((p[0]-this.x0)*s,(p[1]-this.z0)*s);g.fill()}
    g.lineCap=g.lineJoin='round';for(const k of[5,4,3,2,1,0])for(const w of this.ways)if(w[0]===k){g.strokeStyle=['#ffb14a','#f1cf8a','#e3e0d6','#c9c7c0','#8f8f8a','#66705f'][k];g.lineWidth=[6,5,3.6,2.8,1.4,.7][k];g.beginPath();for(const v of w[5])g.lineTo((this.vx(v)-this.x0)*s,(this.vz(v)-this.z0)*s);g.stroke()}
    g.strokeStyle='#c4543c';g.lineWidth=1.2;for(const P of this.tramPaths){g.beginPath();for(const p of P)g.lineTo((p[0]-this.x0)*s,(p[1]-this.z0)*s);g.stroke()}this.map=c}
  update(x,z,dt,R){for(const c of this.chunks){const dx=Math.max(Math.abs(c.cx-x)-CH/2,0),dz=Math.max(Math.abs(c.cz-z)-CH/2,0);c.g.visible=dx*dx+dz*dz<R*R}
    const n=this.night.value;for(const m of this.lit)m.emissiveIntensity=n*1.05;this.mats.signs.emissiveIntensity=.12+n*.95;this.street.update(x,z,dt,n,this.detR);this.tr.update(x,z);this.poolMat.opacity=n*.42;this.haloMat.opacity=n*.9;this.haloMat.visible=this.poolMat.visible=n>.03}
}
