import * as THREE from 'three';
import { unefois } from './leger.js';
/* Les matières du village: textures photographiées (CC0) rangées dans deux bandes de 16 carreaux, un ciel photographié qui éclaire la scène,
   et une seule matière pour tout ce qui est bâti. Chaque sommet porte le numéro de sa matière et sa position en mètres sur la pièce. */
// numéros 0 à 15: carreaux de textures/detail.jpg et relief.jpg; au-delà: matières dérivées
export const MAT={paint:0,clap:1,brick:2,stone:3,shake:4,roof:5,log:6,plank:7,concrete:8,asphalt:9,bark:10,snow:11,wood:12,ice:13,hedge:14,slush:15,metal:16,glass:17,seam:18,vinyl:19,stucco:20,lamp:21,rubber:22,cloth:23,road:24};
//            carreau, taille en m, détail, relief, rugosité, métal
const T={ 0:[0,1.6,.45,.25,.62,0], 1:[1,1.36,.8,1,.7,0], 2:[2,1.5,.78,1.1,.92,0], 3:[3,2.4,1,1.2,.95,0], 4:[4,1.5,1,1,.9,0], 5:[5,2.1,.6,.55,.95,0], 6:[6,1.9,.9,1.15,.8,0], 7:[7,.72,1,1,.88,0], 8:[8,2.6,.9,.7,.9,0], 9:[9,3.4,1,.9,.9,0], 10:[10,.9,1,1.2,.95,0], 11:[11,2.2,.6,.8,.72,0], 12:[12,1.3,1,.9,.75,0], 13:[13,5,.35,.4,.16,0], 14:[14,1.3,1,1.5,.95,0], 15:[15,6,.6,.5,.9,0], 16:[0,1.2,.3,.12,.36,.75], 17:[0,3,0,.05,.04,0], 18:[0,1.6,.3,.1,.42,.25], 19:[0,1.2,.25,.1,.5,0], 20:[0,1.1,.7,1.3,.95,0], 21:[0,1,0,0,.5,0], 22:[0,.6,.5,.3,.9,0], 23:[0,.35,.5,.6,.98,0], 24:[9,3.4,.9,.8,.88,0] }, N=25;
const arr=(i,f=v=>v)=>`float[${N}](${Array.from({length:N},(_,k)=>f((T[k]||T[0])[i]).toFixed(4)).join(',')})`;
export const NIGHT={value:0}; // 0: plein jour, 1: pleine nuit
/* Saisons: 0 hiver, 1 printemps, 2 été, 3 automne. Les pièces portent leur matière plus 32 (là seulement en hiver), 64 (là seulement sans neige) ou 128 (glace qui devient de l'eau). */
export const SEASON={ s:{value:0}, snow:{value:1}, wet:{value:1} }, warm=()=>SEASON.s.value>0;
export const turnTo=s=>{ SEASON.s.value=s; SEASON.snow.value=s?0:1; SEASON.wet.value=[1,.5,.04,.34][s]; };
const VEIL=`{ float ki=floor(aMat.x/32.+.002),mi=aMat.x-ki*32.; if(uSnow<.5?(ki==1.||abs(mi-11.)<.5):ki==2.)transformed=vec3(0.,-900.,0.); }`;
// matière ordinaire qui respecte les saisons
export const veiled=(m,key='')=>{ const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); s.uniforms.uSnow=SEASON.snow; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMat;uniform float uSnow;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+VEIL); }; m.customProgramCacheKey=()=>'saison'+m.type+key; return m; };
let veilDepth=null; export const snowDepth=()=>veilDepth??=veiled(new THREE.MeshDepthMaterial(),'ombre');
export const uni={ uSea:SEASON.s, uSnow:SEASON.snow, uWet:SEASON.wet, tDet:{value:null}, tRel:{value:null}, uSun:{value:new THREE.Vector3(0,1,0)}, uTime:{value:0}, uNight:NIGHT, tLamp:{value:null}, uBeamP:{value:new THREE.Vector4()}, uBeamD:{value:new THREE.Vector4(0,0,1,.9)} };
/* Lumière de nuit: une carte vue du dessus porte toutes les flaques de lumière des lampadaires (moitié haute: le village, moitié basse: Port-Aurore), et un faisceau suit l'auto, l'avion ou le skieur. Rien n'est calculé le jour. */
export const LAMPMAP={W:1840,H:1080,at:[[-1420,-520],[-1620,-5740]]};
const NIGHTGLSL=`uniform float uNight;uniform sampler2D tLamp;uniform vec4 uBeamP,uBeamD;
float hwS(float a,float b,float v){ v=clamp((v-a)/(b-a),0.,1.); return v*v*(3.-2.*v); }
float hwX(float z){ float a=-1290.-190.*hwS(-600.,-4600.,z)+90.*sin(z/620.)*hwS(-900.,-1500.,z)*hwS(-4900.,-4200.,z); return mix(mix(-900.,a,hwS(30.,-1500.,z)),-1120.,hwS(-3600.,-4880.,z)); }
vec3 nightLight(vec3 p,vec3 n){ if(uNight<.002)return vec3(0.); vec3 o=vec3(0.); float far=step(p.z,-2600.); vec2 q=(p.xz-mix(vec2(-1420.,-520.),vec2(-1620.,-5740.),far))/vec2(1840.,1080.);
 if(q.x>0.&&q.x<1.&&q.y>.002&&q.y<.998){ vec3 m=texture2D(tLamp,vec2(q.x,(q.y+far)*.5)).rgb; o+=m*m*2.1*(1.-smoothstep(3.6,8.6,p.y))*(.34+.66*clamp(n.y,0.,1.)); }
 if(p.z<-110.&&p.z>-4830.){ float X=hwX(p.z); if(abs(p.x-X)<70.){ float s=hwX(p.z+1.)-X,l=sqrt(1.+s*s),u=(p.x-X)/l,m=mod(p.z+u*s/l,60.)-30.,a=(abs(u)-6.)/13.,b=m/21.; o+=vec3(1.,.72,.40)*1.15*exp(-(a*a+b*b)*1.5)*(1.-smoothstep(5.,9.6,p.y))*(.34+.66*clamp(n.y,0.,1.)); } }
 if(uBeamP.w>0.){ vec3 d=p-uBeamP.xyz; float L=max(length(d),.4); d/=L; float c=dot(d,uBeamD.xyz),b=smoothstep(uBeamD.w,1.,c); o+=vec3(1.,.95,.84)*uBeamP.w*b*b/(1.+L*L*.0035)*(.22+.78*clamp(dot(n,-d),0.,1.)); }
 return o*uNight; }\n`;
