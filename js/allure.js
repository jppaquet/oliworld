/* L'allure: comment une personne debout bouge. On regarde de combien elle s'est vraiment déplacée depuis l'image d'avant,
   et on en tire la foulée: un pied planté reste à sa place au sol pendant que le corps passe au-dessus, l'autre se lève et revient devant.
   Le bassin, le dos, les bras et la tête suivent. Sur place: le poids passe d'une jambe à l'autre, on respire, on regarde autour.
   Repère du corps: pieds à y=0, face vers +z, gauche vers +x. e = +1 pour la gauche, -1 pour la droite. */
const {sin,cos,abs,min,max,hypot,atan2,acos,asin,exp,sqrt,PI,random}=Math, TAU=PI*2;
export const TH=.415, SH=.41, HX=.092, HY=.915, AY=.09;
export const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);}, wrap=a=>atan2(sin(a),cos(a));
/* Hanche, genou et écart pour poser la cheville au point (x, y, z). p, r: inclinaison et rotation du pied; tw: jambe tournée vers l'extérieur; dz, dy: hanche avancée, levée.
   Rend [hanche, genou, écart, -, inclinaison, rotation, tour, dz, dy], ce que lit rig(). */
export function jambe(out,e,hy,x,y,z,p=0,r=0,tw=0,dz=0,dy=0){ let X=x-e*HX,Z=z-dz; const E=hy+dy-y; if(tw){const c=cos(tw),s=sin(tw),a=X*c-Z*s;Z=X*s+Z*c;X=a;}
  const d2=cl(X*X+E*E+Z*Z,.0256,.6745), k=acos(cl((d2-TH*TH-SH*SH)/(2*TH*SH),-1,1)), C=TH+SH*cos(k), sp=asin(cl(e*X/max(.05,C),-.9,.95));
  out[0]=atan2(-SH*sin(k),cos(sp)*C)-atan2(Z,E); out[1]=k; out[2]=sp; out[3]=0; out[4]=p; out[5]=r; out[6]=tw; out[7]=dz; out[8]=dy; out.length=9; return out; }
// le pied roule: talon d'abord (p<0, on pivote sur le talon), puis la pointe (p>0). Rend de combien la cheville se déplace
const roule=(p,o)=>{ const s=sin(p),c=cos(p); if(p>0){o[0]=.075*c+.125*s-.075;o[1]=.075*s-.125*c+.125;} else {o[0]=.08*c-.06*s-.08;o[1]=.08*s+.06*c-.06;} return o; };
export const neuf=()=>({lean:0,turn:0,roll:0,look:0,nod:0,drop:0,sway:0,rho:0,flare:0,legs:[[],[]],arms:[[0,0,0,0],[0,0,0,0]],hold:null,stk:null});
const R=[0,0], F=[[0,0,0,0,0],[0,0,0,0,0]]; // F: où sont les pieds après le dernier appel de vivre()
export const PIEDS=F;

