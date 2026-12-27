import * as THREE from 'three';
/* Ski et planche à neige: les poses du corps, les grabs, le nom et la valeur des tricks.
   Une pose = des nombres, pour pouvoir passer doucement de l'une à l'autre. Repère: pieds à y=0, la personne regarde vers +z, sa gauche est vers +x.
   hip: hauteur des hanches; lean: tronc vers l'avant; roll, turn: tronc; look, nod: tête; pole: bâtons vers l'arrière;
   f0, f1: chevilles droite et gauche [x, y, z, inclinaison, rotation]; h0, h1: mains [x, y, z]; sh: 1 = le corps reste au-dessus des pieds. */
const PI=Math.PI, TH=.415, SH=.41, HX=.092, HY=.915, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const NUM=['hip','lean','roll','turn','look','nod','pole','sh'], ARR=['f0','f1','h0','h1'];
const Z={roll:0,turn:0,look:0,nod:0,pole:0,sh:1};
// f et h: les deux côtés d'un coup, en miroir
const full=(b,o)=>{ const p={...b,...o}; if(o.f){const [x,y,z,a=0,r=0]=o.f;p.f0=[-x,y,z,a,-r];p.f1=[x,y,z,a,r];} if(o.h){const [x,y,z]=o.h;p.h0=[-x,y,z];p.h1=[x,y,z];} delete p.f; delete p.h; for(const k of ARR)p[k]=[...p[k]]; return p; };
const SK=full(Z,{hip:.80,lean:.44,f:[.15,.16,.12],h:[.36,1.00,.44]}), SN=full(Z,{hip:.76,lean:.30,turn:.42,look:.72,f:[.27,.155,.05],h0:[-.50,1.02,.10],h1:[.56,1.00,.20]}); SN.f0[4]=-.16; SN.f1[4]=.28;
const feet=(a,b=a)=>({f0:[-.27,a[0],a[1],a[2]||0,-.16],f1:[.27,b[0],b[1],b[2]||0,.28]});
const LIST={ski:{ cruise:{}, tuck:{hip:.60,lean:1.02,f:[.14,.16,.24],h:[.11,.84,.74],pole:.62}, brake:{hip:.70,lean:.34,f:[.25,.16,.14,0,-.34],h:[.46,.94,.36],pole:-.1},
    charge:{hip:.50,lean:.92,f:[.16,.16,.22],h:[.42,.66,-.10],pole:.75}, air:{hip:.64,lean:.44,f:[.15,.16,.14],h:[.56,1.02,.22],pole:.25}, ball:{hip:.42,lean:.98,f:[.14,.16,.26],h:[.30,.42,.40],pole:.7}, land:{hip:.50,lean:.78,f:[.18,.16,.24],h:[.52,.74,.36],pole:.2},
    arriere:{hip:.70,lean:.34,turn:.55,look:1.0,f:[.20,.16,.10],h0:[-.44,.92,.36],h1:[.50,.96,.02]}, rail:{hip:.62,lean:.36,turn:-.5,look:-.75,f:[.26,.16,.12],h:[.62,1.02,.10],pole:.1},
    lift:{hip:.57,lean:.05,sh:0,f:[.15,.09,.43],h:[.26,.80,.40]}, chute:{hip:.66,lean:.5,sh:0,f0:[-.34,.20,.30,.3,-.5],f1:[.30,.34,-.10,-.4,.6],h0:[-.62,1.15,.1],h1:[.55,.75,.45],pole:-.8},
    safety:{hip:.40,lean:1.06,roll:-.20,f:[.15,.16,.22,-.10],h1:[.24,.12,.16],h0:[-.62,.92,-.12],pole:.6}, mute:{hip:.40,lean:1.10,turn:.30,f0:[-.10,.16,.26,-.12,.34],f1:[.10,.16,.26,-.12,-.34],h1:[-.14,.13,.52],h0:[-.60,.90,-.16],pole:.6},
    japan:{hip:.62,lean:.52,roll:.22,turn:-.35,f0:[-.13,.44,-.34,1.0,.20],f1:[.17,.30,-.20,.8,.10],h0:[.12,.40,-.30],h1:[.62,1.12,.22],pole:.9}, nose:{hip:.44,lean:.98,f:[.13,.22,.36,-.66],h:[.13,.52,.86],pole:.2}, tail:{hip:.58,lean:.40,turn:-.30,f:[.15,.34,-.10,.62],h1:[.22,.50,-.52],h0:[-.62,1.10,.24],pole:.9} },
  snow:{ cruise:{}, tuck:{hip:.58,lean:.74,look:.86,h0:[-.36,.84,.26],h1:[.44,.80,.40]}, brake:{hip:.62,lean:.62,turn:.15,look:.35,h0:[-.60,.92,.24],h1:[.58,.92,.30]}, charge:{hip:.48,lean:.86,look:.80,h0:[-.52,.58,-.06],h1:[.50,.62,.10]}, air:{hip:.60,lean:.42,h0:[-.62,1.00,.06],h1:[.62,1.04,.12]}, ball:{hip:.42,lean:1.0,look:.3,turn:.1,h0:[-.36,.42,.26],h1:[.36,.42,.26]}, land:{hip:.48,lean:.70,h0:[-.60,.78,.20],h1:[.60,.76,.26]},
    rail:{hip:.58,lean:.40,turn:.7,look:1.0,h0:[-.64,1.02,.02],h1:[.60,.98,.24]}, lift:{hip:.57,lean:.05,turn:0,look:0,sh:0,f0:[-.20,.09,.43,0,0],f1:[.20,.09,.43,0,0],h:[.26,.80,.40]}, chute:{hip:.62,lean:.5,sh:0,...feet([.20,.20,.3],[.30,.10,-.2]),h0:[-.66,1.10,-.1],h1:[.55,.70,.42]},
    indy:{hip:.40,lean:1.04,turn:.10,look:.8,...feet([.155,.12]),h0:[-.02,.12,.24],h1:[.66,.94,-.14]}, method:{hip:.62,lean:-.02,turn:.10,look:.9,...feet([.38,-.34,1.12],[.46,-.34,1.12]),h1:[.20,.52,-.42],h0:[-.52,1.30,.06]}, melon:{hip:.38,lean:.84,turn:.05,look:.7,...feet([.155,.16]),h1:[.06,.15,-.10],h0:[-.68,.96,.14]}, nose:{hip:.46,lean:.86,turn:.55,look:.4,roll:0,...feet([.155,.08],[.36,.08]),h1:[.70,.46,.10],h0:[-.62,1.04,-.05]}, tail:{hip:.48,lean:.66,turn:-.45,look:1.3,...feet([.36,.06],[.155,.06]),h0:[-.70,.44,.06],h1:[.64,1.06,.10]} } };
