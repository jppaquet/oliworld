import * as THREE from 'three';
import { thing } from './physics.js';
import { G, rng } from './build.js';
import { MAT } from './matter.js';
/* L'architecture du village: fenêtres, portes, toits enneigés, galeries, et les neuf sortes de bâtiments.
   Tout se dessine dans b = {main, side, glow}; +z regarde la rue, y = 0 au sol. Les dimensions de DIM servent aussi aux collisions et aux intérieurs. */
export const SNOW=0xf5f7ff;
export const DIM={bungalow:[13,9,3.1],cottage:[9.6,9,5.8],canadienne:[12,8.6,3.3],plex:[9,10.5,6.6],shop:[11,9,4.2],chalet:[10,11,3.3],moderne:[13,9,6],villa:[16,10.5,6.4],commerce:[13,10.5,7.4]};
// R: tirage au sort du village (fourni par town.js); own: tirage propre au bâtiment en cours, sans effet sur la suite
let R=Math.random, own=rng(9), look={grid:0,lit:.24,sash:0xf2f2ef}; export const bind=r=>{R=r;}, seed=k=>{own=rng(k);}; const oo=(a,b)=>a+own()*(b-a), hold=a=>a[Math.floor(own()*a.length)];
const C=new THREE.Color(), HSL={}; const sat=c=>{C.setHex(c).getHSL(HSL);return HSL.s*(1-Math.abs(2*HSL.l-1));};
// couleurs de peinture et de brique: moins vives qu'un crayon de cire
export const calmDown=(c,s=.72,l=.94)=>{C.setHex(c).getHSL(HSL);return C.setHSL(HSL.h,HSL.s*s,HSL.l*l).getHex();};
const dark=(c,k)=>C.setHex(c).multiplyScalar(k).getHex(), warp=t=>Math.sign(t)*(1-(1-Math.abs(t))**2.1);
const CONC=0x9d9a95, IRON=0x1d1f24, ZINC=0xb9bec4;

/* ---------- neige et glace ---------- */
// neige d'un toit à deux versants, d'un bord à l'autre par-dessus le faîte; part couverte cov, épaisseur T
function gableSnow(M,W,L,a,top,cov,T,small){ const hw=W/2-.02,ph=own()*6.28,sa=Math.sin(a),ca=Math.cos(a),wave=cov<.97?.10:.012,nu=small?4:cov<.97?Math.min(34,Math.round(W*1.9)):Math.max(6,Math.min(18,Math.round(W/1.25)));
  M.as(MAT.snow).grid(nu,small?8:12,(u,v)=>{ const U=warp(u),V=warp(v),k=Math.sign(V)||1,A=Math.abs(V),x=U*hw,c=cov+wave*(Math.sin(x*1.35+ph)*.6+Math.sin(x*3.1+ph*2+k)*.4),q=A*(L+(cov>=.97?.07:0))*Math.min(c,1.01),t=T*Math.sqrt(Math.max(0,(1-Math.abs(U)**9)*(1-A**9)))*(1+.16*Math.sin(x*.8+ph)*Math.cos(q*1.3+ph)),r=.3,qs=Math.sqrt(q*q+r*r)-r,m=Math.min(1,q/.45); return [x,top+.13-sa*qs+(1-(1-ca)*m)*t,k*(ca*q+sa*t*m)]; },SNOW); M.as(); }
// neige posée à plat (toit plat, dessus de mur): bombée, bords ronds
export function flatSnow(M,x,y,z,w,d,T=.24,n=0){ const ph=own()*6.28,nu=n||Math.max(4,Math.min(14,Math.round(w/1.4))),nv=n||Math.max(4,Math.min(12,Math.round(d/1.4))); const k=M.mat,s=M.sn,e=M.ex; M.as(MAT.snow).grid(nu,nv,(u,v)=>{const U=warp(u),V=warp(v),X=U*w/2,Z=V*d/2;return [x+X,y+T*Math.sqrt(Math.max(0,(1-U**8)*(1-V**8)))*(1+.15*Math.sin(X*.9+ph)*Math.cos(Z*.8+ph)),z+Z];},SNOW); M.as(k,s,e); }
// glaçons le long d'un débord, de x0 à x1, plan z
function icicles(M,x0,x1,y,z,k=1){ const n=Math.round((x1-x0)*k*1.5); M.as(MAT.ice).when(32); for(let i=0;i<n;i++){ if(own()<.42)continue; const l=.08+own()**2.2*.62; M.add(G.ice,x0+(i+own())/n*(x1-x0),y,z+oo(-.03,.03),.035+l*.055,l,.035+l*.055,0xdfeaf4); } M.as().when(); }

