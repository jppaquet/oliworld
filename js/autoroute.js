import * as THREE from 'three';
import { Builder, G, canvasTex, rng, tiles } from './build.js';
import { MAT, nightly } from './matter.js';
import { forest, hillMat } from './nature.js';
import { ROUTE, height, routeN, routeU, routeX } from './relief.js';
import { LIMITE } from './patrouille.js';
/* L'autoroute des Aurores: cinq kilomètres entre Saint-Flocon et Port-Aurore, au fond de la vallée. Deux chaussées de trois voies, un muret au milieu,
   des glissières, des portiques verts et des lampadaires (leur lumière au sol est calculée dans matter.js). Le tracé vit dans relief.js, qui y aplanit le terrain. */
const {PI,min,max,abs,floor,hypot,atan2,cos,sin}=Math, ss=(a,b,v)=>{v=max(0,min(1,(v-a)/(b-a)));return v*v*(3-2*v);}, mix=(a,b,t)=>a+(b-a)*t;
const Z0=ROUTE.z0, Z1=ROUTE.z1, WIDE=17.3, IN=-130, OUT=-4800; // entre IN et OUT, pleine largeur
export const flare=z=>min(ss(8,IN,z),ss(-4925,OUT,z)), half=z=>mix(4.7,WIDE,flare(z));
const P=(z,u)=>{ const [nx,nz]=routeN(z); return [routeX(z)+u*nx,z+u*nz]; }, turn=z=>{ const [nx,nz]=routeN(z); return atan2(-nz,nx); };

/* Le réseau: coupe le chemin de l'Aéroport en deux et ajoute l'autoroute, en segments de 80 m. */
export function routeEdges(nodes,edges,AR){ const A=nodes[AR.a],t=(ROUTE.x0-A.x)/AR.dx,J=nodes.length; nodes.push({x:ROUTE.x0,z:A.z+AR.dz*t}); edges.push({...AR,b:J,len:t}); AR.a=J; AR.len-=t; AR.base+=100;
  let k=J,z=0; const add=(X,Z)=>{ const a=nodes[k],n=nodes.length,l=hypot(X-a.x,Z-a.z); nodes.push({x:X,z:Z}); edges.push({a:k,b:n,name:ROUTE.name,base:0,quiet:1,fast:ROUTE.max,len:l,dx:(X-a.x)/l,dz:(Z-a.z)/l}); k=n; };
  for(z=-40;z>Z1+100;z-=80)add(routeX(z),z); add(ROUTE.x1,Z1+30); ROUTE.end=k; ROUTE.J=J; }

