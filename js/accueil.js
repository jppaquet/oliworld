/* L'écran de départ: le monde derrière le nom, filmé en plans lents qui se fondent l'un dans l'autre, et des endroits où commencer.
   Un plan: at = où le village est animé et éclairé; oeil(u) et cible(u) = la caméra, u de 0 à 1 pendant le plan. */
const {sin,cos,min,max,PI}=Math, mix=(a,b,t)=>a+(b-a)*t, doux=t=>t*t*(3-2*t);
export function makeAccueil({me,cam,town,calm,petit,voile}){
  const lieu=(g,x,y,z)=>{ const c=cos(g.rotation.y),s=sin(g.rotation.y); return [g.position.x+x*c+z*s,y,g.position.z-x*s+z*c]; }, suivi={}, haut=()=>innerHeight>innerWidth; // haut: téléphone debout, le panneau couvre le bas de l'image
  // le jeu en cours sur une patinoire: la caméra longe la bande et suit la rondelle
  const match=(n,x0,x1,z,y)=>{ const S=town[n],g=S.group; return { duree:9, at:{x:g.position.x,z:g.position.z,h:0}, oeil:u=>lieu(g,mix(x0,x1,u),y,z), cible:(u,dt)=>{ const p=suivi[n]??={x:S.puck.x,z:S.puck.z},k=1-Math.exp(-dt*2.2); p.x+=(S.puck.x-p.x)*k; p.z+=(S.puck.z-p.z)*k; return lieu(g,p.x*(haut()?1:.8),haut()?.7:1.1,p.z*(haut()?.9:.5)-(haut()?0:1)); } }; };
  const D=[sin(me.h),cos(me.h)], rue=(a,l,y)=>[me.x+D[0]*a+D[1]*l,y,me.z+D[1]*a-D[0]*l];
  const plans=[
    // au-dessus de la rue Principale, vers le mont
    { duree:11, at:{x:me.x,z:me.z,h:me.h}, oeil:u=>rue(mix(-46,-8,u),mix(-7,-2,u),mix(23,13,u)), cible:u=>rue(mix(40,70,u),mix(4,2,u),mix(5,6,u)) },
    match('pond',-9,4,10.6,2.5),
    // ton auto, au ras de la neige
    { duree:9, at:{x:me.x,z:me.z,h:me.h}, oeil:u=>{ const a=me.h+PI-.95+u*.55,r=haut()?11:7.6; return [me.x+sin(a)*r,haut()?2:1.5,me.z+cos(a)*r]; }, cible:()=>haut()?[me.x,1.2,me.z]:[me.x+D[0]*1.5,1.5,me.z+D[1]*1.5] },
    ...(petit?[]:[match('rink',8,-6,8.1,2.3)])
  ];
  let i=0, t=0, noir=false; const v=voile.classList;
  const api={ plans, get n(){return i;}, va(k,u=0){ i=k%plans.length; t=u*plans[i].duree; }, get at(){return plans[i].at;},
    fin(){ if(noir){noir=false;v.remove('on');} },
    tick(dt){ const P=plans[i]; t+=calm?0:dt; const reste=P.duree-t; if(!calm&&reste<.36&&!noir){noir=true;v.add('on');} if(reste<=0){ i=(i+1)%plans.length; t=0; noir=false; v.remove('on'); }
      const Q=plans[i],u=min(1,max(0,t/Q.duree)),e=Q.oeil(u),c=Q.cible(u,dt); cam.position.set(...e); cam.lookAt(...c); if(haut())cam.rotateX(i?-.16:-.10); else if(innerHeight<=500)cam.rotateY(-.42); } }; // téléphone couché: le panneau est à droite, on décale l'image à gauche
  return api; }
