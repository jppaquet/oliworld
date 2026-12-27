import * as THREE from 'three';
/* ---------- musique: boucle disco originale, entièrement synthétisée ---------- */
export const BPM=116, STEP=60/BPM/4;
const hz=m=>440*2**((m-69)/12);
// quatre accords (basse, notes) puis un motif: [pas, note, durée en pas]
const CH=[[38,[62,65,69,76]],[34,[62,65,70,74]],[43,[62,65,70,77]],[36,[64,67,70,74]]];
const BASS=[[0,0],[2,12],[4,0],[6,12],[7,7],[8,0],[10,12],[11,0],[13,7],[14,12]];
const LEAD=[[[0,81,3],[4,77,2],[7,79,2],[10,76,4]],[[2,74,2],[5,77,2],[8,82,3],[12,81,3]],[[0,79,2],[3,82,2],[6,86,4],[11,84,2],[14,82,2]],[[0,79,5],[6,76,2],[9,72,2],[12,74,4]]];
export function band(ctx,out){ // programme un pas de double croche à l'instant t
  const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate), d=noise.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const echo=ctx.createDelay(1), fb=ctx.createGain(); echo.delayTime.value=STEP*3; fb.gain.value=.32; echo.connect(fb).connect(echo); echo.connect(out);
  const env=(t,a,v,l)=>{const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+l);return g;};
  const filt=(type,f,q=.7)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;};
  const osc=(type,f,t,l,to,det=0)=>{const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=det;o.connect(to);o.start(t);o.stop(t+l+.05);return o;};
  const hiss=(t,l,v,f,type='highpass')=>{const s=ctx.createBufferSource(),g=env(t,.002,v,l);s.buffer=noise;s.connect(filt(type,f)).connect(g).connect(out);s.start(t,Math.random()*.5);s.stop(t+l+.05);};
  return (n,t)=>{ const s=n%16,bar=Math.floor(n/16),[root,notes]=CH[bar%4],part=Math.floor(bar/4)%4;
    if(s%4===0){const g=env(t,.003,.95,.3);g.connect(out);const o=osc('sine',135,t,.3,g);o.frequency.exponentialRampToValueAtTime(46,t+.11);hiss(t,.02,.12,2500);}
    if(s%8===4)for(const k of [0,.012,.026])hiss(t+k,k>.02?.17:.03,.3,1500,'bandpass');
    hiss(t,.035,s%2?.05:.09,8500); if(s%4===2)hiss(t,.17,.17,7200);
    if(bar%8===7&&s>11)hiss(t,.08,.2,1900,'bandpass');
    for(const [p,i] of BASS)if(p===s){const g=env(t,.006,.34,STEP*1.7),f=filt('lowpass',900,3);f.frequency.setValueAtTime(1100,t);f.frequency.exponentialRampToValueAtTime(260,t+STEP*1.6);f.connect(g).connect(out);osc('sawtooth',hz(root+i),t,STEP*1.7,f);osc('square',hz(root+i),t,STEP*1.7,f,-6);}
    if([3,6,10,11,14].includes(s)){const g=env(t,.003,.075,.1),f=filt('bandpass',1900,.9);f.connect(g).connect(out);for(const m of notes)osc('sawtooth',hz(m),t,.1,f,4);}
    if(s===0&&part!==0){const l=STEP*16,g=env(t,.12,.05,l),f=filt('lowpass',2400);f.connect(g).connect(out);for(const m of notes)for(const q of [-9,9])osc('sawtooth',hz(m+12),t,l,f,q);}
    if(part>=2)for(const [p,m,l] of LEAD[bar%4])if(p===s){const g=env(t,.01,.13,STEP*l+.12),f=filt('lowpass',3200);f.connect(g);g.connect(out);g.connect(echo);osc('triangle',hz(m),t,STEP*l+.12,f);osc('sawtooth',hz(m),t,STEP*l+.12,f,7);}
  };
}
export function makeMusic(){
  let ctx,lp,vol,timer,play,n=0,next=0,t0=0,clock=0;
  return { get on(){return !!timer;},
    start(){ clock=performance.now(); try{ ctx=new AudioContext(); const comp=ctx.createDynamicsCompressor(); lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=18000; vol=ctx.createGain(); vol.gain.value=.5; const bus=ctx.createGain(); bus.connect(comp).connect(lp).connect(vol).connect(ctx.destination); play=band(ctx,bus); ctx.resume?.(); n=0; next=t0=ctx.currentTime+.06; }catch(e){ctx=null;}
      timer=setInterval(()=>{ if(!ctx||ctx.state!=='running')return; if(next<ctx.currentTime)next=ctx.currentTime+.02; while(next<ctx.currentTime+.16){play(n++,next);next+=STEP;} },25); },
    stop(){ clearInterval(timer); timer=null; const c=ctx; ctx=null; if(c){vol.gain.setTargetAtTime(0,c.currentTime,.05);setTimeout(()=>c.close(),350);} },
    muffle(up){ if(ctx){lp.frequency.setTargetAtTime([18000,420,240][up],ctx.currentTime,.15);vol.gain.setTargetAtTime([.5,.3,.16][up],ctx.currentTime,.15);} }, // on l'entend à travers le plancher
    hide(h){ if(ctx)h?ctx.suspend():ctx.resume(); },
    beat(){ const s=ctx?ctx.currentTime-t0:(performance.now()-clock)/1000; return Math.max(0,s)/STEP/4; } };
}

