import * as THREE from 'three';
import { Amas } from './leger.js';
import { nightly, NIGHT } from './matter.js';
import { bodyOf } from './bodies.js';
import { materials, paintMat, Soup } from './coach.js';
import { merge } from './parked.js';
import { modelOf } from './cars.js';
import { canvasTex } from './build.js';
/* La circulation. Une vingtaine d'autos roulent autour du joueur, à droite, et suivent le réseau des rues: elles ralentissent aux carrefours,
   font leur arrêt, passent une à la fois, gardent leurs distances, klaxonnent, contournent ce qui bloque et se tassent pour la police.
   Une auto frappée passe à la physique (q.dyn dans physics.js), puis son conducteur repart s'il le peut. */
const {hypot,atan2,sin,cos,min,max,abs,exp,sqrt,PI,floor,random}=Math, wrap=a=>atan2(sin(a),cos(a)), cl=(v,a,b)=>v<a?a:v>b?b:v;
const KINDS=[['flocon',3],['puce',3],['aurore',3],['bucheron',2],['eclair',1],['renard',3],['castor',2],['harfang',2],['beluga',2],['orignal',2],['tonnerre',1],['faucon',1],['cigale',2],['caribou',1],['lynx',1],['carcajou',.4]].filter(([id])=>modelOf(id).id===id);
const PAINT=[0xf1f1ee,0xe4e6e8,0x1c1f25,0x2b2f37,0x8d939b,0xb9bec5,0x6b717a,0x9c1f22,0xc9302a,0x1f3f74,0x2f66a8,0x24503c,0x6b7a52,0xd9a032,0x7a3b22,0xe0672f,0x5a3a6e,0x9fc3d6];
const NEAR=8, R0=8.2, LANE=1.95, MAD=['Hé ! Mon char !','Ben voyons donc !','T’as eu ton permis où ?','Mon pare-chocs neuf !','Regarde où tu vas !'], MOVE=['Tasse-toi !','Avance donc !','J’suis pressé, moi !','Bouge ton char !'], FEET=['Attention !','Le trottoir, c’est à côté !','Traverse au coin !'];

