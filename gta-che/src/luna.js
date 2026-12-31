import {K,N as NORTH,S as SOUTH,face,house} from './kit.js';
import {cv,tex} from './textures.js';
import {rng} from './geo.js';
/* Магазин «Луна» на проспекте Победы (59.124252, 37.976520), по фотографии от Бориса: два крыла с белым сайдингом,
   между ними фронтон с росписью и жёлтой луной, на крыше объёмные буквы. Контур — дом 2897 с карты. */
const RY=Math.atan2(-.2425,.97),W=15.7,D=10.1,RED=0x6a2230,WH=0xecebe6;
/** Роспись фронтона: трапеция, завитки и луна с лицом */
function mural(){const[c,g]=cv(1024,512),r=rng(14),C=['#e9b4d6','#c79ad8','#8f86b8','#d23a86','#f0d3e6','#a9a2c8','#b978c4'];g.beginPath();g.moveTo(0,512);g.lineTo(425,6);g.lineTo(599,6);g.lineTo(1024,512);g.closePath();g.save();g.clip();g.fillStyle=C[0];g.fillRect(0,0,1024,512);
  g.lineJoin=g.lineCap='round';for(let i=0;i<60;i++){const x=r()*1024,y=r()*512,s=40+r()*70,a=r()*6.28,P=(u,v)=>[x+Math.cos(a)*u*s-Math.sin(a)*v*s,y+Math.sin(a)*u*s+Math.cos(a)*v*s];g.beginPath();g.moveTo(...P(-1,0));g.bezierCurveTo(...P(-.8,-1),...P(.2,-.9),...P(.3,-.1));g.bezierCurveTo(...P(.4,.5),...P(1.1,0),...P(1,.7));g.bezierCurveTo(...P(.4,1.1),...P(-.5,.1),...P(-1,0));g.fillStyle=C[r()*C.length|0];g.fill();g.lineWidth=5;g.strokeStyle='#2c2140';g.stroke()}
  g.lineWidth=5;for(let i=0;i<14;i++){const x=80+r()*860,y=230+r()*260;for(let k=0;k<3;k++){const a=k*1.047+.3;g.beginPath();g.moveTo(x-Math.cos(a)*13,y-Math.sin(a)*13);g.lineTo(x+Math.cos(a)*13,y+Math.sin(a)*13);g.stroke()}}
  g.save();g.translate(520,205);g.rotate(.06);g.beginPath();g.ellipse(0,0,98,142,0,0,7);g.fillStyle='#f0d52e';g.fill();g.lineWidth=10;g.strokeStyle='#2a2318';g.stroke();g.lineWidth=8;const L=f=>{g.beginPath();f();g.stroke()};
  L(()=>{g.moveTo(-62,-34);g.quadraticCurveTo(-36,-66,-8,-36);g.quadraticCurveTo(-10,0,8,28);g.quadraticCurveTo(-4,42,-20,32)});L(()=>g.ellipse(-36,-22,17,10,0,0,7));L(()=>{g.moveTo(20,-34);g.quadraticCurveTo(42,-14,66,-36)});L(()=>{g.moveTo(22,-56);g.quadraticCurveTo(44,-72,66,-56)});L(()=>{g.moveTo(-44,58);g.quadraticCurveTo(6,104,54,46)});g.fillStyle='#2a2318';g.beginPath();g.arc(-34,-22,7,0,7);g.fill();g.restore();
  g.restore();g.lineWidth=16;g.strokeStyle='#ece9e2';g.stroke();return tex(c)}
