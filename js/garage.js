import * as THREE from 'three';
import { Builder, G, canvasTex } from './build.js';
import { stamp } from './gens.js';
import { materials, makeWheel, Soup, lp } from './coach.js';
import { makeCar } from './cars.js';
import { makeDrift } from './drift.js';
import { buildWing, RIMS } from './tune.js';
/* Garage Ti-Boulon (commerce inventé), à droite du concessionnaire. Coordonnées locales: x le long de la rue, +z vers la rue, chaussée à z=25,5. */
const DARK=0x2a2f3d, ORANGE=0xe8542f, SNOW=0xf5f7ff, TEAL=0x1fe0d0, IRON=0x3a3f4b;
export const GARAGE={ near:(x,z)=>x>-8.4&&x<9&&z>4.6&&z<30.5, exit:[0,13] };
const std=(color,o={})=>new THREE.MeshLambertMaterial({color,...o});
// aileron monté comme objet de décor
function wingMesh(kind,col,dark){ const w=buildWing(kind,0,0,.7),g=new THREE.Group(); for(const [q,m] of [[w.c,col],[w.d,dark]]){const e=new THREE.Mesh(q,m);e.castShadow=true;g.add(e);} return g; }
let api_m=null;
export function buildGarage(scene,pos,{vc,siding,sign,obb,round}){
  const g=new THREE.Group(); g.position.set(pos.x,0,pos.z); g.rotation.y=pos.ry; scene.add(g); const c=Math.cos(pos.ry),s=Math.sin(pos.ry), m=new Builder(),side=new Builder(),glow=new Builder(),flat=new Builder(),M=materials();
  const W=(x,z)=>[pos.x+x*c+z*s,pos.z-x*s+z*c],L=(x,z)=>{const dx=x-pos.x,dz=z-pos.z;return[dx*c-dz*s,dx*s+dz*c];},block=(x,z,hw,hd)=>obb(...W(x,z),hw,hd,pos.ry),post=(x,z,r)=>round(...W(x,z),r),put=(...a)=>{const q=sign(...a);g.add(q);return q;};
  flat.box(-.9,.03,12.6,19.2,.07,14.6,0x747a88).box(0,.035,20.1,9,.07,4,0x747a88); for(const x of [-3.4,3.4]) flat.box(x,.07,9.2,.12,.02,6,0xf2c84b);
  // bâtiment: une baie ouverte, une porte fermée
  side.box(0,2.6,-4.8,14,5.2,.4,DARK).box(-6.8,2.6,0,.4,5.2,10,DARK).box(6.8,2.6,0,.4,5.2,10,DARK); side.box(0,4.45,4.9,14,1.5,.4,DARK).box(-6.35,1.85,4.9,1.3,3.7,.4,DARK).box(0,1.85,4.9,1.4,3.7,.4,DARK).box(6.35,1.85,4.9,1.3,3.7,.4,DARK); m.box(0,.12,0,13.4,.12,9.6,0x565c6b).box(0,5.3,0,14.5,.42,10.7,ORANGE).box(0,5.58,0,14.1,.18,10.3,SNOW).box(0,5.12,0,13.6,.1,9.6,0x4a5061);
  m.box(3.2,1.85,4.86,5,3.7,.1,IRON); for(let i=0;i<5;i++) m.box(3.2,.42+i*.72,4.93,4.7,.64,.08,0xe9ecf2); for(const x of [1.5,2.63,3.77,4.9]) glow.box(x,2.58,4.98,.84,.4,.04,0xffd592); m.box(-3.2,3.62,4.6,5,.34,.5,IRON);
  for(const [x,w] of [[-3.2,5],[3.2,5]]) glow.box(x,3.8,5.14,w+.3,.07,.07,TEAL).box(x-w/2-.12,1.9,5.14,.07,3.8,.07,TEAL).box(x+w/2+.12,1.9,5.14,.07,3.8,.07,TEAL);
  // intérieur visible par la baie ouverte
  glow.box(-3.2,4.95,0,4,.08,1.2,0xfff3d6).box(-3.2,4.95,-3,4,.08,.6,0xfff3d6); m.box(-5.4,.75,-4.1,2.2,1.3,.7,0xd3222a).box(-5.4,1.44,-4.1,2.3,.1,.8,IRON).box(-3.1,2.5,-4.55,3.4,1.5,.06,0x9b6a42); for(let i=0;i<7;i++) m.box(-4.4+i*.42,2.5+(i%3)*.14,-4.48,.07,.7,.05,i%2?0xc3c8d0:0xf2b32c); for(const x of [-4.6,-1.8]) m.box(x,1.1,-.4,.24,2.2,.3,0x0b4ea2); m.box(-3.2,1.5,-.4,3,.12,.5,0x0b4ea2);
  put('Garage Ti-Boulon',0,4.55,5.16,0,8.6,.98,'#5b3a9e'); block(0,0,7.1,5.1);
  // enseigne: un aileron géant sur le toit
  { const w=wingMesh('geant',M.rouge,M.black); w.scale.setScalar(2.7); w.position.set(0,5.62,3.4); w.rotation.y=Math.PI; g.add(w); }
  // Ti-Boulon, la mascotte
  { const b=new THREE.Group(),add=(geo,mat,x,y,z)=>{const q=new THREE.Mesh(geo,mat);q.position.set(x,y,z);q.castShadow=true;b.add(q);return q;}; add(new THREE.CylinderGeometry(.42,.42,1.7,28),M.steel,0,.95,0); for(let i=0;i<9;i++)add(new THREE.TorusGeometry(.43,.05,8,28).rotateX(Math.PI/2+.06),M.chrome,0,.28+i*.16,0); add(new THREE.CylinderGeometry(.62,.62,.10,32),M.chrome,0,1.82,0); add(new THREE.CylinderGeometry(.86,.86,.86,6).rotateY(Math.PI/6),M.steel,0,2.30,0); add(new THREE.CylinderGeometry(.70,.86,.12,6).rotateY(Math.PI/6),M.steel,0,2.79,0);
    for(const k of [-1,1]){add(new THREE.SphereGeometry(.17,20,14),M.white,k*.24,2.42,.72);add(new THREE.SphereGeometry(.08,14,10),M.matte,k*.22,2.42,.865);add(new THREE.BoxGeometry(.26,.05,.05),M.matte,k*.24,2.66,.76).rotation.z=k*-.2;} add(new THREE.TorusGeometry(.24,.035,8,20,Math.PI),M.matte,0,2.20,.75).rotation.z=Math.PI; add(new THREE.SphereGeometry(.62,24,12,0,7,0,Math.PI/2),M.rouge,0,2.82,0).scale.set(1,1.05,1); add(new THREE.TorusGeometry(.60,.10,10,28).rotateX(Math.PI/2),M.white,0,2.86,0); add(new THREE.SphereGeometry(.15,14,10),M.white,0,3.52,0);
    for(const k of [-1,1])add(new THREE.CapsuleGeometry(.07,.7,6,12),M.steel,k*.72,1.35+(k>0?.28:0),.12).rotation.z=k>0?-.9:.5; const w=add(new THREE.BoxGeometry(.10,.95,.05),M.chrome,1.12,1.95,.14);w.rotation.z=-.25; add(new THREE.TorusGeometry(.15,.055,8,18,4.6),M.chrome,1.25,2.46,.14).rotation.z=.6; b.position.set(6.6,.07,15.6); b.rotation.y=-.25; b.scale.setScalar(1.1); g.add(b); post(6.6,15.6,.95); api_m=b; }
  // piles de pneus et barils
  for(const [x,z,n] of [[-7.9,6.6,4],[-8.6,7.7,3],[8.1,6.4,3]]){ for(let i=0;i<n;i++) m.add(G.cyl,x+Math.sin(i*2)*.05,.2+i*.27,z,.78,.25,.78,0x1d1f26,i).add(G.cyl,x+Math.sin(i*2)*.05,.2+i*.27,z,.42,.26,.42,0x4a4f5c,i); m.add(G.ball,x,.2+n*.27-.04,z,.74,.16,.74,SNOW); post(x,z,.45); } for(const [x,z,k] of [[8.2,8,0x0b4ea2],[8.6,9.1,ORANGE]]){m.add(G.cyl,x,.55,z,.62,1,.62,k).add(G.cyl,x,.55,z,.65,.08,.65,IRON).add(G.ball,x,1.06,z,.58,.18,.58,SNOW);post(x,z,.36);}
  g.add(m.mesh(vc),side.mesh(siding),glow.mesh(new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),false,false),flat.mesh(vc,false,true));
  const mascot=api_m; return {world:W,local:L,tick:t=>{mascot.rotation.z=Math.sin(t*2.4)*.05;mascot.rotation.y=-.25+Math.sin(t*1.1)*.18;}}; }

