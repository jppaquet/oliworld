import * as THREE from 'three';
import { LISTINGS, TOWN, money } from './data.js';
import { PHOTOS } from './photos.js';
import { buildTown, nodes, edges, lots, nearest, route, PARK, RINK, PATIO, UNI, AUTO, FOOD, SHOP, SPAS, WORLD, LAKE, AREAS } from './town.js';
import { makeSpray } from './snow.js';
import { MODELS, COLORS, modelOf, makeCar, studio } from './cars.js';
import { carEnv } from './coach.js';
import { makeDrift } from './drift.js';
import { DEALER } from './dealer.js';
import { GARAGE, buildBay } from './garage.js';
import { WINGS, DECOS, RIMS, NEONS, SMOKES, RIM_PRICE, NEON_PRICE, SMOKE_PRICE } from './tune.js';
import { IGA, FOODS, foodOf, buildStore } from './iga.js';
import { ICE, POND } from './rink.js';
import { makeWalkers } from './walkers.js';
import { CAMPUS } from './campus.js';
import { RUNS, placeName } from './ski.js';
import { buildHouse, plan, ROOM } from './interior.js';
import { SUN, canvasTex } from './build.js';
import { makeMusic } from './disco.js';

const $=id=>document.getElementById(id), el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, touch=matchMedia('(pointer: coarse)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), num=n=>n.toLocaleString('fr-CA');

/* ---------- mémoire locale ---------- */
let mem={fav:[],f:{},calc:{down:15,rate:4.5}}; try{mem={...mem,...JSON.parse(localStorage.getItem('tour-du-quartier')||'{}')};}catch{}
const save=()=>{try{localStorage.setItem('tour-du-quartier',JSON.stringify(mem));}catch{} purse();};
// barre d'argent: le montant, et ce qui vient d'être gagné ou dépensé pendant quelques secondes
let shownCash=null, gt; function purse(){ if(mem.cash===shownCash||typeof mem.cash!=='number')return; const d=shownCash===null?0:mem.cash-shownCash; shownCash=mem.cash; $('purse').textContent=money(mem.cash); if(d){const g=$('gain');g.textContent=(d>0?'+':'−')+money(Math.abs(d));g.dataset.s=d>0?'plus':'moins';g.hidden=false;clearTimeout(gt);gt=setTimeout(()=>g.hidden=true,4000);} if(d&&mode==='garage')renderTune(); }
const own={}; // photos ajoutées par la personne, par annonce
const db=new Promise(r=>{try{const q=indexedDB.open('tour-du-quartier',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null);}catch{r(null);}});
const loadOwn=async()=>{const d=await db;if(!d)return;await Promise.all(LISTINGS.map(L=>new Promise(r=>{const q=d.transaction('photos').objectStore('photos').get(L.id);q.onsuccess=()=>{if(q.result)own[L.id]=q.result;r();};q.onerror=r;})));};
const saveOwn=async L=>{const d=await db;if(!d)return false;return new Promise(r=>{const t=d.transaction('photos','readwrite');t.objectStore('photos').put(own[L.id]||[],L.id);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>r(false);});};

/* ---------- photos ---------- */
for(const [k,L] of LISTINGS.entries()){
  L.rooms=[...new Set(plan(L).flatMap(l=>l.rooms).filter(r=>r.t!=='escalier').map(r=>r.label))];
  const by=t=>PHOTOS.filter(p=>p.room===t), c={}; L.stock=[];
  for(const label of L.rooms){ const t=Object.keys(ROOM).find(k=>label.startsWith(ROOM[k])), a=by(t); if(!a.length)continue; const i=c[t]=(c[t]??-1)+1; if(t==='sam'&&k%2)continue;
    const p=a[(k*(t==='chambre'?2:1)+i+(t==='sam'?k>>1:0))%a.length]; if(L.stock.some(s=>s.src===p.file))continue; L.stock.push({room:label,src:p.file,w:p.w,h:p.h,credit:p}); }
}
const photosOf=L=>{const m=own[L.id]||[]; return [...m,...L.stock.filter(s=>!m.some(o=>o.room===s.room))];};

/* ---------- rendu ---------- */
const canvas=$('view'), renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; renderer.toneMapping=THREE.NeutralToneMapping; renderer.toneMappingExposure=1.14;
const cam=new THREE.PerspectiveCamera(58,1,.1,2600); cam.rotation.order='YXZ';
const size=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.5:2));renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}; addEventListener('resize',size);

let town,scene,car,markers=[],guide,mode='intro',house=null,near=null,act=null,dest=null,path=null,busy=false;
const me={x:0,z:0,h:0,vx:0,vz:0,steer:0,spin:0}, view={yaw:0,pitch:0}, walk={x:0,z:0,h:0,yaw:0,pitch:0,bob:0};
let walkers=null, foot=null, stopping=false; // foot: joueur sorti de l'auto {x,z,yaw,pitch,h,bob}, avec {ice,vx,vz} sur la patinoire; stopping: true ou 'ice'
const here=()=>foot||me, brake=()=>keys.ShiftLeft||keys.ShiftRight||stopping;
const camPos=new THREE.Vector3(), camAt=new THREE.Vector3();
const start=()=>{const e=edges.find(e=>e.name==='rue Principale'),A=nodes[e.a],t=e.len-52;return {x:A.x+e.dx*t-e.dz*2,z:A.z+e.dz*t+e.dx*2,h:Math.atan2(e.dx,e.dz)};};

function snow(){ const n=calm?0:1400,p=new Float32Array(n*3); for(let i=0;i<n;i++){p[i*3]=Math.random()*60-30;p[i*3+1]=Math.random()*26;p[i*3+2]=Math.random()*60-30;}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.13,transparent:true,opacity:.85,depthWrite:false,map:canvasTex(32,32,c=>{const q=c.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,32,32);})})); m.frustumCulled=false;
  return {m,tick(dt,t,c){for(let i=0;i<n;i++){const k=i*3;p[k+1]-=dt*(1.1+i%5*.22);p[k]+=dt*Math.sin(t+i)*.5;for(const [a,o,s] of [[0,c.x,60],[2,c.z,60]]){const r=p[k+a]-o;if(r<-30)p[k+a]+=s;else if(r>30)p[k+a]-=s;}if(p[k+1]<0)p[k+1]+=26;}g.attributes.position.needsUpdate=true;}}; }

function marker(L){ const t=canvasTex(300,132,(g,w)=>{g.scale(.75,.75);w=400;g.fillStyle='#d92f27';g.beginPath();g.roundRect(6,6,w-12,120,22);g.fill();g.beginPath();g.moveTo(w/2-26,124);g.lineTo(w/2,168);g.lineTo(w/2+26,124);g.fill();g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.roundRect(15,15,w-30,102,15);g.stroke();g.fillStyle='#fff';g.font='800 68px Overpass,Arial';g.textAlign='center';g.fillText(money(L.price),w/2,91,w-56);});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,sizeAttenuation:false,depthTest:false,transparent:true,fog:false,toneMapped:false})); s.center.set(.5,0); s.scale.set(.15,.066,1); s.position.set(L.lotRef.x,({canadienne:12,cottage:12,chalet:12,villa:11.5,moderne:10.5})[L.style]||9,L.lotRef.z); s.renderOrder=5; scene.add(s); markers.push({s,L}); }

function shoot(sc,c,w,h){ renderer.setPixelRatio(1); renderer.setSize(w,h,false); c.aspect=w/h; c.updateProjectionMatrix(); renderer.render(sc,c); const k=document.createElement('canvas'); k.width=w;k.height=h;k.getContext('2d').drawImage(renderer.domElement,0,0); return k.toDataURL('image/jpeg',.84); }
const sunTo=(x,z)=>{town.sun.position.set(x+SUN.x*1.6,SUN.y*1.6,z+SUN.z*1.6);town.sun.target.position.set(x,0,z);};

