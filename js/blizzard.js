import * as THREE from 'three';
import { cl, ss, lp, mix, curve, Soup, quad, panel, makeWheel, driverGeo } from './coach.js';
/* Blizzard, décapotable détaillée (modèle inventé). La carrosserie est tendue entre des lignes directrices, comme sur un vrai plan de forme.
   Avant vers +z, x positif à gauche (côté conducteur). */
/* ---------- lignes directrices [z, x, y] ---------- */
const Z0=-2.28, Z1=2.2, FW={z:1.36,y:.355,r:.355,R:.4,w:.25,x:.842}, RW={z:-1.32,y:.37,r:.37,R:.415,w:.31,x:.835};
const L=[
  [[-2.28,.80,.30],[-1.9,.90,.25],[-1.3,.95,.18],[-.8,.905,.17],[0,.90,.16],[.8,.915,.16],[1.36,.95,.16],[1.9,.93,.15],[2.2,.87,.15]],
  [[-2.28,.86,.44],[-1.9,.955,.40],[-1.3,1.0,.35],[-.8,.975,.31],[0,.955,.28],[.8,.955,.28],[1.36,.98,.32],[1.9,.95,.31],[2.2,.885,.29]],
  [[-2.28,.875,.64],[-1.9,.975,.64],[-1.3,1.015,.63],[-.7,.955,.57],[0,.90,.54],[.7,.91,.54],[1.36,.985,.58],[1.9,.95,.47],[2.2,.875,.41]],
  [[-2.28,.83,.85],[-1.9,.935,.895],[-1.3,.985,.90],[-.7,.965,.835],[0,.925,.765],[.6,.915,.76],[1.0,.925,.80],[1.36,.92,.825],[1.7,.895,.755],[2.0,.85,.63],[2.2,.79,.54]],
  [[-2.28,.62,.875],[-1.9,.71,.91],[-1.3,.77,.92],[-.7,.80,.87],[0,.80,.805],[.6,.765,.80],[1.0,.70,.795],[1.36,.65,.765],[1.7,.61,.685],[2.0,.57,.59],[2.2,.53,.525]],
  [[-2.28,.36,.87],[-1.9,.40,.905],[-1.3,.40,.935],[-.7,.40,.955],[0,.36,.93],[.5,.35,.89],[.8,.35,.842],[1.1,.345,.788],[1.36,.33,.735],[1.7,.30,.658],[2.0,.26,.578],[2.2,.23,.528]],
  [[-2.28,0,.865],[-1.9,0,.905],[-1.3,0,.935],[-.7,0,.955],[0,0,.94],[.5,0,.902],[.8,0,.856],[1.1,0,.80],[1.36,0,.748],[1.7,0,.67],[2.0,0,.588],[2.2,0,.535]]].map(curve);
