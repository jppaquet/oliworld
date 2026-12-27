import * as THREE from 'three';
import { Builder, G, rng, canvasTex, SUN } from './build.js';
import { people, SKI } from './gens.js';
import { SOFTFOG, townMat, MAT, NOISE, GLINT, uni as matUni, TURF } from './matter.js';
import { forest } from './nature.js';
/* Mont Saint-Flocon (station inventée), de l'autre côté de la rivière. d = distance depuis le sommet, x = X0 - d, z = largeur. */
const X0=775, TOP=118, PEAK=16, FOOT=325, END=344, STEP=2.5, D0=-130, NI=197, NJ=211, Z0=-262.5, SNOW=0xf5f7ff, IRON=0x4d5566;
export const START=26, FINISH=303;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), sm=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);}, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const arc=d=>Math.sin(Math.PI*clamp(d/330,0,1))**.8, flat=d=>48+.25*Math.max(0,d);
export const RUNS=[
  {name:'La Promenade',kind:'facile',color:'#1f9d55',w:11,c:d=>-58*arc(d)-8*Math.sin(d/24)*sm(0,40,d)},
  {name:'La Bobine',kind:'intermédiaire',color:'#0b4ea2',w:10,c:d=>14*Math.sin((d-42)*Math.PI/100)*sm(20,60,d)},
  {name:'Le Casse-cou',kind:'difficile',color:'#14161c',w:9,c:d=>56*arc(d)}];
export const GATES=Array.from({length:12},(_,i)=>{const d=64+i*19;return {d,z:RUNS[1].c(d)+(i%2?1:-1)*3,i};});
const KICKS=[{r:0,d:205},{r:2,d:184},{r:2,d:238}].map(k=>({...k,z:RUNS[k.r].c(k.d)})), KL=8, KW=3, KH=1.5;
const groomed=(d,z)=>Math.max(d<46?1-sm(40,47,Math.abs(z)):0,d>288?1-sm(66,74,Math.abs(z)):0,...RUNS.map(r=>1-sm(r.w-1,r.w+2.5,Math.abs(z-r.c(d)))))*(d<-6?1-sm(6,16,-d):1);
function raw(d,z){ const p=d<0?TOP*(1-sm(0,130,-d)):d<PEAK?TOP:TOP*Math.max(0,1-(d-PEAK)/(FOOT-PEAK))**1.25, f=flat(d), h=p*(1-sm(f,f+135,Math.abs(z))), gr=groomed(d,z);
  let y=h+(1-gr)*Math.min(1,h/12)*(1.2*Math.sin(d*.11+z*.07)*Math.cos(z*.13-d*.05)+.45*Math.sin(d*.31)*Math.cos(z*.27));
  y+=.3*Math.sin(d/7)*sm(60,90,d)*(1-sm(250,280,d))*(1-sm(7,12,Math.abs(z-RUNS[0].c(d))));                                     // ondulations de la piste verte
  y+=.42*Math.sin(d*.7)*Math.sin((z-RUNS[2].c(d))*.75)*sm(98,108,d)*(1-sm(160,170,d))*(1-sm(6,9,Math.abs(z-RUNS[2].c(d)))); // bosses de la piste noire
  const base=sm(296,315,d)*(1-sm(END+4,END+13,d))*(1-sm(76,90,Math.abs(z))); return y+.15*base-.6*(1-clamp(h/1.5+base,0,1)); }
const H=new Float32Array(NI*NJ); for(let j=0;j<NJ;j++) for(let i=0;i<NI;i++) H[j*NI+i]=raw(D0+i*STEP,Z0+j*STEP);
// hauteur exacte du maillage affiché (mêmes triangles)
export function ground(x,z){ const u=clamp((X0-x-D0)/STEP,0,NI-1.001),w=clamp((z-Z0)/STEP,0,NJ-1.001),i=Math.floor(u),j=Math.floor(w),a=u-i,b=w-j,k=j*NI+i,A=H[k],E=H[k+NI+1]; return a>=b?A+a*(H[k+1]-A)+b*(E-H[k+1]):A+b*(H[k+NI]-A)+a*(E-H[k+NI]); }
const kickAt=(x,z)=>{ const d=X0-x; for(const k of KICKS){const u=(d-k.d)/KL;if(u>=0&&u<=1&&Math.abs(z-k.z)<=KW)return {k,u,h:KH*u*u};} return null; };
export const inHill=(x,z)=>{const d=X0-x;return d<END+16&&d>D0&&Math.abs(z)<210;};
export const runAt=(d,z)=>{ let best=null,m=1e9; for(const r of RUNS){const e=Math.abs(z-r.c(d))-r.w;if(e<2.5&&e<m){m=e;best=r;}} return best; };
export const placeName=(d,z)=>d<START?'Sommet du mont':d>FINISH?'Pied des pentes':runAt(d,z)?.name||'Sous-bois';

