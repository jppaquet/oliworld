import * as THREE from 'three';
import { Builder, G, rng } from './build.js';
import { townMat, NOISE, GLINT, TURF, warm, uni as matUni, nightly } from './matter.js';
/* La neige au sol. Une carte des hauteurs couvre tout le village: un octet par carré de 32 cm, 0 = gratté jusqu'au sol, 255 = 1,5 m.
   La même carte sert à trois choses: le relief autour du joueur, la couleur des rues au loin, et la charrue, qui déplace vraiment la neige. */
export const RES=.32; const TOP=1.5, U=255/TOP, FILM=2; // FILM: trop mince pour se voir en relief, mais le sol reste blanc
const GLSL=`uniform sampler2D sHi,sLo; uniform vec4 sBox; uniform vec2 sC;
float snowAt(vec2 p){ vec2 u=(p-sBox.xy)*sBox.zw; if(u.x<.002||u.y<.003||u.x>.998||u.y>.997) return -1.; float k=smoothstep(26.,60.,distance(p,sC)); return uSnow*${TOP.toFixed(1)}*mix(texture2D(sHi,u).r,texture2D(sLo,u).r,k); }\n`;

export function makeSnow(box,groundMap){
  const W=Math.ceil((box.x1-box.x0)/RES/4)*4, H=Math.ceil((box.z1-box.z0)/RES/4)*4, w4=W/4, h4=H/4, map=new Uint8Array(W*H), low=new Uint8Array(w4*h4), rnd=rng(912);
  const tex=(d,w,h)=>{ const t=new THREE.DataTexture(d,w,h,THREE.RedFormat); t.minFilter=t.magFilter=THREE.LinearFilter; t.unpackAlignment=1; t.generateMipmaps=false; return t; };
  const hi=tex(map,W,H), lo=tex(low,w4,h4), hiSrc=tex(map,W,H), loSrc=tex(low,w4,h4); // les deux « Src » ne vont jamais sur la carte graphique: elles servent aux mises à jour partielles
  const uni={sHi:{value:hi},sLo:{value:lo},sBox:{value:new THREE.Vector4(box.x0,box.z0,1/(W*RES),1/(H*RES))},sC:{value:new THREE.Vector2()}};
  const cx=x=>(x-box.x0)/RES-.5, cz=z=>(z-box.z0)/RES-.5, X=i=>box.x0+(i+.5)*RES, Z=j=>box.z0+(j+.5)*RES, lim=(v,m)=>v<0?0:v>m?m:v;
  // pelouse: bosses douces, en tuiles de 128 carrés
  { const T=128,tile=new Uint8Array(T*T),a=Math.PI*2/T; for(let j=0;j<T;j++)for(let i=0;i<T;i++)tile[j*T+i]=Math.round((.115+.02*Math.sin(i*a*3+Math.sin(j*a*2)*1.4)+.018*Math.sin(j*a*5+i*a*2)+rnd()*.012)*U);
    for(let j=0;j<H;j++){ const r=(j%T)*T; for(let i=0;i<W;i+=T)map.set(tile.subarray(r,r+Math.min(T,W-i)),j*W+i); } }
  // parcourt les carrés d'un rectangle tourné: f(indice, u vers la gauche, v vers l'avant)
  const each=(x,z,ry,hw,hd,f)=>{ const c=Math.cos(ry),s=Math.sin(ry),ex=Math.abs(c)*hw+Math.abs(s)*hd,ez=Math.abs(s)*hw+Math.abs(c)*hd,i0=lim(Math.floor(cx(x-ex)),W-1),i1=lim(Math.ceil(cx(x+ex)),W-1),j0=lim(Math.floor(cz(z-ez)),H-1),j1=lim(Math.ceil(cz(z+ez)),H-1);
    for(let j=j0;j<=j1;j++){ const dz=Z(j)-z; for(let i=i0;i<=i1;i++){ const dx=X(i)-x,u=dx*c-dz*s,v=dx*s+dz*c; if(u>=-hw&&u<=hw&&v>=-hd&&v<=hd)f(j*W+i,u,v); } } return [i0,j0,i1,j1]; };
  // bruit doux entre 0 et 1
  const hn=(i,j)=>{let t=Math.imul(i*374761393+j*668265263^i<<7,1274126177);return ((t^t>>>13)>>>0)/4294967296;}, vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return (hn(i,j)*(1-u)+hn(i+1,j)*u)*(1-v)+(hn(i,j+1)*(1-u)+hn(i+1,j+1)*u)*v;};
  const S={ map,W,H,uni,
    at:(x,z)=>{ if(warm())return 0; const i=Math.round(cx(x)),j=Math.round(cz(z)); return i<0||j<0||i>=W||j>=H?0:map[j*W+i]/U; },
    // bord adouci sur un carré, sinon la limite ferait des marches d'escalier
    rect(x,z,ry,hw,hd,h){ const t=h?h*U:FILM; each(x,z,ry,hw+.2,hd+.2,(k,u,v)=>{const w=Math.min(1,(Math.min(hw-Math.abs(u),hd-Math.abs(v))+.2)/.4);map[k]=map[k]*(1-w)+t*w;}); },
    ellipse(x,z,rx,rz){ each(x,z,0,rx,rz,(k,u,v)=>{if((u/rx)**2+(v/rz)**2<1)map[k]=FILM;}); },
    shoulder(x,z,ry,len){ each(x,z,ry,5.3,len/2,k=>map[k]=.09*U+rnd()*3); },
    // chaussée: asphalte dans les traces, neige tassée par plaques entre les deux; k = passage (1 = rue principale, presque nue)
    road(x,z,ry,len,k=0){ each(x,z,ry,4.2,len/2,(q,u,v)=>{const a=Math.abs(u),t=Math.min(Math.abs(a-.98),Math.abs(a-2.78)),i=q%W,j=(q-i)/W,n=vn(i*.11,j*.11)*.65+vn(i*.37+9,j*.37)*.35; map[q]=((t<.34?.004+.012*n:t<.55?.012+.02*n:.014+.05*n)*(1-.62*k)+(a>3.6?(a-3.6)*.06:0))*U+rnd()*1.6;}); },
    cross(x,z){ each(x,z,0,5.2,5.2,(k,u,v)=>{if(u*u+v*v<27){const i=k%W,j=(k-i)/W;map[k]=(.006+.034*vn(i*.13,j*.13))*U+rnd()*2;}}); },
    bank(x,z,ry,hw,hl,h){ each(x,z,ry,hw,hl,(k,u,v)=>{const q=1-(u/hw)**2-(v/hl)**2; if(q>0){const t=h*Math.pow(q,.6)*U;if(t>map[k])map[k]=t;}}); },
    // tout ce qui est pavé dans les lieux (stationnements, allées, glace) est déjà déneigé
    paved(m){ m.updateWorldMatrix(true,false); const p=m.geometry.attributes.position,I=m.geometry.index,a=[0,1,2].map(()=>new THREE.Vector3()); for(let t=0,nt=I?I.count:p.count;t<nt;t+=3){ a.forEach((v,i)=>v.fromBufferAttribute(p,I?I.getX(t+i):t+i).applyMatrix4(m.matrixWorld)); const [A,B,C]=a; if(Math.max(A.y,B.y,C.y)>.3||Math.min(A.y,B.y,C.y)<.02||Math.abs(A.y-B.y)+Math.abs(A.y-C.y)>.02)continue;
        const D=(B.x-A.x)*(C.z-A.z)-(C.x-A.x)*(B.z-A.z); if(Math.abs(D)<.05)continue; const i0=lim(Math.floor(cx(Math.min(A.x,B.x,C.x))),W-1),i1=lim(Math.ceil(cx(Math.max(A.x,B.x,C.x))),W-1),j0=lim(Math.floor(cz(Math.min(A.z,B.z,C.z))),H-1),j1=lim(Math.ceil(cz(Math.max(A.z,B.z,C.z))),H-1),e=.35*Math.max(Math.hypot(B.x-A.x,B.z-A.z),Math.hypot(C.x-A.x,C.z-A.z))/Math.abs(D);
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const x=X(i),z=Z(j),b=((x-A.x)*(C.z-A.z)-(C.x-A.x)*(z-A.z))/D,c=((B.x-A.x)*(z-A.z)-(x-A.x)*(B.z-A.z))/D; if(b>-e&&c>-e&&b+c<1+e)map[j*W+i]=FILM; } } } };
  const lower=(i0,j0,i1,j1)=>{ for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ let s=0; for(let b=0;b<4;b++){const r=(j*4+b)*W+i*4;s+=map[r]+map[r+1]+map[r+2]+map[r+3];} low[j*w4+i]=s/16; } };
  S.done=()=>{ lower(0,0,w4-1,h4-1); hi.needsUpdate=lo.needsUpdate=true; };

  /* ---------- salissures et ombres de contact: un point par 64 cm; rouge = sel et gadoue, vert = pied des murs ---------- */
  const W2=W/2,H2=H/2,mk=new Uint8Array(W2*H2*2),X2=i=>box.x0+(i+.5)*RES*2,Z2=j=>box.z0+(j+.5)*RES*2, each2=(x,z,ry,hw,hd,f)=>{ const c=Math.cos(ry),s=Math.sin(ry),ex=Math.abs(c)*hw+Math.abs(s)*hd,ez=Math.abs(s)*hw+Math.abs(c)*hd,q=RES*2,i0=lim(Math.floor((x-ex-box.x0)/q),W2-1),i1=lim(Math.ceil((x+ex-box.x0)/q),W2-1),j0=lim(Math.floor((z-ez-box.z0)/q),H2-1),j1=lim(Math.ceil((z+ez-box.z0)/q),H2-1); for(let j=j0;j<=j1;j++){const dz=Z2(j)-z;for(let i=i0;i<=i1;i++){const dx=X2(i)-x,u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)<=hw&&Math.abs(v)<=hd)f((j*W2+i)*2,u,v);}} };
  // k: 0 à 1; fondu sur `soft` mètres autour du rectangle
  S.dirt=(x,z,ry,hw,hd,k,soft=2)=>each2(x,z,ry,hw+soft,hd+soft,(q,u,v)=>{const d=Math.hypot(Math.max(0,Math.abs(u)-hw),Math.max(0,Math.abs(v)-hd)),t=k*Math.max(0,1-d/soft)*255;if(t>mk[q])mk[q]=t;});
  S.shade=(x,z,ry,hw,hd,k=1,soft=2.2)=>each2(x,z,ry,hw+soft,hd+soft,(q,u,v)=>{const d=Math.hypot(Math.max(0,Math.abs(u)-hw),Math.max(0,Math.abs(v)-hd)),t=k*Math.max(0,1-d/soft)**1.6*255;if(t>mk[q+1])mk[q+1]=t;});
  S.spot=(x,z,r,k=.8)=>each2(x,z,0,r,r,(q,u,v)=>{const t=k*Math.max(0,1-Math.hypot(u,v)/r)*255;if(t>mk[q+1])mk[q+1]=t;});
  const mt=new THREE.DataTexture(mk,W2,H2,THREE.RGFormat); mt.minFilter=mt.magFilter=THREE.LinearFilter; mt.unpackAlignment=1; mt.needsUpdate=true; uni.sMk={value:mt}; S.marks=mk;

  /* ---------- rendu ---------- */
  const MARK=`uniform sampler2D sMk; vec2 markAt(vec2 p){ vec2 u=(p-sBox.xy)*sBox.zw; return u.x<0.||u.y<0.||u.x>1.||u.y>1.?vec2(0.):texture2D(sMk,u).rg; }
// neige: blanche et bleutée, grise et brune près des rues
vec3 snowTint(vec2 p,float dirt,float sh){ float n=fbm(p*1.7),m=fbm(p*.21+3.); vec3 c=mix(vec3(.84,.865,.905),vec3(.92,.935,.955),m); float k=clamp(dirt*(.35+1.1*n)*mix(1.25,.55,smoothstep(.03,.5,sh)),0.,1.); return c*mix(vec3(1.),vec3(.46,.415,.37),k); }\n`;
  const SOIL='precision highp sampler2DArray;uniform sampler2DArray tDet,tRel;uniform float uSnow,uSea;varying vec3 vSn;\n'+GLSL+NOISE+GLINT+MARK+TURF, where='vSn=(modelMatrix*vec4(transformed,1.)).xyz;';
  // rues, entrées, trottoirs et glace: la neige qui reste les couvre par plaques
  S.street=townMat({key:'rue',turf:true,more:s=>{ Object.assign(s.uniforms,uni); s.fragmentShader=s.fragmentShader.replace('mat3 tbnOf(',GLSL+MARK+'mat3 tbnOf(').replace('float glint(',TURF+'float glint(').replace('/*sol*/',`
 { float up=step(.6,WN.y),sh=max(0.,snowAt(vWp.xz)); vec2 mk=markAt(vWp.xz); float fine=fbm(vWp.xz*2.1),wide=fbm(vWp.xz*.33+5.); mrou=clamp(mrou,.05,1.);
  if(mid==24){ float u=abs(vUvm.x),v=vUvm.y,tr=1.-smoothstep(.22,.62,min(abs(u-.98),abs(u-2.78))),aw=fwidth(vUvm.x); vec3 dry=vec3(.115,.115,.12)*mix(vec3(1.),mdet,.75),wet=vec3(.035,.036,.04)*mdet; float w=smoothstep(.40,.72,tr*.55+wide*.75)*uWet; diffuseColor.rgb=mix(dry,wet,w); mrou=mix(.86,.30,w); mnx*=1.-.65*w;
   float salt=smoothstep(.45,.85,fine*.55+wide*.45+(1.-tr)*.20)*(1.-w*.7); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.34,.35),salt*.55*vMat.w/255.*uSnow);
   float wearL=smoothstep(.30,.62,fine*.6+fbm(vWp.xz*9.)*.5),dash=step(fract(v/9.),.36),yl=(1.-smoothstep(.055,.055+aw,abs(vUvm.x)))*dash,wl=(1.-smoothstep(.05,.05+aw,abs(u-3.72)))*step(.6,vMat.w/255.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.43,.08),yl*wearL*.9); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62),wl*wearL*.75); }
  else if(uSnow<.5&&(mid==15||mid==11||mid==13||vKi>3.5)){ float dc=distance(vWp,cameraPosition);
   if(vKi>3.5){ vec2 q=vWp.xz; float a=vnoise(q*.55+uTime*vec2(.35,.22))-.5,b=vnoise(q*1.7-uTime*vec2(.5,.62))-.5,c=vnoise(q*4.6+uTime*vec2(.9,-.7))-.5; diffuseColor.rgb=mix(vec3(.018,.060,.066),vec3(.030,.082,.070),wide); mrou=.10; if(WN.y<.5)discard; mnx=vec2(a*.10+b*.09+c*.05,b*.10-a*.07+c*.06)*exp(-dc*.008); }
   else if(mid==15){ float jt=smoothstep(.985,.995,abs(fract(vUvm.y/1.6)*2.-1.)); vec3 cd=texture(tDet,vec3(vWp.xz*.42,8.)).rgb*2.5; diffuseColor.rgb=vec3(.36,.35,.335)*mix(vec3(1.),cd,.8)*(1.-.45*jt)*(.82+.3*wide); mrou=.92; mnx*=.4; }
   else if(mid==11){ diffuseColor.rgb=turf(vWp.xz,dc); mrou=.95; }
   else { diffuseColor.rgb=mix(vec3(.050,.205,.190),vec3(.060,.235,.210),fine); mrou=.7; mnx*=.3; } }
  else if(mid==13){ float dust=smoothstep(.42,.72,wide*.7+fine*.35); diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),mdet,.35),vec3(.80,.83,.88),dust*.85); mrou=mix(.12,.8,dust); }
  float cov=up*smoothstep(.013,.036,sh+(fine-.5)*.024-(mid==24?0.:.004)); diffuseColor.rgb=mix(diffuseColor.rgb,snowTint(vWp.xz,mid==13?0.:max(mk.r,.18),sh),cov); mrou=mix(mrou,.82,cov); vec3 sr=texture(tRel,vec3(vWp.xz*.42,11.)).rgb; mnx=mix(mnx,vec2(sr.x*2.-1.,sr.y*2.-1.)*.9,cov); mcov=cov; if(uSea>2.5&&vKi<3.5&&up>0.&&mid!=11){ float ed=mid==24?smoothstep(2.6,4.1,abs(vUvm.x)):.55; vec4 l=leaves(vWp.xz,(.03+.42*ed)*smoothstep(.34,.70,fbm(vWp.xz*.19+9.)),distance(vWp,cameraPosition)); diffuseColor.rgb=mix(diffuseColor.rgb,l.rgb,l.a); mrou=mix(mrou,.9,l.a); } diffuseColor.rgb*=1.-.35*mk.g; }`).replace('float ao=vMat.z>0.?vMat.z/255.:1.;','float ao=1.-.5*markAt(vWp.xz).g;'); }});
  const hook=(mat,vert,frag,normal)=>{ mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,uni,matUni); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uSnow;\n'+GLSL+'varying vec3 vSn;').replace('#include <begin_vertex>',vert).replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SOIL).replace('#include <color_fragment>','#include <color_fragment>\n float srou=.8;\n'+frag).replace('#include <roughnessmap_fragment>','float roughnessFactor=srou;').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n if(uSnow<.5){material.specularColor*=.12;material.specularF90=.10;}').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+normal)
       .replace('#include <aomap_fragment>','{ float ao=1.-.55*markAt(vSn.xz).g; reflectedLight.indirectDiffuse*=ao; reflectedLight.directSpecular+=glint(vSn,vSn-cameraPosition)*reflectedLight.directDiffuse*2.6*uSnow; }'); }; mat.customProgramCacheKey=()=>'sol'+(vert.length+frag.length); return nightly(mat); };
  // grain de la neige à deux échelles, effacé au loin; g = pente du relief
  const GRAIN=`{ float dc=distance(vSn,cameraPosition),ly=uSnow>.5?11.:14.; vec3 a=texture(tRel,vec3(vSn.xz*.45,ly)).rgb,b=texture(tRel,vec3(vSn.zx*.083+.37,ly)).rgb; vec2 d=(a.xy*2.-1.)*1.05*exp(-dc*.022)+(b.xy*2.-1.)*.75*exp(-dc*.006); normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x+d.x,1.,-g.y+d.y)),0.)).xyz); }`;
  // terrain: gazon gelé là où la pelle a gratté
  S.ground=hook(new THREE.MeshStandardMaterial({color:0xffffff}),'#include <begin_vertex>\n'+where,'float sh=snowAt(vSn.xz); vec2 mk=markAt(vSn.xz); diffuseColor.rgb=snowTint(vSn.xz,mk.r,max(sh,.1)); if(sh>=0.){ float q=fbm(vSn.xz*vec2(9.,7.)); vec3 grass=mix(vec3(.115,.105,.045),vec3(.25,.215,.12),q)*(.7+.6*fbm(vSn.xz*31.)); float k=smoothstep(.001,.010,sh+(q-.5)*.004); diffuseColor.rgb=mix(grass,diffuseColor.rgb,k); srou=mix(.95,.8,k); } if(uSnow<.5){ diffuseColor.rgb=turf(vSn.xz,distance(vSn,cameraPosition)); srou=.96; } diffuseColor.rgb*=1.-.3*mk.g;','{ vec2 g=vec2(0.); '+GRAIN+' }');
  // relief: quatre anneaux de plus en plus grossiers, centrés sur le joueur
  const mat=hook(new THREE.MeshStandardMaterial({color:0xffffff}),'vec3 transformed=position; vSn=(modelMatrix*vec4(position,1.)).xyz; vec2 bo=(vSn.xz-sBox.xy)*sBox.zw,bd=min(bo,1.-bo); float sh=max(0.,snowAt(vSn.xz))*smoothstep(.002,.008,min(bd.x,bd.y)); transformed.y+=.06*smoothstep(.002,.008,min(bd.x,bd.y))+sh; vSn.y=transformed.y;',
    'float sh=snowAt(vSn.xz); if(sh<.026) discard; vec2 mk=markAt(vSn.xz); diffuseColor.rgb=snowTint(vSn.xz,mk.r,sh)*(1.-.3*mk.g);',
    '{ float q=mix(.32,1.28,smoothstep(26.,60.,distance(vSn.xz,sC))); vec4 vo=vec4(snowAt(vSn.xz+vec2(q,0.)),snowAt(vSn.xz-vec2(q,0.)),snowAt(vSn.xz+vec2(0.,q)),snowAt(vSn.xz-vec2(0.,q))); vo=mix(vo,vec4(sh),step(vo,vec4(-.5))); vec2 g=vec2(vo.x-vo.y,vo.z-vo.w)/(2.*q); '+GRAIN+' }');
  { const p=[],ix=[]; for(let L=0;L<4;L++){ const c=RES*2**L,b=p.length/3,n=129; for(let j=0;j<n;j++)for(let i=0;i<n;i++)p.push((i-64)*c,-.008*L,(j-64)*c); for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){ if(L&&i>=33&&i<95&&j>=33&&j<95)continue; const a=b+j*n+i; ix.push(a,a+n,a+1,a+1,a+n,a+n+1); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(ix); S.mesh=new THREE.Mesh(g,mat); S.mesh.frustumCulled=false; S.mesh.receiveShadow=true; }
  const SNAP=RES*8; S.center=(x,z)=>{ x=Math.round((x-box.x0)/SNAP)*SNAP+box.x0; z=Math.round((z-box.z0)/SNAP)*SNAP+box.z0; S.mesh.position.set(x,0,z); uni.sC.value.set(x,z); };

  /* ---------- modifications en jeu ---------- */
  let D=null; const touch=(i0,j0,i1,j1)=>{ D=D?[Math.min(D[0],i0),Math.min(D[1],j0),Math.max(D[2],i1),Math.max(D[3],j1)]:[i0,j0,i1,j1]; };
  const region=new THREE.Box2(); S.flush=r=>{ if(!D)return; const a=[D[0]>>2,D[1]>>2,D[2]>>2,D[3]>>2]; lower(...a); D=null;
    region.min.set(a[0]*4,a[1]*4); region.max.set(a[2]*4+4,a[3]*4+4); r.copyTextureToTexture(hiSrc,hi,region,region.min); region.min.set(a[0],a[1]); region.max.set(a[2]+1,a[3]+1); r.copyTextureToTexture(loSrc,lo,region,region.min); };
  // une roue tasse la neige
  S.press=(x,z)=>{ if(warm())return; const i0=lim(Math.floor(cx(x-.45)),W-1),i1=lim(Math.ceil(cx(x+.45)),W-1),j0=lim(Math.floor(cz(z-.45)),H-1),j1=lim(Math.ceil(cz(z+.45)),H-1); let ch=false; for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const d=Math.hypot(X(i)-x,Z(j)-z),k=j*W+i; if(d<.45&&map[k]>5){map[k]=Math.max(5,map[k]+(5-map[k])*Math.min(1,(1-d/.45)*1.8));ch=true;} } if(ch)touch(i0,j0,i1,j1); };
  // ajoute de la neige en un point; ce qui dépasse déboule vers (ox,oz)
  const LIMIT=1.1*U, drop=(x,z,n,ox,oz)=>{ for(let k=0;k<14&&n>0;k++){ const i=Math.round(cx(x)),j=Math.round(cz(z)); if(i<0||j<0||i>=W||j>=H)return; const q=j*W+i,room=LIMIT-map[q],a=Math.min(n,room); if(a>0){const v=map[q]+a,f=Math.floor(v);map[q]=f+(Math.random()<v-f?1:0);touch(i,j,i,j);n-=a;} x+=ox*RES;z+=oz*RES; } };
  /* La pelle: (x,z) milieu de la lame, h cap, hw demi-largeur. Elle ramasse ce qui est devant, en pousse une partie et déverse le reste à droite. */
  const blade={x:0,z:0,h:0,on:false,load:0}; S.blade=blade; S.lift=()=>{blade.on=false;blade.load=0;};
  S.plow=(x,z,h,hw)=>{ const b=blade; if(warm()){S.lift();return 0;} if(!b.on||Math.hypot(x-b.x,z-b.z)>6){Object.assign(b,{x,z,h,on:true});return 0;}
    const mx=x-b.x,mz=z-b.z,fwd=mx*Math.sin(h)+mz*Math.cos(h); if(Math.abs(fwd)<.01)return 0;
    if(fwd<0){ // en reculant, le tas poussé reste sur place
      if(b.load>.04){ const s=Math.sin(b.h),c=Math.cos(b.h),n=b.load/(RES*RES)*U/90; for(let k=0;k<90;k++){const u=(Math.random()*2-1)*hw*.95,v=.25+Math.random()*.9;drop(b.x+u*c+v*s,b.z-u*s+v*c,n,s,c);} b.load=0; } Object.assign(b,{x,z,h}); return 0; }
    const n=Math.ceil(Math.hypot(mx,mz)/.16),st=Math.hypot(mx,mz)/n,dh=Math.atan2(Math.sin(h-b.h),Math.cos(h-b.h)); let got=0;
    for(let q=1;q<=n;q++){ const px=b.x+mx*q/n,pz=b.z+mz*q/n,a=b.h+dh*q/n,s=Math.sin(a),c=Math.cos(a); let sum=0; touch(...each(px,pz,a,hw+.16,.3,(k,u)=>{const v=map[k];if(v<=FILM)return;const e=(hw+.16-Math.abs(u))/.32;if(e>=1){sum+=v;map[k]=rnd()<.12?1:0;}else{const t=v*Math.pow(1-e,.27);sum+=v-t;map[k]=t;}})); // bord de la lame fondu sur un carré
     
      const vol=sum/U*RES*RES; got+=vol; b.load+=vol; const out=b.load*(1-Math.exp(-st/1.1)); b.load-=out; const m=12,each1=out/(RES*RES)*U/m; if(each1>.02)for(let k=0;k<m;k++){const u=-(hw+.2+(Math.random()+Math.random())*.62),v=-.35+Math.random()*.5;drop(px+u*c+v*s,pz-u*s+v*c,each1,-c,s);} }
    Object.assign(b,{x,z,h}); return got; };
  return S; }

