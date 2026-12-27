import * as THREE from 'three';
import { HAZE, LAMPMAP, NIGHT, SEASON, isEnv, uni, useEnv } from './matter.js';
import { materials } from './coach.js';
/* Le jour et la nuit. set(vrai) fait tomber la nuit en quelques secondes: le soleil devient la lune, le ciel se couvre d'étoiles et d'aurores, les lampadaires, les fenêtres et les phares s'allument.
   lights: [{x,y,z,c:[r,v,b],s: taille du halo,r: rayon de la flaque,k: force,o: objet qui peut tomber}] */
const {min,max,floor}=Math, Z=.75, C=(r,g,b)=>new THREE.Color(r,g,b), DAY={haze:C(.54,.61,.73),sun:C(1,.90,.73)}, DUSK={haze:C(.40,.25,.23),sun:C(1,.42,.17)}, NUIT={haze:C(.017,.029,.066),sun:C(.42,.58,1)};
const halo=(n)=>{ const g=new THREE.BufferGeometry(); for(const [k,s] of [['position',3],['tint',3],['size',1]])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*s),s)); return g; };
// lumière du jour de chaque saison: lointain, soleil, force du soleil, clarté du ciel
const JOURS=[[C(.54,.61,.73),C(1,.90,.73),9,1],[C(.56,.67,.78),C(1,.93,.80),11.5,1.45],[C(.52,.66,.82),C(1,.95,.84),12.5,1.5],[C(.66,.64,.62),C(1,.84,.60),11,1.35]]; let SUNK=9,ENVK=1;
export function makeNight(scene,{sun,boards,lights,calm}){ const cv=document.createElement('canvas'); cv.width=LAMPMAP.W*Z; cv.height=LAMPMAP.H*2*Z; const g=cv.getContext('2d'),map=new THREE.CanvasTexture(cv); map.flipY=false; map.colorSpace=THREE.NoColorSpace; map.generateMipmaps=true; map.minFilter=THREE.LinearMipmapLinearFilter; map.anisotropy=4;
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uNight:NIGHT,H:{value:800},fogFar:{value:900}},
    vertexShader:'attribute vec3 tint;attribute float size;uniform float H,uNight,fogFar;varying vec3 c;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_Position.z-=.0006*gl_Position.w;float d=max(-m.z,.1),p=size*H/d;gl_PointSize=clamp(p,2.6,150.);c=tint*uNight*min(1.,p/2.6+.42)*exp(-d/(fogFar*6.))*step(.001,size)*smoothstep(.0,3.,d);}',
    fragmentShader:'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k=1.-r;gl_FragColor=vec4(c*(pow(k,2.6)*.55+smoothstep(.24,.06,r)*1.5),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  let pts=null, k=0, want=0, dark=false, wait=0; const CARS=24, own=new THREE.Points(halo(4+CARS*4),mat); own.frustumCulled=false; own.visible=false; own.renderOrder=7; scene.add(own);
  const paint=()=>{ g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='source-over'; g.fillStyle='#000'; g.fillRect(0,0,cv.width,cv.height); g.globalCompositeOperation='lighter'; for(const l of lights){ if(!l.r||l.out)continue; const f=l.z<-2600?1:0,[ox,oz]=LAMPMAP.at[f],x=(l.x-ox)*Z,y=(l.z-oz)*Z,r=l.r*Z; if(x<-r||y<-r||x>cv.width+r||y>LAMPMAP.H*Z+r)continue; const q=g.createRadialGradient(0,0,0,0,0,r),a=l.k??.8,col=v=>`rgb(${l.c.map(c=>Math.round(255*min(1,c*v*a))).join()})`; for(const [t,v] of [[0,1],[.18,.90],[.40,.60],[.65,.28],[.85,.09],[1,0]])q.addColorStop(t,col(v)); g.save(); g.beginPath(); g.rect(0,f*LAMPMAP.H*Z,cv.width,LAMPMAP.H*Z); g.clip(); g.translate(x,y+f*LAMPMAP.H*Z); g.fillStyle=q; g.fillRect(-r,-r,2*r,2*r); g.restore(); } map.needsUpdate=true; uni.tLamp.value=map; };
  const dots=()=>{ if(pts){scene.remove(pts);pts.geometry.dispose();} const L=lights.filter(l=>l.s),q=halo(L.length),A=q.attributes; L.forEach((l,i)=>{l.i=i;A.position.setXYZ(i,l.x,l.y,l.z);A.tint.setXYZ(i,...l.c);A.size.setX(i,l.out?0:l.s);}); pts=new THREE.Points(q,mat); pts.frustumCulled=false; pts.visible=k>0; pts.renderOrder=6; scene.add(pts); };
  // les reflets (autos, avions, vitrines) passent du ciel de jour au ciel de nuit
  const swap=(root,b)=>root.traverse(o=>{ for(const m of [o.material].flat())if(m?.envMap&&isEnv(m.envMap))m.envMap=b; }); let cur=null;
  const flip=(d,force)=>{ if(d===dark&&!force)return; dark=d; const b=cur=useEnv(d?1:0)[1]; swap(scene,b); for(const m of Object.values(materials()))if(isEnv(m.envMap))m.envMap=b; scene.environment=b; };
  const mixc=(o,key,e)=>e<.5?o.copy(DAY[key]).lerp(DUSK[key],e*2):o.copy(DUSK[key]).lerp(NUIT[key],e*2-1);
  const apply=()=>{ const e=k*k*(3-2*k); NIGHT.value=e; mixc(HAZE,'haze',e); scene.fog.color.copy(HAZE); mixc(sun.color,'sun',e); sun.intensity=e<.5?SUNK-(SUNK-1.3)*2*e:.9+(e-.5)*2*1.05; flip(e>=.5); scene.environmentIntensity=e<.5?ENVK-(ENVK-.225)*2*e:3.2-(e-.5)*2*1.5; for(const b of Object.values(boards))b.emissiveIntensity=.25+.55*e; if(pts)pts.visible=k>0; api.gain=1+.45*e; };
  const api={ gain:1, get on(){return want===1;}, get k(){return NIGHT.value;}, get moving(){return k!==want;}, beam:null,
    set(v,now){ want=v?1:0; if(want&&!pts){paint();dots();} if(now||calm){k=want;apply();} },
    add(){ if(pts){paint();dots();} }, // de nouvelles lampes se sont ajoutées à la liste
    fix(root){ if(cur)swap(root,cur); },
    season(){ const [h,s,p,q]=JOURS[SEASON.s.value]; DAY.haze=h; DAY.sun=s; SUNK=p; ENVK=q; flip(dark,true); apply(); },
    resize(h){ mat.uniforms.H.value=h; },
    // b: faisceau {x,y,z,dx,dy,dz,p,cut}; car: {x,z,h,hw,hd,y} feux de l'auto
    tick(dt,t,at,b,car,more=[]){ uni.uTime.value=t; if(k!==want){ k=want>k?min(1,k+dt/4.5):max(0,k-dt/4.5); apply(); } const P=uni.uBeamP.value; if(!k||!b)P.w=0; else { P.set(b.x,b.y,b.z,b.p); uni.uBeamD.value.set(b.dx,b.dy,b.dz,b.cut); } own.visible=!!(k&&(car||more.length)); if(own.visible){ const A=own.geometry.attributes; let q=0; for(const o of car?[car,...more]:more){ if(q>CARS)break; const c=Math.cos(o.h),s=Math.sin(o.h),oy=o.y||.06; for(let i=0;i<4;i++){ const f=i<2,u=(i%2?1:-1)*o.hw*.70,v=f?o.hd+.05:-o.hd-.06,j=q*4+i; A.position.setXYZ(j,o.x+c*u+s*v,oy+.72,o.z-s*u+c*v); A.tint.setXYZ(j,...(f?[1,.95,.82]:[.9,.07,.03])); A.size.setX(j,f?.55:.42); } q++; } own.geometry.setDrawRange(0,q*4); for(const a in A)A[a].needsUpdate=true; }
      if(k&&(wait-=dt)<0){ wait=.4; let ch=false; for(const l of lights)if(l.o&&!l.out&&l.o.off&&Math.abs(l.x-at.x)<90&&Math.abs(l.z-at.z)<90){l.out=true;ch=true;if(l.i!==undefined){pts.geometry.attributes.size.setX(l.i,0);pts.geometry.attributes.size.needsUpdate=true;}} if(ch)paint(); } } };
  return api; }
