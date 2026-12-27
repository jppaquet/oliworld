import * as THREE from 'three';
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
  rock: flat(new THREE.IcosahedronGeometry(.5,1)), pebble: flat(new THREE.IcosahedronGeometry(.5,0))
};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Matrix3(), V = new THREE.Vector3(), C = new THREE.Color();
export class Builder {
  constructor(){ this.p=[]; this.n=[]; this.c=[]; this.base=new THREE.Matrix4(); }
  at(x=0,y=0,z=0,ry=0){ this.base.makeRotationY(ry).setPosition(x,y,z); return this; }
  add(g,x,y,z,sx,sy,sz,color,ry=0,rx=0,rz=0){
    M.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),S.set(sx,sy,sz)).premultiply(this.base);
    N.getNormalMatrix(M); C.setHex(color);
    const p=g.attributes.position, n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      V.fromBufferAttribute(p,i).applyMatrix4(M); this.p.push(V.x,V.y,V.z);
      V.fromBufferAttribute(n,i).applyMatrix3(N).normalize(); this.n.push(V.x,V.y,V.z);
      this.c.push(C.r,C.g,C.b);
    }
    return this;
  }
  box(x,y,z,sx,sy,sz,color,ry,rx,rz){ return this.add(G.box,x,y,z,sx,sy,sz,color,ry,rx,rz); }
  mesh(mat,cast=true,receive=true){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    const m=new THREE.Mesh(g,mat); m.castShadow=cast; m.receiveShadow=receive; return m;
  }
}
// Coupe un assemblage en tuiles carrées: seules celles que la caméra voit sont dessinées. Attributs compacts (24 octets par sommet).
export function tiles(scene,b,mat,{size=130,cast=true,receive=true}={}){ const {p,n,c}=b,T=p.length/9,map=new Map(),out=[];
  for(let t=0;t<T;t++){ const i=t*9,k=Math.floor((p[i]+p[i+3]+p[i+6])/3/size)*4096+Math.floor((p[i+2]+p[i+5]+p[i+8])/3/size); let l=map.get(k); if(!l)map.set(k,l=[]); l.push(t); }
  for(const l of map.values()){ const N=l.length*3,P=new Float32Array(N*3),O=new Int8Array(N*4),K=new Uint16Array(N*4); let v=0; for(const t of l)for(let j=0;j<3;j++,v++){ const i=t*9+j*3; for(let a=0;a<3;a++){P[v*3+a]=p[i+a];O[v*4+a]=Math.round(n[i+a]*127);K[v*4+a]=Math.round(Math.min(1,c[i+a])*65535);} K[v*4+3]=65535; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(O,4,true)); g.setAttribute('color',new THREE.BufferAttribute(K,4,true)); g.computeBoundingSphere(); const m=new THREE.Mesh(g,mat); m.castShadow=cast; m.receiveShadow=receive; m.matrixAutoUpdate=false; scene.add(m); out.push(m); }
  b.p.length=b.n.length=b.c.length=0; return out; }
export function rng(seed){ return () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
export function canvasTex(w,h,draw){
  const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
export function makeSky(){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16), new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,
    uniforms:{sun:{value:SUN.clone().normalize()}},
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 sun;void main(){vec3 n=normalize(d);float h=max(n.y,0.);
      vec3 c=mix(vec3(1.,.80,.72),vec3(.93,.72,.80),smoothstep(0.,.13,h));c=mix(c,vec3(.56,.66,.90),smoothstep(.08,.38,h));c=mix(c,vec3(.27,.45,.80),smoothstep(.3,.95,h));
      float s=max(dot(n,sun),0.);c+=vec3(1.,.72,.42)*(pow(s,8.)*.22+pow(s,2500.)*1.4);gl_FragColor=vec4(c,1.);}`}));
  sky.renderOrder=-10; return sky; // toujours dessiné en premier, derrière tout
}
export const SUN = new THREE.Vector3(-60,38,52);