/* Neige qui vole devant et à droite de la pelle, et tas qu'elle pousse. */
export function makeSpray(scene,calm){
  const N=calm?1:170,m=new THREE.InstancedMesh(G.pebble,new THREE.MeshLambertMaterial({color:0xf6f8ff,emissive:0x59617c}),N); m.frustumCulled=false; m.count=0; scene.add(m);
  const b=new Builder(),R=rng(5); for(let i=0;i<26;i++){const u=-1+2*((i*.618)%1);b.add(G.rock,u*1.32,.05+R()*.25,.1+R()*.42,.5+R()*.5,.42+R()*.42,.5+R()*.35,i%4?0xf5f7ff:0xe3e8f7,R()*3);} const pile=b.mesh(new THREE.MeshLambertMaterial({vertexColors:true}),false,true); pile.visible=false; scene.add(pile);
  const bits=[],M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),V=new THREE.Vector3(); let acc=0,size=0;
  const burst=(x,y,z,n,pw)=>{ for(let i=0;i<n&&bits.length<N;i++){const a=Math.random()*6.28,q=Math.random()*pw;bits.push({x,y,z,vx:Math.sin(a)*q,vy:1+Math.random()*pw,vz:Math.cos(a)*q,s:.05+Math.random()*.12,r:Math.random()*6});} };
  return { m,pile,bits,burst:calm?()=>{}:burst, tick(dt,o){ // o: milieu de la lame, cap, vitesse, demi-largeur, volume ramassé, tas
      if(o){ size+=((o.f>.3||o.load>.05?Math.min(1.3,Math.sqrt(o.load)*.95):0)-size)*Math.min(1,dt*8); const s=Math.sin(o.h),c=Math.cos(o.h); pile.position.set(o.x+s*.12,.06,o.z+c*.12); pile.rotation.y=o.h; pile.scale.set(1,Math.max(.01,size),.5+size*.6); pile.visible=size>.06;
        if(!calm){ acc=Math.min(14,acc+o.vol*95); while(acc>=1){ acc--; if(bits.length>=N)break; const right=Math.random()<.72,u=right?-o.hw+Math.random()*.5:(Math.random()*2-1)*o.hw,w=1.4+o.f*.24,q=right?w*(1+Math.random()*.9):(Math.random()-.5)*2; bits.push({x:o.x+u*c+s*.25,y:.25+Math.random()*.5,z:o.z-u*s+c*.25,vx:-c*q+s*o.f*(.5+Math.random()*.5),vy:1.2+Math.random()*(1.6+o.f*.13),vz:s*q+c*o.f*(.5+Math.random()*.5),s:.06+Math.random()*Math.random()*.3,r:Math.random()*6}); } } }
      else {pile.visible=false;size=0;}
      let n=0; for(let i=bits.length;i--;){ const p=bits[i]; p.vy-=9.8*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.r+=dt*5; if(p.y<.12){bits.splice(i,1);continue;} m.setMatrixAt(n++,M.compose(P.set(p.x,p.y,p.z),Q.setFromEuler(E.set(p.r,p.r*1.3,0)),V.setScalar(p.s))); } m.count=n; if(n)m.instanceMatrix.needsUpdate=true; } }; }