export function nightly(m){ const old=m.onBeforeCompile,own=Object.hasOwn(m,'customProgramCacheKey')?m.customProgramCacheKey:null,sig=own?null:old.toString(); m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); for(const k of ['uNight','tLamp','uBeamP','uBeamD'])s.uniforms[k]=uni[k];
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLw;').replace('#include <project_vertex>','#include <project_vertex>\n { vec4 lw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n lw=instanceMatrix*lw;\n#endif\n vLw=(modelMatrix*lw).xyz; }');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLw;\n'+NIGHTGLSL).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*nightLight(vLw,inverseTransformDirection(normal,viewMatrix));'); };
  m.customProgramCacheKey=()=>(own?own.call(m):sig)+'nuit'; return m; }

const px=(w,h,d,fill)=>{const a=new Uint8Array(w*h*d*4);for(let i=0;i<a.length;i+=4)a.set(fill,i);return a;};
const strip=(data,s,n,srgb)=>{ const t=new THREE.DataArrayTexture(data,s,s,n); t.format=THREE.RGBAFormat; t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true; return unefois(t); };
const image=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(src));i.src=src;});
export async function layers(src,srgb,size=0){ const im=await image(src),q=im.width,s=size||q,n=Math.round(im.height/q),c=document.createElement('canvas'); c.width=s; c.height=s; const g=c.getContext('2d',{willReadFrequently:true}),out=new Uint8Array(s*s*4*n); for(let i=0;i<n;i++){ g.drawImage(im,0,i*q,q,q,0,0,s,s); out.set(g.getImageData(0,0,s,s).data,i*s*s*4); } return strip(out,s,n,srgb); }

