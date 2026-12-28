import * as THREE from 'three';
import { lire, ecrire } from './leger.js';
import { G } from './build.js';
/* La physique du village. Trois sortes d'objets:
   - les autos, dans le plan: masse, inertie, chocs qui font pivoter;
   - les objets de la rue (poteaux, panneaux, bacs, clôtures, bornes): fixes tant que le choc est trop faible pour les casser, puis corps rigides en 3D;
   - les éclats, l'eau et la neige: de simples points qui tombent.
   Unités réelles: mètres, secondes, kilos, joules. */
export const MASS={flocon:1800,puce:950,bucheron:2400,aurore:1950,charrue:9200,eclair:1480,blizzard:1450,comete:1350,cigale:820,castor:1650,beluga:1950,orignal:1750,renard:1280,lynx:1020,caribou:3100,tonnerre:1750,harfang:2500,faucon:1420,carcajou:1480,epervier:1050};
// masse (kg), énergie à dépenser pour casser l'attache (J), couleur des éclats
const KIND={pole:[420,150e3,0x6f5a45],lampe:[90,24e3,0x4d5566],borne:[110,26e3,0xa8231d],arret:[26,5e3,0x8d9399],nom:[24,5e3,0x8b93a3],annonce:[18,1500,0xffffff],cloture:[34,2400,0x8a7c6c],bac:[16,0,0x2b2f2c]}, GR=9.81, UP=new THREE.Vector3(0,1,0);
// un objet qui peut casser: position au sol, angle, demi-largeurs, hauteur; pts: points de contact dans son repère, à partir du sol
export const thing=(type,x,z,ry,hx,h,hz,pts)=>({type,x,z,ry,hx,hz,hh:h/2,cy:h/2,pts,parts:[],spans:[]});
export const spinOf=(id,hw,hd)=>{const m=MASS[id]||1600;return {im:1/m,ii:3/(m*(hw*hw+hd*hd))};};
// lie un obstacle du village à l'objet qui peut casser
export const hold=(c,o)=>{c.prop=o;o.c=c;return o;};
const lim=(v,a,b)=>v<a?a:v>b?b:v;