/* ---------- toits ---------- */
/* Toit à pignon, faîte le long de x. o: metal (tôle), cov, small (lucarne ou petit toit), trim, gut (gouttière) */
export function roofX(b,w,d,h,rh,ov,col,x=0,z=0,ry=0,wall,o={}){ const M=b.main,S=b.side,k0=M.base.clone(),k1=S.base.clone(),loc=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z); M.base.multiply(loc); S.base.multiply(loc);
  const s=rh/(d/2),a=Math.atan(s),L=(d/2+ov)/Math.cos(a),W=w+ov*(o.small?.9:1.3),top=h+rh,metal=o.metal??sat(col)>.3,small=o.small??w*d<14,trim=o.trim??0xeeece6,ca=Math.cos(a),sa=Math.sin(a),ye=top-sa*L,ze=ca*L; col=o.raw?col:calmDown(col,.8,.9);
  S.add(G.prism,0,h,0,w-.02,rh,d,wall);
  for(const k of [1,-1]){ const cy=top-sa*L/2,cz=k*ca*L/2; M.as(metal?MAT.seam:MAT.roof).box(0,cy+.065,cz,W,.1,L,col,0,k*a); M.as(MAT.paint).box(0,cy-.002,cz,W-.03,.05,L-.03,trim,0,k*a);
    for(const q of [1,-1]) M.box(q*(W/2-.02),cy-.035,cz,.05,.2,L+.02,trim,0,k*a); // planche de rive
    if(!small){ M.box(0,ye-.03,k*(ze-.02),W-.06,.2,.05,trim); M.as(MAT.metal).box(0,ye+.02,k*(ze+.06),W-.02,.12,.12,o.gut??trim); M.as(); } } // bordure et gouttière
  const cov=o.cov??(metal?oo(.42,.82):own()<.78?1:oo(.6,.93)); gableSnow(M,W,L,a,top,cov,small?.16:oo(.2,.34),small); if(cov>=.97&&!small) for(const k of [1,-1]) if(own()<.75) icicles(M,-W/2+.2,W/2-.2,ye-.02,k*(ze+.12));
  M.as(); M.base.copy(k0); S.base.copy(k1); }
// toit à quatre versants
function hip(b,w,d,h,rh,ov,col,trim){ const M=b.main,X=w/2+ov,Z=d/2+ov,r=X-Z,a=Math.atan(rh/Z),c=calmDown(col,.7,.85); C.setHex(c); const cr=C.r,cg=C.g,cb=C.b,tri=(P,n,ax)=>{for(const p of P)M.put(p[0],p[1],p[2],n[0],n[1],n[2],ax?p[2]:p[0],Math.hypot(p[1],ax?p[0]:p[2]),cr,cg,cb,MAT.roof);},y0=h+.06,y1=h+rh,sa=Math.sin(a),ca=Math.cos(a);
  for(const k of [1,-1]){ const A=[-X*k,y0,Z*k],B=[X*k,y0,Z*k],D=[r*k,y1,0],E=[-r*k,y1,0]; tri([A,B,D,A,D,E],[0,ca,sa*k]); tri([[X*k,y0,Z*k],[X*k,y0,-Z*k],[r*k,y1,0]],[sa*k,ca,0],1); }
  M.as(MAT.paint).box(0,h-.02,0,2*X,.16,2*Z,trim); M.as(MAT.metal); for(const k of [1,-1]){ M.box(0,h+.04,k*(Z+.05),2*X+.2,.12,.12,trim); M.box(k*(X+.05),h+.04,0,.12,.12,2*Z+.1,trim); }
  const ph=own()*6; M.as(MAT.snow).grid(20,14,(u,v)=>{ const px=warp(u)*(X-.05),pz=warp(v)*(Z-.05),q=Math.min((X-Math.abs(px))/Z,(Z-Math.abs(pz))/Z),e=Math.min(1,q/.10); return [px,y0+.03+rh*Math.min(q,.985)+.26*Math.sqrt(1-(1-e)**2)*(1+.15*Math.sin(px+ph)*Math.cos(pz*.9)),pz]; },SNOW); M.as(); }
// toit plat avec parapet
function deck(b,w,d,y,trim,up=.45){ const M=b.main; M.as(MAT.metal); for(const k of [1,-1]){ M.box(0,y+up/2,k*(d/2-.08),w+.12,up,.22,trim); M.box(k*(w/2-.08),y+up/2,0,.22,up,d,trim); M.box(0,y+up+.03,k*(d/2-.08),w+.24,.06,.34,dark(trim,.8)); M.box(k*(w/2-.08),y+up+.03,0,.34,.06,d+.1,dark(trim,.8)); } M.as(); flatSnow(M,0,y,0,w-.36,d-.36,up*.72); for(const k of [1,-1]) flatSnow(M,0,y+up+.05,k*(d/2-.08),w+.16,.3,.13,4); }
export function chimney(b,x,z,y0,y1,w=.9,d=.9,mat=MAT.brick,col=0x7d4a3d){ const M=b.main; M.as(mat).box(x,(y0+y1)/2,z,w,y1-y0,d,col); M.as(MAT.concrete,.95).box(x,y1+.06,z,w+.18,.12,d+.18,CONC); M.as(MAT.metal).add(G.pipe,x,y1+.3,z,.24,.42,.24,0x4a4d52); M.as(); }

/* ---------- ouvertures ---------- */
/* Fenêtre posée sur une face; (x,y,z) = centre sur le mur, ry = orientation. Chambranle en saillie, châssis, vitre en retrait avec une pièce simulée derrière. */
export function win(b,x,y,z,w,h,trim,shut,ry=0){ const q=R(); if(q<.62)R(); const lit=q<look.lit?.55+q/look.lit*.45:0,sd=(q*37.7)%1,F=look.sash; b.main.sub(x,y,z,ry,M=>{ const g=look.grid;
    M.as(MAT.paint).frame(0,0,0,w,h,.1,0,.085,trim).frame(0,0,0,w-.1,h-.1,.05,.02,.055,F).pane(0,0,.026,w-.1,h-.1,lit,sd);
    const v=w>2.5?[-w*.24,w*.24]:w>1.15?[0]:[]; for(const u of v) M.box(u,0,.04,.07,h-.1,.05,F); if(g){ for(const t of [-1/6,1/6]) M.box(0,t*h,.038,w-.1,.028,.03,F); if(w>=.8) for(const u of w>1.15?[-w/4,w/4]:[0]) M.box(u,0,.036,.028,h-.1,.03,F); } else if(w<=1.15&&h>1.05) M.box(0,0,.04,w-.1,.055,.05,F);
    M.box(0,-h/2-.12,.075,w+.3,.05,.17,trim); M.as(MAT.snow).box(0,-h/2-.07,.085,w+.14,.05,.12,SNOW); if(shut!==undefined){ M.as(MAT.vinyl); for(const k of [1,-1]) M.box(k*(w/2+.33),0,.03,.42,h+.16,.05,calmDown(shut,.75,.8)); } M.as(); }); }