/* Une image de mouvement. o.px, o.pz, o.a: où est la personne; now: secondes. Écrit o.mv. */
export function vivre(o,now){ const k=o.scale||1, m=o.mv??=neuf(); let s=o._m;
  if(!s){ const r=random(); s=o._m={x:o.px,z:o.pz,a:o.a,t:now,vf:0,vl:0,om:0,af:0,ph:random(),w:0,run:0,seed:r*40,cote:r<.5?-1:1,drop:.01,gx:0,gy:0,g:0,gt:0,poids:0,tombe:0}; }
  let dt=now-s.t; if(dt>.25){ s.x=o.px;s.z=o.pz;s.a=o.a;dt=1/60; } s.t=now; if(dt<=0)return m;
  // vitesse réelle, dans le repère du corps
  const dx=(o.px-s.x)/dt/k, dz=(o.pz-s.z)/dt/k, sa=sin(o.a), ca=cos(o.a), saut=hypot(dx,dz)>15; const q=1-exp(-dt*13), vf0=s.vf;
  s.vf+=((saut?0:dx*sa+dz*ca)-s.vf)*q; s.vl+=((saut?0:dx*ca-dz*sa)-s.vl)*q; s.om+=(cl(wrap(o.a-s.a)/dt,-9,9)-s.om)*q; s.af+=((s.vf-vf0)/dt-s.af)*(1-exp(-dt*6)); s.x=o.px; s.z=o.pz; s.a=o.a;
  const v=hypot(s.vf,s.vl), pas=v+min(1.6,abs(s.om))*.20*(1-ss(.3,1,v)); s.w+=(ss(.07,.42,pas)-s.w)*(1-exp(-dt*9)); s.run+=(ss(2.1,3.0,v)-s.run)*(1-exp(-dt*7)); const w=s.w, run=s.run, t=now+s.seed;
  // cadence (foulées par seconde) et part du temps où le pied reste au sol
  const f=(v<2?.66+.27*v:1.2+(v-2)*.15)*(k<.8?1.12:1), duty=mix(.62,cl(.40-.02*(v-2.5),.27,.40),run); s.ph=(s.ph+f*dt*max(w,.0))%1;
  const T=duty/f, lx=s.vl*T, lz=s.vf*T, av=mix(.47,.38,run), bras=[0,0];
  // au repos: le poids change de jambe de temps en temps
  const cible=sin(t*.31)+.6*sin(t*.173+2)>0?1:-1; s.poids+=(cible-s.poids)*(1-exp(-dt*1.5)); let sway=s.poids*.034*(1-w), hyMax=9;
  for(const j of [0,1]){ const e=j?1:-1, p=(s.ph+(j?0:.5))%1, A=F[j]; let x,y,z,pi,ro=e*.05;
    const tete=(1-run)*.34*min(1,abs(s.vf))*(s.vf>0?1:-.4), fin=mix(.72,.95,run)*min(1,v/1.1), x0=e*mix(.066,.045,run);
    const pose=u=>{ const pt=-tete*(1-ss(0,.20,u))+fin*ss(.52,1,u)**1.25; roule(pt,R); return [x0+lx*(av-u),AY+R[0],lz*(av-u)+R[1],pt]; };
    if(p<duty)[x,y,z,pi]=pose(p/duty);
    else { const u=(p-duty)/(1-duty), a=pose(1), b=pose(0), r=(1-duty)/duty*.55, h0=(1+2*u)*(1-u)**2, h1=u*(1-u)**2, h2=u*u*(3-2*u), h3=u*u*(u-1); x=h0*a[0]-h1*lx*r+h2*b[0]-h3*lx*r; z=h0*a[2]-h1*lz*r+h2*b[2]-h3*lz*r;
      const haut=mix(.035+.045*min(1.6,v),.13+.052*min(v,6),run); y=mix(a[1],b[1],h2)+haut*sin(PI*u**.78); pi=mix(a[3],b[3],ss(.05,.95,u))+run*.55*sin(PI*min(1,u*1.5))*(u<.667?1:0)+(1-run)*.12*sin(PI*u); }
    // debout: un pied un peu devant, pointes ouvertes
    const ix=e*.102, iz=e*s.cote*.035, w1=1-w; A[0]=x*w+ix*w1; A[1]=y*w+AY*w1; A[2]=z*w+iz*w1; A[3]=pi*w; A[4]=ro*w+e*.21*w1+cl(s.om*T,-.7,.7)*w*(p<duty?av-p/duty:mix(av-1,av,ss(0,1,(p-duty)/(1-duty))));
    const c=cos(TAU*(p-duty*.5)); sway+=e*c*mix(.020,.008,run)*w*.5; bras[j]=cos(TAU*p); }
  // hauteur du bassin: juste assez bas pour que le pied au sol soit rejoint, d'où le léger rebond de la marche
  const pl=s.ph, bas=mix(mix(.010,.024,w),.085+.030*cos(4*PI*(pl-duty*.5)),run); for(const j of [0,1]){ const e=j?1:-1,p=(s.ph+(j?0:.5))%1,A=F[j]; if(p<duty||w<.5){ const X=A[0]-sway-e*HX,Z=A[2]; hyMax=min(hyMax,A[1]+sqrt(max(.2,.662-X*X-Z*Z))); } }
  const veut=max(bas,min(bas+.075,HY-hyMax)); s.drop+=(veut-s.drop)*(1-exp(-dt*26)); m.drop=s.drop; m.sway=sway; const hy=HY-m.drop;
  for(const j of [0,1]){ const e=j?1:-1,A=F[j],c=bras[j]; jambe(m.legs[j],e,hy,A[0]-sway,A[1],A[2],A[3],A[4],A[4]*.7,.024*c*w*min(1,v),-e*sway*(.35*(1-w)+.25)); }
  m.flare=min(.8,abs(m.legs[0][0]-m.legs[1][0])*.62);
  // dos, épaules contraires aux hanches, bras contraires aux jambes
  const L=bras[1], amp=mix(.12+.24*min(1.5,v),.78,run)*w, resp=sin(t*1.55);
  m.lean=w*mix(.028+.012*v,.085+.032*min(v,6.5),run)*(s.vf<-.2?-.6:1)+cl(s.af*.022,-.16,.16)*w+.007*resp; m.turn=L*mix(.085,.20,run)*w+s.cote*.04*(1-w); m.roll=-sway*mix(.5,.3,w)+cl(-s.om*v*.035,-.16,.16)*w;
  for(const j of [0,1]){ const e=j?1:-1,c=bras[j],B=m.arms[j],dev=max(0,-c); B[0]=amp*(c*mix(1,.86,run)+mix(.03,.16,run))+(1-w)*(.02+.012*resp); B[1]=mix(.085,.13,run)+.012*(1-w)*resp; B[2]=mix(-.20-.10*(1-w)-dev*amp*.75,-1.42-.42*dev+.25*max(0,c),run); B[3]=-e*mix(.10*dev*w,.34,run); }
  // le regard: droit devant en marchant, curieux quand on attend
  if((s.gt-=dt)<0){ s.gt=1.2+random()*3.4; const large=mix(.75,.22,w)*(1-.6*run); s.gx=random()<.35?0:(random()*2-1)*large; s.gy=(random()*2-1)*.10; } const g=1-exp(-dt*4.2); s.g+=(s.gx-s.g)*g; m.look=s.g-m.turn*.85; s.nd=(s.nd||0)+((s.gy+.04*w)-(s.nd||0))*g; m.nod=s.nd;
  // chute: genoux et bras lâches, chacun de son côté
  const ti=o.tilt<-.12?cl(-o.tilt/1.4):0; if(ti>0){ const C=s.cote; m.sway*=1-ti; m.drop=mix(m.drop,.02,ti); m.lean=mix(m.lean,.10,ti); m.look=mix(m.look,C*.5,ti); m.turn*=1-ti; for(const j of [0,1]){ const e=j?1:-1,g=e===C, l=m.legs[j], D=g?[-.95*ti,1.35*ti,.16*ti,.25]:[-.12*ti,.28*ti,.20*ti,.35]; l.length=4; for(let i=0;i<4;i++)l[i]=D[i]; const B=m.arms[j],z=g?[-.35,1.15,-.55,0]:[-1.9,.75,-.9,0],mou=sin(min(1,ti*1.02)*PI); for(let i=0;i<4;i++)B[i]=mix(B[i],z[i]-(i===0?mou*1.1:0),ti); } }
  // en l'air: genoux remontés, bras ouverts
  s.vol=(s.vol||0)+((o.vole?1:0)-(s.vol||0))*(1-exp(-dt*12)); if(s.vol>.02){ const u=s.vol; for(const j of [0,1]){ const e=j?1:-1; jambe(m.legs[j],e,hy,mix(F[j][0]-sway,e*.13,u),mix(F[j][1],j?.34:.24,u),mix(F[j][2],j?.18:-.12,u),mix(F[j][3],.45,u),e*.1); const B=m.arms[j]; B[0]=mix(B[0],-.55,u);B[1]=mix(B[1],.95,u);B[2]=mix(B[2],-.6,u); } }
  o.geste?.(m,s,dt,now); return m; }

