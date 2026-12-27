import * as THREE from 'three';
import { Builder, G, rng, canvasTex, SUN } from './build.js';
import { people, stamp } from './gens.js';
import { makeSky, MAT } from './matter.js';
/* Épicerie IGA de la rue du Quai: l'extérieur (coordonnées locales, +z vers la rue, chaussée à z=30) puis l'intérieur. */
const SNOW=0xf5f7ff, IRON=0x3a3f4b, WHITE=0xf4f2ec, RED=0xd92f27, STEEL=0xc9ced6, WOOD=0xa9713f;
export const IGA={ has:(x,z)=>Math.abs(x)<30&&z>-11&&z<27, near:(x,z)=>Math.abs(x)<24&&z>6&&z<34.5, door:[8,11.4] };

/* ---------- aliments: id, nom, avec l'article, prix en dollars de jeu, forme, couleurs ---------- */
const P=(id,name,the,price,kind,...c)=>({id,name,the,price,kind,c});
const AISLES={
  fruits:[P('pommes','Pommes','les pommes',1,'ball',0xc9252b,0xa8c64a),P('bananes','Bananes','les bananes',1,'banana',0xf4d03c),P('oranges','Oranges','les oranges',1,'ball',0xf08a2c,0xf39a3c),P('fraises','Fraises','les fraises',2,'punnet',0xd3222a)],
  legumes:[P('tomates','Tomates','les tomates',1,'ball',0xd8382c,0xe2513a),P('carottes','Carottes','les carottes',1,'carrot',0xee7f2d),P('laitue','Laitue','la laitue',1,'lettuce',0x6fae4a),P('patates','Patates','les patates',2,'ball',0xb98d5a,0xa67a48)],
  pains:[P('pain','Pain tranché','le pain tranché',2,'loaf',0xc98a4b),P('baguette','Baguette','la baguette',1,'baguette',0xd39a55),P('croissants','Croissants','les croissants',2,'croissant',0xd08a3c),P('tarte','Tarte au sucre','la tarte au sucre',4,'pie',0xb8702c)],
  laitier:[P('lait','Lait','le lait',2,'carton',0xffffff,0x2f6fc0),P('oeufs','Œufs','les œufs',2,'box',0xb9b2a6,0xf2c84b),P('beurre','Beurre','le beurre',3,'slab',0xf4d95c,0x2f7a5c),P('yogourt','Yogourt','le yogourt',2,'can',0xffffff,0x8c4fb0),P('fromage','Fromage en grains','le fromage en grains',3,'bag',0xf6ecc8,0xd9822b)],
  viandes:[P('poulet','Poulet','le poulet',5,'tray',0xefc3a0),P('boeuf','Bœuf haché','le bœuf haché',4,'tray',0xb8322f),P('saumon','Saumon','le saumon',5,'tray',0xf08a6a)],
  surgeles:[P('creme','Crème glacée','la crème glacée',3,'tub',0xf7d9e3,0x8c2459),P('pizza','Pizza','la pizza',3,'box',0xc9252b,0xf6e3b4),P('tourtiere','Tourtière','la tourtière',5,'box',0x7a4a2a,0xf4ecd8),P('pois','Petits pois','les petits pois',1,'bag',0x3f9f4f,0xffffff)],
  g1a:[P('jus','Jus d’orange','le jus d’orange',2,'bottle',0xf39a2c,0x2f7a5c),P('croustilles','Croustilles','les croustilles',2,'bag',0xe0b02c,0xc9252b),P('biscuits','Biscuits','les biscuits',2,'box',0x0b4ea2,0xf2c84b)],
  g1b:[P('cereales','Céréales','les céréales',3,'box',0xe07a3f,0xfff3cf),P('gruau','Gruau','le gruau',2,'can',0xe9dcc0,0xb8322f),P('cafe','Café','le café',4,'can',0x3a2418,0xd9b45b)],
  g2a:[P('sirop','Sirop d’érable','le sirop d’érable',4,'can',0xf3efe6,0xc9252b),P('arachide','Beurre d’arachide','le beurre d’arachide',3,'jar',0xb9793a,0x2f9d5c),P('confiture','Confiture','la confiture',2,'jar',0xa3203c,0xf4ecd8)],
  g2b:[P('pates','Pâtes','les pâtes',1,'box',0x1f5fb4,0xf2d58a),P('riz','Riz','le riz',2,'bag',0xf1ede4,0xc9252b),P('soupe','Soupe aux pois','la soupe aux pois',1,'can',0xe3b62f,0x2f5d3a)] };
