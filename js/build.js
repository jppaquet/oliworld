import * as THREE from 'three';
import { snowDepth } from './matter.js';
// Fusionne des centaines de petites pièces colorées en un seul maillage.
const flat = g => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
const prism = (() => { // toit à pignon: base 1x1, faîte le long de x, hauteur 1
  const a=[-.5,0,.5], b=[-.5,0,-.5], c=[-.5,1,0], d=[.5,0,.5], e=[.5,0,-.5], f=[.5,1,0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a,c,b, d,e,f, a,d,f, a,f,c, e,b,c, e,c,f].flat(2),3));
  return flat(g);
})();
export const G = {
  box: flat(new THREE.BoxGeometry(1,1,1)), prism,
  cone: flat(new THREE.ConeGeometry(.5,1,8)), cone4: flat(new THREE.ConeGeometry(.5,1,4).rotateY(Math.PI/4)),
  cyl: flat(new THREE.CylinderGeometry(.5,.5,1,12)), ball: new THREE.SphereGeometry(.5,12,8).toNonIndexed(),
  rock: flat(new THREE.IcosahedronGeometry(.5,1)), pebble: flat(new THREE.IcosahedronGeometry(.5,0)),
  // barreau: une boîte sans dessus ni dessous; tuyau et colonne: ronds et lisses; glaçon: pointe en bas
  bar: flat(new THREE.CylinderGeometry(Math.SQRT1_2,Math.SQRT1_2,1,4,1,true).rotateY(Math.PI/4)),
  pipe: new THREE.CylinderGeometry(.5,.5,1,10,1,true).toNonIndexed(), post: new THREE.CylinderGeometry(.5,.5,1,16,1,true).toNonIndexed(),
  ice: new THREE.ConeGeometry(.5,1,5,1,true).rotateX(Math.PI).translate(0,-.5,0).toNonIndexed(), sphere: new THREE.SphereGeometry(.5,16,12).toNonIndexed()
};
// couleurs de service déjà utilisées partout: béton et asphalte
const KNOWN={0x9a98a0:[8,0x9d9a95],0xb9b3a8:[8,0xaba69c],0x8f95a4:[8,0x8f8d8a],0xa39a96:[8,0xa39e97],0x858b99:[9,0x68696d],0x747a88:[9,0x5d5e62],0x7f8593:[9,0x68696d]};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Matrix3(), V = new THREE.Vector3(), C = new THREE.Color();
export class Builder {
  constructor(){ this.p=[]; this.n=[]; this.c=[]; this.m=[]; this.u=[]; this.mat=0; this.sn=0; this.ex=0; this.fl=0; this.base=new THREE.Matrix4(); this.tags=[]; this.tg=null; }
  // matière (voir matter.js), neige retenue (0 à 1) et réglage propre à la matière (0 à 255) des prochaines pièces
  as(mat=0,sn=0,ex=0){ this.mat=mat; this.sn=sn; this.ex=ex; return this; }
  // saison des prochaines pièces: 32 seulement en hiver, 64 seulement sans neige, 128 glace l'hiver et eau le reste du temps, 0 toujours
  when(f=0){ this.fl=f; return this; }
  cut(n){ if(this.tags.length)this.tags=this.tags.filter(t=>t.from<n); this.p.length=this.n.length=this.c.length=n*3; this.m.length=n*4; this.u.length=n*2; }
  // les pièces ajoutées entre tag(o) et tag() pourront se détacher du décor (voir physics.js)
  tag(o){ if(this.tg)this.tg.to=this.p.length/3; this.tg=null; if(o)this.tags.push(this.tg={o,from:this.p.length/3,to:0}); return this; }
  at(x=0,y=0,z=0,ry=0){ this.base.makeRotationY(ry).setPosition(x,y,z); return this; }
  add(g,x,y,z,sx,sy,sz,color,ry=0,rx=0,rz=0){
    M.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),S.set(sx,sy,sz)).premultiply(this.base);
    const know=!this.mat&&KNOWN[color]; N.getNormalMatrix(M); C.setHex(know?know[1]:color);
    const p=g.attributes.position, n=g.attributes.normal, id=(this.mat||(know?know[0]:color===0xf5f7ff?11:0))+this.fl, sn=Math.round(this.sn*255); let ax=0;
    for(let i=0;i<p.count;i++){
      V.fromBufferAttribute(p,i).applyMatrix4(M); this.p.push(V.x,V.y,V.z);
      V.fromBufferAttribute(n,i).applyMatrix3(N).normalize(); this.n.push(V.x,V.y,V.z);
      this.c.push(C.r,C.g,C.b); this.m.push(id,sn,255,this.ex);
      // face tournée vers x, y ou z: les deux autres axes, en mètres
      if(i%3===0){ const X=Math.abs(n.getX(i)+n.getX(i+1)+n.getX(i+2)),Y=Math.abs(n.getY(i)+n.getY(i+1)+n.getY(i+2)),Z=Math.abs(n.getZ(i)+n.getZ(i+1)+n.getZ(i+2)); ax=Y>X&&Y>Z?1:X>Z?0:2; }
      const x1=p.getX(i)*sx,y1=p.getY(i)*sy,z1=p.getZ(i)*sz; this.u.push(ax===0?-z1*Math.sign(n.getX(i)||1):x1,ax===1?z1:y1);
    }
    return this;
  }
  // un point déjà calculé: position et normale locales, uv en mètres, couleur en lumière (0 à 1)
  put(x,y,z,nx,ny,nz,u,v,r,g,bl,id,ex=0){ const e=this.base.elements; this.p.push(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]); this.n.push(e[0]*nx+e[4]*ny+e[8]*nz,e[1]*nx+e[5]*ny+e[9]*nz,e[2]*nx+e[6]*ny+e[10]*nz); this.c.push(r,g,bl); this.m.push(id+this.fl,Math.round(this.sn*255),255,ex); this.u.push(u,v); }
  // nappe souple: f(u,v), u et v de -1 à 1, donne un point; normales lissées. `flip` retourne la face
  grid(nu,nv,f,color,flip=false){ const W=nu+1,P=[],Z=[]; for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(f(i/nu*2-1,j/nv*2-1));
    const at=(i,j)=>P[Math.min(nv,Math.max(0,j))*W+Math.min(nu,Math.max(0,i))]; for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){ const a=at(i+1,j),b=at(i-1,j),c=at(i,j+1),d=at(i,j-1),ux=a[0]-b[0],uy=a[1]-b[1],uz=a[2]-b[2],vx=c[0]-d[0],vy=c[1]-d[1],vz=c[2]-d[2]; let x=vy*uz-vz*uy,y=vz*ux-vx*uz,z=vx*uy-vy*ux; const l=(Math.hypot(x,y,z)||1)*(flip?-1:1); Z.push([x/l,y/l,z/l]); }
    C.setHex(color); const id=this.mat||(color===0xf5f7ff?11:0),v=k=>{const p=P[k],n=Z[k];this.put(p[0],p[1],p[2],n[0],n[1],n[2],p[0]+p[2]*.31,p[2]-p[1],C.r,C.g,C.b,id,this.ex);};
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){ const a=j*W+i,b=a+1,c=a+W,d=c+1; for(const k of flip?[a,b,c,b,d,c]:[a,c,b,b,c,d])v(k); } return this; }
  // cadre: ouverture w sur h, moulure t de large, du plan d0 au plan d1 (local, face vers +z)
  frame(x,y,z,w,h,t,d0,d1,color){ C.setHex(color); const id=this.mat,X=w/2,Y=h/2,A=X+t,B=Y+t,q=(a,b,c,d,n)=>{for(const k of [a,b,c,a,c,d])this.put(x+k[0],y+k[1],z+k[2],n[0],n[1],n[2],k[0]+k[2],k[1]+k[2],C.r,C.g,C.b,id,this.ex);};
    const F=(x0,y0,x1,y1)=>q([x0,y0,d1],[x1,y0,d1],[x1,y1,d1],[x0,y1,d1],[0,0,1]); F(-A,Y,A,B); F(-A,-B,A,-Y); F(-A,-Y,-X,Y); F(X,-Y,A,Y);
    q([-X,-Y,d0],[-X,Y,d0],[-X,Y,d1],[-X,-Y,d1],[1,0,0]); q([X,-Y,d1],[X,Y,d1],[X,Y,d0],[X,-Y,d0],[-1,0,0]); q([-X,Y,d1],[-X,Y,d0],[X,Y,d0],[X,Y,d1],[0,-1,0]); q([-X,-Y,d0],[-X,-Y,d1],[X,-Y,d1],[X,-Y,d0],[0,1,0]);
    q([A,-B,d1],[A,-B,d0],[A,B,d0],[A,B,d1],[1,0,0]); q([-A,-B,d0],[-A,-B,d1],[-A,B,d1],[-A,B,d0],[-1,0,0]); q([-A,B,d1],[A,B,d1],[A,B,d0],[-A,B,d0],[0,1,0]); q([-A,-B,d0],[A,-B,d0],[A,-B,d1],[-A,-B,d1],[0,-1,0]); return this; }
  // vitre: une pièce simulée derrière (matter.js); lit = lumière allumée de 0 à 1, seed = quelle pièce
  pane(x,y,z,w,h,lit=0,seed=.5){ const X=w/2,Y=h/2,v=(a,b)=>this.put(x+a,y+b,z,0,0,1,a,b,X/8,Y/8,seed,17,Math.round(lit*255)); v(-X,-Y);v(X,-Y);v(X,Y);v(-X,-Y);v(X,Y);v(-X,Y); return this; }
  // dalle de neige: bords ronds, dessus un peu inégal
  slab(x,y,z,w,h,d,ry){ const T=Math.max(.2,h*1.3),f=t=>Math.sign(t)*(1-(1-Math.abs(t))**2.1),nu=Math.max(4,Math.min(16,Math.round(w/1.5))),nv=Math.max(4,Math.min(14,Math.round(d/1.5))); return this.sub(x,y,z,ry,()=>this.grid(nu,nv,(u,v)=>{const U=f(u),V=f(v),X=U*w/2,Z=V*d/2;return [X,T*Math.sqrt(Math.max(0,(1-U**8)*(1-V**8)))*(1+.14*Math.sin(X*.9+x)*Math.cos(Z*.8+z)),Z];},0xf5f7ff)); }
  // travaille dans un repère local le temps de f
  sub(x,y,z,ry,f){ const k=this.base.clone(); this.base.multiply(M.makeRotationY(ry).setPosition(x,y,z)); f(this); this.base.copy(k); return this; }
  box(x,y,z,sx,sy,sz,color,ry,rx,rz){ if(color===0xf5f7ff&&!this.mat&&!rx&&!rz&&sy<.4&&sx>1.6&&sz>1.2) return this.slab(x,y-sy/2,z,sx,sy,sz,ry||0); return this.add(G.box,x,y,z,sx,sy,sz,color,ry,rx,rz); }
  mesh(mat,cast=true,receive=true){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3)); marks(g,this.m,this.u);
    const m=new THREE.Mesh(g,mat); m.castShadow=cast; m.receiveShadow=receive; if(cast&&seasonal(this.m))m.customDepthMaterial=snowDepth(); return m;
  }
}
const seasonal=a=>{ for(let i=0;i<a.length;i+=4)if(a[i]>31||a[i]===11)return true; return false; };
const marks=(g,m,u)=>{ g.setAttribute('aMat',new THREE.BufferAttribute(new Uint8Array(m),4)); const q=new Int16Array(u.length); for(let i=0;i<u.length;i++)q[i]=Math.max(-32767,Math.min(32767,Math.round(u[i]*256))); g.setAttribute('aUv',new THREE.BufferAttribute(q,2)); };
// Coupe un assemblage en tuiles carrées: seules celles que la caméra voit sont dessinées. Attributs compacts (32 octets par sommet).
export function tiles(scene,b,mat,{size=130,cast=true,receive=true}={}){ const {p,n,c,m:mm,u}=b,T=p.length/9,map=new Map(),out=[],own=b.tags.length?new Int32Array(T).fill(-1):null; b.tags.forEach((t,k)=>own.fill(k,t.from/3,t.to/3));
  for(let t=0;t<T;t++){ const i=t*9,k=Math.floor((p[i]+p[i+3]+p[i+6])/3/size)*4096+Math.floor((p[i+2]+p[i+5]+p[i+8])/3/size); let l=map.get(k); if(!l)map.set(k,l=[]); l.push(t); }
  for(const l of map.values()){ const N=l.length*3,P=new Float32Array(N*3),O=new Int8Array(N*4),K=new Uint16Array(N*4),A=new Uint8Array(N*4),U=new Int16Array(N*2),runs=[]; let v=0,cur=-1; for(const t of l){ if(own&&own[t]!==cur){cur=own[t];if(cur>=0){runs.push([null,v,0]);b.tags[cur].o.parts.push(runs[runs.length-1]);}} if(cur>=0)runs[runs.length-1][2]+=3; for(let j=0;j<3;j++,v++){ const i=t*9+j*3; for(let a=0;a<3;a++){P[v*3+a]=p[i+a];O[v*4+a]=Math.round(n[i+a]*127);K[v*4+a]=Math.round(Math.min(1,c[i+a])*65535);} K[v*4+3]=65535; const q=t*3+j; for(let a=0;a<4;a++)A[v*4+a]=mm[q*4+a]; for(let a=0;a<2;a++)U[v*2+a]=Math.max(-32767,Math.min(32767,Math.round(u[q*2+a]*256))); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(O,4,true)); g.setAttribute('color',new THREE.BufferAttribute(K,4,true)); g.setAttribute('aMat',new THREE.BufferAttribute(A,4)); g.setAttribute('aUv',new THREE.BufferAttribute(U,2)); g.computeBoundingSphere(); const m=new THREE.Mesh(g,mat); m.castShadow=cast; m.receiveShadow=receive; if(cast&&seasonal(A))m.customDepthMaterial=snowDepth(); m.matrixAutoUpdate=false; scene.add(m); out.push(m); for(const r of runs)r[0]=m; }
  b.cut(0); return out; }
export function rng(seed){ return () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
export function canvasTex(w,h,draw){
  const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
export const SUN = new THREE.Vector3(-60,30.5,52); // 21° au-dessus de l'horizon: le midi d'un jour de décembre au Québec