const BULGE=[.006,-.014,.012,.014,.008,0];
// vue de dessus: le nez avance au centre, l'arrière s'arrondit
const warp=(x,y,z)=>{const a=Math.abs(x)/.95;return [x,y,z+(.16-.42*a**2.2)*ss(1.25,2.2,z)+(-.06+.17*a*a)*ss(-1.5,-2.28,z)];};
const inv=t=>{let a=Z0,b=Z1;for(let i=0;i<30;i++){const m=(a+b)/2;warp(.96,0,m)[2]<t?a=m:b=m;}return (a+b)/2;};
const S=(i,z,t)=>{ const A=L[i](z),B=L[i+1](z),dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1,b=BULGE[i]*4*t*(1-t); return warp(A[0]+dx*t+dy/l*b,A[1]+dy*t-dx/l*b,z); };
const nrm=(i,z,t)=>{ const e=.01,a=S(i,z+e,t),b=S(i,z-e,t),c=S(i,z,Math.min(1,t+e)),d=S(i,z,Math.max(0,t-e)),u=a.map((v,k)=>v-b[k]),v=c.map((q,k)=>q-d[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,s=n[0]*S(i,z,t)[0]+n[1]*.6<0?-1:1; return n.map(q=>q*s/l); };
const on=(i,z,t,off=0)=>{const p=S(i,z,t),n=nrm(i,z,t);return p.map((v,k)=>v+n[k]*off);};
const arch=zz=>{for(const w of [FW,RW]){const d=zz-w.z;if(Math.abs(d)<w.R)return w.y+Math.sqrt(w.R*w.R-d*d);}return -1;};
// même point du flanc, mais à une position z finale précise
const at=(i,z,t)=>{ const zz=warp(.96,0,z)[2]; let k=0; for(const w of [FW,RW])k=Math.max(k,1-ss(w.R+.02,w.R+(w===FW?.12:.24),Math.abs(zz-w.z))); if(!k)return S(i,z,t); let q=z; for(let n=0;n<5;n++)q=cl(q+(zz-S(i,q,t)[2])*k,Z0,Z1); return S(i,q,t); };
const onSide=(zz,y)=>{let z=inv(zz),p;for(let n=0;n<4;n++){for(let i=0;i<3;i++){const a=L[i](z)[1],b=L[i+1](z)[1];if(y<=b||i===2){p=S(i,z,cl((y-a)/(b-a),0,1));break;}}z=cl(z+zz-p[2],Z0,Z1);}return p;};

let cache=null;
function shape(){ if(cache)return cache; const paint=new Soup(),black=new Soup(),matte=new Soup(),glass=new Soup(),metal=new Soup(),lamp=new Soup(),red=new Soup(),skin=new Soup();
  const zs=(()=>{const a=[];for(let z=Z0;z<=Z1+1e-6;z+=.056)a.push(z);for(const w of [FW,RW])for(let k=0;k<=36;k++)a.push(inv(w.z+w.R*Math.cos(k/36*Math.PI)),0+inv(w.z+w.R*1.004*Math.cos(k/36*Math.PI)));a.push(Z1);a.sort((p,q)=>p-q);return a.filter((z,i)=>!i||z-a[i-1]>.0008);})();
  // flancs, percés par les passages de roue
  for(let i=0;i<3;i++) paint.grid(zs.map(z=>{ const under=t=>{const p=at(i,z,t);return p[1]<arch(p[2]);}; let t0=0; if(under(1))t0=1; else if(under(0)){let a=0,b=1;for(let k=0;k<22;k++){const m=(a+b)/2;under(m)?a=m:b=m;}t0=b;} return Array.from({length:8},(_,j)=>at(i,z,t0+(1-t0)*j/7)); }));
  paint.grid(zs.map(z=>Array.from({length:9},(_,j)=>{const a=S(3,z,j/8),b=at(2,z,1),c=S(3,z,0),k=(1-j/8)**2;return a.map((v,q)=>v+(b[q]-c[q])*k);})));
  // capot, d'un seul tenant d'un bord à l'autre, puis becquet arrière
  const top=(a,b,n,s)=>s.grid(Array.from({length:n+1},(_,k)=>{const z=lp(a,b,k/n),r=[];for(let j=0;j<=8;j++)r.push(S(4,z,j/8));for(let j=1;j<=6;j++)r.push(S(5,z,j/6));return r;}));
  top(.56,Z1,40,paint); top(Z0,-1.78,10,paint);
  for(const w of [FW,RW]){ const e=[],n=44; for(let k=0;k<=n;k++){const a=-.34+k/n*(Math.PI+.68),zz=w.z+w.R*Math.cos(a),y=w.y+w.R*Math.sin(a),z=inv(zz);if(y<L[0](z)[1]-.01)continue;const p=onSide(zz,y),r=q=>[w.y+(w.R-q)*Math.sin(a),w.z+(w.R-q)*Math.cos(a)];e.push([[p[0]+.004,y,zz],[p[0]+.002,...r(.014)],[p[0]-.03,...r(.018)],[p[0]-.05,...r(.018)],[.52,...r(.018)]]);} paint.grid(e.map(r=>r.slice(0,3)));matte.grid(e.map(r=>r.slice(2))); matte.geo(new THREE.CircleGeometry(w.R,28),true,new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(.54,w.y,w.z)); }

  /* ---------- nez ---------- */
  const edge=(y,z)=>{for(let i=0;i<3;i++){const A=L[i](z),B=L[i+1](z);if(y<=B[1]||i===2)return lp(A[0],B[0],cl((y-A[1])/(B[1]-A[1]),0,1));}}, front=(x,y,o=0)=>{const p=warp(x,y,Z1);p[2]+=.05*Math.sin(Math.PI*.62*cl((.53-y)/.38,0,1))*(1-Math.min(1,Math.abs(x)/.9)**4)+o;return p;};
  matte.grid(Array.from({length:9},(_,i)=>{const y=lp(.13,.535,i/8);return Array.from({length:21},(_,j)=>front(edge(y,Z1)*j/20,y,-.045));}));
  { const n=24,pts=k=>{const x=.80*k/n;return x;}, topY=x=>x<.23?lp(.535,.528,x/.23):x<.53?lp(.528,.525,(x-.23)/.3):lp(.525,.54,(x-.53)/.26), lowY=x=>x<.34?.452:lp(.452,.425,(x-.34)/.46); paint.grid(Array.from({length:n+1},(_,k)=>{const x=pts(k);return [front(x,topY(x)),front(x,lp(topY(x),lowY(x),.35),.012),front(x,lowY(x),.004),front(x,lowY(x)-.006,-.045)];})); }
  panel(paint,[[.335,.455],[.485,.445],[.60,.262],[.515,.185]],front,.012,.06); panel(paint,[[.515,.262],[.868,.292],[.862,.232],[.495,.185]],front,.014,.06,14,3); panel(paint,[[.79,.43],[.872,.415],[.88,.27],[.85,.27]],front,.004,.05,3,8); panel(paint,[[.76,.535],[.792,.541],[.880,.405],[.78,.42]],front,.005,.05,4,8);
  // grille centrale, plaque vierge, lame
  for(let i=0;i<6;i++) black.grid([0,1].map(k=>Array.from({length:13},(_,j)=>front(.46*j/12*(1-i*.02)+.0,.43-i*.043-k*.012,-.03+k*.016)))); for(let j=1;j<7;j++) black.grid([0,1].map(k=>[0,1,2,3].map(q=>front(j*.066+k*.006,.44-q*.085,-.034)))); panel(black,[[0,.415],[.215,.415],[.2,.30],[0,.30]],front,.012,.05,6,3);
  for(const o of [0,.035,.07,.105]) black.grid([0,1].map(k=>Array.from({length:8},(_,j)=>front(.52+.31*j/7,.40-o-k*.008,-.036+k*.01))));
  { const sp=(x,y,o)=>{const p=warp(Math.min(x,.93),y,Z1);p[0]=x;p[2]+=.05*(1-Math.min(1,x/.9)**4)+o;return p;},n=22,X=k=>.955*k/n,up=x=>.05*ss(.72,.955,x); black.grid(Array.from({length:n+1},(_,k)=>{const x=X(k),u=up(x);return [sp(x,.165+u*.6,-.05),sp(x,.142+u,.055),sp(x,.122+u,.055),sp(x,.118,-.2)];})); }
  // feux de jour hexagonaux
  const hex=(s,f,cx,cy,a,b,w,o)=>{const p=k=>{const t=k*Math.PI/3;return [Math.cos(t),Math.sin(t)];};for(let k=0;k<6;k++){const A=p(k),B=p(k+1),P=(q,r)=>[cx+q[0]*a*r,cy+q[1]*b*r];s.grid([[f(...P(A,1),o),f(...P(A,1-w),o)],[f(...P(B,1),o),f(...P(B,1-w),o)]]);s.grid([[f(...P(A,1),o),f(...P(A,1),o-.03)],[f(...P(B,1),o),f(...P(B,1),o-.03)]]);}}; hex(black,front,.70,.348,.105,.078,.3,.0); hex(lamp,front,.70,.348,.088,.063,.17,.006);
  // phares effilés
  panel(black,[[2.165,.86],[2.13,.02],[1.62,.0],[1.80,.40]],(z,t,o)=>on(3,z,t,o),.004,.01,14,6); panel(black,[[2.13,1],[1.62,1],[1.70,.86],[2.12,.74]],(z,t,o)=>on(2,z,t,o),.004,.01,14,3);
  for(const [z,t,r] of [[2.03,.22,.02],[1.95,.20,.019],[1.87,.18,.017]]) lamp.geo(new THREE.SphereGeometry(r,14,10),true,new THREE.Matrix4().makeTranslation(...on(3,z,t,.004))); lamp.grid([0,1].map(k=>Array.from({length:16},(_,j)=>on(3,lp(2.14,1.68,j/15),.05+k*.045+.03*j/15,.007))));
  // panneau noir au pied du pare-brise
  { const f=(z,q,o)=>q<=1?on(5,z,1-q,o):on(4,z,1-(q-1),o); black.grid(Array.from({length:21},(_,k)=>{const q=k/20*1.72,z0=1.32-.36*(q/1.72)**1.3;return Array.from({length:9},(_,j)=>f(lp(z0,.56,j/8),q,.0045));})); }
  // joints de carrosserie
  const seam=(pts,w=.0045)=>{const r=pts.map(([i,z,t])=>on(i,z,t,.0025)),o=[[],[]];r.forEach((p,k)=>{const a=r[Math.max(0,k-1)],b=r[Math.min(r.length-1,k+1)],d=b.map((v,j)=>v-a[j]),n=nrm(...pts[k]),c=[d[1]*n[2]-d[2]*n[1],d[2]*n[0]-d[0]*n[2],d[0]*n[1]-d[1]*n[0]],l=Math.hypot(...c)||1;for(const e of [0,1])o[e].push(p.map((v,j)=>v+c[j]/l*w*(e?1:-1)));});matte.grid(o);}, run=(a,b,n=10)=>Array.from({length:n+1},(_,k)=>[a[0],lp(a[1],b[1],k/n),lp(a[2],b[2],k/n)]);
  seam([...run([3,.70,.9],[3,.72,0],4),...run([2,.72,.97],[2,.80,0]),...run([1,.80,.96],[1,.72,.1])]); seam(run([1,.72,.1],[1,-.42,.1],16)); seam([...run([1,-.42,.1],[1,-.30,.95]),...run([2,-.29,0],[2,-.46,1]),...run([3,-.46,.05],[3,-.50,.95],4)]); seam(run([3,.62,.97],[3,2.0,.97],20)); seam(run([1,-1.80,.95],[1,-2.2,.95],6));
  // prise d'air latérale et sa lame
  { const f=i=>(z,t,o)=>on(i,z,t,o); panel(matte,[[-.90,0],[-.44,0],[-.70,1],[-.80,1]],f(2),.005,.01,10,10); panel(matte,[[-.80,.12],[-.56,.12],[-.44,1],[-.90,1]],f(1),.005,.01,10,8); black.grid([0,1].map(k=>Array.from({length:12},(_,j)=>{const q=j/11;return q<.45?on(1,lp(-.60,-.50,q/.45)-k*.035,lp(.2,1,q/.45),.006+k*.02):on(2,lp(-.50,-.70,(q-.45)/.55)-k*.035,(q-.45)/.55,.006+k*.02);}))); panel(black,[[1.0-.13,.62],[.885,.86],[.76,.80],[.80,.66]],f(1),.006,.012,6,3); black.grid([0,1].map(k=>Array.from({length:10},(_,j)=>on(2,lp(-1.0,-.86,j/9),.42+k*.05-.0*j,.006)))); }
  black.grid(Array.from({length:19},(_,k)=>{const z=inv(lp(RW.z+RW.R+.01,FW.z-FW.R-.01,k/18)),p=S(0,z,.0);return [[p[0]+.012,.205,p[2]],[p[0]+.022,.165,p[2]],[p[0]+.015,.135,p[2]],[p[0]-.12,.13,p[2]]];}));

  /* ---------- habitacle ---------- */
  { const n=26,rim=z=>S(3,z,1); black.grid(Array.from({length:n+1},(_,k)=>{const z=lp(-.66,.60,k/n),p=rim(z);return [[p[0]+.012,p[1]+.004,p[2]],[p[0]-.012,p[1]+.016,p[2]],[p[0]-.05,p[1]+.004,p[2]],[p[0]-.06,p[1]-.06,p[2]]];})); matte.grid(Array.from({length:n+1},(_,k)=>{const z=lp(-.66,.60,k/n),p=rim(z);return [[p[0]-.058,p[1]-.05,p[2]],[p[0]-.09,.62,p[2]],[p[0]-.12,.30,p[2]]];})); skin.grid(Array.from({length:12},(_,k)=>{const p=rim(lp(-.42,.42,k/11));return [[p[0]-.063,p[1]-.10,p[2]],[p[0]-.085,p[1]-.13,p[2]],[p[0]-.093,p[1]-.26,p[2]]];})); }
  matte.box(0,.24,0,1.44,.04,1.5,false).box(0,.55,-.70,1.5,.7,.08,false).box(0,.50,.80,1.5,.6,.3,false); black.blob([0,.80,.56],[1.42,.17,.44],.4,false,.12); black.blob([0,.44,.0],[.2,.24,1.0],.4,false); matte.blob([0,.60,.32],[.22,.3,.14],.4,false,-.5); lamp.box(0,.72,.352,.15,.09,.004,false,-.55);
  matte.blob([.36,.87,.37],[.3,.09,.16],.5,false); metal.box(.36,.875,.298,.2,.045,.004,false,-.2); { const m=new THREE.Matrix4().makeRotationX(-.42).setPosition(.36,.77,.16); black.geo(new THREE.TorusGeometry(.155,.017,10,36),false,m); black.geo(new THREE.CylinderGeometry(.045,.05,.05,18).rotateX(Math.PI/2),false,m); for(const a of [0,Math.PI,-Math.PI/2])black.geo(new THREE.BoxGeometry(.13,.03,.014).translate(.085,0,0).rotateZ(a),false,m); black.tube([[.36,.76,.18],[.36,.70,.42]],.03,false,4); }
  // sièges baquets
  { const x=.36; skin.blob([x,.40,-.13],[.44,.15,.5],.55,true,-.1); for(const k of [-1,1]){skin.blob([x+k*.2,.44,-.12],[.09,.18,.48],.6,true,-.1);skin.blob([x+k*.195,.68,-.44],[.09,.42,.17],.6,true,-.3,0,k*.05);} skin.blob([x,.70,-.47],[.40,.62,.12],.55,true,-.28,0,0,(a,b,c)=>[a*(1-.28*ss(.05,.31,b)),b,c]); skin.blob([x,1.0,-.565],[.23,.18,.09],.6,true,-.22); matte.blob([x,.70,-.415],[.2,.44,.03],.4,true,-.28); }
  // pare-brise, montants et traverse
  const base=u=>{const z=.90-.34*u*u,x=.755*u;return [x,Math.abs(u)<.46?S(5,z,1-Math.abs(u)*.755/.35)[1]:lp(S(4,z,1)[1],S(4,z,0)[1],cl((Math.abs(x)-.35)/.415,0,1)),z];}, head=u=>[.565*u,1.145-.035*u*u,.10-.10*u*u];
  glass.grid(Array.from({length:21},(_,i)=>{const u=-1+i/10,a=base(u),b=head(u);return Array.from({length:9},(_,j)=>{const v=j/8,p=mix(a,b,v);return [p[0],p[1]+.028*Math.sin(Math.PI*v),p[2]+.012*Math.sin(Math.PI*v)];});}),false);
  { const P=v=>{const p=mix(base(1),head(1),v);return [p[0],p[1]+.028*Math.sin(Math.PI*v),p[2]];}; black.grid(Array.from({length:13},(_,j)=>{const p=P(j/12),w=lp(.055,.04,j/12);return [[p[0]-w,p[1]+.02,p[2]+.05],[p[0]-.01,p[1]+.02,p[2]+.012],[p[0]+.02,p[1]-.004,p[2]-.02],[p[0]+.006,p[1]-.03,p[2]-.055],[p[0]-w,p[1]-.012,p[2]-.02]];})); black.grid(Array.from({length:21},(_,i)=>{const p=head(-1+i/10);return [[p[0],p[1]-.012,p[2]+.07],[p[0],p[1]+.012,p[2]+.03],[p[0],p[1]+.012,p[2]-.035],[p[0],p[1]-.018,p[2]-.055],[p[0],p[1]-.024,p[2]+.03]];}),false); black.box(0,1.075,.02,.2,.055,.02,false,-.3); }
  glass.grid([[[.778,.805,.48],[.606,1.075,.0]],[[.79,.81,.10],[.70,.93,-.03]]]); black.tube([[.79,.81,.10],[.70,.93,-.02],[.605,1.08,-.01]],.011,true,10,6);
  // rétroviseurs
  black.tube([[.80,.825,.40],[.90,.87,.40],[.98,.90,.39]],.017,true,8); paint.blob([1.035,.925,.385],[.235,.115,.15],.62,true,0,-.18,.06,(a,b,c)=>[a,b*(1-.25*ss(0,.12,a)),c]); metal.blob([1.03,.923,.318],[.185,.08,.02],.5,true,0,-.18,.06);

  /* ---------- arrière ---------- */
  // arceaux, arcs-boutants et capot moteur à persiennes
  const bt=curve([[-1.98,.56,.66,.880],[-1.6,.52,.70,.945],[-1.2,.475,.70,1.0],[-.85,.415,.68,1.055],[-.60,.36,.64,1.085]]), nB=22, bz=k=>lp(-1.98,-.62,k/nB);
  paint.grid(Array.from({length:nB+1},(_,k)=>{const z=bz(k),[a,b,y]=bt(z),q=S(3,z,1);return Array.from({length:9},(_,j)=>{const v=j/8;return v<.5?[lp(a,b,v*2),y+.014*Math.sin(Math.PI*v*2)-.03*(v*2)**2,z]:[lp(b,q[0]+.004,(v-.5)*2),lp(y-.03,q[1]+.002,((v-.5)*2)**.85),z];});}));
  paint.grid(Array.from({length:nB+1},(_,k)=>{const z=bz(k),[a,,y]=bt(z);return [[a,y,z],[a-.012,y-.02,z],[a-.02,.86,z]];}));
  { const z=-.62,[a,b,y]=bt(z); black.blob([(a+b)/2-.12,.98,-.625],[.44,.24,.13],.5,true,-.25); black.grid(quad([[.02,0],[.98,0],[.80,1],[.22,1]],8,6,(u,v)=>{const zz=lp(-.66,-1.02,u),[A,B,Y]=bt(zz),q=S(3,zz,1),w=.18+.62*v;return [lp(B,q[0],w)+.004,lp(Y-.03,q[1],w**.85)+.006,zz];})); }
  matte.grid(Array.from({length:12},(_,k)=>{const z=lp(-1.80,-.66,k/11),y=lp(.885,.95,k/11);return [[-.56,y,z],[0,y+.01,z],[.56,y,z]];}),false); for(let i=0;i<7;i++){const z=-.80-i*.145,y=.985-i*.0125,w=.76+i*.045; black.blob([0,y,z],[w,.022,.125],.35,false,.2);} for(const k of [1])black.tube([[.05,.975,-.74],[.05,.915,-1.78]],.014,true,4);
  // becquet, face arrière, feux hexagonaux, échappement, diffuseur
  const rear=(x,y,o=0)=>{const p=warp(x,y,Z0);p[2]-=o;return p;}; matte.grid(Array.from({length:9},(_,i)=>{const y=lp(.28,.862,i/8);return Array.from({length:15},(_,j)=>rear(edge(y,Z0)*j/14,y,-.04));})); black.grid(Array.from({length:21},(_,k)=>{const x=.80*k/20,y=.872+.004*Math.sin(x*3),d=.035*(1-(x/.8)**4);return [rear(x,y-.002,-.07),rear(x,y+.024,.02+d),rear(x,y+.008,.03+d),rear(x,y-.03,-.02)];}));
  panel(paint,[[0,.845],[.80,.835],[.79,.775],[0,.79]],rear,.006,.04,16,2); panel(paint,[[.785,.845],[.834,.852],[.880,.64],[.785,.62]],rear,.006,.04,4,6); panel(paint,[[.785,.64],[.880,.65],[.862,.43],[.74,.40]],rear,.006,.04,4,6); panel(black,[[.72,.41],[.862,.44],[.805,.30],[.70,.30]],rear,.002,.04,4,4); panel(paint,[[.40,.47],[.80,.50],[.78,.40],[.36,.385]],rear,.01,.05,10,3); panel(paint,[[0,.47],[.40,.47],[.36,.385],[0,.385]],rear,.01,.05,8,3);
  for(let i=0;i<5;i++) black.grid([0,1].map(k=>Array.from({length:12},(_,j)=>rear(.76*j/11,.755-i*.05-k*.01,-.03+k*.012)))); hex(black,rear,.60,.645,.165,.095,.4,.004); hex(red,rear,.60,.645,.145,.08,.2,.012); red.grid([0,1].map(k=>Array.from({length:8},(_,j)=>rear(lp(.18,.455,j/7),.642+k*.012,.006)))); hex(metal,rear,0,.655,.15,.09,.16,.05); hex(black,rear,0,.655,.128,.077,.98,-.01);
  { const w=new THREE.Matrix4(); skin.box(0,.428,-2.355,.46,.075,.006,false); }
  matte.grid(Array.from({length:15},(_,k)=>{const x=.80*k/14;return [rear(x,.385,0),rear(x,.30,-.01),rear(x,.17,-.25),rear(x,.14,-.6)];})); for(const x of [.12,.3,.48,.66]) black.box(x,.235,-2.19,.014,.16,.26,true,.35);
  matte.box(0,.19,0,1.12,.10,4.1,false).box(0,.19,.02,1.72,.09,1.82,false).box(0,.36,1.55,1.04,.42,1.0,false).box(0,.42,-1.4,1.0,.5,1.5,false);




  const b=o=>Object.fromEntries(Object.entries(o).map(([k,s])=>[k,s.build()])); return cache={body:b({paint,black,matte,glass,metal,lamp,red,skin}),front:makeWheel(FW),rear:makeWheel(RW),driver:driverGeo()}; }

export const blizzardBody=()=>{ const s=shape(); return {body:s.body,driver:s.driver,wheels:[FW,RW],rims:[s.front,s.rear],rim:'rim',seat:[0,0,0]}; };