export function makePhysics(scene,{snowAt,hit,push,calm,on}){
  const V=()=>new THREE.Vector3(),A=V(),B=V(),T=V(),U=V(),N=V(),RR=V(),P=V(),Qi=new THREE.Quaternion(),Qd=new THREE.Quaternion(),M=new THREE.Matrix4(),E=new THREE.Euler(),ONE=new THREE.Vector3(1,1,1),bodies=[],cars=[],shakes=[],broken=[],jets=[],bits=[];
  const floor=(x,z)=>.06+Math.max(0,snowAt(x,z)*.8-.02);

  /* ---------- sortir un objet du décor, et l'y remettre ---------- */
  // n sommets dépliés: par la suite d'index I, ou d'affilée à partir de v0
  const extrait=(src,v0,n,I)=>{ let lo=v0,hi=v0+n-1; if(I){lo=1e9;hi=0;for(const i of I){if(i<lo)lo=i;if(i>hi)hi=i;}} const g=new THREE.BufferGeometry(); for(const k in src.attributes){ const a=src.attributes[k],s=a.itemSize,q=lire(a,lo*s,(hi-lo+1)*s),out=I?new q.constructor(n*s):q; if(I)for(let i=0;i<n;i++)for(let j=0;j<s;j++)out[i*s+j]=q[(I[i]-lo)*s+j]; g.setAttribute(k,new THREE.BufferAttribute(out,s,a.normalized)); } return g; };
  const lift=o=>{ const g=new THREE.Group(),c=Math.cos(o.ry),s=Math.sin(o.ry); g.position.set(o.x,o.cy,o.z); g.quaternion.setFromAxisAngle(UP,o.ry); o.rest=new THREE.Matrix4().compose(g.position,g.quaternion,ONE).invert(); o.back=[];
    const local=(geo,src0,v0,n,I)=>{ const src=extrait(src0,v0,n,I); v0=0; const p=new Float32Array(n*3),nn=new Float32Array(n*3),sp=src.attributes.position,sn=src.attributes.normal; for(let i=0;i<n;i++){ const x=sp.getX(v0+i)-o.x,y=sp.getY(v0+i)-o.cy,z=sp.getZ(v0+i)-o.z,a=sn.getX(v0+i),b=sn.getY(v0+i),d=sn.getZ(v0+i); p[i*3]=x*c-z*s;p[i*3+1]=y;p[i*3+2]=x*s+z*c; nn[i*3]=a*c-d*s;nn[i*3+1]=b;nn[i*3+2]=a*s+d*c; } geo.setAttribute('position',new THREE.BufferAttribute(p,3)); geo.setAttribute('normal',new THREE.BufferAttribute(nn,3)); for(const k in src.attributes)if(k!=='position'&&k!=='normal'){const a=src.attributes[k];geo.setAttribute(k,new THREE.BufferAttribute(a.array.slice(v0*a.itemSize,(v0+n)*a.itemSize),a.itemSize,a.normalized));} };
    // dans la tuile, les triangles sont écrasés en un point
    const hide=(mesh,v0,n)=>{ const a=mesh.geometry.attributes.position,k=a.array.slice(v0*3,(v0+n)*3); for(let i=0;i<n;i++)a.array.set(k.subarray(0,3),(v0+i)*3); a.addUpdateRange(v0*3,n*3); a.needsUpdate=true; o.back.push(()=>{a.array.set(k,v0*3);a.addUpdateRange(v0*3,n*3);a.needsUpdate=true;}); };
    const put=(geo,mat,cast)=>{ const m=new THREE.Mesh(geo,mat); m.castShadow=cast; m.receiveShadow=true; g.add(m); return m; };
    for(const [mesh,i0,n] of o.parts){ const geo=new THREE.BufferGeometry(),ix=mesh.geometry.index,I=lire(ix,i0,n); local(geo,mesh.geometry,0,n,I); ecrire(ix,i0,I.slice().fill(I[0])); o.back.push(()=>ecrire(ix,i0,I)); put(geo,mesh.material,mesh.castShadow); }
    if(o.quad){ const [mesh,v0,n]=o.quad,geo=new THREE.BufferGeometry(); local(geo,mesh.geometry,v0,n); hide(mesh,v0,n); const ix=[]; for(let q=0;q<n;q+=4)ix.push(q,q+1,q+2,q,q+2,q+3); geo.setIndex(ix); put(geo,mesh.material,false); }
    for(const [mesh,i] of o.inst||[]){ const m=new THREE.Mesh(mesh.geometry,mesh.material),k=new THREE.Matrix4(); mesh.getMatrixAt(i,k); M.copy(o.rest).multiply(k).decompose(m.position,m.quaternion,m.scale); m.castShadow=true; m.receiveShadow=true; m.userData.shared=1; g.add(m); mesh.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0)); mesh.instanceMatrix.needsUpdate=true; o.back.push(()=>{mesh.setMatrixAt(i,k);mesh.instanceMatrix.needsUpdate=true;}); }
    for(const p of o.plates||[]){ const par=p.parent,pos=p.position.clone(),q=p.quaternion.clone(); p.visible=true; M.copy(o.rest).multiply(p.matrixWorld).decompose(p.position,p.quaternion,p.scale); p.userData.shared=1; g.add(p); o.back.push(()=>{par.add(p);p.position.copy(pos);p.quaternion.copy(q);}); }
    scene.add(g); o.g=g; return g; };
  const lower=o=>{ for(const m of [...o.g.children])if(!m.userData.shared)m.geometry.dispose(); for(const f of o.back)f(); scene.remove(o.g); o.g=null; pull(o,null); };
  // les fils suivent le haut du poteau: longueur constante, donc plus de mou si les bouts se rapprochent
  const pull=(o,rel)=>{ for(const s of o.spans){ const end=(p,q)=>{A.set(...p);if(rel)A.applyMatrix4(rel);return [A.x,A.y,A.z];}; if(s.A===o)s.a1=end(s.a); if(s.B===o)s.b1=end(s.b); const a=s.a1||s.a,b=s.b1||s.b,D0=Math.hypot(...s.a.map((v,i)=>v-s.b[i])),L=D0+8/3*s.sag*s.sag/D0,D=Math.hypot(...a.map((v,i)=>v-b[i])),sag=D<L?Math.min(L/2,Math.sqrt(.375*Math.max(D,.4*L)*(L-D))):0,at=s.geo.attributes.position,f=(t,k)=>{at.array[k]=a[0]+(b[0]-a[0])*t;at.array[k+1]=Math.max(.12,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t));at.array[k+2]=a[2]+(b[2]-a[2])*t;}; for(let i=0;i<s.n;i++){f(i/s.n,s.i+i*6);f((i+1)/s.n,s.i+i*6+3);} at.addUpdateRange(s.i,s.n*6); at.needsUpdate=true; } };

  /* ---------- corps rigides ---------- */
  const impulse=(b,r,jx,jy,jz)=>{ b.v.x+=jx/b.m;b.v.y+=jy/b.m;b.v.z+=jz/b.m; T.set(r.y*jz-r.z*jy,r.z*jx-r.x*jz,r.x*jy-r.y*jx).applyQuaternion(Qi.copy(b.q).conjugate()); T.set(T.x/b.I.x,T.y/b.I.y,T.z/b.I.z).applyQuaternion(b.q); b.w.add(T); };
  const soft=(b,r,n)=>{ T.crossVectors(r,n).applyQuaternion(Qi.copy(b.q).conjugate()); T.set(T.x/b.I.x,T.y/b.I.y,T.z/b.I.z).applyQuaternion(b.q); return 1/b.m+U.crossVectors(T,r).dot(n); };
  const velAt=(b,r,out)=>out.crossVectors(b.w,r).add(b.v);
  // casse l'attache et rend le corps libre
  const free=o=>{ const [m]=KIND[o.type]; lift(o); if(o.c)o.c.off=true; const e=v=>Math.max(.22,v),pts=(o.pts||[-1,1].flatMap(x=>[-1,1].flatMap(z=>[0,1].map(y=>[x*o.hx,y*o.hh*2,z*o.hz])))).map(p=>new THREE.Vector3(p[0],p[1]-o.cy,p[2])), rod=[]; for(let y=.25;y<o.hh*2;y+=.9)for(const z of o.hz>.6?[-.8,0,.8]:[0])rod.push(new THREE.Vector3(0,y-o.cy,z*o.hz));
    const b={o,m,g:o.g,p:o.g.position,q:o.g.quaternion,v:V(),w:V(),pts,all:[...pts,...rod],I:{x:m/3*(e(o.hh)**2+e(o.hz)**2),y:m/3*(e(o.hx)**2+e(o.hz)**2),z:m/3*(e(o.hh)**2+e(o.hx)**2)},t:0,still:0,size:Math.hypot(o.hx,o.hh,o.hz),ties:[]};
    if(o.type==='pole'){ const seen=new Map(); for(const s of o.spans){ const other=s.A===o?s.B:s.A,e=s.A===o?s.b:s.a,k=other||e.join(); if(seen.has(k))continue; seen.set(k,1); const mine=s.A===o?s.a:s.b; b.ties.push({r:new THREE.Vector3(...mine).applyMatrix4(o.rest),other,e,L:Math.hypot(...mine.map((v,i)=>v-e[i]))*1.015}); } }
    bodies.push(b); o.b=b; broken.push(o); return b; };
  const solve=(b,h)=>{ b.v.y-=GR*h; b.v.multiplyScalar(1-.12*h); b.w.multiplyScalar(1-.7*h);
    for(const t of b.ties){ RR.copy(t.r).applyQuaternion(b.q); const e=t.e,dx=e[0]-b.p.x-RR.x,dy=e[1]-b.p.y-RR.y,dz=e[2]-b.p.z-RR.z,d=Math.hypot(dx,dy,dz)||1; if(d<t.L)continue; velAt(b,RR,B); const v=(B.x*dx+B.y*dy+B.z*dz)/d,j=Math.max(0,Math.min(2600,(d-t.L)*900)-v*160)*h; impulse(b,RR,dx/d*j,dy/d*j,dz/d*j); }
    b.on=0; for(const q of b.pts){ RR.copy(q).applyQuaternion(b.q); const x=b.p.x+RR.x,z=b.p.z+RR.z,y=b.p.y+RR.y,dep=floor(x,z)-y; if(dep<0)continue; b.on++; velAt(b,RR,B); const vn=B.y,k=soft(b,RR,UP),want=(vn<-1.2?-vn*.26:0)+Math.min(1.6,Math.max(0,dep-.01)*7); if(vn>=want)continue; const j=(want-vn)/k; if(vn<-3.2&&b.hush<=0){on('drop',{o:b.o,v:-vn,x,y,z});b.hush=.18;} impulse(b,RR,0,j,0); velAt(b,RR,B); const l=Math.hypot(B.x,B.z); if(l>1e-4){ N.set(-B.x/l,0,-B.z/l); const f=Math.min(l/soft(b,RR,N),j*.55); impulse(b,RR,N.x*f,0,N.z*f); } }
    if(b.on){ const slow=b.v.lengthSq()+b.w.lengthSq()<1.2,k=Math.exp(-h*(slow?7:.5)); b.v.multiplyScalar(k); b.w.multiplyScalar(k); } // au sol, le frottement finit par tout arrêter
    const s=b.w.length(); if(s>16)b.w.multiplyScalar(16/s); b.p.addScaledVector(b.v,h); Qd.set(b.w.x*h/2,b.w.y*h/2,b.w.z*h/2,0).multiply(b.q); b.q.set(b.q.x+Qd.x,b.q.y+Qd.y,b.q.z+Qd.z,b.q.w+Qd.w).normalize(); };
  // contre les murs, les arbres et les autos arrêtées
  const walls=b=>{ const r=.16; for(const q of b.size>2.5?[b.all[0],b.all[b.all.length-1],null]:[null]){ q?RR.copy(q).applyQuaternion(b.q):RR.set(0,0,0); if(b.p.y+RR.y>2.6)continue; const h=hit({x:b.p.x+RR.x,z:b.p.z+RR.z},r); if(!h)continue; const d=Math.hypot(h.x,h.z); if(d<1e-5)continue; const nx=h.x/d,nz=h.z/d; b.p.x+=h.x*.6;b.p.z+=h.z*.6; velAt(b,RR,B); const vn=B.x*nx+B.z*nz; if(vn<0){ N.set(nx,0,nz); const j=-vn*1.3/soft(b,RR,N); impulse(b,RR,nx*j,0,nz*j); } } };
  // contre une auto qui bouge: poussé devant, sur les côtés ou par-dessus le toit
  const ram=(b,C)=>{ if(Math.hypot(b.p.x-C.x,b.p.z-C.z)>b.size+C.hd+.4)return; const c=Math.cos(C.h),s=Math.sin(C.h); for(const q of b.all){ RR.copy(q).applyQuaternion(b.q); const x=b.p.x+RR.x-C.x,y=b.p.y+RR.y,z=b.p.z+RR.z-C.z,lx=x*c-z*s,lz=x*s+z*c,top=Math.abs(lz)>C.hd*.55?.95:1.45; if(Math.abs(lx)>C.hw||Math.abs(lz)>C.hd||y>top||y<0)continue;
      const ex=C.hw-Math.abs(lx),ez=C.hd-Math.abs(lz),ey=(top-y)*.8; if(ey<ex&&ey<ez)N.copy(UP); else if(ez<ex*1.4){const k=Math.sign(lz);N.set(s*k,.10,c*k).normalize();} else {const k=Math.sign(lx);N.set(c*k,.05,-s*k).normalize();}
      velAt(b,RR,B); const vx=(C.vx||0)+(C.w||0)*z,vz=(C.vz||0)-(C.w||0)*x,vn=(B.x-vx)*N.x+B.y*N.y+(B.z-vz)*N.z,dep=N.y>.9?ey:Math.min(ex,ez); b.p.addScaledVector(N,Math.min(.10,dep*.35)); if(vn>=0)continue; b.still=0; b.sleep=false; const cr=N.x*z-N.z*x,flat=N.y<.9,k=soft(b,RR,N)+(flat?C.im+cr*cr*C.ii:0),j=-1.12*vn/k; impulse(b,RR,N.x*j,N.y*j,N.z*j); if(flat&&C.vx!==undefined){C.vx-=N.x*j*C.im;C.vz-=N.z*j*C.im;C.w=(C.w||0)-cr*j*C.ii;} if(-vn>4&&b.hush<=0){b.hush=.25;on(flat?'scrape':'roof',{o:b.o,v:-vn,x:b.p.x+RR.x,y,z:b.p.z+RR.z,C});} } };

  /* ---------- chocs entre autos et obstacles ---------- */
  // A: auto qui frappe; n: normale vers A; Q: point de contact; O: autre auto, ou rien si l'obstacle est fixe
  const contact=(A,nx,nz,Q,O,e,mu)=>{ const ax=Q.x-A.x,az=Q.z-A.z,bx=O?Q.x-O.x:0,bz=O?Q.z-O.z:0,rel=()=>[A.vx+(A.w||0)*az-(O?O.vx+O.w*bz:0),A.vz-(A.w||0)*ax-(O?O.vz-O.w*bx:0)],arm=(x,z)=>{const p=x*az-z*ax,q=O?x*bz-z*bx:0;return A.im+p*p*A.ii+(O?O.im+q*q*O.ii:0);},give=(x,z,j)=>{A.vx+=x*j*A.im;A.vz+=z*j*A.im;A.w=(A.w||0)+(x*az-z*ax)*j*A.ii;if(O){O.vx-=x*j*O.im;O.vz-=z*j*O.im;O.w-=(x*bz-z*bx)*j*O.ii;}};
    let [vx,vz]=rel(); const vn=vx*nx+vz*nz; if(vn>=0)return 0; const j=-(1+e)*vn/arm(nx,nz); give(nx,nz,j); [vx,vz]=rel(); const tx=-nz,tz=nx,vt=vx*tx+vz*tz; give(tx,tz,lim(-vt/arm(tx,tz),-mu*j,mu*j)); return -vn; };
  // réveille une auto arrêtée: stationnée (box) ou laissée dans la rue (car)
  const wake=q=>{ if(q.dyn)return q.dyn; const S=q.box||q.car.spec,D={...spinOf(q.box?q.id:q.car.spec.id,S.hw,S.hd),x:q.x,z:q.z,h:q.h,vx:Math.sin(q.h)*(q.vel||0),vz:Math.cos(q.h)*(q.vel||0),w:0,hw:S.hw,hd:S.hd,q,tilt:0,tv:0,nod:0,nv:0,t:0}; if(q.box&&!q.mobile){q.home??={x:q.x,z:q.z,h:q.h,m:q.m.clone()};q.y0??=q.m.elements[13];if(!broken.includes(q))broken.push(q);} q.dyn=D; q.when=0; cars.push(D); return D; };
  // h: {x,z,on} rendu par hit(); p: centre du cercle de rayon R qui touche. Rend {v: vitesse du choc, dv: vitesse perdue}
  const meet=(A,h,p,R)=>{ const d=Math.hypot(h.x,h.z); if(d<1e-6)return null; const nx=h.x/d,nz=h.z/d,Q={x:p.x-nx*R,z:p.z-nz*R},o=h.on?.prop,ax=Q.x-A.x,az=Q.z-A.z,vx=A.vx+(A.w||0)*az,vz=A.vz-(A.w||0)*ax,vn=-(vx*nx+vz*nz),x0=A.vx,z0=A.vz,cr=nx*az-nz*ax,mass=1/(A.im+cr*cr*A.ii),out=v=>({v,dv:Math.hypot(A.vx-x0,A.vz-z0),dx:A.vx-x0,dz:A.vz-z0,Q,nx,nz,o,on:h.on});
    if(o&&!o.b){ const [m,need]=KIND[o.type]; if(vn>.6&&.5*mass*vn*vn>need){ // assez d'énergie: ça casse
        if(o.shk)calmShake(o); const left=Math.sqrt(Math.max(0,vn*vn-2*need/mass)),b=free(o),drop=vn-left; A.vx+=nx*drop*mass*A.im; A.vz+=nz*drop*mass*A.im; A.w=(A.w||0)+cr*drop*mass*A.ii;
        RR.set(Q.x-b.p.x,Math.min(.55,o.hh)-b.p.y,Q.z-b.p.z); N.set(-nx,m<60?.34:.06,-nz).normalize(); const j=1.25*left/(A.im+soft(b,RR,N)); impulse(b,RR,N.x*j,N.y*j,N.z*j); A.vx+=nx*j*A.im; A.vz+=nz*j*A.im; b.w.y+=(Math.random()-.5)*2; if(b.v.length()>60)b.v.setLength(60);
        if(o.type==='borne')jets.push({x:o.x,z:o.z,t:0}); return {...out(vn),broke:true}; }
      if(vn>2.2&&!o.shk&&o.type!=='bac')shake(o,-nx,-nz,Math.min(.16,vn*.011)); }
    if(h.on?.box||h.on?.car){ const O=wake(h.on),k=A.im/(A.im+O.im); A.x+=h.x*k;A.z+=h.z*k;O.x-=h.x*(1-k);O.z-=h.z*(1-k); const lat=(nx*Math.cos(O.h)-nz*Math.sin(O.h)),v=contact(A,nx,nz,Q,O,.12,.35); O.tv-=lat*v*.10*Math.min(1,O.im/A.im); O.nv-=(nx*Math.sin(O.h)+nz*Math.cos(O.h))*v*.05; return out(v); }
    A.x+=h.x;A.z+=h.z; const v=contact(A,nx,nz,Q,null,vn>9?.10:.18,.32); return out(v); };
  const rollCars=(dt,mine)=>{ for(let i=cars.length;i--;){ const D=cars[i],q=D.q,sp=Math.hypot(D.vx,D.vz),n=Math.max(1,Math.ceil(sp*dt/.6)); D.t+=dt; if(q.gone){cars.splice(i,1);q.dyn=null;continue;}
      // pneus bloqués sur la neige: environ 0,45 g, un peu moins dans l'axe des roues
      const drop=Math.min(sp,4.4*dt); if(sp>0){D.vx-=D.vx/sp*drop;D.vz-=D.vz/sp*drop;} D.w-=Math.sign(D.w)*Math.min(Math.abs(D.w),3.4*dt); D.w=lim(D.w,-9,9);
      for(let k=0;k<n;k++){ D.x+=D.vx*dt/n; D.z+=D.vz*dt/n; D.h+=D.w*dt/n; const K=D.hd-D.hw,s=Math.sin(D.h),c=Math.cos(D.h); for(const u of [K,0,-K]){ const p={x:D.x+s*u,z:D.z+c*u},h=hit(p,D.hw,q)||mine&&push(mine,p,D.hw); if(h){ const r=meet(D,h,p,D.hw); if(r?.v>1.5)on('hit',{...r,A:D}); } } }
      D.tv+=(-D.tilt*70-D.tv*7)*dt; D.tilt=lim(D.tilt+D.tv*dt,-.3,.3); D.nv+=(-D.nod*70-D.nv*7)*dt; D.nod=lim(D.nod+D.nv*dt,-.14,.14);
      Object.assign(q,{x:D.x,z:D.z,h:D.h}); if(q.box){ Object.assign(q.box,{x:D.x,z:D.z,c:Math.cos(D.h),s:Math.sin(D.h)}); q.m.makeRotationFromEuler(E.set(D.nod,D.h,D.tilt,'YXZ')).setPosition(D.x,q.y0+Math.abs(D.tilt)*.5,D.z); } else { q.car.g.position.set(D.x,.06,D.z); q.car.g.rotation.set(D.nod,D.h,D.tilt,'YXZ'); }
      if(sp<.06&&Math.abs(D.w)<.04&&Math.abs(D.tilt)+Math.abs(D.tv)<.01){ cars.splice(i,1); q.dyn=null; on('stop',{}); } } };

  /* ---------- poteau frappé trop doucement pour casser: il vibre ---------- */
  const shake=(o,nx,nz,amp)=>{ lift(o); o.shk={t:0,amp,ax:new THREE.Vector3(nz,0,-nx),q0:o.g.quaternion.clone()}; shakes.push(o); }, calmShake=o=>{ lower(o); o.shk=null; shakes.splice(shakes.indexOf(o),1); };
  const rel=o=>{ o.g.updateMatrixWorld(true); pull(o,M.multiplyMatrices(o.g.matrixWorld,o.rest)); };

  /* ---------- éclats et eau ---------- */
  const NB=calm?60:460,bm=new THREE.InstancedMesh(G.pebble,new THREE.MeshStandardMaterial({roughness:.35}),NB),tint=new THREE.Color(),S=V(); bm.setColorAt(0,tint); bm.count=0; bm.frustumCulled=false; bm.userData.soft=1; scene.add(bm);
  const chip=(x,y,z,vx,vy,vz,s,c,life=1.6,wet=0)=>{ if(bits.length>=NB)bits.shift(); bits.push({x,y,z,vx,vy,vz,s,c,life,wet,r:Math.random()*6,k:wet?1:.35+Math.random()}); };
  const shards=(x,y,z,n,v,cols,dx=0,dz=0)=>{ for(let i=0;i<(calm?n>>2:n);i++){const a=Math.random()*6.28,q=Math.random()*v;chip(x,y+Math.random()*.4,z,Math.sin(a)*q+dx,.8+Math.random()*v*.8,Math.cos(a)*q+dz,.03+Math.random()*.07,cols[i%cols.length],1.2+Math.random()*1.4);} };
  let acc=0,sweep=0;
  const api={ bodies,cars,broken,jets,shakes,meet,contact,wake,shards, get busy(){return cars.length>0;},
    solids:()=>bodies.filter(b=>b.sleep).map(b=>b.g),
    // C: l'auto du joueur en mouvement (ou rien); mine: sa boîte si elle est arrêtée; foot: le joueur à pied
    step(dt,C,mine,foot,here){ if(dt<=0)return; rollCars(dt,mine);
      for(const b of bodies){ b.t+=dt; b.hush=(b.hush||0)-dt; if(C)ram(b,C); for(const D of cars)ram(b,D);
        if(foot&&b.m<60&&Math.hypot(b.p.x-foot.x,b.p.z-foot.z)<b.size+.5&&foot.y<1){ for(const q of b.all){RR.copy(q).applyQuaternion(b.q);const x=b.p.x+RR.x-foot.x,z=b.p.z+RR.z-foot.z,d=Math.hypot(x,z);if(d<.42&&b.p.y+RR.y<1.6){const k=Math.max(.05,d);impulse(b,RR,x/k*b.m*.9,b.m*.12,z/k*b.m*.9);b.sleep=false;b.still=0;break;}} } // un coup de pied
        if(b.sleep)continue; const n=Math.ceil(dt/.0125); for(let i=0;i<n;i++)solve(b,dt/n); walls(b); if(b.p.y<-3){b.p.y=1;b.v.set(0,0,0);} if(b.ties.length||b.o.spans.length)rel(b.o);
        b.still=b.on&&b.v.length()<.3&&b.w.length()<.35?b.still+dt:0; if(b.still>.8||b.t>14&&b.v.length()<.6){b.sleep=true;b.v.set(0,0,0);b.w.set(0,0,0);on('stop',{});} }
      for(let i=shakes.length;i--;){ const o=shakes[i],k=o.shk; k.t+=dt; if(k.t>1.9){calmShake(o);continue;} const a=k.amp*Math.exp(-k.t*2.4)*Math.sin(k.t*13); Qd.setFromAxisAngle(k.ax,a); o.g.quaternion.multiplyQuaternions(Qd,k.q0); A.set(0,o.cy,0).applyQuaternion(Qd); o.g.position.set(o.x+A.x,A.y,o.z+A.z); if(o.spans.length)rel(o); }
      // une borne cassée crache 15 secondes
      for(let i=jets.length;i--;){ const j=jets[i]; j.t+=dt; const f=j.t<11?1:Math.max(0,1-(j.t-11)/4); if(!f){jets.splice(i,1);continue;} j.a=(j.a||0)+dt*(calm?20:170)*f; while(j.a>=1){j.a--;const a=Math.random()*6.28,q=Math.random()*1.5;chip(j.x,.3,j.z,Math.sin(a)*q,(8.4+Math.random()*2.6)*Math.sqrt(f),Math.cos(a)*q,.05+Math.random()*.09,0xcfe6f5,2.4,1);} if(Math.random()<dt*9)on('wet',{x:j.x+(Math.random()-.5)*4.4,z:j.z+(Math.random()-.5)*4.4}); }
      let n=0; for(let i=bits.length;i--;){ const p=bits[i]; p.life-=dt; p.vy-=GR*dt; p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt; if(p.y<.1&&p.vy<0){ if(p.wet){bits.splice(i,1);continue;} p.y=.1;p.vy*=-.3;p.vx*=.5;p.vz*=.5; } if(p.life<=0){bits.splice(i,1);continue;} p.r+=dt*9; const z=p.s*Math.min(1,p.life*3); bm.setMatrixAt(n,M.compose(P.set(p.x,p.y,p.z),Qd.setFromEuler(E.set(p.r,p.r*1.3,0,'XYZ')),p.wet?S.set(z,z*(1+Math.min(2,Math.abs(p.vy)*.25)),z):S.set(z*1.8,z*p.k*.6,z))); bm.setColorAt(n++,tint.setHex(p.c)); } bm.count=n; bm.visible=n>0; if(n){bm.instanceMatrix.needsUpdate=true;bm.instanceColor.needsUpdate=true;}
      // loin des yeux, la ville répare
      if((sweep+=dt)>1){ for(let i=broken.length;i--;){ const o=broken[i]; o.when=(o.when||0)+sweep; if(o.when<40)continue; const q=o.b?o.b.p:o; if(Math.hypot(q.x-here.x,q.z-here.z)<150||Math.hypot((o.home||o).x-here.x,(o.home||o).z-here.z)<150)continue; if(o.box){ if(o.gone)continue; api.home(o); } else api.fix(o); broken.splice(i,1); } sweep=0; } },
    fix(o){ bodies.splice(bodies.indexOf(o.b),1); o.b=null; lower(o); if(o.c)o.c.off=false; o.when=0; },
    home(q){ if(!q.home)return; if(q.dyn){cars.splice(cars.indexOf(q.dyn),1);q.dyn=null;} q.x=q.home.x;q.z=q.home.z;q.h=q.home.h;q.m.copy(q.home.m);Object.assign(q.box,{x:q.x,z:q.z,c:Math.cos(q.h),s:Math.sin(q.h)}); q.when=0; } };
  return api; }

