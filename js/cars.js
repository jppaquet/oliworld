import * as THREE from 'three';
import { Builder, G } from './build.js';
import { materials, paintMat, glow } from './coach.js';
import { blizzardBody } from './blizzard.js';
import { bodyOf } from './bodies.js';
import { addTuning, decorate } from './tune.js';
/* Les autos du jeu (marques et modèles inventés). Avant vers +z. Vitesses en m/s. */
export const COLORS=[['orange',0xe8542f],['rouge',0xc9252b],['bleu',0x0b4ea2],['vert',0x2f7a5c],['jaune',0xf2b32c],['blanc',0xf3f1ea],['noir',0x2a2e38],['bleu ciel',0x1593cf],['violet',0x6a2be0]];
export const MODELS=[
  {id:'flocon',name:'Flocon 4x4',the:'Le Flocon 4x4',kind:'Tout-terrain',price:0,col:0xe8542f,max:22,acc:9,off:11,turn:1,hw:1,hd:2.15,r:.39,cam:1,snd:1,text:'Ton auto de départ, avec les skis sur le toit.'},
  {id:'puce',name:'Puce',the:'La Puce',kind:'Citadine',price:9500,col:0xf2b32c,max:24,acc:11,off:9,turn:1.22,hw:.84,hd:1.66,r:.31,cam:.88,snd:1.35,text:'Toute petite, elle tourne sur un dix cennes.'},
  {id:'bucheron',name:'Bûcheron',the:'Le Bûcheron',kind:'Pick-up',price:24000,col:0xc9252b,max:25,acc:10,off:21,turn:.94,hw:1.08,hd:2.8,r:.46,cam:1.12,snd:.78,text:'Il fonce dans la neige avec ses bûches dans la boîte.'},
  {id:'aurore',name:'Aurore',the:'L’Aurore',kind:'Électrique',price:32000,col:0xf3f1ea,max:32,acc:16,off:12,turn:1.04,hw:.97,hd:2.34,r:.35,cam:1,snd:2.3,text:'Silencieuse, avec un départ qui te colle au siège.'},
  {id:'charrue',name:'Charrue',the:'La Charrue',kind:'Déneigeuse',price:45000,col:0xf2b32c,max:20,acc:8,off:20,turn:.9,hw:1.3,hd:3.25,r:.52,cam:1.36,snd:.6,text:'Elle roule aussi vite dans la neige que dans la rue.'},
  {id:'eclair',name:'Éclair',the:'L’Éclair',kind:'Sportive',price:65000,col:0x0b4ea2,max:41,acc:20,off:9,turn:1.12,hw:1,hd:2.24,r:.35,cam:.96,snd:1.6,stock:{wing:'becquet',deco:'double',decoCol:0xffffff},text:'Un coupé nerveux. Garde ça sur l’asphalte.'},
  {id:'blizzard',name:'Blizzard',the:'Le Blizzard',kind:'Décapotable',price:120000,col:0x1593cf,max:46,acc:23,off:9,turn:1.15,hw:1.02,hd:2.3,r:.37,cam:.92,snd:1.75,text:'Toit ouvert et moteur derrière les sièges, pour les belles journées.'},
  {id:'cigale',name:'Cigale',the:'La Cigale',kind:'Petite rétro',price:7500,col:0x7fc4b8,max:23,acc:9,off:10,turn:1.2,hw:.88,hd:2.0,r:.33,cam:.9,snd:1.2,text:'Toute ronde, avec le moteur dans le coffre. Tout le monde lui envoie la main.'},
  {id:'castor',name:'Castor',the:'Le Castor',kind:'Familiale',price:14500,col:0x2f5d46,max:28,acc:10,off:10,turn:.98,hw:.96,hd:2.5,r:.34,cam:1.04,snd:.95,text:'Des panneaux de bois, un canot sur le toit et de la place pour tout le chalet.'},
  {id:'beluga',name:'Béluga',the:'Le Béluga',kind:'Fourgonnette',price:19500,col:0x3f8fb8,max:27,acc:9,off:11,turn:.98,hw:.99,hd:2.44,r:.36,cam:1.1,snd:.92,text:'La fourgonnette qui sourit, avec trois rangées de sièges.'},
  {id:'orignal',name:'Orignal',the:'L’Orignal',kind:'Tout-terrain ouvert',price:28000,col:0x6b7a3a,max:28,acc:12,off:20,turn:1.1,hw:1.0,hd:2.05,r:.43,cam:1,snd:.95,text:'Pas de toit, pas de portes, pas peur des bancs de neige.'},
  {id:'renard',name:'Renard',the:'Le Renard',kind:'Compacte sportive',price:36000,col:0xf3f1ea,max:38,acc:17,off:9,turn:1.2,hw:.93,hd:2.08,r:.335,cam:.93,snd:1.55,text:'Petite, vive et rusée dans les virages.'},
  {id:'lynx',name:'Lynx',the:'Le Lynx',kind:'Roadster',price:48000,col:0xb3202a,max:42,acc:19,off:8,turn:1.24,hw:.90,hd:2.02,r:.32,cam:.9,snd:1.5,text:'Deux sièges, le ciel en guise de toit, et ça repart.'},
  {id:'caribou',name:'Caribou',the:'Le Caribou',kind:'Gros pick-up',price:58000,col:0x23262f,max:31,acc:12,off:27,turn:.92,hw:1.14,hd:3.0,r:.56,cam:1.22,snd:.68,text:'Des roues hautes comme la taille. Rien ne l’arrête hors de la route.'},
  {id:'tonnerre',name:'Tonnerre',the:'Le Tonnerre',kind:'Grosse cylindrée',price:72000,col:0xe0672f,max:50,acc:21,off:9,turn:1.02,hw:1.0,hd:2.46,r:.36,cam:.98,snd:.74,stock:{deco:'double',decoCol:0x15171c},text:'Un long capot et un gros moteur qui gronde.'},
  {id:'harfang',name:'Harfang',the:'Le Harfang',kind:'VUS de luxe',price:95000,col:0x15171c,max:40,acc:17,off:20,turn:1,hw:1.0,hd:2.42,r:.41,cam:1.06,snd:.82,text:'Tout en carrés, tout en cuir, à l’aise partout.'},
  {id:'faucon',name:'Faucon',the:'Le Faucon',kind:'Sportive',price:145000,col:0xf2b32c,max:58,acc:25,off:9,turn:1.2,hw:.98,hd:2.24,r:.345,cam:.92,snd:1.45,stock:{wing:'becquet'},text:'Le moteur derrière, les phares ronds devant, et une tenue de route de patineur.'},
  {id:'carcajou',name:'Carcajou',the:'Le Carcajou',kind:'Exotique',price:320000,col:0x8fd11f,max:78,acc:29,off:9,turn:1.17,hw:1.03,hd:2.36,r:.36,cam:.92,snd:1.3,stock:{wing:'sport'},text:'Tranchant comme une griffe. Petit, bas, et de très mauvaise humeur.'},
  {id:'epervier',name:'Épervier',the:'L’Épervier',kind:'Prototype de course',price:850000,col:0xf3f1ea,max:95,acc:31,off:8,turn:1.24,hw:1.06,hd:2.52,r:.35,cam:.94,snd:1.9,stock:{wing:'gt',deco:'large',decoCol:0x1f5fd8},text:'Fait pour rouler 24 heures sans dormir. Colle à la route dans les courbes.'},
  {id:'comete',name:'Comète',the:'La Comète',kind:'Fusée de route',price:1e9,col:0x6a2be0,max:138.9,acc:32,off:14,turn:1.2,hw:1.04,hd:2.5,r:.36,cam:.94,snd:.62,stock:{wing:'sport'},text:'500 km/h. La rivière gelée est la seule ligne droite assez longue pour elle.'}];