export const FOODS=Object.values(AISLES).flat();
export const foodOf=id=>FOODS.find(f=>f.id===id);
const cyl8=(()=>{ const g=new THREE.CylinderGeometry(.5,.5,1,8).toNonIndexed(); g.computeVertexNormals(); return g; })();
// un article posé en (x,y,z); f = demi-tour pour montrer l'étiquette du bon côté (axe et signe)
function unit(b,p,x,y,z,a,R){ const [c,d=0xffffff]=p.c, s=Math.sin(a), k=Math.cos(a), box=(u,h,v,su,sh,sv,col,r=0)=>b.box(x+u*k+v*s,y+h,z-u*s+v*k,su,sh,sv,col,a+r), cy=(u,h,v,q,l,col)=>b.add(cyl8,x+u*k+v*s,y+h,z-u*s+v*k,q,l,q,col);
  switch(p.kind){
    case'box': box(0,.14,0,.2,.28,.1,c); box(0,.15,.052,.15,.13,.006,d); break;
    case'can': cy(0,.08,0,.14,.16,c); cy(0,.08,0,.146,.075,d); cy(0,.163,0,.13,.008,STEEL); break;
    case'jar': cy(0,.08,0,.14,.16,c); cy(0,.08,0,.146,.07,0xf4ecd8); cy(0,.175,0,.14,.035,d); break;
    case'bottle': cy(0,.11,0,.13,.22,c); cy(0,.245,0,.06,.06,c); cy(0,.28,0,.07,.03,d); cy(0,.11,0,.136,.09,0xffffff); break;
    case'bag': box(0,.12,0,.21,.23,.09,c,(R()-.5)*.2); box(0,.12,.048,.13,.1,.012,d); box(0,.245,0,.19,.025,.03,c); break;
    case'carton': box(0,.12,0,.13,.24,.13,c); box(0,.08,0,.134,.09,.134,d); box(0,.265,0,.13,.05,.02,c); break;
    case'slab': box(0,.04,0,.19,.08,.11,c); box(0,.04,.057,.11,.05,.004,d); break;
    case'tub': cy(0,.09,0,.19,.18,c); cy(0,.09,0,.196,.07,d); cy(0,.19,0,.2,.025,d); break;
    case'tray': box(0,.02,0,.3,.035,.2,0xf6f7fa); box(0,.055,0,.25,.05,.15,c,(R()-.5)*.1); box(.08,.083,.04,.08,.004,.05,0xffffff); break;
    case'loaf': box(0,.08,0,.16,.15,.3,c,(R()-.5)*.15); b.add(cyl8,x,y+.15,z,.16,.28,.1,0xb8763a,a,Math.PI/2); break;
    case'pie': cy(0,.03,0,.28,.05,0xc9ced6); cy(0,.06,0,.27,.035,0xe0b070); cy(0,.078,0,.21,.012,c); break; } }
function produce(b,p,x,y,z,R,top){ const [c,d=c]=p.c; switch(p.kind){
    case'ball': b.add(G.ball,x,y,z,.17,.16,.17,R()<.75?c:d); break;
    case'banana': for(let i=0;i<4;i++) b.add(cyl8,x+(i-1.5)*.045,y+.01,z,.045,.25,.045,i%3?c:0xe6bd2c,(i-1.5)*.22+(R()-.5)*.3,Math.PI/2); break;
    case'punnet': b.box(x,y,z,.19,.1,.19,0x9fc7d8); for(let i=0;i<5;i++) b.add(G.cone,x+(R()-.5)*.12,y+.07,z+(R()-.5)*.12,.07,.09,.07,c,R()*3,Math.PI); break;
    case'carrot': b.add(G.cone,x,y,z,.06,.32,.06,c,(R()-.5)*.5,Math.PI/2); b.box(x,y+.01,z-.18,.05,.03,.08,0x4f8f3c); break;
    case'lettuce': b.add(G.rock,x,y+.03,z,.26,.22,.26,c,R()*3).add(G.rock,x,y+.08,z,.17,.17,.17,0x9ccc6a,R()*3); break;
    case'baguette': b.add(cyl8,x,y,z,.08,.62,.08,c,(R()-.5)*.12,Math.PI/2); for(let i=0;i<4;i++) b.box(x,y+.036,z-.2+i*.13,.06,.012,.025,0xe9c48c,.5); break;
    case'croissant': for(const [u,v,q] of [[0,0,.12],[-.075,.03,.09],[.075,.03,.09]]) b.add(G.ball,x+u,y,z+v,q,q*.8,q,c); break; } }