/** Пухлые буквы на крыше */
function letters(f){const[c,g]=cv(1024,256);g.font='900 200px "Arial Black",Arial,sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';g.lineWidth=26;g.fillStyle=g.strokeStyle=f;['Л','У','Н','А'].forEach((s,i)=>{g.save();g.translate(140+i*248,206+(i===1?10:0));g.scale(1.24,1);g.strokeText(s,0,0);g.fillText(s,0,0);g.restore()});return tex(c)}
function script(){const[c,g]=cv(1024,192);g.font='italic 700 176px Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=g.strokeStyle='#5a2a68';g.lineWidth=3;g.fillText('Продукты',512,92,980);g.strokeText('Продукты',512,92,980);return tex(c)}
/** Тёмное стекло, за ним угадываются полки с товаром */
function glass(seed){const r=rng(seed),[c,g]=cv(512),q=g.createLinearGradient(0,0,0,512);q.addColorStop(0,'#5d7a80');q.addColorStop(.35,'#2c3d42');q.addColorStop(1,'#182226');g.fillStyle=q;g.fillRect(0,0,512,512);const C=['#c04a3a','#d8a040','#5a9a5a','#4a78b0','#d8d0c0','#a05a90'];
  for(let s=0;s<4;s++){const y=170+s*88;g.fillStyle='rgba(255,220,150,.28)';g.fillRect(0,y-62,512,62);g.globalAlpha=.6;for(let x=4;x<508;){const w=12+r()*20,h=26+r()*28;g.fillStyle=C[r()*6|0];g.fillRect(x,y-h,w,h);x+=w+3}g.globalAlpha=1;g.fillStyle='rgba(230,225,210,.6)';g.fillRect(0,y,512,5)}
  g.fillStyle='rgba(210,235,250,.16)';for(const x of[40,300]){g.beginPath();g.moveTo(x+90,0);g.lineTo(x+170,0);g.lineTo(x+30,512);g.lineTo(x-50,512);g.fill()}return tex(c)}
/** Реклама на торце: букет подсолнухов и подарок, без настоящих марок */
function advert(){const[c,g]=cv(1024,384);g.fillStyle='#6cbdea';g.fillRect(0,0,1024,384);g.fillStyle='#d9eefa';for(const[x,y,a]of[[180,60,120],[640,40,160],[60,250,90]]){g.beginPath();g.ellipse(x,y,a,30,0,0,7);g.fill()}
  g.fillStyle='#6b6a70';g.beginPath();g.ellipse(210,330,110,190,0,0,7);g.fill();g.fillStyle='#2f8a6a';g.beginPath();g.ellipse(390,350,80,160,0,0,7);g.fill();for(const[x,y,h,s]of[[215,100,'#4a3426','#e0ae88'],[375,150,'#a8683a','#ecc0a0']]){g.fillStyle=h;g.beginPath();g.arc(x,y-8,50,0,7);g.fill();g.fillStyle=s;g.beginPath();g.ellipse(x,y+8,34,42,0,0,7);g.fill()}
  for(const[x,y]of[[250,250],[310,225],[365,260],[270,310],[335,315],[300,270]]){g.fillStyle='#f08a1c';for(let k=0;k<14;k++){const a=k*.449;g.beginPath();g.ellipse(x+Math.cos(a)*27,y+Math.sin(a)*27,15,8,a,0,7);g.fill()}g.fillStyle='#5a2a14';g.beginPath();g.arc(x,y,16,0,7);g.fill()}
  g.fillStyle='#14181c';g.fillRect(480,96,544,62);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.font='700 46px Arial,sans-serif';g.fillText('НОВАЯ КОЛЛЕКЦИЯ',752,128,510);g.fillStyle='#7a1f3c';g.font='900 120px Arial,sans-serif';g.fillText('500',660,226);g.font='900 52px Arial,sans-serif';g.fillText('МАРОК В ПОДАРОК',752,312,500);g.fillStyle='#fff';g.fillRect(0,352,1024,32);return tex(c)}
/** Витрина в цветных рамах */
function pane(q,a,y,w,H,t,n,low,cl=RED){q.text(t,a,y+H/2,.05,w,H,'#000','#fff',1.1);const R=(u,v,W2,H2)=>q.plate(u,v,W2,H2,.1,cl);R(a,y-.05,w+.1,.1);R(a,y+H-.05,w+.1,.1);for(let i=0;i<=n;i++)R(a-w/2+w*i/n,y,.1,H);if(low)R(a,y+low,w,.08)}
export function buildLuna(C,b){const k=new K(C,b.center[0],b.center[1],RY,b.center),f=D/2,h=W/2,G=2.6,Y=2.6,T=3.5,r=rng(9);
  k.block(0,0,W,D,0,Y+.1,0xdedbd2,'plain');const F=[[0,f,0,W],[h,0,Math.PI/2,D],[0,-f,Math.PI,W],[-h,0,-Math.PI/2,D]].map(([u,v,q])=>k.sub(u,v,q)),[S,Ea,N,We]=F;
  // козырёк из белого сайдинга вокруг обоих крыльев
  const wing=(a0,a1)=>{const w=a1-a0,a=(a0+a1)/2,ov=.55;k.box(a,Y,.0,w,T-Y,D+ov*2,WH);for(let y=Y+.02;y<T;y+=.15){k.box(a,y,0,w+.03,.022,D+ov*2+.03,0xa9a9a6)}k.box(a,T-.03,0,w+.08,.09,D+ov*2+.08,WH);k.box(a,T+.05,0,w-.1,.12,D+ov*2-.1,0xf0f5fa,{tw:.98,td:.98})};
  wing(-h-.55,-G);wing(G,h+.55);
  const g1=glass(4),g2=glass(11);
  // правое крыло: ребристая белая стенка и витрина; левое: витрина и гладкая стенка
  S.plate(3.25,0,1.3,Y,.1,WH);for(let a=2.7;a<3.9;a+=.14)S.plate(a,0,.06,Y,.15,0xd2d1cc);pane(S,5.75,.12,3.6,Y-.2,g1,2,.62);S.plate(h-.12,0,.3,Y,.12,RED);
  S.plate(-3.2,0,1.2,Y,.12,0xf2f1ed);pane(S,-5.75,.12,3.8,Y-.2,g2,3,.62);S.plate(-h+.05,0,.14,Y,.1,RED);
  // середина: стеклянный вход под фронтоном
  const M=S.sub(0,.12);S.plate(0,0,G*2,3.3,.12,0x30282a);pane(M,-1.6,.12,1.9,Y-.2,g2,2,.62);pane(M,1.65,.12,1.8,Y-.2,g1,2,.62);pane(M,0,Y+.02,G*2-.1,.6,g1,4);
  M.plate(.02,.1,1.2,2.3,.06,RED);M.text(glass(7),.02,1.62,.075,.92,1.35,'#000','#fff',1.2);M.plate(.02,.2,.92,.62,.09,0x9a2432);M.box(.4,1.15,.14,.05,.4,.06,0xd8dadc);M.text('ФРУКТЫ',-1.6,2.93,.13,1.3,.32,'#f2b21c','#b02a20',1);M.text('ОТКРЫТО',-.75,2.4,.16,1.1,.24,'#2a3a9a','#fff',1.6);
  for(const s of[-1,1])S.plate(s*(G-.02),0,.12,3.3,.3,0x8a3a78);k.box(0,-.2,f+.95,3.4,.3,1.5,0x9b9890);
  k.box(0,Y,0,G*2+.1,.75,D-.1,0xdedbd2);
  // фронтон с росписью и двускатная крыша со срезанным коньком до задней стены
  const y0=3.25,y1=5.85,t=.45,B=f+.3,Z=-f-.1;for(const z of[B-.02,Z]){const q=z>0?1:-1,g=G+.11,V=[[-g*q,y0-.06,z],[g*q,y0-.06,z],[t*q,y1+.05,z],[-t*q,y1+.05,z]];k.quad(...V,z>0?0xd9a8cc:WH)}
  S.text(mural(),0,(y0+y1)/2,.32,G*2,y1-y0,null,'#fff',.45);const e=.12,A=B+.12;for(const s of[-1,1]){const p=[s*(G+e),y0-.06,A],q=[s*(G+e),y0-.06,Z],u=[s*t,y1+.06,Z],v=[s*t,y1+.06,A];s>0?k.quad(p,q,u,v,0xe6dfce):k.quad(q,p,v,u,0xe6dfce);
    for(const z of[1.2,-1.4,-4]){const P=(m,d)=>[s*(G+e+(t-G-e)*m),y0-.02+(y1-y0+.1)*m+.03,z+d],X=[P(0,.03),P(0,-.03),P(1,-.03),P(1,.03)];s>0?k.quad(...X,0xb8b2a4):k.quad(X[1],X[0],X[3],X[2],0xb8b2a4)}}
  k.box(0,y1+.02,(A+Z)/2,t*2+.1,.12,A-Z,0xf0f5fa);k.box(0,3.2,f+.2,G*2+.1,.09,.3,0x8a3a78);
  // «Луна» и «Продукты» на обоих крыльях
  const yel=letters('#f2c91a'),blu=letters('#2b4a9c'),pr=script();for(const s of[-1,1]){const a=s*(G+h+.55)/2;for(let i=0;i<6;i++)S.text(blu,a,T+.72,.12+i*.035,3.7,.925,null,'#fff',1);S.text(yel,a,T+.72,.335,3.7,.925,null,'#fff',2.2);for(const u of[-1.35,-.45,.45,1.35])S.box(a+u,T,.18,.05,.35,.05,0x6a6e72);S.text(pr,a,(Y+T)/2,.58,3.9,.73,null,'#fff',.9);
    for(let i=0;i<20;i++){const u=a+(r()-.5)*5.2,l=.08+r()*.22;S.quad([u-.02,Y,.55],[u,Y-l,.55],[u+.02,Y,.55],[u+.02,Y,.55],0xcfe6f4)}}
  // торец с рекламой, задняя стена с дверью и рёбрами
  Ea.text(advert(),.2,1.38,.08,D-1.2,2.3,'#000','#fff',.7);Ea.plate(-D/2+.12,0,.26,Y,.1,RED);Ea.plate(D/2-.1,0,.2,Y,.1,RED);
  for(const[q,L]of[[N,W],[We,D]])for(let a=-L/2+.3;a<L/2;a+=.6)q.plate(a,0,.05,Y,.03,0xb9b6ad);N.plate(-3,.1,1.1,2.1,.07,0x6d7a86);N.box(-3,-.2,.5,1.5,.3,1,0x8d8a84);
  // кондиционер, урна, оранжевый ларёчек с зелёной крышей
  k.box(6.6,T+.1,-2.6,.95,.75,.5,0xe2e2de);k.plate(6.6,T+.22,.55,.5,.03,0x3a4044,null,-2.35);k.rev(2.5,.02,f+.95,[[.2,0],[.3,.6],[.32,.63],[.24,.55],[.01,.45]],12,0x7d8488);
  k.box(-8.9,-.2,f-.2,1.3,2.1,1,0xe8701c);k.box(-8.9,1.9,f-.2,1.6,.22,1.3,0x2f7a4a,{tw:.8,td:.8});const O=k.sub(-8.9,f+.3);O.plate(.1,1,.8,.6,.03,0xf0ede4);O.plate(.1,.25,.9,.5,.03,0xc85a14);
  const P=k.rect(-8.9,f-.2,1.3,1);P.forEach((p,i)=>{const q=P[(i+1)%4];C.pendWalls.push([...p,...q,2.1])});
}
/** «Караван» напротив «Луны» (дом 2896): ряд одноэтажных павильонов. Фотографии нет, вывески общие */
export function buildKaravan(C,b){const H=3.6,Y=2.65;house(C,2896,{h:H,m:'plain',col:0xdedbd2,flat:1,base:[.3,0x8d8a84],corn:[H-Y,.35,WH],bands:[[Y+.3,.03,.37,0xa9a9a6],[Y+.6,.03,.37,0xa9a9a6]]});
  const{k,L}=face(C,2896,NORTH),U=[['ХЛЕБ','#a0522a',0x7a3a22],['ЦВЕТЫ','#1f7a48',0x1f5a3a],['КАРАВАН','#c0561c',0x6a3a1c],['ПРОДУКТЫ','#27509a',0x26406e],['ОБУВЬ','#7a2f62',0x5a2448]],w=L/U.length,gl=[glass(21),glass(22)];
  U.forEach(([s,bg,fr],i)=>{const a=w*(i+.5),big=i===2;k.text(s,a,(Y+H)/2,.4,w*(big?.8:.62),big?.86:.7,bg,'#fff',1.5);for(const m of[-1,1])pane(k,a+m*w*.29,.35,w*.32,Y-.5,gl[(i+(m>0))&1],2,0,fr);
    k.plate(a,.1,1.5,2.4,.1,0xecebe6);k.plate(a,.12,1.26,2.26,.13,fr);k.plate(a,.95,.86,1.2,.15,0x33454c);k.box(a+.45,1,.2,.05,.4,.06,0xd8dadc);k.box(a,-.25,.75,2.2,.35,1.4,0x9b9890);k.plate(w*i+.08,0,.16,Y,.12,fr)});k.plate(L-.08,0,.16,Y,.12,U[4][2]);
  const q=face(C,2896,SOUTH);for(let a=6;a<q.L-3;a+=11){q.k.plate(a,.1,1.1,2.1,.07,0x6d7a86);q.k.box(a,-.2,.5,1.5,.3,1,0x8d8a84)}}