/* ---------- ciel ---------- */
const SKY={tex:null,k:3,gain:2}; // la photo garde 1-exp(-lumière·k); gain: neige au soleil proche de 1
const SKYGLSL=`uniform sampler2D tSky; uniform vec3 sun; vec3 skyAt(vec3 n){ float el=asin(clamp(n.y,-1.,1.)),e=pow(max(el,0.)/1.5708,1.2)*90.; if(el<0.)e=max(-1.8,el*57.2958);
  float az=atan(n.z,n.x)-atan(sun.z,sun.x); vec2 uv=vec2(fract(229.39/360.+az/6.28318),1.-(90.-e)/180.*${(2048/1048).toFixed(5)}); vec3 c=min(texture2D(tSky,uv).rgb,vec3(.9965)); return -log(1.-c)/${SKY.k.toFixed(3)}*${SKY.gain.toFixed(2)}; }`;
const NIGHTSKY=`uniform float night,time; float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
  float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h31(vec3(i,1.)),b=h31(vec3(i+vec2(1,0),1.)),c=h31(vec3(i+vec2(0,1),1.)),d=h31(vec3(i+vec2(1,1),1.));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
  float stars(vec3 n,float k,float cut){vec3 q=n*k,i=floor(q),f=fract(q)-.5;float h=h31(i),s=step(cut,h);vec3 o=vec3(h31(i+7.),h31(i+13.),h31(i+29.))*.5-.25;float b=fract(h*917.);return s*smoothstep(.20,.02,length(f-o))*(.25+.9*b*b*b)*(.8+.2*sin(time*(1.5+3.*b)+h*400.));}
  vec3 aurora(vec3 n){ float a=atan(n.x,-n.z),el=asin(clamp(n.y,-1.,1.)); vec3 o=vec3(0.); for(int i=0;i<2;i++){ float fi=float(i),b=.20+.15*fi+.075*sin(a*2.3+time*.050+fi*2.)+.04*sin(a*5.1-time*.075+fi),v=(el-b)/(.30+.10*fi); if(v<0.)continue; float w=a*(24.+9.*fi)+1.7*n1(vec2(a*6.+time*.06,fi)),ray=.30+.70*n1(vec2(w+time*.22,v*.7+fi*9.))*n1(vec2(w*.33-time*.09,3.+fi)); float k=smoothstep(0.,.07,v)*exp(-v*3.4)*ray*exp(-a*a*(.42+.25*fi)); o+=k*mix(vec3(.05,.95,.42),vec3(.42,.16,.85),smoothstep(.12,.8,v)); } return o; }
  vec3 nightAt(vec3 n,vec3 sun,vec3 day){ float up=max(n.y,0.); vec3 c=mix(vec3(.018,.032,.074),vec3(.0035,.0075,.024),smoothstep(0.,.65,up)); float cl=smoothstep(.42,1.25,dot(day,vec3(.33))); float s=max(dot(n,sun),0.); vec3 st=vec3(.85,.92,1.)*(stars(n,95.,.988)+.55*stars(n.zxy,170.,.985))*smoothstep(.01,.22,up)*1.5; c+=(st+aurora(n)*.55)*(1.-.88*cl); c+=vec3(.030,.040,.062)*cl*(.55+1.8*pow(s,8.));
    float d=acos(clamp(dot(n,sun),-1.,1.)); vec3 t=normalize(cross(vec3(0.,1.,0.),sun)); vec2 m=vec2(dot(n,t),dot(n,cross(sun,t)))/.030; c=mix(c,vec3(1.35,1.32,1.18)*(.74+.26*smoothstep(.30,.62,n1(m*2.1+5.)*.65+n1(m*5.+1.)*.35)),smoothstep(.0305,.0285,d)); c+=vec3(.75,.85,1.)*(exp(-d*22.)*.22+exp(-d*5.)*.035); return c; }`;
export function makeSky(sun,n=NIGHT){ const m=new THREE.Mesh(new THREE.SphereGeometry(900,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{tSky:{value:SKY.tex},sun:{value:sun.clone().normalize()},haze:{value:HAZE},night:n,time:uni.uTime},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:SKYGLSL+NIGHTSKY+`varying vec3 d;uniform vec3 haze;void main(){vec3 n=normalize(d);vec3 c=skyAt(n);float s=max(dot(n,sun),0.); vec3 ph=c; c+=vec3(1.,.93,.8)*(pow(s,1800.)*14.+pow(s,90.)*.25); if(night>.001){ float dk=4.*night*(1.-night),low=pow(1.-max(n.y,0.),7.),az=dot(normalize(n.xz+1e-4),normalize(sun.xz)); c*=pow(1.-night,2.2); c+=dk*(vec3(1.,.36,.12)*.62*low*(.35+.65*max(az,0.))+vec3(.30,.13,.34)*.20*low+ph*vec3(.55,.22,.20)*.35); c+=nightAt(n,sun,ph)*smoothstep(.45,1.,night); } c=mix(c,haze*(1.+pow(s,6.)*.55),(1.-smoothstep(-.01,.075,n.y))*.75);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`})); m.renderOrder=-10; m.frustumCulled=false; return m; } // toujours dessiné en premier, derrière tout
export const HAZE=new THREE.Color(.54,.61,.73); // couleur du lointain, en lumière