/* ---------- commandes ---------- */
const keys={},joy={x:0,y:0,id:null,ox:0,oy:0},look={id:null,x:0,y:0,moved:0};
const typing=()=>document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName);
addEventListener('keydown',e=>{ if(e.metaKey||e.ctrlKey||e.altKey||typing())return; keys[e.code]=1;
  if(/^Arrow|Space/.test(e.code)&&document.activeElement?.tagName!=='BUTTON')e.preventDefault(); if(e.repeat||mode==='intro')return;
  if(e.code==='KeyE')use(); if(e.code==='KeyQ')iceDoor(); if(e.code==='KeyC')autoDoor(); if(e.code==='KeyP'&&mode==='shop')openCart(); if(e.code==='Space'&&document.activeElement?.tagName!=='BUTTON')mode==='ski'?town.ski.jump():mode==='drive'?(foot?.ice?windUp():carDoor()):disco(); if(e.code==='KeyB')act1(); if(e.code==='KeyK')skiKey(); if(e.code==='KeyR'&&mode==='ski')skiTop(); if(e.code==='KeyL')openList(); if(e.code==='KeyF'&&(house||near))openSheet(house?.L||near); if(e.code==='KeyH')$('help').showModal(); if(e.code==='KeyR'&&mode==='drive'&&!foot)driftKey(); if(e.code==='KeyT'&&mode==='drive'&&!foot&&!busy)unstick(); if(e.code==='KeyM')openCheat(); });
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='Space'||e.code==='KeyB')release();}); addEventListener('blur',()=>{for(const k in keys)keys[k]=0;if(foot)foot.chg=0;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const turnView=(dx,dy)=>{const k=.0032; const o=mode==='house'||mode==='shop'?walk:mode==='drive'?foot:null; if(o){o.yaw-=dx*k;o.pitch=clamp(o.pitch-dy*k,-1.2,1.2);}else{view.yaw-=dx*k*1.4;view.pitch=clamp(view.pitch+dy*k,-.15,.8);}};
canvas.addEventListener('pointerdown',e=>{ if(mode==='intro')return; document.activeElement?.blur(); if(document.pointerLockElement!==canvas)canvas.setPointerCapture?.(e.pointerId); // refusé par le navigateur quand la souris est capturée
  if(e.pointerType==='touch'&&mode!=='garage'&&e.clientX<innerWidth*.48&&joy.id===null){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;const j=$('joy');j.style.left=e.clientX+'px';j.style.top=e.clientY+'px';j.hidden=false;return;}
  if(foot&&mode==='drive'&&document.pointerLockElement===canvas){e.button===2?passPuck():act1();return;}
  look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;look.moved=0; });
canvas.addEventListener('pointermove',e=>{ if(document.pointerLockElement===canvas){if(!busy&&Math.abs(e.movementX)+Math.abs(e.movementY)<260)turnView(e.movementX,e.movementY);return;}
  if(e.pointerId===joy.id){joy.x=clamp((e.clientX-joy.ox)/55,-1,1);joy.y=clamp((e.clientY-joy.oy)/55,-1,1);$('knob').style.transform=`translate(${joy.x*34}px,${joy.y*34}px)`;}
  else if(e.pointerId===look.id){const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.moved+=Math.abs(dx)+Math.abs(dy);turnView(e.pointerType==='touch'?dx*1.7:dx*1.2,e.pointerType==='touch'?dy*1.7:dy*1.2);} });
canvas.addEventListener('wheel',e=>{ if(mode==='garage')zoom=clamp(zoom*Math.exp(e.deltaY*.0012),.55,1.25); },{passive:true});
const up=e=>{ if(e.pointerType==='mouse')release(); if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;$('joy').hidden=true;$('knob').style.transform='';} if(e.pointerId===look.id){look.id=null; if(e.type==='pointerup'&&look.moved<6&&foot&&mode==='drive'&&e.pointerType==='mouse')lock(); if(e.type==='pointerup'&&look.moved<6&&mode==='shop'&&!busy){ const locked=document.pointerLockElement===canvas,p=store.aim(cam,locked?0:e.clientX/innerWidth*2-1,locked?0:1-e.clientY/innerHeight*2)?.userData.food; if(p)grab(p); else if(!locked&&e.pointerType==='mouse')lock(); } if(e.type==='pointerup'&&look.moved<6&&mode==='house'){ const locked=document.pointerLockElement===canvas; if(pickFrame(locked?0:e.clientX/innerWidth*2-1,locked?0:1-e.clientY/innerHeight*2))return; if(!locked&&e.pointerType==='mouse')lock(); } } };
canvas.addEventListener('pointerup',up); canvas.addEventListener('pointercancel',up);
const lock=()=>{ if(touch)return; try{canvas.requestPointerLock?.()?.catch?.(()=>{});}catch{} };
const freeMouse=()=>{ if(document.pointerLockElement)document.exitPointerLock(); };

/* ---------- conduite ---------- */
const keepIn=o=>{const W=WORLD.edge;o.x=clamp(o.x,W.x0,W.x1);o.z=clamp(o.z,W.z0,W.z1);};
function hit(o,r){ for(const c of town.colliders){ const h=push(c,o,r); if(h)return h; } }
function push(c,o,r){ const dx=o.x-c.x,dz=o.z-c.z; if(dx*dx+dz*dz>700)return;
    if(c.r){const d=Math.hypot(dx,dz),m=c.r+r;return d<m&&d>0?{x:dx/d*(m-d),z:dz/d*(m-d)}:undefined;}
    const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,px=clamp(lx,-c.hw,c.hw),pz=clamp(lz,-c.hd,c.hd); let ex=lx-px,ez=lz-pz,d=Math.hypot(ex,ez);
    if(d>=r)return; if(d>.001){ex*=(r-d)/d;ez*=(r-d)/d;}else if(c.hw-Math.abs(lx)<c.hd-Math.abs(lz)){ex=Math.sign(lx)*(c.hw-Math.abs(lx)+r);ez=0;}else{ez=Math.sign(lz)*(c.hd-Math.abs(lz)+r);ex=0;}
    return{x:ex*c.c+ez*c.s,z:-ex*c.s+ez*c.c}; }
/* Mode drift: l'arrière décroche, l'auto garde son élan et glisse de travers. me.b = angle entre le nez et la direction réelle. */
let drifting=false, skids=null, slide=0, spray=null, plowing=null, scrape=0; const trod={}, BLADE={z:3.62,hw:1.52}; // pelle: distance devant l'auto et demi-largeur
function driftKey(){ if(busy||mode!=='drive'||foot)return; drifting=!drifting; driftBtn(); if(drifting&&(mem.dtips=(mem.dtips||0)+1)<=3){save();toast(touch?'Mode drift : prends de la vitesse, puis tourne pour glisser':'Mode drift : prends de la vitesse, puis tourne pour glisser. R pour l’arrêter');} else if(!drifting)$('toast').hidden=true; }
const driftBtn=()=>$('bdrift').setAttribute('aria-pressed',drifting);
function drive(dt){
  let gas=clamp((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y*(Math.abs(joy.y)>.15),-1,1), st=clamp((keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0)-joy.x*(Math.abs(joy.x)>.12),-1,1);
  const fx=Math.sin(me.h),fz=Math.cos(me.h); let f=me.vx*fx+me.vz*fz,l=me.vx*fz-me.vz*fx; if(stopping&&Math.abs(f)<.5){me.f=f;stopping==='ice'?iceDoor():getOut();return;} const e=nearest(me.x,me.z),off=e.d>5.2&&town.snow.at(me.x,me.z)>.02; // un passage gratté par la charrue se roule comme une rue
  const S=car.spec, max=off?S.off:S.max; if(stopping)gas=0; if(gas*f<0)f+=gas*22*dt; else if(gas<0||f<max)f=Math.min(Math.max(f,max),f+gas*S.acc*dt); if(!gas)f-=Math.sign(f)*Math.min(Math.abs(f),2.6*dt); if(brake())f-=Math.sign(f)*Math.min(Math.abs(f),18*dt);
  if(f>max)f-=(f-max)*Math.min(1,dt*3); if(f<-6)f=-6; const kd=drifting?clamp((f-3.5)/3.5,0,1):0,V0=Math.hypot(f,l); l*=Math.exp(-dt*(brake()?1.6:5.5)*(1-kd));
  me.steer+=(st-me.steer)*Math.min(1,dt*7); let W=me.steer*clamp(f/6,-1,1)*(2.1-Math.min(1,Math.abs(f)/19)*.95)*S.turn/(1+Math.max(0,Math.abs(f)-19)*.02); if(kd)W*=1+kd*(.55-clamp((Math.atan2(-l,f)*Math.sign(me.steer)-.45)/.6,0,1)*1.3); me.h+=W*dt;
  const gx=Math.sin(me.h),gz=Math.cos(me.h); me.vx=fx*f+fz*l; me.vz=fz*f-fx*l; const keep=.86; const sp=me.vx*gx+me.vz*gz; me.vx+=(gx*sp-me.vx)*(1-Math.exp(-dt*6*keep*(1-kd))); me.vz+=(gz*sp-me.vz)*(1-Math.exp(-dt*6*keep*(1-kd)));
  if(kd){ let V=Math.hypot(me.vx,me.vz),b=Math.atan2(me.vx,me.vz)-me.h; b=Math.atan2(Math.sin(b),Math.cos(b)); V=Math.min(V-V*(1-Math.cos(b))*1.2*kd*dt,Math.max(max,V0)); b*=Math.exp(-dt*kd*(brake()?1:st?2.3:3.6)); me.vx=Math.sin(me.h+b)*V; me.vz=Math.cos(me.h+b)*V; me.b=b*kd; f+=(V-f)*kd; } else me.b=(me.b||0)*Math.exp(-dt*8); slide=kd*clamp((Math.abs(me.b)-.1)/.35,0,1);
  me.x+=me.vx*dt; me.z+=me.vz*dt;
  const R=S.hw+.05,K=S.hd-S.hw; for(const k of K>1.5?[K,-K,0]:[K,-K]){const p={x:me.x+gx*k,z:me.z+gz*k},h=hit(p,R); if(h){me.x+=h.x;me.z+=h.z;const d=Math.hypot(h.x,h.z)||1,nx=h.x/d,nz=h.z/d,vn=me.vx*nx+me.vz*nz;if(vn<0){me.vx-=nx*vn*1.25;me.vz-=nz*vn*1.25;me.vx*=.93;me.vz*=.93;}}}
  keepIn(me);
  me.f=f; me.spin+=f*dt/S.r; car.g.position.set(me.x,.06,me.z); car.g.rotation.set(0,me.h,0); const q=Math.min(1,Math.abs(me.b)*4); car.g.children[0].rotation.z=me.steer*f*.0035*(1-q)-me.b*.09; car.g.children[0].rotation.x=-gas*.012;
  for(const w of car.wheels){w.w.rotation.x=me.spin;if(w.front)w.p.rotation.y=me.steer*.45*(1-q)+clamp(me.b*.9,-.6,.6)*q;}
  skids.tick(dt,{x:me.x,z:me.z,h:me.h,vx:me.vx,vz:me.vz,off,rear:car.wheels.slice(-2).map(w=>[w.p.position.x,w.p.position.z])},slide);
  // les roues tassent la neige, la pelle de la charrue la ramasse
  if(Math.hypot(me.x-(trod.x??1e9),me.z-trod.z)>.18){ trod.x=me.x; trod.z=me.z; for(const w of car.wheels){const {x,z}=w.p.position;town.snow.press(me.x+x*gz+z*gx,me.z-x*gx+z*gz);} }
  if(mem.car==='charrue'){ const x=me.x+gx*BLADE.z,z=me.z+gz*BLADE.z; plowing={x,z,h:me.h,f,hw:BLADE.hw,vol:town.snow.plow(x,z,me.h,BLADE.hw),load:town.snow.blade.load}; }
  return e;
}
/* ---------- à pied dans le village ---------- */
const carBox=()=>({x:me.x,z:me.z,hw:car.spec.hw,hd:car.spec.hd,c:Math.cos(me.h),s:Math.sin(me.h)}), toCar=()=>Math.hypot(foot.x-me.x,foot.z-me.z);
function carDoor(){ if(busy||mode!=='drive')return;
  if(!foot){ if(Math.abs(me.f||0)>1.2)stopping=true; else getOut(); return; }
  if(foot.ice)return iceDoor(); const d=toCar(); if(d>3.6){toast(`Ton auto est à ${Math.round(d)} m. Le point orange la montre sur la carte.`);return;}
  foot=null; freeMouse(); view.yaw=view.pitch=0; chase(0,true); near=null; ui(); }
function getOut(){ stopping=false; me.vx=me.vz=me.f=me.steer=me.b=slide=0; const c=Math.cos(me.h),s=Math.sin(me.h);
  const S=car.spec, q=S.hw+.75, spot=[[q,.2],[-q,.2],[0,-S.hd-.85],[0,S.hd+.85]].map(([l,f])=>({x:me.x+c*l+s*f,z:me.z-s*l+c*f})).find(p=>!hit(p,.35))||{x:me.x+c*q,z:me.z-s*q};
  foot={...spot,yaw:me.h+Math.PI,pitch:0,h:me.h,bob:0}; lock(); near=null; ui(); if((mem.btips=(mem.btips||0)+1)<=4){save();toast(touch?'Pouce gauche pour marcher. « Boule de neige » pour en lancer une aux passants':'WASD pour marcher, clic ou B pour lancer une boule de neige aux passants. Espace près de l’auto pour remonter');} }
// déplacement à pied, commun aux maisons et au village: tourne o.yaw et rend le pas à faire
function steps(o,dt,slow,fast){ const f=clamp((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y,-1,1), lk=document.pointerLockElement===canvas; let s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x, r=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0); if(lk){s-=r;r=0;} o.yaw+=r*2*dt; s=clamp(s,-1,1);
  const n=Math.max(1,Math.hypot(f,s)),v=(keys.ShiftLeft||keys.ShiftRight?fast:slow)*dt/n; return [(-Math.sin(o.yaw)*f+Math.cos(o.yaw)*s)*v,(-Math.cos(o.yaw)*f-Math.sin(o.yaw)*s)*v]; }
function stride(dt){ const [mx,mz]=steps(foot,dt,3.8,7.5),x0=foot.x,z0=foot.z,cb=carBox(); foot.x+=mx; foot.z+=mz; keepIn(foot);
  for(let i=0;i<3;i++){const h=hit(foot,.35)||push(cb,foot,.35);if(!h)break;foot.x+=h.x;foot.z+=h.z;}
  foot.h=foot.yaw+Math.PI; foot.bob+=Math.hypot(foot.x-x0,foot.z-z0)*2.6; cam.position.set(foot.x,1.68+(calm?0:Math.sin(foot.bob)*.035),foot.z); cam.rotation.set(foot.pitch,foot.yaw,0); }
/* ---------- sur la glace: x dans la longueur, +z vers l'entrée. Dès qu'on embarque, on joue avec l'équipe qui attaque vers +x ---------- */
const ARENA={rink:{id:'rink',pos:RINK,ice:ICE,stage:()=>town.rink},parc:{id:'parc',pos:PATIO,ice:POND,stage:()=>town.pond}}, ARENAS=Object.values(ARENA); for(const A of ARENAS){A.c=Math.cos(A.pos.ry);A.s=Math.sin(A.pos.ry);}
const arena=()=>ARENA[foot?.ice]||ARENA.rink, toIce=(dx,dz,A=arena())=>({x:dx*A.c-dz*A.s,z:dx*A.s+dz*A.c}), inRink=(o,A=arena())=>toIce(o.x-A.pos.x,o.z-A.pos.z,A), outRink=(x,z,A=arena())=>({x:A.pos.x+x*A.c+z*A.s,z:A.pos.z-x*A.s+z*A.c});
const toRinkEdge=(o,A)=>{const l=inRink(o,A);return Math.hypot(Math.max(0,Math.abs(l.x)-A.ice.hw),Math.max(0,Math.abs(l.z)-A.ice.hd));}, closest=()=>ARENAS.map(A=>[A,toRinkEdge(here(),A)]).sort((a,b)=>a[1]-b[1])[0], iceReach=()=>foot?4:14.5;
function iceAct(){ if(mode!=='drive'||near)return null; if(foot?.ice){const l=inRink(foot),I=arena().ice;return Math.abs(l.x)<2.6&&I.hd-l.z<2.2?'Sortir de la glace':null;} return closest()[1]<iceReach()?'Jouer au hockey':null; }
function iceDoor(){ if(busy||mode!=='drive')return;
  if(foot?.ice)return fade(()=>{ const A=arena(),out=A.ice.hd+1.3,car=carBox(),p=[0,1.3,-1.3,2.6,-2.6,5,-5].map(x=>outRink(x,out,A)).find(p=>!hit(p,.35)&&!push(car,p,.35))||outRink(0,out,A); foot={...p,yaw:A.pos.ry+Math.PI,pitch:0,h:A.pos.ry,bob:0}; $('toast').hidden=true; stride(0); ui(); });
  const [A,d]=closest(); if(stopping!=='ice'&&d>iceReach()){toast(d>60?`La patinoire la plus proche est à ${Math.round(d)} m. Tu peux te faire guider à celle des Épinettes dans les annonces.`:'Approche-toi de la patinoire pour embarquer sur la glace.');return;}
  if(!foot&&Math.abs(me.f||0)>1.2){stopping='ice';return;}
  lock(); return fade(()=>{ stopping=false; me.vx=me.vz=me.f=me.steer=0; if(dest===RINK)setDest(null); foot={...outRink(0,A.ice.hd-1.5,A),yaw:A.pos.ry-Math.PI/2,pitch:0,h:A.pos.ry+Math.PI/2,bob:0,ice:A.id,vx:0,vz:0}; near=null; skate(0,true); ui(); $('toast').hidden=true; const [a,b]=A.stage().teams; if((mem.hktips=(mem.hktips||0)+1)<=3){save();toast(touch?`Tu joues pour les ${a[0]}. Pouce gauche pour patiner, pouce droit pour viser, « Tirer » pour lancer`:`Tu joues pour les ${a[0]} contre les ${b[0]}. Vise avec la souris, clic ou Espace pour tirer, E pour passer`);} }); }
// on glisse: la vitesse suit la poussée avec du retard et se perd lentement. La caméra suit de dos, un peu à droite pour laisser voir la rondelle.
const facing=()=>{const f=toIce(-Math.sin(foot.yaw),-Math.cos(foot.yaw));return {fx:f.x,fz:f.z};}, guestOf=id=>()=>foot?.ice===id&&mode==='drive'?{...inRink(foot),vx:foot.vx,vz:foot.vz,...facing(),wind:foot.chg?clamp((performance.now()-foot.chg)/650,.15,1):0}:null;
function skate(dt,snap){ const A=arena(),I=A.ice,[mx,mz]=steps(foot,dt,7,10), go=Math.hypot(mx,mz)>1e-6, p=inRink(foot);
  if(dt>0){const w=toIce(mx/dt,mz/dt),k=Math.min(1,dt*(go?2.1:.6)); foot.vx+=(w.x-foot.vx)*k; foot.vz+=(w.z-foot.vz)*k;} p.x+=foot.vx*dt; p.z+=foot.vz*dt;
  const bump=(nx,nz,d)=>{p.x+=nx*d;p.z+=nz*d;const v=foot.vx*nx+foot.vz*nz;if(v<0){foot.vx-=v*1.25*nx;foot.vz-=v*1.25*nz;}};
  for(const q of A.stage().P){if(q.out)continue;const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);if(d<.85&&d>.001)bump(dx/d,dz/d,.85-d);}
  for(const k of [-1,1]){const h=push({x:k*(I.goal+.47),z:0,hw:.52,hd:1,c:1,s:0},p,.35),d=h&&Math.hypot(h.x,h.z);if(d>1e-6)bump(h.x/d,h.z/d,d);}
  const sx=Math.sign(p.x),sz=Math.sign(p.z),ax=Math.abs(p.x)-I.hw+I.cr,az=Math.abs(p.z)-I.hd+I.cr,m=I.cr-.4;
  if(ax>0&&az>0){const d=Math.hypot(ax,az);if(d>m)bump(-sx*ax/d,-sz*az/d,d-m);} else {if(ax>m)bump(-sx,0,ax-m);if(az>m)bump(0,-sz,az-m);}
  Object.assign(foot,outRink(p.x,p.z)); foot.h=foot.yaw+Math.PI; foot.bob+=Math.hypot(foot.vx,foot.vz)*dt*.8;
  const fx=-Math.sin(foot.yaw),fz=-Math.cos(foot.yaw),pt=clamp(foot.pitch,-.7,.45),d=5+pt*1.5,rx=-fz,rz=fx,q=new THREE.Vector3(foot.x-fx*d+rx*1.25,3.15-pt*3.2,foot.z-fz*d+rz*1.25); if(snap||foot.cx===undefined)foot.cx=q.x,foot.cz=q.z; const k=snap?1:1-Math.exp(-dt*16); foot.cx+=(q.x-foot.cx)*k; foot.cz+=(q.z-foot.cz)*k; cam.position.set(foot.cx,q.y,foot.cz); cam.lookAt(foot.x+fx*4.2+rx*.75,.8+pt*1.2,foot.z+fz*4.2+rz*.75);
  if(calm&&dt)A.stage().tick(performance.now()/1000); const st=A.stage().st,[a,b]=A.stage().teams; setText('hks',`${a[0]} ${st.score[0]}, ${b[0]} ${st.score[1]}`); setText('hkt',`${Math.floor(Math.max(0,st.clock)/60)}:${String(Math.floor(Math.max(0,st.clock)%60)).padStart(2,'0')}`); }
const windUp=()=>{ if(foot?.ice&&!busy&&!foot.chg)foot.chg=performance.now(); }, release=()=>{ if(!foot?.chg)return; const f=clamp((performance.now()-foot.chg)/650,0,1); foot.chg=0; if(foot.ice&&!busy&&arena().stage().game.shoot(f))thud(150+f*60,.5); }, passPuck=()=>{ if(foot?.ice&&!busy&&arena().stage().game.pass())thud(120,.3); };
function hockeyEvent(A,e,v){ if(foot?.ice!==A.id)return; const [a,b]=A.stage().teams,s=v?.score||A.stage().st.score,tab=`${a[0]} ${s[0]}, ${b[0]} ${s[1]}`;
  if(e==='goal'){ horn(); toast(v.t?`But des ${b[0]}. ${tab}`:v.by?.user?`Tu comptes ! ${tab}`:`But des ${a[0]} ! ${tab}`); } if(e==='save'&&v.by?.user)toast('Arrêt du gardien ! Vise un coin du filet.'); if(e==='end')toast(`Fin du match : ${tab}. ${s[0]>s[1]?'Victoire !':s[0]<s[1]?'Revanche dans trois secondes !':'Match nul, on recommence !'}`); }

/* ---------- boules de neige ---------- */
let lastBall=0; function throwBall(){ if(!foot||foot.ice||busy||mode!=='drive'||performance.now()-lastBall<260)return; lastBall=performance.now(); const y=foot.yaw,p=foot.pitch+.06,c=Math.cos(p),fx=-Math.sin(y)*c,fy=Math.sin(p),fz=-Math.cos(y)*c,rx=Math.cos(y),rz=-Math.sin(y),v=22; walkers.throwFrom(cam.position.x+fx*.5+rx*.26,cam.position.y-.16,cam.position.z+fz*.5+rz*.26,fx*v-rx*.5,fy*v+1.1,fz*v-rz*.5); thud(300,.12); }
const act1=()=>foot?.ice?windUp():throwBall(); // clic ou bouton: tirer sur la glace, lancer une boule ailleurs
function splash(){ const e=$('splash'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); e.onanimationend=()=>e.classList.remove('on'); thud(90,.4); }
const folks=()=>{ const o=[],h=here(); if(Math.hypot(UNI.x-h.x,UNI.z-h.z)<110)for(const f of town.campus.folk){const [x,z]=town.campus.world(f.x,f.z);o.push({x,z});} for(const A of ARENAS)if(toRinkEdge(h,A)<60)for(const p of A.stage().P)if(!p.out)o.push(outRink(p.x,p.z,A)); return o; };
const stopsBall=b=>{ for(const A of ARENAS)if(toRinkEdge(b,A)<.6)return b.y<1.3&&toRinkEdge(b,A)>0; return !!hit(b,.08); };
// petits sons, seulement si le son est ouvert
const tone=(type,f,to,v,d,at=0)=>{ if(!snd)return; const t=snd.ctx.currentTime+at,o=snd.ctx.createOscillator(),g=snd.ctx.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(to,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g); g.connect(snd.ctx.destination); o.start(t); o.stop(t+d+.02); }, thud=(f,v)=>tone('triangle',f,f*.4,v,.12), horn=()=>{for(const f of [233,277,349])tone('sawtooth',f,f*.99,.09,1.3);};
function carBtn(){ const b=$('bcar'),nr=foot&&!foot.ice&&toCar()<=3.6; setText('bcart',foot?.ice?'Quitter la glace':foot?'Monter':'Débarquer'); setText('bcark',foot?.ice?'Q':'Espace'); b.classList.toggle('go',!!nr); }
function unstick(){ const e=nearest(me.x,me.z); me.x=e.x;me.z=e.z;me.vx=me.vz=0;me.h=Math.atan2(e.e.dx,e.e.dz)+(Math.cos(me.h-Math.atan2(e.e.dx,e.e.dz))<0?Math.PI:0); }
function chase(dt,snap){ const sp=Math.abs(me.f||0),H=me.h+(me.b||0)*.55,a=H+view.yaw,S=car.spec,d=7.6*S.cam+sp*.1; if(look.id===null){const k=Math.exp(-dt*(sp>1.5?1.8:0));view.yaw*=k;view.pitch*=k;}
  const y=3.1*S.cam+view.pitch*9, p=new THREE.Vector3(me.x-Math.sin(a)*d*Math.cos(view.pitch*.6),y,me.z-Math.cos(a)*d*Math.cos(view.pitch*.6)); const q=new THREE.Vector3(me.x+Math.sin(H)*3.2*Math.cos(view.yaw),1.75,me.z+Math.cos(H)*3.2*Math.cos(view.yaw));
  const k=snap?1:1-Math.exp(-dt*(look.id===null?6+Math.max(0,sp-19)*.35:16)); camPos.lerp(p,k); camAt.lerp(q,snap?1:1-Math.exp(-dt*9)); cam.position.copy(camPos); cam.lookAt(camAt); }

/* ---------- itinéraire et carte ---------- */
function setDest(L){ dest=L; for(const m of markers)m.s.scale.set(...(m.L===L?[.19,.0836,1]:[.15,.066,1])); if(!L){path=null;guide.visible=false;$('gps').hidden=true;} else trace(); }
function trace(){ if(!dest)return; const at=here(), from=nearest(at.x,at.z); path=route(from,dest.stop); const v=[]; 
  for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<.5)continue;const dx=(b.x-a.x)/l,dz=(b.z-a.z)/l; for(let s=2;s<l-1;s+=4){const x=a.x+dx*s,z=a.z+dz*s,w=1.5,t=1.7,q=(u,o)=>[x+dx*u-dz*o,.21,z+dz*u+dx*o]; v.push(...q(t,0),...q(0,-w),...q(.8,0),...q(t,0),...q(.8,0),...q(0,w));}}
  guide.geometry.dispose(); guide.geometry=new THREE.BufferGeometry(); guide.geometry.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); guide.visible=true;
  const left=path.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-path[i].x,p.z-path[i].z),0); let txt='',ic=''; const m=d=>`${Math.max(10,Math.round(d/10)*10)} m`;
  if(left<13){txt='Tu es arrivé';ic='stop';}
  else{ const a=path[0],b=path[1],l=Math.hypot(b.x-a.x,b.z-a.z)||1; let run=l;
    if(l>6&&((b.x-a.x)*Math.sin(at.h)+(b.z-a.z)*Math.cos(at.h))/l<-.3){txt='Fais demi-tour';ic='back';}
    else for(let i=1;i<path.length-1;i++){const p=path[i-1],q=path[i],r=path[i+1],ux=q.x-p.x,uz=q.z-p.z,vx=r.x-q.x,vz=r.z-q.z,an=Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz); if(Math.abs(an)>.6){ic=an>0?'right':'left';txt=`${an>0?'À droite':'À gauche'} dans ${m(run)}, ${q.name}`;break;} run+=Math.hypot(vx,vz);}
    if(!txt){txt=`Tout droit sur ${m(left)}`;ic='up';} }
  $('gps').hidden=mode!=='drive'||!!foot?.ice; $('gpst').textContent=txt; $('gpsd').textContent=dest.address; $('gpsi').dataset.d=ic; }