// la montagne est loin: brume adoucie pour la voir du village
const softFog=(mat,more)=>{ const base=mat.onBeforeCompile,key=mat.customProgramCacheKey?.()||''; mat.onBeforeCompile=s=>{ base?.call(mat,s); s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',SOFTFOG); more?.(s); }; mat.customProgramCacheKey=()=>'ski'+key.length+(more?1:0); return mat; };

const racer=(coat,hat,ski,i)=>({...SKI,coat,hat,ski,skin:[0xe8b796,0xc98f6b,0xf0c9ab,0x8d5a3c][i%4],pants:[0x23304f,0x2b2d34,0x3a4152][i%3],base:new THREE.Matrix4(),deck:new THREE.Matrix4(),px:0,y:0,pz:0});

export function buildSki(scene,{vc,siding,sign,roofX,win,door,renderer}){
  const g=new THREE.Group(); g.userData.soft=1; scene.add(g); const R=rng(303), gx=d=>X0-d, at=(d,z)=>ground(gx(d),z), solids=[], add=(...m)=>{g.add(...m);return m[0];};
  // relief
  { const pos=new Float32Array(NI*NJ*3),col=new Float32Array(NI*NJ*3),gro=new Float32Array(NI*NJ),idx=[],C=new THREE.Color(),A=new THREE.Color(0xe6ecfb),P=new THREE.Color(0xfbfcff),K=new THREE.Color(0x8c90a6);
    for(let j=0;j<NJ;j++) for(let i=0;i<NI;i++){ const k=j*NI+i,d=D0+i*STEP,z=Z0+j*STEP,y=H[k]; pos.set([gx(d),y,z],k*3); gro[k]=groomed(d,z); const sx=(H[j*NI+Math.min(NI-1,i+1)]-H[j*NI+Math.max(0,i-1)])/(2*STEP),sz=(H[Math.min(NJ-1,j+1)*NI+i]-H[Math.max(0,j-1)*NI+i])/(2*STEP),sl=Math.hypot(sx,sz); C.copy(A).lerp(P,gro[k]).lerp(K,sm(.8,1.15,sl+.25*Math.sin(d*.4)*Math.sin(z*.33))*(1-gro[k])*.85); col.set([C.r,C.g,C.b],k*3); if(i<NI-1&&j<NJ-1){const b=k+1,c=k+NI,e=k+NI+1;idx.push(k,b,e,k,e,c);} }
    const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.BufferAttribute(pos,3)); q.setAttribute('color',new THREE.BufferAttribute(col,3)); q.setAttribute('gro',new THREE.BufferAttribute(gro,1)); q.setIndex(idx); q.computeVertexNormals();
    const mat=softFog(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}),s=>{ Object.assign(s.uniforms,matUni); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float gro;varying float vG;varying vec2 vQ;varying vec3 vSn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=gro;vQ=position.xz;vSn=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tDet,tRel;uniform float uSnow,uSea;varying float vG;varying vec2 vQ;varying vec3 vSn;\n'+NOISE+GLINT+TURF).replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n if(uSnow<.5){material.specularColor*=.12;material.specularF90=.10;}').replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
 { float dc=distance(vSn,cameraPosition),w=clamp(1.-fwidth(vQ.y)*3.,0.,1.)*uSnow; vec3 a=texture(tRel,vec3(vSn.xz*.45,11.)).rgb,b=texture(tRel,vec3(vSn.zx*.083+.37,11.)).rgb; vec2 d=(a.xy*2.-1.)*(1.05-.65*vG)*exp(-dc*.022)+(b.xy*2.-1.)*(.8-.45*vG)*exp(-dc*.005); d.y+=vG*w*.30*sin(vQ.y*16.336); vec3 wn=(vec4(normal,0.)*viewMatrix).xyz; normal=normalize((viewMatrix*vec4(normalize(wn+vec3(d.x,0.,d.y)),0.)).xyz); }`).replace('#include <aomap_fragment>','reflectedLight.directSpecular+=glint(vSn,vSn-cameraPosition)*reflectedLight.directDiffuse*2.6*uSnow;').replace('#include <color_fragment>','#include <color_fragment>\n float rk=1.-smoothstep(.50,.80,diffuseColor.g); diffuseColor.rgb*=mix(vec3(.885,.905,.94),vec3(.965,.975,.985),fbm(vSn.xz*.06));\n{float w=clamp(1.-fwidth(vQ.y)*3.,0.,1.),b=clamp(1.-fwidth(vQ.y)*.35,0.,1.);float l=fract(vQ.y*2.6),pa=abs(fract(vQ.y/5.2)-.5)*5.2;diffuseColor.rgb*=1.-vG*(w*.1*smoothstep(.55,.8,l)*(1.-smoothstep(.85,1.,l))+b*.07*(1.-smoothstep(.05,.22,pa)))-b*.05*smoothstep(.2,1.,sin(vQ.x*.9+sin(vQ.y*.6)*1.7)*sin(vQ.y*.8+sin(vQ.x*.5)*1.9));} if(uSnow<.5)diffuseColor.rgb=mix(turf(vSn.xz,distance(vSn,cameraPosition))*(1.+.18*vG),vec3(.20,.19,.175)*(.6+.8*fbm(vSn.xz*.7)),rk);'); });
    const m=add(new THREE.Mesh(q,mat)); m.receiveShadow=true; }
  const mat=softFog(townMat()), b={main:new Builder(),side:new Builder(),glow:new Builder()}, m=b.main;

  // sapins, hors pistes et hors ligne du télésiège
  const LB={d:318,z:36},LT={d:14,z:34},liftZ=d=>LT.z+(LB.z-LT.z)*(d-LT.d)/(LB.d-LT.d), trees=[], cell=new Map(), ck=(x,z)=>Math.floor(x/8)*1000+Math.floor(z/8), around=(x,z)=>{const o=[];for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const l=cell.get(ck(x+a*8,z+c*8));if(l)o.push(...l);}return o;};
  const put=o=>{const k=ck(o.x,o.z);cell.has(k)?cell.get(k).push(o):cell.set(k,[o]);};
  for(let i=0;i<14000&&trees.length<1050;i++){ const d=24+R()*300,z=(R()*2-1)*(flat(d)+95),x=gx(d),s=.95+R()*1.15; if(d<50&&Math.abs(z)<46||d>284&&Math.abs(z)<84||Math.abs(z-liftZ(d))<4.2||at(d,z)<1.2||RUNS.some(r=>Math.abs(z-r.c(d))<r.w+2.4)||around(x,z).some(t=>Math.hypot(t.x-x,t.z-z)<3.4))continue; const t={x,z,s,r:.34*s}; trees.push(t); put(t); }
  const woods=forest(scene,renderer,trees.map((t,i)=>{const q=R(),h=R();R();return {x:t.x,y:ground(t.x,t.z)-.25,z:t.z,s:t.s*5.2*(.9+h*.3),k:Math.floor(q*3),r:q*41%6.28,t:.8+.3*(q*17%1),w:1};}),{near:80,far:1e9,soft:true}); // vus de partout

  // tremplins, portes de slalom, filet du bas
  for(const k of KICKS){ const N=6,p=[],c=[],col=new THREE.Color(),v=(u,s,top)=>{const x=gx(k.d+u*KL),z=k.z+s*KW;return [x,ground(x,z)+(top?KH*u*u+.03:-.3),z];},quad=(a,q,r,t,h)=>{p.push(...a,...q,...r,...a,...r,...t);col.setHex(h);for(let i=0;i<6;i++)c.push(col.r,col.g,col.b);};
    for(let i=0;i<N;i++){const a=i/N,e=(i+1)/N; for(let s=0;s<6;s++){const l=-1+s/3,r=l+1/3; quad(v(a,l,1),v(e,l,1),v(e,r,1),v(a,r,1),s===0||s===5||i===N-1?0x2a7de1:0xf3f6ff);} quad(v(a,-1),v(e,-1),v(e,-1,1),v(a,-1,1),0xc3cfee); quad(v(e,1),v(a,1),v(a,1,1),v(e,1,1),0xc3cfee);} for(let s=0;s<6;s++){const l=-1+s/3,r=l+1/3;quad(v(1,l),v(1,r),v(1,r,1),v(1,l,1),0xb4c2e6);}
    const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); q.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); q.computeVertexNormals(); const km=softFog(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})),o=add(new THREE.Mesh(q,km)); o.castShadow=o.receiveShadow=true; }
  for(const p of GATES) for(const k of [-1,1]){ const x=gx(p.d),z=p.z+k*3.2,y=ground(x,z),c=p.i%2?0x0b4ea2:0xd92f27; m.add(G.cyl,x,y+.95,z,.07,1.9,.07,c).box(x,y+1.35,z-k*.38,.04,.55,.7,c); }
  for(let z=-72;z<=72;z+=4){ const x=gx(END+1.2),y=ground(x,z); m.box(x,y+.6,z,.08,1.3,.08,IRON); if(z<72)m.box(x,y+.65,z+2,.04,.9,4,0xf07a2c); }
  for(let z=-56;z<=56;z+=8){ const x=gx(FINISH),y=ground(x,z); if(Math.abs(z)<9)continue; m.add(G.cyl,x,y+.8,z,.06,1.6,.06,IRON).box(x,y+1.4,z+.3,.03,.36,.56,z/8%2?0xd92f27:0xffffff); }
  { const x=gx(FINISH),y=at(FINISH,0); for(const k of [-1,1]){m.box(x,y+2.2,k*8,.5,5,.5,0xd92f27);solids.push({x,z:k*8,r:.5});} m.box(x,y+4.75,0,.6,.3,16.5,0xd92f27); }
  const face=(txt,x,y,z,w,h,bg,ry=Math.PI/2)=>{const s=sign(txt,x,y,z,ry,w,h,bg);g.add(s);return s;}; face('Arrivée',gx(FINISH)+.1,at(FINISH,0)+5.6,0,9,1.4,'#d92f27'); face('Mont Saint-Flocon',gx(FINISH)-.1,at(FINISH,0)+5.6,0,9,1.4,'#0b4ea2',-Math.PI/2);

  // une arche de départ par piste: cercle vert, carré bleu, losange noir
  RUNS.forEach((r,i)=>{ const z=r.c(START),x=gx(START),y=at(START,z),hw=[9,7.5,6.5][i],t=canvasTex(1280,280,(q,W,h)=>{q.fillStyle='#fff';q.fillRect(0,0,W,h);q.strokeStyle='#14264a';q.lineWidth=12;q.strokeRect(14,14,W-28,h-28);q.fillStyle=r.color;q.save();q.translate(140,h/2);q.beginPath();if(i===0)q.arc(0,0,76,0,7);else if(i===1)q.rect(-66,-66,132,132);else{q.rotate(Math.PI/4);q.rect(-60,-60,120,120);}q.fill();q.restore();q.fillStyle='#14264a';q.textAlign='left';q.font='900 104px Overpass,Arial';q.fillText(r.name,262,144,960);q.font='700 62px Overpass,Arial';q.fillText('Piste '+r.kind,262,222,960);}),o=add(new THREE.Mesh(new THREE.BoxGeometry(7.6,1.66,.14),new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.28})));
    o.position.set(x,y+5.7,z); o.rotation.y=Math.PI/2; o.castShadow=true; const c=[0x1f9d55,0x0b4ea2,0x23262f][i]; for(const k of [-1,1]){ const pz=z+k*hw,py=ground(x,pz); m.box(x-.1,(py+y+5)/2-.2,pz,.4,y+5.4-py,.4,c); solids.push({x,z:pz,r:.35}); } m.box(x-.1,y+4.75,z,.36,.3,hw*2+.4,c); });
  { const x=gx(3),y=at(3,-14); m.add(G.cyl,x,y+4,-14,.14,8,.14,IRON).box(x,y+7.2,-12.7,.05,1.5,2.5,0x0b4ea2).box(x,y+7.2,-12.7,.06,.3,2.5,0xffffff).box(x,y+7.2,-13.1,.065,1.5,.3,0xffffff); solids.push({x,z:-14,r:.3}); }

  // télésiège
  const HT=[[LB.d,3.6],[296,9],[228,9.5],[190,9.5],[150,9.5],[112,9.5],[26,6],[LT.d,3.4]].map(([d,h])=>({x:gx(d),y:at(d,liftZ(d))+h,z:liftZ(d),h}));
  const seg=HT.slice(1).map((p,i)=>Math.hypot(p.x-HT[i].x,p.y-HT[i].y,p.z-HT[i].z)),LEN=seg.reduce((a,v)=>a+v,0), cable=u=>{ let r=clamp(u,0,1)*LEN,i=0; while(i<seg.length-1&&r>seg[i])r-=seg[i++]; const A=HT[i],B=HT[i+1],t=r/seg[i]; return {x:A.x+(B.x-A.x)*t,y:A.y+(B.y-A.y)*t,z:A.z+(B.z-A.z)*t}; };
  HT.forEach((p,i)=>{ const y=ground(p.x,p.z),end=i===0||i===HT.length-1; if(end){ m.box(p.x,y+1.9,p.z,1.2,3.8,1,IRON).add(G.cyl,p.x,p.y,p.z,3.4,.3,3.4,0xd92f27).box(p.x+(i?1.8:-1.8),p.y+.5,p.z,5.4,.4,4.6,0x0b4ea2).box(p.x+(i?1.8:-1.8),p.y+.8,p.z,5.2,.25,4.4,SNOW); solids.push({x:p.x,z:p.z,r:1}); } else { m.add(G.cyl,p.x,(y+p.y)/2-.3,p.z,.5,p.y-y+1,.5,IRON).box(p.x,p.y+.15,p.z,.35,.3,4,IRON); solids.push({x:p.x,z:p.z,r:.45}); } });
  for(let i=1;i<HT.length;i++) for(const k of [-1.6,1.6]){ const A=HT[i-1],B=HT[i],dx=B.x-A.x,dy=B.y-A.y; m.box((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2+k,Math.hypot(dx,dy),.07,.07,0x2b2f3a,0,0,Math.atan2(dy,dx)); }
  const NC=28, cg=new Builder().box(0,-1.1,-.3,.07,2.2,.07,IRON).box(0,-2.2,.05,1.7,.09,.55,0xd92f27).box(0,-1.85,-.24,1.7,.6,.08,0xd92f27).box(0,-1.75,.42,1.7,.05,.05,IRON).box(-.84,-1.95,.1,.05,.45,.6,IRON).box(.84,-1.95,.1,.05,.45,.6,IRON), chairs=add(new THREE.InstancedMesh(cg.mesh(mat).geometry,mat,NC)); chairs.castShadow=true; chairs.frustumCulled=false; let phase=0; const CM=new THREE.Matrix4();
  const chairAt=i=>{ const q=(phase+i/NC)%1,up=q<.5,p=cable(up?q*2:2-q*2); return {x:p.x,y:p.y,z:p.z+(up?1.6:-1.6),up,q}; }, setChairs=()=>{ for(let i=0;i<NC;i++){const p=chairAt(i);chairs.setMatrixAt(i,CM.makeRotationY(p.up?Math.PI/2:-Math.PI/2).setPosition(p.x,p.y,p.z));} chairs.instanceMatrix.needsUpdate=true; }; setChairs();

  // chalet au pied des pentes
  { const x=gx(333),z=-46,y=.12,mv=new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(x,y,z); for(const k in b)b[k].base.copy(mv); m.box(0,.3,0,22.4,.6,10.4,0x9a98a0); b.side.box(0,2.4,0,22,3.6,10,0x8a5a3a); roofX(b,22,10,4.2,3.6,1,0x7a2f2a,0,0,0,0x8a5a3a); door(b,0,.6,5,0xd92f27,0xffffff); door(b,0,.6,-5.1,0xd92f27,0xffffff); for(const k of [-8.4,-5.4,-2.8,2.8,5.4,8.4]){win(b,k,2.5,5,1.8,1.7,0xffffff);win(b,k,2.5,-5,1.8,1.7,0xffffff,undefined,Math.PI);} m.box(0,.35,7,18,.5,3.6,0x9b6a42).box(7,6.8,-1.5,1.2,4,1.2,0x8f8a84).box(7,8.9,-1.5,1.4,.25,1.4,SNOW); for(let i=0;i<9;i++) m.box(-9+i*.32,1.35,5.35,.09,1.9,.05,[0xd92f27,0x0b4ea2,0xf2c84b][i%3],0,-.14); for(const k in b)b[k].base.identity(); face('Chalet du mont Saint-Flocon',x+5.1,4.1,z,8.6,.9,'#7a2f2a'); face('Chalet du mont Saint-Flocon',x-5.1,4.1,z,8.6,.9,'#7a2f2a',-Math.PI/2); solids.push({x,z,box:[9,11.5]}); }
  for(const p of solids) if(!p.box)put(p);
  add(m.mesh(mat),b.side.mesh(siding),b.glow.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false,false));

  // autres skieurs
  const folk=[[0,0xf2c84b,0xd92f27],[0,0x3f7f6a,0xffffff],[0,0x8c2459,0xf2c84b],[1,0x0b4ea2,0xf2c84b],[1,0xe07a3f,0x14264a],[2,0x23262f,0xd92f27],[2,0xd92f27,0xffffff]].map(([r,c,h],i)=>{const o={r:RUNS[r],m:new THREE.Object3D(),who:racer(c,h,h,i),d:60+i*34,v:[7,8,6.5,11,10,12,11][i],k:11+i%3*2,ph:i*1.9};o.m.rotation.order='YXZ';return o;});
  const glide=(o,dt)=>{ o.d+=o.v*dt; if(o.d>318)o.d=20+R()*8; const zz=d=>o.r.c(d)+(o.r.w-4.5)*Math.sin(d/o.k+o.ph),z=zz(o.d),x=gx(o.d),y=ground(x,z),a=Math.atan2(-1,zz(o.d+.5)*2-z*2),e=1.2; o.x=x;o.z=z; o.m.position.set(x,y,z); o.m.rotation.set(-Math.atan((ground(x+Math.sin(a)*e,z+Math.cos(a)*e)-y)/e),a,-.32*Math.cos(o.d/o.k+o.ph+1.57)*-1); }; folk.forEach(o=>glide(o,0));

  /* ---------- le skieur ---------- */
  const me=new THREE.Group(),body=new THREE.Group(),self=racer(0xe8542f,0x0b4ea2,0xf2c84b,0); me.rotation.order='YXZ'; me.add(body); me.visible=false; scene.add(me); let low=0;
  const crowd=people(g,folk.length+1,null,520), paint=()=>{ const l=[]; for(const o of folk){ o.m.updateMatrix(); o.who.base.copy(o.m.matrix); o.who.deck.copy(o.m.matrix); o.who.px=o.x; o.who.y=o.m.position.y; o.who.pz=o.z; l.push(o.who); }
    if(me.visible){ me.updateMatrixWorld(true); const r=s.ride>=0,k=s.tuck?1:s.air?.5:0; low+=(k-low)*.2; Object.assign(self,{px:s.x,y:s.y,pz:s.z,lean:r?.05:.50+.35*low,legs:r?[[-1.40,1.34,.06],[-1.40,1.34,.06]]:[[-.80-.38*low,1.18+.42*low,.075],[-.80-.38*low,1.18+.42*low,.075]],hold:r?[[-.26,.86,.42],[.26,.86,.42]]:low>.5?[[-.16,1.02,.52],[.16,1.02,.52]]:SKI.hold}); self.base.copy(body.matrixWorld); self.deck.copy(me.matrixWorld); l.unshift(self); } crowd.draw(l); };
  const NP=180,pp=new Float32Array(NP*3).fill(-99),pv=[],pg=new THREE.BufferGeometry(); for(let i=0;i<NP;i++)pv.push({x:0,y:0,z:0,l:0}); pg.setAttribute('position',new THREE.BufferAttribute(pp,3)); const spray=add(new THREE.Points(pg,new THREE.PointsMaterial({color:0xffffff,size:.24,transparent:true,opacity:.9,depthWrite:false,map:canvasTex(32,32,c=>{const q=c.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,32,32);})}))); spray.frustumCulled=false; let pi=0;
  const puff=(n,sx,sz,up,sp=1)=>{ for(let i=0;i<n;i++){const p=pv[pi];pp.set([s.x+(R()-.5)*.6,s.y+.1,s.z+(R()-.5)*.6],pi*3);p.x=sx+(R()-.5)*2.4*sp;p.y=up*(.5+R());p.z=sz+(R()-.5)*2.4*sp;p.l=.5+R()*.5;pi=(pi+1)%NP;} };
  const NT=700,tp=new Float32Array(NT*36),tg=new THREE.BufferGeometry(); tg.setAttribute('position',new THREE.BufferAttribute(tp,3)); const tracks=add(new THREE.Mesh(tg,new THREE.MeshBasicMaterial({color:0x9fb0da,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide}))); tracks.frustumCulled=false; let ti=0,tl=null;
  const track=()=>{ const rx=Math.cos(s.h),rz=-Math.sin(s.h),pt=k=>{const x=s.x+rx*k,z=s.z+rz*k;return [x,ground(x,z)+.045,z];},now=[-.21,-.11,.11,.21].map(pt); if(tl){ const a=[],q=(A,B,C,D)=>a.push(...A,...B,...C,...A,...C,...D); q(tl[0],tl[1],now[1],now[0]); q(tl[2],tl[3],now[3],now[2]); tp.set(a,ti*36); ti=(ti+1)%NT; tg.attributes.position.needsUpdate=true; } tl=now; tl.x=s.x; tl.z=s.z; };

  const s={x:0,y:0,z:0,h:0,vx:0,vz:0,vy:0,steer:0,air:false,airT:0,jx:0,jz:0,spin:0,down:0,ride:-1,tuck:false,brake:false,kick:null}, run={t:-1,gates:0,next:0,near:[0,0,0],last:null}; let camH=0,camP=null,fov=58;
  const speed=()=>Math.hypot(s.vx,s.vz), emit=(k,v)=>api.on?.(k,v), reset=()=>{Object.assign(run,{t:-1,gates:0,next:0,near:[0,0,0]});};
  function start(z=0){ const d=8; Object.assign(s,{x:gx(d),z,h:-Math.PI/2,vx:0,vz:0,vy:0,steer:0,air:false,down:0,ride:-1,kick:null,spin:0}); s.y=ground(s.x,s.z); camH=s.h; camP=null; tl=null; reset(); pose(0); }
  const surf=(x,z)=>{ const k=kickAt(x,z); if(!k){s.kick=null;return ground(x,z);} if(k.u<.3)s.kick=k.k; return ground(x,z)+(s.kick===k.k?k.h:0); };
  function crash(hard){ if(s.down>0)return; s.down=hard?1.5:1.1; s.air=false; puff(50,s.vx*.3,s.vz*.3,3,2); s.vx*=.18; s.vz*=.18; emit('crash'); }
  function sub(dt,inp){ const d=X0-s.x,frozen=s.down>0; s.steer+=((frozen?0:inp.steer)-s.steer)*Math.min(1,dt*9); s.tuck=!frozen&&inp.tuck; s.brake=!frozen&&inp.brake;
    if(frozen&&(s.down-=dt)<=0){ s.down=0; const r=runAt(d,s.z)||RUNS.reduce((a,r)=>Math.abs(s.z-r.c(d))<Math.abs(s.z-a.c(d))?r:a),tz=r.c(Math.min(FINISH,d+14)); s.h=Math.atan2(-14,tz-s.z); s.vx=s.vz=0; }
    if(!s.air){ let v=speed(); s.h+=s.steer*2.2/(1+v*.034)*dt; const e=.6,sx=Math.sin(s.h),sz=Math.cos(s.h),Y=(x,z)=>ground(x,z)+(s.kick&&kickAt(x,z)?.k===s.kick?kickAt(x,z).h:0),gX=(Y(s.x+e,s.z)-Y(s.x-e,s.z))/(2*e),gZ=(Y(s.x,s.z+e)-Y(s.x,s.z-e))/(2*e),q=1+gX*gX+gZ*gZ,gf=gX*sx+gZ*sz,gr=gX*sz-gZ*sx;
      let vf=s.vx*sx+s.vz*sz-9.81*gf/q*dt, vr=s.vx*sz-s.vz*sx-9.81*gr/q*dt*.35; const v0=Math.hypot(vf,vr),r2=vr*Math.exp(-(s.brake?2.4:5.5)*dt),kept=Math.sqrt(Math.max(0,v0*v0-r2*r2)); if(Math.abs(vr)>1.6&&v0>5&&R()<dt*70)puff(2,sz*vr*.7,-sx*vr*.7,1.6); vf+=(Math.sign(vf)*kept-vf)*.8; vr=r2;
      if(s.tuck&&vf<4.2&&vf>-1)vf+=3.4*dt; const dec=((s.tuck?.0068:.0125)*vf*vf+.34+Math.abs(s.steer)*v0*.06+(s.brake?6.5:0)+(d>306?5:0)+(frozen?6:0)+(groomed(d,s.z)<.5?.9+.05*Math.abs(vf):0))*dt; vf=Math.abs(vf)<=dec?0:vf-Math.sign(vf)*dec; if(vf<-.4)s.h+=Math.sign(gr||1)*-1.8*dt;
      if(s.brake&&v0>4&&R()<dt*60)puff(2,s.vx*.5,s.vz*.5,1.3); s.vx=vf*sx+vr*sz; s.vz=vf*sz-vr*sx; }
    else { s.h+=s.steer*3.6*dt; s.spin+=s.steer*3.6*dt; s.airT+=dt; }
    s.x+=s.vx*dt; s.z+=s.vz*dt; { const D=X0-s.x,lim=D>288?73:flat(D)+20; if(D<3){s.x=gx(3);s.vx=Math.min(0,s.vx);} if(D>END){s.x=gx(END);s.vx=0;s.vz*=.9;} if(Math.abs(s.z)>lim){s.z=Math.sign(s.z)*lim;s.vz*=-.2;} }
    for(const t of around(s.x,s.z)){ const dx=s.x-t.x,dz=s.z-t.z,l=Math.hypot(dx,dz),r=t.r+.35; if(l<r&&s.y-ground(t.x,t.z)<4){ const nx=dx/(l||1),nz=dz/(l||1),vn=s.vx*nx+s.vz*nz; s.x=t.x+nx*r; s.z=t.z+nz*r; if(vn<0){s.vx-=vn*1.2*nx;s.vz-=vn*1.2*nz;if(-vn>4.5)crash(true);} } }
    for(const p of solids) if(p.box){ const dx=s.x-p.x,dz=s.z-p.z,ox=p.box[0]+.4-Math.abs(dx),oz=p.box[1]+.4-Math.abs(dz); if(ox>0&&oz>0){ if(ox<oz){s.x+=Math.sign(dx)*ox;s.vx=0;}else{s.z+=Math.sign(dz)*oz;s.vz=0;} } }
    const gy=surf(s.x,s.z); if(!s.air){ const y1=s.y+s.vy*dt-4.905*dt*dt; if(y1>gy+.022&&speed()>4&&!frozen)take(y1,s.vy); else {s.vy=clamp((gy-s.y)/dt,-30,12);s.y=gy;} }
    else { s.vy-=9.81*dt; s.y+=s.vy*dt; if(s.y<=gy)land(gy); }
    if(run.t>=0){ run.t+=dt; const D=X0-s.x; RUNS.forEach((r,i)=>{if(D>70&&D<280&&Math.abs(s.z-r.c(D))<r.w+4)run.near[i]+=dt;}); while(run.next<GATES.length&&D>=GATES[run.next].d){ if(Math.abs(s.z-GATES[run.next].z)<3.3)run.gates++; run.next++; }
      if(D>=FINISH){ const n=run.near.indexOf(Math.max(...run.near)),r={run:RUNS[n],i:n,time:run.t,gates:n===1?run.gates:null}; run.last=r; run.t=-1; emit('finish',r); } }
    else if(X0-s.x>=START&&d<START){ reset(); run.t=0; } }
  function take(y,vy){ s.air=true; s.airT=0; s.spin=0; s.jx=s.x; s.jz=s.z; s.y=y; s.vy=vy; s.kick=null; tl=null; }
  function land(gy){ const e=.6,fall=((ground(s.x+e,s.z)-ground(s.x-e,s.z))*s.vx+(ground(s.x,s.z+e)-ground(s.x,s.z-e))*s.vz)/(2*e)-s.vy; s.air=false; s.y=gy; s.vy+=fall; if(s.airT<.3)return; const v=speed(),off=v>3?wrap(s.h-Math.atan2(s.vx,s.vz)):0,a=Math.abs(off); puff(Math.min(40,8+fall*4),s.vx*.4,s.vz*.4,1.8);
    if(fall>16||a>1&&a<2.15&&v>6){crash(true);return;} if(a>=2.15)s.h+=Math.PI; if(s.airT>.55)emit('land',{m:Math.hypot(s.x-s.jx,s.z-s.jz),turns:Math.floor((Math.abs(s.spin)+.7)/(2*Math.PI))}); }
  function jump(){ if(s.air||s.down>0||s.ride>=0)return; take(s.y+.03,clamp(s.vy,-20,6)+4.8); }
  function step(dt,inp){ if(s.ride>=0){ const p=chairAt(s.ride); s.x=p.x;s.y=p.y-2.75;s.z=p.z;s.h=Math.PI/2;s.vx=s.vz=0; if(!p.up||p.q>.487){start(20);emit('top');} }
    else { const n=Math.max(1,Math.ceil(dt/.0085)); for(let i=0;i<n;i++)sub(dt/n,inp); if(!s.air&&s.down<=0&&speed()>.6&&(!tl||Math.hypot(tl.x-s.x,tl.z-s.z)>.55))track(); }
    for(let i=0;i<NP;i++){const p=pv[i];if(p.l<=0)continue;p.l-=dt;if(p.l<=0){pp[i*3+1]=-99;continue;}p.y-=6*dt;pp[i*3]+=p.x*dt;pp[i*3+1]+=p.y*dt;pp[i*3+2]+=p.z*dt;} pg.attributes.position.needsUpdate=true; pose(dt); }
  function pose(dt){ me.position.set(s.x,s.y,s.z); const sx=Math.sin(s.h),sz=Math.cos(s.h),e=.7,gf=(ground(s.x+sx*e,s.z+sz*e)-ground(s.x-sx*e,s.z-sz*e))/(2*e),gr=(ground(s.x+sz*e,s.z-sx*e)-ground(s.x-sz*e,s.z+sx*e))/(2*e),k=dt?1-Math.exp(-dt*12):1,on=!s.air&&s.ride<0; const px=on?-Math.atan(gf):s.air?.12:0,rz=on?Math.atan(gr):0; me.rotation.x+=(px-me.rotation.x)*k; me.rotation.z+=((s.down>0?1.35:rz)-me.rotation.z)*k; me.rotation.y=s.h;
    const lean=-s.steer*Math.min(.5,speed()*.035)-rz*.8; body.rotation.z+=((on?lean:0)-body.rotation.z)*k; body.rotation.x+=((s.tuck?.3:s.brake?-.18:0)-me.rotation.x*.25-body.rotation.x)*k; paint(); }
  function camera(cam,view,dt,still){ const v=speed(),snap=!camP; let P,T; if(s.ride>=0){ P=new THREE.Vector3(s.x+5.2,s.y+2.9,s.z-3.6); T=new THREE.Vector3(s.x-9,s.y-1.2,s.z+1.5); if(view.yaw||view.pitch){const a=Math.atan2(P.x-s.x,P.z-s.z)+view.yaw;P.x=s.x+Math.sin(a)*6.3;P.z=s.z+Math.cos(a)*6.3;P.y+=view.pitch*5;T.set(s.x-Math.sin(a)*9,s.y-1.2,s.z-Math.cos(a)*9);} }
    else { const want=v>2.5?Math.atan2(s.vx,s.vz):s.h; camH+=wrap(want-camH)*(dt?1-Math.exp(-dt*3.4):1); const a=camH+view.yaw,D=6.4+v*.05,sx=Math.sin(a),sz=Math.cos(a),px=s.x-sx*D,pz=s.z-sz*D,gy=ground(s.x,s.z); P=new THREE.Vector3(px,Math.max(s.y+2.5,ground(px,pz)+1.7)+view.pitch*5,pz); T=new THREE.Vector3(s.x+sx*6,s.y+1+(ground(s.x+sx*6,s.z+sz*6)-gy)*.75,s.z+sz*6); }
    if(snap){camP={p:P.clone(),t:T.clone()};} else {const k=1-Math.exp(-dt*(s.ride>=0?20:11));camP.p.lerp(P,k);camP.t.lerp(T,k);} cam.position.copy(camP.p); cam.lookAt(camP.t); const f=still?58:58+Math.min(15,v*.6); fov+=(f-fov)*(snap?1:1-Math.exp(-dt*3)); if(Math.abs(cam.fov-fov)>.05){cam.fov=fov;cam.updateProjectionMatrix();} }
  const atBase=()=>X0-s.x>300&&speed()<3.5&&s.down<=0&&!s.air;
  function ride(){ if(s.ride>=0||!atBase())return false; let best=0,bq=9; for(let i=0;i<NC;i++){const q=(phase+i/NC)%1;if(q>.012&&q<bq){bq=q;best=i;}} phase=((.014-best/NC)%1+1)%1; setChairs(); s.ride=best; camP=null; tl=null; reset(); return true; }
  let lastT=null; const tick=t=>{ const dt=lastT===null?0:clamp(t-lastT,0,.05); lastT=t; phase=(phase+dt*(s.ride>=0&&api.active?14:3.2)/(2*LEN))%1; setChairs(); for(const o of folk){ if(api.active&&Math.hypot(o.x-s.x,o.z-s.z)<2.4&&o.d<X0-s.x)continue; glide(o,dt); } if(!api.active)paint(); };

  // plan des pistes, vu du pied de la montagne
  function draw(c){ const r=c.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio),w=Math.round(r.width*dpr); if(!w)return; if(c.width!==w||c.height!==w){c.width=c.height=w;} const q=c.getContext('2d'),k=w/430; q.setTransform(1,0,0,1,0,0); q.fillStyle='#cfe3d6'; q.fillRect(0,0,w,w); q.setTransform(k,0,0,k,w/2,w/2); q.translate(0,-172); q.lineCap=q.lineJoin='round'; const line=(f,a,e)=>{q.beginPath();for(let d=a;d<=e;d+=6)q[d===a?'moveTo':'lineTo'](f(d),d);q.stroke();};
    q.fillStyle='#fff'; q.beginPath(); q.ellipse(0,10,40,24,0,0,7); q.ellipse(0,326,80,26,0,0,7); q.fill(); for(const r of RUNS){q.strokeStyle='#fff';q.lineWidth=26;line(r.c,18,312);} for(const r of RUNS){q.strokeStyle=r.color;q.lineWidth=8;line(r.c,24,306);} q.strokeStyle='#d92f27';q.lineWidth=4;q.setLineDash([9,9]);line(liftZ,LT.d,LB.d);q.setLineDash([]);
    q.fillStyle='#e8542f';q.strokeStyle='#fff';q.lineWidth=6;q.beginPath();q.arc(s.z,X0-s.x,13,0,7);q.fill();q.stroke(); }
  const api={woods,g,me,s,run,trees,folk,solids,tick,start,step,jump,ride,camera,draw,atBase,on:null,active:false,speed,cable,LEN,riding:()=>s.ride>=0,
    show:on=>{api.active=on;me.visible=on;if(!on)s.ride=-1;}, d:()=>X0-s.x, liftZ,
    prompt:()=>s.ride>=0?'Arriver tout de suite au sommet':atBase()?'Prendre le télésiège':null,
    light:sun=>{sun.position.set(s.x+SUN.x*1.6,s.y+SUN.y*1.6,s.z+SUN.z*1.6);sun.target.position.set(s.x-6,s.y,s.z);} };
  start(); return api;
}
