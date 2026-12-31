import {E as gnd} from './relief.js';
import * as T from 'three';
import {Geo,rnd,pick,clamp,lerp,angd} from './geo.js';
// кости: имя, родитель, позиция в позе покоя (модель смотрит в +Z, левая сторона = +X)
const BN=[['hip',-1,0,.94,0],['spine',0,0,1.12,0],['head',1,0,1.52,0],['armL',1,.25,1.42,0],['foreL',3,.28,1.14,0],['armR',1,-.25,1.42,0],['foreR',5,-.28,1.14,0],['legL',0,.105,.92,0],['shinL',7,.115,.5,0],['legR',0,-.105,.92,0],['shinR',9,-.115,.5,0]];
import {cloth} from './textures.js';
let mat;
const gmat=new T.MeshLambertMaterial({vertexColors:true});
export {HERO,COP,PEDS} from './body.js';
import {PEDS,bodyGeo} from './body.js';
const gun=()=>{const a=new Geo;a.box(0,-.03,.02,.035,.05,.22,0x23262a);a.box(0,-.13,-.05,.032,.12,.05,0x3a2e26);const b=new Geo;b.box(0,-.04,.08,.045,.075,.46,0x26292d);b.box(0,-.2,.1,.032,.18,.055,0x33373c,0,1,1,0,-.02);b.box(0,-.15,-.09,.034,.12,.05,0x3a2e26);b.box(0,-.02,-.26,.03,.07,.26,0x3a2e26);b.box(0,-.02,.4,.02,.02,.22,0x15171a);const c=new Geo;c.box(0,-.03,-.02,.03,.04,.13,0x3a2a20);c.box(0,-.035,.05,.045,.05,.02,0x55595c);c.box(0,-.03,.14,.008,.036,.17,0xcfd6da,0,1,.75);return[null,c.build(),a.build(),b.build()]};
export const GUNS=gun();
const E=new T.Euler,Q=new T.Quaternion;
export class Person{
  constructor(view,def){this.view=view;this.scene=view.scene;view.buildPerson(this,def);    this.x=this.y=this.z=0;this.h=0;this.vy=0;this.sp=0;this.ph=rnd(6);this.hp=60;this.punch=0;this.aim=0;this.pitch=0;this.fall=0;this.stun=0;this.weapon=0;this.sit=false;this.dead=false;this.kx=this.kz=0;this.cur={};this.recoil=0;this.up=0;this.swing=0;this.side=Math.random()<.5?-1:1}
  /** Подробная модель вблизи, упрощённая вдали */
  lod(d,max){this.view.lodPerson(this,d,max)}
  setGun(i){this.weapon=i;if(GUNS[i])this.gun.geometry=GUNS[i];this.gun.visible=!!GUNS[i]}
  remove(){this.view.removePerson(this);this.gone=true}
  r(n,x,y=0,z=0,k=14){const c=this.cur[n]||(this.cur[n]=[0,0,0]),a=this.k*k>1?1:this.k*k;c[0]+=(x-c[0])*a;c[1]+=(y-c[1])*a;c[2]+=(z-c[2])*a;this.b[n].rotation.set(c[0],c[1],c[2])}
  /** Поза по состоянию */
  animate(dt){this.k=dt;const s=this.sp,run=clamp((s-2.2)/3,0,1);this.ph+=dt*(s<.1?0:lerp(5.6,11.5,run)*clamp(s/lerp(1.6,5.6,run),.6,1.35));const p=this.ph,a=clamp(s/1.5,0,1)*lerp(.55,1,run);this.t=(this.t||0)+dt;
    const m=this.mesh;let bob=Math.abs(Math.cos(p))*.045*a,hipy=.94;if((this.anim==='skate')){bob=0;hipy=.9}this.recoil=Math.max(0,this.recoil-dt*7);
    if(this.dead||this.stun>0){this.fall=Math.min(1,this.fall+dt*2.6);this.r('legL',-.25,0,.18);this.r('legR',.1,0,-.2);this.r('shinL',.7);this.r('shinR',.25);this.r('armL',-.5,0,1.1);this.r('armR',-.2,0,-1.3);this.r('foreL',-.6);this.r('foreR',-.4);this.r('spine',.05);this.r('head',.1,.4)}
    else{this.fall=Math.max(0,this.fall-dt*2.2);
      if(this.sit){this.r('legL',-1.45,0,.1);this.r('legR',-1.45,0,-.1);this.r('shinL',1.25);this.r('shinR',1.25);this.r('armL',-.95);this.r('armR',-.95);this.r('foreL',-.4);this.r('foreR',-.4);this.r('spine',-.08);this.r('head',.05)}
      else if(this.swim){this.r('legL',.2+Math.sin(p*1.4)*.4);this.r('legR',.2-Math.sin(p*1.4)*.4);this.r('shinL',.3);this.r('shinR',.3);const q=this.t*4;this.r('armL',-2-Math.sin(q),0,.3);this.r('armR',-2+Math.sin(q),0,-.3);this.r('foreL',-.3);this.r('foreR',-.3);this.r('spine',.4);this.r('head',-.5)}
      else if(this.air){this.r('legL',-.7);this.r('legR',.25);this.r('shinL',.9);this.r('shinR',.7);this.r('armL',-.6,0,.5);this.r('armR',-.6,0,-.5);this.r('foreL',-.7);this.r('foreR',-.7);this.r('spine',.12)}
      else if((this.anim==='skate')){const S=Math.sin(p),C=Math.cos(p);this.r('legL',-.34+.2*S,0,.12);this.r('legR',-.34-.2*S,0,-.12);this.r('shinL',.38+.25*Math.max(0,C),0,0,16);this.r('shinR',.38+.25*Math.max(0,-C),0,0,16);this.r('spine',.26,.08*S,0);this.r('head',-.16,.1*S);this.r('armL',-.18-.14*S,0,.8+.12*C);this.r('armR',-.18+.14*S,0,-.8+.12*C);this.r('foreL',-.42,0,.15);this.r('foreR',-.42,0,-.15)}
      else{const S=Math.sin(p),K=.62+run*.32;this.r('legL',-S*K*a,0,0,22);this.r('legR',S*K*a,0,0,22);this.r('shinL',clamp(Math.cos(p),0,1)*(.75+run*.85)*a+.04,0,0,22);this.r('shinR',clamp(-Math.cos(p),0,1)*(.75+run*.85)*a+.04,0,0,22);
        const ab=run*1.15+.12;this.r('spine',run*.2+Math.sin(this.t*1.7)*.012,S*.12*a);this.r('head',-run*.12,(this.look||0));
        this.r('armL',S*.62*a,0,.07);this.r('foreL',-ab);this.r('armR',-S*.62*a,0,-.07);this.r('foreR',-ab)}
      if(this.aim&&!this.sit){const q=this.pitch;if(this.weapon>=2){this.r('armR',-1.5+q-this.recoil*.35,.12,-.02,24);this.r('foreR',-.04-this.recoil*.2,0,0,24);if(this.weapon===3){this.r('armL',-1.35+q,-.55,0,24);this.r('foreL',-.45,0,0,24)}else{this.r('armL',-1.4+q,-.42,0,24);this.r('foreL',-.25,0,0,24)}this.r('head',q*.5)}}
      if(this.aim&&this.sit){this.r('armR',-1.5+this.pitch,this.aimYaw||0,0,24);this.r('foreR',0,0,0,24)}
      if(this.punch>0){this.punch-=dt;const q=clamp(1-this.punch/.34,0,1),e=Math.sin(q*3.14),A=this.weapon===1||this.swing%2?'R':'L',O=A==='R'?'L':'R';if(this.weapon===1){this.r('armR',-2.6+q*2.1,0,-.2,40);this.r('foreR',-.7+q*.6,0,0,40);this.r('spine',.1,-.6+q*1.1,0,30)}else{this.r('arm'+A,-1.5*e-.4,0,0,40);this.r('fore'+A,-1.7+e*1.65,0,0,40);this.r('arm'+O,-.8,0,0,30);this.r('fore'+O,-2,0,0,30);this.r('spine',.12,(A==='R'?1:-1)*e*.5,0,30)}}
      if(this.up){this.r('armL',-2.9,0,.25);this.r('armR',-2.9,0,-.25);this.r('foreL',-.25);this.r('foreR',-.25)}}
    const f=this.fall*this.fall*(3-2*this.fall);this.b.hip.position.y=hipy-bob;m.position.set(this.x,this.y+gnd(this.x,this.z)+f*.16,this.z);m.rotation.set(this.fallDir===-1?f*1.5:-f*1.5,this.h,0,'YXZ');if(this.swim)m.rotation.x=.9}
}

