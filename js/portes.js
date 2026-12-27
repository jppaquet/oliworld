import { lots, project } from './town.js';
import { DIM } from './house.js';
import { PORT } from './relief.js';
/* Toutes les maisons du village s'ouvrent, pas seulement celles à vendre. Chaque maison habitée reçoit un plan et un décor
   tirés de son adresse: on retrouve toujours la même maison derrière la même porte. */
const WOOD=[0xa9713f,0xc89a63,0xb98553,0x9b6235,0x8d5a34,0xbb8b5b,0xb07a48], TYPE={bungalow:'Bungalow',cottage:'Maison à étages',canadienne:'Maison canadienne',plex:'Duplex',chalet:'Chalet',moderne:'Maison contemporaine',villa:'Villa avec spa'};
const grey=c=>{const r=c>>16&255,g=c>>8&255,b=c&255;return Math.max(r,g,b)-Math.min(r,g,b)<26;};
export function home(l,n,more={}){ const s=l.sp||{},k=n*7919%997,two=l.style!=='bungalow',ac=[s.wall,s.roof,s.trim].find(c=>c!==undefined&&!grey(c))??[0x3f6f66,0xb7553f,0x5f86a8,0x7f956c][k%4];
  return {id:`MA-${2000+n}`,libre:true,style:l.style,type:TYPE[l.style],wall:s.wall??0xf3efe6,roof:s.roof??0x4a4f5c,trim:s.trim??0xffffff,accent:ac,wood:WOOD[k%7],beds:two?2+k%3:2+k%2,baths:1+(k>>2)%2,stock:[],lotRef:l,address:`${l.num}, ${l.name}`,sector:l.area,stop:project(l.rx,l.rz,l.e),...more}; }
export function homesOf(){ return lots.map((l,n)=>!l.gone&&!l.listing&&TYPE[l.style]?home(l,n):null).filter(Boolean); }
// à pied: devant la porte ou le long des murs; en auto: arrêtée devant la maison
export function reaches(L,u,v,gait){ const [w,d]=DIM[L.lotRef.style]; return gait==='foot'?Math.abs(u)<w/2+1.5&&v>-d/2-1.7&&v<d/2+(L.lotRef.chic?6:4.8):gait==='stop'&&Math.abs(u)<w/2+3&&v>0&&v<(L.lotRef.chic?21:15.5); }

/* Les habitants: un prénom, une allure et quelques mots, toujours les mêmes à la même adresse. */
const HANDS=[[-.55,.10,-1.05,.2],[-.55,.10,-1.05,-.2]], ELLES=['Ginette','Manon','Fatou','Léa','Lucille','Amélie','Mei','Rosalie','Nadia','Florence','Huguette','Océane'], EUX=['Réjean','Samuel','Ali','Marcel','Jérôme','Yvon','Mathis','Denis','Tuan','Gilles','Étienne','Omar'];
const DITS=['« Entre, entre ! Mais enlève tes bottes, je viens de laver le plancher. »','« Tu tombes bien, le café est prêt. »','« Fais comme chez toi. Le sous-sol est par l’escalier. »','« As-tu vu la charrue passer ? Elle a encore rempli mon entrée. »','« Non, la maison n’est pas à vendre. Enfin… combien tu offres ? »','« Si tu cherches mes clés, moi aussi. »','« Il fait plus chaud ici que dehors, hein ? »','« Prends un biscuit avant de partir. »','« Mon pâté chinois sort du four dans dix minutes. »','« Les voisins ont un spa. Moi j’ai un bain. C’est correct aussi. »','« Attention au chat. Il n’existe pas, mais attention pareil. »','« On m’a volé ma tuque. La police cherche encore. »'];
export function host(n){ const k=n*31%1009,fem=k%2===0,p=(a,q)=>a[(k*q+(k>>3))%a.length];
  return {name:p(fem?ELLES:EUX,7),look:{outfit:'shirt',fem,coat:p([0xa3392f,0x2f5f94,0x3f7a5c,0xd9a03a,0x6a4a7a,0xe0d6c2,0x35506b,0xb7653a],3),pants:p([0x2c3a55,0x3a3f4b,0x5a4632,0x23262f],5),skin:p([0xe8b796,0xf0c9ab,0xd9a07c,0xc98f6b,0x8d5a3c],11),hairC:p([0x2a1a12,0x6a3a1e,0x8a8580,0xc9a15a,0x1a1614,0xa34a22],13),...(fem?{}:{beard:p([undefined,'barbe',undefined,'moustache'],17)}),arms:HANDS},says:[0,5,9].map(i=>DITS[(k+i)%DITS.length])}; }