// grande vitrine, allumée
function shopWin(b,x,y,z,w,h,col,n=3){ b.main.sub(x,y,z,0,M=>{ M.as(MAT.metal).frame(0,0,0,w,h,.09,0,.1,col).pane(0,0,.03,w,h,.9,own()); for(let i=1;i<n;i++) M.box(-w/2+w*i/n,0,.05,.06,h,.06,col); M.box(0,h*.3,.05,w,.05,.06,col); M.as(); }); }
/* Porte d'acier: chambranle, deux panneaux, vitre, poignée. lamp: applique à côté */
export function door(b,x,y,z,col,trim,lamp=0){ const c=calmDown(col,.8,.85); b.main.sub(x,y,z,0,M=>{ M.as(MAT.paint).frame(0,1.05,0,1,2.1,.11,0,.09,trim).box(0,1.05,.02,1,2.1,.05,c); M.frame(0,1.5,.045,.56,.92,.05,0,.03,c).pane(0,1.5,.05,.56,.92,R===Math.random?.4:.35,own()); M.box(0,.52,.05,.62,.66,.025,dark(c,1.12)).box(0,.52,.056,.5,.54,.03,c); M.as(MAT.metal).add(G.sphere,.4,1.02,.1,.07,.07,.07,0xb79a5c).box(.4,1.18,.055,.06,.12,.03,0xb79a5c); M.box(0,.015,.09,1.1,.05,.2,0x8f9196);
    if(lamp){ M.box(lamp*.82,1.93,.07,.12,.26,.12,IRON); M.as(MAT.lamp,0,40).box(lamp*.82,1.9,.1,.09,.15,.09,0xffd9a0); M.as(MAT.metal).box(-lamp*.84,1.2,.07,.32,.2,.12,IRON); } M.as(); }); }
const step=(M,x,y,z,w,n,rise,run,col,mat)=>{ M.as(mat,.35); for(let i=0;i<n;i++) M.box(x,(rise*(n-i)-.0)/2,z+run*(i+.5),w,rise*(n-i),run,col); M.as(); };
// garde-corps de bois ou de fer
function rail(M,x,z,l,y,col,ry=0,iron=0){ M.sub(x,y,z,ry,M=>{ M.as(iron?MAT.metal:MAT.paint,.8).box(0,.92,0,l,iron?.045:.07,iron?.05:.1,col).box(0,.13,0,l,.04,.05,col); M.as(iron?MAT.metal:MAT.paint); const n=Math.max(2,Math.round(l/(iron?.17:.2))); for(let i=0;i<=n;i++){ const e=!(i%Math.round(n/Math.max(1,Math.round(l/1.6)))),t=iron?(e?.04:.018):(e?.09:.035); M.add(G.bar,-l/2+l*i/n,e?.5:.52,0,t,e?1:.8,t,col); } M.as(); }); }
/* Galerie couverte sur toute la façade */
function porch(b,w,z,dp,y,trim,roofCol,H,metal){ const M=b.main; M.as(MAT.plank,.25).box(0,y-.04,z+dp/2,w,.08,dp,0x857c72); M.as(MAT.plank).box(0,(y-.08)/2,z+dp-.05,w-.1,y-.08,.04,0x5f5a54); for(const k of [1,-1]) M.box(k*(w/2-.05),(y-.08)/2,z+dp/2,.04,y-.08,dp-.1,0x5f5a54); step(M,0,0,z+dp,1.9,2,y/3,.3,0x8a8178,MAT.plank);
  const n=Math.max(2,Math.round(w/3.2)); for(let i=0;i<=n;i++){ const x=-w/2+.15+(w-.3)*i/n; M.as(MAT.paint).add(G.bar,x,(H+y)/2,z+dp-.15,.13,H-y,.13,trim); M.box(x,y+.12,z+dp-.15,.2,.24,.2,trim).box(x,H-.1,z+dp-.15,.22,.14,.22,trim); }
  for(const k of [1,-1]){ const l=w/2-1.15; rail(M,k*(1.05+l/2),z+dp-.15,l,y,trim); rail(M,k*(w/2-.12),z+dp/2,dp-.4,y,trim,Math.PI/2); }
  const a=.2; M.as(metal?MAT.seam:MAT.roof).box(0,H+.22,z+dp/2-.02,w+.5,.07,dp+.5,calmDown(roofCol,.8,.9),0,a); M.as(MAT.paint).box(0,H+.16,z+dp/2-.02,w+.46,.05,dp+.46,trim,0,a).box(0,H+.05,z+dp-.12,w+.1,.2,.14,trim); M.as(MAT.metal).box(0,H-.01,z+dp+.25,w+.5,.11,.11,trim);
  const ph=own()*6; M.as(MAT.snow).grid(12,6,(u,v)=>{ const U=warp(u),V=warp(v),X=U*(w/2+.2),q=V*(dp/2+.24); return [X,H+.255-Math.sin(a)*q+.2*Math.sqrt(Math.max(0,(1-U**8)*(1-V**6)))*(1+.2*Math.sin(X*1.2+ph)),z+dp/2-.02+Math.cos(a)*q+.03*V]; },SNOW); M.as(); if(own()<.8) icicles(M,-w/2,w/2,H-.06,z+dp+.27,.9);
  M.as(MAT.lamp,0,30).box(0,H-.05,z+dp*.5,.2,.08,.2,0xffe2b0); M.as(); }

