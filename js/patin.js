import * as THREE from 'three';
import { vivre, PIEDS, jambe, baton, neuf, cl, mix, ss, wrap, LONG, GARDIEN, HY, AY } from './allure.js';
/* Le patinage. À partir de la vitesse, de la direction et de la rondelle, on trouve la pose: poussées de côté, croisés dans les virages,
   patinage arrière, freinage en travers, et un bâton dont la palette suit vraiment la rondelle, les mains sur le manche.
   Trois repères: le tronc (o.a), les pieds (tournés de ys sous le tronc), et le corps penché (rho) où rig() place les pièces.
   Côté « c »: positif du côté de la palette. g=1: palette à droite, main gauche en haut; g=-1: l'inverse. */
const {sin,cos,abs,min,max,hypot,atan2,acos,asin,exp,sqrt,PI,sign}=Math, TAU=2*PI, GL0=.046, PAL=.165, UA=.547;
const vers=(a,b,r,dt)=>a+(b-a)*(1-exp(-dt*r));
// trajets des pieds sur un cycle: [moment, écart, levée, avant, rotation, pointe]
const AVANT=[[0,.05,0,.13,.08,0],[.22,.07,0,.06,.14,0],[.42,.17,0,-.06,.45,0],[.58,.42,0,-.30,.80,.12],[.70,.46,.07,-.42,.80,.45],[.84,.24,.10,-.22,.40,.30]];
const DEHORS=[[0,-.13,.0,.20,-.10,0],[.22,-.04,0,.08,.05,0],[.42,.15,0,-.06,.40,0],[.58,.42,0,-.26,.70,.10],[.70,.40,.10,-.30,.60,.35],[.84,.12,.15,.04,.15,.10]];
const DEDANS=[[0,.16,0,.12,.10,0],[.22,.10,0,.04,.05,0],[.42,-.04,0,-.08,-.10,0],[.58,-.30,0,-.26,-.30,.10],[.70,-.34,.06,-.34,-.25,.35],[.84,-.04,.09,-.12,.0,.25]];
const ARRIERE=[[0,.11,0,-.05,.28,0],[.20,.21,0,.07,-.20,0],[.42,.37,0,.21,-.42,0],[.60,.27,0,.15,.05,0],[.80,.14,0,-.02,.30,0]];
// courbe fermée et lisse qui passe par tous les points
const cycle=(K,p,out)=>{ const n=K.length; let i=n-1; while(i>0&&K[i][0]>p)i--; const a=K[i],b=K[(i+1)%n],z=K[(i+n-1)%n],y=K[(i+2)%n],h=((b[0]-a[0])+1)%1||1,h0=((a[0]-z[0])+1)%1,h1=((y[0]-b[0])+1)%1,u=(p-a[0])/h,u2=u*u,u3=u2*u; for(let c=1;c<6;c++){ const m0=(b[c]-z[c])/(h+h0)*h,m1=(y[c]-a[c])/(h+h1)*h; out[c-1]=(2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*m0+(3*u2-2*u3)*b[c]+(u3-u2)*m1; } return out; };
// geste du bâton par étapes: [moment, azimut c, hauteur de la palette (null: sur la glace)]
const FRAPPE=[[-1,.55,null],[-.45,2.30,.42],[-.28,2.42,.52],[0,.66,null],[.18,-.10,-.42],[.42,-.62,.12],[.62,-.70,.22],[1,.25,null]];
const POIGNET=[[0,.10,null],[.16,-.22,-.50],[.42,-.42,-.18],[.62,-.40,-.15],[1,.25,null]];
const PASSE=[[0,.05,null],[.28,-.38,-.62],[.52,-.45,-.55],[1,.0,null]];
const etape=(K,u)=>{ let i=0; while(i<K.length-2&&u>K[i+1][0])i++; const a=K[i],b=K[i+1],t=ss(0,1,cl((u-a[0])/(b[0]-a[0]))); return [mix(a[1],b[1],t),mix(a[2]??-.68,b[2]??-.68,t),mix(a[2]===null?0:1,b[2]===null?0:1,t)]; };
const etat=(o,c,now)=>{ const r=Math.random(); o.propre=true; o.lean=0; o.legs=o.hold=undefined; o.mv=neuf(); o.mv.hold=[[0,0,0],[0,0,0]]; o.mv.stk=new THREE.Matrix4(); return o._p={vx:c.vx,vz:c.vz,ax:0,az:0,a:c.a,om:0,ys:0,stop:0,cs:r<.5?-1:1,rho:0,eff:0,ph:r,bk:0,cr:0,cd:1,lean:.4,drop:.13,seed:r*50,T:null,th:.35,phi:-.7,air:0,deux:1,turn:-.15,look:0,nod:0,joie:0,mise:0,tw:0,rx:0,geste:0,bf:0,hb:0,g:[.42,.86,.40],b:[-.34,.72,.44],jam:[0,0]}; };
const TM=new THREE.Matrix4(),TR=new THREE.Matrix4(),TI=new THREE.Matrix4(),E=new THREE.Euler(0,0,0,'YXZ'),V=new THREE.Vector3(),F=[[],[]];

export function patiner(o,c,dt,now){ const GLACE=c.sec?.078:GL0, s=o._p||etat(o,c,now), m=o.mv, k=o.scale||1, g=c.g||1; o.left=g<0; if(!(dt>0))dt=1e-4;
  // accélérations lissées, vitesse dans le repère du tronc
  s.ax=vers(s.ax,cl((c.vx-s.vx)/dt,-14,14),9,dt); s.az=vers(s.az,cl((c.vz-s.vz)/dt,-14,14),9,dt); s.vx=c.vx; s.vz=c.vz; s.om=vers(s.om,cl(wrap(c.a-s.a)/dt,-8,8),9,dt); s.a=c.a; const v=hypot(c.vx,c.vz), be=v>.25?wrap(atan2(c.vx,c.vz)-c.a):0, frein=v>.3?-(s.ax*c.vx+s.az*c.vz)/v:0, t=now+s.seed;
  // freinage: les deux patins en travers. Marche arrière: les pieds restent sous le tronc. Sinon ils pointent où on va
  const veutStop=!c.sec&&frein>(s.stop>.3?2.2:5.2)&&v>.7?1:0; if(s.stop<.08&&abs(s.om)>.3)s.cs=sign(s.om); s.stop=vers(s.stop,veutStop,veutStop?11:5,dt); const rec=abs(be)>1.95, pied=(rec?cl(wrap(be-PI),-.6,.6):cl(be,-1.05,1.05))*ss(.4,1.8,v); s.ys=vers(s.ys,mix(pied,cl(wrap(be+s.cs*1.35),-1.6,1.6),s.stop),10,dt); const ys=s.ys;
  const yf=c.a+ys, uf=c.vx*sin(yf)+c.vz*cos(yf), al=s.ax*cos(yf)-s.az*sin(yf), af=s.ax*sin(yf)+s.az*cos(yf); s.rho=vers(s.rho,cl(atan2(al,9.8)*.9,-.45,.45),8,dt); s.bk=vers(s.bk,ss(-.3,-1.1,uf),7,dt); const virage=ss(3,6.5,abs(al))*ss(1.8,3.2,v)*(1-s.stop); if(virage<.1||s.cr<.1)s.cd=sign(al)||1; s.cr=vers(s.cr,virage,6,dt);
  s.joie=vers(s.joie,c.joie?1:0,6,dt); s.mise=vers(s.mise,c.mise?1:0,5,dt); const pousse=cl(max(0,af*sign(uf||1))*.17+ss(.8,4.2,v)*(.74+.34*sin(t*.9))+s.cr*.6,0,1)*(1-s.stop)*(c.joie?.35:1)*(v<.25?0:1); s.eff=vers(s.eff,pousse,pousse>s.eff?6:2.6,dt); const A=s.eff; s.ph=(s.ph+dt*(.72+.095*v)*(.82+.3*A)*(A>.03?1:0))%1;
  // bassin et dos
  if(c.sec){ const w=s.omb??={scale:k}; w.px=c.x;w.pz=c.z;w.a=c.a+ys; vivre(w,now); s.cr=0; } // dek hockey: sur le ciment, on court
  const pas=cos(TAU*(s.ph-.20)), tient=!!c.tient; m.sway=.066*pas*A*(1-s.cr*.4)*(1-s.bk*.5); s.drop=vers(s.drop,.105+.012*min(v,6)+.045*A+.05*s.stop+.05*s.mise+.02*s.bk+(c.act?.03:0)-.05*s.joie+(c.creux||0),7,dt); m.drop=s.drop+.016*cos(2*TAU*(s.ph-.12))*A; s.lean=vers(s.lean,(.36+.022*min(v,6.5)+.12*A+.16*s.mise-.10*s.bk-.12*s.stop)*(1-.75*s.joie)+cl(af*.012,-.08,.08),7,dt); m.lean=s.lean+.012*sin(t*1.7); m.roll=-m.sway*.35+.03*sin(t*1.1)*(1-A); m.rho=s.rho*(c.sec?.6:1); if(c.sec)m.sway=s.omb.mv.sway; const cr=cos(m.rho), sr=sin(m.rho), sw=m.sway;
  const versB=(x,y,z)=>[x*cr-y*sr-sw,x*sr+y*cr,z], versF=p=>[(p[0]+sw)*cr+p[1]*sr,-(p[0]+sw)*sr+p[1]*cr,p[2]];
  if(c.sec)m.drop=max(m.drop*.75,s.omb.mv.drop);
  // pieds
  const hy=HY-m.drop; if(c.sec)for(const j of [0,1]){ const e=j?1:-1,A=PIEDS[j],w=s.omb._m.w,P=versB(mix(e*.17,A[0],w),A[1],mix(e*g*.07,A[2],w)); jambe(m.legs[j],e,hy,P[0],P[1],P[2],A[3],mix(e*.2,A[4],w),e*.12,0,0); } else for(const j of [0,1]){ const e=j?1:-1,p=(s.ph+(j?0:.5))%1,q=F[j],r=F.t||(F.t=[]); cycle(AVANT,p,q); if(s.cr>.02){cycle(e===s.cd?DEDANS:DEHORS,p,r);for(let i=0;i<5;i++)q[i]=mix(q[i],r[i],s.cr);} if(s.bk>.02){cycle(ARRIERE,p,r);for(let i=0;i<5;i++)q[i]=mix(q[i],r[i],s.bk);} const w=A; q[0]=mix(.145+.03*s.mise,q[0],w); q[1]*=w; q[2]=mix(e*g*.055,q[2],w); q[3]=mix(.16,q[3],w); q[4]*=w; if(s.stop>.01){ const u=s.stop; q[0]=mix(q[0],.20,u);q[1]*=1-u;q[2]=mix(q[2],e*s.cs*.05,u);q[3]=mix(q[3],.02,u);q[4]*=1-u; }
    const P=versB(e*q[0],AY+max(0,q[1]),q[2]); jambe(m.legs[j],e,hy,P[0],P[1],P[2],q[4],e*q[3],e*q[3]*.55,0,-e*sw*.25); }
  // tronc: épaules contraires aux jambes, et qui accompagnent le bâton
  const act=c.act, elan=act?null:c.elan||0; let ge=null; if(act){ const K=act.k==='frappe'?FRAPPE:act.k==='passe'?PASSE:POIGNET; if(act.u>=0||act.k==='frappe')ge=etape(K,act.u); if(ge&&act.k==='passe')ge[0]+=cl(act.az||0,-.5,1.3); } else if(elan>.02)ge=[mix(.5,2.4,ss(0,1,elan)),mix(-.68,.46,ss(0,1,elan)),ss(0,.25,elan)];
  const vise=ge?ge[0]:tient||c.pres?s.th:.35; s.turn=vers(s.turn,cl(-.20+.40*(vise-.35),-.62,.72)*(1-s.joie),ge?26:9,dt); const tc=-g*s.turn-.13*cos(TAU*(s.ph-.60))*A*(1-.6*(tient?1:0)); m.turn=tc-ys;
  // épaules, dans le repère des pieds
  TR.makeRotationFromEuler(E.set(m.lean,m.turn,m.roll,'YXZ')); const ep=e=>{ V.set(e*.186,.462,-.012).applyMatrix4(TR); return versF([V.x,V.y+hy+.015,V.z]); }, cy=cos(ys), sy=sin(ys), dansF=(x,z)=>[x*cy-z*sy,x*sy+z*cy], haut=g>0?1:0, H=ep(haut?1:-1), S=ep(haut?-1:1);
  // où aller porter la palette: sur la rondelle, devant soi, ou là où le geste le demande. Repère du tronc, côté c
  const dx=(c.rx-c.x)/k,dz=(c.rz-c.z)/k, lx=-g*(dx*cos(c.a)-dz*sin(c.a)), lz=dx*sin(c.a)+dz*cos(c.a), loin=hypot(lx,lz); const vr=cl((lx-s.rx)/dt,-6,6); s.rx=lx; s.tw=vers(s.tw,tient?cl(vr*.16,-.45,.45):0,14,dt);
  const veut2=tient||c.pres||ge||s.mise>.3?1:c.darde?0:rec?.0:ss(4.4,2.6,v); s.deux=vers(s.deux,veut2*(c.joie?0:1),6,dt); const bras=cos(TAU*(s.ph-.10));
  let qx=.36+.08*sin(t*1.3)+.12*bras*A*(1-s.deux), qz=1.20-.05*A; if(rec&&!tient){qx=.12+.42*sin(t*1.9);qz=1.42;} if(s.mise>.02){qx=mix(qx,.10,s.mise);qz=mix(qz,1.04,s.mise);} if(tient||c.pres||c.darde){ const n=s.th+1.0+s.tw-PI/2,w=tient?1:ss(2.3,1.5,loin); qx=mix(qx,lx-sin(n)*.15,w); qz=mix(qz,lz-cos(n)*.15,w); }
  // main du haut: près de l'épaule; plus loin devant pour darder. Sa hauteur découle de la longueur du bâton
  const Hc=dansH(H,cy,sy,g), rate=tient||ge?30:c.pres?20:11; let tx=Hc[0]+.07+(1-s.deux)*.02, tz=Hc[2]+.17+(1-s.deux)*(.05+.13*bras*A)+(c.darde?.20:0), ax=qx-tx, az=qz-tz, D=hypot(ax,az)||1, L=cl(D-PAL*.5,.60,c.darde?1.16:1.10), ex=D-PAL*.5-L; tx+=ax/D*cl(ex,-.28,.24); tz+=az/D*cl(ex,-.28,.24); let ty=GLACE+sqrt(LONG*LONG-L*L);
  let de=acos(cl(.40/(L/LONG),-1,1)); let th=atan2(qx-tx,qz-tz)-atan2(PAL*sin(de),L+PAL*cos(de)), phi=-asin((ty-GLACE)/LONG), air=0; if(ge){ th=ge[0]; phi=ge[1]; air=ge[2]; if(!air){ty=GLACE+sqrt(LONG*LONG-1.0);} const u=ss(.9,2.3,abs(ge[0]))*air; tx=mix(tx,Hc[0]+.20*(ge[0]>0?1:.2),u); tz=mix(tz,Hc[2]+.26,u); ty=mix(ty,Hc[1]-.16,air*(ge[0]>1?1:.55)); }
  if(s.joie>.02){ const u=s.joie; tx=mix(tx,Hc[0]-.05,u); tz=mix(tz,Hc[2]+.12,u); ty=mix(ty,Hc[1]+.40+.05*sin(t*9),u); th=mix(th,.5,u); phi=mix(phi,1.05+.18*sin(t*9),u); air=max(air,u); }
  if(!s.T){s.T=[tx,ty,tz];s.th=th;s.phi=phi;} const rr=act?55:rate; s.T[0]=vers(s.T[0],tx,rr,dt);s.T[1]=vers(s.T[1],ty,rr,dt);s.T[2]=vers(s.T[2],tz,rr,dt); s.th=vers(s.th,th,rr,dt); s.phi=vers(s.phi,phi,rr,dt); s.air=vers(s.air,air,act?60:14,dt);
  // retour dans le repère des pieds; la main doit rester à portée de l'épaule, la palette sur la glace
  let T=[-g*s.T[0],s.T[1],s.T[2]]; { const a=T[0]*cy-T[2]*sy; T[2]=T[0]*sy+T[2]*cy; T[0]=a; const d=[T[0]-H[0],T[1]-H[1],T[2]-H[2]],l=hypot(...d),q=l>UA-.02?(UA-.02)/l:1; T=[H[0]+d[0]*q,H[1]+d[1]*q,H[2]+d[2]*q]; }
  let ph=mix(-asin(cl((T[1]-GLACE)/LONG,-1,1)),s.phi,s.air); const ta=-g*s.th-ys, cp=cos(ph), U=[sin(ta)*cp,sin(ph),cos(ta)*cp], dl=acos(cl(.40/max(.42,cp),-1,1)), pa=ta-g*(dl+s.tw), Pb=[sin(pa),0,cos(pa)];
  baton(TM,T,[T[0]+U[0],T[1]+U[1],T[2]+U[2]],Pb,g); TI.set(cr,-sr,0,-sw,sr,cr,0,0,0,0,1,0,0,0,0,1); m.stk.multiplyMatrices(TI,TM);
  // main du bas: sur le manche, là où le bras se rend; sinon le bras balance
  let b=null; const long=s.mise>.4?.62:.44; for(let u=long;u>=.14;u-=.03){ const q=[T[0]+U[0]*u,T[1]+U[1]*u,T[2]+U[2]*u]; b=q; if(hypot(q[0]-S[0],q[1]-S[1],q[2]-S[2])<UA-.02)break; } const eb=haut?-1:1, lib=s.joie>.3?[S[0]+eb*.16,S[1]+.42+.10*sin(t*9+1),S[2]+.12]:(()=>{const f=(.13-.27*bras*A),o=.13+.05*A+.10*s.bk,[x,z]=dansF(eb*o,f);return [S[0]+x,S[1]-.36-.04*A,S[2]+z];})(), w2=ss(0,1,s.deux)*(1-s.joie); const bas=[mix(lib[0],b[0],w2),mix(lib[1],b[1],w2),mix(lib[2],b[2],w2)]; m.hold[haut]=versB(...T); m.hold[1-haut]=versB(...bas); m.ecart=w2>.9?max(0,hypot(b[0]-S[0],b[1]-S[1],b[2]-S[2])-UA):0; m.pal=[T[0]+U[0]*LONG+Pb[0]*PAL,T[1]+U[1]*LONG-.05,T[2]+U[2]*LONG+Pb[2]*PAL];
  // la tête suit la rondelle
  const reg=cl(wrap(-g*atan2(lx,lz)-tc),-1.05,1.05)*(c.joie?.2:1); s.look=vers(s.look,reg,7,dt); s.nod=vers(s.nod,tient?.16*(.5+.5*sin(t*.8)):c.deuil?.5:loin<3?.12:.02,5,dt); m.look=s.look; m.nod=s.nod; o.px=c.x; o.pz=c.z; o.a=yf; s.v=v; return s; }
// l'épaule vue du tronc, côté c
const dansH=(H,cy,sy,g)=>{ const x=H[0]*cy+H[2]*sy, z=-H[0]*sy+H[2]*cy; return [-g*x,H[1],z]; };

/* Le gardien: position basse, petits pas de côté, papillon, mitaine et bloqueur qui vont chercher la rondelle. */
export function gardien(o,c,dt,now){ const s=o._p||etat(o,c,now), m=o.mv, k=o.scale||1; if(!(dt>0))dt=1e-4; const t=now+s.seed, lat=(c.vx*cos(c.a)-c.vz*sin(c.a)), P=c.pare; if(P&&P.t<.34){s.hb=.55;s.par=P;} else s.hb-=dt; const bas=s.hb>0?1:c.tient?.75:c.melee?.85:0; s.bf=vers(s.bf,bas,bas>s.bf?17:4.5,dt); const b=s.bf, bb=ss(0,1,b); s.ph=(s.ph+dt*min(2.6,abs(lat)*1.5))%1;
  const cel=c.deuil?1:0; s.joie=vers(s.joie,c.joie?1:0,5,dt); m.drop=mix(.185+.012*sin(t*2.3),.435,bb)*(1-.55*s.joie); m.lean=mix(.52,.30,bb)*(1-.6*s.joie)+.16*cel; m.sway=.03*sin(t*1.15)*(1-bb)+cl(lat*.02,-.05,.05); m.roll=-m.sway*.5; m.turn=0; m.rho=cl(lat*.03,-.10,.10)*(1-bb); m.pad=.95*bb; const cr=cos(m.rho),sr=sin(m.rho),sw=m.sway,versB=(x,y,z)=>[x*cr-y*sr-sw,x*sr+y*cr,z],hy=HY-m.drop, par=s.hb>0?s.par:null, px=par?par.dx/k:0, py=par?par.y/k:0;
  for(const j of [0,1]){ const e=j?1:-1, pas=sin(TAU*(s.ph+(j?0:.5))), al=par&&sign(px)===e&&py<.5?cl((abs(px)-.25)*1.1,0,.30):0; s.jam[j]=vers(s.jam[j],al,18,dt); const x=mix(e*(.275+.05*pas*min(1,abs(lat))),e*(.47+s.jam[j]),bb), y=mix(AY+max(0,pas)*.03*min(1,abs(lat)),.125,bb), z=mix(.0,-.07+s.jam[j]*.3,bb), Q=versB(x,y,z); jambe(m.legs[j],e,hy,Q[0],Q[1],Q[2],mix(0,.35,bb),mix(e*.18,e*1.15,bb),mix(-e*.30,-e*1.12,bb)); }
  // mitaine (gauche) et bloqueur (droite)
  const g=[.42,mix(.80,.66,bb),.44], q=[-.32,mix(.64,.47,bb),.47]; if(par){ if(px>.04){g[0]=cl(px,.16,.74);g[1]=cl(py,.22,1.25);g[2]=.40;} else if(py>.32){q[0]=cl(px,-.66,-.18);q[1]=cl(py,.42,1.0);} } if(c.tient){g[0]=.12;g[1]=.42;g[2]=.52;} if(s.joie>.1){g[1]=1.5;g[0]=.4;g[2]=.2;} for(let i=0;i<3;i++){s.g[i]=vers(s.g[i],g[i],par?26:9,dt);s.b[i]=vers(s.b[i],q[i],par?24:9,dt);}
  const hx=mix(.0,.02,bb)+(par&&py<.3?cl(px,-.3,.3):.05*sin(t*1.7)), Hh=[hx-.12,c.sec?.054:.022,mix(.70,.62,bb)], d=[s.b[0]-Hh[0],s.b[1]-Hh[1],s.b[2]-Hh[2]], l=hypot(...d)||1, T=[Hh[0]+d[0]/l*GARDIEN.long,Hh[1]+d[1]/l*GARDIEN.long,Hh[2]+d[2]/l*GARDIEN.long]; baton(TM,T,Hh,[.985,0,.174],1,GARDIEN); TI.set(cr,-sr,0,-sw,sr,cr,0,0,0,0,1,0,0,0,0,1); m.stk.multiplyMatrices(TI,TM); m.hold[1]=versB(...s.g); m.hold[0]=versB(...s.b);
  const dx=c.rx-c.x,dz=c.rz-c.z, reg=cl(wrap(atan2(dx,dz)-c.a),-.9,.9); s.look=vers(s.look,reg,8,dt); m.look=s.look; m.nod=mix(.05,.12,bb)+.45*cel; o.px=c.x; o.pz=c.z; o.a=c.a; return s; }
