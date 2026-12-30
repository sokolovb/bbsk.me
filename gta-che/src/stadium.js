import * as T from 'three';
import {K,house} from './kit.js';
/* Стадион «Металлург»: поле с разметкой, беговая дорожка, три низкие трибуны
   (западная 3915, восточная 3916, северная дугой 3917) и пристройка ДЮСШ вдоль
   бульвара Доменщиков. Оси стадиона привязаны к полю на карте:
   a — вдоль поля (на север), b — поперёк (на восток). */
const PCX=-1073.07,PCZ=-520.4,UX=.2302,UZ=-.9731,VX=.9731,VZ=.2302,RY=Math.atan2(VX,UX);
const AC=5.8,BC=-3.6,FL=50,FW=32.5;            // центр поля, половины длины и ширины
const TC=[7.1,-3.5],TS=42,RO=42,RI=34.6;      // ось дорожки, прямой участок, внешний и внутренний радиусы
const MASTS=[[82,30],[82,-37],[-80,30],[-80,-37]];
const W2=(a,b)=>[PCX+a*UX+b*VX,PCZ+a*UZ+b*VZ];
const sport=C=>{if(!C.mats.sport)C.mats.sport=new T.MeshLambertMaterial({vertexColors:true});return 'sport'};
const inPoly=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],d=P[j][0],e=P[j][1];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
/** Деревья внутри стадиона (поле, дорожка, трибуны, пристройка) не растут */
export function onStadiumGround(C,x,z){
  const dx=x-PCX,dz=z-PCZ,a=dx*UX+dz*UZ,b=dx*VX+dz*VZ;
  if(a>101||a<-115||b>70||b<-74)return false;
  const ca=Math.max(TC[0]-TS,Math.min(TC[0]+TS,a));
  if(Math.hypot(a-ca,b-TC[1])<RO+1.8)return true;
  for(const id of[3915,3916,3917]){
    const p=C.d.bld[id]&&C.d.bld[id][4];if(!p)continue;
    const P=[];for(let i=0;i<p.length;i+=2)P.push([p[i]/10,p[i+1]/10]);
    if(inPoly(P,x,z))return true;
  }
  return false;
}
/** Поле, дорожка, разметка, ворота, прожекторные мачты */
function field(C){
  const sm=sport(C);
  C.lift(null,()=>{
    const G=C.geo(PCX,PCZ,sm),Pw=p=>W2(p[0],p[1]);
    // замкнутый контур капсулы дорожки: дуги концов и прямые с шагом ~9 м (чтобы следовать рельефу)
    const loop=(r,n=20)=>{const P=[],add=p=>{const q=P[P.length-1];if(!q||Math.hypot(q[0]-p[0],q[1]-p[1])>1e-3)P.push(p)};
      for(let i=0;i<=n;i++){const t=-Math.PI/2+i/n*Math.PI;add([TC[0]+TS+r*Math.cos(t),TC[1]+r*Math.sin(t)])}
      for(let a=TC[0]+TS-9;a>TC[0]-TS+4;a-=9)add([a,TC[1]+r]);
      for(let i=0;i<=n;i++){const t=Math.PI/2+i/n*Math.PI;add([TC[0]-TS+r*Math.cos(t),TC[1]+r*Math.sin(t)])}
      for(let a=TC[0]-TS+9;a<TC[0]+TS-4;a+=9)add([a,TC[1]-r]);
      if(P.length>1&&Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<1e-3)P.pop();
      return P};
    const ring=(A,B,y,cl)=>{for(let i=0;i<A.length;i++){const j=(i+1)%A.length;G.poly([Pw(A[i]),Pw(A[j]),Pw(B[j]),Pw(B[i])],y,cl)}};
    // газон внутри дорожки, дорожка, линии дорожки
    G.poly(loop(RI).map(Pw),.12,0x4d8044);
    ring(loop(RO),loop(RI),.10,0xa9523d);
    ring(loop(RO+.25),loop(RO),.11,0xd9d6cd);
    for(let k=1;k<=3;k++){const r=RI+1.85*k;ring(loop(r+.05),loop(r-.05),.14,0xe4dbd0)}
    // поле полосами
    const stripes=10,nb=4;
    G.poly([[AC-FL,BC-FW],[AC+FL,BC-FW],[AC+FL,BC+FW],[AC-FL,BC+FW]].map(Pw),.16,0x4a8641);
    for(let i=0;i<stripes;i++){const a0=AC-FL+i*(2*FL)/stripes,a1=a0+(2*FL)/stripes,cl=i%2?0x529348:0x478240;
      for(let j=0;j<nb;j++){const b0=BC-FW+j*(2*FW)/nb,b1=b0+(2*FW)/nb;G.poly([Pw([a0,b0]),Pw([a1,b0]),Pw([a1,b1]),Pw([a0,b1])],.20,cl)}}
    // белая разметка
    const LN=0xf1f3ee,Y=.24;
    const seg=(a0,b0,a1,b1,w,y=Y,cl=LN)=>{const dx=a1-a0,dz=b1-b0,L=Math.hypot(dx,dz)||1,n=Math.max(1,Math.ceil(L/7));for(let i=0;i<n;i++){const s0=i/n,s1=(i+1)/n,x0=a0+dx*s0,z0=b0+dz*s0,x1=a0+dx*s1,z1=b0+dz*s1,ux=-dz/L*w/2,uz=dx/L*w/2;
      G.poly([W2(x0+ux,z0+uz),W2(x1+ux,z1+uz),W2(x1-ux,z1-uz),W2(x0-ux,z0-uz)],y,cl)}};
    const arc=(ca,cb,r,w,y=Y,cl=LN)=>{const n=44;for(let i=0;i<n;i++){const t0=i/n*2*Math.PI,t1=(i+1)/n*2*Math.PI,p=(R,t)=>[ca+Math.cos(t)*R,cb+Math.sin(t)*R];
      G.poly([W2(...p(r+w/2,t0)),W2(...p(r+w/2,t1)),W2(...p(r-w/2,t1)),W2(...p(r-w/2,t0))],y,cl)}};
    const spot=(a,b)=>{const Q=[];for(let i=0;i<8;i++){const t=i/8*2*Math.PI;Q.push(W2(a+Math.cos(t)*.28,b+Math.sin(t)*.28))}G.poly(Q,Y,LN)};
    const a0=AC-FL,a1=AC+FL,b0=BC-FW,b1=BC+FW,w=.16;
    seg(a0,b0,a1,b0,w);seg(a0,b1,a1,b1,w);seg(a0,b0,a0,b1,w);seg(a1,b0,a1,b1,w);
    seg(AC,b0,AC,b1,w);arc(AC,BC,9.15,w);spot(AC,BC);
    for(const e of[-1,1]){const aG=AC+e*FL,inn=-e;
      const pa=aG+inn*16.5,ha=20.16,ga=aG+inn*5.5,gh=9.16;
      seg(aG,BC-ha,pa,BC-ha,w);seg(aG,BC+ha,pa,BC+ha,w);seg(pa,BC-ha,pa,BC+ha,w);
      seg(aG,BC-gh,ga,BC-gh,w);seg(aG,BC+gh,ga,BC+gh,w);seg(ga,BC-gh,ga,BC+gh,w);
      spot(aG+inn*11,BC);
    }
    // ворота
    const k=new K(C,PCX,PCZ,RY,[PCX,PCZ]),wh=0xf6f7f4,gy=.16;
    for(const e of[-1,1]){const aG=AC+e*FL,dd=e*2.0;
      for(const s of[-1,1]){k.box(aG,gy,BC+s*3.66,.14,2.44,.14,wh,{m:'stuc'});k.box(aG+dd,gy,BC+s*3.66,.1,1.72,.1,0xd6d9d8,{m:'stuc'});
        G.beam(k.p(aG,gy+2.62,BC+s*3.66),k.p(aG+dd,gy+1.72,BC+s*3.66),.07,wh);
        G.beam(k.p(aG+dd,gy+.05,BC+s*3.66),k.p(aG,gy+.05,BC+s*3.66),.07,wh)}
      k.box(aG,gy+2.44,BC,.14,.14,7.32+.14,wh,{m:'stuc'});
      G.beam(k.p(aG+dd,gy+1.72,BC-3.66),k.p(aG+dd,gy+1.72,BC+3.66),.07,wh);
      G.beam(k.p(aG+dd,gy+.05,BC-3.66),k.p(aG+dd,gy+.05,BC+3.66),.07,wh);
    }
    // прожекторные мачты по углам территории
    for(const[a,b]of MASTS){const H=26,q=k.p(a,0,b),dr=Math.atan2(PCX-q[0],PCZ-q[2])-RY;
      k.box(a,0,b,2.2,.5,2.2,0x9ea5aa,{m:'stuc'});
      k.box(a,0,b,1.5,H,1.5,0xbcc2c7,{tw:.3,td:.3,m:'stuc'});
      k.box(a,H-.1,b,2.8,.3,2.8,0x9ea5aa,{m:'stuc'});
      k.box(a,H+.2,b,8.6,3.4,.6,0x8c959c,{r:dr,m:'stuc'});
      const at=(x,z)=>[a+x*Math.cos(dr)+z*Math.sin(dr),b-x*Math.sin(dr)+z*Math.cos(dr)];
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){const[da,db]=at(-2.7+i*1.8,.36);k.box(da,H+.72+j*.95,db,1.35,.72,.16,0xfff3bf,{r:dr,m:sm})}
      C.addCyl(q[0],q[2],1.3);
    }
  });
}
/** Низкая трибуна: ступени-террасы с сиденьями, задняя стена, торцы */
function stand(C,b,o){
  const{a0,a1,bIn,bOut,rows,rise,h0}=o,s=Math.sign(bOut-bIn),L=a1-a0,ac=(a0+a1)/2,D=Math.abs(bOut-bIn),dR=D/rows;
  const k=new K(C,PCX,PCZ,RY,b.c),bBack=bOut-s*.22,top=i=>h0+(i+1)*rise,Hw=top(rows-1)+.75;
  for(let i=0;i<rows;i++){
    const bf=bIn+s*i*dR,bc=(bf+bBack)/2,d=Math.abs(bBack-bf),y=top(i);
    k.box(ac,0,bc,L,y,d,i%2?0xd0d3d5:0xc7cacd,{m:'stuc'});
    k.box(ac,y,bf+s*dR*.55,L-4,.44,.42,i%4===3?0xe7eaec:0x2f63a8,{m:'stuc'});
  }
  // передняя полоса и бортик
  k.box(ac,.45,bIn-s*.05,L-1,1.0,.1,0x305f9f,{m:'stuc'});
  k.box(ac,top(0)-.12,bIn-s*.03,L+.1,.12,.2,0xf0f2f3,{m:'stuc'});
  // задняя стена с козырьком и защитным экраном
  k.box(ac,0,bOut-s*.1,L,Hw,.2,0xdfe0dd,{m:'stuc'});
  k.box(ac,Hw,bOut-s*.1,L+.12,.2,.36,0xb6bbc0,{m:'stuc'});
  k.box(ac,Hw+.2,bOut-s*.1,L-3,1.0,.06,0x9fb4c6,{m:'stuc'});
  // торцы
  for(const aE of[a0+.15,a1-.15]){k.box(aE,0,(bIn+bOut)/2,.3,Hw-.1,D,0xdfe0dd,{m:'stuc'});k.box(aE,Hw-.1,(bIn+bOut)/2,.4,.2,D+.1,0xb6bbc0,{m:'stuc'})}
  // ворота снаружи
  for(const a of[a0+16,a1-16])k.box(a,0,bOut+s*.12,3.0,2.6,.1,0x3a434c,{m:'stuc'});
  // комментаторская кабина
  if(o.press){const bpc=bOut-s*2.2,y=top(rows-1);
    k.box(ac,y,bpc,12,2.5,2.4,0xe3e5e6,{m:'stuc'});
    k.box(ac,y+.7,bpc-s*1.22,10.6,1.45,.1,0x3b5a7c,{m:'stuc'});
    k.box(ac,y+2.5,bpc,12.6,.22,2.9,0xc9ccd0,{m:'stuc'});
  }
}
/** Пристройка ДЮСШ вдоль бульвара Доменщиков: вход с южного торца */
function annex(C){
  const fam=0xe6dfce,trim=0xf2ede1,blue=0x2e5d96,south=e=>e.nx*(-UX)+e.nz*(-UZ)>.8;
  house(C,3917,{h:8.6,col:fam,flat:1,base:[1.05,0x9ea3a6],bands:[[4.12,.34,.18,blue],[8.0,.35,.24,trim]],corn:[.6,.45,trim],step:3.6,
    floors:[{y:1.5,w:1.9,h:2.25,t:'wide',fr:.14,fc:0xf5f1e7,d:.12},{y:5.0,w:1.6,h:2.05,t:'rect',fr:.14,fc:0xf5f1e7,d:.1}],
    pass:(a,L,e,f)=>south(e)&&f.y<3&&Math.abs(a-L/2)<7.4,
    face:(k,L,e)=>{
      if(!south(e)||L<20)return;
      const c=L/2;
      k.plate(c,0,13.4,4.1,.32,blue,'stuc');
      for(const d of[-3.9,0,3.9])k.win(c+d,.28,3.0,2.95,'grid',{b:.34,fr:0,tint:0x8ab4e6,lit:.85});
      k.plate(c,3.9,14.2,.44,3.0,trim,'stuc');
      for(const s of[-1,1])k.box(c+s*5.9,0,2.6,.36,3.9,.36,trim,{m:'stuc'});
      k.box(c,0,1.7,14.6,.26,3.4,0xa5a9ac,{m:'stuc'});
      for(let u=-13;u<=13;u+=2.6)k.box(c+u,8.6,.16,.14,2.5,.14,0x8f979d,{m:'stuc'});
      k.text('СТАДИОН «МЕТАЛЛУРГ»',c,10.45,.3,31,3.1,null,'#27568f',1.3);
    }});
}
export function buildStadium(C,part,b){
  if(part==='w'){field(C);stand(C,b,{a0:-68,a1:72.6,bIn:-50,bOut:-67,rows:6,rise:.72,h0:1.05,press:1})}
  else if(part==='e')stand(C,b,{a0:-66,a1:72,bIn:45,bOut:63,rows:6,rise:.72,h0:1.05});
  else if(part==='a')annex(C);
}
