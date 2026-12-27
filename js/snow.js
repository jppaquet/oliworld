import * as THREE from 'three';
import { Builder, G, rng } from './build.js';
/* La neige au sol. Une carte des hauteurs couvre tout le village: un octet par carré de 32 cm, 0 = gratté jusqu'au sol, 255 = 1,5 m.
   La même carte sert à trois choses: le relief autour du joueur, la couleur des rues au loin, et la charrue, qui déplace vraiment la neige. */
export const RES=.32; const TOP=1.5, U=255/TOP, FILM=2; // FILM: trop mince pour se voir en relief, mais le sol reste blanc
const GLSL=`uniform sampler2D sHi,sLo; uniform vec4 sBox; uniform vec2 sC;
float snowAt(vec2 p){ vec2 u=(p-sBox.xy)*sBox.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return -1.; float k=smoothstep(26.,60.,distance(p,sC)); return ${TOP.toFixed(1)}*mix(texture2D(sHi,u).r,texture2D(sLo,u).r,k); }\n`;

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
  const S={ map,W,H,uni,
    at:(x,z)=>{ const i=Math.round(cx(x)),j=Math.round(cz(z)); return i<0||j<0||i>=W||j>=H?0:map[j*W+i]/U; },
    // bord adouci sur un carré, sinon la limite ferait des marches d'escalier
    rect(x,z,ry,hw,hd,h){ const t=h?h*U:FILM; each(x,z,ry,hw+.2,hd+.2,(k,u,v)=>{const w=Math.min(1,(Math.min(hw-Math.abs(u),hd-Math.abs(v))+.2)/.4);map[k]=map[k]*(1-w)+t*w;}); },
    ellipse(x,z,rx,rz){ each(x,z,0,rx,rz,(k,u,v)=>{if((u/rx)**2+(v/rz)**2<1)map[k]=FILM;}); },
    shoulder(x,z,ry,len){ each(x,z,ry,5.3,len/2,k=>map[k]=.09*U+rnd()*3); },
    // chaussée: neige fraîche et quatre traces de pneus tassées
    road(x,z,ry,len){ each(x,z,ry,4.2,len/2,(k,u)=>{const a=Math.abs(u),t=Math.min(Math.abs(a-.98),Math.abs(a-2.78));map[k]=(t<.3?.024:t<.5?.05:.068)*U+rnd()*2;}); },
    cross(x,z){ each(x,z,0,5.2,5.2,(k,u,v)=>{if(u*u+v*v<27)map[k]=.032*U+rnd()*4;}); },
    bank(x,z,ry,hw,hl,h){ each(x,z,ry,hw,hl,(k,u,v)=>{const q=1-(u/hw)**2-(v/hl)**2; if(q>0){const t=h*Math.pow(q,.6)*U;if(t>map[k])map[k]=t;}}); },
    // tout ce qui est pavé dans les lieux (stationnements, allées, glace) est déjà déneigé
    paved(m){ m.updateWorldMatrix(true,false); const p=m.geometry.attributes.position,a=[0,1,2].map(()=>new THREE.Vector3()); for(let t=0;t<p.count;t+=3){ a.forEach((v,i)=>v.fromBufferAttribute(p,t+i).applyMatrix4(m.matrixWorld)); const [A,B,C]=a; if(Math.max(A.y,B.y,C.y)>.3||Math.min(A.y,B.y,C.y)<.02||Math.abs(A.y-B.y)+Math.abs(A.y-C.y)>.02)continue;
        const D=(B.x-A.x)*(C.z-A.z)-(C.x-A.x)*(B.z-A.z); if(Math.abs(D)<.05)continue; const i0=lim(Math.floor(cx(Math.min(A.x,B.x,C.x))),W-1),i1=lim(Math.ceil(cx(Math.max(A.x,B.x,C.x))),W-1),j0=lim(Math.floor(cz(Math.min(A.z,B.z,C.z))),H-1),j1=lim(Math.ceil(cz(Math.max(A.z,B.z,C.z))),H-1),e=.35*Math.max(Math.hypot(B.x-A.x,B.z-A.z),Math.hypot(C.x-A.x,C.z-A.z))/Math.abs(D);
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const x=X(i),z=Z(j),b=((x-A.x)*(C.z-A.z)-(C.x-A.x)*(z-A.z))/D,c=((B.x-A.x)*(z-A.z)-(x-A.x)*(B.z-A.z))/D; if(b>-e&&c>-e&&b+c<1+e)map[j*W+i]=FILM; } } } };
  const lower=(i0,j0,i1,j1)=>{ for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ let s=0; for(let b=0;b<4;b++){const r=(j*4+b)*W+i*4;s+=map[r]+map[r+1]+map[r+2]+map[r+3];} low[j*w4+i]=s/16; } };
  S.done=()=>{ lower(0,0,w4-1,h4-1); hi.needsUpdate=lo.needsUpdate=true; };

  /* ---------- rendu ---------- */
  const hook=(mat,vert,frag,normal)=>{ mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,uni); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+GLSL+'varying vec3 vSn;').replace('#include <begin_vertex>',vert);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL+'varying vec3 vSn;').replace('#include <color_fragment>','#include <color_fragment>\n'+frag); if(normal){s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+normal);} }; return mat; };
  const where='#include <begin_vertex>\nvSn=(modelMatrix*vec4(transformed,1.)).xyz;';
  // rues et entrées: blanches tant qu'il reste de la neige dessus
  S.street=hook(new THREE.MeshLambertMaterial({vertexColors:true}),where,'float sh=snowAt(vSn.xz); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.885,.97),.95*smoothstep(.008,.05,sh));');
  // terrain: gazon gelé là où la pelle a gratté
  S.ground=hook(new THREE.MeshLambertMaterial({color:0xf1f3fd,map:groundMap}),where,'float sh=snowAt(vSn.xz); if(sh>=0.) diffuseColor.rgb=mix(vec3(.30,.31,.15)*(.86+.16*sin(vSn.x*3.1+sin(vSn.z*2.3)*2.)*sin(vSn.z*2.7+sin(vSn.x*1.9)*2.)+.1*sin(vSn.x*17.+vSn.z*13.)),diffuseColor.rgb,smoothstep(.001,.009,sh));');
  // relief: quatre anneaux de plus en plus grossiers, centrés sur le joueur
  const mat=hook(new THREE.MeshLambertMaterial({color:0xf1f3fd,map:groundMap}),'vec3 transformed=position; vSn=(modelMatrix*vec4(position,1.)).xyz; float sh=max(0.,snowAt(vSn.xz)); transformed.y+=.075+sh; vSn.y=transformed.y; vMapUv=vec2(vSn.x,-vSn.z)/30.;',
    'float sh=snowAt(vSn.xz); if(sh<.014) discard; diffuseColor.rgb*=mix(vec3(.60,.63,.72),vec3(1.),smoothstep(.014,.055,sh));',
    '{ float q=mix(.32,1.28,smoothstep(26.,60.,distance(vSn.xz,sC))); vec2 g=vec2(snowAt(vSn.xz+vec2(q,0.))-snowAt(vSn.xz-vec2(q,0.)),snowAt(vSn.xz+vec2(0.,q))-snowAt(vSn.xz-vec2(0.,q)))/(2.*q); normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz); }');
  { const p=[],ix=[]; for(let L=0;L<4;L++){ const c=RES*2**L,b=p.length/3,n=129; for(let j=0;j<n;j++)for(let i=0;i<n;i++)p.push((i-64)*c,-.008*L,(j-64)*c); for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){ if(L&&i>=33&&i<95&&j>=33&&j<95)continue; const a=b+j*n+i; ix.push(a,a+n,a+1,a+1,a+n,a+n+1); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(ix); S.mesh=new THREE.Mesh(g,mat); S.mesh.frustumCulled=false; S.mesh.receiveShadow=true; }
  const SNAP=RES*8; S.center=(x,z)=>{ x=Math.round((x-box.x0)/SNAP)*SNAP+box.x0; z=Math.round((z-box.z0)/SNAP)*SNAP+box.z0; S.mesh.position.set(x,0,z); uni.sC.value.set(x,z); };

  /* ---------- modifications en jeu ---------- */
  let D=null; const touch=(i0,j0,i1,j1)=>{ D=D?[Math.min(D[0],i0),Math.min(D[1],j0),Math.max(D[2],i1),Math.max(D[3],j1)]:[i0,j0,i1,j1]; };
  const region=new THREE.Box2(); S.flush=r=>{ if(!D)return; const a=[D[0]>>2,D[1]>>2,D[2]>>2,D[3]>>2]; lower(...a); D=null;
    region.min.set(a[0]*4,a[1]*4); region.max.set(a[2]*4+4,a[3]*4+4); r.copyTextureToTexture(hiSrc,hi,region,region.min); region.min.set(a[0],a[1]); region.max.set(a[2]+1,a[3]+1); r.copyTextureToTexture(loSrc,lo,region,region.min); };
  // une roue tasse la neige
  S.press=(x,z)=>{ const i0=lim(Math.floor(cx(x-.45)),W-1),i1=lim(Math.ceil(cx(x+.45)),W-1),j0=lim(Math.floor(cz(z-.45)),H-1),j1=lim(Math.ceil(cz(z+.45)),H-1); let ch=false; for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const d=Math.hypot(X(i)-x,Z(j)-z),k=j*W+i; if(d<.45&&map[k]>5){map[k]=Math.max(5,map[k]+(5-map[k])*Math.min(1,(1-d/.45)*1.8));ch=true;} } if(ch)touch(i0,j0,i1,j1); };
  // ajoute de la neige en un point; ce qui dépasse déboule vers (ox,oz)
  const LIMIT=1.1*U, drop=(x,z,n,ox,oz)=>{ for(let k=0;k<14&&n>0;k++){ const i=Math.round(cx(x)),j=Math.round(cz(z)); if(i<0||j<0||i>=W||j>=H)return; const q=j*W+i,room=LIMIT-map[q],a=Math.min(n,room); if(a>0){const v=map[q]+a,f=Math.floor(v);map[q]=f+(Math.random()<v-f?1:0);touch(i,j,i,j);n-=a;} x+=ox*RES;z+=oz*RES; } };
  /* La pelle: (x,z) milieu de la lame, h cap, hw demi-largeur. Elle ramasse ce qui est devant, en pousse une partie et déverse le reste à droite. */
  const blade={x:0,z:0,h:0,on:false,load:0}; S.blade=blade; S.lift=()=>{blade.on=false;blade.load=0;};
  S.plow=(x,z,h,hw)=>{ const b=blade; if(!b.on||Math.hypot(x-b.x,z-b.z)>6){Object.assign(b,{x,z,h,on:true});return 0;}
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
  return { pile,bits,burst:calm?()=>{}:burst, tick(dt,o){ // o: milieu de la lame, cap, vitesse, demi-largeur, volume ramassé, tas
      if(o){ size+=((o.f>.3||o.load>.05?Math.min(1.3,Math.sqrt(o.load)*.95):0)-size)*Math.min(1,dt*8); const s=Math.sin(o.h),c=Math.cos(o.h); pile.position.set(o.x+s*.12,.06,o.z+c*.12); pile.rotation.y=o.h; pile.scale.set(1,Math.max(.01,size),.5+size*.6); pile.visible=size>.06;
        if(!calm){ acc=Math.min(14,acc+o.vol*95); while(acc>=1){ acc--; if(bits.length>=N)break; const right=Math.random()<.72,u=right?-o.hw+Math.random()*.5:(Math.random()*2-1)*o.hw,w=1.4+o.f*.24,q=right?w*(1+Math.random()*.9):(Math.random()-.5)*2; bits.push({x:o.x+u*c+s*.25,y:.25+Math.random()*.5,z:o.z-u*s+c*.25,vx:-c*q+s*o.f*(.5+Math.random()*.5),vy:1.2+Math.random()*(1.6+o.f*.13),vz:s*q+c*o.f*(.5+Math.random()*.5),s:.06+Math.random()*Math.random()*.3,r:Math.random()*6}); } } }
      else {pile.visible=false;size=0;}
      let n=0; for(let i=bits.length;i--;){ const p=bits[i]; p.vy-=9.8*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.r+=dt*5; if(p.y<.12){bits.splice(i,1);continue;} m.setMatrixAt(n++,M.compose(P.set(p.x,p.y,p.z),Q.setFromEuler(E.set(p.r,p.r*1.3,0)),V.setScalar(p.s))); } m.count=n; if(n)m.instanceMatrix.needsUpdate=true; } }; }