export const modelOf=id=>MODELS.find(m=>m.id===id)||MODELS[0];
/* Assemble une auto: carrosserie, roues, conducteur, puis les pièces du garage (tune). */
const pale=c=>{const q=new THREE.Color(c);return q.r+q.g+q.b>2.1;};
function wheelSet(g,list,rims,rimMat){ const m=materials(),out=[],mesh=(geo,mat,cast=false)=>{const q=new THREE.Mesh(geo,mat);q.castShadow=cast;q.receiveShadow=true;return q;}; list.forEach((w,i)=>{ const q=rims[i]; for(const k of [-1,1]){ const p=new THREE.Group(),r=new THREE.Group(),side=new THREE.Group(),c=mesh(q.cal,m.cal); p.position.set(k*w.x,w.y,w.z); side.add(mesh(q.tyre,m.tyre,true),mesh(q.rim,rimMat),mesh(q.disc,m.metal)); if(k<0){side.rotation.y=Math.PI;c.rotation.y=Math.PI;} r.add(side); p.add(r,c); g.add(p); out.push({p,w:r,front:w.z>0}); } }); return out; }
export function makeCar(id,col,tune,q=1){ const spec=modelOf(id),c=col??spec.col,t={...spec.stock,...tune},m=materials(),o=id==='blizzard'?blizzardBody():bodyOf(id,q),g=new THREE.Group(),body=new THREE.Group(),paint=paintMat(c),own=[paint]; decorate(paint,id,t);
  let rim=m[o.rim]; if(t.rim){rim=m.rim.clone();rim.color.setHex(t.rim);rim.metalness=.55;own.push(rim);} const add=(geo,mat,cast,to=body)=>{const q=new THREE.Mesh(geo,mat);q.castShadow=cast;q.receiveShadow=true;to.add(q);return q;}; g.add(body);
  for(const k in o.body) add(o.body[k],k==='paint'?paint:k==='roof2'?(pale(c)?m.night:m.white):m[k],!glow(k));
  if(o.spareGeo){const q=new THREE.Group();q.position.set(o.spare.x,o.spare.y,o.spare.z);q.rotation.y=Math.PI/2;add(o.spareGeo.tyre,m.tyre,true,q);add(o.spareGeo.rim,rim,false,q);add(o.spareGeo.cal,m.cal,false,q);body.add(q);}
  const driver=new THREE.Group(); driver.position.set(...o.seat); driver.visible=false; for(const k in o.driver)add(o.driver[k],m[k],true,driver); body.add(driver);
  const wheels=wheelSet(g,o.wheels,o.rims,rim), kit=addTuning(body,g,id,t,paint);
  let beacon=null; if(id==='charrue'){ const q=new Builder().add(G.cyl,0,.06,0,.34,.12,.34,0x23252c).add(G.cyl,0,.22,0,.26,.22,.26,0xf08a1c).box(0,.22,.1,.16,.18,.12,0xfff1b8); beacon=q.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false,false); beacon.position.set(0,2.67,1.5); body.add(beacon); }
  return {g,wheels,spec,col:c,beacon,driver,tick:kit.tick,dispose(){own.forEach(x=>x.dispose());kit.dispose();beacon?.geometry.dispose();}}; }
// photos de catalogue
export function studio(){ const s=new THREE.Scene(); s.background=new THREE.Color(0xdce5fb); s.add(new THREE.HemisphereLight(0xe6edff,0xdfe4f4,2.1)); const l=new THREE.DirectionalLight(0xfff0dc,2.6); l.position.set(5,8,6); l.castShadow=true; l.shadow.mapSize.set(1024,1024); Object.assign(l.shadow.camera,{left:-6,right:6,top:6,bottom:-6}); s.add(l);
  const f=new THREE.Mesh(new THREE.CircleGeometry(30,40).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0xeef2fd})); f.receiveShadow=true; s.add(f); const c=new THREE.PerspectiveCamera(30,1.6,.1,100); let car=null;
  return {scene:s,cam:c,pose(id,col,tune){ if(car){s.remove(car.g);car.dispose();} car=makeCar(id,col,tune); s.add(car.g); const star=id==='blizzard'||id==='comete',d=(car.spec.hd*2.2+2.5)*(star?.8:1); c.position.set(d*.66,star?1.75:1.5+car.spec.hd*.62,d*.78); c.lookAt(0,car.spec.hd>3?1.15:star?.5:.62,.1); for(const w of car.wheels)if(w.front)w.p.rotation.y=.3; }}; }