const ACLERK=[[0xe8b796,false],[0xc98f6b,true],[0xf0c9ab,false]], clerk=i=>{ const q=new Builder(),[skin,fem]=ACLERK[i]; return stamp(q,q,{outfit:'shirt',coat:0x3a4152,apron:RED,skin,fem,beard:i===2,hairC:[0x5b3a24,0x2a1d15,0x8a5a30][i],pants:0x2f3a55,arms:[[-.75,.06,-.9,.25],[-.75,.06,-.9,-.25]]}); };
const cart=(q,x,z,full,R)=>{ q.box(x,.62,z,.52,.04,.8,STEEL).box(x,.82,z+.4,.52,.4,.03,STEEL).box(x,.82,z-.4,.52,.4,.03,STEEL).box(x-.26,.82,z,.03,.4,.8,STEEL).box(x+.26,.82,z,.03,.4,.8,STEEL).box(x,1.04,z-.47,.56,.05,.05,RED).box(x,.24,z,.46,.04,.8,STEEL); for(const a of [-.2,.2])for(const c of [-.34,.34]) q.box(x+a,.4,z+c,.03,.4,.03,STEEL).add(cyl8,x+a,.07,z+c,.13,.05,.13,0x23252c,0,0,Math.PI/2); if(full) for(let i=0;i<7;i++) q.box(x+(R()-.5)*.3,.74+R()*.2,z+(R()-.5)*.55,.14+R()*.08,.18+R()*.12,.14,[0xe07a3f,0x0b4ea2,0xf2c84b,0x3f9f4f,0xffffff,0xc9252b][i%6],R()); return q; };

/* ---------- l'extérieur ---------- */
export function buildIga(scene,pos,{vc,siding,sign,parked,spruce,obb,round}){
  const g=new THREE.Group(); g.position.set(pos.x,0,pos.z); g.rotation.y=pos.ry; scene.add(g);
  const m=new Builder(),side=new Builder(),glow=new Builder(),flat=new Builder(),R=rng(64),c=Math.cos(pos.ry),s=Math.sin(pos.ry);
  const W=(x,z)=>[pos.x+x*c+z*s,pos.z-x*s+z*c],L=(x,z)=>{const dx=x-pos.x,dz=z-pos.z;return[dx*c-dz*s,dx*s+dz*c];},block=(x,z,hw,hd)=>obb(...W(x,z),hw,hd,pos.ry),post=(x,z,r=.25)=>round(...W(x,z),r),put=(...a)=>{const q=sign(...a);g.add(q);return q;};
  // stationnement, ouvert sur la rue par deux allées
  flat.box(0,.03,15.9,50,.07,17.4,0x7f8593); for(const x of [-18,18]) flat.box(x,.035,25.2,7,.07,3,0x7f8593); for(let i=3;i<=9;i++) flat.box(-23+i*2.9,.07,20.6,.12,.02,5,0xffffff); for(let i=0;i<5;i++) flat.box(6.2+i*.95,.07,11,.5,.02,2.6,0xf2c84b);
  // bâtiment
  side.as(MAT.brick).box(0,3.1,0,42,6.2,14,0x9d5a43).as(); m.box(0,.35,0,42.3,.7,14.3,0x8f95a4).box(0,6.35,0,42.6,.6,14.6,WHITE).box(0,6.7,0,42,.16,14,SNOW).box(0,4.75,7.12,42.2,1.1,.3,RED);
  for(let i=0;i<5;i++){ const x=-17.6+i*4.6; m.box(x,2.3,7.03,4,3.2,.1,WHITE); glow.box(x,2.3,7.1,3.7,2.9,.05,0xffe6bd); m.box(x,2.3,7.14,.08,2.9,.05,WHITE); for(let k=0;k<6;k++) m.box(x-1.5+k*.6,1.35+(k%3)*.12,7.15,.42,.8+(k%3)*.24,.03,[0xf08a2c,0x3f9f4f,0xc9252b,0xf4d03c,0x6fae4a,0x8c4fb0][(k+i)%6]); }
  m.box(8,3.8,7.6,9.4,7.6,1.4,WHITE).box(8,7.72,7.6,9.8,.3,1.8,SNOW).box(8,3.45,9.1,8.6,.28,2.6,RED).box(8,3.66,9.1,8.4,.14,2.4,SNOW); for(const k of [-1,1]) m.box(8+k*4.05,1.7,10.1,.26,3.4,.26,WHITE); glow.box(8,1.6,8.32,4.6,2.9,.06,0xfff0cf); for(const k of [-2.3,0,2.3]) m.box(8+k,1.6,8.37,.12,3,.08,IRON); m.box(8,3.08,8.37,4.7,.12,.08,IRON); glow.box(8,3.28,9.1,5,.05,.5,0xfff6e2);
  put('IGA',8,5.65,8.36,0,6.2,2.7,'#d92f27'); put('Prix bas tous les jours',-10.6,4.75,7.32,0,12.6,.84,'#d92f27'); put('Entrée',8,2.72,8.44,0,1.7,.36,'#14264a');
  block(0,0,21.2,7.2); block(8,7.7,4.8,.75); for(const k of [-1,1]) post(8+k*4.05,10.1,.2);
  for(const x of [-9,3]) m.box(x,7.2,-2,2.6,1,2,0x9aa1ad).box(x,7.78,-2,2.6,.16,2,SNOW);
  // sapins et caisses de fruits devant la vitrine
  m.box(-6.4,.45,8.2,6.4,.9,1.1,WOOD); [0xc9252b,0xf08a2c,0xf4d03c,0x6fae4a,0xb98d5a].forEach((col,i)=>{for(let k=0;k<9;k++)m.add(G.ball,-8.9+i*1.25+(k%3-1)*.28,.95+(k===4?.12:0),8.2+(Math.floor(k/3)-1)*.27,.27,.25,.27,col);}); m.box(-6.4,2.3,8.6,6.8,.1,2,RED,0,.14); for(const x of [-9.7,-3.1]) m.box(x,1.15,9.4,.1,2.3,.1,IRON); block(-6.4,8.3,3.3,.75);
  // rangée de paniers
  for(let i=0;i<6;i++) cart(m,14.6+i*.34,8.9,false,R); m.box(15.4,1.9,8.9,3.4,.08,1.6,0x9fc7d8); for(const x of [13.8,17]) m.box(x,.95,8.9,.08,1.9,1.5,IRON); block(15.4,8.9,1.7,.8);
  // autos stationnées et enseigne de rue
  [[-12.85,20.4,0x3b6ea5],[-9.95,20.6,0xe9ecf2],[-4.15,20.3,0xa63c3c]].forEach(([x,z,col])=>{parked(m,x,z,col,pos);block(x,z,.95,2.15);});
  m.box(23.2,3.2,22.6,.36,6.4,.36,IRON).box(23.2,.3,22.6,1.2,.6,1.2,0x9a98a0).box(23.2,7.25,22.6,3.9,.2,.6,SNOW); put('IGA',23.2,6.3,22.8,0,3.6,1.7,'#d92f27'); put('IGA',23.2,6.3,22.4,Math.PI,3.6,1.7,'#d92f27'); post(23.2,22.6,.6);
  for(const [x,z] of [[12.4,24],[-24.4,11]]){ m.box(x,3,z,.16,6,.16,IRON).box(x,.25,z,.5,.5,.5,0x9a98a0).box(x,6,z,1.6,.1,.3,IRON); glow.box(x-.5,5.93,z,.5,.08,.3,0xffe9c4).box(x+.5,5.93,z,.5,.08,.3,0xffe9c4); post(x,z,.35); }
  for(const [x,z,k] of [[-27,3,1.5],[-26.5,-7,1.3],[27,4,1.4],[26.8,-6,1.6],[27.4,14,1.2]]){spruce(m,x,z,k);post(x,z,.5);}
  g.add(m.mesh(vc),side.mesh(siding),glow.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false,false),flat.mesh(vc,false,true));
  return {world:W,local:L};
}

