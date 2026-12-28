import * as T from 'three';
import {SG} from './sgeo.js';
import {mul} from './geo.js';
// Кости: 0 таз,1 спина,2 голова,3 плечоЛ,4 предплечьеЛ,5 плечоП,6 предплечьеП,7 бедроЛ,8 голеньЛ,9 бедроП,10 голеньП
const cache=new Map;const W=0xeef2f5,REF=0xe9eef0;
/** Зимний человек. o.coat: puffer | coat | work | uniform | sheep; o.hat: beanie | ushanka | shawl | knit | helmet | hood */
export function bodyGeo(o,hd=true){const key=hd+JSON.stringify(o);if(cache.has(key))return cache.get(key);const g=new SG,S=hd?14:7,s2=hd?10:6;
  const{skin=0xe0b08e,hair=0x3a2a1e,top=0x3d5a7a,top2=top,legs=0x2f3440,shoe=0x222222,coat='puffer',w=1,fem=0,hat='beanie',hc=0x333333,glove=0x26282c}=o,puff=coat==='puffer'||coat==='work',e=puff?.026:coat==='sheep'?.03:.016;
  // ноги и обувь
  for(const s of[1,-1]){const L=s>0?7:9,x=s*.105,q=s*.115,v=shoe==='valenki';
    g.tube([[.95,.078*w,.1,x*.8,0,legs,0,L,.6],[.86,.08*w,.104,x*.88,0,legs,0,L,.95],[.7,.08,.092,x*1.0,.004,legs,L,L,0],[.57,.074,.08,q,.006,legs,L,L+1,.15],[.5,.07,.077,q,.008,legs,L,L+1,.5],[.43,.068,.075,q,0,legs,L,L+1,.88],[.28,.066,.073,q,-.004,legs,L+1],[.13,.064,.072,q,0,legs,L+1]],{seg:s2,fold:hd?.012:0,bands:coat==='work'?[[.2,.235,REF]]:o.stripe?[]:[]});
    const c=v?0x5a5654:shoe;if(v)g.tube([[.03,.062,.075,q,.01,c,L+1],[.2,.066,.074,q,-.004,c,L+1],[.36,.076,.084,q,-.004,c,L+1]],{seg:s2});else g.tube([[.03,.06,.075,q,-.005,c,L+1],[.13,.06,.072,q,-.005,c,L+1],[.2,.068,.077,q,-.004,c,L+1]],{seg:s2});
    g.ball(q,.055,.05,.056,.055,.128,c,{k:2.6,seg:s2,rg:hd?6:4,b:L+1});if(hd)g.ball(q,.014,.045,.061,.02,.138,0x15161a,{k:3,seg:s2,rg:4,b:L+1});if(o.stripe)g.hard(G=>{G.box(s*.196,.6,0,.012,.28,.03,o.stripe)},L)}
  // куртка: полы, талия, грудь, плечи
  const H=w,fz=fem?.012:0,low=coat==='coat'||o.long?.5:coat==='sheep'?.62:.8,R=[];if(low<.75){R.push([low,(.212+e)*H,.2+e,0,0,top,0,0,0,2.2,.72],[low+.14,(.2+e)*H,.178+e,0,0,top,0,0,0,2.2,.5])}
  R.push([Math.max(low,.8),(.168+e)*H,.128+e,0,0,top,0],[.9,(.17+e)*H,.128+e,0,0,top,0,1,.1],[1,(.162+e-(fem?.012:0))*H,.12+e,0,0,top,0,1,.35],[1.1,(.16+e-(fem?.012:0))*H,.116+e,0,0,top,0,1,.75],[1.2,(.172+e)*H,.12+e,0,fz,top,1],[1.3,(.186+e)*H,.124+e,0,fz,top,1],[1.38,(.19+e)*H,.116+e,0,0,top,1],[1.435,(.165+e)*H,.1+e,0,-.004,top,1],[1.47,.1*H,.08+e*.6,0,-.006,top,1],[1.49,.076,.074,0,-.004,top,1]);
  let bands=[];if(puff){const Q=[];for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1],n=hd?3:1;for(let k=0;k<n;k++){const t=k/n,m=a.map((v,j)=>j<5?v+(b[j]-v)*t:v);if(a[6]===0&&b[6]===0)m[8]=(a[8]||0)+((b[8]||0)-(a[8]||0))*t;m[7]=1;if(a[6]===1){m[6]=1;m[8]=0}const d=hd?.007*Math.abs(Math.sin(m[0]*43)):0;m[1]+=d;m[2]+=d;Q.push(m)}}Q.push(R[R.length-1]);R.splice(0,R.length,...Q)}
  if(coat==='work')bands=[[1.27,1.5,o.yoke],[1.235,1.27,REF],[1.0,1.035,REF],[.79,.84,top2]];if(coat==='uniform'&&o.vest)bands=[[.98,1.5,0xc6e02a],[1.1,1.14,REF],[1.24,1.28,REF]];if(top2!==top&&coat==='puffer')bands=[[1.26,1.5,top2]];if(coat==='sheep')bands=[[.6,.665,0xe6dcc6]];
  g.tube(R,{seg:S+(hd?4:0),bands,fold:hd?(puff?.004:.011):0});
  // воротник, молния, карманы
  const cl=coat==='sheep'?0xe6dcc6:o.fur||top2;g.tube([[1.44,.095,.09,0,0,cl,1],[1.475,.1,.095,0,.004,cl,1],[1.515,.092,.09,0,.006,cl,1],[1.535,.082,.08,0,.004,cl,1]],{seg:S,fold:o.fur||coat==='sheep'?.05:0});
  if(hd){const zf=.12+e+(puff?.017:.009);g.hard(G=>{G.box(0,1.02,zf+.001,.014,.4,.01,0x1b1e22);if(coat!=='coat')for(const s of[-1,1]){G.box(s*.09,.98,zf-.012,.075,.012,.018,mul(top,.55))}
      if(coat==='work'){G.box(.092,1.165,zf-.008,.09,.06,.014,0x1a2228);G.box(.092,1.2,zf-.004,.06,.012,.012,0xffa030);G.box(.092,1.18,zf-.004,.036,.01,.012,0xffffff);G.box(0,1.34,-.118-e,.24,.07,.016,0x1a2228);G.box(0,1.36,-.124-e,.18,.012,.012,0xffa030);G.box(0,1.38,-.124-e,.11,.012,.012,0xffffff)}
      if(coat==='uniform'){G.box(.1,1.2,zf-.002,.045,.055,.012,0xd8c060);G.box(-.2*w,.86,0,.06,.16,.1,0x111111);for(const s of[-1,1])G.box(s*.15,1.435,0,.1,.018,.06,0x9fb2c4)}
      if(coat==='coat'||coat==='sheep')for(let i=0;i<4;i++)G.box(.03,.86+i*.13,zf-.008,.022,.022,.014,0x2a221c)},1);if(coat==='uniform')g.tube([[.95,.175*w+e,.136+e,0,0,0x141414,0],[.99,.175*w+e,.136+e,0,0,0x141414,0]],{seg:S})}
  if(o.scarf){g.tube([[1.45,.085,.085,0,.012,o.scarf,1],[1.49,.105,.105,0,.014,o.scarf,1],[1.53,.09,.092,0,.012,o.scarf,1,2,.4]],{seg:S,fold:.03});if(hd)g.ball(.05,1.34,.155,.035,.13,.018,o.scarf,{k:3,b:1})}
  // руки
  for(const s of[1,-1]){const A=s>0?3:5,q=puff?.017:.007,sb=coat==='work'?[[1.2,1.232,REF],[.95,.975,REF],[1.29,1.5,o.yoke]]:o.stripe?[]:top2!==top&&coat==='puffer'?[[1.28,1.5,top2]]:coat==='uniform'&&o.vest?[]:[];const X=(w-1)*.19*s;
    g.tube([[1.458,.034,.05,s*.142+X,0,top,1,A,.3],[1.44,.058+q*.6,.066+q,s*.172+X,0,top,1,A,.55],[1.405,.066+q,.072+q,s*.2+X,0,top,1,A,.85],[1.35,.066+q,.073+q,s*.224+X,0,top,A],[1.27,.061+q,.066+q,s*.24+X,0,top,A],[1.19,.057+q,.061+q,s*.252+X,.0,top,A,A+1,.18],[1.14,.055+q,.06+q,s*.262+X,0,top,A,A+1,.5],[1.09,.055+q,.058+q,s*.268+X,0,top,A,A+1,.85],[.98,.05+q,.053+q,s*.276+X,.002,top,A+1],[.9,.043+q,.047+q,s*.28+X,.004,top,A+1],[.885,.038,.042,s*.28+X,.004,top2,A+1]],{seg:s2,bands:sb,fold:hd?(puff?.018:.022):0});
    const hx=s*.28+X;g.ball(hx,.832,.008,.03,.058,.044,glove,{k:2.4,seg:s2,rg:hd?6:4,b:A+1});if(hd){g.ball(hx,.782,.014,.026,.04,.036,glove,{k:2.6,b:A+1,seg:8,rg:5});g.ball(hx-s*.012,.835,.05,.014,.036,.016,glove,{b:A+1,seg:7,rg:5})}if(o.stripe)g.hard(G=>G.box(hx+s*.056,1,0,.012,.3,.03,o.stripe),A)}
  // голова
  g.tube([[1.45,.056,.06,0,-.004,skin,1,2,.3],[1.53,.052,.056,0,-.004,skin,2]],{seg:S});const f=fem?.94:1;
  g.tube([[1.512,.034*f,.034,0,.052,skin,2],[1.522,.05*f,.056,0,.036,skin,2],[1.545,.064*f,.079,0,.02,skin,2],[1.58,.073*f,.092,0,.01,skin,2],[1.62,.078*f,.099,0,.004,skin,2],[1.66,.081,.102,0,0,skin,2],[1.7,.081,.102,0,-.004,skin,2],[1.74,.072,.092,0,-.008,skin,2],[1.768,.05,.066,0,-.01,skin,2],[1.78,.02,.03,0,-.01,skin,2]],{seg:S+2});
  if(hd){const sh=mul(skin,.86),ey=1.652;g.ball(0,1.617,.104,.014,.026,.02,mul(skin,.97),{b:2,seg:8});g.ball(0,1.605,.114,.018,.012,.012,mul(skin,.95),{b:2,seg:8});for(const s of[-1,1]){g.ball(s*.033,ey,.091,.0165,.0085,.009,0xf4f1ea,{b:2,seg:8,rg:5});g.ball(s*.033,ey,.0985,.0066,.0072,.0035,o.eye||0x3c5266,{b:2,seg:7,rg:4});g.ball(s*.033,ey+.009,.092,.019,.0045,.0095,sh,{b:2,seg:8,rg:4});g.ball(s*.034,ey+.023,.092,.02,.0042,.008,hair,{b:2,seg:7,rg:4});g.ball(s*.082,1.625,-.004,.012,.027,.017,sh,{b:2,seg:7,rg:5});g.ball(s*.045,1.602,.076,.02,.017,.014,mul(skin,1.02),{b:2,seg:7,rg:4})}
    g.ball(0,1.573,.095,.024,.0048,.008,fem?0xb24a50:0xa8655a,{b:2,seg:8,rg:4});g.ball(0,1.566,.094,.019,.0055,.008,fem?0xb8565a:0xb0705f,{b:2,seg:8,rg:4});if(o.stache){for(const s of[-1,1])g.ball(s*.016,1.588,.101,.021,.0085,.009,hair,{b:2,seg:8,rg:4})}if(o.beard)g.tube([[1.5,.034,.034,0,.06,hair,2],[1.52,.058,.062,0,.036,hair,2],[1.55,.069,.086,0,.018,hair,2],[1.58,.077,.0935,0,.007,hair,2]],{seg:S,tilt:-.012})}
  // волосы и головные уборы
  if(hat!=='shawl'){g.ball(0,1.645,-.03,.084,.08,.083,hair,{b:2,seg:S,rg:6});if(fem&&hd)for(const s of[-1,1])g.ball(s*.07,1.52,-.02,.026,.12,.045,hair,{b:2,seg:8,rg:7});if(fem)g.ball(0,1.5,-.06,.075,.13,.04,hair,{b:2,seg:S,rg:6})}
  const cap=(c,y0,h,r,o2={})=>g.tube([[y0,.086+r,.107+r,0,-.004,c,2],[y0+h*.35,.087+r,.108+r,0,-.006,c,2],[y0+h*.7,.076+r,.095+r,0,-.01,c,2],[y0+h*.92,.05+r,.064+r,0,-.012,c,2],[y0+h,.02,.026,0,-.012,c,2]],{seg:S,tilt:.012,...o2});
  if(hat==='beanie'||hat==='knit'){cap(hc,1.69,.125,.004,{fold:hd?.012:0,bands:o.hb?[[1.725,1.745,o.hb]]:[]});g.tube([[1.675,.092,.113,0,-.004,mul(hc,.85),2],[1.7,.095,.116,0,-.004,mul(hc,.85),2],[1.717,.091,.112,0,-.005,mul(hc,.85),2]],{seg:S,tilt:.012,fold:hd?.02:0});if(hat==='knit')g.ball(0,1.832,-.012,.034,.032,.034,o.hb||W,{b:2,seg:8})}
  if(hat==='ushanka'){const fu=o.hf||0x4a3a2c;cap(hc,1.7,.12,.008);g.tube([[1.68,.1,.12,0,-.004,fu,2],[1.72,.105,.126,0,-.004,fu,2],[1.755,.1,.12,0,-.005,fu,2]],{seg:S,tilt:.008,fold:.03});for(const s of[-1,1])g.ball(s*.094,1.625,-.008,.02,.075,.05,fu,{b:2,seg:8,rg:6});if(o.cock&&hd)g.ball(0,1.725,.124,.016,.02,.008,0xd8c060,{b:2,seg:8,rg:5})}
  if(hat==='shawl'){g.tube([[1.5,.088,.095,0,.012,hc,2],[1.56,.098,.108,0,-.014,hc,2],[1.64,.1,.112,0,-.022,hc,2],[1.71,.098,.116,0,-.012,hc,2],[1.77,.074,.09,0,-.01,hc,2],[1.8,.03,.04,0,-.01,hc,2]],{seg:S,fold:.01,tilt:.0});g.ball(0,1.625,.085,.062,.085,.038,skin,{b:2,seg:S,rg:8});if(hd){const ey=1.652;g.ball(0,1.615,.126,.013,.022,.013,mul(skin,.97),{b:2,seg:8});for(const s of[-1,1]){g.ball(s*.028,ey,.115,.013,.0065,.007,0xf4f1ea,{b:2,seg:8,rg:4});g.ball(s*.028,ey,.1205,.0055,.006,.003,0x3c5266,{b:2,seg:7,rg:4});g.ball(s*.028,ey+.018,.113,.016,.0035,.006,W,{b:2,seg:7,rg:4})}g.ball(0,1.572,.114,.019,.0045,.006,0xa8655a,{b:2,seg:8,rg:4})}g.ball(0,1.48,.09,.06,.045,.05,hc,{b:1,seg:8})}
  if(hat==='helmet'){cap(0x2a3038,1.62,.1,.004);g.tube([[1.7,.106,.13,0,0,hc,2],[1.735,.107,.13,0,-.002,hc,2],[1.78,.095,.115,0,-.006,hc,2],[1.815,.06,.075,0,-.008,hc,2],[1.828,.02,.03,0,-.008,hc,2]],{seg:S,tilt:.004});g.ball(0,1.705,.12,.085,.009,.05,hc,{b:2,seg:S,rg:4});if(hd)g.ball(0,1.79,-.005,.017,.045,.1,hc,{b:2,seg:8})}
  if(hat==='hood'){g.tube([[1.5,.1,.095,0,-.01,top,2],[1.58,.112,.115,0,-.024,top,2],[1.68,.112,.122,0,-.022,top,2],[1.76,.09,.1,0,-.018,top,2],[1.8,.04,.05,0,-.018,top,2]],{seg:S,fold:.01});g.ball(0,1.64,.07,.068,.09,.045,skin,{b:2,seg:S,rg:8});if(hd){for(const s of[-1,1]){g.ball(s*.03,1.652,.108,.013,.007,.007,0xf4f1ea,{b:2,seg:8,rg:4});g.ball(s*.03,1.652,.1135,.0055,.006,.003,0x3c5266,{b:2,seg:7,rg:4});g.ball(s*.03,1.672,.106,.017,.004,.007,hair,{b:2,seg:7,rg:4})}g.ball(0,1.615,.117,.013,.022,.014,skin,{b:2,seg:8});g.ball(0,1.572,.107,.02,.005,.007,0xa8655a,{b:2,seg:8,rg:4})}for(let i=0;i<(hd?22:0);i++){const a=i/22*6.283;g.ball(Math.sin(a)*.1,1.64+Math.cos(a)*.115,.068,.026,.026,.024,o.fur||0xd8cbb4,{b:2,seg:6,rg:4})}}
  if(o.bag){g.ball(0,1.2,-.2-e,.13,.18,.075,o.bag,{k:4,seg:S,b:1});}if(o.tote&&hd){g.ball(-.3*w-.02,.6,.0,.03,.16,.13,o.tote,{k:4,b:6});}
  const q=g.build(true);q.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),2);cache.set(key,q);return q}
