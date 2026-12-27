import * as THREE from 'three';
import { Soup, lp, ss, materials } from './coach.js';
import { canvasTex } from './build.js';
/* Pièces du garage: ailerons, motifs de peinture, néons. Les prix sont en argent de jeu; une pièce achetée reste à l'auto. */
export const WINGS=[{id:'aucun',name:'Aucun',price:0},{id:'becquet',name:'Becquet',price:400},{id:'sport',name:'Sport',price:900},{id:'gt',name:'GT',price:2500},{id:'double',name:'Double étage',price:3500},{id:'geant',name:'Géant',price:5000}];
export const DECOS=[{id:'aucun',name:'Aucun',price:0},{id:'double',name:'Deux bandes',price:600,col:0xf3f1ea},{id:'large',name:'Bande large',price:600,col:0xf3f1ea},{id:'flancs',name:'Lignes de côté',price:600,col:0xf3f1ea},{id:'damier',name:'Damier',price:600,col:0x2a2e38},{id:'flammes',name:'Flammes',price:1200,col:0xe8542f}];
export const RIM_PRICE=800, NEON_PRICE=1500, SMOKE_PRICE=300;
export const RIMS=[['noir',0x1b1d22],['argent',0xc3c8d0],['or',0xd9a02e],['blanc',0xf3f1ea],['rouge',0xd3222a],['bleu ciel',0x1c9be0],['vert',0x35a852],['rose',0xf0469f]];
export const NEONS=[['bleu',0x2f7dff],['turquoise',0x12e6d2],['vert',0x35ff5e],['jaune',0xffd91f],['rouge',0xff2323],['rose',0xff2fb4],['violet',0x8a3dff],['arc-en-ciel',-1]];
export const SMOKES=[['blanche',0],['rose',0xff7cc8],['bleue',0x5db4ff],['verte',0x6fe08a],['jaune',0xffdc5a],['orange',0xff9a4a],['violette',0xb48cff],['noire',0x3a3d48]];
// points d'ancrage de l'aileron (hauteur, position, demi-largeur) et zone des motifs (nez, bas et haut des flancs)
const SPOT={ flocon:[1.835,-1.80,.66,2.08,.60,1.12], puce:[1.485,-.98,.50,1.62,.42,.92], bucheron:[1.325,-2.52,.88,2.74,.66,1.28], aurore:[.955,-1.98,.68,2.32,.34,.86], charrue:[2.335,-2.72,1.10,2.52,1.0,1.78], eclair:[.895,-1.86,.70,2.28,.28,.80], blizzard:[.895,-1.96,.70,2.34,.28,.80], comete:[.885,-2.14,.76,2.52,.22,.80] };