/* ---------- détails de parement ---------- */
// matière des murs selon le style et la couleur; toujours la même pour la même maison
export function skinOf(sp){ if(sp.skin)return sp.skin; const st=sp.style; C.setHex(sp.wall).getHSL(HSL); const warm=HSL.h<.075&&HSL.s>.28,red=warm&&HSL.l<.56,q=own();
  return sp.skin=st==='plex'||st==='commerce'?'brick':st==='chalet'?'log':st==='villa'?(HSL.h>.08&&HSL.h<.14&&HSL.s>.3||q<.35?'stone':'stucco'):st==='moderne'?'stucco':st==='shop'?'clap':st==='canadienne'?(HSL.s<.12&&HSL.l<.8&&HSL.l>.6?'shake':q<.22?'stone':'clap'):red?'clap':st==='bungalow'?(q<.42?'brick':q<.8?'vinyl':'clap'):q<.65?'vinyl':'clap'; }
const WALLMAT={brick:MAT.brick,log:MAT.log,stone:MAT.stone,stucco:MAT.stucco,clap:MAT.clap,vinyl:MAT.vinyl,shake:MAT.shake}, STONES=[0x8d8880,0x9a9186,0x7f7c79,0xa39482], BRICKS=[0x87493a,0x76402f,0x9a5b45,0x6e4a3c,0xa07a5e];
// bande de pierre ou de brique au bas de la façade, ouverte devant la porte (de g0 à g1)
function skirt(M,w,f,y0,y1,g0,g1,mat,col){ for(const [a,b] of [[-w/2-.04,g0],[g1,w/2+.04]]) if(b-a>.3){ M.as(mat).box((a+b)/2,(y0+y1)/2,f+.035,b-a,y1-y0,.09,col); M.as(MAT.concrete,.5).box((a+b)/2,y1+.03,f+.05,b-a+.02,.06,.15,CONC); } M.as(); }
// garage: porte sectionnelle à caissons
function garageDoor(M,x,y,z,w,h,col,trim,glass=1){ M.sub(x,y,z,0,M=>{ M.as(MAT.paint).frame(0,h/2,0,w,h,.12,0,.1,trim); const n=4,r=h/n; for(let i=0;i<n;i++){ M.box(0,r*(i+.5),.02,w,r-.025,.05,col); const m=Math.round(w/.62); for(let k=0;k<m;k++) if(glass&&i===n-1) M.pane(-w/2+w*(k+.5)/m,r*(i+.5),.05,w/m-.14,r-.24,0,.3+k*.1); else M.box(-w/2+w*(k+.5)/m,r*(i+.5),.03,w/m-.14,r-.2,.045,dark(col,.94)); } M.as(); }); }