export function makeTraffic(scene,{nodes,edges,posts,walkers,say,tone,calm,small}){
  const N=small?14:24, list=[], sets={}, lock=new Map(), near=[], M=new THREE.Matrix4(), W=new THREE.Matrix4(), T=new THREE.Matrix4(), E=new THREE.Euler(), C=new THREE.Color(); let at=[], seen=0, first=true, queue=KINDS.map(k=>k[0]), rest=0;
  const usable=e=>!e.quiet&&!e.fast&&e.len>26, grow=()=>{ at=nodes.map(()=>[]); for(const e of edges)if(usable(e)){at[e.a].push(e);at[e.b].push(e);} seen=edges.length; };

  /* ---------- carrosseries en instances ---------- */
  let shell=null; const mats=()=>{ if(shell)return shell; const m=materials(),p=paintMat(0xffffff); return shell={paint:p,glass:m.tint,rest:nightly(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.12,envMap:p.envMap,envMapIntensity:.55,side:THREE.DoubleSide})),far:nightly(new THREE.MeshLambertMaterial({side:THREE.DoubleSide})),farRest:nightly(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}))}; };
  const soup=()=>new Amas(), put=(to,g,col,o)=>to.ajoute(g,col,o), geo=a=>a.geometrie();
  // roue simple: pneu, jante et cinq rayons, pour qu'on la voie tourner
  const wheel=w=>{ const o=soup(),t=new Soup(),r=new Soup(),d=new Soup(),h=w.w/2,q=w.r-(w.side||.08),X=new THREE.Matrix4().makeRotationZ(-PI/2),L=(s,p,n=26)=>s.geo(new THREE.LatheGeometry(p.map(([a,b])=>new THREE.Vector2(a,b)),n),false,X); L(t,[[q,-h+.02],[w.r-.02,-h],[w.r,-h+.04],[w.r,h-.04],[w.r-.02,h],[q,h-.015]]); L(d,[[0,h-.10],[q,h-.10]]); L(r,[[q-.025,h-.09],[q-.02,h-.02],[q+.006,h-.012]]); L(r,[[0,h-.03],[q*.2,h-.035],[q*.24,h-.07]],14); for(let k=0;k<5;k++)r.geo(new THREE.BoxGeometry(.03,q*.86,q*.20),false,new THREE.Matrix4().makeRotationX(k/5*2*PI).multiply(new THREE.Matrix4().makeTranslation(h-.045,q*.52,0))); put(o,t.build(),C.setHex(0x17181c)); put(o,d.build(),C.setHex(0x101114)); put(o,r.build(),C.setHex(0xb4bac4)); return geo(o); };
  const build=id=>{ if(sets[id])return sets[id]; const o=bodyOf(id,.65),m=mats(),cm=materials(),pa=soup(),gl=soup(),re=soup(); for(const k in o.body){ const g=o.body[k]; if(k==='paint')put(pa,g,C.setRGB(1,1,1)); else if(/glass|tint/.test(k))put(gl,g,C.setRGB(1,1,1)); else put(re,g,C.copy(k==='roof2'?cm.white.color:cm[k].color)); } if(o.spare&&o.spareGeo)put(re,wheel(o.spare).rotateY(PI/2),null,[o.spare.x,o.spare.y,o.spare.z]); if(o.driver?.gens)put(re,o.driver.gens,null,o.seat);
    const mk=(g,mat,n,cast)=>{ const q=new THREE.InstancedMesh(g,mat,n); q.count=0; q.visible=false; q.frustumCulled=false; q.castShadow=cast; q.receiveShadow=true; q.userData.soft=1; scene.add(q); return q; }, pg=geo(pa); pg.deleteAttribute('color'); const gg=geo(gl); gg.deleteAttribute('color'); const [fp,fr]=merge(id,.14,true), w0=o.wheels[0];
    const s=sets[id]={id,wheels:o.wheels,w0,near:[mk(pg,m.paint,NEAR,true),mk(re.nv?geo(re):pg,m.rest,NEAR,true),mk(gg,m.glass,NEAR,false),mk(wheel(w0),m.rest,NEAR*o.wheels.length*2,true)],far:[mk(fp,m.far,N,true),mk(fr,m.farRest,N,true)],n:0,f:0}; s.near[2].renderOrder=2; for(const q of [s.near[0],s.far[0]])q.setColorAt(0,C.setHex(0xffffff)); return s; };

  /* ---------- le chemin ---------- */
  const start=o=>nodes[o.dir>0?o.e.a:o.e.b], endN=o=>o.dir>0?o.e.b:o.e.a, rad=e=>min(R0,e.len*.3), lane=e=>e.port?2.5:LANE;
  // point à la distance s du début de la rue, off mètres à droite de l'axe
  const on=(e,dir,s,off)=>{ const A=nodes[dir>0?e.a:e.b],x=e.dx*dir,z=e.dz*dir; return [A.x+x*s-z*off,A.z+z*s+x*off]; };
  const pickNext=o=>{ const n=endN(o),l=at[n].filter(e=>e!==o.e); if(!l.length){o.nx=o.e;o.nd=-o.dir;return;} const ux=o.e.dx*o.dir,uz=o.e.dz*o.dir; let sum=0; const w=l.map(e=>{ const d=e.a===n?1:-1,k=ux*e.dx*d+uz*e.dz*d; const v=k>.7?3:k<-.75?.1:1; sum+=v; return [e,d,v]; }); let r=random()*sum; for(const [e,d,v] of w){ r-=v; if(r<=0){o.nx=e;o.nd=d;return;} } [o.nx,o.nd]=w[0]; };
  const bend=o=>{ const e=o.e,f=o.nx,L=e.len-rad(e),a=on(e,o.dir,L,o.off),b=on(f,o.nd,rad(f),lane(f)),ux=e.dx*o.dir,uz=e.dz*o.dir,vx=f.dx*o.nd,vz=f.dz*o.nd,D=hypot(a[0]-b[0],a[1]-b[1]),back=ux*vx+uz*vz<-.8,k=back?max(7,D*1.4):D*.42,pts=[]; let len=0; for(let i=0;i<=16;i++){ const t=i/16,q=1-t,A=q*q*q,B=3*q*q*t,G=3*q*t*t,H=t*t*t,x=A*a[0]+B*(a[0]+ux*k)+G*(b[0]-vx*k)+H*b[0],z=A*a[1]+B*(a[1]+uz*k)+G*(b[1]-vz*k)+H*b[1]; if(i)len+=hypot(x-pts[i-1][0],z-pts[i-1][1]); pts.push([x,z,len]); } o.turn={pts,len,s:0,sharp:1-(ux*vx+uz*vz)}; };
  const where=o=>{ if(o.turn){ const {pts,s}=o.turn; let i=1; while(i<pts.length-1&&pts[i][2]<s)i++; const a=pts[i-1],b=pts[i],t=cl((s-a[2])/((b[2]-a[2])||1),0,1); return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; } return on(o.e,o.dir,o.s,o.off); };
  const mine=(o,n)=>{ const k=lock.get(n); return !k||k===o||k.dead||k.gone||k.dyn; }, free=o=>{ for(const [n,k] of lock)if(k===o)lock.delete(n); };

  /* ---------- apparaître loin des yeux ---------- */
  const spawn=(o,p,eye,far)=>{ free(o); o.dead=true; o.x=o.z=1e6; o.box.x=1e6; const pool=edges.filter(e=>{ if(!usable(e))return false; const A=nodes[e.a],t=cl((p.x-A.x)*e.dx+(p.z-A.z)*e.dz,0,e.len); return hypot(A.x+e.dx*t-p.x,A.z+e.dz*t-p.z)<230; }); if(!pool.length)return;
    for(let k=0;k<14;k++){ const e=pool[floor(random()*pool.length)],dir=random()<.5?1:-1,s=rad(e)+4+random()*max(1,e.len-2*rad(e)-10),[x,z]=on(e,dir,s,lane(e)),d=hypot(x-p.x,z-p.z); if(d>255||d<(far?95:26))continue; if(far&&eye&&d<190&&((x-p.x)*eye.x+(z-p.z)*eye.z)/d>.45)continue; if(list.some(q=>q!==o&&!q.dead&&hypot(q.x-x,q.z-z)<17))continue; if(posts().some(q=>hypot(q.x-x,q.z-z)<9))continue;
      const ready=KINDS.filter(q=>sets[q[0]]); let r=random()*ready.reduce((a,q)=>a+q[1],0),id=ready[0][0]; for(const [q,w] of ready){r-=w;if(r<=0){id=q;break;}} const S=modelOf(id); Object.assign(o,{id,k:0,e,dir,s,off:lane(e),x,z,h:atan2(e.dx*dir,e.dz*dir),v:7,vel:7,turn:null,wait:0,stuck:0,ghost:0,pass:0,hurt:0,wreck:false,fou:false,pris:false,dead:false,gone:false,out:false,stopT:0,done:null,c:random()<.14?S.col:PAINT[floor(random()*PAINT.length)],hw:S.hw,hd:S.hd,spin:random()*6,steer:0,pit:0,cruise:10+random()*4.5,when:0}); pickNext(o); o.box.hw=o.hw;o.box.hd=o.hd; setBox(o); return; } };
  const setBox=o=>{ const b=o.box; b.x=o.x;b.z=o.z;b.c=cos(o.h);b.s=sin(o.h); };
  // après un accident: retrouve la rue la plus proche et le bon sens
  const back=o=>{ let b=null,m=8.5; for(const e of edges){ if(!usable(e))continue; const A=nodes[e.a],t=cl((o.x-A.x)*e.dx+(o.z-A.z)*e.dz,rad(e),e.len-rad(e)),d=hypot(A.x+e.dx*t-o.x,A.z+e.dz*t-o.z); if(d<m){m=d;b=[e,t,A];} } if(!b)return false; const [e,t,A]=b,dir=sin(o.h)*e.dx+cos(o.h)*e.dz>=0?1:-1,ux=e.dx*dir,uz=e.dz*dir,S=nodes[dir>0?e.a:e.b],off=-(o.x-S.x)*uz+(o.z-S.z)*ux; if(abs(wrap(atan2(ux,uz)-o.h))>1.15)return false; free(o); Object.assign(o,{e,dir,s:dir>0?t:e.len-t,off,turn:null,v:0,vel:0,stopT:0,done:null}); const q=on(e,dir,o.s,off); if(hypot(q[0]-o.x,q[1]-o.z)>3)return false; pickNext(o); return true; };

  // ce qui se trouve devant: rend la vitesse permise
  const ahead=(o,q,hw,hd,h,v)=>{ const dx=q.x-o.x,dz=q.z-o.z; if(abs(dx)>42||abs(dz)>42)return 99; const s=sin(o.h),c=cos(o.h),f=dx*s+dz*c; if(f<0||f>34)return 99; const l=dx*c-dz*s,a=wrap(h-o.h),ca=abs(cos(a)),sa=abs(sin(a)); if(abs(l)>o.hw+ca*hw+sa*hd+.22)return 99; const gap=f-o.hd-(ca*hd+sa*hw); if(gap<-1.2&&f<o.hd*.5)return 99; const lead=max(0,v*cos(a)); return gap<1.3?0:sqrt(2*5*(gap-1.3))+lead*.85; };

  const api={ list, near, lights:[], grow, sets,
    // l'auto qu'on peut attraper à pied: arrêtée ou presque
    reach(x,z,r=1.7){ let b=null,m=r; for(const o of near){ if(o.gone||o.dead||o.vel>3.2)continue; const q=o.box,dx=x-o.x,dz=z-o.z,d=hypot(max(0,abs(dx*q.c-dz*q.s)-q.hw),max(0,abs(dx*q.s+dz*q.c)-q.hd)); if(d<m){m=d;b=o;} } return b&&{c:b,d:m}; },
    ouch(o,v){ if(o.when>0)return; o.when=4; o.top=1.9; o.y=0; say(o,MAD[floor(random()*MAD.length)]); beep(o,2); },
    // P: joueur {x,z,h,foot}; auto: {x,z,h,hw,hd,vx,vz}; chase: auto de police en poursuite; eye: direction du regard
    tick(dt,P,auto,others,chase,eye){ if(seen!==edges.length)grow(); if(queue.length&&(rest-=dt)<0){ rest=first?0:.35; build(queue.shift()); if(KINDS.length-queue.length<5)return; }
      if(first){ first=false; for(let i=0;i<N;i++)list.push({i,mobile:true,m:new THREE.Matrix4(),box:{hw:1,hd:2,x:1e6,z:1e6,c:1,s:0},y0:.06,dead:true}); for(const o of list)spawn(o,P,null,false); }
      near.length=0; const walk=walkers().filter(w=>w.x<1e5&&hypot(w.x-P.x,w.z-P.z)<150), cop=posts().filter(q=>!q.off&&!q.c.gone&&hypot(q.x-P.x,q.z-P.z)<280);
      for(const o of list){ if(o.gone){o.out=true;continue;} if(o.out||o.dead){o.out=false;if((o.again=(o.again||0)-dt)<0){o.again=.4+random();spawn(o,P,eye,true);}continue;} const d=hypot(o.x-P.x,o.z-P.z); o.d=d; o.when=max(0,o.when-dt); if(d>290||(o.wreck&&d>120)){spawn(o,P,eye,true);continue;} if(d<60)near.push(o);
        if(o.dyn){ o.hurt=4.5; o.vel=0; o.spin+=dt*3; free(o); setBox(o); continue; }
        if(o.hurt>0){ o.hurt-=dt; if(o.hurt<=0&&!back(o)){o.wreck=true;o.hurt=0;} if(o.hurt>0||o.wreck){ o.v=o.vel=0; pose(o,dt); continue; } } if(o.wreck){pose(o,dt);continue;}
        drive(o,dt,P,auto,others,chase,walk,cop); }
      draw(); } };
  const beep=(o,n=1)=>{ if(calm)return; const v=.045/(1+(o.d||30)/14),f=360+o.i*17%160; for(let i=0;i<n;i++)tone('square',f,f*.99,v,.22,i*.3); };
  function drive(o,dt,P,auto,others,chase,walk,cop){ const e=o.e,n=endN(o),end=e.len-rad(e); let want=o.fou?24:o.cruise*(e.port?1.1:1), goal=lane(e);
    // carrefour: ralentir, faire son arrêt, attendre son tour
    if(!o.turn){ const left=end-o.s, deg=at[n].length, straight=o.nx!==e&&e.dx*o.dir*o.nx.dx*o.nd+e.dz*o.dir*o.nx.dz*o.nd>.8, stop=!o.fou&&deg>2&&!(e.name===o.nx.name&&/Principale|Aéroport/.test(e.name)), vt=o.fou?(o.nx===e?5:straight?20:10):o.nx===e?3:straight?9:5.2; if(left<30){ if(stop&&o.done!==n){ want=min(want,sqrt(2*3.4*max(0,left-.6))+.25); if(left<1.6&&o.v<.7){ o.stopT+=dt; if(o.stopT>.75){o.done=n;o.stopT=0;} else want=0; } } else { want=min(want,sqrt(vt*vt+2*3.4*max(0,left))); if(left<13){ const me=nodes[n],busy=!P.foot&&hypot(auto.x-me.x,auto.z-me.z)<9.5&&hypot(auto.vx,auto.vz)>1.2; if(o.fou||mine(o,n)&&(!busy||lock.get(n)===o))lock.set(n,o); else want=min(want,sqrt(2*3.4*max(0,left-.6))+(left>1?.2:0)); if(lock.get(n)!==o&&left<1)want=0; } } } }
    else want=min(want,o.turn.sharp>1.7?3.2:o.turn.sharp>.25?o.fou?10:5.4:o.fou?20:9.5);
    // auto de police au bord de la rue: on lui laisse de la place, des deux côtés
    if(!o.turn)for(const q of cop){ const A=start(o),ux=e.dx*o.dir,uz=e.dz*o.dir,f=(q.x-A.x)*ux+(q.z-A.z)*uz,l=-(q.x-A.x)*uz+(q.z-A.z)*ux; if(abs(l)<6&&abs(f-o.s)<26)goal=l>0?.42:2.9; }
    if(chase&&!o.fou){ const c=hypot(chase.x-o.x,chase.z-o.z); if(c<48&&!o.turn){ goal=max(goal,3.0); want=min(want,c<30?0:3); } }
    let who=0,lim=99; const see=(q,hw,hd,h,v,k)=>{ const a=ahead(o,q,hw,hd,h,v); if(a<lim){lim=a;who=k;} }; if(o.ghost<=0)for(const q of list)if(q!==o&&!q.dead&&!q.gone)see(q,q.hw,q.hd,q.h,q.dyn?0:q.v,1); o.ghost-=dt;
    see(auto,auto.hw,auto.hd,auto.h,max(0,auto.vx*sin(auto.h)+auto.vz*cos(auto.h)),2); if(P.foot)see(P,.35,.35,0,0,3); for(const f of others)see(f,f.hw,f.hd,f.h,0,2); for(const w of walk)if(w.dodge<.3)see({x:w.px??w.x,z:w.pz??w.z},.3,.3,0,0,4); want=min(want,lim); if(o.pris){goal=3.0;want=0;}
    // bloqué: un coup de klaxon, puis on passe à côté si l'autre voie est libre
    if(lim<.8&&o.v<.6&&!o.pris){ o.stuck+=dt; if((who===2||who===3)&&o.stuck>2.2&&o.when<=0){ o.when=6+random()*3; o.top=1.9; if(random()<.7||who===3)say(o,(who===3?FEET:MOVE)[floor(random()*(who===3?FEET:MOVE).length)]); beep(o,who===3?1:2); } if(who===1&&o.stuck>7){o.ghost=3.5;o.stuck=0;} if(o.stuck>5&&!o.turn&&(who===2||who===3)&&!list.some(q=>q!==o&&!q.dead&&q.e===e&&q.dir!==o.dir&&abs(e.len-q.s-o.s-14)<26)){ o.pass=20; o.stuck=0; } } else o.stuck=max(0,o.stuck-dt*2);
    if(o.pass>0){ goal=-1.75; o.pass-=o.v*dt; if(!o.turn&&end-o.s<16)o.pass=0; want=min(max(want,2.2),5); if(lim<.8&&abs(o.off-goal)>.5)want=1.6; if(who===2&&lim<.4&&abs(o.off-goal)<.6)want=0; }
    const a0=o.v; o.v+=cl(want-o.v,-(lim<1?16:o.pris?9:7.5)*dt,(o.fou?7:3.1)*dt); if(o.v<.03&&want<.05)o.v=0; o.vel=o.v; if(!o.turn)o.off+=cl(goal-o.off,-1,1)*min(1,dt*2.2)*min(1,o.v*.35);
    let go=o.v*dt; if(o.turn){ o.turn.s+=go; if(o.turn.s>=o.turn.len){ const s=o.turn.s-o.turn.len; o.turn=null; o.e=o.nx; o.dir=o.nd; o.s=rad(o.e)+s; o.off=lane(o.e); o.done=null; pickNext(o); } } else { o.s+=go; if(o.s>=end){ if(lock.get(n)!==o&&!mine(o,n)){o.s=end;o.v=0;} else { lock.set(n,o); const s=o.s-end; bend(o); o.turn.s=s; } } } if(!o.turn&&o.s>rad(o.e)+4)for(const [k,q] of lock)if(q===o&&k!==endN(o))lock.delete(k);
    const [x,z]=where(o),dx=x-o.x,dz=z-o.z,l=hypot(dx,dz); if(l>.002){ const w=wrap(atan2(dx,dz)-o.h),q=w*(1-exp(-dt*(3+o.v*1.1))); o.h+=q; o.steer+=(cl(w*2.2,-.5,.5)-o.steer)*min(1,dt*8); } else o.steer*=exp(-dt*3); o.x=x; o.z=z; o.pit+=((o.v-a0)/max(dt,.004)*-.004-o.pit)*min(1,dt*6); o.spin+=go/(sets[o.id]?.w0.r||.35); pose(o,dt); }
  const pose=(o,dt)=>{ o.m.makeRotationFromEuler(E.set(cl(o.pit||0,-.04,.05),o.h,cl(-(o.steer||0)*o.v*.006,-.04,.04),'YXZ')).setPosition(o.x,.06,o.z); setBox(o); };
  const Q=new THREE.Matrix4(); function draw(){ for(const id in sets)sets[id].n=sets[id].f=0; api.lights.length=0; for(const o of list){ if(o.dead||o.gone||o.out)continue; const s=sets[o.id]; if(!s)continue; if(o.d<240)api.lights.push(o); if(o.d<(small?42:62)&&s.n<NEAR){ const i=s.n++; for(let k=0;k<3;k++)s.near[k].setMatrixAt(i,o.m); s.near[0].setColorAt(i,C.setHex(o.c)); let j=i*s.wheels.length*2; for(const w of s.wheels)for(const k of [1,-1]){ W.makeTranslation(k*w.x,w.y,w.z); if(w.z>0)W.multiply(T.makeRotationY(o.steer||0)); W.multiply(T.makeRotationX(o.spin||0)); if(k<0)W.multiply(T.makeRotationY(PI)); if(w.r!==s.w0.r)W.multiply(T.makeScale(1,w.r/s.w0.r,w.r/s.w0.r)); s.near[3].setMatrixAt(j++,Q.multiplyMatrices(o.m,W)); } } else { const i=s.f++; s.far[0].setMatrixAt(i,o.m); s.far[1].setMatrixAt(i,o.m); s.far[0].setColorAt(i,C.setHex(o.c)); } }
    for(const id in sets){ const s=sets[id]; s.near.forEach((m,k)=>{m.count=k===3?s.n*s.wheels.length*2:s.n;m.visible=s.n>0;if(s.n)m.instanceMatrix.needsUpdate=true;}); s.far.forEach(m=>{m.count=s.f;m.visible=s.f>0;if(s.f)m.instanceMatrix.needsUpdate=true;}); if(s.n)s.near[0].instanceColor.needsUpdate=true; if(s.f)s.far[0].instanceColor.needsUpdate=true; } }
  return api; }
