import * as THREE from 'three';
import { NOISE, TBN, uni as town, layers, NIGHT } from './matter.js';
import { GL, SURF } from './disco.js';
/* L'intérieur des maisons: matières photographiées (CC0), lumière du jour calculée à partir des vraies fenêtres de chaque pièce,
   ombres douces sous les meubles (champ de distances), reflets de la pièce, et la vraie rue photographiée derrière les vitres. */
export const H={paint:1,wall:2,ceil:3,oak:4,board:5,wood:6,grain:7,linen:8,cord:9,shag:10,marble:11,dark:12,leather:13,tile:14,check:15,cement:16,slate:17,terrazzo:18,wicker:19,steel:20,chrome:21,brass:22,china:23,gloss:24,lamp:25,leaf:26,paper:27,brick:28,stone:29,concrete:30,plank:31,log:32,plastic:33,drape:34,mirror:35,sheet:36,lath:37,pine:38,round:39,terra:40,beton:41};
//        couche (16 et plus: bandes du village), taille en m, couleur, relief, rugosité, métal, rugosité moyenne de l'image
const T={1:[16,1.6,0,.04,.40,0,.6],2:[16,1.5,.10,.14,.86,0,.6],3:[16,1.1,.05,.2,.95,0,.6],4:[0,2.4,1,2.2,.33,0,.35],5:[1,2.5,.85,1.6,.52,0,.60],6:[2,1.15,.8,1.6,.40,0,.33],7:[15,1.05,.85,1,.42,0,.50],8:[3,.30,.42,.55,.94,0,.73],9:[4,.36,.55,1.2,.92,0,.74],10:[5,.5,.55,1.1,1,0,.88],11:[6,1.7,1,.4,.12,0,.07],12:[7,1.7,1,.4,.12,0,.10],13:[8,.55,.9,1.1,.42,0,.40],14:[9,.8,1,1,.12,0,.05],15:[10,1.8,1,.5,.16,0,.09],16:[11,.8,1,.5,.5,0,.54],17:[12,1.9,1,1,.68,0,.75],18:[13,1.3,1,.5,.24,0,.28],19:[14,.42,.9,1.3,.6,0,.49],20:[16,.9,.05,.02,.30,1,.6],21:[16,1,0,0,.07,1,.6],22:[16,1,0,0,.24,1,.6],23:[16,1,0,0,.09,0,.6],24:[16,1,0,0,.07,0,.6],25:[16,1,0,0,.6,0,.6],26:[16,.4,0,.12,.45,0,.6],27:[16,.5,.12,.1,.85,0,.6],28:[18,1.5,.85,1.1,.9,0,.9],29:[19,2.2,1,1.2,.92,0,.9],30:[24,2.4,.7,.5,.85,0,.8],31:[23,.72,1,1,.7,0,.8],32:[22,1.9,.9,1,.7,0,.8],33:[16,.8,0,.05,.5,0,.6],34:[3,.34,.32,.45,.95,0,.73],35:[16,1,0,0,.03,1,.6],36:[3,.5,.14,.3,.95,0,.73],37:[23,.72,.22,.9,.75,0,.8],38:[23,.9,.42,1,.62,0,.8],39:[22,1.9,.50,1,.62,0,.8],40:[13,1.3,.26,.4,.26,0,.28],41:[24,2.4,.40,.35,.52,0,.8]}, N=42;
const NR=15,NP=40,NL=34, arr=(i,f=v=>v)=>`float[${N}](${Array.from({length:N},(_,k)=>f((T[k]||T[1])[i]).toFixed(4)).join(',')})`;
export const uh={ tIn:{value:null},tInR:{value:null},tDet:town.tDet,tRel:town.tRel,uSd:{value:null},uSo:{value:new THREE.Vector3()},uSs:{value:new THREE.Vector3(1,1,1)},uOut:{value:null},uOR:{value:new THREE.Vector4(1,0,0,0)},uLC:{value:new THREE.Color(1,.74,.46)},uRn:{value:1},uWD:{value:new THREE.Vector2(1,1)},uTab:{value:null} };
const TAB=new Float32Array(NP*10*4),tab=new THREE.DataTexture(TAB,NP,10,THREE.RGBAFormat,THREE.FloatType); uh.uTab.value=tab;
const even=(r,g,b,n)=>{const d=new Uint8Array(4*n);for(let i=0;i<n;i++)d.set([r,g,b,255],i*4);const t=new THREE.DataArrayTexture(d,1,1,n);t.format=THREE.RGBAFormat;t.needsUpdate=true;return t;}; uh.tIn.value=even(102,102,102,16); uh.tInR.value=even(128,128,140,16); // en attendant les vraies textures
let ready=null; const small=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;
export const loadHome=()=>ready??=Promise.allSettled([layers('textures/dedans.jpg',true,small?384:0),layers('textures/dedans-relief.jpg',false,small?384:0)]).then(([a,b])=>{ if(a.value)uh.tIn.value=a.value; if(b.value)uh.tInR.value=b.value; if(!a.value||!b.value)ready=null; });

