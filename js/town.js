import * as THREE from 'three';
import { vider } from './leger.js';
import { AIRPORTS, ROUTE, socle } from './relief.js';
import { buildRoute, clearRoute, routeEdges } from './autoroute.js';
import { FEERIE, clearPark } from './feerie-plan.js';
import { PENIT, PENVENUE, PEN, ENCEINTE, clearYard } from './prison-plan.js';
import { buildServices } from './services.js';
import { people, eye as folkEye } from './gens.js';
import { buildAirport } from './aeroport.js';
import { thing, hold } from './physics.js';
import { buildFarm, buildPetShop } from './ferme.js';
import { Builder, G, rng, tiles, canvasTex, SUN } from './build.js';
import { MAT, HAZE, makeSky, skyEnv, townMat, veiled } from './matter.js';
import { LISTINGS, OLD, money, TOWN } from './data.js';
import { DIM, SNOW, bind, seed, house, roofX, win, door, chimney, flatSnow, calmDown, shelter, hedge, fence, shed, bins } from './house.js';
import { makeSnow } from './snow.js';
import { forest, mountains, breeze } from './nature.js';
import { poles, wires, stops, hydrant, numbers } from './street.js';
import { buildRink, buildPond } from './rink.js';
import { buildCampus, CAMPUS } from './campus.js';
import { buildSki } from './ski.js';
import { buildDealer, DEALER } from './dealer.js';
import { buildGarage, GARAGE } from './garage.js';
import { placer, autoDe } from './patrouille.js';
import { buildParked } from './parked.js';
import { buildIga, IGA } from './iga.js';
import { buildKids } from './kids.js';

// deux tirages au sort: le premier dessine le vieux village et ne doit pas changer, le second dessine l'agrandissement
const first=rng(77), second=rng(2027); let dice=first; const R=()=>dice(), rr=(a,b)=>a+R()*(b-a), pick=a=>a[Math.floor(R()*a.length)];
const COLS=5, ROWS=4;
const ROWN=['rue des Érables','rue Principale','rue du Quai','chemin des Épinettes'];
const COLN=["rue de l'Église",'avenue du Moulin','rue des Pionniers','rue de la Patinoire','boulevard de la Rivière'];

/* ---------- réseau de rues ---------- */
export const nodes=[], edges=[];
const ROWZ={'-2':-412,'-1':-294,4:286,5:402};
export const place=(i,j)=>i>=0&&i<COLS&&j>=0&&j<ROWS?{x:(i-2)*122+Math.sin(j*1.7+i)*13,z:(j-1.5)*108+Math.sin(i*1.25+j*.6)*15}:{x:(i-2)*122+Math.sin(j*1.7+i)*20,z:(ROWZ[j]??(j-1.5)*108)+Math.sin(i*1.25+j*.6)*17};
for(let j=0;j<ROWS;j++) for(let i=0;i<COLS;i++) nodes.push(place(i,j));
const id=(i,j)=>j*COLS+i;
const edge=(a,b,name,base)=>{const A=nodes[a],B=nodes[b],len=Math.hypot(B.x-A.x,B.z-A.z);edges.push({a,b,name,base,len,dx:(B.x-A.x)/len,dz:(B.z-A.z)/len});};
for(let j=0;j<ROWS;j++) for(let i=0;i<COLS-1;i++) edge(id(i,j),id(i+1,j),ROWN[j],i*120+100);
for(let i=0;i<COLS;i++) for(let j=0;j<ROWS-1;j++) if(!(i===3&&j===0)) edge(id(i,j),id(i,j+1),COLN[i],j*120+100);
/* Agrandissement: colonnes -4 à 4, rangées -2 à 5. Les carrefours et les rues d'origine gardent leur numéro.
   Le carrefour (-3,1) n'existe pas: le lac prend sa place. CUT: rues verticales absentes, pour varier les pâtés de maisons. */
const OLDE=edges.length, key={}, CUT=new Set(['2,-1','1,-2','3,-2','-1,3','-3,3','0,4','2,4']); export const VILLAS='rue OLI Paquet';
for(let j=0;j<ROWS;j++) for(let i=0;i<COLS;i++) key[[i,j]]=id(i,j);
for(let j=-2;j<=5;j++) for(let i=-4;i<=4;i++) if(key[[i,j]]===undefined&&!(i===-3&&j===1)){ key[[i,j]]=nodes.length; nodes.push(place(i,j)); }
{ const link=(a,b,name,base)=>{ if(key[a]!==undefined&&key[b]!==undefined)edge(key[a],key[b],name,base); }, FAR={'-2':'chemin des Hauteurs','-1':'rue des Bouleaux',4:'rue des Cardinaux',5:'rang du Verger'}, WEST={'-1':'rue des Pommiers','-2':'chemin du Lac','-3':'rue des Harfangs','-4':'rang Saint-Joseph'};
  for(let j=-2;j<=5;j++) for(let i=-4;i<4;i++){ if(j>=0&&j<ROWS){ if(i<0)link([i+1,j],[i,j],ROWN[j]+' Ouest',(-1-i)*120+100); } else if(j===-2&&i>=0)link([i,j],[i+1,j],VILLAS,i*120+100); else link([i,j],[i+1,j],FAR[j],(i+4)*120+100); }
  for(let i=-4;i<=4;i++) for(let j=-2;j<5;j++){ if(CUT.has(i+','+j))continue; if(i<0)link([i,j],[i,j+1],WEST[i],(j+2)*120+100); else if(j>=ROWS-1)link([i,j],[i,j+1],COLN[i],j*120+100); else if(j<0)link([i,j+1],[i,j],COLN[i]+' Nord',(-1-j)*120+100); } }
/* Sans glace, le lac et la rivière repoussent: rend le recul à faire, ou rien. */
export const wet=(o,r)=>{ if(o.z<-900||o.z>900)return; const X=nodes[id(4,1)].x+88-10; if(o.x>X-r)return {x:X-r-o.x,z:0}; const dx=o.x-LAKE.x,dz=o.z-LAKE.z,q=(dx/(LAKE.rx+r))**2+(dz/(LAKE.rz+r))**2; if(q<1){ const k=1/Math.sqrt(Math.max(q,.01))-1; return {x:dx*k||r,z:dz*k}; } };
export const WORLD={x0:-830,x1:400,z0:-500,z1:500,edge:{x0:-795,x1:nodes[id(4,1)].x+150,z0:-468,z1:499}}, LAKE={...place(-3,1),rx:66,rz:54};

export function project(x,z,e){ const A=nodes[e.a]; const t=Math.max(0,Math.min(e.len,(x-A.x)*e.dx+(z-A.z)*e.dz)); const px=A.x+e.dx*t,pz=A.z+e.dz*t; return {t,x:px,z:pz,d:Math.hypot(x-px,z-pz),e}; }
export function nearest(x,z){ let k=null,m=1e18; for(const e of edges){const A=nodes[e.a],t=Math.max(0,Math.min(e.len,(x-A.x)*e.dx+(z-A.z)*e.dz)),u=x-A.x-e.dx*t,v=z-A.z-e.dz*t,d=u*u+v*v;if(d<m){m=d;k=e;}} return project(x,z,k); }

export function route(from,to){ // from/to: résultats de project()
  const mid=(p,q)=>({x:p.x,z:p.z,name:q});
  if(from.e===to.e) return [mid(from,from.e.name),mid(to,to.e.name)];
  const D=nodes.map(()=>1e9),prev=[],via=[],done=new Set(); D[from.e.a]=from.t; D[from.e.b]=from.e.len-from.t;
  for(;;){ let u=-1; D.forEach((d,i)=>{if(!done.has(i)&&d<1e9&&(u<0||d<D[u]))u=i;}); if(u<0)break; done.add(u);
    for(const e of edges){ const v=e.a===u?e.b:e.b===u?e.a:-1; if(v>=0&&D[u]+e.len<D[v]){D[v]=D[u]+e.len;prev[v]=u;via[v]=e;} } }
  let n=D[to.e.a]+to.t<D[to.e.b]+to.e.len-to.t?to.e.a:to.e.b;
  const path=[mid(to,to.e.name)]; let nm=to.e.name;
  while(n!==undefined){ path.unshift({x:nodes[n].x,z:nodes[n].z,name:nm}); nm=via[n]?.name; n=prev[n]; }
  path.unshift(mid(from,from.e.name)); return path; // name = rue empruntée après ce point
}

