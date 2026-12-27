import * as THREE from 'three';
import { people } from './gens.js';
import { Builder, G, canvasTex } from './build.js';
import { nightly } from './matter.js';
/* La police de la route. Des policiers surveillent la vitesse au bord des rues, radar en main, à côté de leur auto. À plus de 100 km/h
   devant l'un d'eux, il part à ta poursuite: gyrophares, sirène, et il suit exactement ton trajet. Il t'arrête s'il reste collé assez longtemps;
   on le sème en gardant 300 m d'avance ou en se cachant dans un bâtiment. */
export const LIMITE=100, POSTES=[]; const REACH=20, VMAX=36, GAP=5.6, LOST=300, {hypot,atan2,sin,cos,min,max,abs,exp,PI}=Math, wrap=a=>atan2(sin(a),cos(a));
const LIME=0xc6e02c, NAVY=0x14203c, SKIN=[0xe8b796,0xc98f6b,0xf0c9ab,0x8d5a3c];

// choisit les postes: loin les uns des autres, du bon côté de la rue, sans gêner une auto déjà stationnée. cars: [{x,z}], away: [[x,z,rayon]]
export function placer(nodes,edges,{cars=[],away=[],space=190,max:most=14,off=3.1,from,main}){ const out=[], gap=(x,z)=>min(1e9,...out.map(o=>hypot(o.x-x,o.z-z)));
  const all=edges.filter(e=>!e.quiet&&e.len>=62).map(e=>({e,mx:nodes[e.a].x+e.dx*e.len/2,mz:nodes[e.a].z+e.dz*e.len/2})); if(!all.length)return out; const cx=from?from.x:all.reduce((s,q)=>s+q.mx,0)/all.length,cz=from?from.z:all.reduce((s,q)=>s+q.mz,0)/all.length; all.sort((a,b)=>(b.e.name===main)-(a.e.name===main)||hypot(a.mx-cx,a.mz-cz)-hypot(b.mx-cx,b.mz-cz));
  for(const {e} of all){ if(out.length>=most)break; const A=nodes[e.a]; let best=null; for(const side of out.length%2?[-1,1]:[1,-1])for(const f of [.5,.42,.58,.35,.65]){ const t=e.len*f,x=A.x+e.dx*t-e.dz*side*off,z=A.z+e.dz*t+e.dx*side*off; if(gap(x,z)<space||away.some(([u,v,r])=>hypot(u-x,v-z)<r))continue; const c=min(1e9,...cars.map(q=>{const dx=q.x-x,dz=q.z-z,l=abs(dx*e.dx+dz*e.dz);return hypot(dx,dz)<26?l:1e9;})); if(c<6.6)continue; if(!best||c>best.c+4)best={c:min(c,40),x,z,side,e,t}; }
    if(!best)continue; const {side:s,x,z,t}=best,ux=e.dx*s,uz=e.dz*s,h=atan2(ux,uz),q=1.55; out.push({x,z,h,ox:x+ux*3.7-e.dz*s*q,oz:z+uz*3.7+e.dx*s*q,oa:h+PI*.8,signs:[1,-1].map(k=>{const u=max(9,min(e.len-9,t-k*40)),w=(e.walk||4.75)+1.15;return {x:A.x+e.dx*u-e.dz*k*w,z:A.z+e.dz*u+e.dx*k*w,a:atan2(-e.dx*k,-e.dz*k)};})}); }
  POSTES.push(...out); return out; }
export const autoDe=o=>({m:new THREE.Matrix4().makeRotationY(o.h).setPosition(o.x,.03,o.z),c:0xf6f6f2,kind:4,livery:'police'});