/* ---------- les bâtiments ---------- */
export function house(b,sp,key=1){ own=rng(key); const [w,d,h]=DIM[sp.style],st=sp.style,f=d/2,B=.5,M=b.main,S=b.side,skin=skinOf(sp),masonry=skin==='brick'||skin==='stone',trim=sp.trim===0xffffff?0xefeeea:calmDown(sp.trim,.8,.95);
  let wall=skin==='stone'&&st!=='villa'?hold(STONES):calmDown(sp.wall,skin==='brick'?.8:.7,skin==='brick'?.82:.9); if(skin==='brick'&&st==='bungalow'&&sat(sp.wall)<.3) wall=hold(BRICKS); const roof=sp.roof, metal=st==='canadienne'?own()<.75:st!=='bungalow'&&sat(roof)>.3, rc=calmDown(roof,.8,.9);
  look={grid:st==='canadienne'||st==='cottage'&&own()<.45?1:0,lit:st==='shop'||st==='commerce'?.45:.26,sash:st==='moderne'?0x24272d:own()<.82?0xf0f0ec:0x3a332d};
  M.as(MAT.concrete).box(0,B/2,0,w+.1,B,d+.1,CONC); S.as(WALLMAT[skin]).box(0,h/2+B/2,0,w,h-B,d,wall);
  if(!/plex|shop|moderne|villa|commerce/.test(st)){ M.as(MAT.paint); if(!masonry&&skin!=='log') for(const x of [-1,1]) for(const z of [-1,1]) M.box(x*w/2,(h+B)/2,z*d/2,.16,h-B,.16,trim); if(skin!=='log'){ for(const z of [-1,1]) M.box(0,h-.09,z*(d/2+.02),w+.08,.2,.05,trim); } }
  for(const k of [1,-1]) for(const z of [-d/4,d/4]) for(let y=1.95;y<h-.6;y+=2.8) win(b,k*w/2,y,z,1.1,1.25,trim,undefined,k*Math.PI/2);
  for(const x of [-w/4,w/4]) for(let y=1.95;y<h-.6;y+=2.8) win(b,x,y,-f,1.4,1.25,trim,undefined,Math.PI);
  if(!/shop|commerce/.test(st)) for(const k of [1,-1]) for(const z of [-d/4,d/4]) M.sub(k*(w/2+.05),.29,z,k*Math.PI/2,M=>{M.as(MAT.paint).frame(0,0,0,.84,.26,.05,0,.03,0xe6e6e2).pane(0,0,.012,.84,.26,z>0&&own()<.35?.7:0,own());M.as();});
  // compteur, mât électrique et descentes de gouttière
  const side=own()<.5?1:-1; if(!/shop|commerce/.test(st)){ M.as(MAT.metal).box(side*(w/2+.09),1.55,-d/4+1.1,.16,.42,.3,0x9aa0a6).add(G.sphere,side*(w/2+.18),1.6,-d/4+1.1,.14,.2,.2,0xb8c2cc); const top=/plex|moderne|villa/.test(st)?h-.3:h-.25; M.add(G.pipe,side*(w/2+.09),(1.7+top+.2)/2,-d/4+1.1,.06,top-1.5,.06,0x84898f); M.as(); sp.mast=[side*(w/2+.12),top+.1,-d/4+1.1]; } else sp.mast=[side*w/2,h+.5,-f+1];
  if(!/plex|shop|commerce|chalet/.test(st)) { M.as(MAT.metal); const g=st==='cottage'?[[w/2+.05,f-.2],[-w/2-.05,-f+.2]]:[[w/2-.12,f+.06],[-w/2+.12,-f-.06]]; for(const [x,z] of g) M.add(G.bar,x,(h+.3)/2,z,.07,h-.3,.07,trim); M.as(); }

  if(st==='bungalow'){
    roofX(b,w,d,h,2.1,.6,roof,0,0,0,wall,{trim,metal:false}); win(b,-3.6,1.9,f,3,1.5,trim); win(b,3.9,1.95,f,1.7,1.25,trim,own()<.4?roof:undefined); door(b,.6,B,f,roof,trim,1);
    if(!masonry) skirt(M,w,f,B,1.02,-.1,1.3,own()<.6?MAT.stone:MAT.brick,own()<.6?hold(STONES):hold(BRICKS));
    M.as(MAT.concrete,.2).box(.6,B/2,f+.75,2.2,B,1.5,CONC); step(M,.6,0,f+1.5,1.7,2,B/3,.3,CONC,MAT.concrete); for(const k of [-1,1]) rail(M,.6+k*1.04,f+.75,1.45,B,IRON,Math.PI/2,1);
    if(own()<.6){ M.as(MAT.paint).box(.6,2.86,f+.8,2.7,.16,1.8,trim); M.as(MAT.roof).box(.6,2.96,f+.8,2.8,.05,1.9,rc,0,.06); flatSnow(M,.6,2.97,f+.8,2.7,1.8,.2,5); M.as(MAT.paint); for(const x of [-.6,1.8]) M.add(G.bar,x,1.65,f+1.55,.11,2.3,.11,trim); M.as(); }
    chimney(b,w/2-2.5,-1.5,h+.6,h+2.7);
  }
  if(st==='cottage'){
    roofX(b,d,w,h,3.6,.55,roof,0,0,Math.PI/2,wall,{trim,metal}); door(b,-2.2,B,f,roof,trim,1); win(b,1.8,1.95,f,2.4,1.45,trim); win(b,-2.3,4.65,f,1.3,1.4,trim,own()<.5?roof:undefined); win(b,2.3,4.65,f,1.3,1.4,trim,own()<.5?roof:undefined); win(b,0,7,f,.9,1,trim);
    M.as(MAT.paint).box(0,5.72,f+.03,w+.04,.22,.07,trim).box(0,3.2,f+.02,w+.04,.16,.05,trim); M.as(); porch(b,w,f,2,B,trim,roof,2.95,metal); if(!masonry&&own()<.5) skirt(M,w,f,B,1.1,-3,-1.4,MAT.stone,hold(STONES)); chimney(b,w/2-.3,-2.6,h-.4,h+3.7);
  }
  if(st==='canadienne'){ const tr=sp.trim===0xffffff?roof:sp.trim;
    roofX(b,w,d,h,4.3,.9,roof,0,0,0,wall,{trim:0xefeeea,metal}); door(b,0,B,f,tr,0xefeeea,1); for(const x of [-3.6,3.6]) win(b,x,1.95,f,1.7,1.4,0xefeeea,tr); porch(b,w,f,2.1,B,0xefeeea,roof,3,metal);
    for(const x of [-3.2,0,3.2]){ S.as(skin==='stone'?MAT.shake:WALLMAT[skin]).box(x,h+1.75,f-1.7,1.7,1.7,2,skin==='stone'?0xb9b2a6:wall); win(b,x,h+1.75,f-.7,.85,1.1,0xefeeea); roofX(b,2.6,1.8,h+2.6,.95,.22,roof,x,f-1.75,Math.PI/2,skin==='stone'?0xb9b2a6:wall,{small:1,metal,cov:metal?oo(.7,1):1,trim:0xefeeea}); }
    for(const k of [1,-1]){ win(b,k*w/2,h+1.7,0,1,1.2,0xefeeea,undefined,k*Math.PI/2); chimney(b,k*(w/2-.7),0,h+3,h+5,1,1,skin==='stone'?MAT.stone:MAT.brick,skin==='stone'?wall:0x7d4a3d); }
  }
  if(st==='plex'){ const lint=0xbdb6aa;
    deck(b,w+.1,d+.1,h,calmDown(trim,.6,.8),.5); M.as(MAT.paint).box(0,h+.02,f+.12,w+.3,.34,.3,trim); for(let x=-w/2+.2;x<w/2;x+=.62) M.box(x,h-.26,f+.12,.14,.24,.2,trim); M.box(0,h+.72,f+.02,3,.7,.24,trim).box(0,h+1.1,f+.02,3.3,.1,.36,trim); flatSnow(M,0,h+1.14,f+.02,3.2,.32,.13,4);
    M.as(MAT.concrete); for(const y of [3.28]) M.box(0,y,f+.02,w+.02,.18,.08,lint); M.as(); for(const [x,y,l] of [[1.1,2.95,3],[-1.2,5.95,3]]) M.as(MAT.concrete).box(x,y,f+.03,l,.24,.09,lint); M.as();
    door(b,-2.9,B,f,roof,trim,1); win(b,1.1,1.95,f,2.6,1.6,trim); door(b,2.9,3.55,f,roof,trim,-1); win(b,-1.2,4.95,f,2.6,1.6,trim); M.as(MAT.concrete).box(-2.9,B/2,f+.5,1.9,B,1,CONC); step(M,-2.9,0,f+1,1.6,2,B/3,.28,CONC,MAT.concrete);
    M.as(MAT.plank).box(0,3.45,f+.9,w,.12,1.8,0x6d675f); M.as(MAT.metal).box(0,3.42,f+1.76,w+.04,.2,.06,IRON); flatSnow(M,-.8,3.5,f+1.5,w-2,.5,.12,5); rail(M,-1.05,f+1.74,w-2.1,3.5,IRON,0,1); for(const k of [1,-1]) rail(M,k*(w/2-.03),f+.9,1.7,3.5,IRON,Math.PI/2,1); M.as(MAT.metal); for(const x of [-w/2+.1,w/2-.1]) M.add(G.pipe,x,1.72,f+1.7,.1,3.4,.1,IRON);
    for(let i=0;i<12;i++){ const y=3.4-i*.28,z=f+1.95+i*.26; M.as(MAT.plank,.5).box(3.4,y,z,1.2,.05,.3,0x6d675f); M.as(MAT.metal); for(const k of [-.6,.6]) M.add(G.bar,3.4+k,y+.47,z,.022,.92,.022,IRON); } for(const k of [-.6,.6]){ M.box(3.4+k,2.82,f+3.4,.045,.045,4.25,IRON,0,Math.atan(.28/.26)); M.box(3.4+k,1.84,f+3.4,.05,.16,4.2,IRON,0,Math.atan(.28/.26)); } M.as();
  }
  if(st==='chalet'){ // bois rond, pignon vitré vers la rue, cheminée de pierre
    roofX(b,d,w,h,5.2,1,roof,0,0,Math.PI/2,wall,{trim:calmDown(sp.wall,.8,.7),metal}); door(b,3.2,B,f,roof,trim,1); win(b,-1.6,1.95,f,3.4,1.7,trim); win(b,0,4.7,f,3.6,1.7,trim); win(b,0,6.5,f,1.5,.9,trim);
    M.as(MAT.log); for(const x of [-1,1]) for(const z of [-1,1]) for(let i=0;i<5;i++){ M.add(G.pipe,x*w/2,B+.35+i*.6,z*(d/2+.2),.28,.5,.28,wall,0,Math.PI/2); M.add(G.pipe,x*(w/2+.2),B+.65+i*.6,z*d/2,.28,.5,.28,wall,0,0,Math.PI/2); M.as(MAT.wood).add(G.cyl,x*w/2,B+.35+i*.6,z*(d/2+.45),.27,.02,.27,0xc79a66,0,Math.PI/2); M.as(MAT.log); }
    M.as(MAT.plank,.25).box(0,B-.05,f+1.3,w+.6,.1,2.6,0x7d6a55); M.as(MAT.plank).box(0,(B-.1)/2,f+2.52,w+.5,B-.1,.06,0x57493b); step(M,3.2,0,f+2.6,1.9,2,B/3,.3,0x7d6a55,MAT.plank); for(const [x,l] of [[-1.6,6.4],[4.75,.8]]) M.sub(x,B,f+2.5,0,M=>{ M.as(MAT.log,.85).add(G.pipe,0,.95,0,.13,l,.13,wall,0,0,Math.PI/2).add(G.pipe,0,.5,0,.1,l,.1,wall,0,0,Math.PI/2); M.as(MAT.log); for(let u=-l/2;u<=l/2+.01;u+=1.6) M.add(G.pipe,u,.5,0,.15,1.05,.15,wall); M.as(); });
    chimney(b,w/2+.42,-1,0,8.7,.95,1.6,MAT.stone,0x8c867f); M.as(MAT.stone).box(w/2+.42,1.2,-1,1.05,2.4,2.1,0x8c867f); M.as();
  }
  if(st==='moderne'){ const wood=0x8a5f3d,black=0x24272d; // deux volumes, toit plat, grandes vitres, bois et enduit
    deck(b,w+.3,d+.3,h,black,.4); S.as(sat(roof)>.2?MAT.plank:MAT.stucco).box(2.3,4.35,f+.75,8,2.95,1.7,sat(roof)>.2?wood:dark(rc,.9)); M.as(MAT.metal).box(2.3,5.9,f+.8,8.2,.16,1.86,black).box(2.3,2.82,f+.8,8.2,.14,1.86,black); flatSnow(M,2.3,5.97,f+.8,8.1,1.7,.2);
    win(b,2.3,4.4,f+1.6,6,1.7,black); door(b,1,B,f,wood,black,-1); win(b,4.1,1.75,f,3.2,1.8,black); M.as(MAT.concrete,.2).box(1,B/2,f+.9,3,B,1.8,CONC); step(M,1,0,f+1.8,2.6,2,B/3,.34,CONC,MAT.concrete); M.as(MAT.metal).add(G.bar,6.1,1.4,f+1.45,.14,2.8,.14,black); M.as(MAT.plank).box(-.2,1.62,f+.04,1.1,2.2,.06,wood); M.as();
    garageDoor(M,-4.1,.1,f,3.7,2.7,0x4a4e55,black); win(b,-4.1,4.5,f,3,1.2,black);
  }
  if(st==='villa'){ const pale=0xece8df,sto=skin==='stone'?wall:hold(STONES); // manoir de pierre ou de crépi: toit à quatre versants, colonnes, balcon et garage double
    hip(b,w,d,h,2.9,.65,sat(roof)>.3?0x3a3f47:roof,pale); if(skin!=='stone'){ S.as(MAT.stone).box(5.98,(3.2+B)/2,f+.05,4.1,3.2-B,.12,sto); S.box(-6.95,(3.2+B)/2,f+.05,2.1,3.2-B,.12,sto); } M.as(MAT.concrete).box(0,3.28,f+.02,w+.06,.2,.1,pale); for(const x of [-1,1]) for(let y=B+.2;y<h-.2;y+=.52) M.box(x*w/2,y,f,.5,.3,.12,pale); M.as();
    S.as(skin==='stone'?MAT.stone:MAT.stucco); roofX(b,3,5.6,h+.1,2.1,.4,sat(roof)>.3?0x3a3f47:roof,-1.2,f-.9,Math.PI/2,wall,{trim:pale,metal:false,cov:1}); M.as(MAT.paint).add(G.cyl,-1.2,h+1.05,f+.62,.9,.08,.9,pale,0,Math.PI/2); M.as();
    M.as(MAT.concrete).box(-1.2,3.42,f+1.5,10.4,.24,3,pale); M.as(MAT.stone,.1).box(-1.2,B/2,f+1.5,10.4,B,3,0x9b958c); step(M,-1.2,0,f+3,4.2,2,B/3,.34,0xa8a298,MAT.concrete);
    for(const x of [-6.1,-3.1,.7,3.7]){ M.as(MAT.paint).add(G.post,x,(3.3+B)/2,f+2.7,.4,3.3-B,.4,pale); M.box(x,3.2,f+2.7,.58,.2,.58,pale).box(x,B+.1,f+2.7,.58,.2,.58,pale); } M.as(); rail(M,-1.2,f+2.92,10.2,3.54,pale); for(const k of [-6.35,3.95]) rail(M,k,f+1.5,2.8,3.54,pale,Math.PI/2); flatSnow(M,-1.2,3.53,f+1.7,9.8,2.2,.14);
    door(b,-1.2,B,f,roof,pale,0); for(const x of [-2.2,-.2]) M.sub(x,1.6,f,0,M=>{M.as(MAT.paint).frame(0,0,0,.36,1.9,.07,0,.08,pale).pane(0,0,.03,.36,1.9,.5,.3);M.as();}); win(b,-4.6,1.9,f,2.8,1.9,pale); win(b,2,1.9,f,2.4,1.9,pale); win(b,-4.4,4.95,f,2.8,1.7,pale); win(b,-1.2,4.95,f,2.2,1.9,pale); win(b,2,4.95,f,2.8,1.7,pale);
    garageDoor(M,6,.1,f+.1,3.4,2.7,0xd9d6ce,pale); for(const x of [4.05,7.8]){ M.as(MAT.metal).box(x,2.5,f+.2,.16,.36,.16,IRON); M.as(MAT.lamp,0,40).box(x,2.48,f+.24,.11,.22,.11,0xffdca8); } M.as(); win(b,6,4.95,f,2.2,1.5,pale); chimney(b,w/2-1.2,-1.6,h+.8,h+3.4,1.1,1.3,MAT.stone,sto);
  }
  if(st==='shop'||st==='commerce'){ const big=st==='commerce',a=calmDown(hold([0x3f5f4c,0x7a2f2a,0x27406b,0x2e3138,0x8a5a2a]),.9,.8),fy=big?3.5:3.05;
    if(big){ deck(b,w+.05,d+.05,h,0x4a4640,.55); M.as(MAT.concrete).box(0,h+.1,f+.1,w+.36,.3,.34,0xb7aea0).box(0,h-.3,f+.06,w+.14,.14,.2,0xb7aea0); for(let x=-w/2+.2;x<w/2;x+=.5) M.box(x,h-.12,f+.12,.16,.22,.22,0xb7aea0); for(const x of [-w/2+.3,w/2-.3]) M.box(x,(h+B)/2,f+.05,.6,h-B,.12,dark(wall,.9)); M.as(); for(const x of [-4.1,0,4.1]){ win(b,x,5.45,f,1.9,1.75,0xb7aea0); M.as(MAT.concrete).box(x,6.5,f+.04,2.4,.26,.12,0xb7aea0); } M.as(); }
    else { deck(b,w+.1,d+.1,h,trim,.6); }
    M.as(MAT.paint).box(0,fy+.12,f+.08,w-.9,.95,.16,a).box(0,fy+.64,f+.12,w-.7,.1,.26,dark(a,.8)).box(0,fy-.4,f+.12,w-.7,.08,.22,dark(a,.8)); door(b,0,.15,f+.04,a,dark(a,.8)); for(const k of [1,-1]){ shopWin(b,k*(big?3.55:3.2),1.75,f+.02,big?4.6:3.6,2.1,dark(a,.75)); M.as(MAT.stone).box(k*(big?3.55:3.2),.4,f+.06,big?4.8:3.8,.62,.14,0x6f6b66); }
    M.as(MAT.cloth,.55).box(0,fy-.62,f+.72,w-.8,.05,1.5,a,0,.42); M.as(MAT.cloth).box(0,fy-1,f+1.4,w-.8,.22,.03,a); if(own()<.7) flatSnow(M,0,fy-.46,f+.38,w-1,.6,.12,6); M.as(MAT.metal); for(const x of [-3.4,0,3.4]){ M.box(x,fy+.82,f+.36,.04,.04,.55,IRON).add(G.cone,x,fy+.76,f+.64,.26,.2,.26,IRON); } M.as(MAT.lamp,0,60); for(const x of [-3.4,0,3.4]) M.box(x,fy+.66,f+.64,.12,.03,.12,0xffe0b0); M.as(); sp.signY=fy+.12;
  }
  S.as(); M.as(); look={grid:0,lit:.24,sash:0xf2f2ef}; }