// grande carte: on peut la déplacer et zoomer; au départ elle montre tout le village
const MV={z:1,x:0,y:0}, HOME={x0:-800,x1:775,z0:-470,z1:470}; let maph=0;
const mapZoom=(k,px,py)=>{ const c=$('bigmap'),r=c.getBoundingClientRect(),[x,y]=c._inv(px??r.width/2,py??r.height/2); MV.z=clamp(MV.z*k,1,7); drawMap(c,true); const [u,v]=c._inv(px??r.width/2,py??r.height/2); mapPan(x-u,y-v); };
const mapPan=(dx,dy)=>{ MV.x=clamp(MV.x+dx,-800,800); MV.y=clamp(MV.y+dy,-480,480); if(MV.z===1)MV.x=MV.y=0; drawMap($('bigmap'),true); };
function drawMap(c,big){ const r=c.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr); if(!w)return; if(c.width!==w||c.height!==h){c.width=w;c.height=h;} const g=c.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.fillStyle='#eef1fb';g.fillRect(0,0,w,h);
  const x1=w/h<1.25?430:HOME.x1, s=big?Math.min(w/(x1-HOME.x0),h/(HOME.z1-HOME.z0))*MV.z:w/210, at=here(), cx=big?(HOME.x0+x1)/2+MV.x:at.x, cz=big?(HOME.z0+HOME.z1)/2+MV.y:at.z, px=big?dpr/s:1; // px: un pixel d'écran, en mètres
  if(big)c.style.touchAction=MV.z>1?'none':'pan-y',$('mzo').disabled=MV.z<=1,$('mzi').disabled=MV.z>=7; g.translate(w/2,h/2); g.scale(s,s); g.translate(-cx,-cz);
  g.fillStyle='#b9d8f3'; g.fillRect(nodes[9].x+78,-4000,110,8000); g.fillStyle='#cfe3d6'; g.beginPath();g.arc(PARK.x,PARK.z,36,0,7);g.fill(); g.fillStyle='#b9d8f3';g.beginPath();g.ellipse(LAKE.x,LAKE.z,LAKE.rx,LAKE.rz,0,0,7);g.fill();
  g.lineCap='round'; for(const [lw,col] of [[13,'#b4bdd6'],[9.5,'#fff']]){g.lineWidth=lw;g.strokeStyle=col;g.beginPath();for(const e of edges){g.moveTo(nodes[e.a].x,nodes[e.a].z);g.lineTo(nodes[e.b].x,nodes[e.b].z);}g.stroke();}
  g.fillStyle='#c3cadf'; for(const l of lots)if(!l.listing&&!l.gone&&(big||Math.abs(l.x-cx)<115&&Math.abs(l.z-cz)<115)){g.save();g.translate(l.x,l.z);g.rotate(-l.ry);g.fillRect(-5,-4.5,10,9);g.restore();}
  g.save();g.translate(RINK.x,RINK.z);g.rotate(-RINK.ry);g.fillStyle='#a9d5f5';g.strokeStyle='#1f5fb4';g.lineWidth=1.6;g.beginPath();g.roundRect(-18,-9,36,18,4.5);g.fill();g.stroke();g.strokeStyle='#d3333a';g.beginPath();g.moveTo(0,-9);g.lineTo(0,9);g.stroke();g.restore();
  g.save();g.translate(PATIO.x,PATIO.z);g.rotate(-PATIO.ry);g.fillStyle='#a9d5f5';g.strokeStyle='#1f5fb4';g.lineWidth=1.2;g.fillRect(-15,-8,30,16);g.strokeRect(-15,-8,30,16);g.restore();
  g.save();g.translate(UNI.x,UNI.z);g.rotate(-UNI.ry);g.fillStyle='#a9523f';g.beginPath();CAMPUS.shape.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](x,z));g.closePath();g.fill();g.restore();
  g.save();g.translate(AUTO.x,AUTO.z);g.rotate(-AUTO.ry);g.fillStyle='#14264a';g.fillRect(-20,-6,42,12);g.fillStyle='#e8542f';g.fillRect(32,-5,15,11);g.restore();
  g.save();g.translate(FOOD.x,FOOD.z);g.rotate(-FOOD.ry);g.fillStyle='#d92f27';g.fillRect(-21,-7,42,14);g.restore();
  if(path){g.lineJoin='round';g.lineWidth=Math.max(5.5,4*px);g.strokeStyle='#0b4ea2';g.beginPath();path.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x,p.z));g.stroke();}
  g.fillStyle='#fff';g.strokeStyle='#b4bdd6';g.lineWidth=2*px;g.beginPath();g.ellipse(600,0,172,128,0,0,7);g.fill();g.stroke();g.lineWidth=7;for(const r of RUNS){g.strokeStyle=r.color;g.beginPath();for(let d=24;d<=306;d+=6)g[d===24?'moveTo':'lineTo'](775-d,r.c(d));g.stroke();}
  const k=big?px*Math.min(1,.62+MV.z*.14):.85; for(const L of LISTINGS){if(!shown(L))continue;const l=L.lotRef,d=L===dest;g.fillStyle=d?'#0b4ea2':'#d92f27';g.strokeStyle='#fff';g.lineWidth=big?1.6*px:2;g.beginPath();g.arc(l.x,l.z,(d?9:7)*k,0,7);g.fill();g.stroke();}
  if(big)mapNames(g,s,dpr,cx,cz,w,h);
  if(foot){g.save();g.translate(me.x,me.z);g.scale(px,px);g.rotate(-me.h);g.fillStyle='#e8542f';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.roundRect(-4,-7,8,14,2.5);g.fill();g.stroke();g.restore();}
  g.save();g.translate(at.x,at.z);g.scale(px,px);g.rotate(-at.h+Math.PI);g.fillStyle='#14264a';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(0,-10);g.lineTo(7,8);g.lineTo(0,4);g.lineTo(-7,8);g.closePath();g.fill();g.stroke();g.restore();
  c._inv=(px,py)=>[(px*dpr-w/2)/s+cx,(py*dpr-h/2)/s+cz]; }

