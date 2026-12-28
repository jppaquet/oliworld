import * as THREE from 'three';
import { snowDepth } from './matter.js';
import { S as X8, Tas, souder } from './leger.js';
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
const VIDE=new Float32Array(0), pli=(T,k,c,o)=>{const a=new T(c*k);a.set(o);return a;}, bord=u=>Math.max(-32767,Math.min(32767,Math.round(u*256)));
export class Builder {
  place(k){ const n=this.nv+k; if(n<=this.cp)return; const c=this.cp=Math.max(n,96,Math.ceil(this.cp*(this.cp>1e5?1.4:2))); this.p=pli(Float32Array,3,c,this.p); this.n=pli(Float32Array,3,c,this.n); this.c=pli(Float32Array,3,c,this.c); this.m=pli(Uint8Array,4,c,this.m); this.u=pli(Int16Array,2,c,this.u); }
  // p, n, c, m, u: tableaux compacts, remplis jusqu'à nv sommets
  constructor(){ this.p=this.n=this.c=VIDE; this.m=this.u=VIDE; this.nv=this.cp=this.parti=0; this.sac=null; this.mat=0; this.sn=0; this.ex=0; this.fl=0; this.base=new THREE.Matrix4(); this.tags=[]; this.tg=null; }
  // matière (voir matter.js), neige retenue (0 à 1) et réglage propre à la matière (0 à 255) des prochaines pièces
  as(mat=0,sn=0,ex=0){ this.mat=mat; this.sn=sn; this.ex=ex; return this; }
  // saison des prochaines pièces: 32 seulement en hiver, 64 seulement sans neige, 128 glace l'hiver et eau le reste du temps, 0 toujours
  when(f=0){ this.fl=f; return this; }
  cut(n){ if(this.tags.length)this.tags=this.tags.filter(t=>t.from<n); this.nv=n; }
  // sommets en attente, y compris ceux déjà versés dans les tuiles
  get total(){ return this.parti+this.nv; }
  // les pièces ajoutées entre tag(o) et tag() pourront se détacher du décor (voir physics.js)
  tag(o){ if(this.tg)this.tg.to=this.nv; this.tg=null; if(o)this.tags.push(this.tg={o,from:this.nv,to:0}); return this; }
  at(x=0,y=0,z=0,ry=0){ this.base.makeRotationY(ry).setPosition(x,y,z); return this; }
  add(g,x,y,z,sx,sy,sz,color,ry=0,rx=0,rz=0){
    M.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),S.set(sx,sy,sz)).premultiply(this.base);
    const know=!this.mat&&KNOWN[color]; N.getNormalMatrix(M); C.setHex(know?know[1]:color);
    const p=g.attributes.position, n=g.attributes.normal, id=(this.mat||(know?know[0]:color===0xf5f7ff?11:0))+this.fl, sn=Math.round(this.sn*255); let ax=0; this.place(p.count); const T=this,TP=T.p,TN=T.n,TC=T.c,TM=T.m,TU=T.u;
    for(let i=0;i<p.count;i++){ const k=T.nv++,k3=k*3,k4=k*4;
      V.fromBufferAttribute(p,i).applyMatrix4(M); TP[k3]=V.x;TP[k3+1]=V.y;TP[k3+2]=V.z;
      V.fromBufferAttribute(n,i).applyMatrix3(N).normalize(); TN[k3]=V.x;TN[k3+1]=V.y;TN[k3+2]=V.z;
      TC[k3]=C.r;TC[k3+1]=C.g;TC[k3+2]=C.b; TM[k4]=id;TM[k4+1]=sn;TM[k4+2]=255;TM[k4+3]=this.ex;
      // face tournée vers x, y ou z: les deux autres axes, en mètres
      if(i%3===0){ const X=Math.abs(n.getX(i)+n.getX(i+1)+n.getX(i+2)),Y=Math.abs(n.getY(i)+n.getY(i+1)+n.getY(i+2)),Z=Math.abs(n.getZ(i)+n.getZ(i+1)+n.getZ(i+2)); ax=Y>X&&Y>Z?1:X>Z?0:2; }
      const x1=p.getX(i)*sx,y1=p.getY(i)*sy,z1=p.getZ(i)*sz; TU[k*2]=bord(ax===0?-z1*Math.sign(n.getX(i)||1):x1);TU[k*2+1]=bord(ax===1?z1:y1);
    }
    return this;
  }
  // un point déjà calculé: position et normale locales, uv en mètres, couleur en lumière (0 à 1)
  put(x,y,z,nx,ny,nz,u,v,r,g,bl,id,ex=0){ const e=this.base.elements; if(this.nv>=this.cp)this.place(1); const k=this.nv++,i=k*3,q=k*4,p=this.p,n=this.n,c=this.c,m=this.m; p[i]=e[0]*x+e[4]*y+e[8]*z+e[12];p[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];p[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]; n[i]=e[0]*nx+e[4]*ny+e[8]*nz;n[i+1]=e[1]*nx+e[5]*ny+e[9]*nz;n[i+2]=e[2]*nx+e[6]*ny+e[10]*nz; c[i]=r;c[i+1]=g;c[i+2]=bl; m[q]=id+this.fl;m[q+1]=Math.round(this.sn*255);m[q+2]=255;m[q+3]=ex; this.u[k*2]=bord(u);this.u[k*2+1]=bord(v); }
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
  mesh(mat,cast=true,receive=true){ const n=this.nv,g=new THREE.BufferGeometry(),A=this.m.subarray(0,n*4),at=(k,a,w)=>g.setAttribute(k,new THREE.BufferAttribute(a.subarray(0,n*w),w));
    if(n){at('position',this.p,3);at('normal',this.n,3);at('color',this.c,3);at('aMat',this.m,4);at('aUv',this.u,2);souder(g);} if(n<36)for(const k in g.attributes)g.attributes[k].array=g.attributes[k].array.slice();
    if(!n){at('position',VIDE,3);at('normal',VIDE,3);at('color',VIDE,3);}
    const m=new THREE.Mesh(g,mat); m.castShadow=cast; m.receiveShadow=receive; if(cast&&seasonal(A))m.customDepthMaterial=snowDepth(); return m;
  }
  // verse les pièces finies dans leurs tuiles et libère la place; à appeler entre deux objets
  verse(size=130){ const {p,n,c,m,u}=this,T=this.nv/3,tags=this.tags,sac=this.sac??=new Map(),{p:sp,n:sn,c:sc,m:sm,u:su}=X8; let k=0,cle=NaN,t=null; sn[3]=0; sc[3]=65535;
    for(let f=0;f<T;f++){ const i=f*9,v0=f*3,q=Math.floor((p[i]+p[i+3]+p[i+6])/3/size)*4096+Math.floor((p[i+2]+p[i+5]+p[i+8])/3/size); if(q!==cle){cle=q;t=sac.get(q);if(!t)sac.set(q,t=new Tas());}
      while(k<tags.length&&tags[k].to<=v0)k++; const o=k<tags.length&&tags[k].from<=v0?tags[k].o:null; if(o!==t.cur){ t.cur=o; if(o){const r=[null,t.ni,0];t.runs.push(r);o.parts.push(r);} } if(o)t.runs[t.runs.length-1][2]+=3;
      for(let j=0;j<3;j++){ const v=v0+j,a=v*3,b=v*4; sp[0]=p[a];sp[1]=p[a+1];sp[2]=p[a+2]; sn[0]=Math.round(n[a]*127);sn[1]=Math.round(n[a+1]*127);sn[2]=Math.round(n[a+2]*127); sc[0]=Math.round(Math.min(1,c[a])*65535);sc[1]=Math.round(Math.min(1,c[a+1])*65535);sc[2]=Math.round(Math.min(1,c[a+2])*65535); sm[0]=m[b];sm[1]=m[b+1];sm[2]=m[b+2];sm[3]=m[b+3]; su[0]=u[v*2];su[1]=u[v*2+1]; t.pose(); } }
    this.parti+=this.nv; this.cut(0); return this; }
}
const seasonal=a=>{ for(let i=0;i<a.length;i+=4)if(a[i]>31||a[i]===11)return true; return false; };
// Coupe un assemblage en tuiles carrées: seules celles que la caméra voit sont dessinées. Attributs compacts (32 octets par sommet), sommets partagés.
export function tiles(scene,b,mat,{size=130,cast=true,receive=true}={}){ const out=[]; b.verse(size); for(const [k,t] of b.sac){ const runs=t.runs,saison=cast&&(()=>{const w=new Uint8Array(t.w.buffer);for(let i=24,z=t.nv*32;i<z;i+=32)if(w[i]>31||w[i]===11)return true;return false;})(),m=new THREE.Mesh(t.geometrie(),mat); b.sac.set(k,null); m.castShadow=cast; m.receiveShadow=receive; if(saison)m.customDepthMaterial=snowDepth(); m.matrixAutoUpdate=false; scene.add(m); out.push(m); for(const r of runs)r[0]=m; }
  b.sac=null; b.parti=b.cp=0; b.p=b.n=b.c=b.m=b.u=VIDE; return out; }
export function rng(seed){ return () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
export function canvasTex(w,h,draw){
  const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.dessin=true; return t;
}
export const SUN = new THREE.Vector3(-60,30.5,52); // 21° au-dessus de l'horizon: le midi d'un jour de décembre au Québec
