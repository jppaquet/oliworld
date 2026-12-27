import * as THREE from 'three';
import { G } from './build.js';
import { MAT, townMat } from './matter.js';
/* Outils de construction du parc: pièces tournées, barres, fenêtres en ogive, tours de château. */
const {PI,sin,cos,max,min,abs,hypot,round}=Math;
export const GOLD=0xd9a93f, IVORY=0xece7ee, STONE=0xd9d3df, TEAL=0x1c7d84, PLUM=0x6a2f72, ROSE=0xc2486b, NAVY=0x1b2547, WHITE=0xf6f3f7, IRON=0x2a2d3a;
// profil tourné autour de y: [[rayon, hauteur], …] de bas en haut; smooth: arrondi d'un seul tenant
const CC=new THREE.Color();
export function lathe(b,x,y,z,prof,color,n=24,smooth=false){ CC.setHex(color); const N=prof.length,id=b.mat||(color===0xf5f7ff?11:0),rm=prof.reduce((m,p)=>max(m,p[0]),0),L=[0]; for(let i=1;i<N;i++)L.push(L[i-1]+hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));
  const nr=(p,q)=>{const dr=q[0]-p[0],dy=q[1]-p[1],l=hypot(dr,dy)||1;return [dy/l,-dr/l];}, seg=prof.slice(1).map((q,i)=>nr(prof[i],q)), at=(i,k)=>{ if(!smooth)return seg[k]; const e=seg[max(0,i-1)],f=seg[min(N-2,i)],a=e[0]+f[0],c=e[1]+f[1],l=hypot(a,c)||1;return [a/l,c/l]; };
  const put=(i,k,j)=>{const a=j/n*PI*2,p=prof[i],[m,ny]=at(i,k),s=sin(a),c=cos(a);b.put(x+s*p[0],y+p[1],z+c*p[0],s*m,ny,c*m,a*rm,y+p[1]===y+prof[0][1]&&seg[k][0]===0?L[i]:abs(seg[k][0])<.3?L[i]:y+p[1],CC.r,CC.g,CC.b,id,b.ex);};
  for(let i=1;i<N;i++)for(let j=0;j<n;j++){put(i-1,i-1,j);put(i-1,i-1,j+1);put(i,i-1,j);put(i-1,i-1,j+1);put(i,i-1,j+1);put(i,i-1,j);} return b; }
const A=new THREE.Vector3(),B=new THREE.Vector3(),T=new THREE.Vector3(),U=new THREE.Vector3(),W=new THREE.Vector3();
// barre ronde entre deux points
export function rod(b,p,q,r,color,n=8,r1=r){ A.set(...p);B.set(...q);T.subVectors(B,A).normalize();U.set(0,1,0);if(abs(T.y)>.95)U.set(1,0,0);W.crossVectors(T,U).normalize();U.crossVectors(W,T); const u=U.toArray(),w=W.toArray(); b.grid(n,1,(s,v)=>{const a=s*PI,k=(v+1)/2,R=r+(r1-r)*k,c=cos(a)*R,d=sin(a)*R;return [0,1,2].map(i=>p[i]+(q[i]-p[i])*k+w[i]*d+u[i]*c);},color,true); return b; }
// tuyau qui suit des points
export function tube(b,pts,r,color,n=8){ const F=[],M=pts.length; let u=null; for(let i=0;i<M;i++){ T.set(...pts[min(M-1,i+1)]).sub(A.set(...pts[max(0,i-1)])).normalize(); if(!u){U.set(0,1,0);if(abs(T.y)>.95)U.set(1,0,0);u=U.clone();} W.crossVectors(T,u).normalize();u.crossVectors(W,T).normalize();F.push([W.toArray(),u.toArray()]); }
  b.grid(n,M-1,(s,v)=>{const i=round((v+1)/2*(M-1)),a=s*PI,c=cos(a)*r,d=sin(a)*r,[w,q]=F[i];return [0,1,2].map(k=>pts[i][k]+w[k]*d+q[k]*c);},color,true); return b; }