// noms sur la grande carte, à la taille de l'écran; un nom qui en toucherait un autre attend qu'on zoome
function mapNames(g,s,dpr,cx,cz,w,h){ g.save(); g.setTransform(dpr,0,0,dpr,0,0); g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round'; const at=(x,z)=>[((x-cx)*s+w/2)/dpr,((z-cz)*s+h/2)/dpr], taken=[], W=w/dpr, H=h/dpr;
  const put=(t,x,y,a,size,weight,col)=>{ g.font=`${weight} ${size}px Overpass,Arial`; const l=g.measureText(t).width/2+3,c=Math.abs(Math.cos(a)),q=Math.abs(Math.sin(a)),ex=l*c+size*.6*q,ey=l*q+size*.6*c, n=Math.max(1,Math.ceil(l/9)), box=[]; if(x-ex<2||x+ex>W-2||y-ey<2||y+ey>H-2)return false; for(let i=-n;i<=n;i++)box.push([x+Math.cos(a)*l*i/n,y+Math.sin(a)*l*i/n]);
    if(box.some(p=>taken.some(q=>Math.abs(p[0]-q[0])<size+1&&Math.abs(p[1]-q[1])<size+1)))return false; taken.push(...box); g.save(); g.translate(x,y); g.rotate(a); g.lineWidth=3.5; g.strokeStyle='#fff'; g.strokeText(t,0,0); g.fillStyle=col; g.fillText(t,0,0); g.restore(); return true; };
  for(const [t,P,d] of [['Patinoire',RINK,24],['Patinoire du parc',PATIO,0],['Université BOBINE',UNI,-17],['Autos Saint-Flocon',AUTO,-15],['Garage Ti-Boulon',SHOP,17],['IGA',FOOD,-15],['Mont Saint-Flocon',{x:600,z:-150},0],['Lac',LAKE,0]]){ const [x,y]=at(P.x,P.z+d); put(t,x,y,0,13,800,'#14264a'); }
  const by={}; for(const e of edges)(by[e.name]??=[]).push(e); const names=Object.entries(by).sort((a,b)=>(b[0]===SPAS.street)-(a[0]===SPAS.street)||b[1].length-a[1].length);
  for(const [n,list] of names){ const mid=(list.length-1)/2; for(const e of [...list].sort((a,b)=>Math.abs(list.indexOf(a)-mid)-Math.abs(list.indexOf(b)-mid))){ const A=nodes[e.a],B=nodes[e.b],[x,y]=at((A.x+B.x)/2,(A.z+B.z)/2); let a=Math.atan2(e.dz,e.dx); if(a>1.45)a-=Math.PI; if(a<-1.7)a+=Math.PI; if(put(n,x,y,a,12,n===SPAS.street?800:700,n===SPAS.street?'#a3231c':'#14264a'))break; } } g.restore(); }

/* ---------- ski au mont Saint-Flocon ---------- */
const sec=t=>`${t.toFixed(1).replace('.',',')} s`, skiIn=()=>({steer:clamp((keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0)-joy.x*(Math.abs(joy.x)>.1),-1,1),tuck:!!(keys.KeyW||keys.ArrowUp||joy.y<-.35),brake:!!(keys.KeyS||keys.ArrowDown||joy.y>.45)});
const skiKey=()=>mode==='ski'?leaveSki():goSki();
function goSki(){ if(busy||mode==='intro')return; if(mode==='house'||mode==='shop'||mode==='garage'){toast(`Sors d’abord ${{shop:'du IGA',garage:'du garage'}[mode]||'de la maison'} pour aller skier.`);return;}
  freeMouse(); return fade(()=>{ stopping=false; me.vx=me.vz=me.f=me.steer=0; mode='ski'; near=null; view.yaw=view.pitch=0; town.ski.start(); skiShow(0); ui(); toast(touch?'Pousse le pouce vers le haut pour partir, de côté pour tourner, vers le bas pour freiner':'W pour partir et foncer, A et D pour tourner, S pour freiner, Espace pour sauter'); }); }
function leaveSki(){ if(busy||mode!=='ski')return; return fade(()=>{ mode='drive'; view.yaw=view.pitch=0; $('toast').hidden=true; ui(); foot?(foot.ice?skate(0,true):stride(0)):chase(0,true); }); }
function skiTop(){ if(busy||mode!=='ski')return; return fade(()=>{town.ski.start(20);skiShow(0);}); }
function skiLift(){ if(busy||mode!=='ski'||performance.now()<quiet)return; const k=town.ski; if(k.riding()||calm&&k.atBase())return skiTop(); if(k.ride()&&(mem.ltips=(mem.ltips||0)+1)<=2){save();toast(touch?'Touche le bouton rouge pour arriver tout de suite au sommet':'Profite de la vue, ou appuie sur E pour arriver tout de suite au sommet');} }
function skiEvent(k,v){ if(k==='crash')toast('Oups ! Tu te relèves dans une seconde.'); if(k==='land'&&(v.m>6||v.turns))toast(`${v.turns?`${v.turns*360} degrés ! `:''}Saut de ${Math.round(v.m)} m`);
  if(k==='finish'){ const b=mem.ski||(mem.ski={}),miss=v.gates===null?0:12-v.gates,total=v.time+miss*2,rec=!b[v.i]||total<b[v.i], gain=RUN*(rec?2:1); if(rec)b[v.i]=+total.toFixed(1); earn(gain); toast(`${v.run.name} en ${sec(total)}${v.gates===null?'':miss?`, ${v.gates} portes sur 12, 2 s de pénalité par porte manquée`:' avec les 12 portes'}${rec?'. Nouveau record !':`. Ton record : ${sec(b[v.i])}.`} Tu gagnes ${money(gain)}.`); } }
function skiShow(dt){ const k=town.ski; k.camera(cam,view,dt,calm); if(look.id===null&&dt){const q=Math.exp(-dt*1.6);view.yaw*=q;view.pitch*=q;} }
function skiHud(){ const k=town.ski,d=k.d(),r=k.run,name=k.riding()?'Télésiège':placeName(d,k.s.z),i=RUNS.findIndex(q=>q.name===name),best=(mem.ski||{})[i]; setText('street',name); setText('kmh',String(Math.round(k.speed()*3.6))); setText('skt',r.t>=0?sec(r.t):k.riding()?'En remontée':r.last&&d>300?sec(r.last.time):'Prêt'); setText('skg',i===1&&r.t>=0?`Portes ${r.gates} sur 12`:i>=0?`Piste ${RUNS[i].kind}`:''); setText('skb',best?`Record ${sec(best)}`:''); k.draw($('map')); }

/* ---------- concessionnaire ---------- */
if(typeof mem.cash!=='number')mem.cash=35000; mem.cars={flocon:{col:modelOf('flocon').col},...mem.cars}; if(!mem.cars[mem.car])mem.car='flocon'; mem.seen=mem.seen||[];
const VISIT=5000, RUN=1000, earn=n=>{mem.cash+=n;save();}, kmh=v=>`${Math.round(v*3.6)} km/h`;
const atAuto=()=>{ if(mode!=='drive'||near||foot?.ice)return false; const o=here(),[x,z]=town.dealer.local(o.x,o.z); return DEALER.near(x,z); }, autoAct=()=>atAuto()?'Voir les autos':null;
function autoDoor(){ if(busy||mode!=='drive')return; if(!atAuto()){ toast(`Le concessionnaire est sur la rue Principale, à ${Math.round(Math.hypot(AUTO.x-here().x,AUTO.z-here().z))} m. Tu peux t’y faire guider dans les annonces.`); return; } freeMouse(); me.vx=me.vz=me.f=0; renderAuto(); if(!$('auto').open)$('auto').showModal(); }
let photo=null; const shots={}, pickCol={}; function carShot(id,col,tune){ const k=id+col+JSON.stringify(tune||''); if(!shots[k]){ photo??=studio(); photo.pose(id,col,tune); shots[k]=id==='blizzard'?shoot(photo.scene,photo.cam,1120,700):shoot(photo.scene,photo.cam,640,400); size(); } return shots[k]; }
const best=k=>Math.max(...MODELS.map(M=>M[k]));
const colOf=id=>mem.cars[id]?.col??pickCol[id]??modelOf(id).col;
function renderAuto(){ setText('cash',money(mem.cash)); $('autos').replaceChildren(...[...MODELS].sort((a,b)=>(b.id==='blizzard')-(a.id==='blizzard')).map(M=>{ const own=mem.cars[M.id],cur=mem.car===M.id,miss=M.price-mem.cash,a=el('article'),im=el('img'),t=el('div'),dl=el('dl','stats'),sw=el('div','swatches'),r=el('div','row'),b=el('button','go'); a.dataset.id=M.id; im.src=carShot(M.id,colOf(M.id),own?.tune); im.alt=`${M.name}, ${M.kind.toLowerCase()}`;
    for(const [n,v,p] of [['Vitesse maximale',kmh(M.max),M.max/best('max')],['De 0 à 50 km/h',sec(13.9/M.acc),M.acc/best('acc')],['Vitesse dans la neige',kmh(M.off),M.off/best('off')]]){ const d=el('div'),i=el('i'); i.style.setProperty('--v',`${Math.round(p*100)}%`); d.append(el('dt','',n),el('dd','',v),i); dl.append(d); }
    sw.setAttribute('role','group'); sw.setAttribute('aria-label',`Couleur de ${M.name}`); for(const [n,c] of COLORS){ const s=el('button'); s.style.background='#'+c.toString(16).padStart(6,'0'); s.setAttribute('aria-label',n); s.title=n; s.setAttribute('aria-pressed',c===colOf(M.id)); s.onclick=()=>paint(M.id,c); sw.append(s); }
    b.textContent=cur?'Reprendre la route':own?'Conduire':miss>0?`Il te manque ${money(miss)}`:`Acheter, ${money(M.price)}`; b.disabled=!own&&miss>0; b.onclick=()=>own?takeCar(M.id):buy(M.id); r.append(b); t.append(el('h3','',M.name),el('p','ad',`${M.kind}${cur?', tu la conduis en ce moment':own?', déjà à toi':`, ${money(M.price)}`}`),el('p','',M.text),dl,sw,r); a.append(im,t); return a; })); }