/* Les commerces de la rue Principale: un lieu par enseigne. */
export function shopsOf(){ return lots.map((l,n)=>{ if(l.gone||!l.store)return null; const [,d]=DIM[l.style],L={lotRef:l}; return {id:'b'+n,P:{x:l.x,z:l.z,ry:l.ry,name:l.store,stop:project(l.rx,l.rz,l.e)},name:l.store,enter:`Entrer : ${l.store}`,near:(u,v,g)=>reaches(L,u,v,g),door:[0,d/2+1.7],cz:0,load:()=>import('./boutiques.js')}; }).filter(Boolean); }

/* Les grands lieux et les petites cabanes. near: (u,v,allure) dans le repère du bâtiment, +v vers sa façade. */
const PUB=()=>import('./publics.js'), at=(P,u,v)=>{const c=Math.cos(P.ry),s=Math.sin(P.ry);return {x:P.x+u*c+v*s,z:P.z-u*s+v*c};}, spot=(P,u,v,ry=0)=>({...at(P,u,v),ry:P.ry+ry});
const venue=(id,P,name,enter,from,plan,near,door,o={})=>({id,P:{...P,name,plan,stop:at(P,...door),...o.P},name,enter,from,near,door,cz:o.cz||0,load:o.load||PUB,...o.v});
const front=(u0,w,v0,v1,road)=>(u,v,g)=>g==='foot'?Math.abs(u-u0)<w&&v>v0&&v<v1:g==='stop'&&!!road&&Math.abs(u-u0)<road[0]&&v>v0&&v<road[1];
export const airVenues=(A,other,k)=>{ const T={x:A.x+209,z:A.z,ry:Math.PI/2},C={x:A.x+206,z:A.z+88,ry:Math.PI},H={x:A.x+156,z:A.z-172,ry:-Math.PI/2}; return [
  venue(k,T,A.name,'Entrer dans l’aérogare','de l’aérogare','aerogare',(u,v,g)=>v>0?(g==='foot'?v<21:g==='stop'&&v<34)&&v>13&&Math.abs(Math.abs(u)-20.65)<9:g==='foot'&&v<-13&&v>-21&&Math.abs(u)<11,[20.65,15.6],{P:{doors:[[20.65,15.6],[0,-15.6]],other},v:{side:(u,v)=>v<0?'piste':'ville'}}),
  venue(k+'tour',C,'Tour de contrôle','Monter dans la tour de contrôle','de la tour','tour',front(0,3.4,10,15.5),[0,12.4]), venue(k+'hangar',H,'Aéroclub','Entrer dans le hangar','du hangar','hangar',front(0,13,16.6,23),[0,19])]; };
export function publicsOf({PARK,UNI,KIDS,FARM,RINK,AUTO,AIR,huts,sheds,cabin,cities}){ const ch={x:PARK.x-22,z:PARK.z-14,ry:.35}, foot=(w,v0,v1)=>front(0,w,v0,v1), J={first:true}, skate={...spot(RINK,cabin.u,cabin.v,cabin.ry)};
  return [ venue('eglise',ch,'Église de Saint-Flocon','Entrer dans l’église','de l’église','eglise',front(0,3.6,12.6,19.5),[0,16.9]),
    venue('univ',UNI,'Université BOBINE','Entrer à l’université','de l’université','universite',front(0,8,11.4,19,[16,42]),[0,14.4],{cz:14}),
    ...KIDS.filter(P=>P.kind!=='parc').map((P,i)=>P.kind==='ecole'?venue('ecole'+i,P,P.name,'Entrer dans l’école','de l’école','ecole',front(-8,5.4,12.4,20.5,[18,35]),[-8,18.6],{cz:15}):venue('garderie'+i,P,P.name,'Entrer dans la garderie','de la garderie','garderie',front(-1,4.6,13.4,19.5,[16,35]),[-1,16.6],{cz:12})),
    ...airVenues(AIR,cities[1],'air1'), venue('laiterie',spot(FARM,6.4,-7.2),'Laiterie des Flocons','Entrer dans la laiterie','de la laiterie','',front(-1.4,1.7,2.3,5),[-1.4,3.7],{load:()=>import('./boutiques.js')}),
    venue('autos',spot(AUTO,-7,0),'Autos Saint-Flocon','Entrer dans la salle de montre','du concessionnaire','concession',front(0,2.6,6.2,9.4),[0,8],{v:J}), venue('atelier',spot(AUTO,14,-.2),'Atelier Saint-Flocon','Entrer dans l’atelier','de l’atelier','atelier',front(0,7,5.9,9),[-4,7.8],{v:J}),
    venue('patins',skate,'Cabane à patins','Entrer dans la cabane à patins','de la cabane','patins',front(-1.2,1.7,2.1,4.9),[-1.2,3.7],{v:J}),
    venue('chalet',{x:442,z:-46,ry:Math.PI/2},'Chalet du mont Saint-Flocon','Entrer au chalet','du chalet','chalet',(u,v,g)=>g==='ski'&&Math.abs(u)<12&&Math.abs(v)<13,[0,7],{v:{ski:true}}),
    ...huts.map((q,i)=>venue('hutte'+i,q,'Cabane à pêche','Entrer dans la cabane à pêche','de la cabane','peche',foot(1.9,1.3,4.4),[0,2.9],{P:{seed:i}})), ...sheds.map((q,i)=>venue('cabanon'+i,q,'Cabanon','Entrer dans le cabanon','du cabanon','cabanon',foot(1.7,1.1,3.8),[0,2.5],{P:{seed:i}})) ]; }

