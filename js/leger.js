import * as THREE from 'three';
/* Tenir dans la mémoire d'un téléphone, sans rien changer à l'image.
   souder: les sommets identiques, au bit près, ne sont gardés qu'une fois (index).
   alleger: une fois les points envoyés à la carte graphique, la page oublie sa copie; elle la relit si on la redemande, puis l'oublie encore.
   vider: le dessin d'une affiche est effacé dès que la carte graphique l'a reçu. */
let gl=null; const LUS=new Set(), GARDE=3; let tic=0; // relue, une copie sert encore 10 à 15 s
export function brancher(renderer){ gl=renderer.getContext(); setInterval(()=>{ tic++; for(const e of LUS)if(tic-e.vu>=GARDE){e.a=null;LUS.delete(e);} },5000); }
const ETAT=new WeakMap();
const relire=(e,o,n)=>{ const a=new e.T(n); if(e.mort||!gl||gl.isContextLost()){ if(e.mort)console.warn('géométrie relue après avoir été détruite'); return a; } gl.bindBuffer(gl.COPY_READ_BUFFER,e.buf); gl.getBufferSubData(gl.COPY_READ_BUFFER,o*e.T.BYTES_PER_ELEMENT,a); gl.bindBuffer(gl.COPY_READ_BUFFER,null); return a; };
function leger(at,index){ if(ETAT.has(at)||!at.array||at.usage!==THREE.StaticDrawUsage||at.isInterleavedBufferAttribute)return; const e={T:at.array.constructor,n:at.array.length,a:at.array,buf:null,vu:0,mort:false}; ETAT.set(at,e);
  Object.defineProperty(at,'array',{configurable:true,enumerable:true,get(){ if(!e.a){e.a=relire(e,0,e.n);if(!e.mort)LUS.add(e);} e.vu=tic; return e.a; },set(v){e.a=v;}});
  at.onUploadCallback=()=>{ const b=gl&&gl.getParameter(index?gl.ELEMENT_ARRAY_BUFFER_BINDING:gl.ARRAY_BUFFER_BINDING); if(!b)return; e.buf=b; e.a=null; LUS.delete(e); }; }
// à réserver aux géométries qu'on ne modifie plus autrement que par ecrire()
export function alleger(g,quoi=null){ if(!g.boundingSphere)g.computeBoundingSphere(); for(const k in g.attributes)if(!quoi||quoi.includes(k))leger(g.attributes[k],false); if(g.index&&!quoi)leger(g.index,true); g.addEventListener('dispose',()=>{ for(const at of [...Object.values(g.attributes),g.index])if(at){const e=ETAT.get(at);if(e&&e.buf&&!e.a)e.mort=true;} }); return g; }
// n valeurs à partir de o, sans rapatrier tout le tampon
export function lire(at,o,n){ const e=ETAT.get(at); return !e||e.a?at.array.slice(o,o+n):relire(e,o,n); }
export function ecrire(at,o,v){ const e=ETAT.get(at); if(!e){ at.array.set(v,o); at.addUpdateRange(o,v.length); at.needsUpdate=true; return; } if(!e.buf){ e.a.set(v,o); return; } if(e.a)e.a.set(v,o); gl.bindBuffer(gl.COPY_WRITE_BUFFER,e.buf); gl.bufferSubData(gl.COPY_WRITE_BUFFER,o*e.T.BYTES_PER_ELEMENT,v); gl.bindBuffer(gl.COPY_WRITE_BUFFER,null); }

/* ---------- souder ---------- */
const TAILLE=1<<16, VUS=new Int32Array(TAILLE); // table de rencontres: une fausse piste est écartée par la comparaison
// tas de sommets de 32 octets (8 mots): position 3×f32, normale 4×i8, couleur 4×u16, matière 4×u8, uv 2×i16
const B32=new ArrayBuffer(32); export const S={w:new Uint32Array(B32),p:new Float32Array(B32,0,3),n:new Int8Array(B32,12,4),c:new Uint16Array(B32,16,4),m:new Uint8Array(B32,24,4),u:new Int16Array(B32,28,2)};
export class Tas{ constructor(){ this.w=new Uint32Array(8*192); this.i=new Uint32Array(384); this.nv=this.ni=0; this.runs=[]; this.cur=null; }
  pose(){ const s=S.w; let h=0; for(let k=0;k<8;k++){h=Math.imul(h^s[k],0x9E3779B1);h^=h>>>15;} const q=h&TAILLE-1; let w=this.w,e=VUS[q],o=e*8; if(this.ni>=this.i.length){const a=new Uint32Array(Math.ceil(this.ni*1.6));a.set(this.i);this.i=a;}
    if(e<this.nv&&w[o]===s[0]&&w[o+1]===s[1]&&w[o+2]===s[2]&&w[o+3]===s[3]&&w[o+4]===s[4]&&w[o+5]===s[5]&&w[o+6]===s[6]&&w[o+7]===s[7]){this.i[this.ni++]=e;return;}
    e=this.nv++; o=e*8; if(o>=w.length){w=new Uint32Array(Math.ceil(e*1.6)*8);w.set(this.w);this.w=w;} for(let k=0;k<8;k++)w[o+k]=s[k]; VUS[q]=e; this.i[this.ni++]=e; }
  geometrie(){ const n=this.nv,b=this.w.buffer,f=new Float32Array(b),i8=new Int8Array(b),u16=new Uint16Array(b),u8=new Uint8Array(b),i16=new Int16Array(b),P=new Float32Array(n*3),O=new Int8Array(n*4),K=new Uint16Array(n*4),A=new Uint8Array(n*4),U=new Int16Array(n*2);
    for(let v=0;v<n;v++){ for(let a=0;a<3;a++)P[v*3+a]=f[v*8+a]; for(let a=0;a<4;a++){O[v*4+a]=i8[v*32+12+a];K[v*4+a]=u16[v*16+8+a];A[v*4+a]=u8[v*32+24+a];} U[v*2]=i16[v*16+14];U[v*2+1]=i16[v*16+15]; }
    const g=new THREE.BufferGeometry(),at=(k,a,w,z)=>g.setAttribute(k,new THREE.BufferAttribute(a,w,z)); at('position',P,3);at('normal',O,4,true);at('color',K,4,true);at('aMat',A,4);at('aUv',U,2); g.setIndex(new THREE.BufferAttribute(n>65535?this.i.slice(0,this.ni):new Uint16Array(this.i.subarray(0,this.ni)),1)); this.w=this.i=null; g.computeBoundingSphere(); return alleger(g); } }
