/* Le relief de toute la région, en une seule formule: l'anneau de montagnes, la vallée, la piste de Saint-Flocon, le bassin de Port-Aurore et la mer. */
const {min,max,abs,hypot,sin,floor}=Math, ss=(a,b,v)=>{v=max(0,min(1,(v-a)/(b-a)));return v*v*(3-2*v);};
// aéroports: piste centrée sur (x,z), le long de z; l'aérogare et la ville sont du côté +x
export const AIRPORTS=[{id:'aeroport',city:'Saint-Flocon',name:'Aéroport de Saint-Flocon',x:-1290,z:40,L:900,go:Math.PI},{id:'aeroport2',city:'Port-Aurore',name:'Aéroport de Port-Aurore',x:-1480,z:-5180,L:900,go:0}];
export const PORT={x0:-1120,z0:-5640,DX:110,DZ:95,NI:7,NJ:8,shore:-5722}, SEA=-1.4;
export const PLATES=[[-1500,1200,-1200,1200],[-2000,-200,-5722,-4450]]; // terrains plats, à y=0
const hh=(i,j)=>{let t=Math.imul(i*374761393+j*668265263^i<<7,1274126177);return ((t^t>>>13)>>>0)/4294967296;};
export const vn=(x,y)=>{const i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return (hh(i,j)*(1-u)+hh(i+1,j)*u)*(1-v)+(hh(i,j+1)*(1-u)+hh(i+1,j+1)*u)*v;};
export const ridge=(x,z)=>{ let h=0,a=1,f=1/420,w=1; for(let o=0;o<6;o++){ const v=vn(x*f+o*17,z*f+o*31),n=o<2?v*v*(3-2*v):1-abs(v*2-1); h+=n*a*w; w=min(1,.35+n); a*=o<2?.46:.36; f*=2.07; } return h; };
const RIV=324.84; // bord de la rivière
const ski=(x,z)=>(1-(1-ss(300,430,abs(z)))*ss(210,330,x)*(1-ss(940,1080,x)))*(.22+.78*ss(70,300,abs(x-RIV-45)));
const axis=z=>-1290-190*ss(-600,-4600,z)+90*sin(z/620)*ss(-900,-1500,z)*ss(-4900,-4200,z);
const box=(x,z,x0,x1,z0,z1)=>hypot(max(x0-x,0,x-x1),max(z0-z,0,z-z1));
export const valley=(x,z)=>{ const a=1-ss(150,430,box(x,z,-1420,-900,-560,640)),b=(1-ss(190,560,abs(x-axis(z))))*ss(1900,1100,z)*.955,c=1-ss(60,620,box(x,z,-2000,-200,-5722,-4450)); return 1-max(a,b,c); };
const coast=(x,z)=>ss(-5716,-5790,z+(box(x,0,-2000,-200,0,0)>0?1:0)*(150*vn(x/260,3)-60+min(500,box(x,0,-2000,-200,0,0)*.35)*(vn(x/900,8)-.35)));
export function height(x,z){ const dx=x+215; let lo=0,hi=12; const f=s=>(dx/(700+1250*s))**2+(z/(590+1250*s))**2-1; let t=0; if(f(0)>0){ for(let i=0;i<22;i++){const m=(lo+hi)/2;f(m)>0?lo=m:hi=m;} t=min(1,lo**.8); }
  const r=min(1,t*1.55),lift=r*r*(3-2*r),v=valley(x,z); let h=-3+ski(x,z)*v*lift*(34+ridge(x,z)*150*(.45+.55*vn(x/900+4,z/900+9))+t*42);
  let d=1e9; for(const [a,b,c,e] of PLATES)d=min(d,max(a-x,x-b,c-z,z-e)); h+=(3.4+2.2*vn(x/60,z/60))*ss(-70,-5,d); const s=coast(x,z); return h+(-10-h)*s; }
// sol réel sous un avion; eau: la mer
export const onPlate=(x,z)=>PLATES.some(([a,b,c,e])=>x>a&&x<b&&z>c&&z<e);
export const alti=(x,z)=>{ const h=height(x,z); return onPlate(x,z)?max(0,h):max(SEA,h); }, isSea=(x,z)=>!onPlate(x,z)&&height(x,z)<SEA+.2;
// où l'on peut marcher et rouler
export const ZONES=[null,[-1420,-780,-480,560],[-1610,-300,-5716,-4700]];