const ROW={RB:0,RW:1,RC:2,RA:3,RF:4,RL:5,PA:6,PB:7,PC:8,LP:9},fromTab=t=>t.replace(/\bu(RB|RW|RC|RA|RF|RL|PA|PB|PC|LP)\[([^\]]+)\]/g,(m,n,i)=>`texelFetch(uTab,ivec2(${i},${ROW[n]}),0)`);
const LIGHT=fromTab(`precision highp sampler2DArray;precision highp sampler3D;
uniform sampler2DArray tDet,tRel,tIn,tInR;uniform sampler2D uTab;uniform sampler3D uSd;uniform samplerCube uOut;uniform vec3 uSo,uSs,uLC;uniform vec4 uOR;uniform int uRn;uniform vec2 uWD;
flat varying vec4 vMat;varying vec2 vUvm;varying vec3 vWp;varying vec3 vWn;
const float LAY[${N}]=${arr(0)},SCL[${N}]=${arr(1,v=>1/v)},AMT[${N}]=${arr(2)},NST[${N}]=${arr(3)},ROU[${N}]=${arr(4)},MET[${N}]=${arr(5)},AVG[${N}]=${arr(6)};
int roomAt(vec3 p){for(int i=0;i<uRn;i++){vec4 b=uRB[i];if(p.x>=b.x&&p.z>=b.y&&p.x<b.z&&p.z<b.w)return i;}return 0;}
float sd(vec3 p){return texture(uSd,(p-uSo)*uSs).r*.64;}
// ombre de contact: distance aux meubles le long de la normale; puis coins de la pièce
float occl(vec3 p,vec3 n){float o=0.,w=1.;for(int i=1;i<=4;i++){float h=.03+.115*float(i);o+=w*max(0.,h*.90-sd(p+n*h)-.012);w*=.66;}return clamp(1.-o*1.35,.20,1.);}
float corner(vec3 p,vec3 n,int k){vec4 b=uRB[k];vec3 lo=max(p-vec3(b.x+.07,0.,b.y+.07),0.),hi=max(vec3(b.z-.07,uRF[k].w,b.w-.07)-p,0.),o=(exp(-lo*3.4)+exp(-hi*3.4))*(1.-abs(n))*.27;return (1.-o.x)*(1.-o.y)*(1.-o.z);}
// lumière reçue d'un rectangle lumineux (fenêtre ou porte ouverte)
vec3 edgeF(vec3 a,vec3 b){float x=dot(a,b),y=abs(x),v=(.8543985+(.4965155+.0145206*y)*y)/(3.4175940+(4.1616724+y)*y);return cross(a,b)*(x>0.?v:.5*inversesqrt(max(1.-x*x,1e-7))-v);}
float rectF(vec3 p,vec3 n,vec3 c,vec3 ex,vec3 ey){vec3 a=normalize(c-ex-ey-p),b=normalize(c+ex-ey-p),d=normalize(c+ex+ey-p),e=normalize(c-ex+ey-p),f=edgeF(a,b)+edgeF(b,d)+edgeF(d,e)+edgeF(e,a);if(dot(f,c-p)<0.)f=-f;float l=length(f);return max((l*l+dot(f,n))/(l+1.),0.);}
float shade(vec3 p,vec3 q){vec3 d=q-p;float L=length(d),t=.10,r=1.;d/=L;for(int i=0;i<7;i++){float h=sd(p+d*t);r=min(r,mix((h+.02)*2.3/t,1.,smoothstep(.34,.60,h)));t+=clamp(h,.10,.48);if(t>L-.2||r<.04)break;}return clamp(r,.0,1.);}
vec3 homeLight(vec3 p,vec3 n,vec3 g,int k,float ao){vec4 A=uRA[k];vec3 q=p+g*.05,e=A.rgb*mix(uRF[k].rgb,vec3(1.04),n.y*.5+.5)*ao;int s=int(uRC[k].w+.5),c=int(A.w+.5);
 for(int i=s;i<s+c;i++){vec4 a=uPA[i],b=uPB[i];vec3 ex=a.w<.5?vec3(b.x,0.,0.):vec3(0.,0.,b.x);float f=rectF(q,n,a.xyz,ex,vec3(0.,b.y,0.));if(f>.0006){vec3 m=abs(ex)+vec3(0.,b.y,0.);if(b.z>.5)f*=shade(q,a.xyz+clamp(q-a.xyz,-m,m)*.55);e+=uPC[i].rgb*f*mix(ao,1.,.45);}}
 int l=int(uRL[k].x+.5),m=int(uRL[k].y+.5);for(int i=l;i<l+m;i++){vec3 d=uLP[i].xyz-q;float r2=dot(d,d);e+=uLC*uLP[i].w*max(dot(n,d)*inversesqrt(r2)*.8+.2,0.)/(r2+.14)*ao;}return e;}
vec3 outAt(vec3 d,float lod){return min(textureLod(uOut,vec3(d.x*uOR.x+d.z*uOR.y,d.y,d.z*uOR.x-d.x*uOR.y),lod).rgb*uOR.z,vec3(2.6));}
// ce que voit un rayon dans la pièce: murs, plafond, plancher, fenêtres et lampes, plus flou si la surface est mate
vec3 homeRefl(vec3 p,vec3 r,float ro,int k){vec3 A=uRA[k].rgb;if(ro>.72)return A*.8;vec4 B=uRB[k];float Ht=uRF[k].w;r+=vec3(1e-5);
 vec3 t3=vec3(((r.x>0.?B.z:B.x)-p.x)/r.x,((r.y>0.?Ht:0.)-p.y)/r.y,((r.z>0.?B.w:B.y)-p.z)/r.z);float t=max(min(t3.x,min(t3.y,t3.z)),0.);
 vec3 up=A*.92,dn=uRF[k].rgb*A*.62,wl=uRW[k].rgb*A*1.05;float hy=p.y+r.y*t,sf=.02+ro*.9;vec3 c=mix(dn,wl,smoothstep(-sf,sf,hy-.02));c=mix(c,up,smoothstep(-sf,sf,hy-Ht+.02));
 int s=int(uRC[k].w+.5),n=int(uRA[k].w+.5);for(int i=s;i<s+n;i++){vec4 a=uPA[i],b=uPB[i];float dz=a.w<.5?(a.z-p.z)/r.z:(a.x-p.x)/r.x;if(dz>0.){vec3 h=p+r*dz-a.xyz;float u=a.w<.5?h.x:h.z,w=.015+ro*ro*dz*2.4;float m=smoothstep(w,-w,abs(u)-b.x)*smoothstep(w,-w,abs(h.y)-b.y);if(m>.001)c=mix(c,b.z>.5?(uOR.z>0.?outAt(r,ro*8.)*1.5:uPC[i].rgb*.4):uPC[i].rgb*.8,m);}}
 int l=int(uRL[k].x+.5),q=int(uRL[k].y+.5);for(int i=l;i<l+q;i++){vec3 d=uLP[i].xyz-p;float b=dot(d,r);if(b>0.){float m=length(d-r*b),w=.09+ro*b*.8;c+=uLC*min(uLP[i].w*2.2,1.8)*smoothstep(w,w*.35,m)*.10/(.10+ro*ro*b);}}return c;}
vec3 envB(vec3 f0,float ro,float nv){vec4 r=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return f0*(-1.04*a+r.z)+(1.04*a+r.w);}\n`);
const DISCO='#define vWP vWp\n#define vWN vWn\n'+GL.replace('varying vec3 vWP,vWN;','')+SURF+`vec3 spots(vec3 p,vec3 n){vec3 c=vec3(0.);for(int i=0;i<3;i++){float a=uT*.35+float(i)*2.094;vec3 d=vec3(uPole.x+sin(a)*3.,1.7,uPole.z+cos(a)*2.6)-p;float r=dot(d,d);c+=dhue(float(i)/3.+uT*.045)*max(dot(n,d)*inversesqrt(r),0.)/(r+.12);}return c*uOn*(2.1+.7*uBeat);}\n`;