export const ball=(b,x,y,z,r,color,ry=r)=>b.add(G.sphere,x,y,z,r*2,ry*2,r*2,color);
// contour en ogive: base au centre en (0,0), sens antihoraire
const ogive=(w,h,n=6)=>{ const s=max(.1,h-w*.866),p=[[-w/2,0],[w/2,0]]; for(let i=0;i<=n;i++){const a=i/n*PI/3;p.push([-w/2+w*cos(a),s+w*sin(a)]);} for(let i=n-1;i>=0;i--){const a=i/n*PI/3;p.push([w/2-w*cos(a),s+w*sin(a)]);} return p; };
const arc=(w,h,n=14)=>{ const s=max(.1,h-w/2),p=[[-w/2,0],[w/2,0]]; for(let i=0;i<=n;i++){const a=i/n*PI;p.push([cos(a)*w/2,s+sin(a)*w/2]);} return p; };
export const outline={ogive,arc};
// cadre qui suit un contour: face avant, tranche du dedans, tranche du dehors
export function trim(M,p,t,d,color,z=0){ const L=[...p,p[0]],N=L.length-1,out=L.map((q,i)=>{const a=p[(i-1+p.length)%p.length],c=p[(i+1)%p.length],dx=c[0]-a[0],dy=c[1]-a[1],l=hypot(dx,dy)||1;return [q[0]+dy/l*t,q[1]-dx/l*t];}),I=u=>round((u+1)/2*N);
  M.grid(N,1,(u,v)=>{const q=(v<0?L:out)[I(u)];return [q[0],q[1],z+d];},color); M.grid(N,1,(u,v)=>[...L[I(u)],z+(v<0?0:d)],color); M.grid(N,1,(u,v)=>[...out[I(u)],z+(v<0?d:-.05)],color); return M; }
