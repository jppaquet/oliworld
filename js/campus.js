import * as THREE from 'three';
import { MAT } from './matter.js';
import { Builder, G, rng, canvasTex } from './build.js';
/* Université BOBINE (établissement inventé): coordonnées locales, x le long de la rue, +z vers la rue, chaussée à z=36. */
export const CAMPUS={ // empreinte pour la carte et le déboisement
  shape:[[-24,14],[-14,14],[-14,6.5],[-6.5,6.5],[-6.5,12],[6.5,12],[6.5,6.5],[14,6.5],[14,14],[24,14],[24,-8],[14,-8],[14,-6.5],[-14,-6.5],[-14,-8],[-24,-8]],
  has:(x,z)=>Math.abs(x)<33&&z>-14&&z<37 };
const BRICK=0x8a4c3e, STONE=0xe4dccb, COPPER=0x5b9c8a, SNOW=0xf5f7ff, WOOD=0xc99a5b, RED=0xd92f27, IRON=0x3a3f4b;
const smooth=(r1,r2,n)=>new THREE.CylinderGeometry(r1,r2,1,n).toNonIndexed(), TUB=smooth(.5,.5,32), PIN=smooth(.5,.12,12);

export function buildCampus(scene,pos,{vc,siding,sign,roofX,win,door,spruce,maple,obb,round}){
  const g=new THREE.Group(); g.position.set(pos.x,0,pos.z); g.rotation.y=pos.ry; scene.add(g);
  const b={main:new Builder(),side:new Builder(),glow:new Builder()},m=b.main,flat=new Builder(),R=rng(41),c=Math.cos(pos.ry),s=Math.sin(pos.ry);
  b.side.as(MAT.brick); const W=(x,z)=>[pos.x+x*c+z*s,pos.z-x*s+z*c],L=(x,z)=>{const dx=x-pos.x,dz=z-pos.z;return[dx*c-dz*s,dx*s+dz*c];};
  const block=(x,z,hw,hd)=>obb(...W(x,z),hw,hd,pos.ry),post=(x,z,r=.25)=>round(...W(x,z),r),put=(...a)=>{const q=sign(...a);g.add(q);return q;};

  // corps principal et ailes, trois étages, toits de cuivre verdi
  for(const [x,z,w,d] of [[0,0,36,13],[-19,3,10,22],[19,3,10,22]]){ m.box(x,.6,z,w+.3,1.2,d+.3,0xb9b3a8); b.side.box(x,6.1,z,w,9.8,d,BRICK); m.box(x,4.45,z,w+.16,.22,d+.16,STONE).box(x,7.55,z,w+.16,.22,d+.16,STONE).box(x,10.85,z,w+.5,.4,d+.5,STONE); }
  for(const k of [-1,1]) for(const x of [14,24]) for(const z of [-8,14]) for(let y=0;y<8;y++) m.box(k*x,1.8+y*1.15,z,y%2?.9:.6,.55,y%2?.6:.9,STONE);
  roofX(b,36,13,11,3.6,.6,COPPER,0,0,0,BRICK); for(const k of [-1,1]) roofX(b,22,10,11,3.8,.5,COPPER,k*19,3,Math.PI/2,BRICK);
  for(const y of [2.95,6.05,9.15]){ const h=y>9?1.5:1.8; for(const k of [-1,1]){ for(const x of [8.3,10.4,12.5]) win(b,k*x,y,6.5,1.15,h,STONE); for(const x of [-2.9,0,2.9]) win(b,k*19+x,y,14,1.3,h,STONE); for(const z of [-5.5,-2,1.5,5,8.5,12]) win(b,k*24,y,z,1.2,h,STONE,undefined,k*Math.PI/2); for(const z of [9,12]) win(b,k*14,y,z,1.1,h,STONE,undefined,-k*Math.PI/2); for(const x of [-2.9,0,2.9]) win(b,k*19+x,y,-8,1.3,h,STONE,undefined,Math.PI); }
    for(const x of [-12,-9,-6,-3,0,3,6,9,12]) win(b,x,y,-6.5,1.3,h,STONE,undefined,Math.PI); }
  for(const k of [-1,1]) b.glow.add(TUB,k*19,12.9,14.06,1.5,.1,1.5,0xffd592,0,Math.PI/2);
  block(0,0,18.1,6.7); for(const k of [-1,1]) block(k*19,3,5.15,11.15);

  // portique: marches, colonnes, fronton, nom de l'université
  m.box(0,.6,9.2,13.4,1.2,5.6,0xc9c2b4); for(let i=0;i<4;i++) m.box(0,(1.2-i*.3)/2-.02,12.2+i*.4,8.4,1.2-i*.3,.42,0xd6d0c4);
  for(const x of [-5.7,-3.8,-1.9,1.9,3.8,5.7]){ m.add(TUB,x,4.9,11.2,.78,7.2,.78,STONE).box(x,1.35,11.2,1.05,.3,1.05,STONE).box(x,8.45,11.2,1.05,.3,1.05,STONE); }
  m.box(0,9.2,9.2,13.4,1.25,5.6,STONE); roofX(b,5.6,13.4,9.8,2.7,.35,COPPER,0,9.2,Math.PI/2,STONE); put('Université BOBINE',0,9.2,12.03,0,11.8,1.05,'#14264a');
  m.box(0,11.5,12.06,1.15,.16,.12,WOOD).box(0,10.55,12.06,1.15,.16,.12,WOOD); for(let i=0;i<4;i++) m.box(0,10.73+i*.2,12.06,.78,.17,.14,i%2?0xb8241d:RED);
  for(const k of [-1,1]) door(b,k*.72,1.2,6.5,0x14264a,STONE); for(const k of [-1,1]) win(b,k*4.2,3.2,6.5,1.5,2.4,STONE); b.glow.box(0,8.3,9.2,.7,.35,.7,0xffe2ae); block(0,10,6.8,3.6);

  // tour de l'horloge
  const tz=1.5; b.side.box(0,15.2,tz,6.4,12.4,6.4,BRICK); for(const x of [-3.2,3.2]) for(const z of [-3.2,3.2]) m.box(x,16.2,tz+z,.6,10.4,.6,STONE); m.box(0,15.1,tz,6.7,.25,6.7,STONE).box(0,21.45,tz,7.6,.5,7.6,STONE).box(0,21.78,tz,7.2,.2,7.2,SNOW);
  const cv=document.createElement('canvas'); cv.width=cv.height=512; const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8; let shownAt='';
  const clock=()=>{ const d=new Date(),k=d.getHours()+':'+d.getMinutes(); if(k===shownAt)return; shownAt=k; const q=cv.getContext('2d'); q.setTransform(1,0,0,1,256,256); q.fillStyle='#14264a';q.beginPath();q.arc(0,0,254,0,7);q.fill();q.fillStyle='#fff6e2';q.beginPath();q.arc(0,0,226,0,7);q.fill(); q.fillStyle='#14264a';q.strokeStyle='#14264a';q.lineCap='round';
    for(let i=0;i<12;i++){q.save();q.rotate(i*Math.PI/6);q.fillRect(i%3?-6:-10,-208,i%3?12:20,i%3?32:52);q.restore();} const hand=(a,l,w)=>{q.save();q.rotate(a);q.lineWidth=w;q.beginPath();q.moveTo(0,24);q.lineTo(0,-l);q.stroke();q.restore();}; hand((d.getHours()%12+d.getMinutes()/60)*Math.PI/6,108,24); hand(d.getMinutes()*Math.PI/30,168,14); q.fillStyle='#d92f27';q.beginPath();q.arc(0,0,18,0,7);q.fill(); tx.needsUpdate=true; }; clock();
  const face=new THREE.CircleGeometry(1.75,40),fm=new THREE.MeshLambertMaterial({map:tx,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.45}); for(let i=0;i<4;i++){const a=i*Math.PI/2,q=new THREE.Mesh(face,fm);q.position.set(Math.sin(a)*3.27,18.3,tz+Math.cos(a)*3.27);q.rotation.y=a;g.add(q);m.box(Math.sin(a)*3.2,18.3,tz+Math.cos(a)*3.2,3.9,3.9,.12,STONE,a);}

  // la bobine de fil géante; elle tourne pendant que le fil descend jusqu'à l'aiguille
  const sp=new Builder(); sp.add(TUB,0,.35,0,6.6,.7,6.6,WOOD).add(TUB,0,.78,0,5.2,.2,5.2,0xb58445).add(TUB,0,6.65,0,6.6,.7,6.6,WOOD).add(TUB,0,6.22,0,5.2,.2,5.2,0xb58445).add(TUB,0,7.06,0,6.3,.16,6.3,SNOW).add(TUB,0,7.2,0,1.5,.2,1.5,0x6d4726);
  for(let i=0;i<18;i++) sp.add(TUB,0,1.02+i*.3,0,i%2?4.75:4.95,.32,4.95-(i%2?.2:0),i%2?0xb8241d:RED,i); for(let i=0;i<6;i++){const a=i*Math.PI/3; sp.box(Math.sin(a)*2.6,.35,Math.cos(a)*2.6,.5,.76,.9,0xa87638,a).box(Math.sin(a)*2.6,6.6,Math.cos(a)*2.6,.5,.76,.9,0xa87638,a);}
  const spool=sp.mesh(vc); spool.position.set(0,21.85,tz); spool.userData.soft=1; g.add(spool); m.add(G.cyl,0,31.5,tz,.16,6,.16,IRON).add(G.ball,0,34.6,tz,.42,.42,.42,0xd9b45b);
  const ft=canvasTex(384,240,(q,w,h)=>{q.fillStyle='#0b4ea2';q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='900 74px Overpass,Arial';q.textAlign='center';q.fillText('BOBINE',w/2,h/2+26,w-40);q.fillStyle='#d92f27';q.fillRect(0,h-34,w,34);}); const flag=new THREE.Mesh(new THREE.PlaneGeometry(3.6,2.2,10,1).translate(1.8,0,0),new THREE.MeshLambertMaterial({map:ft,side:THREE.DoubleSide})); flag.position.set(.08,33.2,tz); flag.castShadow=true; flag.userData.soft=1; g.add(flag); const f0=flag.geometry.attributes.position.array.slice();

  // place: aiguille plantée dans une pelote à épingles, reliée à la bobine par le fil rouge
  const pz=21.5,eye=[.55,8.1,pz]; flat.box(0,.03,22.4,5.4,.07,17.4,0xc6ccdc).box(0,.035,16.6,30,.07,2.6,0xc6ccdc).add(TUB,0,.05,pz,12.4,.08,12.4,0xc6ccdc).box(-17,.03,25.5,12.6,.07,4.6,0x8f95a4).box(-17,.03,29.4,4.6,.07,5,0x8f95a4);
  m.add(TUB,0,.3,pz,5.2,.6,5.2,STONE); m.add(G.ball,0,.75,pz,4.3,2.5,4.3,0x0b4ea2); for(let i=0;i<8;i++){const a=i*Math.PI/4; m.add(G.ball,Math.sin(a)*1.75,.86,pz+Math.cos(a)*1.75,.9,1.7,.9,0x2a66b5,a);} m.add(G.ball,0,1.75,pz,1.9,.6,1.9,SNOW);
  [[1.1,.7,RED],[-1.2,.5,0xf2c84b],[-.6,-1.2,0xffffff],[.9,-1,0x3f7f6a],[1.5,-.2,0xf2c84b]].forEach(([x,z,col])=>m.add(G.cyl,x*1.1,2.2,pz+z*1.1,.07,1.7,.07,0xc9ced6,Math.atan2(x,z),.28).add(G.ball,x*1.35,3.05,pz+z*1.35,.42,.42,.42,col));
  const nd=new THREE.Matrix4().makeRotationZ(-.07).setPosition(0,1.4,pz); m.base.copy(nd); m.add(PIN,0,2.6,0,.36,5.6,.36,0xd7dce4).box(-.21,6.55,0,.13,2.5,.24,0xd7dce4).box(.21,6.55,0,.13,2.5,.24,0xd7dce4).box(0,5.4,0,.5,.3,.26,0xd7dce4).add(G.ball,0,7.85,0,.58,.5,.3,0xd7dce4); m.base.identity(); post(0,pz,2.65);
  const rope=(A,B,sag,n)=>{ let p=A; for(let i=1;i<=n;i++){const t=i/n,q=A.map((v,k)=>v+(B[k]-v)*t-(k===1?Math.sin(t*Math.PI)*sag:0)),d=q.map((v,k)=>v-p[k]),l=Math.hypot(...d); m.add(G.cyl,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.15,l+.05,.15,RED,Math.atan2(d[0],d[2]),Math.acos(d[1]/l)); p=q;} };
  rope([2.35,24.6,tz+.7],eye,1.6,20); rope(eye,[2.6,.75,pz+2.4],1.4,10);

  // abords: enseigne de rue, autobus, bancs, lampadaires, arbres
  m.box(11.5,.55,27,8.6,1.1,.7,STONE).box(11.5,2.62,27,8.6,.16,.7,SNOW); for(const k of [-1,1]) m.box(11.5+k*4.1,1.4,27,.5,2.6,.75,STONE); put('Université BOBINE',11.5,1.75,27.1,0,7.6,1.45); put('Université BOBINE',11.5,1.75,26.9,Math.PI,7.6,1.45); block(11.5,27,4.4,.5);
  { const Y=0xf2b32c,K=0x23252c; m.base.makeRotationY(Math.PI/2).setPosition(-17,0,25.5); m.box(0,1.75,-.6,2.45,2.3,8.4,Y).box(0,2.95,-.6,2.3,.2,8.2,0xfaf6ee).box(0,3.1,-.6,2.1,.14,8,SNOW).box(0,1.3,4.3,2.1,1.2,1.7,Y).box(0,2.3,3.63,2.1,1,.1,0x3a4a66).box(0,.68,0,2.5,.22,9.9,K).box(0,1.55,-.6,2.5,.1,8.3,K); for(let i=0;i<7;i++) m.box(0,2.3,-4.1+i*1.05,2.5,.72,.8,0x3a4a66); for(const k of [-1,1]){ m.box(k*.75,1.35,5.16,.36,.3,.06,0xfff3cf).box(k*.9,2.72,3.66,.26,.2,.1,RED).box(k*.9,2.72,-4.83,.26,.2,.08,RED); for(const z of [-3,3.7]) m.add(G.cyl,k*1.05,.5,z,1,.34,1,K,0,0,Math.PI/2); } m.base.identity(); put('Écoliers',-17.6,2.83,26.76,0,2.6,.36,'#23252c'); block(-17,25.5,5.4,1.4); }
  for(const [x,z] of [[-8.6,18.9],[8.6,18.9]]){ m.box(x,.5,z,2.6,.1,.6,0xa9713f).box(x,.95,z+.3,2.6,.5,.08,0xa9713f).box(x-1,.24,z,.1,.48,.5,IRON).box(x+1,.24,z,.1,.48,.5,IRON).box(x,.58,z-.05,2.4,.07,.4,SNOW); block(x,z,1.35,.45); }
  for(const [x,z] of [[-7.6,14.6],[7.6,14.6],[-7.2,24.4],[6.6,24.4]]){ m.add(G.cyl,x,1.9,z,.16,3.8,.16,IRON).box(x,.15,z,.5,.3,.5,IRON); b.glow.add(G.ball,x,4,z,.62,.62,.62,0xffe2ae); post(x,z); }
  [[-28,21,1.7],[-28.5,9,1.4],[-28,-4,1.8],[28,22,1.5],[28.5,10,1.8],[28,-3,1.5],[-10.4,22,1],[-15,-12,1.7],[-5,-11.5,1.4],[7,-12,1.8],[17,-12,1.5]].forEach(([x,z,k])=>{spruce(m,x,z,k);post(x,z,.5);}); for(const [x,z] of [[21,21],[-22,19.5]]){maple(m,x,z,1.5);post(x,z,.5);}
  g.add(m.mesh(vc),b.side.mesh(siding),b.glow.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false,false),flat.mesh(vc,false,true));

  // étudiants en habit d'hiver, avec tuque et sac à dos
  const paths=[[[-9,29.4],[-5.2,25],[-4.6,19],[-1.6,14.6]],[[4.9,29.4],[4.3,25],[4.4,18],[1.6,14.6]],[[-12.6,16.6],[12.6,16.3]],[[24,27.5],[17.5,20],[6,16.8],[2.4,14.6]],[[-12,17.2],[-6,15.6],[-2.6,14.6]],[[12.5,17],[0,16.9],[-12.4,17]]],LEG=0x2f3a55;
  const folk=paths.map((p,i)=>{ const coat=[RED,0x0b4ea2,0xf2c84b,0x3f7f6a,0x8c2459,0xe07a3f][i],hat=[0xffffff,0xf2c84b,RED,0xffffff,0x7fc4e8,0x14264a][i],q=new Builder(),k=new THREE.Group(); k.userData.soft=1; q.box(0,1.12,0,.5,.68,.3,coat).box(-.32,1.12,0,.14,.6,.18,coat).box(.32,1.12,0,.14,.6,.18,coat).box(0,1.44,0,.38,.12,.34,hat).box(0,1.16,-.25,.38,.5,.22,[0x14264a,RED,0x3f7f6a,0xe07a3f,0xf2c84b,0x0b4ea2][i]).add(G.ball,0,1.7,0,.32,.36,.32,0xe8b796).add(G.ball,0,1.8,0,.36,.28,.36,hat).add(G.ball,0,1.97,0,.12,.12,.12,coat); k.add(q.mesh(vc));
    const legs=[-1,1].map(e=>{const l=new Builder().box(0,-.38,0,.17,.76,.2,LEG).box(0,-.76,.05,.18,.14,.32,0x23252c).mesh(vc);l.position.set(e*.13,.82,0);k.add(l);return l;}); g.add(k);
    const seg=p.slice(1).map((v,j)=>Math.hypot(v[0]-p[j][0],v[1]-p[j][1])),len=seg.reduce((a,v)=>a+v,0); const o={k,legs,p,seg,len,d:R()*len,dir:i%2?1:-1,v:1.05+R()*.5,ph:0,a:0,x:0,z:0}; step(o,0); return o; });
  function step(o,dt,u){ let blocked=false; if(u){const dx=u[0]-o.x,dz=u[1]-o.z;blocked=Math.hypot(dx,dz)<1.5&&dx*Math.sin(o.a)+dz*Math.cos(o.a)>-.3;} if(!blocked){o.d+=o.dir*o.v*dt;o.ph+=dt*o.v*4.6;} if(o.d>o.len){o.d=o.len;o.dir=-1;} if(o.d<0){o.d=0;o.dir=1;}
    let r=o.d,j=0; while(j<o.seg.length-1&&r>o.seg[j])r-=o.seg[j++]; const A=o.p[j],B=o.p[j+1],t=r/o.seg[j]; o.x=A[0]+(B[0]-A[0])*t; o.z=A[1]+(B[1]-A[1])*t; const want=Math.atan2((B[0]-A[0])*o.dir,(B[1]-A[1])*o.dir); o.a+=dt?Math.atan2(Math.sin(want-o.a),Math.cos(want-o.a))*Math.min(1,dt*5):want;
    o.k.position.set(o.x,.06,o.z); o.k.rotation.y=o.a; const w=blocked?0:Math.sin(o.ph)*.5; o.legs[0].rotation.x=w; o.legs[1].rotation.x=-w; }
  let last=null; const fp=flag.geometry.attributes.position;
  const tick=t=>{ const dt=last===null?0:Math.min(.05,Math.max(0,t-last)); last=t; spool.rotation.y=t*.22; clock(); const u=api.guest?.(),l=u&&L(u.x,u.z); for(const o of folk)step(o,dt,l); for(let i=0;i<fp.count;i++)fp.setZ(i,Math.sin(f0[i*3]*1.7-t*4)*.16*f0[i*3]/1.8); fp.needsUpdate=true; };
  const api={tick,folk,local:L,world:W,guest:null}; return api;
}