/* Tôle froissée: les sommets proches du choc s'enfoncent. (x,y,z) et (nx,nz) dans le repère de l'auto, n vers l'intérieur. car.heal() remet la tôle à neuf. */
export function dent(car,x,y,z,nx,nz,depth){ const body=car.g.children[0]; if(!car.heal){ const own=[],bye=car.dispose; car.own=own; car.bumps=[]; car.heal=()=>{for(const m of own){m.geometry.dispose();m.geometry=m.userData.geo0;m.userData.geo0=null;} own.length=0;car.bumps.length=0;}; car.dispose=()=>{car.heal();bye();}; }
  let sum=0; for(const b of car.bumps)sum+=b[3]*Math.max(0,1-Math.hypot(b[0]-x,b[1]-y,b[2]-z)/1.1); depth=Math.min(depth,.42-sum); if(depth<.015)return; car.bumps.push([x,y,z,depth]); const R=.75+depth*1.2,h=(a,b,c)=>{const v=Math.sin(a*12.9+b*78.2+c*37.7)*43758.5;return v-Math.floor(v);};
  for(const m of body.children){ if(!m.isMesh||m.position.lengthSq()||m.userData.cap)continue; const g0=m.geometry; if(!g0.boundingBox)g0.computeBoundingBox(); const bb=g0.boundingBox; if(x<bb.min.x-R||x>bb.max.x+R||z<bb.min.z-R||z>bb.max.z+R)continue; if(!m.userData.geo0){m.userData.geo0=g0;m.geometry=g0.clone();car.own.push(m);}
    const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,a=p.array,b=n?.array; for(let i=0;i<a.length;i+=3){ const dx=a[i]-x,dy=(a[i+1]-y)*.8,dz=a[i+2]-z,d=dx*dx+dy*dy+dz*dz; if(d>R*R)continue; const k=(1-d/(R*R))**2,q=Math.round(a[i]*9),r=Math.round(a[i+1]*9),s=Math.round(a[i+2]*9),e=h(q,r,s),v=depth*k*(.7+.6*e); a[i]+=nx*v;a[i+1]-=v*.22*(e-.3);a[i+2]+=nz*v; if(b){const u=k*depth*3.2;b[i]+=(e-.5)*u;b[i+1]+=(h(s,q,r)-.5)*u;b[i+2]+=(h(r,s,q)-.5)*u;const l=Math.hypot(b[i],b[i+1],b[i+2])||1;b[i]/=l;b[i+1]/=l;b[i+2]/=l;} } p.needsUpdate=true; if(n)n.needsUpdate=true; } }