// même chose pour une géométrie quelconque sans index; rend la géométrie elle-même
export function souder(g){ const p=g.attributes.position,n=p.count; if(g.index||n<36)return g; const L=[]; for(const k in g.attributes){ const a=g.attributes[k],B=a.array.BYTES_PER_ELEMENT*a.itemSize; if(a.isInstancedBufferAttribute||a.isInterleavedBufferAttribute||B%4||a.array.byteOffset%4)return g; L.push([k,a,new Uint32Array(a.array.buffer,a.array.byteOffset,n*B/4),B/4]); }
  const ix=new Uint32Array(n),garde=new Uint32Array(n); let m=0; for(let v=0;v<n;v++){ let h=0; for(const [,,w,s] of L)for(let k=v*s,z=k+s;k<z;k++){h=Math.imul(h^w[k],0x9E3779B1);h^=h>>>15;} const q=h&TAILLE-1,e=VUS[q]; let ok=e<m; if(ok){ const r=garde[e]; for(const [,,w,s] of L){ for(let k=0;k<s;k++)if(w[v*s+k]!==w[r*s+k]){ok=false;break;} if(!ok)break; } } if(ok)ix[v]=e; else{garde[m]=v;VUS[q]=m;ix[v]=m++;} }
  for(const [k,a] of L){ const s=a.itemSize,o=new a.array.constructor(m*s); for(let v=0;v<m;v++)for(let j=0;j<s;j++)o[v*s+j]=a.array[garde[v]*s+j]; g.setAttribute(k,new THREE.BufferAttribute(o,s,a.normalized)); } g.setIndex(new THREE.BufferAttribute(m>65535?ix:new Uint16Array(ix),1)); return g; }

// amas de triangles: on y ajoute des géométries entières, points et index, sans passer par des listes
const agrandir=(a,n)=>{ if(n<=a.length)return a; const b=new a.constructor(Math.max(n,Math.ceil(a.length*1.7),900)); b.set(a); return b; };
export class Amas{ constructor(couleur=true){ this.p=new Float32Array(0); this.n=this.p; this.c=couleur?this.p:null; this.i=new Uint32Array(0); this.nv=this.ni=0; }
  // couleur unie, ou celles de la géométrie; o: décalage
  ajoute(g,col,o){ const P=g.attributes.position,N=g.attributes.normal,K=col?null:g.attributes.color,ix=g.index?.array,k=ix?ix.length:P.count,v0=this.nv,nv=P.count,x=o?.[0]||0,y=o?.[1]||0,z=o?.[2]||0; this.p=agrandir(this.p,(v0+nv)*3); this.n=agrandir(this.n,(v0+nv)*3); if(this.c)this.c=agrandir(this.c,(v0+nv)*3); this.i=agrandir(this.i,this.ni+k); const {p,n,c,i}=this;
    for(let j=0,a=v0*3;j<nv;j++,a+=3){ p[a]=P.getX(j)+x;p[a+1]=P.getY(j)+y;p[a+2]=P.getZ(j)+z; n[a]=N.getX(j);n[a+1]=N.getY(j);n[a+2]=N.getZ(j); if(c){c[a]=col?col.r:K.getX(j);c[a+1]=col?col.g:K.getY(j);c[a+2]=col?col.b:K.getZ(j);} } for(let j=0;j<k;j++)i[this.ni+j]=v0+(ix?ix[j]:j); this.nv+=nv; this.ni+=k; }
  geometrie(){ const g=new THREE.BufferGeometry(),m=this.nv*3; g.setAttribute('position',new THREE.BufferAttribute(this.p.slice(0,m),3)); g.setAttribute('normal',new THREE.BufferAttribute(this.n.slice(0,m),3)); if(this.c)g.setAttribute('color',new THREE.BufferAttribute(this.c.slice(0,m),3)); g.setIndex(new THREE.BufferAttribute(this.nv>65535?this.i.slice(0,this.ni):new Uint16Array(this.i.subarray(0,this.ni)),1)); return g; } }

/* ---------- vider ---------- */
// dessins de l'extérieur (canvasTex), qui servent toute la partie: envoyés à la carte graphique, puis effacés. t.garde: le dessin sera repris
export function vider(renderer,scene,tout=false){ if(!renderer)return; const vus=new Set(); scene.traverse(o=>{ for(const m of [].concat(o.material||[]))for(const k of ['map','emissiveMap','alphaMap']){ const t=m[k]; if(!t||!t.dessin||t.garde||vus.has(t))continue; vus.add(t); const c=t.image; if(!c||!c.width)continue; if(tout)renderer.initTexture(t); const q=renderer.properties.get(t); if(q.__version!==t.version)continue; c.width=c.height=0; t.dispose=()=>{}; } }); }
// grandes images en couches: les données partent dès l'envoi
export function unefois(t){ t.onUpdate=()=>{ t.onUpdate=null; t.image.data=null; }; return t; }