/* ---------- ailerons ---------- */
function foil(s,{hw,y,z,chord,th=.045,att=.18,bow=0,drop=0,n=14}){ const m=18; s.grid(Array.from({length:n+1},(_,i)=>{const u=i/n,x=hw*u,k=1-.12*u*u,y0=y+bow*(1-u*u)-drop*ss(.8,1,u),c=chord*k;return Array.from({length:m+1},(_,j)=>{const a=j/m*2*Math.PI,q=(1-Math.cos(a))/2,h=th*1.7*Math.sqrt(q)*(1-q)+.003;return [x,y0-.10*c*4*q*(1-q)*.5+Math.sign(Math.sin(a))*h*(Math.abs(Math.sin(a))>1e-6?1:0)+q*c*Math.tan(att),z-q*c];});}),true,true); }
// montant plat qui suit un tracé [y,z]
function strut(s,x,path,wx,wd,lean=0){ const n=path.length; s.grid(path.map(([y,z],i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(n-1,i+1)],dy=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dy,dz)||1,ny=-dz/l*wd,nz=dy/l*wd,X=x+lean*i/(n-1);return [[X-wx,y-ny,z-nz],[X+wx,y-ny,z-nz],[X+wx,y+ny,z+nz],[X-wx,y+ny,z+nz],[X-wx,y-ny,z-nz]];})); }
const arc=(pts,n=10)=>{const c=new THREE.CatmullRomCurve3(pts.map(([y,z])=>new THREE.Vector3(0,y,z)));return c.getPoints(n).map(p=>[p.y,p.z]);};
export function buildWing(kind,y,z,hw){ const c=new Soup(),d=new Soup(),plate=(x,y0,h,z0,w,col=d)=>col.blob([x,y0,z0],[.024,h,w],.22);
  if(kind==='becquet'){ foil(c,{hw,y:y+.012,z:z+.02,chord:.30,th:.03,att:.42,bow:.006,drop:.03}); foil(d,{hw:hw*.98,y:y+.0,z:z+.03,chord:.24,th:.02,att:.30,drop:.03}); }
  if(kind==='sport'){ const h=y+.20; foil(c,{hw:hw*1.12,y:h,z:z-.02,chord:.30,att:.16,bow:.02}); for(const x of [hw*.62])d.blob([x,y+.095,z-.13],[.045,.24,.20],.45,true,-.18); plate(hw*1.12,h-.005,.15,z-.16,.34,c); }
  if(kind==='gt'){ const h=y+.40; foil(c,{hw:hw*1.26,y:h,z:z-.06,chord:.36,th:.05,att:.20,bow:.015}); foil(d,{hw:hw*1.24,y:h+.105,z:z-.40,chord:.10,th:.012,att:.75}); strut(d,hw*.52,arc([[y-.03,z+.16],[y+.22,z+.13],[y+.50,z+.02],[y+.485,z-.12],[h+.04,z-.19]]),.011,.042); d.box(hw*.52,y+.005,z+.16,.07,.012,.16); plate(hw*1.26,h-.02,.30,z-.24,.50); c.box(hw*1.275,h-.10,z-.24,.004,.03,.40); }
  if(kind==='double'){ const h=y+.27; foil(c,{hw:hw*1.16,y:h,z:z-.02,chord:.34,att:.14,bow:.01}); foil(c,{hw:hw*1.16,y:h+.25,z:z-.10,chord:.28,att:.24,bow:.01}); for(const x of [hw*.45,hw*.95])strut(d,x,[[y-.03,z-.04],[h+.01,z-.13]],.012,.075); strut(d,hw*.45,[[h+.02,z-.15],[h+.27,z-.20]],.008,.05); plate(hw*1.16,h+.12,.46,z-.19,.46); }
  if(kind==='geant'){ const h=y+.88,w=hw*1.42; foil(c,{hw:w,y:h,z:z-.02,chord:.62,th:.075,att:.20,bow:.03}); foil(d,{hw:w*.98,y:h+.20,z:z-.62,chord:.18,th:.016,att:.85}); for(const x of [hw*.62]){strut(d,x,[[y-.03,z+.10],[y+.45,z+.02],[h+.02,z-.16]],.016,.06,.06);strut(d,x,[[y-.03,z-.30],[y+.45,z-.30],[h+.04,z-.36]],.016,.05,.06);d.tube([[x+.01,y+.05,z+.09],[x+.05,h-.12,z-.31]],.018,true,4,8);d.tube([[x+.01,y+.05,z-.29],[x+.05,h-.12,z-.06]],.018,true,4,8);} d.tube([[-hw*.66,y+.46,z-.14],[0,y+.46,z-.14],[hw*.66,y+.46,z-.14]],.018,false,4,8); plate(w,h+.02,.62,z-.36,.86); for(const k of [-.2,0,.2])c.box(w+.014,h+.02+k*.7,z-.36+k*.3,.006,.045,.62,true,.25); }
  return {c:c.build(),d:d.build()}; }

/* ---------- motifs peints ---------- */
const MASK={ double:'float a=abs(vDp.x);k=top*(smoothstep(.07,.076,a)-smoothstep(.25,.256,a));',
  large:'float a=abs(vDp.x);k=top*(1.-smoothstep(.26,.266,a));k2=top*(smoothstep(.30,.306,a)-smoothstep(.325,.331,a));k=max(k,k2);k2=0.;',
  flancs:'float y=(vDp.y-Y0)/(Y1-Y0),w=vDp.z*.05;k=(1.-top)*max(smoothstep(.40+w,.41+w,y)-smoothstep(.62+w,.63+w,y),smoothstep(.29+w,.30+w,y)-smoothstep(.34+w,.35+w,y));',
  damier:'float y=(vDp.y-Y0)/(Y1-Y0),h=(Y1-Y0)*.16;vec2 q=floor(vec2(vDp.z,vDp.y-Y0-(Y1-Y0)*.34)/h);k=(1.-top)*step(0.,q.y)*step(q.y,1.)*mod(q.x+q.y,2.);vec2 r=floor(vDp.xz/.17);k=max(k,top*step(abs(dn.z),.72)*step(ZF-1.15,vDp.z)*mod(r.x+r.y,2.));',
  flammes:'float u=ZF-vDp.z,c=mix((vDp.y-Y0)/(Y1-Y0)*2.6,abs(vDp.x)*3.6+.35,top);float f=flame(u,c,1.75*S),g=flame(u+.12,c,.98*S);k=smoothstep(0.,.02,f);k2=smoothstep(0.,.02,g);' };
