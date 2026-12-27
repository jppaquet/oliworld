import * as THREE from 'three';
import { Builder, G, rng, tiles, canvasTex, makeSky, SUN } from './build.js';
import { LISTINGS, OLD, money, TOWN } from './data.js';
import { makeSnow } from './snow.js';
import { buildRink, buildPond } from './rink.js';
import { buildCampus, CAMPUS } from './campus.js';
import { buildSki } from './ski.js';
import { buildDealer, DEALER } from './dealer.js';
import { buildGarage, GARAGE } from './garage.js';
import { buildParked } from './parked.js';
import { buildIga, IGA } from './iga.js';
import { buildKids } from './kids.js';

// deux tirages au sort: le premier dessine le vieux village et ne doit pas changer, le second dessine l'agrandissement
const first=rng(77), second=rng(2027); let dice=first; const R=()=>dice(), rr=(a,b)=>a+R()*(b-a), pick=a=>a[Math.floor(R()*a.length)];
const SNOW=0xf5f7ff, COLS=5, ROWS=4;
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
export const WORLD={x0:-830,x1:400,z0:-500,z1:500,edge:{x0:-795,x1:nodes[id(4,1)].x+150,z0:-468,z1:462}}, LAKE={...place(-3,1),rx:66,rz:54};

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
export const KIDS=[
  ['ecole1','ecole','École des Flocons',51,-1,30,{wall:0xc96f4a,a:0x0b4ea2,c:0xf1ede4,kit:{}}], ['ecole2','ecole','École du Verger',63,-1,30,{wall:0xe3cf8a,a:0xd92f27,c:0x3f7f6a,roof:'#3f7f6a',kit:{a:0x3f7f6a,b:0xe07a3f,p:0xd92f27,s:0x1fa3a8,s2:0xf2c84b}}],
  ['garderie1','garderie','Garderie Les P’tits Flocons',55,-1,21,{wall:0x8fc3e0,a:0x0b4ea2,roof:0x3f6f9f,kit:[0xd92f27,0x0b4ea2,0xf2c84b,0xe07a3f],top:'flocon'}], ['garderie2','garderie','Garderie La Tuque à pompon',65,-1,21,{wall:0xf2d27a,a:0x8c2459,roof:0xa3392f,kit:[0x1fa3a8,0x8c2459,0xf2c84b,0xd92f27],top:'tuque'}],
  ['parc1','parc','Parc des Bouleaux',42,-1,25.5,{a:0xd92f27,c:0x0b4ea2,kit:{}}], ['parc2','parc','Parc du Lac',53,-1,25.5,{a:0x0b4ea2,c:0x1fa3a8,kit:{},sp:'bateau'}], ['parc3','parc','Parc des Vergers',75,-1,25.5,{a:0x3f7f6a,c:0xe07a3f,kit:{a:0x3f7f6a,b:0xd92f27,p:0x0b4ea2,s:0xe07a3f,s2:0xf2c84b},sp:'haut'}]
].map(([id,kind,name,k,side,hw,look])=>{ const e=edges[k],t=e.len/2,A=nodes[e.a],nx=-e.dz*side,nz=e.dx*side,rx=A.x+e.dx*t,rz=A.z+e.dz*t; return {id,kind,name,address:name,e,t,side,hw,look,small:kind==='garderie',x:rx+nx*30,z:rz+nz*30,ry:Math.atan2(-nx,-nz),gaps:kind==='ecole'?[-20,-8,20]:kind==='garderie'?[-1,13.2]:[0],stop:project(rx,rz,e),
  hello:{ecole:`Te voilà à l’${name}. La cour est derrière : débarque et va jouer dans les modules`,garderie:`Te voilà à la ${name}. Débarque et va voir la cour, elle a un trampoline`,parc:`Te voilà au ${name}. Débarque pour jouer dans les modules`}[kind]}; });
for(const P of KIDS) for(const l of lots){ const [u,v]=localTo(P,l.x,l.z); if(Math.abs(u)<P.hw+8.5&&v>-37&&v<26){ if(l.listing)console.warn('annonce déplacée',P.name,l.listing.id); else l.gone=true; } }
const inKids=(x,z,m=0)=>KIDS.some(P=>{const [u,v]=localTo(P,x,z);return Math.abs(u)<P.hw+m&&v>-31-m&&v<24;});
export const SPAS={...project(nodes[key[[1,-2]]].x,nodes[key[[1,-2]]].z+0,edges.find(e=>e.name===VILLAS)),address:'Rue OLI Paquet',street:VILLAS,id:'villas',hello:'Bienvenue sur la rue OLI Paquet : que des villas, toutes avec un spa'}; SPAS.stop=project(SPAS.x,SPAS.z,SPAS.e);