/* Changer d'appuis: P = [[x, z] droite, gauche] où poser les pieds, k: à quel point, bas: de combien on descend, leve: [droite, gauche] pied soulevé */
export function appuis(m,P,k,bas=0,leve=null){ if(k<.01)return; m.drop+=bas*k; const hy=HY-m.drop; for(const j of [0,1]){ const e=j?1:-1,A=F[j],l=leve?leve[j]:0; jambe(m.legs[j],e,hy,mix(A[0],P[j][0],k)-m.sway,mix(A[1],AY+l,k),mix(A[2],P[j][1],k),A[3]*(1-k)+l*1.2*k,mix(A[4],e*.38,k),e*.20*k); } m.flare=max(m.flare,.35*k); }
/* Assise ou occupée: seulement le souffle et la tête. */
export function repos(o,now){ const t=now+(o._r??=random()*30); o.souffle=.012*sin(t*1.5); return o.souffle; }

/* Le bâton de hockey tenu par la main du haut (T), la palette au point H; deux points dans le repère du corps. g: côté du modèle (-1: gaucher), vr: rotation du manche.
   Rend la matrice du bâton. La longueur est fixe: seule la direction de H compte.
   LONG: de la main du haut au talon de la palette. ANGLE: entre le manche et la palette (50°): à 45° du sol, la palette est à plat. */
export const LONG=1.22, ANGLE=.873, JOUEUR={a:[0,0,0],u:[0,-1,0],b:[-1,0,0]}, GARDIEN={a:[-.30,1.12,.30],u:[.1823,-.9389,.2917],b:[.985,0,.174],long:1.097};
const norm=v=>{const l=hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l];}, dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], perp=(v,u)=>{const d=dot(v,u);return norm([v[0]-u[0]*d,v[1]-u[1]*d,v[2]-u[2]*d]);};
export function baton(M,T,H,pal,g=1,m=JOUEUR){ const a=[m.a[0]*g,m.a[1],m.a[2]],u=[m.u[0]*g,m.u[1],m.u[2]],b=perp([m.b[0]*g,0,m.b[2]],u),n=cross(u,b), U=norm([H[0]-T[0],H[1]-T[1],H[2]-T[2]]),P=perp(pal||[m.b[0]*g,0,m.b[2]],U),N=cross(U,P), e=M.elements;
  for(let r=0;r<3;r++)for(let c=0;c<3;c++)e[c*4+r]=U[r]*u[c]+P[r]*b[c]+N[r]*n[c]; for(let r=0;r<3;r++)e[12+r]=T[r]-(e[r]*a[0]+e[4+r]*a[1]+e[8+r]*a[2]); e[3]=e[7]=e[11]=0;e[15]=1; return U; }
