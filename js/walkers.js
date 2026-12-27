import * as THREE from 'three';
import { Builder, G, rng, canvasTex } from './build.js';
import { MAT, townMat } from './matter.js';
/* Les passants marchent au bord des rues, autour du joueur seulement. Une boule de neige les fait réagir, et ils répliquent.
   Les boules de neige volent en cloche et éclatent sur ce qu'elles touchent. */
const COUNT=30, COATS=[0xd92f27,0x0b4ea2,0xf2c84b,0x3f7f6a,0x8c2459,0xe07a3f,0x5a4a8a,0xf1ede4,0x2f6f8f,0x7a3b32], HATS=[0xffffff,0xf2c84b,0xd92f27,0x7fc4e8,0x14264a,0x3f7f6a,0xe8a0b4], SKIN=[0xe8b796,0xc98f6b,0x8d5a3c,0xf0c9ab];
const KID=['Ha ha ha !','Encore !','Raté… ah non !','Bataille !','Moi aussi j’en veux !'];
const HIT=['Hé !','Ayoye !','Bien visé !','Ha ha ha !','Ma tuque !','C’est la guerre !'], BACK=['Attrape ça !','À mon tour !','Tiens, toi !'], MISS=['Manqué !','Trop court !','Essaie encore !'], HI=['Bonjour !','Allô !','Belle journée !','Fait frette, hein ?'];

/* Petite foule dessinée en instances. draw(liste): {px,pz,y,a,sw,up,tilt,sit,scale,coat,hat,skin} */
export function people(scene,COUNT){
  const mat=townMat({id:MAT.cloth}), geo=f=>{const b=new Builder();f(b);return b.mesh(mat).geometry;}, W=0xffffff;
  // pièces tournées: profil [rayon, hauteur], aplati en profondeur
  const turn=(p,n=14,k=1)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n).scale(1,1,k).toNonIndexed(), puffy=[[.02,.74],[.235,.74],[.265,.80],[.262,.90],[.285,.93],[.268,1.02],[.285,1.06],[.262,1.15],[.285,1.19],[.262,1.29],[.272,1.33],[.225,1.42],[.13,1.485],[.02,1.49]], limb=(r0,r1,l)=>turn([[.01,.03],[r0*.8,.02],[r0,-.05],[(r0+r1)/2,-l/2],[r1,-l+.04],[r1*.8,-l],[.01,-l-.01]],10);
  const TORSO=turn(puffy,16,.70),SCARF=new THREE.TorusGeometry(.125,.058,8,14).rotateX(Math.PI/2).scale(1,1.15,1).toNonIndexed(),TUQUE=turn([[.163,1.775],[.186,1.785],[.188,1.835],[.170,1.85],[.166,1.90],[.13,1.97],[.05,2.015],[.01,2.02]],14),LEG=limb(.115,.082,.72),ARM=limb(.088,.066,.52),BOOT=new THREE.CapsuleGeometry(.075,.15,4,8).rotateX(Math.PI/2).toNonIndexed();
  const inst=(g,n=COUNT)=>{const m=new THREE.InstancedMesh(g,mat,n);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.setColorAt(0,new THREE.Color());scene.add(m);return m;};
  const parts={ coat:inst(geo(b=>b.add(TORSO,0,0,0,1,1,1,W).box(0,1.1,.187,.022,.62,.02,0x9a9a9a).add(G.sphere,0,1.42,-.10,.34,.17,.17,0xe0e0e0))), hat:inst(geo(b=>b.add(TUQUE,0,0,0,1,1,1,W).add(G.sphere,0,2.045,0,.105,.10,.105,0xf4f4f4).add(SCARF,0,1.50,0,1,1,.95,W).box(.09,1.33,.185,.095,.30,.035,W,0,-.08))),
    skin:inst(geo(b=>b.as(MAT.vinyl).as(MAT.paint).add(G.sphere,0,1.715,0,.29,.345,.32,W).add(G.sphere,0,1.70,.162,.05,.065,.06,W).add(G.sphere,-.142,1.71,0,.04,.08,.06,W).add(G.sphere,.142,1.71,0,.04,.08,.06,W))), eyes:inst(geo(b=>{b.as(MAT.paint);for(const x of [-.058,.058])b.add(G.sphere,x,1.74,.142,.026,.03,.02,0x23262f).box(x,1.778,.146,.05,.010,.014,0x4a3a2c);b.box(0,1.632,.143,.065,.012,.014,0x8a4a40);})),
    leg:inst(geo(b=>b.add(LEG,0,0,0,1,1,1,0x2c3446).as(MAT.rubber).add(BOOT,0,-.75,.045,1.05,1,1,0x1c1d21).add(G.pipe,0,-.67,0,.19,.16,.19,0x24262b)),COUNT*2), arm:inst(geo(b=>b.add(ARM,0,0,0,1,1,1,W).add(G.sphere,0,-.585,0,.125,.16,.135,0x3a3a3f)),COUNT*2) };
  const M=new THREE.Matrix4(),B=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),P=new THREE.Vector3(),S=new THREE.Vector3(1,1,1),ONE=new THREE.Vector3(1,1,1),C=new THREE.Color();
  return { parts, draw(list,each){ let n=0; for(const o of list){ if(n>=COUNT)break; B.compose(P.set(o.px,o.y,o.pz),Q.setFromEuler(E.set(o.tilt||0,o.a,0)),S.setScalar(o.scale||1));
        for(const k of ['coat','hat','skin','eyes'])parts[k].setMatrixAt(n,B); parts.coat.setColorAt(n,C.setHex(o.coat)); parts.hat.setColorAt(n,C.setHex(o.hat)); parts.skin.setColorAt(n,C.setHex(o.skin)); parts.eyes.setColorAt(n,C.setHex(0xffffff));
        for(const [j,e] of [[0,-1],[1,1]]){ parts.leg.setMatrixAt(n*2+j,M.compose(P.set(e*.13,.82,0),Q.setFromEuler(E.set(o.sit?-1.35:e*o.sw,0,0)),ONE).premultiply(B)); parts.leg.setColorAt(n*2+j,C.setHex(0xffffff)); parts.arm.setMatrixAt(n*2+j,M.compose(P.set(-e*.325,1.42,0),Q.setFromEuler(E.set((j||o.both?o.up||0:0)-e*o.sw*.8,0,-e*.1)),ONE).premultiply(B)); parts.arm.setColorAt(n*2+j,C.setHex(o.coat)); }
        each?.(o,B); n++; }
      for(const k in parts){const m=parts[k],c=k==='leg'||k==='arm'?n*2:n;m.count=c;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;} } }; }