export function buildRoute(scene,renderer,{vc,glowMat,street,sign,obb,round,snowGround,lights}){
  const road=new Builder(),m=new Builder(),gl=new Builder(),q=rng(606), meshes=[], cols=[]; const wall=(x,z,hw,hd,ry,top)=>{const c=obb(x,z,hw,hd,ry);c.top=top;return c;};
  // ---- terrain: le fond de vallée plat, puis les talus jusqu'aux montagnes
  { const U=[33,43.4,52,62,75,90,108,130,155,185,220,258,300], C=[...U.map(u=>-u).reverse(),...U], N=C.length, p=[],ix=[]; let j=0; for(let z=-520;z>=-4490;z-=18,j++)for(const u of C){ const [x,Z]=P(z,u),a=abs(u); p.push(x,a<34?-1.6:a>290?height(x,Z)-26:height(x,Z)+(a<44?.17:0),Z); }
    for(let r=0;r<j-1;r++)for(let i=0;i<N-1;i++){ const a=r*N+i,b=a+1,c=a+N,d=c+1; ix.push(a,b,c,b,d,c); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(ix); g.computeVertexNormals(); const o=new THREE.Mesh(g,hillMat()); o.frustumCulled=false; o.userData.soft=1; o.renderOrder=-5; o.receiveShadow=true; scene.add(o); }
  { const p=[],n=[],uv=[],ix=[]; let j=0; for(let k=0;k<=163;k++,j++){ const z=mix(-1200,-4450,k/163); for(const u of [-47,47]){ const x=routeX(z)+u*1.12; p.push(x,0,z); n.push(0,1,0); uv.push(x/30,-z/30); } } for(let r=0;r<j-1;r++){const a=r*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);} const g=new THREE.BufferGeometry(); for(const [k,a,s] of [['position',p,3],['normal',n,3],['uv',uv,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,s)); g.setIndex(ix); const o=new THREE.Mesh(g,snowGround); o.frustumCulled=false; o.receiveShadow=true; o.userData.soft=1; scene.add(o); }
  // ---- chaussée, muret, glissières, bourrelets de neige
  const S=20; for(let z=Z0;z>Z1+.1;z-=S){ const a=z,b=max(Z1,z-S),c=(a+b)/2,cx=routeX(c),loc=(Z,u)=>{const [x,w]=P(Z,u);return [x-cx,w-c];}, ry=turn(c), L=hypot(...P(a,0).map((v,i)=>v-P(b,0)[i])), full=flare(c)>.985;
    road.at(cx,0,c,0).as(MAT.asphalt).grid(4,4,(u,v)=>{const Z=mix(b,a,(v+1)/2),[x,w]=loc(Z,u*(half(Z)+.35));return [x,.05,w];},0x5d5e62); road.as(MAT.slush).grid(2,2,(u,v)=>{const Z=mix(b,a,(v+1)/2),[x,w]=loc(Z,u*(half(Z)+1.5));return [x,.022,w];},0x8d8a86).as();
    if(full){ m.at(cx,0,c,ry).as(MAT.concrete,.3).box(0,.19,0,.66,.38,L+.05,0xb5b0a6).box(0,.66,0,.28,.62,L+.05,0xbdb8ae).as(); wall(cx,c,.33,L/2+.1,ry,1); for(const s of [-1,1])gl.at(cx,0,c,ry).box(s*.155,.84,0,.03,.09,.16,0xffb02e); }
    if(a<=-10&&b>=-4930)for(const s of [-1,1]){ const e0=P(a,s*(half(a)+.7)),e1=P(b,s*(half(b)+.7)),x=(e0[0]+e1[0])/2,w=(e0[1]+e1[1])/2,l=hypot(e0[0]-e1[0],e0[1]-e1[1]),r=atan2(e0[0]-e1[0],e0[1]-e1[1]); m.at(x,0,w,r).as(MAT.metal); m.box(0,.72,0,.05,.13,l+.04,0xb9c0c8).box(0,.55,0,.05,.13,l+.04,0xb9c0c8).box(s*.03,.635,0,.03,.10,l+.04,0x8d949d); for(let k=0;k<4;k++)m.box(s*.09,.40,(k+.5)/4*l-l/2,.10,.80,.13,0x7d848d); m.as(); wall(x,w,.12,l/2+.1,r,.85); gl.at(x,0,w,r).box(-s*.04,.635,0,.02,.09,.12,s>0?0xf4f1e6:0xffb02e);
      m.at(x,0,w,r).as(MAT.snow).grid(4,5,(u,v)=>{const t=1-u*u,X=s*1.75+u*1.35,Z=v*(l/2+.4); return [X,-.06+t*(.62+.22*sin((w+Z)*.31+s)+.16*sin((w+Z)*.83)),Z];},0xf5f7ff).as(); } }
  // barils jaunes devant les deux bouts du muret
  for(const [z,d] of [[-126,1],[-4803,-1]])for(let k=0;k<3;k++){ const [x,w]=P(z+d*(k*1.7),0); m.at(x,0,w).as(MAT.rubber).add(G.cyl,0,.55,0,.95,1.1,.95,0xf2c21c).as(MAT.paint).add(G.cyl,0,.62,0,.97,.22,.97,0x1d1e22).as(); const c=round(x,w,.5); c.top=1.1; }
  // ---- lignes: jaune au centre, blanches aux bords, tirets entre les voies
  { const p=[],n=[],c=[],ix=[], W=[.80,.80,.78],Y=[.78,.47,.02], strip=(z0,z1,f,w,col)=>{ const i=p.length/3; for(const z of [z0,z1])for(const s of [-1,1]){ const [x,Z]=P(z,f(z)+s*w/2); p.push(x,.064,Z); n.push(0,1,0); c.push(...col); } ix.push(i,i+1,i+2,i+1,i+3,i+2); };
    for(let z=Z0-6;z>Z1+4;z-=12){ const e=max(Z1+2,z-12),T=flare(z-6); for(const s of [-1,1]){ strip(z,e,v=>s*mix(.16,1.35,flare(v)),.15,Y); strip(z,e,v=>s*mix(half(v)-.6,13.3,flare(v)),.16,W); if(T>.9)for(const u of [5.4,9.35])strip(z,z-4.5,()=>s*u,.15,W); } }
    const g=new THREE.BufferGeometry(); for(const [k,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,3)); g.setIndex(ix); const o=new THREE.Mesh(g,nightly(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}))); o.frustumCulled=false; o.receiveShadow=true; o.userData.soft=1; scene.add(o); }
  // ---- lampadaires doubles sur le muret, tous les 60 m
  for(let z=-150;z>-4800;z-=60){ const [x,w]=P(z,0),ry=turn(z); m.at(x,0,w,ry).as(MAT.metal).add(G.pipe,0,5.2,0,.20,8.8,.20,0x6d7681).box(0,9.6,0,8.4,.11,.13,0x6d7681).as(MAT.lamp,0,14); for(const s of [-1,1]){ m.box(s*4.1,9.52,0,1.1,.07,.30,0xffedd0); const [a,b]=P(z,s*4.1); lights.push({x:a,y:9.45,z:b,c:[1,.80,.52],s:1.05,r:0}); } m.as(); }
  // ---- portiques verts au-dessus des voies
  const GREEN='#0a6b46', km=v=>`${max(1,Math.round(v/1000))} km`; for(const z of [-290,-1110,-1950,-2790,-3630,-4530]){ const [x,w]=P(z,0),ry=turn(z); m.at(x,0,w,ry).as(MAT.metal); for(const s of [-1,1]){ m.box(s*19.3,4.4,0,.42,8.8,.42,0x9aa1ab).box(s*19.3,.2,0,.9,.4,.9,0x8d949d); const [a,b]=P(z,s*19.3); const c=round(a,b,.32); c.top=9; } for(const y of [6.7,8.6])m.box(0,y,0,38.8,.18,.18,0xa9b0b8); for(let k=0;k<20;k++)m.box(-18.4+k*1.94,7.65,0,.09,2.1,.09,0xa9b0b8,0,0,k%2?.72:-.72);
    for(const [s,t] of [[1,`Port-Aurore ${km(z-Z1)}`],[-1,`Saint-Flocon ${km(Z0-z)}`]]){ m.as(MAT.metal).box(s*8.4,7.6,s*.16,11.2,2.3,.08,0x7d848d); const [a,b]=P(z,s*8.4),f=ry+(s>0?0:PI); sign(t,a+sin(f)*.26,7.6,b+cos(f)*.26,f,11,2.1,GREEN); } m.as(); }
  // ---- panneaux de vitesse
  const plate=v=>nightly(new THREE.MeshStandardMaterial({roughness:.6,map:canvasTex(256,320,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.strokeStyle='#15161a';c.lineWidth=9;c.beginPath();c.roundRect(11,11,w-22,h-22,20);c.stroke();c.fillStyle='#15161a';c.textAlign='center';c.textBaseline='middle';c.font='800 40px Overpass,Arial';c.fillText('MAXIMUM',w/2,64,w-46);c.font='900 132px Overpass,Arial';c.fillText(String(v),w/2,198,w-40);})})), big=plate(ROUTE.max), town=plate(LIMITE), face=new THREE.PlaneGeometry(1.9,2.38);
  const speed=(z,s,mat)=>{ const u=s*(half(z)+2.1),[x,w]=P(z,u),f=turn(z)+(s>0?0:PI); m.at(x,0,w,f).as(MAT.metal); for(const k of [-.6,.6])m.box(k,1.7,-.07,.09,3.4,.07,0x8d949d); m.box(0,2.75,-.025,1.96,2.44,.03,0x9aa1ab).as(); const o=new THREE.Mesh(face,mat); o.position.set(x+sin(f)*.01,2.75,w+cos(f)*.01); o.rotation.y=f; scene.add(o); };
  for(const z of [-165,-1000,-1840,-2680,-3520,-4300]){ speed(z,1,big); speed(-4920-z,-1,big); } speed(-4720,1,town); speed(-215,-1,town);
  // ---- entrées et sorties
  const post=(x,z,ry,w)=>{ m.at(x,0,z,ry).as(MAT.metal); for(const k of [-1,1])m.box(k*w*.36,1.5,-.08,.12,3,.10,0x8d949d); m.as(); }, board=(t,x,z,ry,w,bg=GREEN)=>{ post(x,z,ry,w); sign(t,x,2.9,z,ry,w,1.15,bg); };
  board('Autoroute, Port-Aurore',ROUTE.x0+34,Z0-6.5,PI/2,7); board('Autoroute, Port-Aurore',ROUTE.x0-34,Z0+4.5,-PI/2,7); board('← Saint-Flocon    Aéroport →',ROUTE.x0,Z0+9.5,PI,9.5,'#14264a');
  { const z=-4880,[x,w]=P(z,half(z)+5); board('Bienvenue à Port-Aurore',x,w,turn(z),9,'#0b4ea2'); } board('Autoroute, Saint-Flocon',ROUTE.x1-10,-4962,PI,7);
  meshes.push(...tiles(scene,road,street,{size:260,cast:false}),...tiles(scene,m,vc,{size:220}),...tiles(scene,gl,glowMat,{size:400,cast:false,receive:false}));
  // ---- forêt des deux côtés
  const T=[]; for(let k=0;T.length<4300&&k<9000;k++){ const z=-600-q()*3880,u=(q()<.5?-1:1)*(31+q()**1.7*205),[x,w]=P(z,u),g=q(),h=q(),r=q(),a=q(),b=q(); if(abs(x+1290)<62&&w>-1300||x>-1420&&x<-880&&w>-655)continue; T.push({x,y:max(-.05,height(x,w))-.1,z:w,s:5.4*(1.2+g*1.9),k:h<.80?floor(r*3):3+floor(r*3),r:a*6.28,t:.82+.3*b,w:1}); }
  return { meshes, woods:forest(scene,renderer,T,{near:80,far:900}) }; }

/* Dégage le tracé: retire les arbres du village plantés dessus, avec leur tronc. */
export function clearRoute(trees,colliders){ const gone=new Set(); for(let i=trees.length-1;i>=0;i--){ const t=trees[i]; if(abs(routeU(t.x,t.z))<29){ gone.add(t.x.toFixed(2)+t.z.toFixed(2)); trees.splice(i,1); } } if(gone.size)for(let i=colliders.length-1;i>=0;i--){ const c=colliders[i]; if(c.r&&c.r<1.2&&gone.has(c.x.toFixed(2)+c.z.toFixed(2)))colliders.splice(i,1); } }