/* ---------- maisons ---------- */
export const DIM={bungalow:[13,9,3.1],cottage:[9.6,9,5.8],canadienne:[12,8.6,3.3],plex:[9,10.5,6.6],shop:[11,9,4.2],chalet:[10,11,3.3],moderne:[13,9,6],villa:[16,10.5,6.4]};
function roofX(b,w,d,h,rh,ov,col,x=0,z=0,ry=0,wall){
  const save=b.main.base.clone(); const loc=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z);
  b.main.base.multiply(loc); const sb=b.side.base.clone(); b.side.base.multiply(loc);
  const s=rh/(d/2),L=Math.hypot(d/2+ov,rh+s*ov),a=Math.atan(s);
  b.side.add(G.prism,0,h,0,w-.02,rh,d,wall);
  for(const k of [1,-1]){
    b.main.box(0,h+rh-Math.sin(a)*L/2+.06,k*Math.cos(a)*L/2,w+ov*1.4,.16,L,col,0,k*a);
    const l=L*.7; b.main.box(0,h+rh-Math.sin(a)*l/2+.24,k*Math.cos(a)*l/2,w+ov*1.4-.15,.26,l,SNOW,0,k*a);
    for(let i=-Math.floor(w/1.2/2);i<=w/1.2/2;i++) b.main.box(i*1.2,h+rh-Math.sin(a)*L/2+.16,k*Math.cos(a)*L/2,.05,.1,L-.05,col,0,k*a);
  }
  b.main.add(G.cyl,0,h+rh+.3,0,.5,w+ov*1.4-.2,.5,SNOW,0,0,Math.PI/2);
  b.main.base.copy(save); b.side.base.copy(sb);
}
function win(b,x,y,z,w,h,trim,shut,ry=0){ // fenêtre posée sur une face (ry = orientation de la face)
  const c=Math.cos(ry),s=Math.sin(ry),q=(o,u,v,d,sx,sy,sz,col)=>o.box(x+u*c+d*s,y+v,z-u*s+d*c,sx,sy,sz,col,ry);
  q(b.main,0,0,.02,w+.28,h+.28,.1,trim);
  const lit=R()<.62; q(lit?b.glow:b.main,0,0,.06,w,h,.06,lit?pick([0xffc56e,0xffd592,0xffb760]):0x5a7398);
  q(b.main,0,0,.09,.07,h,.05,trim); q(b.main,0,h*.16,.09,w,.07,.05,trim);
  q(b.main,0,-h/2-.12,.12,w+.4,.1,.28,SNOW);
  if(shut!==undefined) for(const k of [1,-1]) q(b.main,k*(w/2+.38),0,.05,.42,h+.2,.08,shut);
}
function door(b,x,y,z,col,trim){ b.main.box(x,y+1.1,z+.03,1.35,2.35,.12,trim); b.main.box(x,y+1.05,z+.08,1.05,2.1,.1,col); b.glow.box(x,y+1.62,z+.13,.6,.5,.04,0xffd592); b.main.add(G.ball,x+.38,y+1,z+.17,.1,.1,.1,0xd9b45b); }
function porch(b,w,z,dp,y,trim,roofCol,H){
  b.main.box(0,y/2,z+dp/2,w,y,dp,0x8d8078);
  for(let i=0;i<3;i++) b.main.box(0,y*(2-i)/3-.02,z+dp+.18+i*.32,1.9,y/3,.34,0xa39a96);
  const n=Math.max(2,Math.round(w/3.2));
  for(let i=0;i<=n;i++){const x=-w/2+.15+(w-.3)*i/n; b.main.box(x,(H+y)/2,z+dp-.15,.16,H-y,.16,trim);}
  for(const k of [1,-1]){const l=w/2-1.1,cx=k*(1.1+l/2); b.main.box(cx,y+.9,z+dp-.15,l,.08,.1,trim); for(let u=-l/2+.15;u<l/2;u+=.28) b.main.box(cx+u,y+.45,z+dp-.15,.05,.9,.05,trim);}
  b.main.box(0,H+.12,z+dp/2,w+.5,.18,dp+.4,roofCol,0,.12); b.main.box(0,H+.29,z+dp/2-.15,w+.4,.2,dp-.05,SNOW,0,.12);
}
function house(b,sp){
  const [w,d,h]=DIM[sp.style],{wall,roof,trim}=sp,f=d/2,B=.5;
  b.main.box(0,B/2,0,w+.1,B,d+.1,0x9a98a0);
  b.side.box(0,h/2+B/2,0,w,h-B,d,wall);
  if(!/plex|shop|moderne|villa/.test(sp.style)) for(const x of [-1,1]) for(const z of [-1,1]) b.main.box(x*w/2,(h+B)/2,z*d/2,.22,h-B,.22,trim);
  for(const k of [1,-1]) for(const z of [-d/4,d/4]) for(let y=1.95;y<h-.6;y+=2.8) win(b,k*w/2,y,z,1.1,1.25,trim,undefined,k*Math.PI/2);
  for(const x of [-w/4,w/4]) for(let y=1.95;y<h-.6;y+=2.8) win(b,x,y,-f,1.4,1.25,trim,undefined,Math.PI);
  if(sp.style!=='shop') for(const k of [1,-1]) for(const z of [-d/4,d/4]){ b.main.box(k*(w/2+.06),.27,z,.06,.34,.96,trim); b[z>0?'glow':'main'].box(k*(w/2+.08),.27,z,.06,.24,.84,z>0?0xffc56e:0x5a7398); }
  if(sp.style==='bungalow'){
    roofX(b,w,d,h,2.1,.6,roof,0,0,0,wall); win(b,-3.6,1.9,f,3,1.5,trim); win(b,3.9,1.95,f,1.7,1.25,trim,roof); door(b,.6,B,f,roof,trim);
    b.main.box(.6,B/2,f+.8,2.4,B,1.6,0xa39a96); b.main.box(.6,B/4,f+1.8,1.9,B/2,.5,0xa39a96); b.main.box(.6,2.95,f+.8,2.8,.14,1.8,roof); b.main.box(.6,3.12,f+.8,2.7,.2,1.7,SNOW); for(const x of [-.6,1.8]) b.main.box(x,1.7,f+1.5,.13,2.4,.13,trim);
    b.main.box(w/2-2.5,h+1.9,-1.5,.9,1.8,.9,0x8a4a3e); b.main.box(w/2-2.5,h+2.9,-1.5,1.05,.25,1.05,SNOW);
  }
  if(sp.style==='cottage'){
    roofX(b,d,w,h,3.6,.55,roof,0,0,Math.PI/2,wall); door(b,-2.2,B,f,roof,trim); win(b,1.8,1.95,f,2.4,1.45,trim);
    win(b,-2.3,4.65,f,1.3,1.4,trim,roof); win(b,2.3,4.65,f,1.3,1.4,trim,roof); win(b,0,7,f,.9,1,trim);
    b.main.base.multiply(new THREE.Matrix4()); porch(b,w,f,2,B,trim,roof,2.95);
    b.main.box(w/2-.3,h+1.8,-2.6,.9,4,.9,0x8a4a3e); b.main.box(w/2-.3,h+3.9,-2.6,1.05,.25,1.05,SNOW);
  }
  if(sp.style==='canadienne'){
    roofX(b,w,d,h,4.3,.9,roof,0,0,0,wall); door(b,0,B,f,trim===0xffffff?roof:trim,0xffffff);
    for(const x of [-3.6,3.6]) win(b,x,1.95,f,1.7,1.4,0xffffff,trim===0xffffff?roof:trim); porch(b,w,f,2.1,B,0xffffff,roof,3);
    for(const x of [-3.2,0,3.2]){ b.side.box(x,h+1.75,f-1.7,1.7,1.7,2,wall); win(b,x,h+1.75,f-.7,.85,1.1,0xffffff); roofX(b,2.6,1.8,h+2.6,.95,.22,roof,x,f-1.75,Math.PI/2,wall); }
    for(const k of [1,-1]){ win(b,k*w/2,h+1.7,0,1,1.2,0xffffff,undefined,k*Math.PI/2); b.main.box(k*(w/2-.7),h+4.3,0,1,1.9,1,0x9a958f); b.main.box(k*(w/2-.7),h+5.3,0,1.15,.25,1.15,SNOW); }
  }
  if(sp.style==='plex'){
    b.main.box(0,h+.25,0,w+.25,.5,d+.25,trim); b.main.box(0,h+.55,0,w-.1,.2,d-.1,SNOW); b.main.box(0,h+.75,f,3,.9,.3,trim);
    door(b,-2.9,B,f,roof,trim); win(b,1.1,1.95,f,2.6,1.6,trim); door(b,2.9,3.55,f,roof,trim); win(b,-1.2,4.95,f,2.6,1.6,trim);
    b.main.box(0,3.45,f+.9,w,.16,1.8,0x40444e); b.main.box(0,3.58,f+1.55,w-.2,.1,.4,SNOW); b.main.box(-1,4.45,f+1.75,w-2,.06,.06,0x2f3340); for(let x=-w/2+.1;x<2.6;x+=.3) b.main.box(x,3.98,f+1.75,.04,.95,.04,0x2f3340);
    for(const x of [-w/2+.1,w/2-.1]) b.main.box(x,1.75,f+1.7,.12,3.5,.12,0x2f3340);
    for(let i=0;i<12;i++){const y=3.4-i*.28,z=f+1.95+i*.26; b.main.box(3.4,y,z,1.2,.07,.3,0x40444e); for(const k of [-.6,.6]) b.main.box(3.4+k,y+.45,z,.04,.9,.04,0x2f3340);}
    for(const k of [-.6,.6]) b.main.box(3.4+k,2.8,f+3.4,.06,.06,4.25,0x2f3340,0,Math.atan(.28/.26));
  }
  if(sp.style==='chalet'){ // bois rond, pignon vitré vers la rue, cheminée de pierre
    roofX(b,d,w,h,5.2,1,roof,0,0,Math.PI/2,wall); door(b,3.2,B,f,roof,trim); win(b,-1.6,1.95,f,3.4,1.7,trim); win(b,0,4.7,f,3.6,1.7,trim); win(b,0,6.5,f,1.5,.9,trim);
    for(const x of [-1,1]) for(const z of [-1,1]) for(let i=0;i<5;i++){ b.main.box(x*w/2,B+.35+i*.6,z*(d/2+.2),.26,.26,.5,wall); b.main.box(x*(w/2+.2),B+.65+i*.6,z*d/2,.5,.26,.26,wall); }
    b.main.box(0,B/2,f+1.3,w+.6,B,2.6,0x8a6a4c); for(let i=0;i<3;i++) b.main.box(3.2,B*(2-i)/3-.02,f+2.78+i*.32,1.9,B/3,.34,0x9a7a5a); for(const [x,l] of [[-1.6,6.4],[4.75,.8]]){ b.main.box(x,B+.9,f+2.5,l,.1,.12,wall); b.main.box(x,B+.45,f+2.5,l,.08,.08,wall); for(let u=-l/2;u<=l/2+.01;u+=1.6) b.main.box(x+u,B+.45,f+2.5,.12,.95,.12,wall); }
    b.main.box(w/2+.42,4.4,-1,.9,8.8,1.5,0x8f8a86); for(let i=0;i<9;i++) b.main.box(w/2+.44+(i%2)*.03,.7+i*.95,-1+(i%3-1)*.32,.92,.4,.62,i%2?0xa19b95:0x7b7672); b.main.box(w/2+.42,8.95,-1,1.1,.26,1.7,SNOW);
  }
  if(sp.style==='moderne'){ // deux volumes, toit plat, grandes vitres
    b.main.box(0,h+.12,0,w+.5,.34,d+.5,trim); b.main.box(0,h+.38,0,w+.2,.22,d+.2,SNOW); b.side.box(2.3,4.35,f+.75,8,2.95,1.7,roof); b.main.box(2.3,5.9,f+.8,8.3,.2,1.9,trim); b.main.box(2.3,6.08,f+.78,8.1,.18,1.7,SNOW); b.main.box(2.3,2.8,f+.8,8.3,.16,1.9,trim);
    win(b,2.3,4.4,f+1.6,6,1.7,trim); door(b,1,B,f,roof,trim); win(b,4.1,1.75,f,3.2,1.8,trim); b.main.box(1,B/2,f+.9,3,B,1.8,0xa39a96); b.main.box(1,B/4,f+2,2.4,B/2,.5,0xa39a96); b.main.box(6.1,1.4,f+1.45,.16,2.8,.16,trim);
    b.main.box(-4.1,1.5,f+.05,3.9,2.75,.12,trim); for(let i=0;i<4;i++) b.main.box(-4.1,.5+i*.64,f+.12,3.6,.58,.08,roof); win(b,-4.1,4.5,f,3,1.2,trim);
  }
  if(sp.style==='villa'){ // crépi clair, colonnes, balcon et garage double
    b.main.box(0,h+.15,0,w+1.4,.4,d+1.4,trim); b.main.box(0,h+.46,0,w+1.1,.26,d+1.1,SNOW); b.side.box(0,h+1.15,-1,w*.45,1.2,d*.5,wall); b.main.box(0,h+1.85,-1,w*.45+.8,.24,d*.5+.8,trim); b.main.box(0,h+2.05,-1,w*.45+.5,.2,d*.5+.5,SNOW);
    b.main.box(-1.2,3.42,f+1.5,10.4,.26,3,trim); b.main.box(-1.2,B/2,f+1.5,10.4,B,3,0xb5aca6); for(let i=0;i<3;i++) b.main.box(-1.2,B*(2-i)/3-.02,f+3.18+i*.34,4.2,B/3,.36,0xc2bab4);
    for(const x of [-6.1,-3.1,.7,3.7]){ b.main.add(G.cyl,x,(3.3+B)/2,f+2.7,.44,3.3-B,.44,0xffffff); b.main.box(x,3.2,f+2.7,.62,.2,.62,0xffffff); b.main.box(x,B+.1,f+2.7,.62,.2,.62,0xffffff); }
    b.main.box(-1.2,4.5,f+2.92,10.2,.08,.1,trim); for(let x=-6.2;x<=3.85;x+=.42) b.main.box(x,4.05,f+2.92,.07,.9,.07,trim); for(const k of [-6.35,3.95]) b.main.box(k,4.5,f+1.5,.1,.08,2.9,trim); b.main.box(-1.2,3.6,f+1.7,10,.1,2.3,SNOW);
    door(b,-1.2,B,f,roof,trim); b.glow.box(-2.2,1.6,f+.1,.36,1.9,.05,0xffd592); b.glow.box(-.2,1.6,f+.1,.36,1.9,.05,0xffd592); win(b,-4.6,1.9,f,2.8,1.9,trim); win(b,2,1.9,f,2.4,1.9,trim); win(b,-4.4,4.95,f,2.8,1.7,trim); win(b,-1.2,4.95,f,2.2,1.9,trim); win(b,2,4.95,f,2.8,1.7,trim);
    b.main.box(6,1.55,f+.06,3.7,2.85,.14,trim); for(let i=0;i<4;i++) b.main.box(6,.55+i*.66,f+.14,3.4,.6,.08,0xe9ecf2); b.glow.box(6,3.3,f+.2,.5,.16,.2,0xffe2ae); win(b,6,4.95,f,2.2,1.5,trim);
  }
  if(sp.style==='shop'){ b.main.box(0,h+.2,0,w+.3,.5,d+.3,trim); b.main.box(0,h+.5,0,w,.2,d,SNOW); door(b,0,.2,f,roof,trim); win(b,-3.2,1.75,f,3.6,2,trim); win(b,3.2,1.75,f,3.6,2,trim); b.main.box(0,2.95,f+.7,w-.4,.1,1.5,roof,0,.3); b.main.box(0,3.03,f+.65,w-.6,.08,1.2,SNOW,0,.3); }
}
const spruce=(b,x,z,s)=>{ b.add(G.cyl,x,s*.4,z,.35*s*.6,s*.9,.35*s*.6,0x5b4336); const c=pick([0x2f5b50,0x356457,0x284f49]); for(let i=0;i<4;i++){const y=s*(1+i*.85),w=s*(2.5-i*.55); b.add(G.cone,x,y,z,w,s*1.5,w,c,i); b.add(G.cone,x,y+s*.42,z,w*.62,s*.85,w*.62,SNOW,i+.3);} };
const maple=(b,x,z,s)=>{ const c=pick([0x6d5449,0x7a6257,0xd8d4d0]); b.add(G.cyl,x,s*1.2,z,.3*s*.7,s*2.4,.3*s*.7,c); for(let i=0;i<7;i++){const a=i*2.4,l=s*rr(1.4,2.3),t=.55+R()*.35,y=s*(1.6+i*.16); b.add(G.cyl,x+Math.sin(a)*Math.sin(t)*l/2,y+Math.cos(t)*l/2,z+Math.cos(a)*Math.sin(t)*l/2,.1*s,l,.1*s,c,a,t);} };

