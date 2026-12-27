import * as THREE from 'three';
import { Builder, G, rng, canvasTex } from './build.js';
import { makeMatch } from './hockey.js';
/* Patinoire des Épinettes: coordonnées locales, x le long de la rue, +z vers la rue. Équipes inventées. */
export const TEAMS=[['Flocons',0xe8702a,0xffffff],['Tuques',0x1f7a68,0xf2c84b]];
const HW=18, HD=9, CR=4.5, GOAL=14.8, SNOW=0xf5f7ff;
export const ICE={hw:HW,hd:HD,cr:CR,goal:GOAL};
const iceTex=()=>canvasTex(2048,1024,(g,W,H)=>{ const s=W/36,R=rng(88),X=x=>(x+HW)*s,Z=z=>(z+HD)*s,ring=(x,z,r,c,w=.09)=>{g.strokeStyle=c;g.lineWidth=w*s;g.beginPath();g.arc(X(x),Z(z),r*s,0,7);g.stroke();},dot=(x,z,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(X(x),Z(z),r*s,0,7);g.fill();},line=(x,w,c)=>{g.fillStyle=c;g.fillRect(X(x-w/2),0,w*s,H);},red='#d3333a',blue='#1f5fb4';
  g.beginPath();g.roundRect(0,0,W,H,CR*s);g.clip(); g.fillStyle='#e6f2fc';g.fillRect(0,0,W,H); for(let i=0;i<60;i++){g.fillStyle=`rgba(255,255,255,${R()*.25})`;g.beginPath();g.ellipse(R()*W,R()*H,60+R()*180,20+R()*60,R()*3,0,7);g.fill();}
  for(const k of [-1,1]){ g.fillStyle='#a9d5f5';g.beginPath();g.arc(X(k*GOAL),Z(0),1.7*s,k>0?Math.PI/2:-Math.PI/2,k>0?Math.PI*1.5:Math.PI/2);g.fill();g.strokeStyle=red;g.lineWidth=.07*s;g.stroke(); line(k*GOAL,.08,red); line(k*6,.3,blue); for(const z of [-4.4,4.4]){ring(k*10.2,z,2.5,red);dot(k*10.2,z,.24,red);dot(k*4.6,z,.24,red);} }
  line(0,.3,red); g.fillStyle='#e6f2fc'; for(let z=-9;z<9;z+=.7)g.fillRect(X(-.06),Z(z),.12*s,.3*s);
  dot(0,0,2.6,'#e6f2fc'); ring(0,0,2.6,blue); g.strokeStyle=blue;g.lineCap='round';g.lineWidth=.13*s; for(let i=0;i<6;i++){g.save();g.translate(X(0),Z(0));g.rotate(i*Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-1.9*s);for(const [y,l] of [[.8,.45],[1.35,.38]]){g.moveTo(0,-y*s);g.lineTo(l*s,-(y+l)*s);g.moveTo(0,-y*s);g.lineTo(-l*s,-(y+l)*s);}g.stroke();g.restore();}
  g.lineWidth=1.6; for(let i=0;i<650;i++){g.strokeStyle=`rgba(${R()<.5?'255,255,255':'140,175,210'},${.12+R()*.3})`;const x=R()*W,y=R()*H,a=R()*6.3,l=40+R()*170;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5+R()*30,y+Math.sin(a)*l*.5+R()*30,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();} });
