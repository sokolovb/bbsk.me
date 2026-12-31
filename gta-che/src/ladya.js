import * as T from 'three';
import {Geo,rng,mul,lerp,clamp,col} from './geo.js';
import {E} from './relief.js';
/** Травяная ладья на кольце Архангельской и Краснодонцев. Размеры сняты с фотографий: корпус 9,2 × 3,9 м, клумба 14,5 м, мачта 10,8 м */
const LEN=4.6,HW=1.95,BASE=.45,SNOW=0xeef4fa,mix=(a,b,t)=>{a=col(a);b=col(b);return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]},smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/** Середина кольца: центр масс замкнутой дороги рядом с точкой и радиус островка внутри неё */
function ring(C,x,z){for(const w of C.ways){const q=w.vertexIds;if(q.length<9||q[0]!==q[q.length-1])continue;let A=0,X=0,Z=0;for(let i=0;i<q.length-1;i++){const a=C.vx(q[i]),b=C.vz(q[i]),c=C.vx(q[i+1]),d=C.vz(q[i+1]),k=a*d-c*b;A+=k;X+=(a+c)*k;Z+=(b+d)*k}X/=3*A;Z/=3*A;if(Math.hypot(X-x,Z-z)>25)continue;let r=1e9;for(const v of q)r=Math.min(r,Math.hypot(C.vx(v)-X,C.vz(v)-Z));return[X,Z,r-w.width/2]}return null}
/** Полотнище паруса (волны и чайки) и шесть щитов со зверями на одном холсте */
function cloth(){const c=document.createElement('canvas');c.width=512;c.height=1024;const g=c.getContext('2d'),r=rng(5);
  const B=['#d9a92c','#3f86b8','#b5665c','#3f86b8','#d08a35','#3f86b8','#d3a22c'],Y=[0,120,290,440,580,745,880,1024];B.forEach((f,i)=>{g.fillStyle=f;g.beginPath();g.moveTo(0,1024);g.lineTo(0,Y[i]);for(let k=0;k<5;k++)g.quadraticCurveTo(k*51+25,Y[i]-(i?46:0),k*51+51,Y[i]);g.lineTo(256,1024);g.fill()});
  for(let i=0;i<9;i++){const x=r()*256,w=8+r()*18,q=g.createLinearGradient(x-w,0,x+w,0);q.addColorStop(0,'rgba(20,20,40,0)');q.addColorStop(.5,'rgba(20,20,40,.2)');q.addColorStop(1,'rgba(20,20,40,0)');g.fillStyle=q;g.fillRect(x-w,0,w*2,1024)}
  g.strokeStyle='#f6f4ee';g.lineCap='round';g.lineWidth=11;for(const[x,y,s]of[[92,372,1],[165,340,1.15],[176,640,1.2]]){g.beginPath();g.moveTo(x-46*s,y-18*s);g.quadraticCurveTo(x-20*s,y-34*s,x,y+6*s);g.quadraticCurveTo(x+16*s,y-40*s,x+46*s,y-36*s);g.stroke()}
  const F=[['#7fb04a','#e8d9a0'],['#4aa3cf','#a5402f'],['#c8743a','#2b4f94'],['#8fbf5a','#d6a63a'],['#e4c96a','#2f7f96'],['#63b7d8','#f0ede2']];
  F.forEach(([f,a],i)=>{const x=262+i%2*125,y=8+(i>>1)*170;g.save();g.translate(x,y);const S=()=>{g.beginPath();g.moveTo(4,14);g.quadraticCurveTo(30,20,58,2);g.quadraticCurveTo(86,20,112,14);g.lineTo(112,96);g.quadraticCurveTo(106,132,58,156);g.quadraticCurveTo(10,132,4,96);g.closePath()};S();g.fillStyle=f;g.fill();g.save();g.clip();g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.moveTo(58,80);for(let k=0;k<12;k++){const t=k/12*6.283;k%2?g.lineTo(58+Math.cos(t)*130,80+Math.sin(t)*130):(g.moveTo(58,80),g.lineTo(58+Math.cos(t)*130,80+Math.sin(t)*130))}g.fill();
    g.fillStyle=a;const o=(X,Y,A,b,t=0)=>{g.beginPath();g.ellipse(X,Y,A,b,t,0,7);g.fill()};if(i===5||i===1){o(58,82,15,30,.3);o(66,48,11,10);o(34,72,30,9,.7);o(84,86,30,9,-.8);o(50,116,9,16,.4)}else{o(56,84,29,15,-.12);o(86,60,13,11);o(80,72,12,14);for(const q of[34,46,68,78])g.fillRect(q,90,7,30);g.lineWidth=6;g.strokeStyle=a;g.beginPath();g.moveTo(30,80);g.quadraticCurveTo(12,60,26,44);g.stroke()}g.restore();S();g.lineWidth=9;g.strokeStyle='#27477f';g.stroke();g.restore()});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function buildLadya(C){const o=ring(C,3417,-1044);if(!o){console.error('ладья: кольцо не найдено');return}const[x,z,R]=o,d=C.d;
  // на настоящем островке голый газон: ладью видно со всех въездов
  const t=d.trees,keep=[];for(let i=0;i<t.length;i+=3)if(Math.hypot(t[i]-x,t[i+1]-z)>R)keep.push(t[i],t[i+1],t[i+2]);d.trees=keep;
  // клумба ровная: верх по самой высокой точке земли под ней, борт уходит в землю
  let top=E(x,z),low=top;for(let i=0;i<24;i++)for(const r of[3.6,7.3]){const e=E(x+Math.sin(i*.2618)*r,z+Math.cos(i*.2618)*r);top=Math.max(top,e);low=Math.min(low,e)}
  const fx=.875,fz=.484,ang=Math.atan2(fx,fz),P=(u,v,y)=>[x+fx*u+fz*v,y,z+fz*u-fx*v],r=rng(35);C.ladya={x,z,R,top,low,ang};
  C.lift(()=>top,()=>{const G=C.geo(x,z,'plain'),B=(u,v,y,w,h,q,c,tw=1,td=1)=>{const p=P(u,v,y);G.box(...p,w,h,q,c,ang,tw,td)},M=(...a)=>G.beam(...a);
    // четырёхугольник лицом от точки c (или к ней)
    const Q=(a,b,c,e,color,m,s=1)=>{const n=[(b[1]-a[1])*(e[2]-a[2])-(b[2]-a[2])*(e[1]-a[1]),(b[2]-a[2])*(e[0]-a[0])-(b[0]-a[0])*(e[2]-a[2]),(b[0]-a[0])*(e[1]-a[1])-(b[1]-a[1])*(e[0]-a[0])],k=(n[0]*(a[0]+c[0]-2*m[0])+n[1]*(a[1]+c[1]-2*m[1])+n[2]*(a[2]+c[2]-2*m[2]))*s;const f=typeof color==='function'?color((k<0?-1:1)*n[1]/(Math.hypot(...n)||1)):color;k<0?G.quad(e,c,b,a,f):G.quad(a,b,c,e,f)};
    // клумба: бирюзовый борт, снег, из-под снега торчат сухие цветы
    const sk=low-top-.5;G.lathe(x,0,z,[[7.3,sk],[7.3,.3],[7.05,.3],[7.05,.2]],40,j=>j===1?SNOW:0x2f8f86);G.lathe(x,0,z,[[7.05,.23],[5.4,.46],[3,.62],[.01,.62]],32,j=>[SNOW,0xe6eef6,SNOW][j]);
    for(let i=0;i<150;i++){const a=r()*6.283,q=5+r()*1.85,X=x+Math.sin(a)*q,Z=z+Math.cos(a)*q,h=.14+r()*.16,y=lerp(.46,.25,(q-5)/1.85);G.box(X,y-.05,Z,.05,h,.05,0x6a5b3c,r()*3);G.box(X,y+h-.06,Z,.13,.09,.13,[0x7a5a9c,0x9a86b4,0xb9a24a,0x6f8a4a][i&3],r()*3,.6,.6)}
    // корпус: травяной «башмак», борта низкие посередине, оконечности подняты и закрыты сверху
    const HT=s=>{const a=Math.abs(s);return(2.95+(s>0?.55:.3)*smooth(.3,.7,a))*Math.pow(Math.max(0,1-Math.pow(a,5)),.42)},WD=s=>HW*Math.pow(Math.max(0,1-Math.pow(Math.abs(s),2.8)),.5),CUT=s=>{const a=Math.abs(s),e=s>0?.4:.46;return a<e-.16?1.78:1.78+4*Math.pow((a-e+.16)/.44,1.7)};
    const f=h=>h<.45?lerp(.76,1,Math.sin(h/.45*1.571)):Math.sqrt(Math.max(0,1-Math.pow((h-.45)/.55,2.3))),N=30,K=9,S=[];
    for(let i=0;i<=N;i++){const s=-Math.cos(i/N*Math.PI)*.999,H=Math.max(.02,HT(s)),g=Math.min(H,CUT(s)),w=WD(s),row=[];for(let k=0;k<=K;k++){const y=g*Math.sin(k/K*1.5708);row.push([y+BASE,w*f(y/H)])}S.push({u:s*LEN,row,open:g<H-.01,g})}
    const grass=ny=>{const n=.82+r()*.36;return ny>.8?mix(SNOW,0x5d7a3a,.08*n):mix(mul(0x46652a,n),SNOW,clamp((ny-.35)*1.1,0,.45))};
    for(let i=0;i<N;i++){const a=S[i],b=S[i+1],m=P((a.u+b.u)/2*.8,0,1.4);for(const v of[-1,1])for(let k=0;k<K;k++){const q=(s,j,e=0)=>P(s.u*(1-e*.03),v*Math.max(0,s.row[j][1]-e),s.row[j][0]-(e?.04:0)),A=[q(a,k),q(b,k),q(b,k+1),q(a,k+1)];Q(...A,grass,m);Q(q(a,k,.14),q(b,k,.14),q(b,k+1,.14),q(a,k+1,.14),0x33291d,m,-1);
        if(k===K-1&&(a.open||b.open))G.quad(...(v>0?[q(a,K),q(b,K),q(b,K,.14),q(a,K,.14)]:[q(b,K),q(a,K),q(a,K,.14),q(b,K,.14)]),SNOW)}
      // земля внутри, под снегом
      const D=s=>Math.max(0,WD(s.u/LEN)*.96-.1);if(Math.abs(a.u)<3.7&&Math.abs(b.u)<3.7)Q(P(a.u,-D(a),1.62),P(b.u,-D(b),1.62),P(b.u,D(b),1.62),P(a.u,D(a),1.62),0xdfe8f0,P(a.u,0,0))}
    // лохматая трава на бортах
    for(let i=0;i<1500;i++){const s=-.93+r()*1.86,H=HT(s),y=.12+r()*Math.min(CUT(s),H*.72),v=(r()<.5?-1:1),w=WD(s)*f(y/H),l=.2+r()*.24,u=s*LEN,a=P(u-.028,v*w,y+BASE),b=P(u+.028,v*w,y+BASE),c=P(u+(r()-.5)*.1,v*(w+.07),y+BASE-l),h=mul([0x4d6b28,0x5a7634,0x3c5a22,0x74803f][i&3],.9+r()*.3);G.tri(a,b,c,h);G.tri(b,a,c,h)}
    // жёлтая кромка форштевня
    {let p=null;for(let k=0;k<=10;k++){const s=.999-.36*(k/10)**2,q=P(s*LEN+.05*(1-k/10),0,BASE+HT(s)*(k<4?.25+k*.19:1)+.02);if(p&&k>1)M(p,q,.07,0xd9b93a);p=q}}
    // носовой дракон: зелёная чешуйчатая шея, жёлтая голова с открытой пастью
    const n0=BASE+HT(.62)-.12,U=.62*LEN,YL=0xd8bd45,GR=0x2f8a55;for(let k=0;k<5;k++)B(U+.02*k*k*.4,0,n0+k*.17,.46-k*.03,.17,.5-k*.035,k%2?GR:0x3f9c62);for(let k=0;k<5;k++)B(U+.26+.01*k*k,0,n0+k*.17+.03,.26,.1,.05,YL);
    const hy=n0+.82;B(U+.02,0,hy,.46,.42,.56,YL,.86,.86);B(U+.56,0,hy+.2,.36,.2,.72,YL,.7,.94);B(U+.5,0,hy-.06,.32,.11,.66,0xc4a636);B(U+.5,0,hy+.05,.24,.03,.56,0xa8322a);B(U+.84,0,hy+.38,.3,.09,.16,YL,.7,.6);for(const v of[-1,1]){B(U+.12,v*.2,hy+.36,.12,.15,.2,0xf2efe4);B(U+.19,v*.235,hy+.4,.07,.08,.09,0x15181a);B(U-.24,v*.15,hy+.34,.07,.24,.09,0x3f9c62,.3,.3);for(let k=0;k<5;k++){B(U+.34+k*.12,v*.13,hy+.05,.045,.1,.05,0xf6f3ea,.3,.3);B(U+.36+k*.11,v*.12,hy+.13,.04,.08,.045,0xf6f3ea,1,1)}}for(let k=0;k<4;k++)B(U-.28,0,hy-.6+k*.24,.06,.16,.14,YL,.4,.3);B(U,0,hy+.42,.36,.05,.44,SNOW,.8,.8);B(U+.55,0,hy+.4,.22,.03,.4,SNOW,.8,.8);
    // мачта, рея, растяжка к корме, вымпел
    const mu=-.35,yd=9.35,ya=ang+.9,yx=Math.sin(ya),yz=Math.cos(ya),m0=P(mu,0,0);G.lathe(m0[0],1.4,m0[2],[[.1,0],[.06,9.35]],8,0xcfd2d2);G.lathe(m0[0],10.72,m0[2],[[.01,0],[.13,.12],[.13,.2],[.01,.32]],8,0xe8c050);const Y=k=>[m0[0]+yx*k,yd,m0[2]+yz*k];M(Y(-1.15),Y(1.15),.09,0x6b4a34);M([m0[0],yd+.02,m0[2]],P(-3.1,0,BASE+HT(-3.1/LEN)-.04),.025,0x5a5f62);
    {const p=(u,y,o=0)=>P(mu+.06+u,o,y);let a=p(0,10.55),b=p(0,9.75);for(let k=1;k<=4;k++){const u=k*.32,h=.4*(1-k/4),w=.1*Math.sin(k*1.7),c=p(u,10.15+h,w),e=p(u,10.15-h,w);G.quad(b,e,c,a,0xc23a2a);G.quad(a,c,e,b,0xc23a2a);a=c;b=e}}
    // парус и щиты
    const F=new Geo,add=(a,b,c,e,uv)=>F.quad(...[a,b,c,e].map(p=>[p[0],p[1]+top,p[2]]),0xffffff,uv),n=12,W=2.1,sp=(i,s)=>{const q=i/n,bel=.62*Math.sin(q*3.1416)+.2*q,w=W/2*(1-.12*Math.sin(q*3)),cr=.16*(1-(s*s))*(.3+q);return[m0[0]+yx*s*w+yz*(.1+bel+cr),yd-.04-q*6.75,m0[2]+yz*s*w-yx*(.1+bel+cr)]};
    for(let i=0;i<n;i++)for(const[a,b]of[[-1,-.33],[-.33,.33],[.33,1]]){const u=s=>(s+1)/2*.496+.002,v0=1-i/n,v1=1-(i+1)/n;add(sp(i+1,a),sp(i+1,b),sp(i,b),sp(i,a),[u(a),v1,u(b),v1,u(b),v0,u(a),v0])}
    for(const v of[-1,1])for(let i=0;i<6;i++){const u=-2.75+i*.82,s=u/LEN,yT=2.18,yB=1.32,w=y=>v*(WD(s)*f((y-BASE)/HT(s))+.09),q=(a,y)=>P(u+a*.33,w(y)+v*.05,y),x0=(262+i%2*125)/512,x1=x0+116/512,y1=1-(8+(i>>1)*170)/1024,y0=y1-158/1024;add(q(-v,yB),q(v,yB),q(v,yT),q(-v,yT),[x0,y0,x1,y0,x1,y1,x0,y1]);
      // весло: от щита вниз и назад, лопасть лежит на клумбе
      const a=P(u,w(1.42),1.42),e=P(u-1.05,v*(HW+2.75),.86),l=P(u-1.32,v*(HW+3.45),.7);M(a,e,.075,0xb9bdc0);const h=(p,k,o)=>[p[0]+fx*k,p[1]+o,p[2]+fz*k];for(const o of[.03,-.03]){const k=[h(e,-.14,o),h(l,-.27,o),h(l,.27,o),h(e,.14,o)];Q(...k,o>0?0xe3e9ee:0x8f9599,P(u-1.2,v*(HW+3.1),o>0?-9:9))}}
    const g=F.build(),tx=cloth(),me=new T.Mesh(g,new T.MeshLambertMaterial({map:tx,side:T.DoubleSide,alphaTest:.5}));me.castShadow=true;me.matrixAutoUpdate=false;C.chunk(x,z).g.add(me)});
  // клумбу не переехать; стены корпуса держат пули и камеру
  for(let i=0;i<20;i++){const a=i*.31416,b=a+.31416;C.addWall(x+Math.sin(a)*7.3,z+Math.cos(a)*7.3,x+Math.sin(b)*7.3,z+Math.cos(b)*7.3,1.1)}const H=[];for(let i=0;i<12;i++){const a=i/12*6.283,p=P(Math.cos(a)*LEN*.96,Math.sin(a)*HW*.95,0);H.push(p)}H.forEach((a,i)=>{const b=H[(i+1)%12];C.addWall(a[0],a[2],b[0],b[2],3)});
  C.sights['Травяная ладья']=[Math.round(x),Math.round(z)]}