/* ---------- terrains ---------- */
export const PARK={x:0,z:0}; { const q=[id(1,1),id(2,1),id(1,2),id(2,2)]; q.forEach(k=>{PARK.x+=nodes[k].x/4;PARK.z+=nodes[k].z/4;}); }
export const PATIO={x:PARK.x+20,z:PARK.z+10,ry:-.2-Math.PI/2}; // patinoire du parc
export const RINK=(()=>{ const e=edges.find(e=>e.a===id(1,3)&&e.b===id(2,3)),t=e.len/2,A=nodes[e.a],nx=-e.dz,nz=e.dx,rx=A.x+e.dx*t,rz=A.z+e.dz*t; return {e,t,x:rx+nx*20.5,z:rz+nz*20.5,ry:Math.atan2(-nx,-nz),stop:project(rx,rz,e),address:'Patinoire des Épinettes',id:'patinoire',hello:'Tu es à la patinoire : les Flocons jouent contre les Tuques. Appuie sur Q pour embarquer sur la glace'}; })();
export const UNI=(()=>{ const e=edges.find(e=>e.a===id(2,0)&&e.b===id(3,0)),t=e.len/2,A=nodes[e.a],nx=e.dz,nz=-e.dx,rx=A.x+e.dx*t,rz=A.z+e.dz*t; return {e,t,x:rx+nx*36,z:rz+nz*36,ry:Math.atan2(-nx,-nz),stop:project(rx,rz,e),address:'Université BOBINE',id:'universite',hello:'Bienvenue à l’Université BOBINE ! Débarque pour te promener sur le campus'}; })();
export const AUTO=(()=>{ const e=edges.find(e=>e.a===id(1,1)&&e.b===id(2,1)),t=e.len/2,A=nodes[e.a],nx=e.dz,nz=-e.dx,rx=A.x+e.dx*t,rz=A.z+e.dz*t; return {e,t,x:rx+nx*26,z:rz+nz*26,ry:Math.atan2(-nx,-nz),stop:project(rx,rz,e),address:'Autos Saint-Flocon',id:'autos',hello:'Te voilà chez Autos Saint-Flocon. Appuie sur C pour voir les autos'}; })();
export const SHOP=(()=>{ const c=Math.cos(AUTO.ry),s=Math.sin(AUTO.ry),x=39.5,z=.5,e=AUTO.e,A=nodes[e.a],t=AUTO.t+x; return {e,t,x:AUTO.x+x*c+z*s,z:AUTO.z-x*s+z*c,ry:AUTO.ry,stop:project(A.x+e.dx*t,A.z+e.dz*t,e),address:'Garage Ti-Boulon',id:'garage',hello:'Te voilà au garage Ti-Boulon. Appuie sur E pour entrer avec ton auto'}; })();
export const FOOD=(()=>{ const e=edges.find(e=>e.a===id(2,2)&&e.b===id(3,2)),t=e.len/2,A=nodes[e.a],nx=e.dz,nz=-e.dx,rx=A.x+e.dx*t,rz=A.z+e.dz*t; return {e,t,x:rx+nx*30,z:rz+nz*30,ry:Math.atan2(-nx,-nz),stop:project(rx,rz,e),address:'IGA',id:'iga',hello:'Te voilà au IGA. Appuie sur E pour entrer faire ton épicerie'}; })();
export const lots=[];
for(const e of edges.slice(0,OLDE)) for(const side of [1,-1]) for(let t=22;t<=e.len-20;t+=21){
  const nx=-e.dz*side,nz=e.dx*side,A=nodes[e.a],x=A.x+e.dx*t+nx*17,z=A.z+e.dz*t+nz*17;
  if(lots.some(l=>Math.hypot(l.x-x,l.z-z)<18.5)) continue;
  if(edges.slice(0,OLDE).some(o=>o!==e&&project(x,z,o).d<14.5)) continue;
  if(Math.hypot(x-PARK.x,z-PARK.z)<54) continue;
  lots.push({x,z,e,t,nx,nz,area:'Vieux-Village',gone:edges.slice(OLDE).some(o=>project(x,z,o).d<14.5)||e===RINK.e&&side>0&&Math.abs(t-RINK.t)<29||e===UNI.e&&side<0&&Math.abs(t-UNI.t)<40||e===AUTO.e&&side<0||e===FOOD.e&&side<0,ry:Math.atan2(-nx,-nz),num:((e.base+Math.round(t))&~1)|(side>0?1:0),rx:A.x+e.dx*t,rz:A.z+e.dz*t,name:e.name});
}
const settle=(l,L)=>{ l.listing=L; L.lotRef=l; L.address=`${l.num}, ${l.name}`; L.sector=l.area; L.stop=project(l.rx,l.rz,l.e); };
for(const L of LISTINGS.slice(0,OLD)){
  const [i,j]=L.near,i0=Math.min(COLS-2,Math.floor(i)),j0=Math.min(ROWS-2,Math.floor(j)),fi=i-i0,fj=j-j0;
  const lp=k=>{const a=nodes[id(i0,j0)][k],b=nodes[id(i0+1,j0)][k],c=nodes[id(i0,j0+1)][k],d=nodes[id(i0+1,j0+1)][k];return (a*(1-fi)+b*fi)*(1-fj)+(c*(1-fi)+d*fi)*fj;};
  const x=lp('x'),z=lp('z'),l=lots.filter(l=>!l.listing&&!l.gone).reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b);
  settle(l,L);
}
{ const shops=['Dépanneur Chez Ti-Guy','Café Flocon','Quincaillerie Roy']; for(const l of lots) if(!l.listing&&l.name==='rue Principale'&&shops.length&&R()<.5) l.shop=shops.pop(); }
/* ---------- terrains de l'agrandissement ---------- */
export const AREAS=['Vieux-Village','Le Faubourg','Le Lac','Les Hauteurs','Les Vergers','Rue OLI Paquet'];
const OLDL=lots.length, areaAt=(x,z)=>z<-226&&x>-430?'Les Hauteurs':x<-425&&z<125?'Le Lac':z>226?'Les Vergers':'Le Faubourg', STEP={'Les Hauteurs':29,'Le Lac':33,'Les Vergers':27,'Le Faubourg':25};
const inLake=(x,z,m=0)=>((x-LAKE.x)/(LAKE.rx+m))**2+((z-LAKE.z)/(LAKE.rz+m))**2<1, localTo=(P,x,z)=>{const dx=x-P.x,dz=z-P.z,c=Math.cos(P.ry),s=Math.sin(P.ry);return [dx*c-dz*s,dx*s+dz*c];};
for(const pass of [0,1]) for(const e of edges.slice(OLDE)){ const chic=e.name===VILLAS; if(chic!==!pass)continue; const A=nodes[e.a]; // la rue des villas choisit ses terrains en premier
  for(const side of [1,-1]) for(let t=chic?25:23,step=chic?35:STEP[areaAt(A.x+e.dx*e.len/2,A.z+e.dz*e.len/2)];t<=e.len-(chic?24:21);t+=step){
    const nx=-e.dz*side,nz=e.dx*side,far=chic?20:17,x=A.x+e.dx*t+nx*far,z=A.z+e.dz*t+nz*far,[ux,uz]=localTo(UNI,x,z),[qx,qz]=localTo(RINK,x,z);
    if(lots.some(l=>!l.gone&&Math.hypot(l.x-x,l.z-z)<(chic||l.chic?25:20))||edges.some(o=>o!==e&&project(x,z,o).d<(chic?17:14.5))||inLake(x,z,14)||Math.abs(ux)<44&&uz>-32&&uz<40||Math.abs(qx)<40&&Math.abs(qz)<26||x>nodes[id(4,1)].x+66) continue;
    lots.push({x,z,e,t,nx,nz,far,chic,fresh:true,area:chic?'Rue OLI Paquet':areaAt(x,z),ry:Math.atan2(-nx,-nz),num:((e.base+Math.round(t))&~1)|(side>0?1:0),rx:A.x+e.dx*t,rz:A.z+e.dz*t,name:e.name}); } }
for(const L of LISTINGS.slice(OLD)){ const [i,j]=L.near,i0=Math.floor(i),j0=Math.floor(j),fi=i-i0,fj=j-j0,q=[place(i0,j0),place(i0+1,j0),place(i0,j0+1),place(i0+1,j0+1)],lp=k=>(q[0][k]*(1-fi)+q[1][k]*fi)*(1-fj)+(q[2][k]*(1-fi)+q[3][k]*fi)*fj,x=lp('x'),z=lp('z');
  const l=lots.filter(l=>!l.listing&&!l.gone&&!l.shop&&!!l.chic===(L.style==='villa')).reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b); if(!l.fresh)l.late=true; settle(l,L); }
{ dice=second; const LOOK={'Le Faubourg':['bungalow','bungalow','cottage','canadienne'],'Le Lac':['chalet','chalet','chalet','canadienne','cottage'],'Les Hauteurs':['moderne','moderne','cottage','chalet','canadienne'],'Les Vergers':['bungalow','bungalow','canadienne','cottage']};
  const tint=st=>({style:st,wall:pick(st==='plex'?[0x9c4a3c,0xb27657,0x8a5148,0xc7a27a]:st==='chalet'?[0xa56f3f,0x6f4a30,0x8a5a36]:st==='moderne'?[0xf1f2f4,0x3c424c,0xd8d3ca,0x5c6470]:st==='villa'?[0xf4f1ea,0xd8c49c,0xcf8f6d,0xe9dcc6,0x4a4d56]:[0xf0ece2,0xd8c3a5,0x8fa9c4,0xb9c4a6,0xd99a7c,0xe3cf8a,0xa8adba,0xc9736a]),roof:pick(st==='moderne'?[0x2b2f38,0xb07a48,0x44586a]:[0x4a4f5c,0x7a3b32,0x3f6f7f,0x55584f,0xb14a3c,0x37424e]),trim:st==='moderne'?0x2b2f38:st==='villa'?0xffffff:pick([0xffffff,0xfaf3e6,0xffffff,0xf0e2c8])});
  for(const l of lots) if(l.fresh) l.look=l.listing||tint(l.chic?'villa':pick(l.name==='rue Principale Ouest'?['plex','cottage','canadienne','plex']:LOOK[l.area])); dice=first; }
/* Écoles, garderies et parcs: ils prennent la place de terrains sans annonce, au milieu d'un segment. x le long de la rue, +z vers la rue, chaussée à z=30. */
const site=([id,kind,name,k,side,hw,look,more])=>{ const e=edges[k],t=e.len/2,A=nodes[e.a],nx=-e.dz*side,nz=e.dx*side,rx=A.x+e.dx*t,rz=A.z+e.dz*t; return {id,kind,name,address:name,e,t,side,hw,look,small:kind==='garderie',x:rx+nx*30,z:rz+nz*30,ry:Math.atan2(-nx,-nz),gaps:kind==='ecole'?[-20,-8,20]:kind==='garderie'?[-1,13.2]:[0],stop:project(rx,rz,e),
  hello:{ecole:`Te voilà à l’${name}. La cour est derrière : débarque et va jouer dans les modules`,garderie:`Te voilà à la ${name}. Débarque et va voir la cour, elle a un trampoline`,parc:`Te voilà au ${name}. Débarque pour jouer dans les modules`}[kind],...more}; };