// vitre pleine dans un contour (la pièce derrière est simulée par matter.js)
export function glass(M,p,lit,seed,z=.02){ let x0=0,x1=0,y1=0;for(const q of p){x0=min(x0,q[0]);x1=max(x1,q[0]);y1=max(y1,q[1]);} const X=(x1-x0)/2,Y=y1/2,v=q=>M.put(q[0],q[1],z,0,0,1,q[0],q[1]-Y,X/8,Y/8,seed,17,round(lit*255)); for(let i=0;i<p.length;i++){v([0,Y]);v(p[i]);v(p[(i+1)%p.length]);} return M; }
// surface pleine de couleur dans un contour
export function fill(M,p,color,z=.02){ let y1=0;for(const q of p)y1=max(y1,q[1]); const N=p.length; M.grid(N,1,(u,v)=>{const q=v<0?p[round((u+1)/2*N)%N]:[0,y1/2];return [q[0],q[1],z];},color,true); return M; }
export function lancet(b,x,y,z,ry,w,h,{lit=.4,seed=.5,col=WHITE,t=.16,bar=true}={}){ return b.sub(x,y,z,ry,M=>{ const p=ogive(w,h); glass(M,p,lit,seed); M.as(MAT.stone,.3); trim(M,p,t,.2,col); M.box(0,-.12,.14,w+t*3,.2,.36,col); M.as(MAT.metal); if(bar){M.box(0,h*.46,.06,.05,h*.92,.05,IRON);for(const k of [.3,.6])M.box(0,h*k,.06,w,.05,.05,IRON);} M.as(); }); }
export const pennant=(b,x,y,z,c,s=1,ry=.7)=>b.sub(x,y,z,ry,M=>{ M.as(MAT.cloth); for(const f of [false,true])M.grid(8,1,(u,v)=>{const k=(u+1)/2;return [k*2.6*s,v*.5*s*(1-k)+k*.1*s,sin(k*5)*.16*s];},c,f); M.as(); });
/* Tour ronde: fût, corbeaux, créneaux, toit en chapeau de fée, boule dorée. win: [[hauteur, angle, largeur, haut], …] */
export function tower(b,x,z,y0,r,h,o={}){ const {roof=r*3.2,col=IVORY,rc=TEAL,n=22,mer=true,over=mer?.5:.28,foot=true,win=[],flag=0,seed=1,lite=false}=o,R=r+over,top=y0+h;
  b.as(MAT.stucco,.1); lathe(b,x,y0,z,[[r,foot?1.9:0],[r,h-1.3],[R,h-.35],[R,h+(mer?.25:0)]],col,n); if(foot){b.as(MAT.stone,.2);lathe(b,x,y0,z,[[r*1.16,0],[r*1.1,1.6],[r*1.0,1.95]],STONE,n);} if(!lite&&r>1.9){ b.as(MAT.stucco); const nb=round(r*h*.16),H=(i,k)=>{const q=sin((i+1)*k+seed*37.7+x)*43758.5;return q-Math.floor(q);}; for(let i=0;i<nb;i++){const a=H(i,12.99)*PI*2,yy=y0+2.6+H(i,78.23)*(h-5);b.box(x+sin(a)*r,yy,z+cos(a)*r,.72,.34,.08,0xd9d1de,a);if(H(i,39.3)>.5)b.box(x+sin(a+.5/r)*r,yy+.42,z+cos(a+.5/r)*r,.6,.32,.08,0xded7e3,a+.5/r);} }
  if(!lite){ b.as(MAT.metal); lathe(b,x,top-.32,z,[[R,0],[R+.09,.05],[R+.09,.2],[R,.25]],GOLD,n); b.as(MAT.stone,.2); lathe(b,x,y0+h*.55,z,[[r,0],[r+.12,.06],[r+.12,.3],[r,.38]],WHITE,n); }
  if(mer){ b.as(MAT.stone,.5); lathe(b,x,top,z,[[R,.25],[.1,.26]],STONE,n); const k=max(8,round(R*3.1)); if(!lite)for(let i=0;i<k;i++){const a=i/k*PI*2;b.box(x+sin(a)*(R-.16),top+.62,z+cos(a)*(R-.16),R*2.9/k,.76,.34,col,a);} }
  const e=mer?R-.42:R+.42,y=top+(mer?.25:-.05),N=9,P=[]; for(let i=0;i<=N;i++){const t=i/N;P.push([e*(1-t)**1.32+.05,t*roof]);} b.as(MAT.shake,.34); lathe(b,x,y,z,P,rc,n,true); if(!mer){b.as(MAT.wood);lathe(b,x,y,z,[[r*.9,-.04],[e+.05,0]],WHITE,n);}
  b.as(MAT.metal); const s=max(.6,r*.34); lathe(b,x,y+roof-.12,z,[[.05,0],[.2*s,.12*s],[.36*s,.4*s],[.2*s,.72*s],[.07*s,.86*s],[.05*s,2.2*s],[.01,2.6*s]],GOLD,10); if(flag)pennant(b,x,y+roof+1.75*s,z,flag,max(.7,s),.7+seed); b.as();
  if(!lite)win.forEach(([hy,a,w=.8,hh=2.2],i)=>lancet(b,x+sin(a)*(r-.02),y0+hy,z+cos(a)*(r-.02),a,w,hh,{lit:.3+.5*((i*7+seed*3)%5)/5,seed:((i*13+seed*7)%17)/17,t:.13,bar:w>.7})); return b; }
// la nuit, une aurore glisse sur les murs du château et les façades sont éclairées d'en bas
export const feeMat=({x,z})=>townMat({key:'feerie',more:s=>{ s.fragmentShader=s.fragmentShader.replace('/*sol*/',`if(mid!=17&&mid!=21&&uNight>.01){ float d=length(vWp.xz-vec2(${x.toFixed(1)},${z.toFixed(1)})),ch=1.-smoothstep(27.,33.,d),w=sin(vWp.x*.085+vWp.y*.11+uTime*.33)+.6*sin(vWp.z*.12-vWp.y*.06-uTime*.21); vec3 au=mix(vec3(.10,.95,.55),vec3(.55,.20,1.),smoothstep(-1.,1.1,w)); float up=.30+.70*exp(-vWp.y*.030); vec3 warmth=vec3(1.,.66,.36)*exp(-vWp.y*.20)*.30; totalEmissiveRadiance+=diffuseColor.rgb*uNight*mix(warmth,au*up*.62+vec3(1.,.72,.45)*exp(-vWp.y*.16)*.45,ch)*(WN.y>.75?.25:1.); }`); }});