function paint(id,c){ if(mem.cars[id]){mem.cars[id].col=c;save();if(id===mem.car)setCar(id);} else pickCol[id]=c; renderAuto(); $('autos').querySelector(`[data-id=${id}] .swatches [aria-pressed=true]`)?.focus(); }
function setCar(id){ scene.remove(car.g); car.dispose(); mem.car=id; save(); car=makeCar(id,mem.cars[id].col,mem.cars[id].tune); skids.color(mem.cars[id].tune?.smoke); scene.add(car.g); car.g.position.set(me.x,.06,me.z); car.g.rotation.y=me.h; }
function buy(id){ const M=modelOf(id); if(busy||mem.cars[id]||mem.cash<M.price)return; mem.cash-=M.price; mem.cars[id]={col:colOf(id)}; save(); return takeCar(id,`${M.the} est à toi. Bonne route !`); }
// on repart au volant depuis l'allée du concessionnaire
function takeCar(id,msg){ if(busy||!mem.cars[id])return; $('auto').close(); if(id===mem.car&&!msg)return; return fade(()=>{ const [x,z]=town.dealer.world(...DEALER.exit); foot=null; stopping=false; Object.assign(me,{x,z,h:AUTO.ry,vx:0,vz:0,f:0,steer:0}); setCar(id); view.yaw=view.pitch=0; near=null; chase(0,true); ui(); toast(msg||`Tu conduis maintenant : ${modelOf(id).name}.`); }); }

/* ---------- garage Ti-Boulon: ailerons, peinture, jantes, motifs, néons, fumée ----------
   draft = l'auto telle qu'on l'essaie; rien n'est payé ni gardé avant « Installer ». Une pièce achetée reste à cette auto. */
let bay=null, draft=null, tab='wing', zoom=1; const orbit={a:.6,p:.2,k:1};
const TABS={ wing:{name:'Aileron',a:Math.PI-.7,p:.20,k:.96}, col:{name:'Peinture',a:.66,p:.16,k:1}, rim:{name:'Jantes',a:1.28,p:.04,k:.98}, deco:{name:'Motif',a:.62,p:.40,k:1}, neon:{name:'Néons',a:.92,p:.12,k:1.06}, smoke:{name:'Fumée',a:Math.PI-.75,p:.12,k:1.12} };
const PLAIN={wing:'aucun',wingCol:null,rim:null,deco:'aucun',decoCol:null,neon:null,smoke:0}, hex=c=>'#'+c.toString(16).padStart(6,'0');
const fitted=id=>({col:mem.cars[id].col,...PLAIN,...modelOf(id).stock,...mem.cars[id].tune}), sameCar=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// couleur de départ d'un motif: celle prévue, ou une autre si elle se confond avec la peinture
const decoTint=(w,col)=>{ const c=DECOS.find(x=>x.id===w).col; if(c===undefined)return null; const p=new THREE.Color(col),q=new THREE.Color(c); return Math.hypot(p.r-q.r,p.g-q.g,p.b-q.b)>.35?c:q.r+q.g+q.b>1.2?0x2a2e38:0xf3f1ea; };
const partsOf=d=>[['wing:'+d.wing,WINGS.find(w=>w.id===d.wing).price],['deco:'+d.deco,DECOS.find(w=>w.id===d.deco).price],['rim',d.rim?RIM_PRICE:0],['neon',d.neon?NEON_PRICE:0],['smoke',d.smoke?SMOKE_PRICE:0]].filter(p=>p[1]);
const has=k=>{const s=modelOf(mem.car).stock||{};return !!mem.cars[mem.car].own?.includes(k)||k==='wing:'+s.wing||k==='deco:'+s.deco;}, bill=d=>partsOf(d).filter(([k])=>!has(k)).reduce((a,p)=>a+p[1],0);
const atGarage=()=>{ if(mode!=='drive'||near||foot?.ice)return false; const o=here(); return GARAGE.near(...town.garage.local(o.x,o.z)); }, garageAct=()=>atGarage()?'Entrer au garage':null;
function enterGarage(){ if(busy||mode!=='drive')return; freeMouse(); return fade(()=>{ bay??=buildBay(calm); const [x,z]=town.garage.world(...GARAGE.exit); foot=null; stopping=false; Object.assign(me,{x,z,h:SHOP.ry,vx:0,vz:0,f:0,steer:0,b:0}); slide=0; if(dest===SHOP)setDest(null); near=null; mode='garage'; tab='wing'; zoom=1; view.yaw=view.pitch=0; Object.assign(orbit,TABS.wing); draft=fitted(mem.car); bay.show(mem.car,draft); renderTune(); setText('street','Garage Ti-Boulon'); $('toast').hidden=true; ui(); if((mem.utips=(mem.utips||0)+1)<=2){save();toast(touch?'Glisse le doigt pour tourner autour de ton auto':'Glisse la souris pour tourner autour de ton auto, roulette pour zoomer. Rien n’est payé avant « Installer »');} }); }
// range l'atelier; rend vrai si des pièces essayées n'ont pas été installées
function endBay(){ const left=!sameCar(draft,fitted(mem.car)); bay.clear(); draft=null; cam.clearViewOffset(); cam.fov=58; cam.aspect=innerWidth/innerHeight; cam.updateProjectionMatrix(); return left; }
function leaveGarage(){ if(busy||mode!=='garage')return; return fade(()=>{ const left=endBay(); mode='drive'; view.yaw=view.pitch=0; $('toast').hidden=true; car.g.position.set(me.x,.06,me.z); car.g.rotation.set(0,me.h,0); chase(0,true); ui(); if(left)toast('Les pièces que tu n’as pas installées sont restées au garage.'); }); }
function tryOn(o,k){ Object.assign(draft,o); bay.show(mem.car,draft); renderTune(k); }
function install(){ const id=mem.car,sum=bill(draft),was=fitted(id); if(mode!=='garage'||sum>mem.cash||sameCar(draft,was))return; const M=mem.cars[id],{col,...tune}=draft; M.own=[...new Set([...(M.own||[]),...partsOf(draft).map(p=>p[0])])]; M.col=col; M.tune=tune; mem.cash-=sum; setCar(id); renderTune('tab'+tab); toast(sum?`C’est installé pour ${money(sum)}. Sors l’essayer !`:'C’est installé. Sors l’essayer !'); }
function setTab(t){ tab=t; orbit.a+=view.yaw; orbit.p+=view.pitch; view.yaw=view.pitch=0; renderTune('tab'+t); }
function renderTune(focus){ const M=modelOf(mem.car),d=draft,box=$('topts'),price=(k,p)=>!p?'Gratuit':has(k)?'À toi':money(p), keyOf=document.activeElement?.closest?.('#tune')?document.activeElement.dataset.k:null; focus??=keyOf;
  const btn=(k,label,sub,on,f)=>{const b=el('button','opt');b.dataset.k=k;b.append(el('b','',label));if(sub)b.append(el('span','',sub));b.setAttribute('aria-pressed',on);b.onclick=()=>f(k);return b;};
  const dots=(label,list,cur,f,extra)=>{const w=el('div','swatches');w.setAttribute('role','group');w.setAttribute('aria-label',label);for(const [n,c] of list){const b=el('button'),k='c'+n;b.dataset.k=k;b.title=n;b.setAttribute('aria-label',n);b.setAttribute('aria-pressed',c===cur);b.style.background=c===-1?'conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)':hex(c);b.onclick=()=>f(c,k);w.append(b);}if(extra)w.append(extra);return w;};
  const any=(cur,f)=>{const l=el('label','free'),i=el('input');i.type='color';i.value=hex(cur??0xffffff);i.setAttribute('aria-label','Autre couleur');i.oninput=()=>{const c=parseInt(i.value.slice(1),16);f(c);};i.onchange=()=>{i.blur();renderTune();};l.append(i,'Autre couleur');return l;};
  const live=k=>c=>{draft[k]=c;bay.show(mem.car,draft);tuneFoot();}, h=t=>el('h3','',t), list=(set,k,part)=>{const g=el('div','opts');for(const w of set)g.append(btn(k+w.id,w.name,w.price?price(part+w.id,w.price):'',d[k]===w.id,q=>tryOn(k==='deco'?{deco:w.id,decoCol:d.deco==='aucun'||d.decoCol===decoTint(d.deco,d.col)||w.id==='aucun'?decoTint(w.id,d.col):d.decoCol}:{wing:w.id,wingCol:w.id==='aucun'?null:d.wingCol},q)));return g;};
  setText('tunet',M.name); $('ttabs').replaceChildren(...Object.entries(TABS).map(([k,t])=>{const b=el('button','',t.name);b.dataset.k='tab'+k;b.setAttribute('aria-pressed',k===tab);b.onclick=()=>setTab(k);return b;}));
  const paints=COLORS.map(([n,c])=>[n,c]);
  if(tab==='wing')box.replaceChildren(list(WINGS,'wing','wing:'),...(d.wing==='aucun'?[]:[h('Couleur de l’aileron'),btn('same','Comme l’auto','',d.wingCol==null,q=>tryOn({wingCol:null},q)),dots('Couleur de l’aileron',paints,d.wingCol,(c,k)=>tryOn({wingCol:c},k),any(d.wingCol,live('wingCol')))]));
  if(tab==='col')box.replaceChildren(el('p','','La peinture est gratuite.'),dots('Couleur de l’auto',paints,d.col,(c,k)=>tryOn({col:c},k),any(d.col,live('col'))));
  if(tab==='rim')box.replaceChildren(el('p','',has('rim')?'Ces jantes sont à toi : change leur couleur quand tu veux.':`${money(RIM_PRICE)} pour toutes les couleurs.`),btn('same','D’origine','',!d.rim,q=>tryOn({rim:null},q)),dots('Couleur des jantes',RIMS,d.rim,(c,k)=>tryOn({rim:c},k)));
  if(tab==='deco')box.replaceChildren(list(DECOS,'deco','deco:'),...(d.deco==='aucun'?[]:[h('Couleur du motif'),dots('Couleur du motif',paints,d.decoCol,(c,k)=>tryOn({decoCol:c},k),any(d.decoCol,live('decoCol')))]));
  if(tab==='neon')box.replaceChildren(el('p','',has('neon')?'Ces néons sont à toi : change leur couleur quand tu veux.':`${money(NEON_PRICE)} pour toutes les couleurs.`),btn('same','Aucun','',!d.neon,q=>tryOn({neon:null},q)),dots('Couleur des néons',NEONS,d.neon,(c,k)=>tryOn({neon:c},k)));
  if(tab==='smoke')box.replaceChildren(el('p','',has('smoke')?'Cette fumée est à toi : change sa couleur quand tu veux.':`La fumée de tes drifts, ${money(SMOKE_PRICE)} pour toutes les couleurs.`),btn('same','Blanche','Gratuit',!d.smoke,q=>tryOn({smoke:0},q)),dots('Couleur de la fumée',SMOKES.slice(1),d.smoke,(c,k)=>tryOn({smoke:c},k)));
  tuneFoot(); if(focus&&!byMouse)$('tune').querySelector(`[data-k="${focus}"]`)?.focus(); }
function tuneFoot(){ const sum=bill(draft),same=sameCar(draft,fitted(mem.car)),miss=sum-mem.cash; $('tgo').disabled=same||miss>0; setText('tgo',same?'Rien à installer':miss>0?`Il te manque ${money(miss)}`:sum?`Installer, ${money(sum)}`:'Installer'); $('tundo').hidden=same; }
function bayView(dt){ const W=innerWidth,H=innerHeight,r=$('tune').getBoundingClientRect(),wide=W>1000,pw=wide?r.width+14:0,ph=wide?0:H-r.top,T=TABS[tab],S=car.spec,top=bay.car.top,q=1-Math.exp(-dt*(calm?60:4.5)); let da=T.a-orbit.a; da=Math.atan2(Math.sin(da),Math.cos(da)); if(look.id===null&&!view.yaw&&!view.pitch){orbit.a+=da*q;orbit.p+=(T.p-orbit.p)*q;} orbit.k+=(T.k-orbit.k)*q;
  cam.fov=W/H<.8?66:46; const tan=Math.tan(cam.fov*Math.PI/360),d=clamp(Math.max((S.hd+.55)/(tan*(W-pw)/H),(top*.5+.55)/(tan*(H-ph)/H)+S.hd*.8)*orbit.k*zoom,3.4,10.4),a=orbit.a+view.yaw,p=clamp(orbit.p+view.pitch,-.02,1.15),y=Math.max(.7,top*.44); cam.position.set(Math.sin(a)*Math.cos(p)*d,clamp(y+Math.sin(p)*d,.35,6.6),Math.cos(a)*Math.cos(p)*d); cam.lookAt(0,y,0); cam.near=.1; cam.setViewOffset(W,H,pw/2,ph/2,W,H); }

/* ---------- triche: de l'argent de jeu à volonté ---------- */
const RICH=999999999;
function openCheat(){ if(busy||mode==='intro')return; freeMouse(); setText('ccash',money(mem.cash)); if(!$('cheat').open)$('cheat').showModal(); }
function give(n){ n=Math.floor(+n); if(!(n>0)){setText('cmsg','Écris un montant de 1 $ ou plus.');return;} const was=mem.cash; mem.cash=Math.min(RICH,mem.cash+n); save(); setText('ccash',money(mem.cash)); setText('cmsg',mem.cash>was?`${money(mem.cash-was)} de plus dans ton portefeuille.`:`Ton portefeuille est plein : ${money(RICH)}.`); }
function broke(){ mem.cash=35000; save(); setText('ccash',money(mem.cash)); setText('cmsg','Ton argent est revenu au montant de départ.'); }

