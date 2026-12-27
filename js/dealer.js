import * as THREE from 'three';
import { Builder, G, canvasTex } from './build.js';
import { stamp } from './gens.js';
import { MAT } from './matter.js';
import { MODELS, makeCar } from './cars.js';
/* Autos Saint-Flocon (commerce inventé): coordonnées locales, x le long de la rue, +z vers la rue, chaussée à z=26. */
const SNOW=0xf5f7ff, IRON=0x3a3f4b, WHITE=0xf4f2ec, BLUE=0x0b4ea2, RED=0xd92f27;
export const DEALER={ has:(x,z)=>Math.abs(x)<32&&z>-11&&z<24, near:(x,z)=>Math.abs(x)<30&&z>-1&&z<30.5, exit:[5,17] };
const SHOW=[['puce',-24,12.6,.3],['aurore',-16.6,12.6,.3],['bucheron',-8.6,12.4,.3],['charrue',21.5,12.2,-.3],['eclair',-15.2,2,.3],['blizzard',-7,0,0],['comete',1.9,1.7,-.3]];
export function buildDealer(scene,pos,{vc,siding,sign,spruce,obb,round}){
  const g=new THREE.Group(); g.position.set(pos.x,0,pos.z); g.rotation.y=pos.ry; scene.add(g);
  const m=new Builder(),side=new Builder(),glow=new Builder(),flat=new Builder(),glass=new Builder(),c=Math.cos(pos.ry),s=Math.sin(pos.ry);
  const W=(x,z)=>[pos.x+x*c+z*s,pos.z-x*s+z*c],L=(x,z)=>{const dx=x-pos.x,dz=z-pos.z;return[dx*c-dz*s,dx*s+dz*c];},block=(x,z,hw,hd,ry=0)=>obb(...W(x,z),hw,hd,pos.ry+ry),post=(x,z,r=.25)=>round(...W(x,z),r),put=(...a)=>{const q=sign(...a);g.add(q);return q;};
  // cour asphaltée, allée ouverte sur la rue
  flat.box(0,.03,13.2,58,.07,13.6,0x858b99).box(5,.035,20.6,10,.07,4,0x858b99); for(const x of [-28,-20.4,-12.6,-4.6,14.6,28]) flat.box(x,.07,12.6,.12,.02,6.4,0xffffff); flat.box(5,.07,18.6,.16,.02,3.4,0xf2c84b);
  // salle d'exposition vitrée
  m.box(-7,.12,0,26.4,.24,12.4,0xd9d5cc); side.box(-7,2.7,-5.8,26,5,.4,WHITE); m.box(-7,5.55,.3,27,.9,13.4,BLUE).box(-7,6.06,.3,26.6,.16,13,SNOW).box(-7,5.06,.3,26.6,.1,13,WHITE); for(const x of [-20,-13.5,-.5,6]) m.box(x,2.6,6,.24,4.9,.24,WHITE); for(const z of [-2,2]) m.box(-20,2.6,z,.2,4.9,.2,WHITE); m.box(-7,.4,6,26,.3,.16,IRON).box(-20,.4,0,.16,.3,12,IRON).box(-7,3.9,6,26,.1,.12,WHITE);
  glass.box(-7,2.7,6,26,4.6,.05,0xcfe6fb).box(-20,2.7,0,.05,4.6,12,0xcfe6fb); for(const x of [-9.6,-4.4]) m.box(x,1.6,6.05,.12,2.9,.14,IRON); m.box(-7,3.05,6.05,5.3,.12,.14,IRON).box(-7,1.6,6.05,.1,2.9,.14,IRON).box(-7.35,1.5,6.12,.05,.7,.06,0xd9b45b).box(-6.65,1.5,6.12,.05,.7,.06,0xd9b45b);
  for(const x of [-17,-10.5,-3.5,3]) for(const z of [-3,2.6]) glow.box(x,4.98,z,3.2,.08,1.1,0xfff3d6); m.box(-16.6,.75,-2.4,3.4,1,1,0x9b6a42).box(-16.6,1.28,-2.4,3.6,.08,1.2,WHITE).box(-16.2,1.55,-2.4,.7,.46,.06,IRON).box(1.8,.55,-3.4,3,.5,1,RED).box(1.8,1,-3.85,3,.6,.2,RED); for(const x of [-19,4.8]){m.add(G.cyl,x,.55,-4.6,.8,.7,.8,WHITE);for(let i=0;i<5;i++)m.add(G.cone,x+Math.sin(i*1.26)*.3,1.5,-4.6+Math.cos(i*1.26)*.3,.4,1.5,.4,0x3f7f5a,i,.25);}
  put('Roule dans le blanc',-7,3.1,-5.52,0,9,1.1,'#d92f27'); put('Autos Saint-Flocon',-7,5.55,7.06,0,12.4,.8,'#0b4ea2');
  // atelier: deux portes de garage
  side.box(14,2.9,-.2,16,5.8,12,0xc7cdda); m.box(14,.3,-.2,16.2,.6,12.2,0x8f95a4).box(14,5.95,-.2,16.6,.4,12.6,BLUE).box(14,6.2,-.2,16.2,.16,12.2,SNOW); for(const x of [10,17.8]){ m.box(x,2.05,5.82,5.2,4.1,.1,IRON); for(let i=0;i<5;i++) m.box(x,.46+i*.78,5.9,4.8,.7,.08,WHITE); for(const k of [-1.5,-.5,.5,1.5]) glow.box(x+k,2.8,5.96,.76,.42,.04,0xffd592); } put('Atelier',14,5.1,5.86,0,3.4,.62,'#14264a');
  block(-7,0,13.3,6.4); block(14,-.2,8.2,6.2);
  // totem et fanions
  m.box(13,3.4,18.4,.36,6.8,.36,IRON).box(13,.3,18.4,1.2,.6,1.2,0x9a98a0).box(13,6.9,18.4,5.6,.2,.6,SNOW); put('Autos Saint-Flocon',13,6.05,18.6,0,5.4,1.35); put('Autos Saint-Flocon',13,6.05,18.2,Math.PI,5.4,1.35); post(13,18.4,.6);
  const pole=(x,z)=>{m.add(G.cyl,x,2.6,z,.14,5.2,.14,IRON).add(G.ball,x,5.25,z,.26,.26,.26,0xd9b45b);post(x,z);}; pole(-28.6,18.4); pole(28.6,18.4); const cols=[RED,0xffffff,BLUE,0xf2c84b],string=(A,B,sag)=>{const n=Math.round(Math.hypot(B[0]-A[0],B[2]-A[2])/.95);for(let i=1;i<n;i++){const t=i/n,x=A[0]+(B[0]-A[0])*t,z=A[2]+(B[2]-A[2])*t,y=A[1]+(B[1]-A[1])*t-Math.sin(t*Math.PI)*sag;m.box(x,y-.2,z,.34,.34,.03,cols[i%4],Math.atan2(-(B[2]-A[2]),B[0]-A[0]),0,Math.PI/4);} for(let i=0;i<12;i++){const f=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t-Math.sin(t*Math.PI)*sag,A[2]+(B[2]-A[2])*t],p=f(i/12),q=f((i+1)/12),d=q.map((v,k)=>v-p[k]),l=Math.hypot(...d);m.add(G.box,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.03,l,.03,IRON,Math.atan2(d[0],d[2]),Math.acos(d[1]/l));} };
  string([-28.6,5.1,18.4],[13,5.2,18.4],1.1); string([13,5.2,18.4],[28.6,5.1,18.4],.7); string([-28.6,5.1,18.4],[-20,5.6,7],.5); string([28.6,5.1,18.4],[22,5.8,6.2],.5);
  // autos en montre, chacune avec son prix
  const cars={}, table=new THREE.Group(); m.add(G.cyl,-7,.3,0,6.4,.16,6.4,IRON); glow.add(G.cyl,-7,.33,0,6.1,.12,6.1,0xffe9c4); m.add(G.cyl,-7,.36,0,5.8,.12,5.8,WHITE); table.position.set(-7,.42,0); g.add(table);
  for(const [id,x,z,ry] of SHOW){ const o=MODELS.find(k=>k.id===id),k=makeCar(id,undefined,null,id==='blizzard'?1:.65); cars[id]=k; const hall=z<7; if(id==='blizzard')table.add(k.g); else { k.g.position.set(x,hall?.25:.07,z); k.g.rotation.y=ry; g.add(k.g); if(!hall)block(x,z,o.hw,o.hd,ry); } const px=id==='blizzard'?-1.6:id==='eclair'?-12.2:x+(ry>0?-1:1)*(o.hw+1),pz=hall?5:z+1.5; put(`${o.name}, ${o.price.toLocaleString('fr-CA')} $`,px,1.25,pz,0,2.5,.5,'#d92f27'); m.box(px,.6,pz-.03,.08,1.1,.08,IRON); }
  for(const [x,z,k] of [[-30.5,4,1.3],[-26,-8,1.5],[25.5,-8.6,1.3]]){spruce(m,x,z,k);post(x,z,.5);}
  g.add(m.mesh(vc),side.mesh(siding),glow.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false,false),flat.mesh(vc,false,true),glass.mesh(new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.2,depthWrite:false}),false,false));
  // bonhomme gonflable
  const joints=[]; { let par=new THREE.Group(); par.userData.soft=1; par.position.set(11.4,.1,13.6); g.add(par); const base=new Builder().box(0,.25,0,.9,.5,.9,IRON).mesh(vc); par.add(base); const face=canvasTex(128,128,q=>{q.fillStyle='#d92f27';q.fillRect(0,0,128,128);q.fillStyle='#fff';for(const x of [40,88]){q.beginPath();q.arc(x,48,15,0,7);q.fill();}q.fillStyle='#14264a';for(const x of [43,91]){q.beginPath();q.arc(x,50,7,0,7);q.fill();}q.strokeStyle='#fff';q.lineWidth=9;q.lineCap='round';q.beginPath();q.arc(64,72,26,.3,2.84);q.stroke();});
    for(let i=0;i<8;i++){ const j=new THREE.Group(),q=new Builder().add(G.cyl,0,.31,0,.62-i*.02,.66,.62-i*.02,i%2?0xc4251f:RED); j.position.y=i?.6:.5; if(i===7){const f=new THREE.Mesh(new THREE.PlaneGeometry(.52,.52),new THREE.MeshLambertMaterial({map:face}));f.position.set(0,.34,.31);j.add(f);for(let k=0;k<5;k++)q.box((k-2)*.1,.78,0,.05,.36,.05,0xf2c84b,0,0,(2-k)*.22);} j.add(q.mesh(vc)); par.add(j); joints.push(j); if(i===5)for(const k of [-1,1]){const a=new THREE.Group();a.position.set(k*.26,.3,0);a.add(new Builder().add(G.cyl,k*.55,0,0,.24,1.1,.24,RED,0,0,Math.PI/2).box(k*1.16,0,0,.16,.34,.05,0xf2c84b).mesh(vc));j.add(a);joints.push(a);a.userData.k=k;} par=j; } post(11.4,13.6,.55); }
  // vendeuse à l'accueil
  const clerk=new THREE.Group(); clerk.userData.soft=1; { const q=new Builder(); stamp(q,q,{mats:[MAT.cloth,MAT.paint],outfit:'shirt',coat:BLUE,skin:0xe8b796,fem:true,hair:'queue',hairC:0x7a4a2a,beard:null,pants:0x23304f,arms:[[-.05,.06,-.25,0],[-2.5,.12,-.45,0]]}); clerk.add(q.mesh(vc)); clerk.position.set(-1.4,.07,9.4); g.add(clerk); post(-1.4,9.4,.35); }
  let last=null; const tick=t=>{ const dt=last===null?0:Math.min(.05,Math.max(0,t-last)); last=t; table.rotation.y=t*.35; let i=0; for(const j of joints){ if(j.userData.k){j.rotation.z=j.userData.k*(.5+Math.sin(t*6.1+j.userData.k)*.55);continue;} j.rotation.z=Math.sin(t*3.1-i*.55)*(.05+i*.028); j.rotation.x=Math.sin(t*2.3-i*.45)*(.03+i*.022); i++; }
    const u=api.guest?.(); let want=0; if(u){const [x,z]=L(u.x,u.z);if(Math.hypot(x+1.4,z-9.4)<14)want=Math.atan2(x+1.4,z-9.4);} clerk.rotation.y+=Math.atan2(Math.sin(want-clerk.rotation.y),Math.cos(want-clerk.rotation.y))*Math.min(1,dt*4); clerk.rotation.z=Math.sin(t*2.2)*.03; };
  const api={tick,world:W,local:L,cars,guest:null,joints}; return api;
}
