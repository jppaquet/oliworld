/* Le bateau de la Croisière des lutins: un grand soulier à bout recourbé. Une seule forme pour le dehors (Builder) et le dedans (Home): l'avant est vers -z. */
const {PI,sin,cos,abs,sign,min,max}=Math;
const L=(P,t)=>{ let i=0; while(i<P.length-2&&t>P[i+1][0])i++; const [a,x]=P[i],[b,y]=P[i+1],k=max(0,min(1,(t-a)/(b-a))),e=k*k*(3-2*k); return x+(y-x)*e; };
const HW=[[0,.50],[.16,.70],[.45,.80],[.70,.66],[.88,.40],[1,.15]], HT=[[0,.94],[.16,.82],[.38,.62],[.58,.62],[.76,.68],[.9,.64],[1,.60]], BOT=[[0,.0],[.6,-.04],[.85,.08],[1,.30]], Z=t=>1.25-2.6*t, OUV=.60;
const bez=(P,t)=>{ let Q=P; while(Q.length>1)Q=Q.slice(1).map((q,i)=>q.map((v,k)=>Q[i][k]+(v-Q[i][k])*t)); return Q[0]; };
// mats: [cuir, fourrure, laiton]
export function soulier(b,col,[cuir,poil,laiton],bord=0xf6f4ef){ const pt=(u,t,e)=>{ const a=u*PI/2,h=L(HW,t)-e,y0=L(BOT,t)+e*1.6,y1=L(HT,t); return [sign(u)*h*abs(sin(a))**.72,y0+(y1-y0)*(1-abs(cos(a))**.6),Z(t)-(t<.01?e:0)]; };
  b.mat=cuir; b.grid(24,30,(u,v)=>pt(u,(v+1)/2,0),col); b.grid(24,18,(u,v)=>pt(u,(v+1)/2*OUV,.055),0x7a4a2c,true); // dehors, dedans
  for(const f of [false,true])b.grid(12,5,(u,v)=>{const p=pt(u,0,0);return [p[0],p[1]+(L(HT,0)+.10*(1-u*u)-p[1])*(v+1)/2,Z(0)];},f?col:0x7a4a2c,f);
  b.grid(14,14,(u,v)=>{const t=OUV+(1-OUV)*(v+1)/2;return [u*L(HW,t),L(HT,t)+.20*(1-u*u)*L([[0,.55],[.5,1],[1,.55]],(v+1)/2),Z(t)];},col,true); // dessus du pied
  // bout recourbé, puis grelot
  const C=[[0,.46,-1.28],[0,.50,-1.75],[0,.98,-2.02],[0,1.36,-1.70],[0,1.08,-1.40]];
  { // repère fixe pour le bout: il ne tourne que dans le plan x=0
    b.grid(14,20,(u,v)=>{const t=(v+1)/2,p=bez(C,t),q=bez(C,min(1,t+.01)),o=bez(C,max(0,t-.01)),y=q[1]-o[1],z=q[2]-o[2],l=Math.hypot(y,z)||1,a=u*PI,r=.165*(1-t)**.8+.035;return [sin(a)*r,p[1]-z/l*cos(a)*r,p[2]+y/l*cos(a)*r];},col,true); }
  b.mat=laiton; b.grid(14,10,(u,v)=>{const a=u*PI,c=(v+1)/2*PI;return [sin(a)*sin(c)*.10,1.05-cos(c)*.10,-1.40+cos(a)*sin(c)*.10];},0xe0b030,true);
  // bordure de fourrure autour de l'ouverture
  b.mat=poil; const G=[]; for(let i=0;i<=10;i++){const t=OUV*(1-i/10);G.push([-L(HW,t),L(HT,t)+.03,Z(t)]);} for(let i=1;i<6;i++){const u=-1+i/3;G.push([u*L(HW,0),L(HT,0)+.10*(1-u*u)+.03,Z(0)]);} for(let i=0;i<=10;i++){const t=OUV*i/10;G.push([L(HW,t),L(HT,t)+.03,Z(t)]);} for(let i=1;i<6;i++){const u=1-i/3;G.push([u*L(HW,OUV),L(HT,OUV)+.13*(1-u*u)+.03,Z(OUV)]);}
  const n=G.length,g=(t,k)=>{const f=((t%1)+1)%1*n,i=Math.floor(f),e=f-i;return G[i%n][k]+(G[(i+1)%n][k]-G[i%n][k])*e;}; b.grid(9,72,(u,v)=>{const t=(v+1)/2,dx=g(t+.01,0)-g(t-.01,0),dz=g(t+.01,2)-g(t-.01,2),l=Math.hypot(dx,dz)||1,a=u*PI,r=.066+.010*sin(t*170);return [g(t,0)+dz/l*sin(a)*r,g(t,1)+cos(a)*r,g(t,2)-dx/l*sin(a)*r];},bord); }