/* ---------- dans la cour ---------- */
// abri d'auto en toile: arceaux, toile blanche, ouvert vers la rue; centre x, de z0 à z1
export function shelter(b,x,z0,z1){ const M=b.main,L=z1-z0,W=1.72,H=2.45,c=own()<.7?0xdfe1e0:0xc9ccc6,arc=(t,k)=>{const a=t*Math.PI/2,s=Math.sin(a),q=Math.cos(a);return [Math.sign(s)*Math.abs(s)**.62*(W-k),Math.abs(q)**.7*(H-k)];}; M.sub(x,0,z0,0,M=>{ for(const inn of [0,1]) M.as(MAT.cloth,inn?0:.62).grid(12,Math.round(L/.75)*2,(u,v)=>{const [X,Y]=arc(u,inn?.05:.03*Math.abs(Math.sin((v+1)/2*L/1.5*Math.PI)));return [X,Y,(v+1)/2*L];},inn?0xa9aca9:c,!!inn);
    M.as(MAT.cloth); C.setHex(c); for(let i=0;i<12;i++){ const p=arc(i/6-1,.02),q=arc((i+1)/6-1,.02); for(const [k,o] of [[-1,.01],[1,.04]]) for(const e of k<0?[[0,0],p,q]:[[0,0],q,p]) M.put(e[0],e[1],o,0,0,k,e[0],e[1],C.r,C.g,C.b,MAT.cloth); } M.as(MAT.metal); for(const k of [1,-1]) M.add(G.bar,k*(W-.06),.8,L-.03,.05,1.6,.05,0x9aa0a6); M.as(); }); }