/* La matière commune. opts.id: matière quand le sommet n'en porte pas; opts.glass: vitre (seulement des reflets) */
export function homeMat(U,opts={}){ const m=new THREE.MeshStandardMaterial({vertexColors:!opts.plain,roughness:1,metalness:0,...opts.mat}),def=opts.id||0; if(opts.glass)Object.assign(m,{transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uh,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMat;attribute vec2 aUv;flat varying vec4 vMat;varying vec2 vUvm;varying vec3 vWp;varying vec3 vWn;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>\n vMat=aMat;${def?`if(vMat.x<.5){vMat.x=${def.toFixed(1)};vMat.z=255.;}`:''} { vec4 wq=modelMatrix*vec4(transformed,1.); vWp=wq.xyz; vWn=mat3(modelMatrix)*objectNormal; } vUvm=${opts.plain?'abs(vWn.y)>.5?vWp.xz:abs(vWn.x)>.5?vWp.zy:vWp.xy':'aUv/256.'};`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+LIGHT+NOISE+TBN+DISCO)
      .replace('#include <color_fragment>',fromTab(`#include <color_fragment>
 int mid=int(vMat.x+.5); vec3 WN=normalize(vWn)*(gl_FrontFacing?1.:-1.); vec2 uvm=vUvm; vec3 rp=vWp+WN*.08; rp.xz=clamp(rp.xz,vec2(.02),uWD-.02); int rk=roomAt(rp);
 if(mid==2){ uvm=vec2(abs(WN.x)>.5?vWp.z:vWp.x,vWp.y); int ai=int(uRW[rk].w+.5); bool on=ai==1&&WN.x>.5||ai==2&&WN.x<-.5||ai==3&&WN.z>.5||ai==4&&WN.z<-.5; diffuseColor.rgb=on?uRC[rk].rgb:uRW[rk].rgb; if(vWp.y<uRL[rk].z&&abs(WN.y)<.5){mid=14;diffuseColor.rgb=vec3(.92);} }
 else if(mid>27&&mid<33||mid>36)uvm=abs(WN.x)>.6?vWp.zy:abs(WN.z)>.6?vWp.xy:vWp.xz;
 vec2 muv=uvm*SCL[mid]; vec3 md,mr; if(LAY[mid]<15.5){md=texture(tIn,vec3(muv,LAY[mid])).rgb*2.5;mr=texture(tInR,vec3(muv,LAY[mid])).rgb;}else{md=texture(tDet,vec3(muv,LAY[mid]-16.)).rgb*2.5;mr=texture(tRel,vec3(muv,LAY[mid]-16.)).rgb;}
 diffuseColor.rgb*=mix(vec3(1.),md,AMT[mid]); float mrou=clamp(ROU[mid]+(mr.z-AVG[mid])*.8,.03,1.),mmet=MET[mid]; vec2 mnx=(mr.xy*2.-1.)*NST[mid];
 if(mid==4||mid==5){float q=fbm(vWp.xz*.7);diffuseColor.rgb*=.93+.14*q;mrou=clamp(mrou+(q-.5)*.12,.05,1.);}
 if(mid==20){float q=vnoise(vec2(uvm.x*3.,uvm.y*420.))-.5;mrou+=q*.10;diffuseColor.rgb*=1.+q*.05;}
 if(mid==25)totalEmissiveRadiance+=diffuseColor.rgb*(.55+vMat.w/42.);`))
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mrou;').replace('#include <metalnessmap_fragment>','float metalnessFactor=mmet;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n if(dot(mnx,mnx)>1e-6)normal=normalize(tbnOf(-vViewPosition,normal,uvm)*vec3(mnx,1.));')
      .replace('#include <aomap_fragment>',`{ vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz),vw=normalize(cameraPosition-vWp); float ao=smoothstep(-3.2,.1,vWp.y)*mix(1.,occl(vWp,WN),${opts.glass?'0.':'1.'})*corner(vWp,WN,rk)*max(vMat.z,1.)/255.,dim=1.-.74*uOn;
 vec3 e=homeLight(vWp,nw,WN,rk,ao); if(mid==34)e=e*.75+homeLight(vWp,-nw,-WN,rk,1.)*.62; if(mid==26)e+=homeLight(vWp,-nw,-WN,rk,ao)*.4; e*=dim; if(uOn>.001)e+=discoLight()*.85+spots(vWp,nw)*ao;
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-mmet)*e; vec3 r=reflect(-vw,nw); r=normalize(mix(r,nw,mrou*mrou*.6)); float open=clamp(.35+sd(vWp+WN*.05+r*.32)/.30,0.,1.);
 vec3 spec=homeRefl(vWp+WN*.02,r,mrou,rk)*envB(mix(vec3(.04),diffuseColor.rgb,mmet),mrou,clamp(abs(dot(nw,vw)),.02,1.))*open*mix(1.,ao,.5)*dim; reflectedLight.indirectSpecular+=spec; ${opts.glass?'diffuseColor.a=.05;reflectedLight.directDiffuse=reflectedLight.indirectDiffuse=vec3(0.);':''} }`); };
  m.customProgramCacheKey=()=>'dedans'+def+(opts.glass?'v':'')+(opts.plain?'p':''); return m; }

/* Champ de distances aux meubles, une case par 10 cm: boxes = [x0,x1,y0,y1,z0,z1] */
export function field(boxes,W,Ht,D){ const c=.1,M=.64,nx=Math.ceil(W/c)+1,ny=Math.ceil(Ht/c)+1,nz=Math.ceil(D/c)+1,a=new Uint8Array(nx*ny*nz).fill(255),lo=(v,n)=>Math.max(0,Math.min(n-1,Math.floor((v-M)/c))),hi=(v,n)=>Math.max(0,Math.min(n-1,Math.ceil((v+M)/c)));
  for(const [x0,x1,y0,y1,z0,z1] of boxes){ const i0=lo(x0,nx),i1=hi(x1,nx),j0=lo(y0,ny),j1=hi(y1,ny),k0=lo(z0,nz),k1=hi(z1,nz); for(let k=k0;k<=k1;k++){const z=k*c,dz=Math.max(0,z0-z,z-z1),zz=dz*dz;for(let j=j0;j<=j1;j++){const y=j*c,dy=Math.max(0,y0-y,y-y1),yz=zz+dy*dy;if(yz>M*M)continue;let q=(k*ny+j)*nx+i0;for(let i=i0;i<=i1;i++,q++){const x=i*c,dx=x<x0?x0-x:x>x1?x-x1:0,d=dx*dx+yz;if(d<M*M){const v=Math.sqrt(d)/M*255;if(v<a[q])a[q]=v;}}}} }
  const t=new THREE.Data3DTexture(a,nx,ny,nz); t.format=THREE.RedFormat; t.type=THREE.UnsignedByteType; t.minFilter=t.magFilter=THREE.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; return {t,o:[-.5*c,-.5*c,-.5*c],s:[1/(nx*c),1/(ny*c),1/(nz*c)]}; }

/* Lumière d'un étage. rooms: [{x0,x1,z0,z1,wall,accent,side,floor,tile,lamps:[[x,y,z,force]],wins:[{axis,x,y,z,w,h,k}]}]; doors: [{a,b,axis,x,y,z,w,h}] entre deux pièces */
export function solve(rooms,doors,Ht,sun,day=1){ const RHO=.60,SKY=[2.55,2.95,3.5],S=[],C=new THREE.Color(),lin=h=>{C.setHex(h);return [C.r,C.g,C.b];}; const F=rooms.map(r=>{ const w=r.x1-r.x0,d=r.z1-r.z0,A=2*(w*d+w*Ht+d*Ht),f=[0,0,0]; r.A=A; for(const q of r.wins){ const n=q.axis?[q.k,0]:[0,q.k],c=Math.max(0,sun.x*n[0]+sun.z*n[1]),a=q.w*q.h, L=SKY.map((v,i)=>v*day*(1+c*[.55,.42,.25][i])); q.L=L; for(let i=0;i<3;i++)f[i]+=a*(L[i]*.8+c*day*[3.6,3.0,2.2][i]*.55); } for(const l of r.lamps||[])for(let i=0;i<3;i++)f[i]+=l[3]*[1,.74,.46][i]*5.2; return f; });
  let B=F.map((f,i)=>f.map(v=>v/(rooms[i].A*(1-RHO)))); for(let it=0;it<5;it++)B=F.map((f,i)=>{const o=[...f];for(const q of doors){const j=q.a===i?q.b:q.b===i?q.a:-1;if(j<0)continue;const a=q.w*q.h;for(let c=0;c<3;c++)o[c]+=a*(B[j][c]-B[i][c]*.6);}return o.map(v=>Math.max(.02,v/(rooms[i].A*(1-RHO))));});
  let p=0,l=0; const E=[]; rooms.forEach((r,i)=>{ const amb=B[i].map((v,c)=>v*RHO*1.05+.035+(r.glow||0)*[1,.94,.86][c]), W=lin(r.wall),K=lin(r.accent??r.wall),f=lin(r.floor); const list=[...r.wins.map(q=>({a:[q.x,q.y,q.z,q.axis],b:[q.w/2,q.h/2,1,0],c:q.L})),...doors.filter(q=>q.a===i||q.b===i).map(q=>({q,j:q.a===i?q.b:q.a})).map(({q,j})=>({a:[q.x,q.y,q.z,q.axis],b:[q.w/2,q.h/2,0,0],c:B[j].map(v=>v*.95)})).sort((x,y)=>y.b[0]*y.c[1]-x.b[0]*x.c[1]).slice(0,4)];
    S.push({RB:[r.x0,r.z0,r.x1,r.z1],RW:[...W,r.side||0],RC:[...K,p],RA:[...amb,list.length],RF:[...f.map(v=>Math.min(1,.35+v*1.1)),r.H||Ht],RL:[l,(r.lamps||[]).length,r.tile||0,0]}); p+=list.length; l+=(r.lamps||[]).length; E.push(list); });
  return {S,P:E.flat(),L:rooms.flatMap(r=>r.lamps||[])}; }
export function apply(q,f,W,D){ const n=Math.min(NR,q.S.length),put=(r,i,v)=>TAB.set(v,(r*NP+i)*4); TAB.fill(0); uh.uRn.value=n; uh.uWD.value.set(W,D); for(let i=0;i<n;i++)for(const k in q.S[i])put(ROW[k],i,q.S[i][k]); q.P.slice(0,NP).forEach((p,i)=>{put(6,i,p.a);put(7,i,p.b);put(8,i,p.c);}); q.L.slice(0,NL).forEach((l,i)=>put(9,i,l)); tab.needsUpdate=true; uh.uSd.value=f.t; uh.uSo.value.set(...f.o); uh.uSs.value.set(...f.s); }

/* Dehors: la rue photographiée autour de la maison, projetée sur un sol et des façades à la bonne distance pour qu'elle bouge juste quand on marche */
export function backdrop(W,D){ const n=96,P=[],ix=[],far=a=>{const s=Math.abs(Math.sin(a)),c=Math.cos(a);return Math.min(19/Math.max(s,.02),(c>0?29:36)/Math.max(Math.abs(c),.02),40);},rows=[[1,0],[4,0],[7,0],[9.6,0],[13,0],[.62,0,1],[1,0,1],[1,1.2,1],[1.01,3,1],[1.05,5.5,1],[1.2,9,1],[1.6,16,1],[2.6,34,1],[4,80,1],[4,170,1],[0,260,1]];
  for(const [r,y,k] of rows)for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,q=k?r*far(a):Math.min(r,far(a)*.6);P.push(Math.sin(a)*q,y,Math.cos(a)*q);} for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;ix.push(a,a+1,b,b,a+1,b+1);}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(ix);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,depthWrite:false,uniforms:{uOut:uh.uOut,uOR:uh.uOR,uNight:NIGHT,eye:{value:1.6}},vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 q;uniform samplerCube uOut;uniform vec4 uOR;uniform float eye,uNight;void main(){vec3 d=q-vec3(0.,eye,0.);if(q.y<.05){float m=max(abs(d.x),abs(d.z));d.xz*=max(1.,9.7/max(m,.01));}vec3 u=dFdx(d),v=dFdy(d),c=(min(texture(uOut,d+u*.36+v*.14).rgb,6.)+min(texture(uOut,d-u*.36-v*.14).rgb,6.)+min(texture(uOut,d+u*.14-v*.36).rgb,6.)+min(texture(uOut,d-u*.14+v*.36).rgb,6.))*.25*uOR.z;c=mix(c,c*.86+.10,.6*(1.-uNight));gl_FragColor=vec4(uOR.z>0.?c:mix(vec3(.80,.87,.97),vec3(.02,.03,.07),uNight),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  m.position.set(W/2,-.45,D/2); m.renderOrder=-10; m.frustumCulled=false; return m; }
/* Prend la vraie vue autour de la maison, dans l'axe de la maison; ce qui est à moins de 9 m (la maison elle-même) est ignoré */
let cube=null,probe=null; export function lookOut(renderer,scene,lot,eye,gain=.62){ if(!cube){cube=new THREE.WebGLCubeRenderTarget(small?512:1024,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});probe=new THREE.CubeCamera(9,1500,cube);} for(const c of probe.children)if(c.near!==(lot.near??9)){c.near=lot.near??9;c.far=lot.far??1500;c.updateProjectionMatrix();} probe.position.set(lot.x,eye,lot.z); probe.rotation.y=lot.ry; probe.updateMatrixWorld(true); probe.update(renderer,scene); uh.uOut.value=cube.texture; uh.uOR.value.set(1,0,gain,0); }
