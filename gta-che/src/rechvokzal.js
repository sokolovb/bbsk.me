import {K} from './kit.js';
import {E} from './relief.js';
/** Речной вокзал: двухпалубный дебаркадер (1969–2020) у Соборной горки. Облик и размеры по фотографиям: понтон 65 × 15 м, масштаб снят по «Метеору» у борта.
    Начало высот — нижняя палуба, лёд на 1,7 м ниже */
const GR=0x23805c,DG=0x186046,WH=0xf3f5f0,RD=0xb5403a,PN=0x9dbfae,PI=Math.PI,U=3.65,WX=26.7,CX=28.4,CB=7,WB=5.2,MX=17.3;
export function buildRechVokzal(C){const k=new K(C,467,403,.122);C.lift(()=>0,()=>{
  // понтон с привальным брусом, кранцами из покрышек и кнехтами
  k.box(0,-2.7,0,65,2.62,15,0x6b7075);k.box(0,-.45,0,65.3,.3,15.3,0x4a3d33);k.box(0,-.08,0,65,.08,15,0x8d8272);
  for(const s of[-1,1]){const q=k.sub(0,0,s>0?0:PI);for(let a=-30;a<=30;a+=6){if(s<0&&Math.abs(a)<3)continue;q.ring(a,-.95,.24,.5,7.6,.22,0x1b1c1e,12,0,2*PI);q.box(a+2.6,0,7.15,.24,.38,.24,0x33383c);q.box(a+3.1,0,7.15,.24,.38,.24,0x33383c)}}
  const F=[[0,CB,1],[PI,CB,-1]];
  // стены: нижний ярус из двух частей со сквозным проходом, верхний сплошной
  const W2=(WX-2.8)/2;for(const s of[-1,1])for(const[i,{k:q,L}]of k.block(s*(2.8+W2),0,W2*2,WB*2,0,3.35,GR,'plank').entries()){if(i%2){const out=(i===1)===(s>0);if(out)for(const a of[2,5.2,8.4])q.win(a,a===5.2?.05:.95,a===5.2?1.1:.95,a===5.2?2.3:1.5,a===5.2?'door':'rect',{fr:.13,fc:WH,tint:a===5.2?0xe8ece6:0xffffff,lit:.4})}
    else for(let n=0,a=1.6;a<L-1;a+=2.45,n++)n%3===1?q.win(a,.05,1.05,2.3,'door',{fr:.13,fc:WH,tint:0xe8ece6,lit:0}):q.win(a,.95,1.05,1.55,'rect',{fr:.13,fc:WH,lit:.6})}
  // палуба второго яруса
  k.box(0,3.32,0,CX*2+.5,.33,CB*2+.5,WH);k.box(0,3.4,0,CX*2+.62,.12,CB*2+.62,DG);k.box(0,U-.02,0,CX*2+.3,.04,CB*2+.3,0x9a9284);
  for(const[i,{k:q,L}]of k.block(0,0,WX*2,WB*2,U,3.5,GR,'plank').entries()){const c=L/2;if(i%2){for(const a of[2,c,L-2])q.win(a,a===c?U+.05:U+.75,a===c?1.2:1,a===c?2.35:1.6,a===c?'door':'rect',{fr:.14,fc:WH,tint:a===c?0xe8ece6:0xffffff,lit:.6});continue}
    q.wall(c-MX,c+MX,U+3.4,8.1,0,GR,'plank');for(let a=1.55;a<=15.6*2;a+=1.55*1.12)for(const s of[-1,1]){if(a<3.4||a>WX-.9||Math.abs(a-15)<1.15)continue;q.win(c+s*a,U+.6,.95,1.95,'rect',{fr:.14,fc:WH,lit:.7})}
    for(const a of[-1.55,0,1.55])q.win(c+a,U+.06,1.25,2.75,'panes',{fr:.13,fc:WH,lit:1});q.disc(c,U+3.65,.5,.04,WH,20);q.disc(c,U+3.65,.43,.06,0xe9eee8,20);q.box(c,U+3.65,.09,.05,.32,.03,0x15181a);q.box(c+.11,U+3.63,.09,.24,.05,.03,0x15181a);
    for(const s of[-1,1])q.win(c+s*15,U+.06,1.2,2.4,'door',{fr:.14,fc:WH,tint:0xf0f2ee,lit:0})}
  // галереи: столбики с капителями, арочки, перила
  const arch=(q,a0,a1,y,b,rise,t,cl)=>{const n=6,f=u=>y-t-rise*(2*u-1)**2,w=a1-a0;for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,A=a0+w*u,B=a0+w*v;q.quad([A,f(u),b],[B,f(v),b],[B,y,b],[A,y,b],cl);q.quad([B,f(v),b-.1],[A,f(u),b-.1],[A,y,b-.1],[B,y,b-.1],cl);q.quad([A,f(u),b-.1],[B,f(v),b-.1],[B,f(v),b],[A,f(u),b],WH);q.quad([A,f(u),b+.01],[B,f(v),b+.01],[B,f(v)+.1,b+.01],[A,f(u)+.1,b+.01],WH)}},
    post=(q,a,y,h,b)=>{q.box(a,y,b,.17,h,.17,WH);q.box(a,y+h-.62,b,.27,.1,.27,WH);q.box(a,y+h-.16,b,.3,.16,.3,WH);q.box(a,y,b,.25,.3,.25,WH)},
    rail=(q,a0,a1,y,b)=>{const c=(a0+a1)/2,w=a1-a0;q.box(c,y+.14,b,w,.68,.04,PN);q.box(c,y+.86,b,w,.09,.12,WH);q.box(c,y+.06,b,w,.08,.08,WH);for(let a=a0+.4;a<a1-.1;a+=.4)q.box(a,y+.14,b,.05,.72,.07,WH)};
  const side=(q,X,b,main,gap)=>{ // X — полудлина ряда
    const n2=Math.round(X*2/1.6/2)*2,s2=X*2/n2,mid=main?2.7:-1,dor=a=>main&&Math.abs(Math.abs(a)-15)<1.2;
    const P=[];for(let i=0;i<=n2;i++){const a=-X+i*s2;if(Math.abs(a)<mid+.3||dor(a))continue;P.push(a)}if(main)P.push(-16.2,-13.8,13.8,16.2,-2.7,2.7,-3.1,3.1);P.sort((a,c)=>a-c);
    for(const a of P)post(q,a,U,3.12,b);for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],m=(a+c)/2;if(c-a<.5)continue;if(!gap||m>-5.3)rail(q,a,c,U,b);if(main&&(Math.abs(m)<2.7||Math.abs(Math.abs(m)-15)<.5))continue;arch(q,a,c,U+3.12,b+.05,.3,.08,GR)}
    // нижний ярус: пролёты шире
    const n1=Math.round(X*2/3.2/2)*2+(main?1:0),s1=X*2/n1;for(let i=0;i<=n1;i++){const a=-X+i*s1;if(main&&Math.abs(a)<2.9)for(const o of[-.17,.17])post(q,Math.sign(a)*2.9+o,0,3.32,b);else post(q,a,0,3.32,b)}for(let i=0;i<n1;i++){let a=-X+i*s1,c=a+s1;if(main&&Math.abs(a)<2.9)a=2.9*Math.sign(a);if(main&&Math.abs(c)<2.9)c=2.9*Math.sign(c);arch(q,a,c,3.32,b+.05,.5,.1,GR)}
    // зубчики под палубой
    for(let a=-X+.2;a<X;a+=.42)q.box(a,3.1,b+.1,.14,.2,.08,WH)};
  for(const[r]of F){const q=k.sub(0,0,r);side(q,CX,CB,true);
    // фризы: на крыльях простой, в середине решётка из крестов
    for(const s of[-1,1]){const w=CX-MX,c=s*(MX+w/2);q.box(c,U+3.12,CB,w,.42,.26,GR);q.box(c,U+3.48,CB+.12,w+.2,.12,.5,WH);for(let a=MX+.25;a<CX;a+=.45)q.box(s*a,U+3.2,CB+.14,.14,.24,.08,WH);
      const u0=4.6,u1=13.6,m=s*(u0+u1)/2,l=u1-u0;q.box(m,U+3.12,CB-.02,l,1.4,.2,GR);q.box(m,U+3.14,CB+.1,l,.12,.12,WH);q.box(m,U+3.78,CB+.1,l,.12,.12,WH);for(let a=u0;a<u1-.4;a+=1){const A=s*(a+.05),B=s*(a+.95),y0=U+3.27,y1=U+3.77;for(const[p,z]of[[A,B],[B,A]]){const G=k.g('plain'),a1=q.p(p,y0,CB+.13),b1=q.p(z,y1,CB+.13);G.beam(a1,b1,.09,WH)}}
      // выступающие тумбы по бокам большой арки и слуховых окон
      for(const[a,w1]of[[3.65,1.9],[13.65,.8],[16.75,1.1]]){q.box(s*a,U+3.12,CB,w1,1.42,.42,GR);q.box(s*a,U+3.12,CB+.04,w1+.1,.12,.5,WH);for(let t=-w1/2+.12;t<w1/2;t+=.2)q.box(s*a+t,U+3.26,CB+.24,.08,.46,.06,WH);q.box(s*a,U+3.74,CB+.04,w1+.14,.12,.56,WH)}
      // круглое слуховое окно с козырьком-бочкой
      const d=s*15,y=U+3.62;q.quad([d-.95,U+3.1,WB+.3],[d+.95,U+3.1,WB+.3],[d+.95,y,WB+.3],[d-.95,y,WB+.3],DG);q.disc(d,y,.98,WB+.3,DG,20);q.ring(d,y,.96,1.2,WB,CB+.4-WB,WH,14);q.ring(d,y,1.2,1.3,WB-2.6,CB+.6-WB+2.6,RD,14);q.ring(d,y+.32,.27,.37,WB+.3,.1,WH,16,0,2*PI);q.disc(d,y+.32,.27,WB+.34,0x25343a,16)}
    q.box(0,U+4.42,CB,MX*2+.3,.14,.6,WH);
    // большая арка-лоджия и фронтон
    {const n=10,y=u=>U+4.25-.75*(2*u-1)**2,b=CB+.3;for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,A=-2.7+5.4*u,B=-2.7+5.4*v;q.quad([A,y(u),b],[B,y(v),b],[B,U+4.55,b],[A,U+4.55,b],GR);q.quad([A,y(u)-.02,b+.05],[B,y(v)-.02,b+.05],[B,y(v)+.18,b+.05],[A,y(u)+.18,b+.05],WH);q.quad([A,y(u),WB],[B,y(v),WB],[B,y(v),b+.05],[A,y(u),b+.05],0xe6ebe4)}}
    const g0=U+4.55,gh=2.15,X=13.2,B=CB+.12;q.g('plank').tri(q.p(-X,g0,B),q.p(X,g0,B),q.p(0,g0+gh,B),GR);for(const s of[-1,1]){const n=16;for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n;k.g('plain').beam(q.p(s*X*(1-u),g0+gh*u,B+.16),q.p(s*X*(1-v),g0+gh*v,B+.16),.2,WH);q.box(s*X*(1-(u+v)/2),g0+gh*(u+v)/2-.3,B+.1,.12,.22,.16,WH)}}
    q.box(0,g0+.5,B+.05,5.3,1.02,.1,0x3f86c0);q.text(r?'РЕЧНОЙ ВОКЗАЛ':'ЧЕРЕПОВЕЦ',0,g0+1.01,B+.13,5.1,.86,'#f6f7f4','#20262b',.8)}
  // торцы
  for(const s of[-1,1]){const q=k.sub(s*CX,0,s*PI/2);side(q,CB,0,false,s>0);q.box(0,U+3.12,0,CB*2,.42,.26,GR);q.box(0,U+3.48,.12,CB*2+.4,.12,.5,WH);for(let a=-CB+.25;a<CB;a+=.45)q.box(a,U+3.2,.14,.14,.24,.08,WH);
    const y=U+3.6,h=2.2;q.g('plank').tri(q.p(-CB-.3,y,.05),q.p(CB+.3,y,.05),q.p(0,y+h,.05),GR);for(const t of[-1,1])k.g('plain').beam(q.p(t*(CB+.45),y,.25),q.p(0,y+h+.05,.25),.22,WH);q.win(0,y+.45,.85,1.05,'rect',{b:.05,fr:.13,fc:WH,lit:0})}
  // кровли: красное железо, по которому лежит снег
  const roof=(a0,a1,y,h,b)=>{for(const s of[-1,1]){const A=[a0,y,s*b],B=[a1,y,s*b],D=[a1,y+h,0],F=[a0,y+h,0],q=[A,B,D,F];s<0&&q.reverse();k.quad(...q,RD,'dome');for(let i=0;i<7;i++){const u=(i+.12+(i*37%10)/40)/7,w=(a1-a0)/7*.62,t0=.34+(i*53%10)/40,x=a0+(a1-a0)*u,p=(x,t)=>[x,y+h*t+.14,s*b*(1-t)],Q=[p(x,t0),p(x+w,t0+.08),p(x+w*.9,.97),p(x+.1,.97)];s<0&&Q.reverse();k.quad(...Q,0xeef3f8)}}};
  for(const s of[-1,1])roof(s<0?-CX-.4:MX-.1,s<0?-MX+.1:CX+.4,U+3.6,2.2,CB+.45);
  {const y=U+4.55,b=CB+.4,X=MX+.2;for(const s of[-1,1]){const A=[-X,y,s*b],B=[X,y,s*b],D=[X,y+1.7,0],F=[-X,y+1.7,0],q=[A,B,D,F];s<0&&q.reverse();k.quad(...q,RD,'dome');const q2=k.sub(s*X,0,s*PI/2);q2.g('plank').tri(q2.p(-b,y,0),q2.p(b,y,0),q2.p(0,y+1.7,0),GR);q2.quad([-b,U+3.5,0],[b,U+3.5,0],[b,y,0],[-b,y,0],GR,'plank');for(const t of[-1,1])k.g('plain').beam(q2.p(t*b,y,.12),q2.p(0,y+1.7,.12),.18,WH);q2.ring(0,y+.75,.3,.42,0,.08,WH,16,0,2*PI);
      // скаты поперечного фронтона
      const G=[s*13.6,y-.02,CB+.45],H=[0,y+2.2,CB+.45],J=[0,y+2.2,-CB-.45],I=[s*13.6,y-.02,-CB-.45],r=[G,I,J,H];s<0&&r.reverse();k.quad(...r,RD,'dome');for(let i=0;i<4;i++){const z0=-6+i*3.1,z1=z0+2.2,p=(t,z)=>[s*13.6*(1-t),y+2.2*t+.14,z],Q=[p(.3+i%2*.12,z0),p(.36,z1),p(.62,z1),p(.64,z0)];s>0&&Q.reverse();k.quad(...Q,0xeef3f8)}}}
  // двухъярусная надстройка, фонарик, флагшток
  const T0=U+5.7;const tier=(w,d,y,h,o)=>{for(const{k:q}of k.block(0,0,w,d,y,h,GR,'plank'))q.g();k.box(0,y+h,0,w+o,.16,d+o,WH);k.box(0,y+h+.16,0,w+o,.45,d+o,RD,{m:'dome',tw:(w-o)/(w+o),td:(d-o)/(d+o)})};tier(8.2,7.2,T0,1.35,1.5);tier(5,4.6,T0+1.7,.55,1.2);
  const y=T0+2.7;for(const{k:q,L}of k.block(0,0,2.1,2.1,y,1.75,GR,'plank')){q.win(L/2,y+.3,.95,1.2,'rect',{fr:.12,fc:WH,lit:1});for(const a of[.07,L-.07])q.plate(a,y,.14,1.75,.05,WH)}k.box(0,y+1.75,0,2.9,.14,2.9,WH);k.box(0,y+1.89,0,2.9,.35,2.9,RD,{m:'dome',tw:.3,td:.3});
  k.rev(0,y+2.1,0,[[.07,0],[.035,5]],8,0xd8dadc);[[0xf4f4f4,.52],[0x3b62b0,.26],[0xc0392f,0]].forEach(([c,o])=>k.box(.85,y+6.1+o,0,1.55,.26,.04,c));k.box(-6.5,U+5,2.5,.45,2,.45,0x8a8f92);
  // лестница на верхнюю палубу с торца
  {const a=CX+.85,G=k.g('plain');for(const o of[-.6,.6]){G.beam(k.p(a+o,.1,-1.5),k.p(a+o,U,5.2),.16,WH);G.beam(k.p(a+o,1.05,-1.5),k.p(a+o,U+.95,5.2),.1,WH);for(let i=0;i<=5;i++){const t=i/5;k.box(a+o,.1+(U-.1)*t,-1.5+6.7*t,.08,.95,.08,WH)}}for(let i=0;i<18;i++){const t=(i+.5)/18;k.box(a,U*t-.03,-1.5+6.7*t,1.2,.06,.36,0xb9bdb4)}k.box(a,U-.12,6.1,1.4,.12,1.8,0xb9bdb4);k.box(a+.65,U,6.1,.06,.95,1.8,PN);k.box(a,U,7,1.4,.95,.06,PN);for(const o of[-.6,.6])k.box(a+o,0,6.9,.14,U,.14,WH)}
  // сходни с берега: красный настил, сине-белые перила
  {const A=k.p(0,0,-7.2),B=k.p(0,0,-24),yb=E(B[0],B[2])+C.terrain(B[0],B[2])+.12,L=16.8,h=b=>yb*(-7.2-b)/L,G=k.g('plain');for(let i=0;i<14;i++){const b0=-7.2-i*L/14,b1=b0-L/14,c=i%2?0xa8483c:0xb5574a;k.quad([-1.3,h(b0)+.03,b0],[1.3,h(b0)+.03,b0],[1.3,h(b1)+.03,b1],[-1.3,h(b1)+.03,b1],c);k.quad([1.3,h(b0)-.15,b0],[-1.3,h(b0)-.15,b0],[-1.3,h(b1)-.15,b1],[1.3,h(b1)-.15,b1],0x4c5358);for(const s of[-1,1]){k.box(s*1.32,h(b0),b0,.07,1.1,.07,WH);for(const[o,w,cl]of[[1.1,.09,0x3f7fc4],[.6,.05,WH],[-.06,.18,0x3f7fc4]])G.beam(k.p(s*1.32,h(b0)+o,b0),k.p(s*1.32,h(b1)+o,b1),w,cl)}}
    const eb=yb-E(B[0],B[2]);C.addEdge([A[0],A[2]],[B[0],B[2]],-E(A[0],A[2]),eb,1.3,true,-1);for(const s of[-1,1]){const p=k.p(s*1.35,0,-7.4),q=k.p(s*1.35,0,-23.4);C.addWall(p[0],p[2],q[0],q[2],1.6)}}
  // ---------- проходимость: палубы, лестница, стены
  const w=(a,b,c,d,h,y)=>{const p=k.p(a,0,b),q=k.p(c,0,d);C.addWall(p[0],p[2],q[0],q[2],h,y)},deck=(a,b,c,d,h0,h1,hw)=>{const p=k.p(a,0,b),q=k.p(c,0,d);C.addEdge([p[0],p[2]],[q[0],q[2]],h0,h1,hw,true,-1)};
  for(let b=-6.8;b<=6.81;b+=1.36)deck(-31.8,b,31.8,b,0,0,.72);
  for(const s of[-1,1]){deck(-27.6,s*6.1,27.6,s*6.1,U,U,.95);deck(s*27.6,-6.1,s*27.6,6.1,U,U,.95)}deck(CX+.85,-1.5,CX+.85,5.3,.06,U,.8);deck(CX+.85,5.3,CX+.85,6.5,U,U,.8);
  // борт понтона держит тех, кто на льду; проём под сходни не нужен, они выше
  for(const[a,b,c,d]of[[-32.5,-7.5,32.5,-7.5],[32.5,-7.5,32.5,7.5],[32.5,7.5,-32.5,7.5],[-32.5,7.5,-32.5,-7.5]])w(a,b,c,d,.2);
  for(const s of[-1,1]){const u=s*2.8,v=s*WX;w(u,-WB,v,-WB,9);w(v,-WB,v,WB,9);w(v,WB,u,WB,9);w(u,WB,u,-WB,3.2)}for(const s of[-1,1])w(-2.8,s*WB,2.8,s*WB,9,U-.2);
  const o=k.p(0,0,-10);C.d.sights['Речной вокзал']=[Math.round(o[0]),Math.round(o[2])];C.rv=k})}