export const POSES={ski:{},snow:{}}; for(const n in LIST.ski)POSES.ski[n]=full(SK,LIST.ski[n]); for(const n in LIST.snow)POSES.snow[n]=full(SN,LIST.snow[n]);
export const clone=p=>full(p,{});
export const mix=(a,b,t,o=a)=>{ for(const k of NUM)o[k]=a[k]+(b[k]-a[k])*t; for(const k of ARR)for(let i=0;i<a[k].length;i++)o[k][i]=a[k][i]+(b[k][i]-a[k][i])*t; return o; };
// l'autre pied devant
const FL=v=>[-v[0],...v.slice(1,3),...(v.length>3?[v[3],-v[4]]:[])]; export const mirror=p=>({...p,roll:-p.roll,turn:-p.turn,look:-p.look,f0:FL(p.f1),f1:FL(p.f0),h0:FL(p.h1),h1:FL(p.h0)});

/* hanche et genou pour amener la cheville au point voulu; rend [hanche, genou, écart, -, inclinaison du pied, rotation du pied] */
function leg(e,hip,x,y,z,a,r){ const X=e*x-HX,E=hip-y,d2=clamp(Math.hypot(E,z),.16,.818)**2; let lo=0,hi=2.75,sp=0,L=0; for(let i=0;i<11;i++){ const k=(lo+hi)/2; L=TH+SH*Math.cos(k); sp=Math.asin(clamp(X/Math.max(.05,L),-.5,.95)); (Math.cos(sp)*L)**2+(SH*Math.sin(k))**2>d2?lo=k:hi=k; } const k=(lo+hi)/2; return [Math.atan2(-SH*Math.sin(k),Math.cos(sp)*L)-Math.atan2(z,E),k,sp,0,a,r]; }
const T=new THREE.Matrix4(), HALF=new THREE.Matrix4().makeRotationY(-PI/2);
/* Pose la personne o sur ses skis ou sa planche. deck: repère de la neige (z = avance); rho: inclinaison dans le virage. */
export function pose(o,deck,rho,p,snow){ const fz=(p.f0[2]+p.f1[2])/2*p.sh, q=Math.abs(rho), t=snow?0:Math.tan(rho), lift=p.sh<.5, hip=p.hip*(1-.10*q)-(snow&&rho<0?.10*q:0); o.base.multiplyMatrices(deck,T.makeRotationZ(rho)); if(snow&&!lift)o.base.multiply(HALF); o.base.multiply(T.makeTranslation(0,snow?Math.sin(q)*.09:0,-fz));
  o.drop=HY-hip; o.legs=[leg(-1,hip,p.f0[0],p.f0[1]-p.f0[0]*t,p.f0[2],p.f0[3],p.f0[4]),leg(1,hip,p.f1[0],p.f1[1]-p.f1[0]*t,p.f1[2],p.f1[3],p.f1[4])]; o.hold=[p.h0,p.h1];
  o.lean=p.lean+(snow?(rho>0?-.30:-.62)*rho:0); o.roll=p.roll-(snow?0:rho*.42); o.turn=p.turn; o.look=p.look+(snow?0:-rho*.35); o.nod=p.nod; o.pole=p.pole; return o; }

/* ---------- tricks ---------- */
// le grab dépend de la direction tenue: rien, gauche, droite, haut, bas
export const GRABS={ski:{n:['safety','Safety'],l:['mute','Mute'],r:['japan','Japan'],w:['nose','Nose grab'],s:['tail','Tail grab']},snow:{n:['indy','Indy'],l:['method','Method'],r:['melon','Melon'],w:['nose','Nose grab'],s:['tail','Tail grab']}};
const MULTI=['','','Double ','Triple ','Quadruple '];
export function trick({half=0,flip=0,grab=null,gt=0}){ const f=Math.min(4,Math.abs(flip)), n=[]; if(f)n.push(f>1?MULTI[f]+(flip>0?'frontflip':'backflip'):flip>0?'Frontflip':'Backflip'); if(half)n.push(String(half*180)); if(grab)n.push(grab); const spin=50*half*(half+1), fl=[0,500,1300,2400,3600][f];
  return {name:n.join(' '),pts:Math.round(((spin+fl)*(half&&f?1.3:1)+(grab?150+250*Math.min(2,gt):0))/10)*10}; }