/* ---------- épicerie IGA ---------- */
let store=null, cart={}; mem.food=mem.food||{};
const atIga=()=>{ if(mode!=='drive'||near||foot?.ice)return false; const o=here(); return IGA.near(...town.iga.local(o.x,o.z)); }, igaAct=()=>atIga()?'Entrer au IGA':null;
const lines=()=>FOODS.filter(p=>cart[p.id]>0), cartN=()=>lines().reduce((a,p)=>a+cart[p.id],0), cartSum=()=>lines().reduce((a,p)=>a+cart[p.id]*p.price,0), many=(n,s)=>`${n} ${s}${n>1?'s':''}`;
function cartUi(bump){ const n=cartN(); setText('bpant',n?`Panier : ${many(n,'article')}, ${money(cartSum())}`:'Panier vide'); if(bump&&!calm)$('bpan').animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],220); }
function enterShop(back){ if(busy||mode!=='drive')return; lock(); return fade(()=>{ store??=buildStore(); stopping=false; me.vx=me.vz=me.f=me.steer=0; if(dest===FOOD)setDest(null); near=null; mode='shop'; Object.assign(walk,store.start,{yaw:0,pitch:-.05,h:0,bob:0}); if(back&&store.free(back.x,back.z,back.x,back.z))Object.assign(walk,back); $('toast').hidden=true; browse(0); cartUi(); ui(); if((mem.gtips=(mem.gtips||0)+1)<=3){save();toast(touch?'Regarde un aliment et touche-le pour le prendre. Paie ensuite à une caisse':'Regarde un aliment et appuie sur E pour le prendre. Paie ensuite à une caisse');} }); }
// un panier non payé retourne sur les tablettes
function backOnShelf(){ const n=cartN(); cart={}; cartUi(); return n; }
function leaveShop(){ if(busy||mode!=='shop')return; freeMouse(); return fade(()=>{ const n=backOnShelf(); if(foot){const [x,z]=town.iga.world(...IGA.door);Object.assign(foot,{x,z,yaw:FOOD.ry+Math.PI,pitch:0});} mode='drive'; view.yaw=view.pitch=0; $('toast').hidden=true; foot?stride(0):chase(0,true); ui(); if(n)toast('Tu es sorti sans payer : ton panier est retourné sur les tablettes.'); }); }
function grab(p){ if(mode!=='shop'||busy)return; if((cart[p.id]||0)>=99){toast('C’est déjà beaucoup !');return;} cart[p.id]=(cart[p.id]||0)+1; cartUi(true); if((mem.gadd=(mem.gadd||0)+1)<=2){save();toast(`Tu as pris ${p.the}. Ton panier est affiché en haut.`);} }
function payCart(){ const sum=cartSum(),n=cartN(); if(mode!=='shop'||!n)return; if(mem.cash<sum){toast(`Il te manque ${money(sum-mem.cash)}. Enlève des articles de ton panier.`);if($('cart').open)setText('cnote',`Il te manque ${money(sum-mem.cash)}. Enlève des articles.`);return;} for(const p of lines())mem.food[p.id]=(mem.food[p.id]||0)+cart[p.id]; mem.cash-=sum; save(); cart={}; cartUi(); if($('cart').open)$('cart').close(); toast(`Merci ! ${many(n,'article')} pour ${money(sum)}. Tes achats sont dans ton garde-manger.`); }
function shopUse(){ if(!act)return; if(act.type==='food')grab(act.p); else if(act.type==='pay')payCart(); else leaveShop(); }
function openCart(){ freeMouse(); renderCart(); if(!$('cart').open)$('cart').showModal(); }
function renderCart(){ const a=lines(),sum=cartSum(),at=mode==='shop'&&store.till(walk.x,walk.z),had=FOODS.filter(p=>mem.food[p.id]>0);
  $('clines').replaceChildren(...a.map(p=>{ const li=el('li'),q=el('span','qty'),btn=(t,label,d)=>{const b=el('button','',t);b.setAttribute('aria-label',`${label} ${p.the}`);b.dataset.k=p.id+d;b.onclick=()=>{cart[p.id]=clamp(cart[p.id]+d,0,99);cartUi();renderCart();($('clines').querySelector(`[data-k="${p.id+d}"]`)||$('cart').querySelector('.x')).focus();};return b;}; q.append(btn('−','Enlever',-1),el('b','',String(cart[p.id])),btn('+','Ajouter',1)); li.append(el('span','nm',p.name),q,el('b','sum',money(cart[p.id]*p.price))); return li; }));
  setText('ctotal',a.length?`Total : ${money(sum)}`:'Ton panier est vide.'); setText('cnote',!a.length?'Regarde un aliment sur les tablettes et prends-le.':at?'':'Va à une caisse pour payer.'); $('cpay').hidden=!(a.length&&at); setText('cpay',`Payer ${money(sum)}`);
  setText('cfood',had.length?had.map(p=>mem.food[p.id]>1?`${p.name} (${mem.food[p.id]})`:p.name).join(', '):'Rien pour l’instant.'); }
function browse(dt){ const [mx,mz]=steps(walk,dt,2.9,4.4),{x,z}=walk; if(store.free(x+mx,z,x,z))walk.x+=mx; if(store.free(walk.x,z+mz,walk.x,z))walk.z+=mz; walk.bob+=Math.hypot(walk.x-x,walk.z-z)*3.4; cam.position.set(walk.x,1.62+(calm?0:Math.sin(walk.bob)*.02),walk.z); cam.rotation.set(walk.pitch,walk.yaw,0); cam.updateMatrixWorld(); if(!calm)store.tick(dt,walk);
  const p=store.look(cam), n=cartN(); act=p?{type:'food',p,text:`Prendre ${p.the}, ${money(p.price)}`}:n&&store.till(walk.x,walk.z)?{type:'pay',text:`Payer ${many(n,'article')}, ${money(cartSum())}`}:store.exit(walk.x,walk.z,walk.yaw)?{type:'exit',text:'Sortir du IGA'}:null; setText('street',store.place(walk.x,walk.z)); }

/* ---------- maison ---------- */
let quiet=0; const fade=async f=>{ busy=true; $('fade').classList.add('on'); await new Promise(r=>setTimeout(r,calm?30:330)); try{await f();}catch(e){console.error(e);toast('Un problème est survenu. Réessaie.');} act=null; quiet=performance.now()+500; await new Promise(r=>setTimeout(r,60)); $('fade').classList.remove('on'); busy=false; keep(); };
function enter(L,back){ if(busy||!L)return; lock(); $('list').close(); $('sheet').close(); return fade(()=>{ if(mode==='shop')backOnShelf(); if(mode==='garage')endBay(); discoOff(); house?.b.dispose(); if(house)house=null; const at=here(), far=Math.min(Math.hypot(L.stop.x-at.x,L.stop.z-at.z),Math.hypot(L.lotRef.x-at.x,L.lotRef.z-at.z))>16; if(far)park(L); else if(dest===L)setDest(null); house={L,b:buildHouse(L,photosOf(L)),lv:0}; mode='house'; me.vx=me.vz=0; Object.assign(walk,house.b.start,{yaw:0,pitch:-.04}); if(back&&house.b.free(back.lv,back.x,back.z)){house.lv=back.lv;house.b.show(back.lv);Object.assign(walk,{x:back.x,z:back.z,yaw:back.yaw,pitch:back.pitch});} near=L; ui(); $('toast').hidden=true; if((mem.tips=(mem.tips||0)+1)<=3){save();toast(touch?'Pouce gauche pour marcher, pouce droit pour regarder':'WASD ou flèches pour marcher, souris pour regarder, Échap pour libérer la souris. Pour sortir, regarde la porte et appuie sur E');} }); }
function leave(){ if(busy||!house)return; freeMouse(); return fade(()=>{ const L=house.L,first=!mem.seen.includes(L.id); discoOff(); $('bdisco').hidden=true; house.b.dispose(); if(foot){const l=house.L.lotRef;const k=l.chic?11:7.2;foot.x=l.x-l.nx*k;foot.z=l.z-l.nz*k;foot.yaw=Math.atan2(l.nx,l.nz);foot.pitch=0;} house=null; mode='drive'; act=null; $('toast').hidden=true; view.yaw=view.pitch=0; chase(0,true); ui(); if(first){mem.seen.push(L.id);earn(VISIT);toast(`Visite du ${L.address} : tu gagnes ${money(VISIT)} pour ta prochaine auto.`);} }); }
function park(L){ foot=null; stopping=false; const s=L.stop,k=Math.atan2(s.e.dx,s.e.dz); const o=L.lotRef;me.x=s.x+o.nx*2.7;me.z=s.z+o.nz*2.7;me.h=k;me.vx=me.vz=me.f=0;view.yaw=view.pitch=0; if(dest===L)setDest(null); }
function use(){ if(busy||performance.now()<quiet)return; if(foot?.ice&&mode==='drive'){passPuck();return;} if(mode==='shop'){shopUse();return;} if(mode==='garage'){leaveGarage();return;} if(atGarage()){enterGarage();return;} if(mode==='drive'&&!near&&atIga()){enterShop();return;} if(mode==='ski'){skiLift();return;} if(mode==='drive'&&near)enter(near); else if(mode==='house'&&act){ const a=act; if(a.type==='exit')leave(); else fade(()=>{const from=house.lv;house.lv=a.to;house.b.show(house.lv);const p=house.b.esc(house.lv,from);const l=house.b.levels[house.lv].l; Object.assign(walk,{x:p.x,z:p.z,yaw:l.base?Math.atan2(p.x-l.W/2,p.z-l.D/2):Math.PI,pitch:0}); music.muffle(l.base?0:l.up?2:1); if(l.base&&!music.on&&(mem.dtips=(mem.dtips||0)+1)<=3){save();toast(touch?'Touche « Disco » pour partir la musique':'Appuie sur Espace pour partir le disco');}}); } else if(mode==='house')pickFrame(0,0); }
const ray=new THREE.Raycaster();
function pickFrame(x,y){ ray.setFromCamera({x,y},cam); ray.far=7; const o=ray.intersectObjects(house.b.levels[house.lv].group.children,false).filter(h=>!h.object.material.transparent)[0]; const p=o?.object.userData; if(!p?.room)return false; freeMouse(); if(p.photo)openPhoto(house.L,p.photo); else openSheet(house.L,true); return true; }
function stroll(dt){ const [mx,mz]=steps(walk,dt,2.9,4.4), hb=house.b, feet=hb.height(house.lv,walk.x,walk.z), free=(x,z)=>hb.free(house.lv,x,z,.24,feet);
  if(free(walk.x+mx,walk.z))walk.x+=mx; if(free(walk.x,walk.z+mz))walk.z+=mz; const mv=Math.hypot(mx,mz); walk.bob+=mv*3.4; walk.h+=(hb.height(house.lv,walk.x,walk.z)-walk.h)*(1-Math.exp(-dt*11)); cam.position.set(walk.x,1.62+walk.h+(calm?0:Math.sin(walk.bob)*.022),walk.z); cam.rotation.set(walk.pitch,walk.yaw,0);
  const L=house.b.levels[house.lv]; act=L.acts.map(a=>[a,Math.hypot(a.x-walk.x,a.z-walk.z)]).filter(([a,d])=>d<a.r&&-Math.cos(walk.yaw)*a.dz>.55).sort((p,q)=>p[1]-q[1])[0]?.[0]||null; const room=L.l.rooms.find(r=>walk.x>r.x0&&walk.x<r.x1&&walk.z>r.z0&&walk.z<r.z1); setText('street',room?room.label:'Couloir'); }