// haie de cèdres, enneigée; de (x0,z0) à (x1,z1)
export function hedge(b,x0,z0,x1,z1,h=1.7,t=.95){ const M=b.main,l=Math.hypot(x1-x0,z1-z0),ph=own()*9; M.sub((x0+x1)/2,0,(z0+z1)/2,Math.atan2(x1-x0,z1-z0),M=>{ M.as(MAT.hedge,.72).grid(8,Math.max(6,Math.round(l/.7)),(u,v)=>{ const a=u*Math.PI/2,V=warp(v),e=Math.sqrt(1-Math.abs(V)**12),n=1+.10*Math.sin(V*l*2.1+ph+u*2)+.07*Math.sin(V*l*5.3+ph); return [Math.sin(a)*t/2*e*n*(1.15-.25*Math.abs(Math.cos(a))),Math.abs(Math.cos(a))**.45*h*(e*.5+.5)*(1+.05*Math.sin(V*l*1.4+ph)),V*l/2]; },own()<.5?0x35492f:0x3c4a30); M.as(); }); }
// clôture de planches, de (x0,z0) à (x1,z1)
export function fence(b,x0,z0,x1,z1,h=1.65,col=0x8a7c6c){ const M=b.main,l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/2.4)); const out=[],s=l/n; M.sub((x0+x1)/2,0,(z0+z1)/2,Math.atan2(x1-x0,z1-z0),M=>{ const e=M.base.elements,ry=Math.atan2(e[8],e[10]); for(let i=0;i<n;i++){ const z=-l/2+s*(i+.5),o=thing('cloture',e[8]*z+e[12],e[10]*z+e[14],ry,.06,h,s/2); out.push(o); M.tag(o); for(const k of i===n-1?[-.5,.5]:[-.5]) M.as(MAT.plank,.9).box(0,h/2+.04,z+k*s,.11,h+.1,.11,dark(col,.85)); M.as(MAT.plank).box(0,h/2,z,.035,h-.1,s,col); M.as(MAT.plank,.95).box(0,h-.03,z,.1,.05,s,dark(col,.9)); M.tag(); } M.as(); }); return out; }
// cabanon de jardin
export function shed(b,x,z,ry,col,roof){ const M=b.main,S=b.side; for(const q of [M,S]) q._k=q.base.clone(); const m=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z); M.base.multiply(m); S.base.multiply(m); S.as(MAT.clap).box(0,1.05,0,2.8,2.1,2.3,col); roofX(b,2.8,2.3,2.1,.9,.2,roof,0,0,0,col,{small:1,cov:1,metal:false}); M.as(MAT.paint).frame(-.4,.95,1.15,1.1,1.8,.08,0,.05,0xe6e4de).box(-.4,.95,1.15,1.1,1.8,.05,dark(col,.8)).box(-.4,.95,1.18,.03,1.8,.03,0xe6e4de); M.as(); for(const q of [M,S]){ q.base.copy(q._k); q.as(); } }
// bacs roulants au chemin: vert ou noir, bleu pour le recyclage
export function bins(b,x,z,ry,n=2){ const M=b.main,out=[]; M.sub(x,0,z,ry,M=>{ const e=M.base.elements,a=Math.atan2(e[8],e[10]); for(let i=0;i<n;i++){ const u=i*.78,o=thing('bac',e[0]*u+e[12],e[2]*u+e[14],a,.30,1.1,.35); out.push(o); M.tag(o); const c=[0x1f4f86,0x2b2f2c,0x5a3f28][(i+(own()<.3?1:0))%3]; M.as(MAT.rubber).box(u,.56,0,.56,.9,.62,c).box(u,1.03,.02,.62,.08,.72,c); M.add(G.pipe,u,.12,-.28,.22,.5,.22,0x17181a,0,0,Math.PI/2); flatSnow(M,u,1.07,.02,.58,.66,.09,4); M.tag(); } M.as(); }); return out; }
