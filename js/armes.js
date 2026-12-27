/* Les fusils de l'armurerie: ils tirent de la neige ou de la peinture. Seulement les réglages; les modèles sont dans armurerie.js.
   cad: secondes entre deux coups; mag: coups avant de recharger; re: secondes pour recharger; v: vitesse; grav: chute; disp: écart (radians); gros: taille de la boule; boom: rayon de l'explosion. */
export const ARMES=[
  {id:'pistolet',nom:'Pistolet à neige',le:'le pistolet à neige',prix:900,cad:.26,mag:12,re:1.1,v:46,grav:5,disp:.006,gros:.15,recul:.5,son:[420,140],dit:'Léger et rapide. Douze coups.'},
  {id:'peinture',nom:'Fusil à peinture',le:'le fusil à peinture',prix:3500,cad:.15,auto:1,mag:30,re:1.4,v:58,grav:4,disp:.010,gros:.11,peint:1,recul:.35,son:[620,220],dit:'Garde le bouton enfoncé pour tirer sans arrêt.'},
  {id:'carabine',nom:'Carabine à lunette',le:'la carabine à lunette',prix:8000,cad:.85,mag:5,re:1.8,v:120,grav:1.2,disp:0,gros:.13,peint:1,recul:1.6,zoom:40,son:[260,60],dit:'Clic droit pour viser de loin.'},
  {id:'mitraille',nom:'Mitraillette à peinture',le:'la mitraillette à peinture',prix:15000,cad:.065,auto:1,mag:80,re:2.2,v:62,grav:4,disp:.028,gros:.10,peint:1,recul:.28,son:[760,300],dit:'Quinze boules par seconde.'},
  {id:'bazooka',nom:'Bazooka à neige',le:'le bazooka à neige',prix:40000,cad:1.1,mag:1,re:1.9,v:34,grav:6,disp:0,gros:.42,boom:6,recul:3,son:[140,36],dit:'Une boule géante qui fait tomber tout le monde.'}];
export const COULEURS=[['Rouge',0xe8302a],['Bleu',0x1f6fe0],['Vert',0x2fb04a],['Jaune',0xf7c81e],['Mauve',0x9a3df0],['Rose',0xff5fa8]];
export const armeDe=id=>ARMES.find(a=>a.id===id)||null;