export const KIDS=[
  ['ecole1','ecole','École des Flocons',51,-1,30,{wall:0xc96f4a,a:0x0b4ea2,c:0xf1ede4,kit:{}}], ['ecole2','ecole','École du Verger',63,-1,30,{wall:0xe3cf8a,a:0xd92f27,c:0x3f7f6a,roof:'#3f7f6a',kit:{a:0x3f7f6a,b:0xe07a3f,p:0xd92f27,s:0x1fa3a8,s2:0xf2c84b}}],
  ['garderie1','garderie','Garderie Les P’tits Flocons',55,-1,21,{wall:0x8fc3e0,a:0x0b4ea2,roof:0x3f6f9f,kit:[0xd92f27,0x0b4ea2,0xf2c84b,0xe07a3f],top:'flocon'}], ['garderie2','garderie','Garderie La Tuque à pompon',65,-1,21,{wall:0xf2d27a,a:0x8c2459,roof:0xa3392f,kit:[0x1fa3a8,0x8c2459,0xf2c84b,0xd92f27],top:'tuque'}],
  ['parc1','parc','Parc des Bouleaux',42,-1,25.5,{a:0xd92f27,c:0x0b4ea2,kit:{}}], ['parc2','parc','Parc du Lac',53,-1,25.5,{a:0x0b4ea2,c:0x1fa3a8,kit:{},sp:'bateau'}], ['parc3','parc','Parc des Vergers',75,-1,25.5,{a:0x3f7f6a,c:0xe07a3f,kit:{a:0x3f7f6a,b:0xd92f27,p:0x0b4ea2,s:0xe07a3f,s2:0xf2c84b},sp:'haut'}]
].map(site);
export const FARM=site(['ferme','ferme','Ferme des Flocons',74,1,44,{},{z0:-62,hello:'Te voilà à la Ferme des Flocons. Débarque et va flatter les animaux : E devant une vache, un cheval ou un mouton'}]), PETSHOP=site(['animalerie','animalerie','Animalerie Pattes et plumes',1,-1,13,{},{z0:-10,hello:'Te voilà à l’animalerie. Appuie sur E pour entrer et repartir avec un chat, un chien ou un oiseau'}]);
// services et commerces: poste de police, hôpital, centre d'achat et boutiques de jouets un peu partout
const TOYLOOK=[{wall:0xf2c84b,a:0x1f8f8a,trim:0xffffff,sign:'#d92f27',in:0xfdf0c8},{wall:0x7fc4dd,a:0xd92f27,trim:0xffffff,sign:'#14264a',in:0xe3f2f8,fem:1,skin:0xe8b796,hair:0xc9a24a},{wall:0xe88fb0,a:0x7a4fc0,trim:0xffffff,sign:'#5b2f9f',in:0xfce6ee,shirt:0xf7f4ec,skin:0x8d5a3c},{wall:0x8fcf8a,a:0xf0802c,trim:0xffffff,sign:'#0b4ea2',in:0xe9f6e2,fem:1,skin:0xc98f6b,hair:0x17110e},{wall:0xf0a060,a:0x0b4ea2,trim:0xffffff,sign:'#8c2459',in:0xfdeedd,skin:0xe3b190,hair:0x8a8a8a}];
export const SERVICES=[['police','police','Poste de police de Saint-Flocon',4,1,14,{a:0x0b4ea2,trim:0xf1ede4,sign:'#0b4ea2'},{z0:-11,hello:'Te voilà au poste de police. Appuie sur E pour entrer'}],['hopital','hopital','Hôpital de Saint-Flocon',9,1,19,{a:0x2f8f8a,trim:0xffffff,sign:'#0b4ea2'},{z0:-15,hello:'Te voilà à l’hôpital. Appuie sur E pour entrer'}],['centre','centre','Carrefour Saint-Flocon',52,-1,26,{a:0x8c2459,trim:0xffffff,sign:'#8c2459'},{z0:-22,hello:'Te voilà au centre d’achat. Appuie sur E pour entrer'}],
  ...[['Jouets La Bobinette',29,-1],['Jouets des Épinettes',12,-1],['Jouets des Bouleaux',45,-1],['Jouets Cardinal',66,1],['Jouets du Verger',71,1]].map(([n,k,side],i)=>['jouets'+(i+1),'jouets',n,k,side,9.5,TOYLOOK[i],{z0:-7,seed:11+i*7,sign:n,hello:`Te voilà chez ${n}. Appuie sur E pour entrer`}]),['cinema','cinema','Cinéma Le Flocon',17,-1,13,{a:0x8c2459,trim:0xf2e2c0,sign:'#d92f27'},{z0:-18,hello:'Te voilà au cinéma. Appuie sur E pour entrer voir un film'}],['armurerie','armurerie','Armurerie du Nord',14,1,11,{a:0x24523f,trim:0xe8d9b4,sign:'#24523f'},{z0:-14,hello:'Te voilà à l’armurerie. Débarque et appuie sur E pour entrer'}]].map(site);
// le panneau d'une maison change quand elle est vendue
export const signs={paint(){}};
export const SITES=[...KIDS,FARM,PETSHOP,...SERVICES];
/* Aéroport, à l'ouest du village: son chemin et ses deux carrefours s'ajoutent au réseau une fois le village construit, pour ne déranger aucun tirage. */
const AP=AIRPORTS[0], W0=nodes[key[[-4,2]]], AR=(()=>{ const x=AP.x+288,z=AP.z,len=Math.hypot(x-W0.x,z-W0.z); return {a:key[[-4,2]],b:-1,name:'chemin de l’Aéroport',base:100,quiet:1,len,dx:(x-W0.x)/len,dz:(z-W0.z)/len,x,z}; })();
export const AIR={id:'aeroport',kind:'aeroport',name:AP.name,address:AP.name,x:AP.x+236,z:AP.z,hello:'Te voilà à l’aéroport. Débarque, entre dans l’aérogare avec E et passe les douanes : les avions sont de l’autre côté'};
for(const P of SITES) for(const l of lots){ const [u,v]=localTo(P,l.x,l.z); if(Math.abs(u)<P.hw+8.5&&v>(P.z0??-31)-6&&v<26){ if(l.listing)console.warn('annonce déplacée',P.name,l.listing.id); else l.gone=true; } }
const inKids=(x,z,m=0)=>SITES.some(P=>{const [u,v]=localTo(P,x,z);return Math.abs(u)<P.hw+m&&v>(P.z0??-31)-m&&v<24;});
export const SPAS={...project(nodes[key[[1,-2]]].x,nodes[key[[1,-2]]].z+0,edges.find(e=>e.name===VILLAS)),address:'Rue OLI Paquet',street:VILLAS,id:'villas',hello:'Bienvenue sur la rue OLI Paquet : que des villas, toutes avec un spa. Débarque et va au bord d’un spa pour y entrer'}; SPAS.stop=project(SPAS.x,SPAS.z,SPAS.e);

/* ---------- maisons: house.js ---------- */
export { DIM }; bind(R);
/* Arbres: notés ici, puis plantés ensemble par nature.js. Le nombre de tirages (1 et 15) garde chaque chose à sa place. */
const TREES=[], sow=(b,x,z,h,k,q)=>{ const e=b.base.elements; TREES.push({x:e[0]*x+e[8]*z+e[12],y:e[13]-.05,z:e[2]*x+e[10]*z+e[14],s:h,k,r:q*41%6.28,t:.82+.3*(q*17%1),w:.9+.24*(q*29%1)}); };
const spruce=(b,x,z,s)=>{ const q=R(); sow(b,x,z,s*5.4*(.86+.3*(q*11%1)),Math.floor(q*3),q); };
const maple=(b,x,z,s)=>{ const q=R(); for(let i=0;i<14;i++)R(); q<.7?sow(b,x,z,s*6.1,3+Math.floor(q/.7*3),q):sow(b,x,z,s*6.4,6+Math.floor((q-.7)/.3*2),q); };
// pour un bâtiment dessiné dans son propre groupe
const inPos=(P,f)=>{ const h={base:new THREE.Matrix4().makeRotationY(P.ry).setPosition(P.x,0,P.z)}; return (m,x,z,s)=>f(h,x,z,s); };

/* Terrasse et spa d'une villa: bassin rond, eau éclairée, bulles, marches, chaises longues et guirlande. x = centre, k = côté de la maison */
const TUB=new THREE.CylinderGeometry(.5,.5,1,24).toNonIndexed();
let bathers=[];
function spa(b,x,z,k){ const m=b.main,WOODS=0x9a6b42; TUB.computeVertexNormals(); m.box(x,.2,z,6.2,.4,6.6,0xb08a62); for(let i=-9;i<=9;i++) m.box(x+i*.33,.405,z,.03,.02,6.6,0x7d5d3f); m.box(x,.12,z+3.45,2.6,.24,.5,0x9a7a55);
  m.add(TUB,x,.86,z-.7,3.5,.92,3.5,WOODS); for(let i=0;i<20;i++){const a=i/20*Math.PI*2; m.box(x+Math.sin(a)*1.76,.86,z-.7+Math.cos(a)*1.76,.07,.9,.05,0x7d5230,a);} m.add(TUB,x,1.34,z-.7,3.8,.1,3.8,0x3f454f); b.glow.add(TUB,x,1.40,z-.7,3.0,.03,3.0,0x5fe0e6); b.glow.add(TUB,x,1.415,z-.7,1.9,.03,1.9,0x8ff0f0);
  for(let i=0;i<16;i++){const a=i*2.4,q=.25+(i%5)*.24; m.add(G.ball,x+Math.sin(a)*q,1.43,z-.7+Math.cos(a)*q,.22,.09,.22,0xffffff);} for(let i=0;i<2;i++) m.box(x,.55+i*.3,z+1.5-i*.35,1.3,.3+i*.02,.36,0xb08a62);
  for(const u of [-1,1]){ m.box(x+u*1.7,.62,z+2.3,.72,.1,1.6,0xf4f1ea); m.box(x+u*1.7,.86,z+1.7,.72,.1,.75,0xf4f1ea,0,-.7); m.box(x+u*1.7,.68,z+2.35,.6,.06,1.3,u>0?0x1fa3a8:0xe8542f); }
  for(const [u,v] of [[-3,-3.2],[3,-3.2],[-3,3.2],[3,3.2]]) m.box(x+u,1.7,z+v,.12,2.7,.12,0x6d4a2e); for(const v of [-3.2,3.2]) for(let i=0;i<9;i++) b.glow.box(x-2.8+i*.7,2.95-Math.sin((i+.5)/9*Math.PI)*.22,z+v,.09,.12,.09,0xffd98a); for(let i=0;i<8;i++) m.box(x+k*3.02,1.3,z-3+i*.86,.07,1.8,.72,0x8f633c);
  const who=R(); for(const [a,tq,p] of [[2.1,0xd92f27,.5],[-1.9,0x0b4ea2,.28]]) if(who<p) bathers.push({b:b.main.base.clone(),x:x+Math.sin(a)*1.05,z:z-.7+Math.cos(a)*1.05,a:a+Math.PI,hat:tq}); }