/* ---------- atelier: l'auto sur un plateau, vue de tous les côtés ---------- */
export function buildBay(calm){ const s=new THREE.Scene(),M=materials(),W=24,D=22,H=7,b=new Builder(),glow=new Builder(),vc=new THREE.MeshLambertMaterial({vertexColors:true}); s.background=new THREE.Color(0x1c2030);
  s.add(new THREE.HemisphereLight(0xeef1ff,0x8b90a8,2.3)); const l=new THREE.DirectionalLight(0xfff1de,2.5); l.position.set(5,9,6.5); l.castShadow=true; l.shadow.mapSize.set(2048,2048); Object.assign(l.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:26}); l.shadow.bias=-.0005; l.shadow.normalBias=.03; s.add(l); for(const [k,x,z] of [[0xff3fc0,-7,-5],[TEAL,7,-4]]){const p=new THREE.PointLight(k,60,18,1.8);p.position.set(x,2.6,z);s.add(p);}
  const ft=canvasTex(256,256,q=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){q.fillStyle=(i+j)%2?'#3c4254':'#4a5166';q.fillRect(i*128,j*128,128,128);}}); ft.wrapS=ft.wrapT=THREE.RepeatWrapping; ft.repeat.set(W/2.4,D/2.4); const fl=new THREE.Mesh(new THREE.PlaneGeometry(W,D).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({map:ft})); fl.receiveShadow=true; s.add(fl);
  for(const [x,z,w,ry] of [[0,-D/2,W,0],[-W/2,0,D,Math.PI/2],[W/2,0,D,-Math.PI/2],[0,D/2,W,Math.PI]]){const q=new THREE.Mesh(new THREE.PlaneGeometry(w,H),std(0x4a5272));q.position.set(x,H/2,z);q.rotation.y=ry;s.add(q);b.at(x,0,z,ry).box(0,.6,.03,w,1.2,.06,0x262b3a).box(0,1.23,.05,w,.07,.08,ORANGE);} b.at(); const top=new THREE.Mesh(new THREE.PlaneGeometry(W,D).rotateX(Math.PI/2),std(0x2a2f3f)); top.position.y=H; s.add(top); for(const x of [-6,0,6])for(const z of [-5,3])glow.box(x,H-.1,z,3.6,.06,.7,0xfff6e2);
  // plateau
  { const r=4.3; b.add(G.cyl,0,.05,0,r*2,.1,r*2,0x23283a); const q=new THREE.Mesh(new THREE.CylinderGeometry(r-.12,r-.05,.06,72),std(0x59607a)); q.position.y=.11; q.receiveShadow=true; s.add(q); const e=new THREE.Mesh(new THREE.TorusGeometry(r-.02,.035,8,90).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:TEAL,toneMapped:false})); e.position.y=.11; s.add(e); }
  // mur du fond: néon et ailerons accrochés
  { const t=canvasTex(1024,256,(q,w,h)=>{q.clearRect(0,0,w,h);q.font='900 170px Overpass,Arial';q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';q.shadowColor='#ff3fc0';q.shadowBlur=36;q.strokeStyle='#ff8fdc';q.lineWidth=9;for(let i=0;i<3;i++)q.strokeText('Ti-Boulon',w/2,h*.54);q.shadowBlur=0;q.strokeStyle='#fff';q.lineWidth=3;q.strokeText('Ti-Boulon',w/2,h*.54);}); const p=new THREE.Mesh(new THREE.PlaneGeometry(8,2),new THREE.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,depthWrite:false})); p.position.set(0,5.2,-D/2+.12); s.add(p); }
  [['gt',M.rouge,-7.6],['double',M.white,-3.8],['geant',M.yellow,0],['sport',M.blue,3.8],['gt',M.white,7.6]].forEach(([k,m,x])=>{const w=wingMesh(k,m,M.black);w.position.set(x,k==='geant'?2.35:2.7,-D/2+.62);w.rotation.x=.35;s.add(w);b.box(x,2.62,-D/2+.1,2.6,1.7,.08,0x2c3246);});
  // murs de côté: jantes et outils
  { const w=makeWheel({r:.42,w:.26,x:0,y:0,z:0}); RIMS.slice(0,6).forEach(([,c],i)=>{const r=M.rim.clone();r.color.setHex(c);r.metalness=.55;for(const [x,ry] of [[-W/2+.2,0],[W/2-.2,Math.PI]]){const g=new THREE.Group();g.position.set(x,2.9+(i%2)*1.2,-6+i*2.2);g.rotation.y=ry;g.add(new THREE.Mesh(w.rim,r),new THREE.Mesh(w.tyre,M.tyre));s.add(g);}}); }
  b.box(-8.4,.75,-9.4,3.2,1.5,.9,0xd3222a).box(-8.4,1.55,-9.4,3.3,.1,1,IRON); for(let i=0;i<4;i++)b.box(-8.4,.28+i*.34,-8.94,3,.04,.03,0x8b1419).box(-8.4,.42+i*.34,-8.93,1,.05,.05,0xc3c8d0); for(const [x,z,n] of [[8.6,-9,4],[9.6,-8.4,3],[7.7,-9.4,2]])for(let i=0;i<n;i++)b.add(G.cyl,x,.16+i*.3,z,.9,.28,.9,0x1a1c22,i).add(G.cyl,x,.16+i*.3,z,.5,.29,.5,0x565c6b,i);
  const man=new THREE.Group(); { const q=new Builder(),P=0x3b4b7a; stamp(q,q,{outfit:'shirt',cap:'tuqueB',coat:P,hat:ORANGE,skin:0xe0ab88,fem:false,beard:true,hairC:0x4a3020,pants:P,shoe:0x3a2a1f,arms:[[-.05,.08,-.3,0],[-2.45,.10,-.5,0]]}); q.box(.34,2.06,.16,.05,.42,.05,0xc3c8d0,0,.2,-.1); man.add(q.mesh(vc)); man.position.set(-6.1,0,-3.4); man.rotation.y=1.0; s.add(man); }
  s.add(b.mesh(vc),glow.mesh(new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),false,false)); const skids=makeDrift(s,calm); let car=null,spin=0; const bin=[], box=new THREE.Box3();
  return { scene:s, get car(){return car;}, show(id,d){ const {col,...t}=d; if(car){s.remove(car.g);bin.push([car,2]);} car=makeCar(id,col,t); car.top=box.setFromObject(car.g.children[0]).max.y; car.g.position.y=.14; s.add(car.g); skids.color(t.smoke); }, clear(){ if(car){s.remove(car.g);car.dispose();car=null;} skids.puffs.length=0; },
    tick(dt,t,burn){ for(const b of bin)b[1]--; while(bin.length&&bin[0][1]<0)bin.shift()[0].dispose(); car?.tick?.(t); if(car?.beacon)car.beacon.rotation.y=t*4; man.rotation.z=Math.sin(t*2)*.03; if(car){ const r=car.wheels.slice(-2); if(burn){spin+=dt*26;r.forEach(w=>w.w.rotation.x=spin);} skids.tick(dt,{x:0,z:0,h:0,vx:0,vz:-7,off:false,rear:r.map(w=>[w.p.position.x,w.p.position.z-.3])},burn?.24:0,true); } } }; }