export const SKYLIGHT='vec3(-.6,.305,.52)'; // direction du soleil, comme SUN
/* Brouillard du lointain: plus clair et plus chaud du côté du soleil. Remplace celui de three pour toutes les matières. */
THREE.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogDir;\n#endif';
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vFogDir=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogDir;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif';
const fogAt=k=>`#ifdef USE_FOG
 { float fl=length(vFogDir),fd=fl*${k}; float ff=1.-exp(-pow(max(0.,fd-fogNear*.25)/fogFar,1.35)*2.1); vec3 fc=fogColor*(1.+.55*pow(max(dot(vFogDir/max(fl,1e-3),normalize(${SKYLIGHT})),0.),6.)); gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(ff,0.,1.)); }
#endif`;
THREE.ShaderChunk.fog_fragment=fogAt('1.'); export const SOFTFOG=fogAt('.40'); // pour la montagne de ski, visible du village

/* ---------- lumière du ciel ---------- */
let env=null,by=null; const envs=[]; export const skyEnv=()=>env;
// ciel de jour ou de nuit pour les reflets; rend [l'ancien, le nouveau]
export function useEnv(k){ if(warm())k+=2; const o=env; envs[k]??=buildEnv(...by,k&1,k>1); env=envs[k]; return [o,env]; }
export const isEnv=t=>envs.includes(t);
export function buildEnv(renderer,sun,dark=0,green=false){ const s=new THREE.Scene(),sky=makeSky(sun,{value:dark}),b=(c,k=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k*(dark?.022:1)),fog:false,toneMapped:false}); s.add(sky);
  const g=new THREE.Mesh(new THREE.CircleGeometry(800,48).rotateX(-Math.PI/2).translate(0,-2.2,0),b(0xffffff)); dark?g.material.color.setRGB(...(green?[.007,.011,.012]:[.020,.027,.045])):g.material.color.setRGB(...(green?[.20,.22,.13]:[.80,.78,.78])); s.add(g);
  // ligne d'horizon: maisons et arbres, pour que les vitres et les autos reflètent une rue
  for(let i=0;i<72;i++){ const a=i/72*6.2832,q=(i*.618)%1,tree=q<.45,h=tree?16+20*((i*.37)%1):15+13*((i*.71)%1),m=new THREE.Mesh(new THREE.BoxGeometry(tree?12:24,h,8),b([0x39423f,0x7d6a5c,0x9a958c,0x6f7c8c][tree?0:1+i%3],tree?.5:.8)); m.position.set(Math.sin(a)*150,h/2-3,Math.cos(a)*150); m.rotation.y=a; s.add(m); if(!tree){const r=new THREE.Mesh(new THREE.BoxGeometry(25,2.4,9),b(green?0x5a5048:0xdfe6f2,.7));r.position.set(Math.sin(a)*149.5,h-2,Math.cos(a)*149.5);r.rotation.y=a;s.add(r);} }
  const p=new THREE.PMREMGenerator(renderer); const out=p.fromScene(s,.01,.1,2000).texture; p.dispose(); s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();}); return out; }