const inFood=(x,z)=>{const dx=x-FOOD.x,dz=z-FOOD.z,c=Math.cos(FOOD.ry),s=Math.sin(FOOD.ry);return [dx*c-dz*s,dx*s+dz*c];};
// circulation d'une rue: 1 = rue principale, salée et bien dégagée
const busy=e=>/^rue Principale/.test(e.name)?1:/^(boulevard|rue du Quai|avenue)/.test(e.name)?.7:e.name===VILLAS?.55:.25;
const mid=e=>{const A=nodes[e.a];return [A.x+e.dx*e.len/2,A.z+e.dz*e.len/2,Math.atan2(e.dx,e.dz)];};
/* petites cabanes notées pendant le dessin: elles s'ouvrent aussi (portes.js) */
export const HUTS=[], SHEDS=[]; const hut=(x,z,ry)=>{HUTS.push({x,z,ry});return ry;};
export async function buildTown(scene,renderer){
  // rendre la main un instant: le navigateur libère ce qui ne sert plus
  const respire=()=>new Promise(ok=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();ok();};c.port2.postMessage(0);});
  const colliders=[], update=[];
  const b={main:new Builder(),side:new Builder(),glow:new Builder()}, at=(x,z,ry)=>{for(const k in b)b[k].at(x,0,z,ry);}, flatB=new Builder();
  const solid=c=>{colliders.push(c);return c;}, obb=(x,z,hw,hd,ry)=>solid({x,z,hw,hd,c:Math.cos(ry),s:Math.sin(ry)}), round=(x,z,r)=>solid({x,z,r});
  scene.fog=new THREE.Fog(HAZE.getHex(),150,620); scene.fog.color.copy(HAZE); scene.environment=skyEnv();
  const sky=makeSky(SUN); sky.userData.soft=1; scene.add(sky);
  const sun=new THREE.DirectionalLight(0xffffff,9); sun.color.setRGB(1,.90,.73); sun.castShadow=true; { const n=matchMedia('(pointer:coarse)').matches?2048:4096; sun.shadow.mapSize.set(n,n); } Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:1,far:260}); sun.shadow.bias=-.0005; sun.shadow.normalBias=.12; scene.add(sun,sun.target);

  { for(let i=0;i<4500;i++)R(); } // anciens tirages du motif de neige: la suite du village ne bouge pas
  // un motif de 30 m qui tombe juste entre le terrain plat et le relief de neige
  const plate=new THREE.PlaneGeometry(2700,2400).rotateX(-Math.PI/2).translate(-150,0,0); { const p=plate.attributes.position,u=plate.attributes.uv; for(let i=0;i<4;i++)u.setXY(i,p.getX(i)/30,-p.getZ(i)/30); }
  const snow=makeSnow(WORLD), ground=new THREE.Mesh(plate,snow.ground); ground.receiveShadow=true; ground.userData.soft=snow.mesh.userData.soft=1; scene.add(ground,snow.mesh);

  // rues
  const banks=[];
  for(const [k,e] of edges.entries()){ const A=nodes[e.a],x=A.x+e.dx*e.len/2,z=A.z+e.dz*e.len/2,ry=Math.atan2(e.dx,e.dz);
    flatB.at(x,0,z,ry); flatB.as(MAT.slush).box(0,.0,0,11,.06,e.len,0x8d8a86); flatB.as(MAT.road,0,busy(e)*255).box(0,.03,0,8.2,.08,e.len,0xffffff); flatB.as();
    if(k<OLDE&&busy(e)>=.7){ e.walk=7.3; flatB.as(MAT.concrete); for(const q of [1,-1]) flatB.box(q*7.3,.03,0,1.35,.11,e.len-17,0xa39f98); flatB.as(); } // trottoirs du vieux village
    // bancs de neige, ouverts devant chaque entrée
    if(k===OLDE) dice=second;
    for(const side of [1,-1]) for(let t=10;t<e.len-10;t+=2.4){ if(lots.some(l=>l.e===e&&(l.nx*-e.dz*side+l.nz*e.dx*side)>0&&Math.abs(l.t+l.sideOff_(e)-t)<3.1)) continue;
      const q=[rr(1.5,2.3),rr(.8,1.5),rr(-.2,.2)],u=t-UNI.t; if(e===UNI.e&&side<0&&(Math.abs(u)<3.6||Math.abs(u+17)<3)||e===AUTO.e&&side<0&&t-AUTO.t>-30&&t-AUTO.t<45||e===FOOD.e&&side<0&&Math.abs(Math.abs(t-FOOD.t)-18)<4.4||SITES.some(P=>P.e===e&&P.side===side&&P.gaps.some(g=>Math.abs(side*(P.t-t)-g)<4))) continue; banks.push([A.x+e.dx*t-e.dz*side*5.9,A.z+e.dz*t+e.dx*side*5.9,ry,q]); }
  }
  dice=first;
  flatB.at(); nodes.forEach(n=>{flatB.as(MAT.slush).add(TUB,n.x,.0,n.z,12.4,.06,12.4,0x8d8a86);flatB.as(MAT.asphalt).add(TUB,n.x,.035,n.z,10.4,.084,10.4,0x5d5e62);}); flatB.as();

  // terrains
  const extra=[], ads=[], STORES=['Boulangerie du Quai','Pharmacie du Village','Casse-croûte Chez Mado','Coiffure Flocon','Librairie des Pionniers','Boucherie Gagnon','Fleuriste La Tuque','Fromagerie du Moulin','Cordonnerie Roy','Clinique dentaire','Friperie Bobine','Bar Le Frimas','Pâtisserie Sucre blanc','Notaire Bélanger']; let stores=0;
  // un terrain cédé à la patinoire ou à l'université est calculé puis effacé: le reste du village garde le même tirage au sort
  const parts=[...Object.values(b),flatB],undo=()=>{const n=parts.map(q=>q.nv),k=colliders.length,v=PARKED.length,t=TREES.length;return()=>{TREES.length=t;parts.forEach((q,i)=>q.cut(n[i]));colliders.length=k;PARKED.length=v;};};
  // les pièces déjà posées partent en tuiles au fur et à mesure: la mémoire reste basse et la caméra ne dessine que ce qu'elle voit
  const vc=townMat(), siding=townMat({id:MAT.vinyl}), glowMat=veiled(new THREE.MeshBasicMaterial({vertexColors:true}),'lueur'), chunks=[];
  const lay=()=>{ chunks.push(...tiles(scene,b.main,vc),...tiles(scene,b.side,siding),...tiles(scene,b.glow,glowMat,{cast:false,receive:false}),...tiles(scene,flatB,snow.street,{cast:false})); vider(renderer,scene,true); };
  // entre deux objets: les pièces finies passent dans leurs tuiles, sommets partagés
  const pousse=()=>{ let n=0; for(const q of parts)if(q.nv>1.5e5){q.verse();n++;} return n; };
  const civic=[], DOOR={bungalow:[.6,-.84],cottage:[-2.2,-.84],canadienne:[0,-.84],plex:[-2.9,-.84],chalet:[3.2,-.84],moderne:[1,.84],villa:[-1.2,1.62]};
  const yard=(l,L,sp,dx,lx,m,key)=>{ const q=rng(key^0x5bd1),[w,d]=DIM[sp.style],f=d/2,D=DOOR[sp.style],k=-l.drive,shopy=/shop|commerce/.test(sp.style),wall=(x0,z0,x1,z1,t)=>{const [x,z]=lx((x0+x1)/2,(z0+z1)/2);obb(x,z,t,Math.hypot(x1-x0,z1-z0)/2,l.ry+Math.atan2(x1-x0,z1-z0));};
    if(D){ const [x,z]=lx(D[0]+D[1],f+.07); civic.push([l.num,x,1.62,z,l.ry]); } if(shopy)return; const clear=(x,z)=>{const [X,Z]=lx(x,z);return nearest(X,Z).d>10&&!inKids(X,Z,3)&&!inLake(X,Z,4)&&X<nodes[id(4,1)].x+72&&!lots.some(o=>o!==l&&!o.gone&&Math.hypot(o.x-X,o.z-Z)<12.5)&&Math.hypot(X-PARK.x,Z-PARK.z)>52&&!(Math.abs(localTo(UNI,X,Z)[0])<46&&Math.abs(localTo(UNI,X,Z)[1])<34)&&!(Math.abs(localTo(RINK,X,Z)[0])<30&&Math.abs(localTo(RINK,X,Z)[1])<20)&&!DEALER.has(...localTo(AUTO,X,Z))&&!IGA.has(...inFood(X,Z));};
    if(!l.chic&&q()<.3&&clear(k*9.9,-2)){ hedge(b,k*9.9,-3,k*9.9,8.4,1.3+q()*.9); wall(k*9.9,-3,k*9.9,8.4,.45); }
    const bx=l.chic?14:9.6,z0=-f+.4,z1=-f-(l.chic?12:9.5); if(q()<.34&&clear(bx,z1)&&clear(-bx,z1)&&clear(bx,-f-3)&&clear(-bx,-f-3)){ const col=[0x8a7c6c,0x9c8a72,0x6d6258,0xa39c92][Math.floor(q()*4)]; for(const [a,c,e,g] of [[-bx,z0,-bx,z1],[-bx,z1,bx,z1],[bx,z1,bx,z0]])for(const o of fence(b,a,c,e,g,1.65,col)) hold(obb(o.x,o.z,.1,o.hz,o.ry),o); }
    if(q()<.36&&clear(k*5.6,-f-7)){ const sa=q()<.5?0:Math.PI/2*k; shed(b,k*5.6,-f-6.6,sa,calmDown(sp.wall,.6,.85),sp.roof); const [x,z]=lx(k*5.6,-f-6.6); obb(x,z,1.6,1.6,l.ry); SHEDS.push({x,z,ry:l.ry+sa}); }
    if(!L&&!l.chic&&q()<.3){ const a=-1.7,c=4.9; shelter(b,dx,a,c); for(const s of [1,-1]) wall(dx+s*1.68,a,dx+s*1.68,c,.08); }
    if(q()<.2){ const s=l.chic?-1:-l.drive; for(const o of bins(b,(l.chic?6:dx)+s*2.35,9.4,q()*.4-.2,q()<.6?2:1)) hold(round(o.x,o.z,.36),o); } };
  const plant=(l,L,look)=>{ at(l.x,l.z,l.ry); let sp=L||look;
    if(!sp){ const st=l.shop?'shop':l.name==='rue Principale'?pick(['plex','plex','cottage','canadienne']):pick(['bungalow','bungalow','cottage','canadienne']);
      sp={style:st,wall:st==='plex'?pick([0x9c4a3c,0xb27657,0x8a5148,0xc7a27a]):pick([0xf0ece2,0xd8c3a5,0x8fa9c4,0xb9c4a6,0xd99a7c,0xe3cf8a,0xa8adba,0xc9736a]),roof:pick([0x4a4f5c,0x7a3b32,0x3f6f7f,0x55584f,0xb14a3c,0x37424e]),trim:pick([0xffffff,0xfaf3e6,0xffffff,0x44586a])}; }
    if(!L&&sp.style==='plex'&&/^rue Principale$/.test(l.name)) sp={...sp,style:'commerce'};
    l.style=sp.style; l.sp=sp; const key=(l.num*7919+Math.round(l.x*3)*31+Math.round(l.z*3))|0; house(b,sp,key); l.mast=sp.mast; const [w,d]=DIM[sp.style]; obb(l.x,l.z,w/2+.1,d/2+.8,l.ry);
    const m=b.main, lx=(x,z)=>[l.x+x*Math.cos(l.ry)+z*Math.sin(l.ry),l.z-x*Math.sin(l.ry)+z*Math.cos(l.ry)], tree=(f,x,z,s)=>{const q=inKids(...lx(x,z),1.5)&&undo();f(m,x,z,s);if(q)q();}; flatB.at(l.x,0,l.z,l.ry);
    const dx=l.chic?6:l.drive*(w/2+2.2), way=l.chic?[-1.2,12.6,.9,3.4]:[0,9,.7,(9-d/2+3.5)/2], alley=l.chic?[6,10.7,2.2,5.5]:[dx,5.6,1.8,7.5]; flatB.as(MAT.asphalt).box(alley[0],.02,alley[1],alley[2]*2,.07,alley[3]*2,0x66676c);
    flatB.as(MAT.concrete).box(way[0],.02,way[1],way[2]*2,.07,way[3]*2,0xa7a39c); flatB.as(); if(!l.gone) l.paths=[[...lx(alley[0],alley[1]),alley[2],alley[3]],[...lx(way[0],way[1]),way[2],way[3]]];
    if(l.chic){ spa(b,-12.2,1.4,1); obb(...lx(-12.2,1.4),3.1,3.4,l.ry); l.spa=lx(-12.2,.7); if(!L&&R()<.7) parked(m,6,rr(9.5,11.5),pick([0x1d222b,0xe9ecf2,0x8a1f1f,0x2b3a52])); for(const [x,z] of [[-8.6,9.6],[9.8,8.4]]) spruce(m,x,z,.62); for(let i=0;i<3;i++) (R()<.7?spruce:maple)(m,rr(-13,13),-d/2-rr(4,8),rr(1.3,2.1)); }
    else {
    if(!L&&!l.shop&&R()<.6) parked(m,dx,rr(1,5),pick([0x3b6ea5,0xe9ecf2,0x4b4f5a,0xa63c3c,0x7f8b6a]));
    if(R()<.75) { const x=-l.drive*(w/2+rr(1.3,2.4)),z=rr(-1,6),s=rr(.8,1.5); (R()<.6?spruce:maple)(m,x,z,s); const c=Math.cos(l.ry),q=Math.sin(l.ry); round(l.x+x*c+z*q,l.z-x*q+z*c,.5); }
    for(let i=0;i<2;i++) tree(R()<.7?spruce:maple,rr(-9,9),-d/2-rr(3,7),rr(1,1.9)); }
    if(R()<.16&&!l.chic) { const x=-l.drive*3.4; m.when(32).add(G.ball,x,.5,8,1.2,1.1,1.2,SNOW); m.add(G.ball,x,1.35,8,.85,.8,.85,SNOW); m.add(G.ball,x,1.95,8,.55,.55,.55,SNOW); m.add(G.cone,x,1.95,8.4,.1,.4,.1,0xf08a2c,0,Math.PI/2); m.box(x,1.62,8,.62,.13,.62,0xc0392f); m.add(G.cyl,x,2.35,8,.45,.4,.45,0x2f3340).when(); }
    if(!l.gone&&!(l.late&&!L)) yard(l,L,sp,dx,lx,m,key);
    if(L){ const f=l.chic?11.4:7.9,a=l.ry-.5*l.drive; ads.push([L,l.x-l.nx*f-l.nz*-l.drive*3.6,l.z-l.nz*f-l.nx*l.drive*3.6,a]); }
    if(!l.gone&&(l.shop||l.style==='commerce')){ const big=l.style==='commerce',o=DIM[l.style][1]/2+.2; l.store=big?STORES[stores++%STORES.length]:l.shop; extra.push([l.store,l.x-l.nx*o,sp.signY,l.z-l.nz*o,l.ry,big?8.4:7,.86,big?['#23364f','#5b2a22','#2f4638','#2b2d33'][stores%4]:'#7a2f2a']); }
  };
  for(const l of lots.slice(0,OLDL)){ const erase=(l.gone||l.late)&&undo(); plant(l,l.late?null:l.listing); if(erase){erase();l.style='';} if(l.late){dice=second;plant(l,l.listing);dice=first;} if(pousse())await respire(); }
  // poteaux, fils, arrêts et bornes-fontaines
  const free=(e,side,t)=>!lots.some(l=>l.e===e&&(l.nx*-e.dz*side+l.nz*e.dx*side)>0&&Math.abs(l.t+l.sideOff_(e)-t)<2.9)&&!SITES.some(P=>P.e===e&&P.side===side&&P.gaps.some(g=>Math.abs(side*(P.t-t)-g)<3.6))&&!(e===AUTO.e&&side<0&&t-AUTO.t>-33&&t-AUTO.t<48)&&!(e===FOOD.e&&side<0&&Math.abs(t-FOOD.t)<27)&&!(e===UNI.e&&side<0&&(Math.abs(t-UNI.t)<4.5||Math.abs(t-UNI.t+17)<4));
  // les poteaux vont du côté où il y a le moins de maisons à vendre: ils ne cachent pas les façades
  const sideOf=e=>-Math.sign(lots.reduce((n,l)=>n+(l.e===e&&l.listing&&!l.gone?Math.sign(l.nx*-e.dz+l.nz*e.dx):0),0)), line=poles(b,edges,nodes,{free,round,sideOf}); stops(scene,b,edges,nodes,{busy,round}); edges.forEach((e,k)=>{ if(k%2&&busy(e)<.7)return; const A=nodes[e.a],q=k%3?1:-1,t=e.len*.5+5; if(!free(e,q,t))return; const x=A.x+e.dx*t-e.dz*q*6.2,z=A.z+e.dz*t+e.dx*q*6.2; hold(round(x,z,.28),hydrant(b,x,z,Math.atan2(e.dx,e.dz))); });
  lay(); dice=second; for(const l of lots.slice(OLDL)){ const erase=l.gone&&undo(); plant(l,l.listing,l.look); if(erase)erase(); if(pousse())await respire(); if(b.main.total*3>4e6) lay(); } dice=first;
  { // un seul maillage et une seule image pour tous les panneaux à vendre
    const CW=384,CH=288,NC=10,rows=Math.ceil(ads.length/NC),ad=(g,L,i,mine)=>{ const x=i%NC*CW,y=Math.floor(i/NC)*CH; g.textAlign='center'; g.fillStyle=mine?'#1b7a46':'#d92f27';g.fillRect(x,y,CW,CH);g.fillStyle='#fff';g.fillRect(x,y+132,CW,156);g.font='900 78px Overpass,Arial';g.fillText(mine?'Vendu':'À vendre',x+192,y+96,352);g.fillStyle='#14264a';g.font='800 69px Overpass,Arial';g.fillText(mine?'Ta maison':money(L.price),x+192,y+207,352);g.font='600 32px Overpass,Arial';g.fillText(mine?'Bienvenue chez toi':'Visite libre, entrez',x+192,y+260,352); }, t=canvasTex(NC*CW,rows*CH,g=>ads.forEach(([L],i)=>ad(g,L,i))); const miens=new Set(); signs.paint=(id,mine)=>{ const i=ads.findIndex(([L])=>L.id===id),c=t.image; if(i<0)return; mine?miens.add(i):miens.delete(i); const g=c.getContext('2d'); if(c.width)ad(g,ads[i][0],i,mine); else{c.width=NC*CW;c.height=rows*CH;ads.forEach(([L],k)=>ad(g,L,k,miens.has(k)));} t.needsUpdate=true; };
    const p=[],n=[],u=[],ix=[],put=[]; ads.forEach(([,x,z,a],i)=>{ const sg=hold(obb(x,z,1.25,.1,a),thing('annonce',x,z,a,1.25,2.9,.08)); sg.quad=[null,i*8,8]; put.push(sg); b.main.tag(sg); const c=Math.cos(a),q=Math.sin(a),u0=(i%NC)/NC,v1=1-Math.floor(i/NC)/rows,m=.004; b.main.at(x,0,z,a); b.main.box(0,1.9,0,2.3,1.72,.09,0xffffff); b.main.box(-1.25,1.5,0,.14,3,.14,0xffffff); b.main.tag();
      for(const k of [1,-1]){ const o=p.length/3; for(const [h,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ const X=h*k*1.15,Z=k*.05; p.push(x+X*c+Z*q,1.9+v*.86,z-X*q+Z*c); n.push(q*k,0,c*k); u.push(u0+(h>0?1/NC-m/4:m/4),v1-(v>0?m:1/rows-m)); } ix.push(o,o+1,o+2,o,o+2,o+3); } });
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(ix); const faces=new THREE.Mesh(g,new THREE.MeshStandardMaterial({roughness:.6,map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.3})); scene.add(faces); for(const o of put)o.quad[0]=faces; }

  // parc, église et patinoire
  const ch={x:PARK.x-22,z:PARK.z-14,ry:.35}; at(ch.x,ch.z,ch.ry); obb(ch.x,ch.z,6.4,13,ch.ry);
  b.side.as(MAT.stone).box(0,4,-1,11,8,21,0x9b958b); roofX(b,21,11,8,5.4,.6,0x9aa3aa,0,-1,Math.PI/2,0x9b958b,{metal:true,cov:.62,raw:1}); b.side.box(0,7.5,10.5,5,15,5,0x9b958b).as(); b.main.as(MAT.concrete,.8).box(0,15.1,10.5,5.6,.4,5.6,0xc9c4ba).box(0,8.2,10.5,5.3,.25,5.3,0xc9c4ba).as(MAT.clap).box(0,17,10.5,3.4,3.6,3.4,0xe6e3db).as(MAT.seam,.3).add(G.cone4,0,24,10.5,5.6,11,5.6,0x9aa5ad).as(MAT.metal); for(const x of [-1,1]) for(const z of [-1,1]) b.main.box(x*2.45,7.5,10.5+z*2.45,.4,15,.4,0xb5afa4); for(const k of [1,-1]) for(let z=-10.5;z<9;z+=4) b.side.as(MAT.stone).box(k*5.7,3,z,.6,6,.9,0x8d877e); b.side.as(); b.main.as(); b.main.box(0,30.4,10.5,.14,2.2,.14,0xd9b45b); b.main.box(0,30.7,10.5,1.1,.14,.14,0xd9b45b);
  b.main.as(MAT.concrete,.3).box(0,.15,14.2,4.6,.3,2.6,0xaba69c).as(); for(const k of [-.62,.62]) door(b,k,.3,13,0x6a3a2a,0xd9d4ca); win(b,0,6.4,13,1.5,2.6,0xffffff); b.glow.add(G.cyl,0,11.6,13.05,1.9,.1,1.9,0xffe2ae,0,Math.PI/2); for(const k of [1,-1]) for(let z=-9;z<8;z+=4) win(b,k*5.5,4.3,z,1.2,3.4,0xffffff,undefined,k*Math.PI/2);
  const rk={x:PATIO.x,z:PATIO.z,ry:-.2}; at(rk.x,rk.z,rk.ry); flatB.at(rk.x,0,rk.z,rk.ry); flatB.box(0,.05,0,16,.1,30,0xbfe0f5); flatB.box(0,.06,0,16,.1,.25,0xd92f27); for(const z of [-6,6]) flatB.box(0,.06,z,16,.1,.25,0x0b4ea2); flatB.add(G.cyl,0,.056,0,5,.1,5,0xa4cdea);
  for(const k of [1,-1]){ b.main.box(k*8.1,.6,0,.18,1.2,30.4,0xffffff); b.main.box(k*8.1,.2,0,.22,.3,30.4,0xf2c84b); b.main.box(0,.6,k*15.1,16.3,1.2,.18,0xffffff); for(const z of [-13,13]){ b.main.box(k*8.6,3.5,z,.16,7,.16,0x4d5566); b.glow.box(k*8.2,7,z,.9,.3,.5,0xffe9c4);} }
  obb(rk.x,rk.z,8.3,15.3,rk.ry); at(0,0,0);
  // rivière, cabanes de pêche, forêt, montagnes
  const river=nodes[id(4,1)].x+88; flatB.at(); flatB.when(128).box(river+45,.03,0,110,.08,1500,0xc5dcf1).when(32); for(let i=0;i<50;i++) flatB.add(G.rock,river+rr(-5,95),.02,rr(-300,300),rr(6,26),.2,rr(4,14),0xe4eefb,R()*3); flatB.when();
  for(let i=0;i<14;i++){const x=river+rr(6,70),z=rr(-190,190),c=pick([0xd92f27,0x0b4ea2,0xf2c84b,0x3f7f6a,0xe07a3f]); at(x,z,hut(x,z,rr(-.6,.6))); b.main.when(32); b.glow.when(32); b.main.box(0,1.2,0,2.4,2.2,2.8,c); b.main.box(0,2.4,0,2.7,.25,3.1,SNOW); b.main.box(0,1.05,1.42,.9,1.7,.06,0xffffff); b.glow.box(1.22,1.5,0,.05,.6,.7,0xffc56e); b.main.add(G.cyl,.7,2.9,-.7,.2,1.2,.2,0x4d5566); obb(x,z,1.3,1.5,0).cold=true;} b.main.when(); b.glow.when(); at(0,0,0);
  const near0=(x,z)=>Math.min(...edges.slice(0,OLDE).map(e=>project(x,z,e).d)), old=lots.slice(0,OLDL), late=lots.slice(OLDL);
  for(let i=0,n=0;n<520&&i<6000;i++){ const x=rr(-430,river-6),z=rr(-330,330); if(near0(x,z)<14||old.some(l=>Math.hypot(l.x-x,l.z-z)<15)||Math.hypot(x-PARK.x,z-PARK.z)<37||Math.hypot(x-RINK.x,z-RINK.z)<31) continue; const inside=Math.abs(x)<250&&Math.abs(z)<170; if(inside&&R()<.72) continue; const dx=x-UNI.x,dz=z-UNI.z,c=Math.cos(UNI.ry),q=Math.sin(UNI.ry),ax=x-AUTO.x,az=z-AUTO.z,ac=Math.cos(AUTO.ry),as=Math.sin(AUTO.ry),erase=(CAMPUS.has(dx*c-dz*q,dx*q+dz*c)||DEALER.has(ax*ac-az*as,ax*as+az*ac)||IGA.has(...inFood(x,z))||nearest(x,z).d<12||inKids(x,z,3)||late.some(l=>Math.hypot(l.x-x,l.z-z)<(l.chic?20:15)))&&undo(); const s=rr(1.1,2.4); (R()<.8?spruce:maple)(b.main,x,z,s); round(x,z,.5); n++; if(erase)erase(); }
  for(let i=0;i<160;i++){ const x=river+rr(104,190),z=rr(-420,420),erase=Math.abs(z)<215&&undo(); spruce(b.main,x,z,rr(1.6,3)); if(erase)erase(); } // la montagne de ski prend cette place
  // lac gelé et ses cabanes, puis la forêt de l'agrandissement
  dice=second; flatB.at(); flatB.when(128).add(TUB,LAKE.x,.03,LAKE.z,LAKE.rx*2,.08,LAKE.rz*2,0xc5dcf1).when(32); for(let i=0;i<22;i++){const a=R()*6.3,q=Math.sqrt(R())*.8; flatB.add(G.rock,LAKE.x+Math.sin(a)*q*LAKE.rx,.05,LAKE.z+Math.cos(a)*q*LAKE.rz,rr(4,14),.12,rr(3,9),0xe4eefb,R()*3);} flatB.when();
  for(let i=0;i<8;i++){const a=i/8*6.28+.3,q=rr(.35,.7),x=LAKE.x+Math.sin(a)*q*LAKE.rx,z=LAKE.z+Math.cos(a)*q*LAKE.rz,c=pick([0xd92f27,0x0b4ea2,0xf2c84b,0x3f7f6a,0xe07a3f]); at(x,z,hut(x,z,rr(-.6,.6))); b.main.when(32); b.glow.when(32); b.main.box(0,1.2,0,2.4,2.2,2.8,c); b.main.box(0,2.4,0,2.7,.25,3.1,SNOW); b.main.box(0,1.05,1.42,.9,1.7,.06,0xffffff); b.glow.box(1.22,1.5,0,.05,.6,.7,0xffc56e); b.main.add(G.cyl,.7,2.9,-.7,.2,1.2,.2,0x4d5566); obb(x,z,1.3,1.5,0).cold=true;} b.main.when(); b.glow.when(); at(0,0,0);
  for(let i=0,n=0;n<950&&i<14000;i++){ const x=rr(-930,river-8),z=rr(-600,600); if(Math.abs(x)<430&&Math.abs(z)<240||inLake(x,z,7))continue; const far=x<WORLD.edge.x0||Math.abs(z)>470; if(!far&&R()<.6)continue; if(nearest(x,z).d<13||lots.some(l=>!l.gone&&Math.hypot(l.x-x,l.z-z)<(l.chic?20:15.5)))continue; const er=inKids(x,z,3)&&undo(); (R()<.8?spruce:maple)(b.main,x,z,rr(1.2,far?3:2.4)); round(x,z,.5); n++; if(er)er(); if(pousse())await respire(); if(b.main.total*3>4e6)lay(); }
  // montagnes boisées autour du village; on laisse libres la montagne de ski et la vallée de la rivière
  for(let i=0;i<54;i++)for(let k=0;k<4;k++)R(); mountains(scene,-215,0,socle);
  // écoles, garderies et parcs, avec leur propre tirage au sort
  dice=rng(515); const kids=buildKids(scene,b,flatB,KIDS,{win,door,roofX,spruce,maple,parked,obb,round});
  // ferme du rang du Verger et animalerie de la rue Principale
  dice=rng(616); const farm=buildFarm(scene,b,flatB,FARM,{win,door,roofX,obb,round}), pets=buildPetShop(scene,b,flatB,PETSHOP,{win,obb,round}); dice=rng(717); const serv=buildServices(scene,b,flatB,SERVICES,{win,obb,round});
  dice=first; lay();

  // chemin de l'aéroport: on enlève les arbres qui le bouchent
  const onWay=(x,z,m)=>{ const q=project(x,z,AR); return x<-752&&q.d<m; }; for(let i=TREES.length-1;i>=0;i--)if(onWay(TREES[i].x,TREES[i].z,16))TREES.splice(i,1); for(let i=colliders.length-1;i>=0;i--)if(colliders[i].r===.5&&onWay(colliders[i].x,colliders[i].z,16))colliders.splice(i,1);
  { const q=rng(77); for(let i=0,n=0;n<330&&i<4000;i++){ const x=AP.x-205+q()*560,z=-640+q()*1360,u=x-AP.x,v=z-AP.z; if(u>-52&&u<330&&Math.abs(v)<205||Math.abs(u)<70&&Math.abs(v)<620||u<90&&u>-60&&Math.abs(v)<470||project(x,z,AR).d<18)continue; TREES.push({x,y:-.05,z,s:5.4*(1.2+q()*1.9),k:q()<.82?Math.floor(q()*3):3+Math.floor(q()*3),r:q()*6.28,t:.82+.3*q(),w:1}); round(x,z,.5); n++; } }
  { const f=new Builder(),k=new Builder(),[x,z,ry]=mid(AR),q=rng(31); f.at(x,0,z,ry); f.as(MAT.slush).box(0,0,0,11,.06,AR.len,0x8d8a86).as(MAT.road,0,160).box(0,.03,0,8.2,.08,AR.len,0xffffff).as(); f.at(AR.x,0,AR.z).as(MAT.asphalt).add(TUB,0,.035,0,13,.084,13,0x5d5e62).as(); k.at(x,0,z,ry); for(const s of [1,-1])for(let t=-AR.len/2+18;t<AR.len/2-14;t+=5.2){ const a=1.9+q(),b=.35+q()*.5; if(!(Math.abs(x+Math.sin(ry)*t-ROUTE.x0)<15&&z+Math.cos(ry)*t-Math.sin(ry)*s*6.4<ROUTE.z0)&&!(s<0&&Math.abs(x+Math.sin(ry)*t-PEN.x)<8))k.as(MAT.snow).slab(s*6.4,0,t,a,b,6.4,0); } chunks.push(...tiles(scene,f,snow.street,{cast:false}),...tiles(scene,k,vc)); }
  // panneaux de rue et enseignes
  const boards={}, boardOf=(txt,w,h,bg)=>{ const key=[txt,w,h,bg].join(); if(boards[key])return boards[key]; const W0=w<3?512:1024,t=canvasTex(W0,Math.round(W0*h/w),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle='#fff';g.lineWidth=H*.05;g.strokeRect(H*.09,H*.09,W-H*.18,H*.82);g.fillStyle='#fff';g.font=`800 ${H*.5}px Overpass,Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,W/2,H*.54,W-H*.6);}); return boards[key]=new THREE.MeshStandardMaterial({roughness:.6,map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.25}); };
  const sign=(txt,x,y,z,ry,w,h,bg='#0b4ea2')=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.06),boardOf(txt,w,h,bg)); m.position.set(x,y,z); m.rotation.y=ry; scene.add(m); return m; };
  for(const s of extra) sign(...s); for(const s of [...kids.signs,...farm.signs,...pets.signs,...serv.signs]) sign(...s);
  const posts=new Builder(); const plates=[]; nodes.forEach((n,k)=>{ const i=k%COLS,j=Math.floor(k/COLS),x=n.x+7.6,z=n.z+7.6, here=edges.filter(e=>e.a===k||e.b===k), across=k<COLS*ROWS?ROWN[j]:here.find(e=>Math.abs(e.dx)>Math.abs(e.dz))?.name, down=k<COLS*ROWS?COLN[i]:here.find(e=>Math.abs(e.dx)<=Math.abs(e.dz))?.name;
    const o=hold(round(x,z,.25),thing('nom',x,z,0,.1,3.45,.1,[[-.06,0,-.06],[.06,0,.06],[.06,0,-.06],[-.06,0,.06],[0,3.45,0],[-1.4,3.25,0],[1.4,3.25,0],[0,2.7,-1.4],[0,2.7,1.4]])); o.plates=[]; posts.tag(o).box(x,1.7,z,.12,3.4,.12,0x8b93a3).tag(); if(across) o.plates.push(sign(across,x,3.25,z,0,2.9,.46)); if(down) o.plates.push(sign(down,x,2.7,z,Math.PI/2,2.9,.46)); plates.push(...o.plates); }); chunks.push(...tiles(scene,posts,vc));
  { const n=nodes[key[[-4,3]]]; sign(`Bienvenue à ${TOWN}`,n.x+15,2.6,n.z+10,.5,7,1.7); }
  for(const [k,d] of [[[0,-2],1],[[4,-2],-1]]){ const n=nodes[key[k]]; sign(VILLAS,n.x+d*13,2.9,n.z+9.4,d*.35,6,1.1,'#14264a'); }

  // patinoire de hockey du chemin des Épinettes; la cabane va du côté où il y a le plus de place
  const rink=buildRink(scene,RINK,{vc,sign,roofX,door,siding,parked,obb,round},-Math.sign(Math.cos(RINK.ry)*RINK.e.dx-Math.sin(RINK.ry)*RINK.e.dz)); update.push(rink.tick);
  vider(renderer,scene,true); await respire();
  // patinoire du parc, à côté de l'église: x dans la longueur de la glace
  const pond=buildPond(scene,PATIO,vc); update.push(pond.tick);
  // baigneurs des spas, accoudés au rebord
  { const v=new THREE.Vector3(),skins=[0xe8b796,0xc98f6b,0x8d5a3c,0xf0c9ab], soak=bathers.map((o,i)=>{ v.set(o.x,0,o.z).applyMatrix4(o.b); const q={px:v.x,pz:v.z,y:.12+v.y,sw:0,outfit:'bain',cap:'tuqueA',coat:0xffffff,trim:[0xd92f27,0x0b4ea2,0x1f7a68][i%3],hat:o.hat,skin:skins[(i*3)%4],scarf:false,arms:[[-.30,1.02,-.45,0],[-.30,1.02,-.45,0]],ph:i*2.1}; v.set(Math.sin(o.a),0,Math.cos(o.a)).transformDirection(o.b); q.a=Math.atan2(v.x,v.z); return q; }), crowd=people(scene,10); bathers=[]; update.push(t=>crowd.draw(soak.filter(o=>Math.hypot(o.px-folkEye.x,o.pz-folkEye.z)<60).map(o=>{o.look=Math.sin(t*.3+o.ph)*.5;return o;}))); }
  // université, rue des Érables
  const campus=buildCampus(scene,UNI,{vc,siding,sign,roofX,win,door,spruce:inPos(UNI,spruce),maple:inPos(UNI,maple),obb,round}); update.push(campus.tick);
  vider(renderer,scene,true); await respire();
  // concessionnaire, rue Principale
  const dealer=buildDealer(scene,AUTO,{vc,siding,sign,spruce:inPos(AUTO,spruce),obb,round}); update.push(dealer.tick);
  // garage, à côté du concessionnaire
  const garage=buildGarage(scene,SHOP,{vc,siding,sign,obb,round}); update.push(garage.tick);
  vider(renderer,scene,true); await respire();
  // épicerie, rue du Quai
  const iga=buildIga(scene,FOOD,{vc,siding,sign,parked,spruce:inPos(FOOD,spruce),obb,round});
  vider(renderer,scene,true); await respire();
  // mont Saint-Flocon, de l'autre côté de la rivière
  const ski=buildSki(scene,{vc,siding,sign,roofX,win,door,renderer}); update.push(ski.tick);
  vider(renderer,scene,true); await respire();

  const lights=line.list.map(p=>({x:p.lamp[0],y:p.lamp[1],z:p.lamp[2],c:[1,.80,.52],s:.85,r:15.5,k:.88,o:p.o})), kit={vc,glowMat,street:snow.street,snowGround:snow.ground,sign,obb,round,lights,boards}, airport=buildAirport(scene,AP,{...kit,parked:(x,z,h,c)=>PARKED.push({m:new THREE.Matrix4().makeRotationY(h).setPosition(x,.03,z),c})}); chunks.push(...airport.meshes); update.push(airport.tick);
  vider(renderer,scene,true); await respire();
  // une lampe à la porte de chaque maison, les projecteurs des patinoires, et une rangée le long du chemin de l'aéroport
  for(const l of lots){ if(l.gone)continue; const k=(l.d||10)/2+1.2; lights.push({x:l.x-l.nx*k,y:2.4,z:l.z-l.nz*k,c:[1,.72,.42],s:0,r:7.5,k:.52}); } for(const [P,r] of [[RINK,30],[PATIO,24]])if(P)for(const [a,q] of [[0,0],[.42,0],[-.42,0]])lights.push({x:P.x+a*r,y:7,z:P.z+q*r,c:[.92,.96,1],s:0,r,k:.62});
  { const n=Math.floor((AR.len-60)/38),q=new Builder(); for(let i=0;i<=n;i++){ const t=34+i*38,s=i%2?1:-1,x=W0.x+AR.dx*t-AR.dz*s*6.9,z=W0.z+AR.dz*t+AR.dx*s*6.9; if(x>-752||Math.abs(x-ROUTE.x0)<13&&z<ROUTE.z0)continue; q.at(x,0,z,Math.atan2(AR.dx,AR.dz)); q.as(MAT.metal).add(G.pipe,0,3.6,0,.15,7.2,.15,0x4d5662).box(-s*.9,7.15,0,1.9,.09,.12,0x4d5662); q.as(MAT.lamp,0,14).box(-s*1.6,7.08,0,.5,.03,.18,0xffedd0).as(); const c=round(x,z,.16); c.top=7.2; const u=-s*1.6,ry=Math.atan2(AR.dx,AR.dz); lights.push({x:x+Math.cos(ry)*u,y:7.0,z:z-Math.sin(ry)*u,c:[1,.80,.52],s:.9,r:18,k:.88}); } chunks.push(...tiles(scene,q,vc)); }
  sign('Aéroport',W0.x-10,2.9,W0.z-9,.9,5.2,1.1,'#14264a');
  snow.shoulder(...mid(AR),AR.len); snow.dirt(...mid(AR),4.6,AR.len/2,.6,3.2); snow.road(...mid(AR),AR.len+8,.55); snow.rect(-829,10,0,2.7,45,0); snow.rect(-814,-18,0,18,15,0); snow.rect(-805,-125,0,27,90,0); snow.rect(-829,251,0,8,8,0);
  // neige au sol: rues, bancs, entrées, puis tout ce qui est déjà déneigé
  for(const e of edges) { snow.shoulder(...mid(e),e.len); snow.dirt(...mid(e),4.6,e.len/2,.45+.5*busy(e),3.2); } for(const e of edges) snow.road(...mid(e),e.len-6,busy(e)); for(const n of nodes) snow.cross(n.x,n.z);
  for(const [x,z,ry,q] of banks) snow.bank(x,z,ry,q[0]/2,1.75,.12+q[1]*.5);
  for(const e of edges) if(e.walk){ const [x,z,ry]=mid(e); for(const q of [1,-1]) snow.rect(x+Math.cos(ry)*7.3*q,z-Math.sin(ry)*7.3*q,ry,.62,e.len/2-8.5,.02); }
  for(const l of lots) if(!l.gone&&DIM[l.style]){ const [w,d]=DIM[l.style]; snow.shade(l.x,l.z,l.ry,w/2,d/2,.95,2.4); } for(const t of TREES) if(t.k<3) snow.spot(t.x,t.z,t.s*.24,.75);
  for(const l of lots) if(!l.gone) for(const [x,z,hw,hd] of l.paths) snow.rect(x,z,l.ry,hw,hd,(l.num>>1)%3?.013:.05);
  snow.rect(rk.x,rk.z,rk.ry,8.6,15.6,0); snow.rect(ch.x,ch.z,ch.ry,6,17,0); snow.rect(RINK.x,RINK.z,RINK.ry,20.5,13,0); snow.rect(river+60,0,0,70,520,0); snow.ellipse(LAKE.x,LAKE.z,LAKE.rx,LAKE.rz); for(const P of SITES){const c=Math.cos(P.ry),s=Math.sin(P.ry),z0=(P.z0??-31)+1,m=(z0+22)/2;snow.rect(P.x+m*s,P.z+m*c,P.ry,P.hw,(22-z0)/2,.07);} for(const g of [kids,farm,pets,serv]){ for(const k of g.clear) snow.rect(...k); for(const k of g.mounds) snow.bank(...k); }
  scene.updateMatrixWorld(true); scene.traverse(o=>{ if(o.isMesh&&o.material===vc&&!o.castShadow&&o.receiveShadow) snow.paved(o); }); snow.done();

  // fumée des cheminées
  const sm=[],smMat=new THREE.SpriteMaterial({map:canvasTex(64,64,(g)=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);}),depthWrite:false,transparent:true});
  { const HOLE={cottage:[4.5,10,-2.6],canadienne:[5.3,8.9,0],chalet:[5.4,9.1,-1]}, out=lots.filter(l=>HOLE[l.style]&&!l.gone), pickd=[...out.filter(l=>!l.fresh).slice(0,34),...out.filter(l=>l.fresh&&(l.num>>1)%2)];
    pickd.forEach((l,k)=>{const c=Math.cos(l.ry),s=Math.sin(l.ry),[x,y,z]=HOLE[l.style]; puff(l.x+x*c+z*s,y,l.z-x*s+z*c,k*.13,1);}); lots.forEach((l,k)=>{ if(l.spa) for(const d of [-.6,.6]) puff(l.spa[0]+d,1.5,l.spa[1]-d*.6,k*.21+d*.3,.7); }); }
  function puff(x,y,z,o,k){ for(let i=0;i<4;i++){const p=new THREE.Sprite(smMat); p.visible=false; scene.add(p); sm.push({p,x,y,z,k,o:i/4+o});} }
  // point de vue: relief de neige autour, et rien de dessiné plus loin que le brouillard
  const more=[], eye={x:0,z:0}, focus=(x,z,far=640)=>{ snow.center(x,z); woods.far=far; woods.update(x,z); ski.woods.update(x,z); eye.x=x; eye.z=z; for(const w of more)w.update(x,z); for(const m of chunks){const c=m.geometry.boundingSphere; m.visible=Math.hypot(c.center.x-x,c.center.z-z)-c.radius<far;} for(const m of plates) if(m.parent===scene) m.visible=Math.hypot(m.position.x-x,m.position.z-z)<130; };
  update.push(t=>{for(const q of sm){ if(!(q.p.visible=Math.abs(q.x-eye.x)<170&&Math.abs(q.z-eye.z)<170))continue; const f=(t*.11+q.o)%1; q.p.position.set(q.x+f*f*5*q.k,q.y+f*6*q.k,q.z+f*1.5); const s=(.5+f*3)*(f>.75?(1-f)*4:1)*q.k; q.p.scale.set(s,s,1);}});
  numbers(scene,civic); { const drops=[]; for(const l of lots){ if(l.gone||!l.mast)continue; let q=null,m=34; for(const p of line.list){ if(p.e!==l.e)continue; const d=Math.hypot(p.x-l.x,p.z-l.z); if(d<m){m=d;q=p;} } if(q){ const c=Math.cos(l.ry),s=Math.sin(l.ry),[x,y,z]=l.mast; drops.push([[q.x,q.h-1.3,q.z],[l.x+x*c+z*s,y,l.z-x*s+z*c],q.o]); } } wires(scene,line,nodes,drops); }
  vider(renderer,scene,true); await respire();
  PARKED.push(...serv.park); { const e=edges.find(e=>e.name==='rue Principale'),A=nodes[e.a],P=SERVICES[0],L=PARKED.map(p=>({x:p.m.elements[12],z:p.m.elements[14]})); PARKED.push(...placer(nodes,edges,{cars:L,from:{x:A.x+e.dx*e.len,z:A.z+e.dz*e.len},main:'rue Principale',space:115,max:26,away:[[A.x+e.dx*(e.len-52),A.z+e.dz*(e.len-52),48],[P.x,P.z,20],[AUTO.x,AUTO.z,30],...LISTINGS.map(l=>[l.stop.x,l.stop.z,15])]}).map(autoDe)); } clearRoute(TREES,colliders); clearPark(TREES,colliders); clearYard(TREES,colliders); const cars=buildParked(scene,PARKED), woods=forest(scene,renderer,TREES); update.push(breeze);
  AR.b=nodes.length; nodes.push({x:AR.x,z:AR.z}); edges.push(AR); routeEdges(nodes,edges,AR); { const r=buildRoute(scene,renderer,kit); chunks.push(...r.meshes); more.push(r.woods); } AIR.stop=project(AR.x+14,AR.z,AR); AIR.e=AR; FEERIE.stop=project(FEERIE.x,FEERIE.z,AR); FEERIE.e=AR; PENIT.stop=project(PENIT.x,PENIT.z,AR); PENIT.e=AR; PENVENUE.P.stop=PENIT.stop;
  const dek=v=>{ for(const m of [rink.iceMat])m.color.setHex(v?0x3f9c8c:0xffffff); };
  return {dek,kit,lights,boards,airport,chunks,more,woods,colliders,update,sun,rink,campus,dealer,garage,iga,ski,sky,cars,snow,focus,pond,kids,farm};
}
// l'entrée de garage est à gauche ou à droite selon le terrain; décalage le long de la rue
for(const l of lots){ l.drive=l.chic||(l.num>>1)%2?1:-1; const [w]=DIM[l.late?'cottage':(l.look||l.listing)?.style||'cottage']; const ax=Math.cos(l.ry),az=-Math.sin(l.ry); l.sideOff_=e=>(l.chic?6:l.drive*(w/2+2.2))*(ax*e.dx+az*e.dz); }
// les autos stationnées sont notées ici, puis posées ensemble par parked.js
const PARKED=[]; function parked(m,x,z,c,place){ const q=new THREE.Matrix4().makeTranslation(x,.03,z).premultiply(m.base); if(place)q.premultiply(new THREE.Matrix4().makeRotationY(place.ry).setPosition(place.x,0,place.z)); PARKED.push({m:q,c}); }