export function makeWalkers(scene,{nodes,edges,burst}){
  const R=rng(606), pick=a=>a[Math.floor(R()*a.length)], at=nodes.map(()=>[]); edges.forEach(e=>{at[e.a].push(e);at[e.b].push(e);});
  const crowd=people(scene,COUNT);
  const white=new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x566080}), balls=new THREE.InstancedMesh(G.ball,white,24); balls.frustumCulled=false; balls.castShadow=true; balls.count=0; scene.add(balls); const splat=new THREE.InstancedMesh(G.ball,white,COUNT); splat.frustumCulled=false; splat.count=0; scene.add(splat);
  const spot=(e,side,end)=>{ const A=nodes[e.a],t=end?e.len-9:9; const w=e.walk||4.75;return {x:A.x+e.dx*t-e.dz*side*w,z:A.z+e.dz*t+e.dx*side*w}; };
  const L=Array.from({length:COUNT},(_,i)=>({i,x:1e6,z:1e6,a:0,ph:R()*6,v:1.1+R()*.5,coat:pick(COATS),hat:pick(HATS),skin:pick(SKIN),dodge:0,mood:0,snow:0,shy:0,wait:0,throwIn:0,left:0,lift:0,greet:0}));
  // avance vers le prochain coin de rue, puis en choisit un autre
  const aim=o=>{ const p=spot(o.e,o.side,o.dir>0); o.tx=p.x; o.tz=p.z; };
  const next=o=>{ if(o.cross){o.cross=false;aim(o);return;} const n=o.dir>0?o.e.b:o.e.a,l=at[n],e=l.length>1?pick(l.filter(e=>e!==o.e)):o.e; o.dir=e.a===n?1:-1; o.e=e; o.side=R()<.5?1:-1; const p=spot(e,o.side,o.dir<0); o.tx=p.x; o.tz=p.z; o.cross=true; };
  const place=(o,x,z,near)=>{ for(let k=0;k<30;k++){ const e=edges[Math.floor(R()*edges.length)],A=nodes[e.a],t=12+R()*Math.max(1,e.len-24),side=R()<.5?1:-1,px=A.x+e.dx*t-e.dz*side*4.75,pz=A.z+e.dz*t+e.dx*side*4.75,d=Math.hypot(px-x,pz-z); if(d>150||d<(near?14:85))continue; Object.assign(o,{x:px,z:pz,e,side,dir:R()<.5?1:-1,cross:false,mood:0,snow:0,left:0,throwIn:0,dodge:0}); aim(o); o.a=Math.atan2(o.tx-px,o.tz-pz); return; } o.x=o.z=1e6; };
  const labels={}, label=t=>labels[t]??=new THREE.SpriteMaterial({map:canvasTex(384,112,(g,w)=>{g.font='800 50px Overpass,Arial';const l=Math.min(w-16,g.measureText(t).width+56),x=(w-l)/2;g.fillStyle='#fff';g.beginPath();g.roundRect(x,6,l,76,30);g.fill();g.beginPath();g.moveTo(w/2-16,80);g.lineTo(w/2,108);g.lineTo(w/2+16,80);g.fill();g.fillStyle='#14264a';g.textAlign='center';g.fillText(t,w/2,62,l-36);}),transparent:true,depthWrite:false,fog:false,toneMapped:false});
  const talk=Array.from({length:6},()=>{const s=new THREE.Sprite(label('Hé !'));s.visible=false;s.center.set(.5,0);s.renderOrder=4;scene.add(s);return {s,o:null,t:0};}); const say=(o,t)=>{ const b=talk.find(b=>b.o===o)||talk.reduce((a,b)=>a.t<b.t?a:b); b.o=o;b.t=2.3;b.s.material=label(t); };
  const air=[], M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(1,1,1); let filled=false, was=null;
  const api={ L,air,say,on:null,extra:null,solid:null,
    throwFrom(x,y,z,vx,vy,vz,by=null){ if(air.length<24)air.push({x,y,z,vx,vy,vz,by,t:0}); },
    reset(){ filled=false; },
    // at: joueur {x,z,foot}, car: auto {x,z,vx,vz}, others: autres personnes qu'on peut toucher [{x,z,o}]
    tick(dt,p,car){ if(!filled||was&&Math.hypot(p.x-was.x,p.z-was.z)>120){for(const o of L)place(o,p.x,p.z,true);filled=true;} was={x:p.x,z:p.z}; const speed=Math.hypot(car.vx,car.vz);
      for(const o of L){ const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz); if(d>185){place(o,p.x,p.z);continue;}
        const cx=o.x-car.x,cz=o.z-car.z,cd=Math.hypot(cx,cz),coming=speed>1.5&&cd<17&&(cx*car.vx+cz*car.vz)/speed>-2.5&&Math.abs(cx*car.vz-cz*car.vx)/speed<3.4; o.dodge+=((coming?1:0)-o.dodge)*Math.min(1,dt*7); // on saute dans le banc de neige quand une auto arrive
        const facing=d<2&&p.foot&&dx*Math.sin(o.a)+dz*Math.cos(o.a)>-.3; let want=Math.atan2(o.tx-o.x,o.tz-o.z),go=!facing; o.snow=Math.max(0,o.snow-dt*.05); o.lift=Math.max(0,o.lift-dt*2.2); o.greet-=dt;
        if(facing&&o.greet<0&&!o.mood){o.greet=25;say(o,pick(HI));}
        if(o.mood>0){ o.mood-=dt; go=false; want=Math.atan2(dx,dz); if(o.left>0&&(o.throwIn-=dt)<0){ if(p.foot&&d<24&&!p.hidden){ o.left--; o.throwIn=1.1+R()*.8; o.lift=1; const T=Math.max(.25,d/15),y0=1.65,e=.35+d*.035; api.throwFrom(o.x+Math.sin(o.a)*.5,y0,o.z+Math.cos(o.a)*.5,dx/T+(R()-.5)*e*2,(1.35-y0)/T+4.9*T,dz/T+(R()-.5)*e*2,o); if(R()<.6)say(o,pick(BACK)); } else {o.left=0;o.mood=Math.min(o.mood,.4);} } }
        o.a+=Math.atan2(Math.sin(want-o.a),Math.cos(want-o.a))*Math.min(1,dt*7);
        if(go){ const v=o.v*(o.dodge>.3?2.4:1); o.x+=Math.sin(want)*v*dt; o.z+=Math.cos(want)*v*dt; o.ph+=dt*v*4.5; if(Math.hypot(o.tx-o.x,o.tz-o.z)<.6)next(o); } o.go=go; }
      // boules en vol
      for(let i=air.length;i--;){ const b=air[i]; b.t+=dt; const n=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy,b.vz)*dt/.25)),h=dt/n; let end=false; for(let q=0;q<n&&!end;q++){ b.vy-=9.8*h; b.x+=b.vx*h; b.y+=b.vy*h; b.z+=b.vz*h;
          if(b.y<.12||b.t>5){end=true;burst(b.x,.2,b.z,10,2.2);if(!b.by){const o=L.find(o=>{const d=Math.hypot(o.x-b.x,o.z-b.z);return d<3.2;});if(o&&!o.mood)say(o,pick(MISS));}}
          else if(b.by){ if(p.foot&&!p.hidden&&Math.hypot(b.x-p.x,b.z-p.z)<.42&&b.y<2){end=true;burst(b.x,b.y,b.z,8,1.6);api.on?.('ouch',b.by);} }
          else { const o=L.find(o=>Math.hypot((o.px??o.x)-b.x,(o.pz??o.z)-b.z)<.44&&b.y<2.08), x=!o&&api.extra?.().find(o=>Math.hypot(o.x-b.x,o.z-b.z)<.46&&b.y<(o.y||0)+(o.top||2.08)&&b.y>(o.y||0));
            if(o){end=true;burst(b.x,b.y,b.z,16,2.4);o.snow=1;o.sy=Math.min(1.75,Math.max(.95,b.y));o.mood=5.5;o.left=1+Math.floor(R()*2);o.throwIn=1+R()*.6;say(o,pick(HIT));api.on?.('hit',o);} else if(x){end=true;burst(b.x,b.y,b.z,16,2.4);say(x,pick(x.kid?KID:HIT));api.on?.('hit',x);} }
          if(!end&&b.y<6.5&&api.solid?.(b)){end=true;burst(b.x,b.y,b.z,12,1.8);} }
        if(end)air.splice(i,1); }
      air.forEach((b,i)=>balls.setMatrixAt(i,M.compose(P.set(b.x,b.y,b.z),Q.identity(),S.setScalar(.2)))); balls.count=air.length; balls.instanceMatrix.needsUpdate=true; S.setScalar(1);
      let ns=0; const seen=[]; for(const o of L){ if(o.x>1e5)continue; const sh=o.dodge*2.1; o.px=o.x-o.e.dz*o.side*sh; o.pz=o.z+o.e.dx*o.side*sh; o.y=.1+Math.sin(o.dodge*Math.PI)*.35+o.dodge*.45; o.sw=o.go?Math.sin(o.ph)*.55:0; o.tilt=o.mood>5?-.18:0; o.up=o.lift>0?-2.9*Math.sin(Math.min(1,o.lift)*Math.PI*.5):0; seen.push(o); }
      crowd.draw(seen,(o,B)=>{ if(o.snow>.05)splat.setMatrixAt(ns++,M.compose(P.set(.05,o.sy||1.2,.17),Q.identity(),new THREE.Vector3(.34*o.snow,.32*o.snow,.1)).premultiply(B)); }); splat.count=ns; splat.instanceMatrix.needsUpdate=true;
      for(const b of talk){ b.t-=dt; b.s.visible=b.t>0; if(b.t>0){ const o=b.o,d=Math.hypot(o.x-p.x,o.z-p.z),k=Math.max(1.5,d*.15); b.s.position.set(o.px??o.x,(o.y||0)+(o.top||2.1)+.1,o.pz??o.z); b.s.scale.set(k,k*112/384,1); b.s.material.opacity=1; } } } };
  return api; }