function player([,c,t],goalie,star){ const q=new Builder(),k=0x23262f,s=0xe8b796; for(const x of [-.15,.15]){ q.box(x,.06,.03,.05,.08,.42,0xc9ced6).box(x,.17,0,.15,.16,.34,k).box(x,.5,0,goalie?.3:.19,.56,goalie?.26:.22,goalie?0xf6f4ef:t).box(x,.8,0,.21,.3,.26,k); }
  q.box(0,1.18,0,.56,.56,.34,c).box(0,1.02,0,.575,.1,.35,t).box(0,1.4,0,.62,.14,.36,t); for(const x of [-.36,.36]) q.box(x,1.2,.12,.16,.46,.2,c,0,-.6).box(x*.92,1,.3,.15,.16,.17,k);
  q.add(G.ball,0,1.64,.02,.27,.31,.28,s).add(G.ball,0,1.7,0,.34,.29,.36,t).box(0,1.66,.16,.26,.05,.04,k); if(goalie)q.box(-.42,.86,.34,.3,.44,.08,0xf6f4ef).box(.1,.62,.45,.05,1.15,.05,0xc99a5b,0,.5,.25).box(.2,.12,.72,.42,.16,.05,0xc99a5b); else if(star)q.box(-.36,.62,.6,.05,1.3,.05,0xe2b36a,0,-.95,-.24).box(-.62,.09,1.18,.42,.1,.055,k); else q.box(.12,.62,.6,.045,1.25,.045,0xc99a5b,0,-.95,.12).box(.2,.09,1.12,.32,.09,.05,k); if(star)q.box(0,1.31,-.175,.22,.06,.02,t).box(-.015,1.18,-.175,.06,.28,.02,t,0,0,.4); return q; }
// un filet à chaque bout
function net(m,goal){ for(const k of [-1,1]){ const x=k*goal,d=k*.95; for(const z of [-.95,.95]){ m.box(x,.7,z,.08,1.24,.08,0xd3333a).box(x+d/2,.12,z,.95,.05,.05,0xd3333a).box(x+d*.4,1.3,z,.76,.05,.05,0xd3333a); for(let i=1;i<5;i++)m.box(x+d*i/5,.7,z,.015,1.2,.015,0xf1f3f8); for(let i=1;i<6;i++)m.box(x+d*.45,.1+i*.2,z,.85,.015,.015,0xf1f3f8); }
    m.box(x,1.32,0,.08,.08,1.98,0xd3333a).box(x+d,.12,0,.05,.05,1.95,0xd3333a); for(let i=0;i<=10;i++)m.box(x+d*.9,.7,-.95+i*.19,.015,1.2,.015,0xf1f3f8); for(let i=1;i<7;i++)m.box(x+d*.9,.1+i*.18,0,.015,.015,1.9,0xf1f3f8); for(let i=1;i<5;i++)m.box(x+d*i/5.5,1.3,0,.015,.015,1.9,0xf1f3f8); } }