/* Port-Aurore: les enseignes ouvrent sur leur commerce; ailleurs, un hall et un ascenseur jusqu'au dernier étage. */
export function portVenues(M,A){ const shore=PORT.shore,near=(k,n,o,d)=>Math.max(0,Math.min(n-1,Math.round((k-o)/d))), shop=()=>import('./boutiques.js');
  const list=[]; M.BLD.forEach((b,i)=>{ const f=at(b,0,b.d/2+8),side=Math.abs(Math.sin(b.ry))>.5,street=side?M.COLS[near(f.x,PORT.NI,PORT.x0,PORT.DX)]:M.ROWS[near(f.z,PORT.NJ,PORT.z0,PORT.DZ)],num=100+Math.round(Math.abs(side?f.z-PORT.z0:f.x-PORT.x0)/7)*2+(b.ry===Math.PI||b.ry<0?1:0),name=`${num}, ${street}`,hw=b.w/2,hd=b.d/2;
    const edge=(u,v)=>Math.max(Math.abs(u)-hw,Math.abs(v)-hd), P={x:b.x,z:b.z,ry:b.ry};
    if(b.police)list.push(venue('police2',P,b.name,'Entrer dans le poste de police','du poste de police','',(u,v,g)=>v>hd-.2&&Math.abs(u)<hw+1&&(g==='foot'?v<hd+4.6:g==='stop'&&v<hd+13),[0,hd+2],{load:()=>import('./police.js'),v:{yard:[-12,-6,0,6,12].map(u=>[u,hd+6.2,-Math.PI/2])}}));
    else if(b.name)list.push(venue('c'+i,P,b.name,`Entrer : ${b.name}`,'du commerce','',(u,v,g)=>v>hd-.2&&Math.abs(u)<hw+1&&(g==='foot'?v<hd+4.6:g==='stop'&&v<hd+13),[0,hd+2],{load:shop,v:{stay:true}}));
    list.push(venue('i'+i,P,name,`Entrer au ${num}, ${street}`,'de l’immeuble','immeuble',(u,v,g)=>g==='foot'?edge(u,v)<4.2:g==='stop'&&v>hd&&v<hd+13&&Math.abs(u)<hw,[0,hd+2],{P:{n:b.n,h:5.2+(b.n-1)*3.5+1.6,near:Math.max(hw,hd)+2.5,seed:i*7+3,short:name},v:{stay:true}})); });
  { const i=1,j=1,P={x:PORT.x0+(i+.5)*PORT.DX,z:PORT.z0+(j+.5)*PORT.DZ,ry:0},name='Hôtel Château Boréal'; list.push(venue('chateau',P,name,'Entrer à l’hôtel','de l’hôtel','immeuble',front(0,14,12,23,[16,40]),[0,19],{P:{n:12,h:45,near:17,seed:4,short:name}})); }
  list.push(venue('phare',{x:-1230,z:shore-34,ry:0},'Phare de Port-Aurore','Monter dans le phare','du phare','phare',(u,v,g)=>g==='foot'&&(Math.hypot(u,v)<11||Math.abs(u-16)<7&&v>14&&v<45),[16,38],{v:{stay:true}}));
  return [...airVenues(A,'Saint-Flocon','air2'),...list]; }