/* ---------- lumières ---------- */
export const GL=`uniform float uOn,uT,uBeat;uniform vec3 uBall,uPole;varying vec3 vWP,vWN;
float dh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 dhue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
vec3 led(vec3 p){return dhue(dot(p,vec3(.085,.16,.085))-uT*.09);}`;
export const SURF=`vec3 discoLight(){vec3 q=vWP-uBall;float r=length(q);q/=r;float R=17.,lat=(asin(clamp(q.y,-1.,1.))/3.14159+.5)*R,row=floor(lat),cl=cos(((row+.5)/R-.5)*3.14159),n=max(3.,floor(cl*30.));
float a=fract((atan(q.z,q.x)+uT*.2)/6.28318)*n,col=floor(a);vec2 f=vec2((fract(a)-.5)*(6.28318*cl/n)/(3.14159/R),fract(lat)-.5);
float m=smoothstep(.33,.2,length(f))*step(.4,dh(vec2(col,row)))*pow(max(dot(vWN,-q),0.),.35)*2.1/(1.+r*.13);
vec3 c=mix(vec3(1.),dhue(dh(vec2(row,col))),.7)*m;
c+=led(vWP)*exp(-max(2.26-vWP.y,0.)*3.4)*(.2+.1*uBeat);
float d=length(vWP.xz-uPole.xz);c+=led(vWP*3.)*exp(-max(vWP.y,0.)*6.)*exp(-pow((d-1.85)/.6,2.))*(.5+.2*uBeat);
return c*uOn;}`;
export const discoUniforms=()=>({uOn:{value:0},uT:{value:0},uBeat:{value:0},uBall:{value:new THREE.Vector3()},uPole:{value:new THREE.Vector3()}});
export function lit(mat,U){ mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position+vec3(modelMatrix[3]);vWN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL+SURF).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(uOn>.001)totalEmissiveRadiance+=discoLight();'); }; return mat; }
const VS='varying vec3 vWP,vWN;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vWN=normal;gl_Position=projectionMatrix*viewMatrix*w;}';
export const ledMat=U=>new THREE.ShaderMaterial({uniforms:U,vertexShader:VS.replace('varying vec2 vU;','').replace('vU=uv;',''),fragmentShader:GL+'void main(){vec3 c=mix(led(vWP),vec3(1.),.22)*(.82+.18*uBeat);gl_FragColor=vec4(mix(vec3(.80,.81,.83),c,uOn),1.);}'});
export function makeBall(U,r){
  const g=new THREE.Group(), ball=new THREE.Mesh(new THREE.SphereGeometry(r,52,30),new THREE.ShaderMaterial({uniforms:{...U,uA:{value:0}},vertexShader:VS,
    fragmentShader:GL+`varying vec2 vU;uniform float uA;void main(){vec2 k=vU*vec2(26.,15.),c=floor(k),f=fract(k);vec2 e=(c+.5)/vec2(26.,15.);float ph=e.x*6.28318,th=(1.-e.y)*3.14159;
      vec3 n=vec3(-cos(ph)*sin(th),cos(th),sin(ph)*sin(th));n=vec3(n.x*cos(uA)+n.z*sin(uA),n.y,-n.x*sin(uA)+n.z*cos(uA));vec3 v=normalize(vWP-cameraPosition),q=reflect(v,n);
      float b=dh(floor(q.xy*4.)+floor(q.z*4.)*7.),up=q.y*.5+.5;vec3 off=vec3(.34,.37,.44)+vec3(.62,.60,.56)*b*(.45+.55*up);vec3 on=mix(vec3(.10,.09,.16),mix(dhue(b+uT*.05),vec3(1.),step(.8,b)),.35+.65*b);
      vec3 col=mix(off,on,uOn);float g=step(.07,f.x)*step(.08,f.y);gl_FragColor=vec4(col*mix(.28,1.,g),1.);}`}));
  g.add(ball);
  const beams=new THREE.Group(); for(let i=0;i<7;i++){const a=i/7*6.283,L=3.4,c=new THREE.Mesh(new THREE.ConeGeometry(.17,L,10,1,true).translate(0,-L/2,0),new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(i/7,1,.55),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})); c.rotation.set(0,a,Math.PI/2+.42+(i%3)*.16,'YXZ'); c.rotation.z=1.05-(i%3)*.17; beams.add(c);} g.add(beams);
  return {g,ball,beams};
}