export function buildRink(scene,pos,{vc,sign,roofX,door,siding,parked,obb,round},cab){
  const g=new THREE.Group(); g.position.set(pos.x,0,pos.z); g.rotation.y=pos.ry; scene.add(g);
  const b={main:new Builder(),side:new Builder(),glow:new Builder()},m=b.main,glass=new Builder(),W=(x,z)=>[pos.x+x*Math.cos(pos.ry)+z*Math.sin(pos.ry),pos.z-x*Math.sin(pos.ry)+z*Math.cos(pos.ry)],hitBox=(x,z,hw,hd)=>obb(...W(x,z),hw,hd,pos.ry),put=(...a)=>{const s=sign(...a);g.add(s);return s;};
  // glace et bandes
  const ice=new THREE.Mesh(new THREE.PlaneGeometry(36,18).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({map:iceTex(),alphaTest:.5,emissive:0xffffff,emissiveIntensity:.12})); ice.position.y=.09; ice.receiveShadow=true; g.add(ice);
  const pts=[]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([sx,sz],i)=>{for(let k=0;k<=9;k++){const ang=(i+k/9)*Math.PI/2;pts.push([sx*(HW-CR)+Math.sin(ang)*CR,sz*(HD-CR)+Math.cos(ang)*CR]);}});
  pts.forEach((p,i)=>{ const q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)+.05,x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,a=Math.atan2(dx,dz); m.box(x,.62,z,.12,1.06,l,0xffffff,a).box(x,.2,z,.15,.22,l,0xf2c84b,a).box(x,1.17,z,.17,.07,l,0x1f5fb4,a); if(Math.abs(x)>HW-CR){ glass.box(x,1.85,z,.04,1.3,l,0xdff0ff,a); m.box(p[0],1.85,p[1],.05,1.3,.05,0x9aa1ad,a); } });
  hitBox(0,0,HW+.3,HD+.3);
  // porte dans la bande, côté rue
  m.box(0,.64,HD,1.5,1.1,.2,0x1f5fb4).box(.52,1.02,HD+.13,.24,.06,.06,0xc9ced6).box(0,.03,HD+.95,1.7,.06,1.3,0x2b2d34); for(const x of [-.8,.8]) m.box(x,.68,HD,.1,1.26,.24,0xf2c84b); put('Entrée',0,.68,HD+.12,0,1.3,.42,'#1f5fb4'); put('Sortie',0,.68,HD-.12,Math.PI,1.3,.42,'#1f5fb4');
  // buts
  net(m,GOAL);
  // lampadaires, bancs des joueurs, estrades
  for(const x of [-15,15]) for(const k of [-1,1]){ const z=k*(HD+1.1); m.box(x,3.6,z,.16,7.2,.16,0x4d5566).box(x,7.2,z-k*.5,1.9,.12,.2,0x4d5566); b.glow.box(x-.55,7.1,z-k*.6,.7,.16,.4,0xfff1cf).box(x+.55,7.1,z-k*.6,.7,.16,.4,0xfff1cf); round(...W(x,z),.25); }
  for(const k of [-1,1]){ m.box(k*4.6,.5,HD+.75,4.6,.1,.45,0xa9713f).box(k*4.6,.25,HD+.75,4.2,.45,.1,0x6d4726).box(k*4.6,.03,HD+.9,5,.06,1.3,0x8f97a8);
    for(let i=0;i<3;i++){ m.box(k*8.6,.35+i*.42,-HD-1.2-i*.75,8.4,.09,.5,0xa9713f).box(k*8.6,.41+i*.42,-HD-1.3-i*.75,8.2,.06,.26,SNOW); for(const x of [-3.9,0,3.9])m.box(k*8.6+x,(.3+i*.42)/2,-HD-1.2-i*.75,.1,.3+i*.42,.4,0x4d5566); } hitBox(k*8.6,-HD-2,4.3,1.2); }
  [[-10.4,0,0xd92f27,0xf2c84b],[-9.7,0,0x0b4ea2,0xffffff],[-7,1,0x8c2459,0x3f7f6a],[6.4,1,0x3f7f6a,0xd92f27],[7.2,1,0xf2c84b,0x0b4ea2],[10.8,0,0x2f6f8f,0xe07a3f],[9.6,2,0xd92f27,0xffffff]].forEach(([x,r,c,h])=>{ const y=.42+r*.42,z=-HD-1.2-r*.75; m.box(x,y+.1,z+.15,.36,.18,.5,0x2f3340).box(x,y+.46,z,.46,.58,.32,c).add(G.ball,x,y+.92,z,.28,.3,.28,0xe8b796).add(G.ball,x,y+1.03,z,.31,.22,.31,h).add(G.ball,x,y+1.17,z,.1,.1,.1,0xffffff).box(x,y+.76,z,.34,.1,.34,h); });
  // bancs de neige autour
  const R=rng(12); for(let i=0;i<26;i++){ const a=i/26*6.283,x=Math.sin(a)*(HW+2.2+R()*.7),z=-Math.abs(Math.cos(a))*(HD+4.6)*(R()<.5?1:.96); if(z>-3)continue; m.add(G.rock,x,.1,z,2.6+R()*1.6,1+R()*.9,2.4+R(),SNOW,R()*3); }
  // cabane à patins
  { const x=cab*(HW+5.6),z=3.2; const mv=new THREE.Matrix4().makeRotationY(-cab*.25).setPosition(x,0,z); for(const k in b)b[k].base.copy(mv); b.side.box(0,1.45,0,5.4,2.9,4.2,0xb5533c); roofX(b,5.4,4.2,2.9,1.5,.5,0x2f6f8f,0,0,0,0xb5533c); door(b,-1.2,.1,2.1,0x2f6f8f,0xffffff); m.box(1.2,1.7,2.13,1.5,1.1,.08,0xffffff); b.glow.box(1.2,1.7,2.17,1.25,.86,.05,0xffd592); m.box(1.2,1.7,2.2,.06,.9,.04,0xffffff).box(1.7,4,-.8,.5,1.6,.5,0x8a4a3e).box(1.7,4.85,-.8,.6,.16,.6,SNOW).box(1.2,.42,2.6,2,.09,.45,0xa9713f).box(.4,.2,2.6,.1,.4,.4,0x6d4726).box(2,.2,2.6,.1,.4,.4,0x6d4726);
    for(let i=0;i<4;i++)m.box(-2.25+i*.14,.75,2.24,.05,1.45,.05,[0xc99a5b,0xd92f27,0xc99a5b,0x0b4ea2][i],0,-.12); for(const k in b)b[k].base.identity(); hitBox(x,z,3,2.6); put('Cabane à patins',x-cab*.55,2.55,z+2.2,-cab*.25,2.6,.42,'#7a2f2a').position.y=2.62; }
  // stationnement et enseigne
  [[3.6,3.5,0x3b6ea5],[6.4,4.1,0xf1ede4]].forEach(([x,z,c])=>{ parked(m,-cab*(HW+x),z,c,pos); hitBox(-cab*(HW+x),z,1,2.2); });
  put('Patinoire des Épinettes',cab*(HW-4),2.75,HD+2.5,0,6.4,1); for(const x of [-2.6,2.6]) m.box(cab*(HW-4)+x,1.5,HD+2.45,.14,3,.14,0x8b93a3);
  [['Café Flocon','#1f5fb4',-9],['Quincaillerie Roy','#7a2f2a',0],['Dépanneur Chez Ti-Guy','#1f7a68',9]].forEach(([t,c,x])=>put(t,x,.72,-HD+.1,0,5.6,.66,c));
  // tableau de pointage
  const cv=document.createElement('canvas'); cv.width=1024; cv.height=400; const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8;
  const st={score:[0,0],period:1,clock:300}, draw=()=>{ const c=cv.getContext('2d'); c.fillStyle='#14264a';c.fillRect(0,0,1024,400);c.strokeStyle='#fff';c.lineWidth=8;c.strokeRect(14,14,996,372);c.textAlign='center'; TEAMS.forEach(([n],i)=>{const x=i?790:234;c.fillStyle='#fff';c.font='800 66px Overpass,Arial';c.fillText(n,x,98);c.fillStyle='#ffd23f';c.font='900 230px Overpass,Arial';c.fillText(st.score[i],x,318);}); c.fillStyle='#fff';c.font='900 84px Overpass,Arial';c.fillText(`${Math.floor(st.clock/60)}:${String(Math.floor(st.clock%60)).padStart(2,'0')}`,512,232);c.font='700 42px Overpass,Arial';c.fillText(st.match?'Ton match':st.period===1?'1re période':`${st.period}e période`,512,300,220); tx.needsUpdate=true; }; draw();
  const board=new THREE.Mesh(new THREE.BoxGeometry(6.4,2.5,.2),new THREE.MeshLambertMaterial({map:tx,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.55})); board.position.set(0,4.3,-HD-1.5); board.castShadow=true; g.add(board); for(const x of [-2.4,2.4]) m.box(x,2.1,-HD-1.6,.2,4.2,.2,0x4d5566); m.box(0,5.62,-HD-1.5,6.6,.16,.5,SNOW); hitBox(0,-HD-1.6,2.7,.3);
  const lamps=[-1,1].map(k=>{const l=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8),new THREE.MeshBasicMaterial({color:0x5a1512}));l.position.set(k*(HW+.05),2.7,0);g.add(l);return l;});
  g.add(m.mesh(vc),b.side.mesh(siding),b.glow.mesh(new THREE.MeshBasicMaterial({vertexColors:true}),false,false),glass.mesh(new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.2,depthWrite:false}),false,false));

  const api=stage(g,ICE,TEAMS,vc); Object.assign(api,{group:g,score:st,world:W}); let sec=-1,sum=-1;
  const base=api.tick; api.tick=t=>{ base(t); const m=api.st,n=m.score[0]*100+m.score[1]; if(Math.ceil(m.clock)!==sec||n!==sum){sec=Math.ceil(m.clock);sum=n;st.score=m.score;st.clock=m.clock;st.period=m.period;st.match=api.game.active;draw();} lamps.forEach((l,i)=>l.material.color.setHex(api.game.flash>0&&i===api.game.side?0xff3b30:0x5a1512)); };
  return api;
}
/* Met une partie en scène: joueurs, rondelle, et la personne vue de dos quand elle joue. */
function stage(g,ice,teams,vc){
  const game=makeMatch(ice), shapes=[0,1].flatMap(t=>[0,1].map(gl=>player(teams[t],gl))), stand=q=>{const m=q.mesh(vc);m.scale.setScalar(1.12);m.userData.soft=1;g.add(m);return m;};
  for(const p of game.P) p.m=stand(player(teams[p.t],p.gl)); const me=stand(player(teams[0],false,true)); me.visible=false;
  const puck=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.08,16),new THREE.MeshLambertMaterial({color:0x101116})); puck.userData.soft=1; g.add(puck);
  const halo=new THREE.Mesh(new THREE.RingGeometry(.3,.4,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.85,depthWrite:false})); halo.visible=false; halo.userData.soft=1; g.add(halo);
  let last=null,wind=0; const api={game,P:game.P,st:game.st,puck:puck.position,guest:null,hold:null,me,ice,teams,
    tick(t){ const dt=last===null?0:Math.min(.05,Math.max(0,t-last)); last=t; if(api.hold?.())return; const u=api.guest?.(); game.tick(dt,u);
      for(const p of game.P){ p.m.visible=!p.out; if(p.out)continue; const v=Math.min(p.v||0,6); p.m.position.set(p.x,.1,p.z); p.m.rotation.set(p.gl?0:v*.03,p.a+(p.swing>0?Math.sin(p.swing*22)*.5:0),p.gl?0:Math.sin(t*6.5+p.i*2)*.02*v,'YXZ'); }
      me.visible=!!u; halo.visible=!!u&&game.owner===game.U; if(u){ wind+=((u.wind||0)-wind)*Math.min(1,dt*14); const v=Math.min(Math.hypot(u.vx,u.vz),8),s=game.U.swing>0?Math.sin((.28-game.U.swing)/.28*Math.PI)*.9:0; me.position.set(u.x,.1,u.z); me.rotation.set(.04+v*.022,Math.atan2(u.fx,u.fz)-wind*.75+s,Math.sin(t*6)*.018*v,'YXZ'); }
      puck.position.set(game.puck.x,.15,game.puck.z); halo.position.set(game.puck.x,.125,game.puck.z); } }; return api; }
/* La patinoire du parc: deux filets et une partie entre voisins sur la glace déjà en place. */
export const POND={hw:14.9,hd:7.9,cr:.6,goal:12.6}, NEIGHBOURS=[['Lynx',0xd92f27,0xffffff],['Huards',0x0b4ea2,0xf2c84b]];
export function buildPond(scene,pos,vc){ const g=new THREE.Group(),m=new Builder(); g.position.set(pos.x,0,pos.z); g.rotation.y=pos.ry; scene.add(g); net(m,POND.goal); g.add(m.mesh(vc)); return Object.assign(stage(g,POND,NEIGHBOURS,vc),{group:g}); }