/* Terrasse et spa d'une villa: bassin rond, eau éclairée, bulles, marches, chaises longues et guirlande. x = centre, k = côté de la maison */
const TUB=new THREE.CylinderGeometry(.5,.5,1,24).toNonIndexed();
function spa(b,x,z,k){ const m=b.main,WOODS=0x9a6b42; TUB.computeVertexNormals(); m.box(x,.2,z,6.2,.4,6.6,0xb08a62); for(let i=-9;i<=9;i++) m.box(x+i*.33,.405,z,.03,.02,6.6,0x7d5d3f); m.box(x,.12,z+3.45,2.6,.24,.5,0x9a7a55);
  m.add(TUB,x,.86,z-.7,3.5,.92,3.5,WOODS); for(let i=0;i<20;i++){const a=i/20*Math.PI*2; m.box(x+Math.sin(a)*1.76,.86,z-.7+Math.cos(a)*1.76,.07,.9,.05,0x7d5230,a);} m.add(TUB,x,1.34,z-.7,3.8,.1,3.8,0x3f454f); b.glow.add(TUB,x,1.40,z-.7,3.0,.03,3.0,0x5fe0e6); b.glow.add(TUB,x,1.415,z-.7,1.9,.03,1.9,0x8ff0f0);
  for(let i=0;i<16;i++){const a=i*2.4,q=.25+(i%5)*.24; m.add(G.ball,x+Math.sin(a)*q,1.43,z-.7+Math.cos(a)*q,.22,.09,.22,0xffffff);} for(let i=0;i<2;i++) m.box(x,.55+i*.3,z+1.5-i*.35,1.3,.3+i*.02,.36,0xb08a62);
  for(const u of [-1,1]){ m.box(x+u*1.7,.62,z+2.3,.72,.1,1.6,0xf4f1ea); m.box(x+u*1.7,.86,z+1.7,.72,.1,.75,0xf4f1ea,0,-.7); m.box(x+u*1.7,.68,z+2.35,.6,.06,1.3,u>0?0x1fa3a8:0xe8542f); }
  for(const [u,v] of [[-3,-3.2],[3,-3.2],[-3,3.2],[3,3.2]]) m.box(x+u,1.7,z+v,.12,2.7,.12,0x6d4a2e); for(const v of [-3.2,3.2]) for(let i=0;i<9;i++) b.glow.box(x-2.8+i*.7,2.95-Math.sin((i+.5)/9*Math.PI)*.22,z+v,.09,.12,.09,0xffd98a); for(let i=0;i<8;i++) m.box(x+k*3.02,1.3,z-3+i*.86,.07,1.8,.72,0x8f633c);
  const who=R(); for(const [a,tq,p] of [[2.1,0xd92f27,.5],[-1.9,0x0b4ea2,.28]]) if(who<p){ const u=x+Math.sin(a)*1.1,v=z-.7+Math.cos(a)*1.1; m.add(G.ball,u,1.44,v,.52,.34,.36,0xe8b796); m.add(G.ball,u,1.78,v,.32,.36,.32,0xe8b796); m.add(G.ball,u,1.90,v,.36,.26,.36,tq); m.add(G.ball,u,2.06,v,.12,.12,.12,0xffffff); } }