export const personRender={
  build(scene,def){this.scene=scene;this.def=def||pick(PEDS);const g=bodyGeo(this.def,false),m=this.mesh=new T.SkinnedMesh(g,mat||(mat=new T.MeshLambertMaterial({vertexColors:true,map:cloth()})));m.castShadow=true;m.receiveShadow=true;const B=BN.map(()=>new T.Bone);BN.forEach(([,p,x,y,z],i)=>{const q=p<0?[0,0,0,0,0]:BN[p];B[i].position.set(x-q[2],y-q[3],z-q[4]);p<0?m.add(B[i]):B[p].add(B[i])});m.updateMatrixWorld(true);m.bind(new T.Skeleton(B));this.B=B;this.b={};BN.forEach((n,i)=>this.b[n[0]]=B[i]);
    this.gun=new T.Mesh(GUNS[2],gmat);this.gun.visible=false;this.gun.position.set(-.005,-.32,.02);this.gun.rotation.x=Math.PI/2;this.b.foreR.add(this.gun);scene.add(m);},
  lod(d,max){const h=d<(this.hd?max+4:max);if(h!==this.hd){this.hd=h;this.mesh.geometry=bodyGeo(this.def,h)}this.mesh.castShadow=d<70},
  remove(){this.scene.remove(this.mesh);this.mesh.skeleton.dispose()}
};