export function makePatrol(scene,{carOf,hit,vc,tone,calm}){
  const all=[], crowd=people(scene,8); let car=null,V=null,siren=0,blip=0;
  // panneaux de limite de vitesse et pistolets radar
  const face=nightly(new THREE.MeshLambertMaterial({map:canvasTex(256,320,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.strokeStyle='#15161a';c.lineWidth=9;c.beginPath();c.roundRect(11,11,w-22,h-22,20);c.stroke();c.fillStyle='#15161a';c.textAlign='center';c.textBaseline='middle';c.font='800 40px Overpass,Arial';c.fillText('MAXIMUM',w/2,64,w-46);c.font=`900 ${LIMITE>99?132:176}px Overpass,Arial`;c.fillText(String(LIMITE),w/2,198,w-40);})}));
  const post=new Builder().box(0,1.35,-.04,.07,2.7,.05,0x8d949d).box(0,2.3,-.012,.66,.82,.02,0x9aa1ab).mesh(vc).geometry, plate=new THREE.PlaneGeometry(.64,.80).translate(0,2.3,.002), gunG=new Builder().box(0,0,0,.075,.10,.17,0x1b1d22).box(0,-.10,-.04,.05,.13,.06,0x1b1d22).add(G.cyl,0,0,.12,.10,.09,.10,0x2b2f36,0,PI/2).box(0,.02,-.09,.06,.05,.012,0xff5a3a).mesh(vc).geometry;
  const N=128, mk=(g,m)=>{const q=new THREE.InstancedMesh(g,m,N);q.count=0;q.frustumCulled=false;q.castShadow=true;scene.add(q);return q;}, posts=mk(post,vc), plates=mk(plate,face), guns=mk(gunG,vc), vest=nightly(new THREE.MeshLambertMaterial({map:canvasTex(1024,128,(c,w,h)=>{c.fillStyle='#14203c';c.fillRect(0,0,w,h);c.fillStyle='#e9edf2';c.fillRect(0,4,w,14);c.fillRect(0,h-18,w,14);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='900 74px Overpass,Arial';for(const u of [.25,.75])c.fillText('POLICE',w*u,h/2+7,w*.3);})})), bands=mk(new THREE.CylinderGeometry(1,1.03,.17,28,1,true,-PI/2).scale(.192,1,.158).translate(0,1.215,-.004),vest), M=new THREE.Matrix4(), L=new THREE.Matrix4();
  // voie libre en ligne droite jusqu'à toi: la police coupe au plus court
  const clear=(x,z,X,Z)=>{ const d=hypot(X-x,Z-z),n=Math.ceil(d/1.6); for(let i=1;i<n;i++){const t=i/n;if(d*(1-t)<4)break;if(hit({x:x+(X-x)*t,z:z+(Z-z)*t},1.05))return false;} return true; };
  const run={on:false,x:0,z:0,a:0,ph:0};
  const api={ all, crowd, on:null, chase:null, caught:null, get car(){return api.chase&&V;},
    // nouveaux postes: leurs autos sont déjà dans la liste des autos stationnées
    add(list,cars){ for(const o of list){ const c=cars.find(c=>c.livery==='police'&&hypot(c.x-o.x,c.z-o.z)<.5); if(!c)continue; const i=all.length; all.push({...o,c,cool:0,off:false,man:{px:o.ox,pz:o.oz,y:.1,a:o.oa,sw:0,coat:LIME,hat:NAVY,pants:NAVY,glove:0x17181c,shoe:0x17181c,cap:'tuqueB',scarf:false,plain:true,skin:SKIN[i%4],fem:i%3===1,beard:i%3===2?true:null,hold:[[.05,1.38,.40],[-.05,1.33,.36]],scale:1.03}}); for(const s of o.signs){ let k=0; while(k++<6&&hit(s,.35)){s.x+=cos(s.a)*.9;s.z-=sin(s.a)*.9;} const n=posts.count++; plates.count=posts.count; M.makeRotationY(s.a).setPosition(s.x,0,s.z); posts.setMatrixAt(n,M); plates.setMatrixAt(n,M); } } posts.instanceMatrix.needsUpdate=plates.instanceMatrix.needsUpdate=true; return api; },
    solid(){ const v=api.chase&&V; return v?{x:v.x,z:v.z,hw:1,hd:2.15,c:cos(v.h),s:sin(v.h)}:null; },
    begin(o,P){ if(!car){car=carOf(o.c);scene.add(car.g);} car.g.visible=true; o.c.gone=true; o.off=true; V={x:o.x,z:o.z,h:o.h,v:0,spin:0}; api.chase={o,trail:[{x:P.x,z:P.z}],cap:0,far:0,t:0,d:0,wait:true}; run.on=false; siren=0; place(0); api.on?.('part',o); },
    // appel à la police: l'auto la plus proche arrive derrière toi. spot: {x,z,h} où elle peut surgir sur la rue
    call(P,spot,why='casse'){ if(api.chase){api.chase.far=0;return false;} let b=null,m=1e9; for(const o of all){ if(o.off||o.c.gone)continue; const d=hypot(o.x-P.x,o.z-P.z); if(d<m){m=d;b=o;} } if(!b)return false; const say=api.on; api.on=null; api.begin(b,P); api.on=say; if(m>45&&spot)Object.assign(V,{x:spot.x,z:spot.z,h:spot.h,v:12}); api.chase.wait=false; api.chase.why=why; place(0); return true; },
    end(why){ const k=api.chase; if(!k)return; api.chase=null; run.on=false; k.o.off=false; k.o.c.gone=false; k.o.cool=why==='prison'?25:12; if(car)car.g.visible=false; if(why)api.on?.(why); },
    // P: {x,z,v (m/s), foot}
    extra:[], tick(dt,t,P,still){ const near=api.extra.slice(); for(const o of all){ const d=hypot(o.ox-P.x,o.oz-P.z); o.cool=max(0,o.cool-dt); if(d<150&&!car){car=carOf(o.c);car.g.visible=false;scene.add(car.g);} if(o.off||d>130)continue; const m=o.man; m.a+=wrap((d<48?atan2(P.x-o.ox,P.z-o.oz):o.oa)-m.a)*(1-exp(-dt*5)); near.push(m);
        if(still||P.foot||api.chase||o.cool||o.c.gone)continue; if(P.v*3.6>(P.lim||LIMITE)){ if(d<REACH)api.begin(o,P); else if(d<75&&!o.warn&&((P.x-o.ox)*P.vx+(P.z-o.oz)*P.vz)<0){o.warn=true;api.on?.('attention',o);} } if(d>110)o.warn=false; }
      if(api.chase&&!still)follow(dt,t,P); if(run.on)near.push(Object.assign(run.man,{px:run.x,pz:run.z,a:run.a,sw:sin(run.ph)*.8,lean:0}));
      let n=0,w=0; const lot=near.slice(0,8); crowd.draw(lot,(m,B)=>{ if(w<N)bands.setMatrixAt(w++,B); if(m===run.man||m.nogun||n>=N)return; guns.setMatrixAt(n++,L.makeTranslation(0,1.46,.47).premultiply(B)); }); guns.count=n; bands.count=w; guns.instanceMatrix.needsUpdate=bands.instanceMatrix.needsUpdate=true; } };
  const place=dt=>{ car.g.position.set(V.x,.06,V.z); car.g.rotation.set(0,V.h,0); V.spin+=V.v*dt/(car.spec.r||.36); for(const w of car.wheels)w.w.rotation.x=V.spin; };
  function follow(dt,t,P){ const k=api.chase,T=k.trail; k.t+=dt; const last=T[T.length-1]||V; if(hypot(P.x-last.x,P.z-last.z)>1.3)T.push({x:P.x,z:P.z}); k.d=hypot(P.x-V.x,P.z-V.z);
    // il te laisse passer avant de déboîter, puis suit ta trace à partir de là
    if(k.wait&&(k.t>3.2||k.d>6.5&&(P.x-V.x)*P.vx+(P.z-V.z)*P.vz>0||P.foot)){ k.wait=false; let i=0,m=1e9; T.forEach((b,j)=>{const d=hypot(b.x-V.x,b.z-V.z);if(d<m){m=d;i=j;}}); while(i<T.length-1&&hypot(T[i].x-V.x,T[i].z-V.z)<4.5)i++; T.splice(0,i); }
    if(!k.wait&&k.d<30&&T.length>2&&clear(V.x,V.z,P.x,P.z)){T.length=0;T.push({x:P.x,z:P.z});} if(T.length>900)T.splice(0,T.length-900);
    // à pied: le policier débarque et court
    if(P.foot&&!run.on&&k.d<20){ Object.assign(run,{on:true,x:V.x+cos(V.h)*1.5,z:V.z-sin(V.h)*1.5,a:V.h,man:{...k.o.man,lk:undefined,hold:undefined,arms:[[-.9,.1,-1.2,.1],[.3,.1,-1.2,-.1]]}}); api.on?.('pied'); } if(!P.foot&&run.on)run.on=false;
    const top=max(VMAX,min(95,P.v*1.12+3)); let rest=0; { let a=V; for(const b of T){rest+=hypot(b.x-a.x,b.z-a.z);a=b;} rest+=hypot(P.x-a.x,P.z-a.z); } const stop=k.wait||run.on||P.foot&&k.d<14||k.d<GAP, want=stop?0:min(top,max(6,P.v)+(rest-GAP)*.9);
    // ralentit dans les tournants
    let q=V,far=0; for(const b of T){far+=hypot(b.x-q.x,b.z-q.z);q=b;if(far>5+V.v*.35)break;} const bend=T.length?abs(wrap(atan2(q.x-V.x,q.z-V.z)-V.h)):0, lim=bend>.22?max(7,24-bend*13):top, goal=min(want,lim); V.v+=max(-(24+V.v*.4)*dt,min((11+max(0,P.v-22)*.5)*dt,goal-V.v)); if(V.v<.05)V.v=0;
    let d=min(V.v*dt,max(0,rest-GAP*.8)); while(d>0&&T.length){ const b=T[0],l=hypot(b.x-V.x,b.z-V.z); if(l<=d){V.x=b.x;V.z=b.z;d-=l;T.shift();}else{V.x+=(b.x-V.x)/l*d;V.z+=(b.z-V.z)/l*d;d=0;} }
    if(V.v>.4&&T.length){ let b=T[0]; for(const c of T){b=c;if(hypot(c.x-V.x,c.z-V.z)>2.6)break;} if(hypot(b.x-V.x,b.z-V.z)>.3)V.h+=wrap(atan2(b.x-V.x,b.z-V.z)-V.h)*(1-exp(-dt*(3+V.v*.35))); } place(dt);
    if(run.on){ const dx=P.x-run.x,dz=P.z-run.z,l=hypot(dx,dz)||1; run.a+=wrap(atan2(dx,dz)-run.a)*(1-exp(-dt*9)); if(l>1.1){run.x+=dx/l*5.1*dt;run.z+=dz/l*5.1*dt;run.ph+=dt*13;} const h=hit(run,.3); if(h){run.x+=h.x;run.z+=h.z;} if(l<1.7)k.cap+=dt*2.2; else k.cap=max(0,k.cap-dt*.3); k.d=l; }
    else k.cap=!k.wait&&k.d<11?k.cap+dt*(P.v<3?.9:k.why==='police'?.5:.24):max(0,k.cap-dt*.3);
    k.far=k.d>LOST?k.far+dt:0; k.run=run.on?(k.run||0)+dt:0; if((siren-=dt)<0){ siren=.62; const v=.05/(1+k.d/22); blip^=1; tone('triangle',blip?620:930,blip?930:620,v,.6); }
    if(k.cap>=1){api.caught?.();} else if(k.why==='police'&&(k.far>1.5||k.run>25)&&T.length>12)releve(P); else if(k.far>3||k.run>40)api.end('seme'); }
  function releve(P){ const k=api.chase,T=k.trail; let i=T.length-1,d=0; while(i>0&&d<48){d+=hypot(T[i].x-T[i-1].x,T[i].z-T[i-1].z);i--;} const a=T[i],b=T[i+1]||P; Object.assign(V,{x:a.x,z:a.z,h:atan2(b.x-a.x,b.z-a.z),v:max(12,P.v)}); T.splice(0,i+1); k.far=k.run=0; run.on=false; place(0); }
  return api; }