export function decorate(mat,id,t){ if(!MASK[t.deco])return; const [,,,zf,y0,y1]=SPOT[id],kind=t.deco,f=v=>v.toFixed(3),u={value:new THREE.Color(t.decoCol??0xffffff)}; mat.customProgramCacheKey=()=>'motif'+kind+id;
  mat.onBeforeCompile=s=>{ s.uniforms.decoCol=u; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDp;varying vec3 vDn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDp=position;vDn=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vDp;varying vec3 vDn;uniform vec3 decoCol;const float ZF=${f(zf)};const float Y0=${f(y0)};const float Y1=${f(y1)};const float S=${f(id==='charrue'?.8:id==='puce'?.8:1)};
float flame(float u,float c,float L){float w=c+sin(u*4.2+c*2.)*.16;float i=floor(w);float v=1.-abs(fract(w)*2.-1.);return L*(.22+.78*pow(v,1.5)*(.72+.28*sin(i*4.7+1.)))-u;}`).replace('#include <color_fragment>',`#include <color_fragment>
{vec3 dn=normalize(vDn);float top=1.-smoothstep(.62,.72,abs(dn.x));float k=0.,k2=0.;${MASK[kind]}diffuseColor.rgb=mix(diffuseColor.rgb,decoCol,clamp(k,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,mix(decoCol,vec3(1.,.92,.45),.75),clamp(k2,0.,1.));}`); }; }

/* ---------- pose sur l'auto ---------- */
let halo=null; const wings={};
export function addTuning(body,g,id,t,paint){ const own=[],m=materials(),[y,z,hw,zf]=SPOT[id],neon=[];
  if(t.wing&&t.wing!=='aucun'){ const w=wings[id+t.wing]??=buildWing(t.wing,y,z,hw); let c=paint; if(t.wingCol!=null){c=paint.clone();c.onBeforeCompile=()=>{};c.customProgramCacheKey=()=>'aileron';c.color.setHex(t.wingCol);own.push(c);} else if(t.deco&&t.deco!=='aucun'){c=paint.clone();c.onBeforeCompile=()=>{};c.customProgramCacheKey=()=>'aileron';own.push(c);} for(const [q,k] of [[w.c,c],[w.d,m.black]]){const e=new THREE.Mesh(q,k);e.castShadow=e.receiveShadow=true;body.add(e);} }
  if(t.neon){ halo??=canvasTex(128,256,(q,w,h)=>{q.clearRect(0,0,w,h);q.filter='blur(13px)';q.fillStyle='#fff';q.beginPath();q.roundRect(30,34,w-60,h-68,20);q.fill();q.fill();}); const p=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo,transparent:true,opacity:.95,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})), W=hw>1?2.6:id==='bucheron'?2.1:id==='puce'?1.7:1.95; p.scale.set(W+1.9,1,zf*2+1.7); p.position.y=.055; p.renderOrder=2; g.add(p); const bar=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({toneMapped:false,fog:false})),low={flocon:.42,bucheron:.42,charrue:.62}[id]||.15; const L=id==='charrue'?1.1:zf*.62,cz=id==='charrue'?-.1:0; for(const k of [-1,1]){const b=k<0?bar:bar.clone();b.scale.set(.03,.03,L*1.6);b.position.set(k*(W/2-.13),low,cz);g.add(b);} neon.push(p.material,bar.material); own.push(p.material,bar.material,p.geometry,bar.geometry); if(t.neon>0)neon.forEach(q=>q.color.setHex(t.neon)); else neon.forEach(q=>q.color.setHSL(.55,1,.6)); }
  return {tick:t.neon===-1?s=>neon.forEach(q=>q.color.setHSL(s*.12%1,1,.58)):null,dispose(){own.forEach(q=>q.dispose());}}; }