const WORKER={skin:0xd6a17c,hair:0x2f241c,top:0x2c5877,top2:0x1d3a50,yoke:0xe07a24,legs:0x274458,shoe:0x1c1a18,coat:'work',fur:0x4a3d33,w:1.07,hat:'beanie',hc:0x1d3a50,hb:0xe07a24,stache:1,glove:0x8a5a34};
// Джим: тёмный пуховик со светлой кокеткой, джинсы, шапка с полосой, шарф, рюкзак
export const HERO={skin:0xe0b08e,hair:0x4a3322,top:0x20283a,top2:0xb8322c,legs:0x3a5580,shoe:0x2a2420,coat:'puffer',fur:0x20283a,w:1,hat:'beanie',hc:0x1a1d24,hb:0xb8322c,scarf:0x8f959c,glove:0x22252a,bag:0x3f5a3c};
export const COP={skin:0xdaa886,hair:0x40301f,top:0x2b3a52,top2:0x2b3a52,legs:0x222b3a,shoe:0x111111,coat:'uniform',vest:1,hat:'ushanka',hc:0x2b3a52,hf:0x6a6d72,cock:1,fur:0x6a6d72,w:1.05,glove:0x16181c};
const S1=0xe0b08e,S2=0xd6a17c,S3=0xe8bd9c,S4=0xc98f6c,D=0x2a1e16,B=0x5a4028,L=0xa8895a,Gr=0xb8b6b0;
export const PEDS=[
 {skin:S3,hair:Gr,top:0x6a4a5e,legs:0x4a4038,shoe:'valenki',coat:'coat',fem:1,hat:'shawl',hc:0xd8d4cc,tote:0x8a3a3a,w:1.06},// бабушка в пуховом платке
 {skin:S1,hair:Gr,top:0x3f5a52,legs:0x4a4038,shoe:'valenki',coat:'coat',fem:1,hat:'shawl',hc:0xb03c48,fur:0x6a5a4a,w:1.08},
 {skin:S2,hair:Gr,top:0x8a6440,legs:0x3a3a3c,shoe:'valenki',coat:'sheep',hat:'ushanka',hc:0x3a3a3c,hf:0x5a4632,stache:1},// дед в тулупе
 {skin:S2,hair:D,top:0x17191e,legs:0x1f2a44,shoe:0xe2e2de,coat:'puffer',hat:'beanie',hc:0x141416,stripe:0xe6e6e6,w:1.02},
 {skin:S1,hair:B,top:0x2a2b30,top2:0xa83430,legs:0x232325,shoe:0xe2e2de,coat:'puffer',hat:'beanie',hc:0x232325,stripe:0xc03a32,w:1.08},
 {...WORKER,stache:0,hat:'helmet',hc:0xf0f0e8,hair:B,skin:S1,w:1},{...WORKER,hat:'helmet',hc:0xe8882c,hair:Gr,skin:S4,w:1.04},{...WORKER,stache:0,fem:1,hat:'knit',hc:0xe07a24,hair:L,skin:S3,w:.94},
 {skin:S2,hair:B,top:0x55603c,top2:0x434b30,legs:0x4d5736,shoe:'valenki',coat:'puffer',hat:'ushanka',hc:0x434b30,hf:0x5a4a38,beard:1,bag:0x4a4a3a,w:1.1},// рыбак на лёд
 {skin:S3,hair:L,top:0xf0ece4,legs:0x3f5a80,shoe:0x8a6a4a,coat:'puffer',fem:1,hat:'knit',hc:0xd06a80,hb:0xffffff,scarf:0xd06a80,w:.92},
 {skin:S1,hair:0x7a3020,top:0xa8342e,legs:0x2a2c33,shoe:0x222222,coat:'puffer',long:1,fem:1,hat:'hood',fur:0xd8cbb4,w:.93},
 {skin:S3,hair:D,top:0x2f6a94,top2:0xe0a030,legs:0x3a4a60,shoe:0x3a3a3a,coat:'puffer',hat:'knit',hc:0x2f6a94,hb:0xe0a030,bag:0x232323,w:.96},
 {skin:S1,hair:L,top:0x4f7f5c,legs:0x4b4236,shoe:0x5a3a28,coat:'puffer',hat:'beanie',hc:0x8a8f94,scarf:0xc8b080,w:.98},
 {skin:S2,hair:D,top:0x2b2e36,legs:0x24262c,shoe:0x141414,coat:'coat',hat:'ushanka',hc:0x1c1c20,hf:0x2a2624,scarf:0x7a2030,w:1.03},
 {skin:S1,hair:Gr,top:0x5a5a55,legs:0x45433e,shoe:0x3a2a20,coat:'puffer',hat:'ushanka',hc:0x55524a,hf:0x7a6a58,stache:1,w:1.16},
 {skin:S3,hair:B,top:0x5e3f6e,legs:0x232323,shoe:0x222222,coat:'puffer',long:1,fem:1,hat:'hood',fur:0x6a5a5a,w:.95},
 {skin:S3,hair:L,top:0xe08a9a,legs:0x3f4a5e,shoe:0xe2ddd4,coat:'puffer',fem:1,hat:'knit',hc:0xffffff,hb:0xe08a9a,w:.9},
 {skin:S4,hair:D,top:0x6b4a34,legs:0x3f5a80,shoe:0x5a3a28,coat:'sheep',hat:'beanie',hc:0x3a3a3c,beard:1,w:1.03},
 {skin:S3,hair:B,top:0x3a6a3e,top2:0xd8b040,legs:0x35507a,shoe:0xe2e2de,coat:'puffer',hat:'beanie',hc:0x22262c,hb:0xd8b040,bag:0x2a2a30,w:.97},
 {skin:S1,hair:D,top:0x8a8f96,top2:0x23262c,legs:0x2a2d36,shoe:0x3a3a3a,coat:'puffer',hat:'knit',hc:0x23262c,hb:0x8a8f96,w:.99},
 {skin:S3,hair:0x1c1614,top:0x26262a,top2:0xd05a90,legs:0x35507a,shoe:0x222222,coat:'puffer',fem:1,hat:'knit',hc:0x26262a,hb:0xd05a90,scarf:0xd05a90,bag:0x55406a,w:.9}];