/* ---------- l'intérieur: x de gauche à droite, z vers la rue; porte en z=D ---------- */
const tag=(w,h,draw)=>new THREE.MeshBasicMaterial({map:canvasTex(Math.round(300*w),Math.round(300*h),draw),toneMapped:false});
export function buildStore(){
  const W=20, D=17, H=4.2, DX=16.1, scene=new THREE.Scene(), b=new Builder(), glow=new Builder(), gs=new Builder(), R=rng(19), col=[], items=[], block=(x0,x1,z0,z1)=>col.push([x0,x1,z0,z1]);
  scene.fog=new THREE.Fog(0xc6d4e6,60,260); scene.add(makeSky(SUN)); scene.add(new THREE.HemisphereLight(0xffffff,0xe6dccf,2.3)); const lamp=new THREE.DirectionalLight(0xfff4e4,1.5); lamp.position.set(W/2+3,14,D/2+4); lamp.target.position.set(W/2,0,D/2); lamp.castShadow=true; lamp.shadow.mapSize.set(2048,2048); Object.assign(lamp.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:1,far:30}); lamp.shadow.bias=-.0005; lamp.shadow.normalBias=.03; scene.add(lamp,lamp.target);
  const vc=new THREE.MeshLambertMaterial({vertexColors:true}), hits=new THREE.Group(); scene.add(hits);
  // plancher, murs, plafond
  const ft=canvasTex(512,512,q=>{const r=rng(8);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=226+r()*10|0;q.fillStyle=`rgb(${v},${v-2},${v-8})`;q.fillRect(i*128,j*128,128,128);q.strokeStyle='rgba(120,125,140,.35)';q.lineWidth=2;q.strokeRect(i*128,j*128,128,128);}}); ft.wrapS=ft.wrapT=THREE.RepeatWrapping; ft.repeat.set(W/2.4,D/2.4); const fl=new THREE.Mesh(new THREE.PlaneGeometry(W,D).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({map:ft})); fl.position.set(W/2,0,D/2); fl.receiveShadow=true; scene.add(fl);
  b.box(W/2,H/2,-.1,W+.4,H,.2,WHITE).box(-.1,H/2,D/2,.2,H,D,WHITE).box(W+.1,H/2,D/2,.2,H,D,WHITE).box(W/2,3.35,.02,W,.5,.06,RED).box(.02,3.35,D/2,.06,.5,D,RED).box(W-.02,3.35,D/2,.06,.5,D,0x3f7f4f);
  b.box(DX/2-.7,.45,D+.1,DX-1.4,.9,.2,WHITE).box(W/2,3.65,D+.1,W,1.1,.2,WHITE).box((DX+1.4+W)/2,1.6,D+.1,W-DX-1.4,3.2,.2,WHITE); for(let x=0;x<=DX-1.4;x+=2.45) b.box(x,2,D+.1,.12,2.4,.22,WHITE); gs.box(DX/2-.7,2,D+.1,DX-1.4,2.3,.03,0xffffff);
  for(const x of [DX-1.4,DX,DX+1.4]) b.box(x,1.55,D+.1,.1,3.1,.16,IRON); b.box(DX,3.05,D+.1,2.9,.12,.18,IRON); gs.box(DX,1.5,D+.1,2.7,2.9,.03,0xffffff); b.box(DX,.012,D-1.2,2.6,.02,1.8,0x4b5164);
  const roof=new Builder().box(W/2,H+.06,D/2,W+.4,.12,D+.4,0xfafafa); scene.add(roof.mesh(vc,false,false)); for(const x of [2.4,6.6,10.8,15,18.4]) for(let z=1.9;z<D;z+=3.3) glow.box(x,H-.02,z,.36,.06,2.2,0xffffff);
  // étiquettes, enseignes et zones de prise
  const plate=(mat,x,y,z,ry,w,h)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);q.position.set(x,y,z);q.rotation.y=ry;scene.add(q);return q;};
  const price=(p,w=1.3)=>tag(w,.36,(q,cw,ch)=>{q.fillStyle='#fff';q.fillRect(0,0,cw,ch);q.fillStyle='#d92f27';q.fillRect(cw-ch*1.12,0,ch*1.12,ch);q.fillStyle='#fff';q.textBaseline='middle';q.textAlign='center';q.font=`900 ${ch*.62}px Overpass,Arial`;q.fillText(p.price+' $',cw-ch*.56,ch*.54,ch*1.02);q.fillStyle='#14264a';q.textAlign='left';q.font=`800 ${ch*.42}px Overpass,Arial`;q.fillText(p.name,ch*.16,ch*.54,cw-ch*1.42);});
  const hang=(txt,x,z,ry,w=3,bg='#14264a')=>{const mt=tag(w,.62,(q,cw,ch)=>{q.fillStyle=bg;q.fillRect(0,0,cw,ch);q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font=`800 ${ch*.58}px Overpass,Arial`;q.fillText(txt,cw/2,ch*.54,cw-ch*.4);}); for(const k of [0,1]){const a=ry+k*Math.PI;plate(mt,x+Math.sin(a)*.03,3.05,z+Math.cos(a)*.03,a,w,.62);} b.box(x,3.05,z,w+.06,.68,.05,WHITE,ry); for(const k of [-.4,.4]) b.box(x+Math.cos(ry)*w*k,3.75,z-Math.sin(ry)*w*k,.02,.8,.02,IRON);};
  const zone=(p,x,y,z,sx,sy,sz,at)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz));q.position.set(x,y,z);q.visible=false;q.userData.food=p;hits.add(q);if(p)items.push({p,box:q,at});}, wallBox=(x,y,z,sx,sy,sz)=>zone(null,x,y,z,sx,sy,sz);

  // comptoirs de fruits et de légumes, inclinés vers l'allée
  const bin=(p,x,z,dir)=>{ const w=1.56; for(let i=0;i<6;i++) for(let j=0;j<7;j++){ const u=-.6+i*.24,v=-.62+j*.2,k=(u*dir+.6)/1.2; if(p.kind==='baguette'&&j%3)continue; produce(b,p,x+u,.98-k*.24+(R()-.5)*.03,z+v+(i%2)*.06,R); if((p.kind==='ball')&&i&&j&&i<5&&j<6) produce(b,p,x+u+.1,1.09-k*.24,z+v+.1,R); }
    b.box(x+dir*.8,.72,z,.05,.34,w,WOOD).box(x-dir*.8,.9,z,.05,.5,w,WOOD).box(x,.85,z+w/2+.01,1.6,.34,.05,WOOD); zone(p,x,.85,z,1.7,.8,w,[x+dir*1.75,z]); b.box(x-dir*.62,1.5,z,.03,1,.03,IRON); const mt=price(p); for(const a of [Math.PI/2,-Math.PI/2]) plate(mt,x-dir*.62+Math.sin(a)*.03,2,z,a,1.3,.36); };
  for(const [list,x,dir] of [[AISLES.fruits,13.2,1],[AISLES.legumes,19.05,-1]]){ b.box(x,.3,7.6,1.66,.6,6.5,0x7a4f33).box(x,.63,7.6,1.62,.1,6.4,0x5a3a26,0,0,dir*-.0); list.forEach((p,i)=>bin(p,x,5.2+i*1.6,dir)); block(x-.87,x+.87,4.3,10.9); }
  hang('Fruits et légumes',DX,11.3,0,4,'#2f7a45');

  // tablettes: une face de 4 rayons, vue depuis n (normale en x ou en z)
  const face=(p,x,z,ry,w,o={})=>{ const nx=Math.sin(ry),nz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry),ys=o.ys||[.16,.62,1.08,1.54],step={box:.23,can:.18,jar:.18,bottle:.17,bag:.25,carton:.16,slab:.22,tub:.23,tray:.34,loaf:.21,pie:.33}[p.kind]||.2,n=Math.floor((w-.1)/step);
    for(const y of ys) for(let i=0;i<n;i++) for(const v of o.deep||[.0,-.2]){ const u=(i-(n-1)/2)*step; if(['baguette','croissant'].includes(p.kind))continue; unit(b,p,x+tx*u+nx*v,y+.02,z+tz*u+nz*v,ry,R); if(['slab','tray','can'].includes(p.kind)&&p.kind!=='can')unit(b,p,x+tx*u+nx*v,y+.11,z+tz*u+nz*v,ry,R); }
    if(p.kind==='baguette') for(const y of ys) for(let i=0;i<11;i++) for(const k of [0,1]) if(!k||i<10) produce(b,p,x+tx*(i-5+k*.5)*.11,y+.06+k*.07,z-.06,R); if(p.kind==='croissant') for(const y of ys) for(let i=0;i<5;i++) for(const v of [.05,-.2]) produce(b,p,x+tx*(i-2)*.25,y+.07,z+v,R);
    const f=o.front??.2; plate(price(p,Math.min(1.75,w-.14)),x+nx*f,o.ty??2.06,z+nz*f,ry,Math.min(1.75,w-.14),.36); zone(p,x+nx*(f-.3),1.05,z+nz*(f-.3),nx?.6:w+.06,2.2,nx?w+.06:.6,[x+nx*(f+1.35),z+nz*(f+1.35)]); };
  // deux allées centrales
  for(const [cx,A,B] of [[4.5,AISLES.g1a,AISLES.g1b],[8.7,AISLES.g2a,AISLES.g2b]]){ b.box(cx,.07,7.2,1.1,.14,7.24,0x7c838f).box(cx,1.1,7.2,.06,2.1,7.2,WHITE); for(const y of [.6,1.06,1.52]) b.box(cx,y+.01,7.2,1.04,.035,7.2,WHITE); b.box(cx,2.06,7.2,.72,.4,7.2,RED).box(cx,2.28,7.2,.76,.04,7.24,WHITE); for(const z of [3.58,10.82]) b.box(cx,1.13,z,1.12,2.26,.06,RED); block(cx-.56,cx+.56,3.5,10.9); wallBox(cx,1.1,7.2,.1,2.2,7.3);
    A.forEach((p,i)=>face(p,cx-.3,4.8+i*2.4,-Math.PI/2,2.36,{front:.08})); B.forEach((p,i)=>face(p,cx+.3,4.8+i*2.4,Math.PI/2,2.36,{front:.08})); }
  hang('Jus et collations',2.5,11.3,0,3); hang('Déjeuner et conserves',6.6,11.3,0,3.2); hang('Pâtes et soupes',10.8,11.3,0,2.7);
  // mur du fond: réfrigérateurs, viandes, boulangerie; mur de gauche: congélateurs
  const cooler=(list,x0,w,c,o={})=>{ const n=list.length,L=w*n; b.box(x0+L/2,.09,.5,L,.18,1,c).box(x0+L/2,1.15,.06,L,2.2,.08,0xe9eef4).box(x0+L/2,2.32,.5,L,.5,1,c); for(const y of o.ys||[.6,1.06,1.52]) b.box(x0+L/2,y+.01,.45,L,.03,.8,0xdfe5ec); for(let i=0;i<=n;i++) b.box(x0+i*w,1.1,.5,.06,2.1,.95,c); glow.box(x0+L/2,2.05,.86,L-.1,.05,.08,0xffffff); block(x0-.05,x0+L+.05,0,1.05); list.forEach((p,i)=>face(p,x0+(i+.5)*w,.6,0,w-.06,{front:.42,ty:2.32})); };
  cooler(AISLES.laitier,1.5,1.5,0x3a4a66); cooler(AISLES.viandes,9.6,1.45,0x7a1f2b); cooler(AISLES.pains,14.35,1.4,0x7a4a26); hang('Produits laitiers',5.2,1.9,0,3); hang('Viandes et poisson',11.8,1.9,0,3); hang('Boulangerie',17.1,1.9,0,2.6);
  { const L=7.6,z0=3.4; b.box(.5,.09,z0+L/2,1,.18,L,0x3a4a66).box(.06,1.15,z0+L/2,.08,2.2,L,0xe9f4fb).box(.5,2.32,z0+L/2,1,.5,L,0x3a4a66); for(const y of [.6,1.06,1.52]) b.box(.45,y+.01,z0+L/2,.8,.03,L,0xdfe5ec); AISLES.surgeles.forEach((p,i)=>{const z=z0+(i+.5)*1.9; face(p,.6,z,Math.PI/2,1.8,{front:.44,ty:2.32}); gs.box(1.01,1.12,z,.02,1.9,1.8,0xffffff); b.box(1.03,1.1,z+.8,.04,.6,.04,STEEL);}); for(let i=0;i<=4;i++) b.box(.5,1.1,z0+i*1.9,.98,2.1,.08,0x3a4a66); block(0,1.06,z0-.05,z0+L+.05); hang('Surgelés',1.9,7.2,Math.PI/2,2.2); }
  // caisses
  const tills=[4.4,7.9,11.4].map((x,i)=>{ b.box(x,.46,13.7,.9,.92,2.7,WHITE).box(x,.5,13.7,.94,.3,2.74,RED).box(x,.95,13.7,.96,.06,2.76,0x7c838f).box(x-.05,.985,13.2,.6,.02,1.5,0x23252c).box(x+.1,1.2,14.5,.36,.3,.06,0x23252c,.4).box(x+.1,1.04,14.55,.12,.16,.1,IRON).box(x-.3,1.1,14.75,.14,.2,.1,IRON); b.box(x+.38,1.9,14.95,.06,1.9,.06,IRON); glow.box(x+.38,2.95,14.95,.5,.42,.2,0x7be08a); const mt=tag(.42,.34,(q,w,h)=>{q.fillStyle='#0f5a2a';q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font=`900 ${h*.8}px Overpass,Arial`;q.textAlign='center';q.textBaseline='middle';q.fillText(String(i+1),w/2,h*.56);}); for(const a of [0,Math.PI]) plate(mt,x+.38,2.95,14.95+Math.cos(a)*.11,a,.42,.34); block(x-.48,x+.48,12.3,15.1); const c=clerk(i).mesh(vc); c.position.set(x+.95,0,13.9); c.rotation.y=-Math.PI/2; scene.add(c); block(x+.65,x+1.25,13.5,14.3); return {x,z:13.7}; });
  hang('Caisses',7.9,15.3,0,2.4,'#0f5a2a');
  // paniers près de l'entrée, étalage de sirop
  for(let i=0;i<4;i++) cart(b,18.5,13.1+i*.34,false,R); block(18.1,18.9,12.6,14.7); { const p=AISLES.g2a[0]; for(let y=0;y<4;y++) for(let i=0;i<5-y;i++) for(let j=0;j<5-y;j++) unit(b,p,13.2+(i-(4-y)/2)*.16,.4+y*.17,12.6+(j-(4-y)/2)*.16,0,R); b.box(13.2,.2,12.6,1,.4,1,WOOD); block(12.7,13.7,12.1,13.1); zone(p,13.2,.6,12.6,1,1.3,1,null); }
  scene.add(b.mesh(vc),glow.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false,false),gs.mesh(new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.13,depthWrite:false}),false,false));
  // dehors
  { const o=new Builder(); o.box(W/2,-.5,D+60,300,.8,119.6,0xeef1fc).box(W/2,-.09,D+10,60,.05,17,0x8f95a4); for(let i=0;i<30;i++){const x=W/2+(R()-.5)*150,z=D+24+R()*60,k=1.3+R()*1.4;for(let j=0;j<3;j++)o.add(G.cone,x,k*(.9+j*.95),z,k*(2.3-j*.55),k*1.5,k*(2.3-j*.55),0x2f5b50,j).add(G.cone,x,k*(1.3+j*.95),z,k*(1.4-j*.34),k*.8,k*(1.4-j*.34),SNOW,j);} [[2,0x3b6ea5],[5,0xe9ecf2],[11,0xa63c3c]].forEach(([x,k])=>{o.box(x,.72,D+11,1.8,.7,4.2,k).box(x,1.32,D+10.8,1.6,.6,2.3,0x46536b).box(x,1.68,D+10.8,1.65,.18,2.2,SNOW);}); scene.add(o.mesh(vc,false,false)); }
  // surbrillance de l'article visé
  const hl=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.2,depthWrite:false})), edge=new THREE.LineSegments(new THREE.EdgesGeometry(hl.geometry),new THREE.LineBasicMaterial({color:0xffc400})); hl.add(edge); hl.visible=false; scene.add(hl);
  // clients qui font leur épicerie; chacun cède le passage à la personne qui visite et aux clients précédents
  const LOOPS=[[[2.45,2.3],[2.45,11.7],[6.5,11.7],[6.5,2.3]],[[10.8,2.7],[10.8,11.5],[6.9,11.5],[6.9,2.7]],[[11.7,3.3],[11.7,11.7],[15,11.9],[15,3.3]]];
  const folk=LOOPS.map((p,i)=>{ const q=new Builder(); cart(q,0,.98,true,R); const o={who:{px:0,pz:0,y:0,a:0,sw:0,coat:[0x0b4ea2,0x8c2459,0x3f7f6a][i],hat:[0xf2c84b,0xffffff,0xd92f27][i],skin:[0xe8b796,0x8d5a3c,0xf0c9ab][i],hold:[[-.22,1.05,.50],[.22,1.05,.50]]},ph:0,m:q.mesh(vc),p,seg:p.map((v,j)=>{const w=p[(j+1)%4];return Math.hypot(w[0]-v[0],w[1]-v[1]);}),d:[3,14,22][i],v:[.75,.62,.7][i],a:0,x:0,z:0,wait:0}; o.len=o.seg.reduce((a,v)=>a+v,0); o.m.scale.setScalar(.98); scene.add(o.m); return o; });
  const put=(o,dt)=>{ let r=o.d%o.len,j=0; while(j<3&&r>o.seg[j])r-=o.seg[j++]; const A=o.p[j],B=o.p[(j+1)%4],t=r/o.seg[j]; o.x=A[0]+(B[0]-A[0])*t; o.z=A[1]+(B[1]-A[1])*t; const want=Math.atan2(B[0]-A[0],B[1]-A[1]); o.a+=dt?Math.atan2(Math.sin(want-o.a),Math.cos(want-o.a))*Math.min(1,dt*3):want; o.m.position.set(o.x,0,o.z); o.m.rotation.y=o.a; }; folk.forEach(o=>put(o,0));
  const crowd=people(scene,folk.length,{cloth:new THREE.MeshLambertMaterial({vertexColors:true}),skin:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62})}), show=()=>{ for(const o of folk)Object.assign(o.who,{px:o.x,pz:o.z,a:o.a,sw:o.go?Math.sin(o.ph)*.32:0}); crowd.draw(folk.map(o=>o.who)); }; show();
  const ahead=(o,x,z,r)=>{const dx=x-o.x,dz=z-o.z;return Math.hypot(dx,dz)<r&&dx*Math.sin(o.a)+dz*Math.cos(o.a)>-.2;};
  // de temps en temps un client s'arrête pour choisir
  const tick=(dt,u)=>{ folk.forEach((o,i)=>{ o.go=false; if(o.wait>0){o.wait-=dt;return;} if(ahead(o,u.x,u.z,2.1)||folk.some((q,j)=>j<i&&ahead(o,q.x,q.z,2.3)))return; o.go=true; o.ph+=dt*o.v*5; o.d+=o.v*dt; if(Math.random()<dt*.09)o.wait=1.5+Math.random()*3; put(o,dt); }); show(); };
  const free=(x,z,x0,z0,r=.27)=>x>r&&z>r&&x<W-r&&z<D-r-.1&&!col.some(c=>x>c[0]-r&&x<c[1]+r&&z>c[2]-r&&z<c[3]+r)&&!folk.some(o=>{const d=Math.hypot(o.x-x,o.z-z);return d<.62&&d<Math.hypot(o.x-x0,o.z-z0);});
  const ray=new THREE.Raycaster(); let target=null;
  const aim=(cam,x=0,y=0)=>{ ray.setFromCamera({x,y},cam); ray.far=3.1; return ray.intersectObjects(hits.children,false)[0]?.object||null; }, look=cam=>{ const o=aim(cam); target=o?.userData.food||null; hl.visible=!!target; if(target){hl.position.copy(o.position);hl.scale.set(o.geometry.parameters.width+.02,o.geometry.parameters.height+.02,o.geometry.parameters.depth+.02);} return target; };
  const place=(x,z)=>x<1.95+.9&&z>3&&z<11.4?'Surgelés':z>12&&x<13?'Caisses':x>12.2&&z>3.3&&z<12?'Fruits et légumes':z<3.3?(x<9.3?'Produits laitiers':x<14.2?'Viandes et poisson':'Boulangerie'):z>12?'Entrée':x<4.5?'Jus et collations':x<8.7?'Déjeuner et conserves':'Pâtes et soupes';
  return {scene,tick,free,aim,look,place,items,folk,col,W,D,get target(){return target;},start:{x:DX,z:D-1.3},till:(x,z)=>tills.find(t=>Math.abs(x-t.x)<1.75&&Math.abs(z-t.z)<2.1)||null,exit:(x,z,yaw)=>Math.hypot(x-DX,z-D+.4)<2&&-Math.cos(yaw)>.45};
}