export async function loadMatter(renderer,sun){ uni.uSun.value.copy(sun).normalize();
  const grey=px(1,1,16,[170,170,170,255]),flat=px(1,1,16,[128,128,190,255]), sky=async()=>{const t=await new THREE.TextureLoader().loadAsync('textures/ciel.jpg');t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;return t;};
  const [d,r,s]=await Promise.allSettled([layers('textures/detail.jpg',true),layers('textures/relief.jpg',false),sky()]); // une image manquante n'empêche pas de jouer
  uni.tDet.value=d.value||strip(grey,1,16,true); uni.tRel.value=r.value||strip(flat,1,16,false);
  if(s.value)SKY.tex=s.value; else { const t=new THREE.DataTexture(new Uint8Array([225,235,245,255,120,165,215,255]),1,2,THREE.RGBAFormat); t.colorSpace=THREE.SRGBColorSpace; t.magFilter=THREE.LinearFilter; t.needsUpdate=true; SKY.tex=t; }
  { const t=uni.tLamp.value=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1,THREE.RGBAFormat); t.needsUpdate=true; } by=[renderer,sun]; return env=envs[0]=buildEnv(renderer,sun); }

/* ---------- la matière commune ---------- */
export const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vnoise(p)*.5+vnoise(p*2.03+7.1)*.27+vnoise(p*4.1+3.7)*.15+vnoise(p*8.3+1.3)*.08;}\n`;
export const TBN=`mat3 tbnOf(vec3 eye,vec3 N,vec2 uv){vec3 q0=dFdx(eye),q1=dFdy(eye);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0),t=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;float d=max(dot(t,t),dot(u,u)),k=d==0.?0.:inversesqrt(d);return mat3(t*k,u*k,N);}\n`;
// éclats de neige: chaque grain a son orientation et s'allume sous un seul angle
export const GLINT=`float glint(vec3 p,vec3 v){float d=length(v);if(d>16.)return 0.;vec3 q=p*110.;vec2 c=floor(q.xz+q.y*.7);float a=h21(c),b=h21(c+17.3);float s=fract(a*7.+dot(v/d,vec3(a*9.,b*7.,a*b*11.))*3.);vec2 f=fract(q.xz+q.y*.7)-.5;return step(.962,b)*smoothstep(.93,1.,s)*smoothstep(.45,.1,length(f))*(1.-d/16.);}\n`;
// gazon, fleurs et feuilles mortes; dc = distance à l'œil
export const TURF=`vec3 leafCol(float a){ return a<.28?vec3(.46,.055,.018):a<.56?vec3(.62,.19,.018):a<.82?vec3(.70,.40,.045):vec3(.26,.125,.045); }
vec4 leaves(vec2 p,float dens,float dc){ vec3 col=vec3(0.); float al=0.; for(int i=0;i<3;i++){ float fi=float(i); vec2 q=mod(p*(6.4+fi*1.7)+fi*31.7,977.),c=floor(q),f=fract(q)-.5; float a=h21(c+fi*3.),b=h21(c+7.1); f-=(vec2(h21(c+3.3),h21(c+5.7))-.5)*.46; float s=sin(a*6.283),k=cos(a*6.283); f=mat2(k,-s,s,k)*f; float th=atan(f.y,f.x),r=length(f),lobe=.30*(.62+.38*abs(cos(th*2.5)))*(1.+.18*cos(th)); float aa=max(fwidth(r),.015),on=step(b,dens)*smoothstep(lobe+aa,lobe-aa,r); vec3 L=leafCol(h21(c+1.9))*(.62+.62*h21(c+11.))*(1.-.35*smoothstep(.03,.0,abs(f.y))); col=mix(col,L,on); al=max(al,on); } float far=smoothstep(9.,26.,dc); return vec4(mix(col,vec3(.47,.18,.03),far),mix(al,dens*.62,far)); }
vec3 turf(vec2 p,float dc){ float big=fbm(p*.045+3.),mid=fbm(p*.41),fin=fbm(mod(p,64.)*7.5),bl=vnoise(mod(p,64.)*vec2(47.,43.)); vec3 lo,hi,dry; float kd;
 if(uSea<1.5){lo=vec3(.066,.120,.022);hi=vec3(.165,.262,.045);dry=vec3(.255,.215,.105);kd=.75;} else if(uSea<2.5){lo=vec3(.043,.100,.016);hi=vec3(.118,.208,.032);dry=vec3(.190,.215,.060);kd=.55;} else {lo=vec3(.088,.108,.026);hi=vec3(.195,.190,.048);dry=vec3(.265,.200,.078);kd=.8;}
 vec3 t=texture(tDet,vec3(p*.62,14.)).rgb*2.5; vec3 g=mix(lo,hi,clamp(.10+.55*mid+.50*fin,0.,1.)); g=mix(g,dry,smoothstep(.50,.74,big*.6+mid*.4)*kd); float near=exp(-dc*.045); g*=mix(1.,(.50+.95*bl)*mix(1.,dot(t,vec3(.33)),.55),near);
 if(uSea>2.5){ vec4 l=leaves(p,.10+.66*smoothstep(.36,.66,fbm(p*.17+9.)),dc); g=mix(g,l.rgb,l.a*.94); }
 else { vec2 q=mod(p*3.1,977.),c=floor(q),f=fract(q)-.5-(vec2(h21(c+3.3),h21(c+5.7))-.5)*.6; float patchy=smoothstep(.50,.68,fbm(p*.13+21.)),r=length(f),on=step(h21(c+7.7),patchy*(uSea<1.5?.42:.26))*(1.-smoothstep(8.,24.,dc)); vec3 fl=uSea<1.5||h21(c+2.2)<.35?vec3(.80,.55,.02):vec3(.74,.74,.70); g=mix(g,fl*(.7+.5*h21(floor(f*40.)+c)),on*smoothstep(.115,.085,r)); }
 return g; }\n`;
const GLASS=`vec3 room(vec2 p,vec2 hw,vec3 V,vec3 N,float seed,float lit){ vec3 T=normalize(cross(vec3(0.,1.,0.),N)),d=vec3(dot(V,T),V.y,max(.05,dot(V,-N)));
  float r1=fract(seed*17.31),r2=fract(seed*43.7),r3=fract(seed*91.13),rw=max(hw.x+.7+r1,1.5),y0=-(hw.y+.95),y1=hw.y+.4,dz=2.8+r2*1.6; vec3 warm=vec3(1.,.70,.38);
  vec3 i=1./(d+vec3(1e-4)); float tx=((d.x>0.?rw:-rw)-p.x)*i.x,ty=((d.y>0.?y1:y0)-p.y)*i.y,tz=dz*i.z,t=min(tx,min(ty,tz)); vec3 h=vec3(p,0.)+d*t;
  vec3 wall=mix(vec3(.62,.56,.47),mix(vec3(.42,.50,.55),vec3(.60,.42,.34),step(.6,r1)),step(.45,r2)),c=wall; if(t==ty)c=d.y>0.?vec3(.78):vec3(.36,.22,.13)*(.8+.4*step(.5,fract(h.z*3.))); else if(t==tz){ vec2 q=vec2(h.x-(r3-.5)*rw,h.y); c*=1.-.65*step(abs(q.x),.45+.3*r1)*step(abs(q.y-.25),.32); c=mix(c,vec3(.17,.15,.19)+vec3(r1,r2,r3)*.12,step(abs(h.x+(r2-.5)*rw),.95)*step(h.y,y0+.86)); } else c*=.82;
  float day=(.05+.30*exp(-h.z*.75))*(1.-.97*uNight); vec3 L=vec3((r1-.5)*rw,y1-.35,1.5); float w=1./(1.+dot(h-L,h-L)*.55); vec3 o=c*(day*vec3(.75,.88,1.)*.42+lit*warm*(.10+1.05*w)); o+=lit*warm*2.6*smoothstep(.20,.10,length(cross(L-vec3(p,0.),d)))*step(0.,dot(L-vec3(p,0.),d));
  float cw=hw.x*(.10+.30*r3)*step(.22,r1),fold=.62+.38*sin(p.x*46.+sin(p.y*2.+r1*9.)*1.2); vec3 cc=mix(vec3(.80,.77,.70),mix(vec3(.42,.17,.15),vec3(.25,.33,.42),r2),step(.62,r3))*fold; o=mix(o,cc*(vec3(.13,.145,.16)*(1.-.95*uNight)+lit*warm*.42),smoothstep(-.03,.03,abs(p.x)-(hw.x-cw))*.96);
  float bl=hw.y*(1.-1.5*r2)*step(r1,.34); if(r1<.34){float s=smoothstep(.35,.5,abs(fract(p.y*17.)-.5));o=mix(o,vec3(.80,.80,.76)*(.6+.4*s)*(vec3(.15,.165,.18)*(1.-.95*uNight)+lit*warm*.38),step(bl,p.y)*.93);} return o; }\n`;
/* opts.id: matière quand le sommet n'en porte pas; opts.more(shader): ajouts */
export function townMat(opts={}){ const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,...opts.mat}); const def=opts.id||0;
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uni);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMat;attribute vec2 aUv;uniform float uSnow;flat varying float vKi;flat varying vec4 vMat;varying vec2 vUvm;varying vec3 vWp;varying vec3 vWn;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>\n vMat=aMat; vKi=floor(vMat.x/32.+.002); vMat.x-=vKi*32.; if(uSnow<.5?(vKi==1.${opts.turf?'':'||abs(vMat.x-11.)<.5'}):vKi==2.)transformed=vec3(0.,-900.,0.); ${def?`if(vMat.x<.5)vMat.x=${def.toFixed(1)};`:''} vUvm=aUv/256.; { vec4 wq=vec4(transformed,1.); vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;\n#endif\n vWp=(modelMatrix*wq).xyz; vWn=normalize(mat3(modelMatrix)*wn); }`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tDet,tRel;uniform vec3 uSun;uniform float uSnow,uSea,uWet,uTime;flat varying float vKi;flat varying vec4 vMat;varying vec2 vUvm;varying vec3 vWp;varying vec3 vWn;
const float LAY[${N}]=${arr(0)},SCL[${N}]=${arr(1,v=>1/v)},AMT[${N}]=${arr(2)},NST[${N}]=${arr(3)},ROU[${N}]=${arr(4)},MET[${N}]=${arr(5)};\n`+NOISE+TBN+GLINT+GLASS)
      .replace('#include <color_fragment>',`int mid=int(vMat.x+.5); vec2 muv=vUvm*SCL[mid]; vec3 mdet=texture(tDet,vec3(muv,LAY[mid])).rgb*2.5,mrel=texture(tRel,vec3(muv,LAY[mid])).rgb; vec2 mnx=(mrel.xy*2.-1.)*NST[mid]; if(mid==2)mdet=mix(vec3(dot(mdet,vec3(.35,.45,.2))),mdet,.45); float mrou=clamp(ROU[mid]+(mrel.z-.6)*.35,.04,1.),mmet=MET[mid],mcov=0.; vec3 WN=normalize(vWn);
 #include <color_fragment>
 if(mid==17){ diffuseColor.rgb=vec3(.004); float on=vMat.w/255.; on=mix(on,max(on*1.25,step(.40,fract(vColor.b*71.7+.13))*(.50+.60*fract(vColor.b*33.1))),uNight); totalEmissiveRadiance+=room(vUvm,vColor.rg*8.,normalize(vWp-cameraPosition),WN,vColor.b,on); mrou=.05; mnx=vec2(vnoise(vUvm*1.7+vColor.b*40.)-.5,vnoise(vUvm*1.3+9.)-.5)*.018; }
 else if(mid==21){ totalEmissiveRadiance+=diffuseColor.rgb*(1.+vMat.w/40.+uNight*4.); }
 else { diffuseColor.rgb*=mix(vec3(1.),mdet,AMT[mid]); float wear=fbm(vWp.xz*.35+vWp.y*.22);
  if(mid==18){ float r=fract(vUvm.x*2.2),a=fwidth(vUvm.x*2.2),l=smoothstep(.0,.05+a,r)*smoothstep(.0,.05+a,1.-r); diffuseColor.rgb*=mix(.72,1.,l); mnx.x+=(r<.5?1.:-1.)*(1.-smoothstep(.02,.10+a,min(r,1.-r)))*.8*clamp(1.-a*2.,0.,1.); }
  if(mid==19){ float r=fract(vWp.y*8.4),a=fwidth(vWp.y*8.4),k=clamp(1.-a*1.6,0.,1.); diffuseColor.rgb*=1.-(.30*smoothstep(.86,1.,r)-.05*smoothstep(.0,.6,r))*k; mnx.y+=(smoothstep(.80,1.,r)*-.9+.10)*k; }
  if(abs(WN.y)<.5&&mid!=11){ diffuseColor.rgb*=1.-.16*wear*(1.-smoothstep(.0,2.4,vWp.y))-.10*(wear-.5); }
  mcov=vMat.y/255.*uSnow; if(mcov>0.){ float n=fbm(vWp.xz*2.3+vWp.y)*.6+fbm(vWp.xz*.45)*.4; mcov=smoothstep(0.,.16,WN.y+(n-.5)*1.1-mix(1.25,.2,mcov)); }
  if(mid==11)mcov=uSnow; if(mcov>0.){ vec2 su=vWp.xz+vec2(vWp.y*.6); vec3 sd=texture(tDet,vec3(su*.42,11.)).rgb*2.5,sr=texture(tRel,vec3(su*.42,11.)).rgb; vec3 base=mid==11?diffuseColor.rgb:vec3(.88,.905,.95); diffuseColor.rgb=mix(diffuseColor.rgb,base*mix(vec3(1.),sd,.5),mcov); mnx=mix(mnx,(sr.xy*2.-1.)*.75,mcov); mrou=mix(mrou,.7,mcov); mmet*=1.-mcov; } }
 /*sol*/`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mrou*roughness;').replace('#include <metalnessmap_fragment>','float metalnessFactor=max(mmet,metalness);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(tbnOf(-vViewPosition,normal,vUvm)*vec3(mnx,1.));')
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n if(mid==17){material.specularColor=vec3(.10);}')
      .replace('#include <aomap_fragment>',`{ float ao=vMat.z>0.?vMat.z/255.:1.; if(abs(WN.y)<.75)ao*=mix(.55,1.,smoothstep(-.05,.85,vWp.y)); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; if(mcov>.5)reflectedLight.directSpecular+=glint(vWp,vWp-cameraPosition)*reflectedLight.directDiffuse*3.; }`);
    opts.more?.(s); }; m.customProgramCacheKey=()=>'ville'+def+(opts.key||''); return nightly(m); }

/* Sources des textures (textures/*.jpg), toutes CC0. */
export const SOURCES=[
 {title:'Mur peint, PaintedPlaster017',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/PaintedPlaster017'},
 {title:'Planches à clin, WoodSiding009',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/WoodSiding009'},
 {title:'Planches verticales, WoodSiding011',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/WoodSiding011'},
 {title:'Bardeaux de toit, RoofingTiles003',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/RoofingTiles003'},
 {title:'Bardeaux de bois, WoodSiding006',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/WoodSiding006'},
 {title:'Béton, Concrete034',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Concrete034'},
 {title:'Asphalte, Asphalt026C',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Asphalt026C'},
 {title:'Écorce, Bark001',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Bark001'},
 {title:'Neige, Snow010A',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Snow010A'},
 {title:'Planches, Planks012',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Planks012'},
 {title:'Glace, Ice003',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Ice003'},
 {title:'Plancher de bois, WoodFloor051',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/WoodFloor051'},
 {title:'Plancher de bois pâle, WoodFloor041',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/WoodFloor041'},
 {title:'Bois verni, Wood066',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Wood066'},
 {title:'Placage de bois, Wood049',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Wood049'},
 {title:'Lin, Fabric030',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Fabric030'},
 {title:'Velours côtelé, Fabric026',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Fabric026'},
 {title:'Tapis, Carpet013',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Carpet013'},
 {title:'Marbre blanc, Marble012',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Marble012'},
 {title:'Marbre noir, Marble006',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Marble006'},
 {title:'Cuir, Leather037',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Leather037'},
 {title:'Céramique blanche, Tiles107',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Tiles107'},
 {title:'Céramique à motifs, Tiles074',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Tiles074'},
 {title:'Carreaux, Tiles131',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Tiles131'},
 {title:'Dalles, Tiles093',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Tiles093'},
 {title:'Terrazzo, Terrazzo003',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Terrazzo003'},
 {title:'Osier, Wicker007A',source:'ambientCG',license:'CC0 1.0',url:'https://ambientcg.com/a/Wicker007A'},
 {title:'Brique, brick_wall_001',source:'Poly Haven',license:'CC0 1.0',url:'https://polyhaven.com/a/brick_wall_001'},
 {title:'Pierre, stone_wall_04',source:'Poly Haven',license:'CC0 1.0',url:'https://polyhaven.com/a/stone_wall_04'},
 {title:'Bois gris, wood_planks_grey',source:'Poly Haven',license:'CC0 1.0',url:'https://polyhaven.com/a/wood_planks_grey'},
 {title:'Champ de neige, snow_field_aerial',source:'Poly Haven',license:'CC0 1.0',url:'https://polyhaven.com/a/snow_field_aerial'},
 {title:'Ciel, table_mountain_1_puresky',source:'Poly Haven',license:'CC0 1.0',url:'https://polyhaven.com/a/table_mountain_1_puresky'}];