/* ---------- interface ---------- */
const setText=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t;};
let tt; function toast(t){$('toast').textContent=t.replace(/« /g,'«\u00a0').replace(/ ([»!?:;])/g,'\u00a0$1');$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,5200);}
const specs=L=>`${L.beds} chambres, ${L.baths} salle${L.baths>1?'s':''} de bain, ${num(L.area)} pi²`;
const isFav=L=>mem.fav.includes(L.id), toggleFav=L=>{mem.fav=isFav(L)?mem.fav.filter(i=>i!==L.id):[...mem.fav,L.id];save();};
const shown=L=>{const f=mem.f;return(!f.max||L.price<=+f.max)&&(!f.beds||L.beds>=+f.beds)&&(!f.type||L.type===f.type)&&(!f.area||L.sector===f.area)&&(!f.fav||isFav(L));};
function ui(){ purse(); document.body.dataset.mode=mode; document.body.toggleAttribute('data-foot',!!foot); document.body.toggleAttribute('data-ice',!!foot?.ice&&mode==='drive'); $('hock').hidden=!(foot?.ice&&mode==='drive'); setText('bthrowt',foot?.ice?'Tirer':'Boule de neige'); setText('bthrowk',foot?.ice?'Espace':'B'); carBtn(); $('ski').hidden=mode!=='ski'; setText('bskit',mode==='ski'?'Quitter le ski':'Ski'); if(town){town.ski.show(mode==='ski'); const nr=mode==='ski'?.6:.1; if(cam.near!==nr){cam.near=nr;cam.fov=58;cam.updateProjectionMatrix();}} $('card').hidden=!(mode==='drive'&&near); $('gps').hidden=!(mode==='drive'&&dest&&!foot?.ice); if(near&&mode==='drive'){setText('cprice',money(near.price));setText('caddr',near.address);setText('cspec',`${near.type}, ${specs(near)}`);$('cimg').src=near.thumb;$('cimg').alt=`Façade du ${near.address}`;} markers.forEach(m=>m.on=shown(m.L)); }
function favBtn(L,after){ const b=el('button','fav'); const d=()=>{b.setAttribute('aria-pressed',isFav(L));b.textContent=isFav(L)?'Dans tes favoris':'Ajouter aux favoris';}; d(); b.onclick=()=>{toggleFav(L);d();after?.();}; return b; }
function openList(){ freeMouse(); renderList(); if(!$('list').open)$('list').showModal(); drawMap($('bigmap'),true); }
function renderList(){ const box=$('cards'),a=LISTINGS.filter(shown).sort((x,y)=>mem.f.sort==='desc'?y.price-x.price:x.price-y.price); box.replaceChildren(); setText('count',a.length===1?'1 maison à vendre':`${a.length} maisons à vendre`);
  if(!a.length){const p=el('p','none','Aucune maison ne correspond. Augmente le prix maximum ou enlève un filtre.');box.append(p);}
  for(const L of a){ const c=el('article'),im=el('img'),t=el('div'),r=el('div','row'),go=el('button','go','M’y conduire'),see=el('button','','Voir la fiche'); im.src=L.thumb;im.alt=`Façade du ${L.address}`; t.append(el('h3','',money(L.price)),el('p','ad',L.address),el('p','',`${L.type}, ${specs(L)}`)); go.onclick=()=>toPlace(L); see.onclick=()=>openSheet(L); r.append(go,see); t.append(r); c.append(im,t); box.append(c); }
  drawMap($('bigmap'),true); ui(); }
function pay(L){ const d=clamp(+$('down').value||0,5,95),r=clamp(+$('rate').value||0,0,20),P=L.price*(1-d/100),i=Math.pow(1+r/200,1/6)-1,m=i?P*i/(1-Math.pow(1+i,-300)):P/300; $('pay').textContent=`${money(Math.round(m))} par mois`; $('payt').textContent=`Hypothèque de ${money(Math.round(P))} sur 25 ans, plus ${money(Math.round(L.taxes/12))} de taxes par mois. Assurance prêt et chauffage non compris.`; }
const PLACES=[RINK,UNI,AUTO,SHOP,FOOD,SPAS], toPlace=P=>{ $('list').close(); begin(); const go=()=>setDest(P); if(mode==='house')leave()?.then(go); else if(mode==='shop')leaveShop()?.then(go); else if(mode==='garage')leaveGarage()?.then(go); else if(mode==='ski')leaveSki()?.then(go); else go(); }, toSki=()=>{ $('list').close(); begin(); if(mode==='house')leave()?.then(goSki); else if(mode==='shop')leaveShop()?.then(goSki); else if(mode==='garage')leaveGarage()?.then(goSki); else if(mode==='drive')goSki(); };
let cur=null; function openSheet(L,toPhotos){ freeMouse(); cur=L; setText('sprice',money(L.price)); setText('saddr',`${L.address}, ${TOWN} (${L.id})`); setText('stext',L.text); $('simg').src=L.thumb; $('simg').alt=`Façade du ${L.address}`;
  $('facts').replaceChildren(...[['Type',L.type],['Chambres',L.beds],['Salles de bain',L.baths],['Surface',num(L.area)+' pi²'],['Terrain',num(L.lot)+' pi²'],['Construction',L.year],['Taxes par an',money(L.taxes)],['Niveaux',L.style==='bungalow'?'1 et sous-sol':'2 et sous-sol']].flatMap(([a,b])=>{const d=el('div');d.append(el('dt','',a),el('dd','',b));return[d];}));
  $('down').value=mem.calc.down;$('rate').value=mem.calc.rate;pay(L); gallery(L); const inside=house?.L===L; const go=el('button','go',inside?'Continuer la visite':'Entrer dans la maison'),dr=el('button','','M’y conduire'); go.onclick=()=>{$('sheet').close();$('list').close();if(!inside){begin();enter(L);}}; dr.onclick=()=>{$('sheet').close();$('list').close();toPlace(L);}; $('sact').replaceChildren(go,...(house?[]:[dr]),favBtn(L,()=>{if($('list').open)renderList();})); if(!$('sheet').open)$('sheet').showModal(); $('sheet').scrollTop=0; if(toPhotos)$('photos').scrollIntoView(); }
function gallery(L){ const g=$('gal'); g.replaceChildren(); photosOf(L).forEach(p=>{const f=el('figure'),b=el('button'),i=el('img');i.src=p.src;i.alt=`Photo, ${p.room}`;i.loading='lazy';b.append(i);b.onclick=()=>openPhoto(L,p);f.append(b);
    if(p.credit)f.append(el('figcaption','',p.room)); else{const s=el('select');s.ariaLabel='Pièce de cette photo';for(const r of L.rooms)s.append(new Option(r,r,false,r===p.room));s.onchange=()=>{p.room=s.value;changed(L);};const x=el('button','del','Retirer');x.onclick=()=>{own[L.id]=own[L.id].filter(q=>q!==p);changed(L);};f.append(s,x);} g.append(f);}); }
async function changed(L){ const ok=await saveOwn(L); gallery(L); if(!ok)$('addmsg').textContent='Photos visibles maintenant, mais ce navigateur refuse de les garder pour la prochaine fois.'; if(house?.L===L){house.b.dispose();house.b=buildHouse(L,photosOf(L));house.b.show(house.lv);house.b.disco(music.on);} }
const shrink=f=>new Promise((r,j)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const k=Math.min(1,1600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);r({src:c.toDataURL('image/jpeg',.85),w:c.width,h:c.height});};i.onerror=()=>{URL.revokeObjectURL(u);j();};i.src=u;});
async function addPhotos(files){ const L=cur,a=own[L.id]??=[]; let bad=0,n=0; for(const f of files){ try{const p=await shrink(f),nm=f.name.toLowerCase().normalize('NFD').replace(/[^a-z]/g,' '); const g=[[/sous sol|soussol|basement/,'Sous-sol'],[/cuisin|kitchen/,'Cuisine'],[/salon|living/,'Salon'],[/manger|dining/,'Salle à manger'],[/bain|sdb|bath/,'Salle de bain'],[/chambre|bed/,'Chambre'],[/bureau|office/,'Bureau'],[/entree|hall/,'Entrée']].find(x=>x[0].test(nm))?.[1]; const has=r=>a.some(p=>p.room===r); p.room=L.rooms.find(r=>g&&r.startsWith(g)&&!has(r))||L.rooms.find(r=>g&&r.startsWith(g))||L.rooms.find(r=>!has(r))||L.rooms[0]; a.push(p);n++;}catch{bad++;} } $('addmsg').textContent=(n?`${n} photo${n>1?'s':''} accrochée${n>1?'s':''}. Vérifie la pièce choisie sous chaque image.`:'')+(bad?` ${bad} fichier${bad>1?'s':''} illisible${bad>1?'s':''} : utilise du JPEG, PNG ou WebP.`:''); await changed(L); }
let pi=0,pl=[]; function openPhoto(L,p){ pl=photosOf(L);pi=Math.max(0,pl.indexOf(p));if(p.src)pi=Math.max(0,pl.findIndex(q=>q.src===p.src));showPhoto();if(!$('photo').open)$('photo').showModal(); }
function showPhoto(){ const p=pl[pi]; $('pimg').src=p.src;$('pimg').alt=p.room;setText('proom',p.room);const c=$('pcred');c.replaceChildren(); if(p.credit){const a=el('a','',p.credit.source);a.href=p.credit.url;a.target='_blank';a.rel='noopener';c.append('Photo d’illustration CC0, ',a);}else c.append('Ta photo'); }
const step=k=>{pi=(pi+k+pl.length)%pl.length;showPhoto();};

/* ---------- disco du sous-sol ---------- */
const music=makeMusic(), below=()=>mode==='house'&&house&&house.lv===house.b.base;
function disco(){ if(!below()||busy)return; music.on?music.stop():music.start(); house.b.disco(music.on); $('bdisco').setAttribute('aria-pressed',music.on); if(music.on)$('toast').hidden=true; }
function discoOff(){ if(music.on)music.stop(); $('bdisco').setAttribute('aria-pressed',false); }
document.addEventListener('visibilitychange',()=>music.hide(document.hidden));

/* ---------- son du moteur ---------- */
let snd=null; function sound(){ if(snd){snd.ctx.close();snd=null;}else try{const ctx=new AudioContext(),o=ctx.createOscillator(),o2=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o2.type='triangle';f.type='lowpass';f.frequency.value=260;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(ctx.destination);o.start();o2.start(); const nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1; const n=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),sg=ctx.createGain();n.buffer=nb;n.loop=true;bp.type='bandpass';bp.frequency.value=1150;bp.Q.value=9;sg.gain.value=0;n.connect(bp);bp.connect(sg);sg.connect(ctx.destination);n.start(); snd={ctx,o,o2,f,g,bp,sg};}catch{} $('bsnd').setAttribute('aria-pressed',!!snd);$('bsnd').textContent=snd?'Couper le son':'Son'; }