const inFood=(x,z)=>{const dx=x-FOOD.x,dz=z-FOOD.z,c=Math.cos(FOOD.ry),s=Math.sin(FOOD.ry);return [dx*c-dz*s,dx*s+dz*c];};
const mid=e=>{const A=nodes[e.a];return [A.x+e.dx*e.len/2,A.z+e.dz*e.len/2,Math.atan2(e.dx,e.dz)];};
export function buildTown(scene){
  const colliders=[], update=[];
  const b={main:new Builder(),side:new Builder(),glow:new Builder()}, at=(x,z,ry)=>{for(const k in b)b[k].at(x,0,z,ry);}, flatB=new Builder();
  const obb=(x,z,hw,hd,ry)=>colliders.push({x,z,hw,hd,c:Math.cos(ry),s:Math.sin(ry)}), round=(x,z,r)=>colliders.push({x,z,r});
  scene.fog=new THREE.Fog(0xf0cdd0,150,620);
  const sky=makeSky(); sky.frustumCulled=false; sky.userData.soft=1; scene.add(sky);
  scene.add(new THREE.HemisphereLight(0xc3d2ff,0xe9c9d2,1.75));
  const sun=new THREE.DirectionalLight(0xffc48f,3.1); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:1,far:260}); sun.shadow.bias=-.0005; sun.shadow.normalBias=.12; scene.add(sun,sun.target);

  const groundMap=canvasTex(256,256,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);for(let i=0;i<900;i++){g.fillStyle=`rgba(150,165,215,${R()*.09})`;g.beginPath();g.ellipse(R()*w,R()*w,R()*16,R()*6,0,0,7);g.fill();}}); groundMap.wrapS=groundMap.wrapT=THREE.RepeatWrapping;
  // un motif de 30 m qui tombe juste entre le terrain plat et le relief de neige
  const plate=new THREE.PlaneGeometry(2700,2400).rotateX(-Math.PI/2).translate(-150,0,0); { const p=plate.attributes.position,u=plate.attributes.uv; for(let i=0;i<4;i++)u.setXY(i,p.getX(i)/30,-p.getZ(i)/30); }
  const snow=makeSnow(WORLD,groundMap), ground=new THREE.Mesh(plate,snow.ground); ground.receiveShadow=true; ground.userData.soft=snow.mesh.userData.soft=1; scene.add(ground,snow.mesh);

  // rues
  const banks=[];
  for(const [k,e] of edges.entries()){ const A=nodes[e.a],x=A.x+e.dx*e.len/2,z=A.z+e.dz*e.len/2,ry=Math.atan2(e.dx,e.dz);
    flatB.at(x,0,z,ry); flatB.box(0,.0,0,11,.06,e.len,0xd9def0); flatB.box(0,.03,0,8.2,.08,e.len,0x767b8a); for(const k of [-1.1,1.1]) flatB.box(k*1.6,.05,0,.9,.06,e.len,0x656a79);
    for(let s=-e.len/2+9;s<e.len/2-9;s+=6) flatB.box(0,.062,s,.16,.06,2.6,0xf2c84b);
    for(let t=16;t<e.len-10;t+=36){ const k=Math.round(t/36)%2?1:-1; b.main.at(A.x+e.dx*t,0,A.z+e.dz*t,ry); b.glow.at(A.x+e.dx*t,0,A.z+e.dz*t,ry);
      b.main.box(k*6.4,3.2,0,.14,6.4,.14,0x4d5566); b.main.box(k*5.7,6.35,0,1.5,.1,.1,0x4d5566); b.glow.box(k*5.1,6.25,0,.5,.12,.26,0xffe2ae); round(A.x+e.dx*t+e.dz*k*6.4,A.z+e.dz*t-e.dx*k*6.4,.25); }
    // bancs de neige, ouverts devant chaque entrée
    if(k===OLDE) dice=second;
    for(const side of [1,-1]) for(let t=10;t<e.len-10;t+=2.4){ if(lots.some(l=>l.e===e&&(l.nx*-e.dz*side+l.nz*e.dx*side)>0&&Math.abs(l.t+l.sideOff_(e)-t)<3.1)) continue;
      const q=[rr(1.5,2.3),rr(.8,1.5),rr(-.2,.2)],u=t-UNI.t; if(e===UNI.e&&side<0&&(Math.abs(u)<3.6||Math.abs(u+17)<3)||e===AUTO.e&&side<0&&t-AUTO.t>-30&&t-AUTO.t<45||e===FOOD.e&&side<0&&Math.abs(Math.abs(t-FOOD.t)-18)<4.4||KIDS.some(P=>P.e===e&&P.side===side&&P.gaps.some(g=>Math.abs(side*(P.t-t)-g)<4))) continue; banks.push([A.x+e.dx*t-e.dz*side*5.9,A.z+e.dz*t+e.dx*side*5.9,ry,q]); }
  }
  dice=first;
  flatB.at(); nodes.forEach(n=>{flatB.add(G.cyl,n.x,.0,n.z,12.4,.06,12.4,0xd9def0);flatB.add(G.cyl,n.x,.035,n.z,10,.08,10,0x767b8a);});

  // terrains
  const extra=[], ads=[];
  // un terrain cédé à la patinoire ou à l'université est calculé puis effacé: le reste du village garde le même tirage au sort
  const parts=[...Object.values(b),flatB],undo=()=>{const n=parts.map(q=>[q.p.length,q.n.length,q.c.length]),k=colliders.length,v=PARKED.length;return()=>{parts.forEach((q,i)=>{[q.p.length,q.n.length,q.c.length]=n[i];});colliders.length=k;PARKED.length=v;};};
  // les pièces déjà posées partent en tuiles au fur et à mesure: la mémoire reste basse et la caméra ne dessine que ce qu'elle voit
  const vc=new THREE.MeshLambertMaterial({vertexColors:true}), siding=new THREE.MeshLambertMaterial({vertexColors:true}), glowMat=new THREE.MeshBasicMaterial({vertexColors:true}), chunks=[];
  siding.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vWY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWY=position.y*4.6;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWY;').replace('#include <color_fragment>','#include <color_fragment>\nfloat sf=fract(vWY);diffuseColor.rgb*=1.-(.26*smoothstep(.8,1.,sf)-.05)*(1.-clamp(fwidth(vWY)*1.8,0.,1.));'); };
  const lay=()=>{ chunks.push(...tiles(scene,b.main,vc),...tiles(scene,b.side,siding),...tiles(scene,b.glow,glowMat,{cast:false,receive:false}),...tiles(scene,flatB,snow.street,{cast:false})); };
  const plant=(l,L,look)=>{ at(l.x,l.z,l.ry); let sp=L||look;
    if(!sp){ const st=l.shop?'shop':l.name==='rue Principale'?pick(['plex','plex','cottage','canadienne']):pick(['bungalow','bungalow','cottage','canadienne']);
      sp={style:st,wall:st==='plex'?pick([0x9c4a3c,0xb27657,0x8a5148,0xc7a27a]):pick([0xf0ece2,0xd8c3a5,0x8fa9c4,0xb9c4a6,0xd99a7c,0xe3cf8a,0xa8adba,0xc9736a]),roof:pick([0x4a4f5c,0x7a3b32,0x3f6f7f,0x55584f,0xb14a3c,0x37424e]),trim:pick([0xffffff,0xfaf3e6,0xffffff,0x44586a])}; }
    l.style=sp.style; house(b,sp); const [w,d]=DIM[sp.style]; obb(l.x,l.z,w/2+.1,d/2+.8,l.ry);
    const m=b.main, lx=(x,z)=>[l.x+x*Math.cos(l.ry)+z*Math.sin(l.ry),l.z-x*Math.sin(l.ry)+z*Math.cos(l.ry)], tree=(f,x,z,s)=>{const q=inKids(...lx(x,z),1.5)&&undo();f(m,x,z,s);if(q)q();}; flatB.at(l.x,0,l.z,l.ry);
    const dx=l.chic?6:l.drive*(w/2+2.2), way=l.chic?[-1.2,12.6,.9,3.4]:[0,9,.7,(9-d/2+3.5)/2], alley=l.chic?[6,10.7,2.2,5.5]:[dx,5.6,1.8,7.5]; flatB.box(alley[0],.02,alley[1],alley[2]*2,.07,alley[3]*2,0xc3c9da);
    flatB.box(way[0],.02,way[1],way[2]*2,.07,way[3]*2,0xd2d7e6); if(!l.gone) l.paths=[[...lx(alley[0],alley[1]),alley[2],alley[3]],[...lx(way[0],way[1]),way[2],way[3]]];
    if(l.chic){ spa(b,-12.2,1.4,1); obb(...lx(-12.2,1.4),3.1,3.4,l.ry); l.spa=lx(-12.2,.7); if(!L&&R()<.7) parked(m,6,rr(9.5,11.5),pick([0x1d222b,0xe9ecf2,0x8a1f1f,0x2b3a52])); for(const [x,z] of [[-8.6,9.6],[9.8,8.4]]) spruce(m,x,z,.62); for(let i=0;i<3;i++) (R()<.7?spruce:maple)(m,rr(-13,13),-d/2-rr(4,8),rr(1.3,2.1)); }
    else {
    if(!L&&!l.shop&&R()<.6) parked(m,dx,rr(1,5),pick([0x3b6ea5,0xe9ecf2,0x4b4f5a,0xa63c3c,0x7f8b6a]));
    if(R()<.75) { const x=-l.drive*(w/2+rr(1.3,2.4)),z=rr(-1,6),s=rr(.8,1.5); (R()<.6?spruce:maple)(m,x,z,s); const c=Math.cos(l.ry),q=Math.sin(l.ry); round(l.x+x*c+z*q,l.z-x*q+z*c,.5); }
    for(let i=0;i<2;i++) tree(R()<.7?spruce:maple,rr(-9,9),-d/2-rr(3,7),rr(1,1.9)); }
    if(R()<.16&&!l.chic) { const x=-l.drive*3.4; m.add(G.ball,x,.5,8,1.2,1.1,1.2,SNOW); m.add(G.ball,x,1.35,8,.85,.8,.85,SNOW); m.add(G.ball,x,1.95,8,.55,.55,.55,SNOW); m.add(G.cone,x,1.95,8.4,.1,.4,.1,0xf08a2c,0,Math.PI/2); m.box(x,1.62,8,.62,.13,.62,0xc0392f); m.add(G.cyl,x,2.35,8,.45,.4,.45,0x2f3340); }
    if(L){ const f=l.chic?12:8.6,a=l.ry-.5*l.drive; ads.push([L,l.x-l.nx*f-l.nz*-l.drive*3.6,l.z-l.nz*f-l.nx*l.drive*3.6,a]); }
    if(l.shop&&!l.gone) extra.push([l.shop,l.x-l.nx*4.72,3.55,l.z-l.nz*4.72,l.ry,7,.95]);
  };
  for(const l of lots.slice(0,OLDL)){ const erase=(l.gone||l.late)&&undo(); plant(l,l.late?null:l.listing); if(erase){erase();l.style='';} if(l.late){dice=second;plant(l,l.listing);dice=first;} }
  lay(); dice=second; for(const l of lots.slice(OLDL)){ const erase=l.gone&&undo(); plant(l,l.listing,l.look); if(erase)erase(); if(b.main.p.length>4e6) lay(); } dice=first;
  { // un seul maillage et une seule image pour tous les panneaux à vendre
    const CW=384,CH=288,NC=10,rows=Math.ceil(ads.length/NC),t=canvasTex(NC*CW,rows*CH,g=>{ g.textAlign='center'; ads.forEach(([L],i)=>{ const x=i%NC*CW,y=Math.floor(i/NC)*CH; g.fillStyle='#d92f27';g.fillRect(x,y,CW,CH);g.fillStyle='#fff';g.fillRect(x,y+132,CW,156);g.font='900 78px Overpass,Arial';g.fillText('À vendre',x+192,y+96,352);g.fillStyle='#14264a';g.font='800 69px Overpass,Arial';g.fillText(money(L.price),x+192,y+207,352);g.font='600 32px Overpass,Arial';g.fillText('Visite libre, entrez',x+192,y+260,352); }); });
    const p=[],n=[],u=[],ix=[]; ads.forEach(([,x,z,a],i)=>{ const c=Math.cos(a),q=Math.sin(a),u0=(i%NC)/NC,v1=1-Math.floor(i/NC)/rows,m=.004; b.main.at(x,0,z,a); b.main.box(0,1.9,0,2.3,1.72,.09,0xffffff); b.main.box(-1.25,1.5,0,.14,3,.14,0xffffff);
      for(const k of [1,-1]){ const o=p.length/3; for(const [h,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ const X=h*k*1.15,Z=k*.05; p.push(x+X*c+Z*q,1.9+v*.86,z-X*q+Z*c); n.push(q*k,0,c*k); u.push(u0+(h>0?1/NC-m/4:m/4),v1-(v>0?m:1/rows-m)); } ix.push(o,o+1,o+2,o,o+2,o+3); } });
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(ix); scene.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.3}))); }

  // parc, église et patinoire
  const ch={x:PARK.x-22,z:PARK.z-14,ry:.35}; at(ch.x,ch.z,ch.ry); obb(ch.x,ch.z,6.4,13,ch.ry);
  b.side.box(0,4,-1,11,8,21,0xe9e4dc); roofX(b,21,11,8,5.4,.6,0x8fa0ae,0,-1,Math.PI/2,0xe9e4dc); b.main.box(0,7.5,10.5,5,15,5,0xe9e4dc); b.main.box(0,15.1,10.5,5.6,.4,5.6,0xffffff); b.main.box(0,17,10.5,3.4,3.6,3.4,0xe9e4dc); b.main.add(G.cone4,0,24,10.5,5.6,11,5.6,0xaebbc7); b.main.box(0,30.4,10.5,.14,2.2,.14,0xd9b45b); b.main.box(0,30.7,10.5,1.1,.14,.14,0xd9b45b);
  door(b,0,.2,13,0x8a3f35,0xffffff); win(b,0,6.4,13,1.5,2.6,0xffffff); b.glow.add(G.cyl,0,11.6,13.05,1.9,.1,1.9,0xffe2ae,0,Math.PI/2); for(const k of [1,-1]) for(let z=-9;z<8;z+=4) win(b,k*5.5,4.3,z,1.2,3.4,0xffffff,undefined,k*Math.PI/2);
  const rk={x:PATIO.x,z:PATIO.z,ry:-.2}; at(rk.x,rk.z,rk.ry); flatB.at(rk.x,0,rk.z,rk.ry); flatB.box(0,.05,0,16,.1,30,0xbfe0f5); flatB.box(0,.06,0,16,.1,.25,0xd92f27); for(const z of [-6,6]) flatB.box(0,.06,z,16,.1,.25,0x0b4ea2); flatB.add(G.cyl,0,.056,0,5,.1,5,0xa4cdea);
  for(const k of [1,-1]){ b.main.box(k*8.1,.6,0,.18,1.2,30.4,0xffffff); b.main.box(k*8.1,.2,0,.22,.3,30.4,0xf2c84b); b.main.box(0,.6,k*15.1,16.3,1.2,.18,0xffffff); for(const z of [-13,13]){ b.main.box(k*8.6,3.5,z,.16,7,.16,0x4d5566); b.glow.box(k*8.2,7,z,.9,.3,.5,0xffe9c4);} }
  obb(rk.x,rk.z,8.3,15.3,rk.ry); at(0,0,0);
  // rivière, cabanes de pêche, forêt, montagnes
  const river=nodes[id(4,1)].x+88; flatB.at(); flatB.box(river+45,.03,0,110,.08,1500,0xc5dcf1); for(let i=0;i<50;i++) flatB.add(G.rock,river+rr(-5,95),.02,rr(-300,300),rr(6,26),.2,rr(4,14),0xe4eefb,R()*3);
  for(let i=0;i<14;i++){const x=river+rr(6,70),z=rr(-190,190),c=pick([0xd92f27,0x0b4ea2,0xf2c84b,0x3f7f6a,0xe07a3f]); at(x,z,rr(-.6,.6)); b.main.box(0,1.2,0,2.4,2.2,2.8,c); b.main.box(0,2.4,0,2.7,.25,3.1,SNOW); b.main.box(0,1.05,1.42,.9,1.7,.06,0xffffff); b.glow.box(1.22,1.5,0,.05,.6,.7,0xffc56e); b.main.add(G.cyl,.7,2.9,-.7,.2,1.2,.2,0x4d5566); obb(x,z,1.3,1.5,0);} at(0,0,0);
  const near0=(x,z)=>Math.min(...edges.slice(0,OLDE).map(e=>project(x,z,e).d)), old=lots.slice(0,OLDL), late=lots.slice(OLDL);
  for(let i=0,n=0;n<520&&i<6000;i++){ const x=rr(-430,river-6),z=rr(-330,330); if(near0(x,z)<14||old.some(l=>Math.hypot(l.x-x,l.z-z)<15)||Math.hypot(x-PARK.x,z-PARK.z)<37||Math.hypot(x-RINK.x,z-RINK.z)<31) continue; const inside=Math.abs(x)<250&&Math.abs(z)<170; if(inside&&R()<.72) continue; const dx=x-UNI.x,dz=z-UNI.z,c=Math.cos(UNI.ry),q=Math.sin(UNI.ry),ax=x-AUTO.x,az=z-AUTO.z,ac=Math.cos(AUTO.ry),as=Math.sin(AUTO.ry),erase=(CAMPUS.has(dx*c-dz*q,dx*q+dz*c)||DEALER.has(ax*ac-az*as,ax*as+az*ac)||IGA.has(...inFood(x,z))||nearest(x,z).d<12||inKids(x,z,3)||late.some(l=>Math.hypot(l.x-x,l.z-z)<(l.chic?20:15)))&&undo(); const s=rr(1.1,2.4); (R()<.8?spruce:maple)(b.main,x,z,s); round(x,z,.5); n++; if(erase)erase(); }
  for(let i=0;i<160;i++){ const x=river+rr(104,190),z=rr(-420,420),erase=Math.abs(z)<215&&undo(); spruce(b.main,x,z,rr(1.6,3)); if(erase)erase(); } // la montagne de ski prend cette place
  // lac gelé et ses cabanes, puis la forêt de l'agrandissement
  dice=second; flatB.at(); flatB.add(TUB,LAKE.x,.03,LAKE.z,LAKE.rx*2,.08,LAKE.rz*2,0xc5dcf1); for(let i=0;i<22;i++){const a=R()*6.3,q=Math.sqrt(R())*.8; flatB.add(G.rock,LAKE.x+Math.sin(a)*q*LAKE.rx,.05,LAKE.z+Math.cos(a)*q*LAKE.rz,rr(4,14),.12,rr(3,9),0xe4eefb,R()*3);}
  for(let i=0;i<8;i++){const a=i/8*6.28+.3,q=rr(.35,.7),x=LAKE.x+Math.sin(a)*q*LAKE.rx,z=LAKE.z+Math.cos(a)*q*LAKE.rz,c=pick([0xd92f27,0x0b4ea2,0xf2c84b,0x3f7f6a,0xe07a3f]); at(x,z,rr(-.6,.6)); b.main.box(0,1.2,0,2.4,2.2,2.8,c); b.main.box(0,2.4,0,2.7,.25,3.1,SNOW); b.main.box(0,1.05,1.42,.9,1.7,.06,0xffffff); b.glow.box(1.22,1.5,0,.05,.6,.7,0xffc56e); b.main.add(G.cyl,.7,2.9,-.7,.2,1.2,.2,0x4d5566); obb(x,z,1.3,1.5,0);} at(0,0,0);
  for(let i=0,n=0;n<950&&i<14000;i++){ const x=rr(-930,river-8),z=rr(-600,600); if(Math.abs(x)<430&&Math.abs(z)<240||inLake(x,z,7))continue; const far=x<WORLD.edge.x0||Math.abs(z)>470; if(!far&&R()<.6)continue; if(nearest(x,z).d<13||lots.some(l=>!l.gone&&Math.hypot(l.x-x,l.z-z)<(l.chic?20:15.5)))continue; const er=inKids(x,z,3)&&undo(); (R()<.8?spruce:maple)(b.main,x,z,rr(1.2,far?3:2.4)); round(x,z,.5); n++; if(er)er(); if(b.main.p.length>4e6)lay(); }
  // montagnes: silhouettes déjà voilées par la distance, donc sans brouillard
  { const mt=new Builder(),haze=new THREE.Color(0xe6c6d6),veil=(c,k)=>new THREE.Color(c).lerp(haze,k).getHex(); for(let i=0;i<54;i++){const a=i/54*Math.PI*2,k=rr(.98,1.16),h=rr(70,190),w=rr(190,330),x=-215+Math.sin(a)*930*k,z=Math.cos(a)*800*k,col=pick([0x8e9ccb,0x9aa6d2,0x8593c4]); if(x>330&&Math.abs(z)<440) continue; mt.add(G.rock,x,0,z,w,h*1.5,w,veil(col,.42),i); mt.add(G.rock,x,h*.24,z,w*.78,h*1.18,w*.78,veil(0xf1edf8,.3),i);}
    const hills=mt.mesh(new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false}),false,false); hills.renderOrder=-5; hills.userData.soft=1; scene.add(hills); }
  // écoles, garderies et parcs, avec leur propre tirage au sort
  dice=rng(515); const kids=buildKids(scene,b,flatB,KIDS,{win,door,roofX,spruce,maple,parked,obb,round});
  dice=first; lay();

  // panneaux de rue et enseignes
  const boards={}, boardOf=(txt,w,h,bg)=>{ const key=[txt,w,h,bg].join(); if(boards[key])return boards[key]; const W0=w<3?512:1024,t=canvasTex(W0,Math.round(W0*h/w),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle='#fff';g.lineWidth=H*.05;g.strokeRect(H*.09,H*.09,W-H*.18,H*.82);g.fillStyle='#fff';g.font=`800 ${H*.5}px Overpass,Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,W/2,H*.54,W-H*.6);}); return boards[key]=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.25}); };
  const sign=(txt,x,y,z,ry,w,h,bg='#0b4ea2')=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.06),boardOf(txt,w,h,bg)); m.position.set(x,y,z); m.rotation.y=ry; scene.add(m); return m; };
  for(const [t,x,y,z,ry,w,h] of extra) sign(t,x,y,z,ry,w,h,'#7a2f2a'); for(const s of kids.signs) sign(...s);
  const posts=new Builder(); const plates=[]; nodes.forEach((n,k)=>{ const i=k%COLS,j=Math.floor(k/COLS),x=n.x+7.6,z=n.z+7.6, here=edges.filter(e=>e.a===k||e.b===k), across=k<COLS*ROWS?ROWN[j]:here.find(e=>Math.abs(e.dx)>Math.abs(e.dz))?.name, down=k<COLS*ROWS?COLN[i]:here.find(e=>Math.abs(e.dx)<=Math.abs(e.dz))?.name;
    posts.box(x,1.7,z,.12,3.4,.12,0x8b93a3); if(across) plates.push(sign(across,x,3.25,z,0,2.9,.46)); if(down) plates.push(sign(down,x,2.7,z,Math.PI/2,2.9,.46)); round(x,z,.25); }); chunks.push(...tiles(scene,posts,vc));
  { const n=nodes[key[[-4,3]]]; sign(`Bienvenue à ${TOWN}`,n.x+15,2.6,n.z+10,.5,7,1.7); }
  for(const [k,d] of [[[0,-2],1],[[4,-2],-1]]){ const n=nodes[key[k]]; sign(VILLAS,n.x+d*13,2.9,n.z+9.4,d*.35,6,1.1,'#14264a'); }

  // patinoire de hockey du chemin des Épinettes; la cabane va du côté où il y a le plus de place
  const rink=buildRink(scene,RINK,{vc,sign,roofX,door,siding,parked,obb,round},-Math.sign(Math.cos(RINK.ry)*RINK.e.dx-Math.sin(RINK.ry)*RINK.e.dz)); update.push(rink.tick);
  // patinoire du parc, à côté de l'église: x dans la longueur de la glace
  const pond=buildPond(scene,PATIO,vc); update.push(pond.tick);
  // université, rue des Érables
  const campus=buildCampus(scene,UNI,{vc,siding,sign,roofX,win,door,spruce,maple,obb,round}); update.push(campus.tick);
  // concessionnaire, rue Principale
  const dealer=buildDealer(scene,AUTO,{vc,siding,sign,spruce,obb,round}); update.push(dealer.tick);
  // garage, à côté du concessionnaire
  const garage=buildGarage(scene,SHOP,{vc,siding,sign,obb,round}); update.push(garage.tick);
  // épicerie, rue du Quai
  const iga=buildIga(scene,FOOD,{vc,siding,sign,parked,spruce,obb,round});
  // mont Saint-Flocon, de l'autre côté de la rivière
  const ski=buildSki(scene,{vc,siding,sign,roofX,win,door}); update.push(ski.tick);

  // neige au sol: rues, bancs, entrées, puis tout ce qui est déjà déneigé
  for(const e of edges) snow.shoulder(...mid(e),e.len); for(const e of edges) snow.road(...mid(e),e.len-6); for(const n of nodes) snow.cross(n.x,n.z);
  for(const [x,z,ry,q] of banks) snow.bank(x,z,ry,q[0]/2,1.75,.12+q[1]*.5);
  for(const l of lots) if(!l.gone) for(const [x,z,hw,hd] of l.paths) snow.rect(x,z,l.ry,hw,hd,(l.num>>1)%3?0:.055);
  snow.rect(rk.x,rk.z,rk.ry,8.6,15.6,0); snow.rect(ch.x,ch.z,ch.ry,6,17,0); snow.rect(RINK.x,RINK.z,RINK.ry,20.5,13,0); snow.rect(river+60,0,0,70,520,0); snow.ellipse(LAKE.x,LAKE.z,LAKE.rx,LAKE.rz); for(const P of KIDS){const c=Math.cos(P.ry),s=Math.sin(P.ry);snow.rect(P.x-4*s,P.z-4*c,P.ry,P.hw,26,.07);} for(const k of kids.clear) snow.rect(...k); for(const k of kids.mounds) snow.bank(...k);
  scene.updateMatrixWorld(true); scene.traverse(o=>{ if(o.isMesh&&o.material===vc&&!o.castShadow&&o.receiveShadow) snow.paved(o); }); snow.done();

  // fumée des cheminées
  const sm=[],smMat=new THREE.SpriteMaterial({map:canvasTex(64,64,(g)=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);}),depthWrite:false,transparent:true});
  { const HOLE={cottage:[4.5,10,-2.6],canadienne:[5.3,8.9,0],chalet:[5.4,9.1,-1]}, out=lots.filter(l=>HOLE[l.style]&&!l.gone), pickd=[...out.filter(l=>!l.fresh).slice(0,34),...out.filter(l=>l.fresh&&(l.num>>1)%2)];
    pickd.forEach((l,k)=>{const c=Math.cos(l.ry),s=Math.sin(l.ry),[x,y,z]=HOLE[l.style]; puff(l.x+x*c+z*s,y,l.z-x*s+z*c,k*.13,1);}); lots.forEach((l,k)=>{ if(l.spa) for(const d of [-.6,.6]) puff(l.spa[0]+d,1.5,l.spa[1]-d*.6,k*.21+d*.3,.7); }); }
  function puff(x,y,z,o,k){ for(let i=0;i<4;i++){const p=new THREE.Sprite(smMat); p.visible=false; scene.add(p); sm.push({p,x,y,z,k,o:i/4+o});} }
  // point de vue: relief de neige autour, et rien de dessiné plus loin que le brouillard
  const eye={x:0,z:0}, focus=(x,z,far=640)=>{ snow.center(x,z); eye.x=x; eye.z=z; for(const m of chunks){const c=m.geometry.boundingSphere; m.visible=Math.hypot(c.center.x-x,c.center.z-z)-c.radius<far;} for(const m of plates) m.visible=Math.hypot(m.position.x-x,m.position.z-z)<130; };
  update.push(t=>{for(const q of sm){ if(!(q.p.visible=Math.abs(q.x-eye.x)<170&&Math.abs(q.z-eye.z)<170))continue; const f=(t*.11+q.o)%1; q.p.position.set(q.x+f*f*5*q.k,q.y+f*6*q.k,q.z+f*1.5); const s=(.5+f*3)*(f>.75?(1-f)*4:1)*q.k; q.p.scale.set(s,s,1);}});
  const cars=buildParked(scene,PARKED);
  return {colliders,update,sun,rink,campus,dealer,garage,iga,ski,sky,cars,snow,focus,pond,kids};
}
// l'entrée de garage est à gauche ou à droite selon le terrain; décalage le long de la rue
for(const l of lots){ l.drive=l.chic||(l.num>>1)%2?1:-1; const [w]=DIM[l.late?'cottage':(l.look||l.listing)?.style||'cottage']; const ax=Math.cos(l.ry),az=-Math.sin(l.ry); l.sideOff_=e=>(l.chic?6:l.drive*(w/2+2.2))*(ax*e.dx+az*e.dz); }
// les autos stationnées sont notées ici, puis posées ensemble par parked.js
const PARKED=[]; function parked(m,x,z,c,place){ const q=new THREE.Matrix4().makeTranslation(x,.03,z).premultiply(m.base); if(place)q.premultiply(new THREE.Matrix4().makeRotationY(place.ry).setPosition(place.x,0,place.z)); PARKED.push({m:q,c}); }
