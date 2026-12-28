import {E} from './relief.js';
import * as T from 'three';
import {lerp,clamp,rnd} from './geo.js';
const K=[// декабрь: час, зенит, горизонт, солнце, сила солнца, рассеянный, ночь
[0,0x0a1024,0x2c3048,0x9fb4e0,.5,.62,1],[7.4,0x0c1430,0x3a3d58,0x9fb4e0,.5,.66,1],[8.8,0x3f5a8c,0xf0a890,0xffb088,1,.95,.5],[10.3,0x5b8fc4,0xd4dfe8,0xffe2c4,2.1,1.2,0],[12.8,0x5a90c8,0xd3e0ea,0xfff0dc,2.4,1.28,0],[14.6,0x5680b4,0xf0d8c0,0xffd2a0,2.1,1.12,0],[15.9,0x40508c,0xff9a70,0xff9858,1.5,.95,.45],[17,0x141c40,0x54486c,0x9fb4e0,.5,.74,1],[19,0x0a1024,0x2e314a,0x9fb4e0,.5,.64,1],[24,0x0a1024,0x2c3048,0x9fb4e0,.5,.62,1]];
const a=new T.Color,b=new T.Color;
export class World{
  constructor(scene,shadow=2048){this.scene=scene;this.time=14.2;scene.fog=new T.Fog(0xbfd6e2,140,900);
    this.u={top:{value:new T.Color},hor:{value:new T.Color},sun:{value:new T.Vector3},sc:{value:new T.Color},night:{value:0},t:{value:0}};
    this.sky=new T.Mesh(new T.SphereGeometry(3000,24,14),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:this.u,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform vec3 top,hor,sun,sc;uniform float night,t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.7));float s=max(dot(v,normalize(sun)),0.);c+=sc*(pow(s,900.)*2.5+pow(s,28.)*.28*(1.-night)+pow(s,5.)*.12*(1.-night));
if(v.y>.02){vec2 p=v.xz/(v.y+.12)*1.5+t*.006;float q=n(p)*.5+n(p*2.1)*.28+n(p*4.3)*.15+n(p*9.)*.07;float m=smoothstep(.5,.78,q)*smoothstep(.02,.22,v.y);c=mix(c,mix(hor*1.08,vec3(1.),.35*(1.-night))*(1.-night*.75),m*.75);vec2 g=floor(v.xz/(v.y+.3)*170.);c+=step(.9972,h(g))*night*night*(1.-m)*.7;}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));this.sky.frustumCulled=false;this.sky.renderOrder=-10;scene.add(this.sky);
    this.hemi=new T.HemisphereLight(0xffffff,0xb9c6d6,1.5);this.sun=new T.DirectionalLight(0xffffff,3);const s=this.sun;s.castShadow=true;s.shadow.mapSize.set(shadow,shadow);const c=s.shadow.camera;c.left=c.bottom=-75;c.right=c.top=75;c.near=10;c.far=420;s.shadow.bias=-.00015;s.shadow.normalBias=.035;scene.add(this.hemi,s,s.target)}
  /** Отражения для кузовов и окон снимаются с неба несколько раз за игровые сутки */
  env(r,city){if(Math.abs(this.time-(this.et??99))<.4)return;this.et=this.time;if(!this.es){this.es=new T.Scene;const m=new T.Mesh(new T.SphereGeometry(300,24,14),this.sky.material);this.gm=new T.MeshBasicMaterial({color:0xffffff});const d=new T.Mesh(new T.CircleGeometry(290,24),this.gm);d.rotation.x=-Math.PI/2;d.position.y=-6;this.es.add(m,d);this.pg=new T.PMREMGenerator(r);this.cr=new T.WebGLCubeRenderTarget(64,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.cc=new T.CubeCamera(1,900,this.cr)}
    this.gm.color.copy(this.u.hor.value).multiplyScalar(.75);const o=this.er;this.er=this.pg.fromScene(this.es,0,1,900);this.scene.environment=this.er.texture;if(o)o.dispose();this.cc.update(r,this.es);for(const m of city.lit)if(!m.envMap){m.envMap=this.cr.texture;m.needsUpdate=true}}
  update(dt,p,view){this.time=(this.time+dt/60)%24;this.u.t.value+=dt;const h=this.time;let i=0;while(K[i+1][0]<h)i++;const A=K[i],B=K[i+1],t=(h-A[0])/(B[0]-A[0]),mix=(k,o)=>o.copy(a.setHex(A[k])).lerp(b.setHex(B[k]),t);mix(1,this.u.top.value);mix(2,this.u.hor.value);mix(3,this.u.sc.value);
    this.night=lerp(A[6],B[6],t);this.u.night.value=this.night;const day=h>8.4&&h<16.4,an=day?(h-8.4)/8*Math.PI:((h<12?h+24:h)-16.4)/16*Math.PI,el=Math.max(Math.sin(an)*(day?.62:1.1),.17);const d=this.u.sun.value.set(-Math.cos(an)*-1*-1,el*.85,.42).normalize();
    this.sun.color.copy(this.u.sc.value);this.sun.intensity=lerp(A[4],B[4],t);this.hemi.intensity=lerp(A[5],B[5],t)*1.65;this.hemi.color.copy(this.u.top.value).lerp(this.u.hor.value,.6).lerp(a.setRGB(1,1,1),.35);const g=.6;const px=Math.round(p.x/g)*g,pz=Math.round(p.z/g)*g;this.sun.target.position.set(px,p.y,pz);this.sun.position.set(px+d.x*200,p.y+d.y*200,pz+d.z*200);
    const f=this.scene.fog;f.color.copy(this.u.hor.value);f.near=view*.16;f.far=view;this.sky.position.set(p.x,p.y,p.z)}
}
/** Пул частиц: огонь, дым, искры, гильзы */
export class FX{
  constructor(scene,n=900){this.n=n;this.k=0;this.P=[];this.pos=new Float32Array(n*3);this.c=new Float32Array(n*4);this.s=new Float32Array(n);const g=this.g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(this.pos,3));g.setAttribute('col',new T.BufferAttribute(this.c,4));g.setAttribute('sz',new T.BufferAttribute(this.s,1));for(let i=0;i<n;i++)this.P.push({l:0});
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 col;attribute float sz;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*620./max(-p.z,.3);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb,c.a*smoothstep(1.,.25,d));\n#include <colorspace_fragment>\n}'});const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=8;scene.add(o)}
  add(x,y,z,vx,vy,vz,life,s0,s1,c,a=1,g=0){const p=this.P[this.k];this.k=(this.k+1)%this.n;Object.assign(p,{x,y:y+E(x,z),z,vx,vy,vz,l:life,L:life,s0,s1,c,a,g})}
  smoke(x,y,z,k=.25,s=1){this.add(x,y,z,rnd(-.4,.4),rnd(1.2,2.4),rnd(-.4,.4),rnd(1,2),.5*s,2*s,[k,k,k],.5)}
  flame(x,y,z,s=1){this.add(x+rnd(-.4,.4)*s,y,z+rnd(-.4,.4)*s,0,rnd(1.5,3),0,rnd(.3,.6),.9*s,.2,[1,rnd(.25,.6),.05],.9)}
  spark(x,y,z,n=6){for(let i=0;i<n;i++)this.add(x,y,z,rnd(-4,4),rnd(1,5),rnd(-4,4),rnd(.2,.5),.09,.03,[1,.75,.3],1,12)}
  puff(x,y,z,c=[.6,.57,.5]){for(let i=0;i<4;i++)this.add(x,y,z,rnd(-1,1),rnd(.4,1.6),rnd(-1,1),rnd(.3,.7),.15,.7,c,.5)}
  boom(x,y,z){for(let i=0;i<46;i++){const a=rnd(6.28),v=rnd(2,11);this.add(x,y+.8,z,Math.sin(a)*v,rnd(1,9),Math.cos(a)*v,rnd(.4,1),2.6,.4,[1,rnd(.3,.7),.1],1,3)}for(let i=0;i<30;i++)this.add(x+rnd(-2,2),y+1,z+rnd(-2,2),rnd(-2,2),rnd(2,6),rnd(-2,2),rnd(1.5,3.6),2,6,[.13,.12,.11],.7);this.spark(x,y+1,z,26)}
  update(dt){for(let i=0;i<this.n;i++){const p=this.P[i];if(p.l<=0){if(this.s[i])this.s[i]=0;this.c[i*4+3]=0;continue}p.l-=dt;const t=1-p.l/p.L;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;this.pos.set([p.x,p.y,p.z],i*3);this.s[i]=lerp(p.s0,p.s1,t);this.c.set([...p.c,p.a*(1-t)],i*4)}for(const k of['position','col','sz'])this.g.attributes[k].needsUpdate=true}
}