/* ---------- boucle ---------- */
let byMouse=false; addEventListener('pointerdown',()=>byMouse=true,true); addEventListener('keydown',e=>{if(e.key==='Tab')byMouse=false;},true);
const drop=()=>{ if(byMouse&&!document.querySelector('dialog[open]'))document.activeElement?.blur?.(); };
$('hud').addEventListener('click',()=>setTimeout(drop)); 
/* ---------- reprise après un rechargement ---------- */
function keep(){ if(mode==='intro')return; try{sessionStorage.setItem('tour-en-cours',JSON.stringify({car:[me.x,me.z,me.h],foot:foot&&{x:foot.x,z:foot.z,yaw:foot.yaw,ice:foot.ice},dest:dest?.id,drift:drifting,ski:mode==='ski',garage:mode==='garage',cart,shop:mode==='shop'&&{x:walk.x,z:walk.z,yaw:walk.yaw,pitch:walk.pitch},house:house&&{id:house.L.id,lv:house.lv,x:walk.x,z:walk.z,yaw:walk.yaw,pitch:walk.pitch}}));}catch{} }
setInterval(keep,1000); addEventListener('pagehide',keep);
function resume(s){ const D=[...LISTINGS,...PLACES].find(L=>L.id===s.dest),L=LISTINGS.find(L=>L.id===s.house?.id); begin(); drifting=!!s.drift; driftBtn(); if(s.foot){foot={...s.foot,ice:s.foot.ice===true?'rink':s.foot.ice,pitch:0,h:s.foot.yaw+Math.PI,bob:0,vx:0,vz:0};ui();lock();} if(D)setDest(D); if(L)enter(L,s.house); else if(s.shop){cart=s.cart||{};enterShop(s.shop);} else if(s.garage)enterGarage(); else if(s.ski)goSki(); }
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('La carte graphique a coupé l’image. Elle revient dans un instant.');});
function begin(){ if(mode!=='intro')return; mode='drive'; $('intro').hidden=true; ui(); chase(0,true); toast(touch?'Pouce gauche pour conduire, pouce droit pour regarder':'Flèches ou WASD pour conduire, Espace pour débarquer. Suis les prix rouges.'); }
let last=0,tk=0,ck=1,fl; function frame(now){ requestAnimationFrame(frame); const dt=Math.min(.05,(now-last)/1000||0),t=now/1000; last=now; const paused=!!document.querySelector('dialog[open]')||document.hidden; if(snd){ const quietNow=paused||foot||busy||mode!=='drive',cry=quietNow?0:Math.max(slide,scrape*.5),low=!quietNow&&scrape*.5>slide; snd.sg.gain.setTargetAtTime(cry*.3,snd.ctx.currentTime,.06); snd.bp.frequency.setTargetAtTime(low?330+scrape*160:950+cry*420,snd.ctx.currentTime,.1); if(mode==='house'||mode==='shop'||mode==='garage')snd.g.gain.setTargetAtTime(0,snd.ctx.currentTime,.1); }
  if(mode==='house'){ house.b.tick(dt,music.on?music.beat():0,calm); const lo=!below(); if($('bdisco').hidden!==lo)$('bdisco').hidden=lo; if(!paused&&!busy)stroll(dt); const c=act&&!busy; if($('prompt').hidden===!!c)$('prompt').hidden=!c; if(c){setText('ptxt',act.text);setText('pkey','E');} renderer.render(house.b.scene,cam); }
  else if(mode==='shop'){ if(!paused&&!busy){browse(dt);} const c=!busy&&!paused&&act; if($('prompt').hidden===!!c)$('prompt').hidden=!c; if(c){setText('ptxt',act.text);setText('pkey','E');} renderer.render(store.scene,cam); }
  else if(mode==='garage'){ if(!$('prompt').hidden)$('prompt').hidden=true; bay.tick(dt,calm?0:t,tab==='smoke'&&!paused&&!calm); bayView(dt); renderer.render(bay.scene,cam); }
  else { const far=Math.hypot(AUTO.x-here().x,AUTO.z-here().z)>150; for(const k in town.dealer.cars)town.dealer.cars[k].g.visible=!far; const eye=mode==='ski'?cam.position:here(); town.snow.center(eye.x,eye.z); if((ck+=dt)>.25){ck=0;town.cars.tick(here().x,here().z);town.focus(eye.x,eye.z,mode==='ski'?1500:640);} if(!calm)car.tick?.(t); if(car.driver)car.driver.visible=!foot&&mode!=='ski'; const sk=mode==='ski', ia=!busy&&!paused&&!stopping&&(sk?town.ski.prompt():iceAct()||autoAct()||igaAct()||garageAct()); if($('prompt').hidden===!!ia)$('prompt').hidden=!ia; if(ia){setText('ptxt',ia);setText('pkey',sk||atIga()||atGarage()?'E':atAuto()?'C':'Q');} if(mode==='intro'){const a=(calm?0:Math.sin(t*.16)*.12)+me.h+Math.PI-.62,wide=innerWidth>820; cam.position.set(me.x+Math.sin(a)*8.6,2.5,me.z+Math.cos(a)*8.6); cam.lookAt(me.x+(wide?Math.cos(me.h)*3.2+Math.sin(me.h)*3:0),wide?2.3:-.2,me.z+(wide?-Math.sin(me.h)*3.2+Math.cos(me.h)*3:0));}
    else if(sk){ if(!paused&&!busy){ town.ski.step(dt,skiIn()); skiShow(dt); if((tk+=dt)>.08){tk=0;skiHud();} } }
    else if(!paused&&!busy){ if(foot)foot.ice?skate(dt):stride(dt); else {drive(dt); if(!foot)chase(dt);} if((tk+=dt)>.12){tk=0; const at=here(),e=nearest(at.x,at.z); carBtn(); setText('street',e.e.name); setText('kmh',String(Math.round(Math.abs(me.f)*3.6)));
        const n=LISTINGS.filter(shown).map(L=>[L,foot?Math.hypot(L.lotRef.x-at.x,L.lotRef.z-at.z):Math.hypot(L.stop.x-at.x,L.stop.z-at.z)]).sort((a,b)=>a[1]-b[1])[0],nn=n&&n[1]<14?n[0]:null; if(nn!==near){near=nn;ui();} if(dest)trace(); if(dest?.hello&&Math.hypot(dest.stop.x-at.x,dest.stop.z-at.z)<13){const h=dest.hello;setDest(null);toast(h);} drawMap($('map')); } }
    if(snd)snd.g.gain.setTargetAtTime(paused||foot||mode!=='drive'?0:.05,snd.ctx.currentTime,.1),snd.o.frequency.value=(42+Math.abs(me.f||0)*5.5)*car.spec.snd,snd.o2.frequency.value=(63+Math.abs(me.f||0)*8)*car.spec.snd,snd.f.frequency.value=220+Math.abs(me.f||0)*32;
    const at=here(), hi=sk?cam.position.y:0; scene.fog.near=150+hi*1.6; scene.fog.far=620+hi*7; town.sky.position.copy(cam.position); fl.m.position.y=sk?Math.max(0,hi-13):0; if(sk)town.ski.light(town.sun); else sunTo(at.x+Math.sin(at.h)*20,at.z+Math.cos(at.h)*20); if(!calm)for(const u of town.update)u(t); fl.tick(dt,t,cam.position);
    for(const {s,L,on} of markers){const d=Math.hypot(L.lotRef.x-at.x,L.lotRef.z-at.z);s.visible=mode==='drive'&&on&&(d<200||L===dest);s.material.opacity=L===dest?1:clamp((200-d)/60,0,1);}
    if(!paused&&!sk)walkers.tick(dt,{x:at.x,z:at.z,foot:!!foot&&!foot.ice,hidden:busy},me);
    if(!plowing)town.snow.lift(); spray.tick(dt,plowing); if(plowing){scrape+=(Math.min(1,plowing.vol/Math.max(dt,.008)*.16+(plowing.f>1?.12:0))-scrape)*Math.min(1,dt*6);}else scrape=0; plowing=null;
    town.snow.flush(renderer); renderer.render(scene,cam); }
}
async function boot(){ await Promise.race([Promise.all([document.fonts.load('800 40px Overpass'),document.fonts.load('900 40px Overpass'),loadOwn()]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
  carEnv(renderer); scene=new THREE.Scene(); town=buildTown(scene); skids=makeDrift(scene,calm); spray=makeSpray(scene,calm); walkers=makeWalkers(scene,{nodes,edges,burst:spray.burst}); walkers.extra=folks; walkers.solid=stopsBall; walkers.on=e=>{if(e==='ouch')splash();else thud(200,.25);}; const sh=new THREE.PerspectiveCamera(40,1.6,.1,1600);
  for(const L of LISTINGS){const l=L.lotRef,a=-.5*l.drive;const dx=l.nx*-1,dz=l.nz*-1,c=Math.cos(a),s=Math.sin(a);sh.position.set(l.x+(dx*c+dz*s)*22,4.2,l.z+(dz*c-dx*s)*22);sh.lookAt(l.x,3.4,l.z);sunTo(l.x,l.z);town.cars.tick(l.x,l.z);town.focus(l.x,l.z,260);L.thumb=shoot(scene,sh,480,300);}
  LISTINGS.forEach(marker); car=makeCar(mem.car,mem.cars[mem.car].col,mem.cars[mem.car].tune); skids.color(mem.cars[mem.car].tune?.smoke); scene.add(car.g); fl=snow(); scene.add(fl.m);
  guide=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0x2f8cff,side:THREE.DoubleSide,toneMapped:false,fog:false})); guide.visible=false; scene.add(guide);
  let was=null; try{was=JSON.parse(sessionStorage.getItem('tour-en-cours'));}catch{} Object.assign(me,was?{x:was.car[0],z:was.car[1],h:was.car[2]}:start()); car.g.position.set(me.x,.06,me.z); car.g.rotation.y=me.h; size();
  for(const t of [...new Set(LISTINGS.map(L=>L.type))].sort())$('ftype').append(new Option(t,t));
  for(const a of AREAS)$('farea').append(new Option(a,a));
  for(const [i,k] of [['fmax','max'],['fbeds','beds'],['ftype','type'],['farea','area'],['fsort','sort']]){$(i).value=mem.f[k]||'';$(i).onchange=()=>{mem.f[k]=$(i).value;save();renderList();};} $('ffav').checked=!!mem.f.fav; $('ffav').onchange=()=>{mem.f.fav=$('ffav').checked;save();renderList();};
  for(const i of ['down','rate'])$(i).oninput=()=>{mem.calc={down:$('down').value,rate:$('rate').value};save();pay(cur);};
  $('go').onclick=()=>{ $('go').blur(); was?resume(was):begin(); }; $('see').onclick=$('blist').onclick=openList; $('bhelp').onclick=()=>{freeMouse();$('help').showModal();}; $('bsnd').onclick=sound; $('map').onclick=openList; $('gpsx').onclick=()=>setDest(null); $('prompt').onclick=()=>mode==='house'||mode==='shop'||mode==='drive'&&!near&&(atIga()||atGarage())?use():mode==='ski'?skiLift():atAuto()?autoDoor():iceDoor(); $('bski').onclick=skiKey; $('brun').onclick=skiTop; $('bjump').onclick=()=>town.ski.jump(); $('bmont').onclick=toSki; town.ski.on=skiEvent; for(const A of ARENAS){const S=A.stage();S.guest=guestOf(A.id);S.hold=()=>foot?.ice===A.id&&(busy||!!document.querySelector('dialog[open]'));S.game.on=(e,v)=>hockeyEvent(A,e,v);} { const b=$('bthrow'); b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);act1();}; b.onpointerup=b.onpointercancel=release; b.onclick=e=>{if(!e.detail){act1();release();}}; $('bpass').onclick=passPuck; } $('centre').onclick=()=>enter(near); $('csheet').onclick=()=>openSheet(near); $('bsheet').onclick=()=>openSheet(house.L); $('bout').onclick=()=>mode==='shop'?leaveShop():mode==='garage'?leaveGarage():leave(); $('bgar').onclick=()=>toPlace(SHOP); $('tgo').onclick=install; $('tundo').onclick=()=>{draft=fitted(mem.car);bay.show(mem.car,draft);renderTune('tab'+tab);}; $('bpan').onclick=openCart; $('biga').onclick=()=>toPlace(FOOD); $('cpay').onclick=payCart; $('bdisco').onclick=disco; $('bcar').onclick=carDoor; $('bdrift').onclick=driftKey; $('money').onclick=openCheat; $('cgive').onclick=e=>{const n=e.target.closest('button')?.dataset.n;if(n)give(n);}; $('cform').onsubmit=e=>{e.preventDefault();give($('camt').value);}; $('creset').onclick=broke; $('cheat').addEventListener('close',()=>setText('cmsg',''));
  { const c=$('bigmap'),P=new Map(); let gap=0; c.addEventListener('wheel',e=>{e.preventDefault();const r=c.getBoundingClientRect();mapZoom(Math.exp(-e.deltaY*.0016),e.clientX-r.left,e.clientY-r.top);},{passive:false});
    c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1)maph=0;gap=0;}); for(const t of ['pointerup','pointercancel'])c.addEventListener(t,e=>{P.delete(e.pointerId);gap=0;});
    c.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const a=c._inv(o[0],o[1]),b=c._inv(e.clientX,e.clientY);maph+=Math.abs(e.clientX-o[0])+Math.abs(e.clientY-o[1]);P.set(e.pointerId,[e.clientX,e.clientY]);
      if(P.size===2){const [p,q]=[...P.values()],r=c.getBoundingClientRect(),d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(gap)mapZoom(d/gap,(p[0]+q[0])/2-r.left,(p[1]+q[1])/2-r.top);gap=d;maph=99;} else if(MV.z>1)mapPan(a[0]-b[0],a[1]-b[1]);}); }
  $('bigmap').onclick=e=>{if(maph>7)return;const r=e.target.getBoundingClientRect(),[x,z]=e.target._inv(e.clientX-r.left,e.clientY-r.top),L=LISTINGS.filter(shown).map(L=>[L,Math.hypot(L.lotRef.x-x,L.lotRef.z-z)]).sort((a,b)=>a[1]-b[1])[0];const [a]=e.target._inv(0,0),[b]=e.target._inv(16,0),near=Math.max(12,b-a); if(L&&L[1]<near){openSheet(L[0]);return;} const P=PLACES.find(P=>P!==SPAS&&Math.hypot(P.x-x,P.z-z)<20);if(P)toPlace(P);else if(Math.hypot((x-600)/172,z/128)<1)toSki();};
  $('bvilla').onclick=()=>toPlace(SPAS); $('mzi').onclick=()=>mapZoom(1.6); $('mzo').onclick=()=>mapZoom(1/1.6); $('brink').onclick=()=>toPlace(RINK); $('buni').onclick=()=>toPlace(UNI); $('bauto').onclick=()=>toPlace(AUTO); town.dealer.guest=()=>mode==='drive'?here():null; town.campus.guest=()=>mode==='drive'?foot:null;
  $('files').onchange=e=>{addPhotos([...e.target.files]);e.target.value='';}; const dz=$('drop'); dz.ondragover=e=>{e.preventDefault();dz.classList.add('over');}; dz.ondragleave=()=>dz.classList.remove('over'); dz.ondrop=e=>{e.preventDefault();dz.classList.remove('over');addPhotos([...e.dataTransfer.files]);};
  $('pprev').onclick=()=>step(-1);$('pnext').onclick=()=>step(1);$('photo').onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);};
  document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.x'))d.close();});d.addEventListener('close',()=>{for(const k in keys)keys[k]=0;setTimeout(drop);});});
  $('credits').replaceChildren(...PHOTOS.map(p=>{const li=el('li'),a=el('a','',p.title||'Sans titre');a.href=p.url;a.target='_blank';a.rel='noopener';li.append(a,` (${[p.by,p.source,p.license].filter(Boolean).join(', ')})`);return li;}));
  ui(); $('go').disabled=$('see').disabled=false; $('go').textContent=was?(was.house?'Reprendre la visite':'Reprendre la route'):'Prendre le volant'; $('fade').classList.remove('on'); requestAnimationFrame(frame);
  window.tour={SHOP,enterGarage,leaveGarage,tryOn,install,setTab,get draft(){return draft;},get bay(){return bay;},driftKey,get drift(){return {on:drifting,b:me.b||0,slide,puffs:skids.puffs.length};},give,goSki,leaveSki,skiLift,cam,carDoor,iceDoor,inRink,outRink,get foot(){return foot;},music,RINK,PATIO,arena,windUp,release,passPuck,throwBall,get walkers(){return walkers;},UNI,AUTO,FOOD,FOODS,enterShop,leaveShop,grab,payCart,get store(){return store;},get cart(){return cart;},autoDoor,buy,takeCar,get car(){return car;},get mem(){return mem;},get town(){return town;},me,walk,view,get act(){return act;},get dest(){return dest;},LISTINGS,enter,leave,setDest,begin,park,use,get house(){return house;},get mode(){return mode;},renderer}; }
boot().catch(e=>{console.error(e);$('fade').classList.remove('on');$('go').textContent='La 3D n’a pas démarré';$('load').textContent='Active l’accélération matérielle (WebGL) dans ton navigateur, puis recharge la page.';});
