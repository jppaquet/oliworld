import * as THREE from 'three';
import { Builder, G, rng, canvasTex, makeSky } from './build.js';
import { discoUniforms, lit, ledMat, makeBall } from './disco.js';

export const ROOM = {salon:'Salon',cuisine:'Cuisine',sam:'Salle à manger',chambre:'Chambre',sdb:'Salle de bain',bureau:'Bureau',entree:'Entrée',escalier:'Escalier',soussol:'Sous-sol'};
const HT=2.7, HALL=1.7;

/* Plan: deux rangées de pièces de part et d'autre d'un couloir. */
export function plan(L){
  const R=rng(+L.id.slice(3)), two=L.style!=='bungalow', levels=[];
  const sum=r=>r.reduce((a,x)=>a+x.w,0);
  const make=(front,back,beds,baths)=>{
    let nb=0; const rows=[front,back];
    const short=()=>sum(front)<=sum(back)?front:back;
    for(let i=0;i<baths;i++) short().push({t:'sdb',w:2.5});
    for(let i=0;i<beds;i++) short().push({t:'chambre',w:3.9+R()*.5,n:++nb});
    const W=Math.max(sum(front),sum(back));
    for(const r of rows){const k=W/sum(r);let x=0;for(const m of r){m.w*=k;m.x0=x;m.x1=x+=m.w;}}
    levels.push({W,front,back});
  };
  if(two){ make([{t:'salon',w:5.6},{t:'entree',w:2.4},{t:'bureau',w:3.4}],[{t:'escalier',w:3.1},{t:'cuisine',w:4.6},{t:'sam',w:4.2}],0,L.baths>1?1:0);
    make([{t:'chambre',w:4.4,n:1}],[{t:'escalier',w:2.4}],L.beds-1,1); levels[1].up=true; levels[1].front.concat(levels[1].back).filter(r=>r.t==='chambre').forEach((r,i)=>r.n=i+1); }
  else make([{t:'salon',w:5.6},{t:'entree',w:2.3}],[{t:'escalier',w:2},{t:'cuisine',w:4.4},{t:'sam',w:3.6}],L.beds,L.baths);
  for(const l of levels){ l.Db=4.1; l.Df=4.5; l.D=l.Db+HALL+l.Df;
    l.rooms=[...l.back.map(r=>({...r,z0:0,z1:l.Db,s:-1})),...l.front.map(r=>({...r,z0:l.Db+HALL,z1:l.D,s:1}))];
    l.rooms.forEach(r=>{r.label=ROOM[r.t]+(r.t==='chambre'&&L.beds>1?' '+r.n:'');}); }
  { const {W,D,Db}=levels[0]; levels.push({W,D,Db,base:true,rooms:[{t:'soussol',label:ROOM.soussol,x0:0,x1:W,z0:0,z1:D,s:1}]}); }
  const baths=levels.flatMap(l=>l.rooms.filter(r=>r.t==='sdb')); if(baths.length>1) baths.forEach((r,i)=>r.label+=' '+(i+1));
  return levels;
}

const wood=c=>{ const t=canvasTex(512,512,(g,w)=>{const R=rng(5),k=new THREE.Color(c); for(let y=0;y<8;y++){let x=-R()*200; while(x<w){const l=140+R()*220,q=k.clone().offsetHSL((R()-.5)*.015,0,(R()-.5)*.09); g.fillStyle='#'+q.getHexString(); g.fillRect(x,y*64,l,64); g.strokeStyle='rgba(40,20,5,.10)'; for(let i=0;i<6;i++){g.beginPath();const v=y*64+R()*64;g.moveTo(x,v);g.bezierCurveTo(x+l*.3,v+R()*8-4,x+l*.6,v+R()*8-4,x+l,v);g.stroke();} g.fillStyle='rgba(30,14,4,.45)'; g.fillRect(x,y*64,2,64); x+=l;} g.fillRect(0,y*64,w,2);} }); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
const carpet=()=>{ const t=canvasTex(512,512,(g,w)=>{const R=rng(3);g.fillStyle='#8f5fb5';g.fillRect(0,0,w,w);for(let i=0;i<120;i++){g.fillStyle=R()<.5?'rgba(70,35,105,.05)':'rgba(205,165,235,.05)';g.beginPath();g.ellipse(R()*w,R()*w,20+R()*50,14+R()*30,R()*3,0,7);g.fill();}for(let i=0;i<26000;i++){const x=R()*w,y=R()*w,l=2+R()*4,a=R()*6.28;g.strokeStyle=['rgba(74,38,112,.42)','rgba(112,68,150,.45)','rgba(178,132,214,.4)','rgba(214,180,240,.26)'][R()*4|0];g.lineWidth=1+R();g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}}); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
const tile=()=>{ const t=canvasTex(256,256,(g)=>{const R=rng(9);for(let i=0;i<2;i++)for(let j=0;j<2;j++){const v=216+R()*14|0;g.fillStyle=`rgb(${v},${v+3},${v+6})`;g.fillRect(i*128,j*128,128,128);}g.strokeStyle='#a9b0bb';g.lineWidth=4;g.strokeRect(0,0,128,128);g.strokeRect(128,128,128,128);g.strokeRect(0,0,256,256);}); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
const painting=seed=>canvasTex(512,352,(g,w,h)=>{ const R=rng(seed),p=[['#f3c7b0','#7d93c9'],['#f6dfa6','#6fa0b5'],['#d7c3e6','#5672a8'],['#f2b6a4','#4d7f86']][seed%4],q=g.createLinearGradient(0,0,0,h); q.addColorStop(0,p[1]);q.addColorStop(.6,p[0]);g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fff4dd';g.beginPath();g.arc(w*(.2+R()*.6),h*.38,26,0,7);g.fill(); for(let l=0;l<4;l++){g.fillStyle=['#8fa3cf','#a9b9dc','#d3dcf0','#fbfcff'][l];g.beginPath();g.moveTo(0,h);let o=R()*6;for(let x=0;x<=w;x+=8)g.lineTo(x,h*(.5+l*.12)+Math.sin(x/(60+l*25)+o)*(26-l*4)+Math.sin(x/23+o)*4);g.lineTo(w,h);g.fill();} g.fillStyle='#2f5b50';for(let i=0;i<9;i++){const x=R()*w,y=h*(.86+R()*.12),s=26+R()*40;g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s*.3,y);g.lineTo(x-s*.3,y);g.fill();} });

export function buildHouse(L,photos){
  const scene=new THREE.Scene(), levels=plan(L), R=rng(+L.id.slice(3)+5);
  scene.fog=new THREE.Fog(0xf0cdd0,60,260); scene.add(makeSky());
  const hemi=new THREE.HemisphereLight(0xf6f5ff,0xd9bda6,2.35), fills=[]; scene.add(hemi); for(const [c,i,x,z] of [[0xffe8d0,.95,1,.25],[0xdfe6ff,.5,-1,-.35],[0xfff2e4,.3,.1,-1]]){const f=new THREE.DirectionalLight(c,i);f.position.set(x,.35,z);scene.add(f);fills.push([f,i]);}
  const W0=levels[0].W,D=levels[0].D, iBase=levels.length-1, hasUp=levels.some(l=>l.up), bulbs=[[W0*.3,D*.68],[W0*.7,D*.34]].map(([x,z])=>{const p=new THREE.PointLight(0xffd9a0,0,0,1.6);p.position.set(x,1.92,z);scene.add(p);return p;}), sun=new THREE.DirectionalLight(0xffd0a0,3.2); sun.position.set(W0/2-11,10,D/2+16); sun.target.position.set(W0/2,0,D/2); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-14,right:14,top:12,bottom:-12,near:1,far:50}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; scene.add(sun,sun.target);
  const U=discoUniforms(); let ball=null; const spots=[0,1,2].map(()=>{const p=new THREE.PointLight(0xffffff,0,0,1.5);scene.add(p);return p;});
  const vc=lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}),U), gl=new THREE.MeshBasicMaterial({vertexColors:true}), floorW=new THREE.MeshStandardMaterial({map:wood(L.wood),roughness:.55}), floorT=new THREE.MeshStandardMaterial({map:tile(),roughness:.35});
  const floorC=lit(new THREE.MeshStandardMaterial({map:carpet(),roughness:1}),U);
  const glass=new THREE.MeshStandardMaterial({color:0xcfe2ff,transparent:true,opacity:.13,roughness:.05,depthWrite:false});
  const out=levels.map((l,li)=>{
    const H=l.base?2.4:HT, g=new THREE.Group(); scene.add(g); const b=new Builder(),glow=new Builder(),gs=new Builder(),col=[],frames=[],acts=[],zones=[]; const wallC=0xf7f3ec,trim=0xffffff;
    const solid=(x0,x1,z0,z1)=>col.push([Math.min(x0,x1),Math.max(x0,x1),Math.min(z0,z1),Math.max(z0,z1)]);
    // mur le long de x (axis 0) ou de z (axis 1), percé d'ouvertures
    const wall=(axis,at,a0,a1,ops,th)=>{
      const put=(B,a,c,y0,y1,t,color)=>{ if(c-a<.01||y1-y0<.01)return; const m=(a+c)/2,y=(y0+y1)/2; axis?B.box(at,y,m,t,y1-y0,c-a,color):B.box(m,y,at,c-a,y1-y0,t,color); };
      let p=a0; ops=[...ops].sort((x,y)=>x.c-y.c);
      const run=(a,c)=>{ if(c-a<.01)return; put(b,a,c,0,H,th,wallC); put(b,a,c,0,.13,th+.04,trim); axis?solid(at-th/2,at+th/2,a,c):solid(a,c,at-th/2,at+th/2); };
      for(const o of ops){ const a=o.c-o.w/2,c=o.c+o.w/2,s=o.sill||0; run(p,a); p=c;
        put(b,a,c,s+o.h,H,th,wallC);
        for(const e of [a,c]) put(b,e-.05,e+.05,s,s+o.h+.05,th+.08,trim); put(b,a-.05,c+.05,s+o.h,s+o.h+.1,th+.08,trim);
        if(s){ put(b,a,c,0,s,th,wallC); put(b,a,c,0,.13,th+.04,trim); put(b,a-.1,c+.1,s-.06,s,th+.2,trim); axis?solid(at-th/2,at+th/2,a,c):solid(a,c,at-th/2,at+th/2);
          put(gs,a,c,s,s+o.h,.02,0xffffff); put(b,o.c-.025,o.c+.025,s,s+o.h,.06,trim); if(o.w>2) for(const k of [-.25,.25]) put(b,o.c+o.w*k-.02,o.c+o.w*k+.02,s,s+o.h,.05,trim); put(b,a,c,s+o.h*.62,s+o.h*.62+.04,.05,trim); }
        if(o.door){ put(b,a,c,0,o.h,.07,L.roof); axis||b.add(G.ball,c-.14,1.02,at-.08,.09,.09,.09,0xd9b45b); axis||glow.box(o.c,1.65,at,.5,.7,.09,0xffe6bd); solid(a,c,at-th/2,at+th/2); } }
      run(p,a1);
    };
    const floor=(x0,x1,z0,z1,m,k)=>{const q=new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2),u=q.attributes.uv; for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*(x1-x0)*k,u.getY(i)*(z1-z0)*k); const f=new THREE.Mesh(q,m); f.position.set((x0+x1)/2,0,(z0+z1)/2); f.receiveShadow=true; g.add(f);};
    // une volée: dir 1 monte, -1 descend; toujours du couloir vers le mur du fond (z=0)
    const NOMS=['au rez-de-chaussée',"à l'étage"];
    const stairs=(xa,xb,d,dir,to,rise=.22)=>{ const n=12,m=(xa+xb)/2,w=xb-xa,wd=0x9b6a3c;
      if(dir>0){ floor(xa,xb,0,d,l.base?floorC:floorW,.55); for(let i=0;i<n;i++){const v=d-.9-i*.27,h=(i+1)*rise; if(v<.1)break; b.box(m,h/2,v,w-.16,h,.28,i%2?wd:0xa5743f); b.box(m,h+.01,v,w-.16,.03,.3,L.wood);} solid(xa,xb,d-.75,0); }
      else { for(let i=0;i<n;i++){const v=d-.75-i*.27; if(v<.1)break; b.box(m,-(i+1)*rise,v,w-.12,.05,.3,L.wood); b.box(m,-(i+1)*rise-.12,v+.14,w-.12,.22,.03,0xffffff);} b.box(m,-2.8,d/2,w,.1,d,0xb99b78); for(const k of [xa,xb])b.box(k,-1.4,d/2,.12,2.79,d,wallC); b.box(m,-1.4,0,w,2.79,.2,wallC); floor(xa,xb,d-.62,d,floorW,.55); solid(xa,xb,d-.62,0); }
      const dy=H-1.35,dz=dy*.27/rise; for(const k of [xa+.15,xb-.15]){ b.box(k,.5,d-.7,.09,1,.09,wd); if(dir<0)b.box(k,1,d/2-.35,.07,.07,d-.7,wd); else b.box(k,1+dy/2,d-.7-dz/2,.06,.06,Math.hypot(dy,dz),wd,0,Math.atan(rise/.27)); }
      acts.push({x:m,z:d-.4,r:1.9,dz:-1,type:'stairs',to,text:`${dir>0?'Monter':'Descendre'} ${to===iBase?'au sous-sol':NOMS[to]}`}); };
    // photos ou tableau sur un mur parallèle à z
    const hang=(label,x0,right,zm,span,cy0,maxH,seed)=>{ const list=photos.filter(p=>p.room===label).slice(0,2),n=Math.max(1,list.length),maxW=Math.min(3.1,span)/n-.12,dir=right?-1:1,x=x0+dir*.04;
      for(let i=0;i<n;i++){ const p=list[i],asp=p?p.w/p.h:1.45,hh=Math.min(p?maxH:.8,maxW/asp),ww=hh*asp,zc=zm+(i-(n-1)/2)*(maxW+.12);
        b.box(x,cy0,zc,.05,hh+.12,ww+.12,p?0xffffff:0x6d4726); const mat=new THREE.MeshBasicMaterial({color:p?0xffffff:0xd8d8d8,toneMapped:false}); if(p){new THREE.TextureLoader().load(p.src,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;mat.map=t;mat.needsUpdate=true;});}else mat.map=painting(seed);
        const m=new THREE.Mesh(new THREE.PlaneGeometry(ww,hh),mat); m.position.set(x+dir*.03,cy0,zc); m.rotation.y=dir*Math.PI/2; m.userData={photo:p,room:label}; g.add(m); frames.push(m); } };
    if(l.base) basement(); else storey();
    for(const o of [b.mesh(vc),glow.mesh(gl,false,false),gs.mesh(glass,false,false)]) g.add(o);
    return {group:g,col,frames,acts,zones,l};

    function basement(){ const W=l.W,D=l.D,wd=0x9b6a3c,cx=W/2,cz=D/2,win=c=>({c,w:1,h:.4,sill:1.74}), B=(x,y,z,sx,sy,sz,c)=>b.box(x,y,z,sx,sy,sz,c), cyl=(x,y,z,q,h,c,rx=0)=>b.add(G.cyl,x,y,z,q,h,q,c,0,rx);
      wall(0,0,0,W,[win(W*.3),win(W*.8)],.22); wall(0,D,0,W,[win(W*.22),win(W*.75)],.22); wall(1,0,0,D,[],.22); wall(1,W,0,D,[win(D*.62)],.22);
      floor(0,W,0,D,floorC,.8); B(cx,H+.06,cz,W+.3,.12,D+.3,0xcdb594); for(let x=.5;x<W-.2;x+=.6) B(x,H-.07,cz,.06,.14,D-.24,0xb58a58);
      // le poteau, au centre exact, et la poutre qu'il soutient
      B(cx,H-.27,cz,W-.24,.24,.08,0x8d3f33); for(const y of [H-.15,H-.39]) B(cx,y,cz,W-.24,.03,.24,0x8d3f33);
      cyl(cx,(H-.42)/2,cz,.15,H-.42,0xc9ced6); cyl(cx,1.72,cz,.2,.12,0x7c838f); B(cx,.025,cz,.36,.05,.36,0x7c838f); B(cx,H-.42,cz,.32,.03,.28,0x7c838f); for(const a of [-.13,.13])for(const c of [-.13,.13]) cyl(cx+a,.06,cz+c,.04,.04,0x3a3d47);
      solid(cx-.1,cx+.1,cz-.1,cz+.1);
      // trois divans autour du poteau et deux le long de la piste; [quart de tour, recul, palette]
      const SOFAS=[[0,0,0],[1,0,1],[3,0,1],[1,-2.55,0],[3,-2.55,0]];
      cyl(cx,.017,cz,2.6,.034,0x2f5b66); cyl(cx,.019,cz,2.25,.036,0xe9dcc0); cyl(cx,.021,cz,1.9,.038,0x2f5b66);
      for(const [k,oz,pal] of SOFAS){ const a=k*Math.PI/2,sn=Math.round(Math.sin(a)),cs=Math.round(Math.cos(a)),[c,q,p1,p2]=pal?[0xc98f2e,0xd9a243,0x2f6f78,0xf1ede4]:[0x2f6f78,0x3f838c,0xd9a243,0xc65d45], P=(u,y,v,su,sy,sv,col,rx=0)=>b.box(cx+u*cs+v*sn,y,cz+oz-u*sn+v*cs,su,sy,sv,col,a,rx);
        P(0,.23,1.775,1.6,.28,.85,c); P(0,.56,2.1,1.6,.7,.2,c); for(const e of [-1,1]){ P(e*.72,.42,1.775,.16,.42,.85,c); P(e*.32,.45,1.7,.62,.16,.68,q); P(e*.72,.05,1.42,.07,.1,.07,0x4a3020); }
        P(-.42,.68,1.93,.36,.36,.13,p1,.25); P(.42,.68,1.93,.36,.36,.13,p2,.25);
        const mx=cx+1.775*sn,mz=cz+oz+1.775*cs,hx=sn?.425:.8,hz=sn?.8:.425; solid(mx-hx,mx+hx,mz-hz,mz+hz); }
      for(const p of bulbs){ cyl(p.position.x,H-.2,p.position.z,.02,.4,0x3a3d47); b.add(G.cone,p.position.x,2.1,p.position.z,.34,.16,.34,0x3f7f6a); glow.add(G.ball,p.position.x,2,p.position.z,.12,.13,.12,0xffe6bd); }
      stairs(.11,1.75,l.Db,1,0,.19); wall(1,1.82,0,l.Db-.75,[],.12);
      // boule disco et rubans de LED (voir disco.js)
      const by=1.95,bz=cz+.72; U.uBall.value.set(cx,by,bz); U.uPole.value.set(cx,0,cz); ball=makeBall(U,.23); ball.g.position.set(cx,by,bz); g.add(ball.g); cyl(cx,(H+by+.2)/2,bz,.018,H-by-.2,0x3a3d47); cyl(cx,H-.17,bz,.13,.08,0x3a3d47); cyl(cx,by+.235,bz,.08,.05,0x3a3d47);
      const led=new Builder(), S=(x,y,z,sx,sy,sz)=>led.box(x,y,z,sx,sy,sz,0xffffff); for(const z of [.135,D-.135]) S(cx,H-.17,z,W-.26,.035,.03); for(const x of [.135,W-.135]) S(x,H-.17,cz,.03,.035,D-.26); for(const k of [-.165,.165]) S(cx,H-.385,cz+k,W-.3,.03,.03);
      for(let i=0;i<130;i++){const a=i*.36; led.box(cx+Math.sin(a)*.082,.1+i*.0122,cz+Math.cos(a)*.082,.032,.016,.014,0xffffff,a);}
      for(const [k,oz] of SOFAS){const a=k*Math.PI/2,sn=Math.round(Math.sin(a)),cs=Math.round(Math.cos(a)); led.box(cx+1.36*sn,.1,cz+oz+1.36*cs,1.56,.025,.025,0xffffff,a);}
      // piste de défilé surélevée: rideau, marche, passerelle, scène ronde autour du poteau
      const ph=.4, pw=.6, pz=1.5, dk=0x241f2e, wh=0xf4f0f8; zones.push([cx-pw,cx+pw,pz-.32,pz,ph/2],[cx-pw,cx+pw,pz,cz,ph],{x:cx,z:cz,r:pw,h:ph});
      B(cx,ph/4,pz-.16,pw*2,ph/2,.32,dk); B(cx,ph/2+.005,pz-.16,pw*2-.06,.012,.28,wh); B(cx,ph/2,(pz+cz)/2,pw*2,ph,cz-pz,dk); cyl(cx,ph/2,cz,pw*2,ph,dk);
      B(cx,ph+.006,(pz+cz)/2,pw*2-.1,.014,cz-pz-.04,wh); cyl(cx,ph+.006,cz,pw*2-.1,.014,wh); B(cx,ph+.016,(pz+cz-.5)/2,.05,.006,cz-pz-1,0xb58ad6); cyl(cx,ph+.03,cz,.34,.05,0x7c838f);
      col.push([cx-.8,cx+.8,cz-.12,cz+.8,.1]); // en haut: s'arrêter avant la poutre et la boule
      for(const k of [-1,1]) S(cx+k*(pw+.008),ph-.03,(pz+cz)/2,.018,.03,cz-pz); S(cx,ph-.03,pz-.008,pw*2,.03,.018); S(cx,ph/2-.03,pz-.328,pw*2,.03,.018); for(let i=0;i<=16;i++){const a=-Math.PI/2+i/16*Math.PI; led.box(cx+Math.sin(a)*(pw+.008),ph-.03,cz+Math.cos(a)*(pw+.008),.125,.03,.018,0xffffff,a);}
      for(let i=0;i<15;i++) B(cx-.98+i*.14,1.12,.2+(i%2)*.05,.15,2.2,.09,i%2?0x8c2459:0x6f1a48); B(cx,2.24,.24,2.2,.06,.12,0xd9b45b); solid(cx-1.06,cx+1.06,0,.32); for(const k of [-1.1,1.1]) S(cx+k,1.12,.27,.03,2.2,.03);
      // bar: comptoir, tabourets, étagères de bouteilles (étiquettes vierges, aucune marque)
      { const bw=1.4, z1=D-1.6, z2=D-1.1, zb=D-.27, zm=(z1+z2)/2, brass=0xd9b45b;
      B(cx,.53,zm+.03,bw*2-.08,1.06,.42,0x3a2030); for(let i=0;i<14;i++) B(cx-bw+.14+i*.2,.58,z1+.045,.185,.86,.05,i%2?0x8c2459:0x7a1f4f); B(cx,.06,zm+.03,bw*2-.04,.12,.44,0x241f2e);
      B(cx,1.085,zm,bw*2+.1,.06,.6,0x7a4a26); B(cx,1.125,zm,bw*2,.02,.5,0x9b6235); S(cx,1.04,z1-.03,bw*2+.04,.022,.022); S(cx,.13,z1+.01,bw*2-.06,.022,.022);
      b.add(G.cyl,cx,.24,z1-.1,.04,bw*2-.1,.04,brass,0,0,Math.PI/2); for(const k of [-1.2,0,1.2]) B(cx+k,.24,z1-.04,.03,.03,.14,brass); solid(cx-bw-.05,cx+bw+.05,z1-.05,z2+.05);
      for(const k of [-1.05,-.35,.35,1.05]){ const x=cx+k,z=z1-.46; cyl(x,.02,z,.36,.04,0x7c838f); cyl(x,.38,z,.05,.72,0xb9bfc9); cyl(x,.3,z,.26,.02,0xb9bfc9); cyl(x,.77,z,.36,.09,0x2f6f78); cyl(x,.735,z,.38,.03,brass); solid(x-.15,x+.15,z-.15,z+.15); }
      // meuble arrière, miroir et tablettes
      B(cx,.46,D-.3,2.7,.92,.36,0x4a2a1c); B(cx,.94,D-.3,2.76,.04,.4,0x7a4a26); for(const k of [-.98,-.42,.14]){ B(cx+k,.47,D-.485,.5,.74,.02,0x6d4026); B(cx+k+.19,.6,D-.5,.02,.14,.02,brass); } B(cx,1.47,D-.155,2.66,1.02,.02,0xaec6d8); solid(cx-1.38,cx+1.38,D-.5,D);
      for(const y of [1.3,1.64,1.98]) B(cx,y,zb,2.7,.03,.24,0x7a4a26); for(const k of [-1.35,1.35]) B(cx+k,1.47,zb,.04,1.04,.24,0x4a2a1c); for(const y of [1.28,1.62,1.96]) S(cx,y,D-.395,2.64,.018,.018);
      const bottle=(x,y,z,c,h,r,cap)=>{ cyl(x,y+h*.31,z,r*2,h*.62,c); b.add(G.cone,x,y+h*.71,z,r*2,h*.2,r*2,c); cyl(x,y+h*.82,z,r*.72,h*.3,c); cyl(x,y+h*.98,z,r*.85,h*.07,cap); cyl(x,y+h*.3,z,r*2+.006,h*.26,0xf4ecd8); };
      const GLASS=[0x2f7a4d,0xb5651d,0x7a1f2b,0xd9a243,0x3f838c,0xc9dfe8,0x5b3b8c,0xd9552f,0x24423a,0xe3c86a];
      [.96,1.315,1.655].forEach((y,j)=>{ for(let i=0;i<16;i++){ const x=cx-1.24+i*.165; if(j===0&&i>11)continue; bottle(x,y,zb+(i%2?.03:-.02),GLASS[(i*3+j*4)%10],.235+R()*.05,.034+R()*.014,[0x2b2d34,brass,0xd92f27,0xf1ede4][(i+j)%4]); } });
      for(let i=0;i<4;i++) for(let q=0;q<2;q++) cyl(cx+.8+i*.12,1.0+q*.09,D-.3,.075,.08,0xe8f1f6);
      // petit frigo vitré avec canettes
      B(cx+.86,.47,D-.49,.72,.8,.03,0x23252c); for(let y=0;y<3;y++){ B(cx+.86,.17+y*.24,D-.52,.62,.015,.06,0xb9bfc9); for(let i=0;i<6;i++){ const x=cx+.61+i*.1; cyl(x,.24+y*.24,D-.535,.068,.125,[0xd92f27,0xe07a3f,0x3f9f6a,0x0b4ea2,0xf2c84b,0x8c2459][(i+y*2)%6]); cyl(x,.306+y*.24,D-.535,.06,.01,0xd5dae0); } } S(cx+.86,.855,D-.53,.62,.018,.018); gs.box(cx+.86,.47,D-.585,.7,.78,.01,0xffffff);
      // sur le comptoir: pompe, bières, cocktails, limonade, seau à glace
      const cy=1.135; cyl(cx,cy+.02,zm+.08,.2,.04,0xb9bfc9); cyl(cx,cy+.19,zm+.08,.07,.34,0xc9ced6); b.add(G.cyl,cx,cy+.36,zm+.08,.07,.44,.07,0xc9ced6,0,0,Math.PI/2); [0xd92f27,0xf2c84b,0x3f7f6a].forEach((c,i)=>{ const x=cx-.15+i*.15; cyl(x,cy+.3,zm+.15,.022,.09,0x9aa1ad); B(x,cy+.47,zm+.08,.035,.17,.035,c); });
      const beer=(x,z)=>{ cyl(x,cy+.07,z,.08,.14,0xe0982a); cyl(x,cy+.152,z,.084,.03,0xfff8ea); }, tall=(x,z,c)=>{ cyl(x,cy+.08,z,.068,.16,c); cyl(x,cy+.165,z,.07,.012,0xe8f1f6); b.add(G.cyl,x+.012,cy+.19,z,.008,.15,.008,0xd92f27,0,0,-.22); cyl(x-.03,cy+.175,z,.05,.01,0xf2c84b,Math.PI/2); };
      const coupe=(x,z,c)=>{ cyl(x,cy+.005,z,.075,.01,0xe8f1f6); cyl(x,cy+.06,z,.01,.11,0xe8f1f6); b.add(G.cone,x,cy+.145,z,.13,.08,.13,c,0,Math.PI); b.add(G.ball,x+.02,cy+.19,z,.026,.026,.026,0xc4161c); };
      beer(cx+.42,zm-.12); beer(cx+.55,zm-.04); beer(cx-1.12,zm-.12); tall(cx-.42,zm-.12,0xe8705a); tall(cx-.55,zm-.02,0x5fb7a5); coupe(cx+.98,zm-.12,0xd9476f); coupe(cx+1.16,zm-.04,0xf0b43c); coupe(cx-.86,zm-.1,0x7fc4e8);
      cyl(cx+1.18,cy+.1,zm+.14,.18,.2,0xc9ced6); for(let i=0;i<6;i++) B(cx+1.13+i%3*.045,cy+.2+(i%2)*.02,zm+.11+(i>2?.05:0),.045,.045,.045,0xe6f4fb,i); cyl(cx-1.18,cy+.12,zm+.14,.15,.24,0xf4d95c); cyl(cx-1.18,cy+.243,zm+.14,.155,.012,0xe8f1f6); B(cx-1.28,cy+.13,zm+.14,.05,.14,.02,0xe8f1f6);
      // enseigne en LED suspendue au-dessus du comptoir, lue depuis la salle
      const sy=2.0, sz=zm-.03; B(cx,sy,sz+.035,.98,.36,.03,0x241f2e); for(const k of [-.4,.4]) cyl(cx+k,H-.18,sz+.035,.014,.2,0x3a3d47); const N=(u,y,w2,h2,rz=0)=>led.box(cx-u,sy+y,sz,w2,h2,.03,0xffffff,0,0,rz);
      for(const [u,t] of [[-.27,'B'],[0,'A'],[.27,'R']]){ N(u-.08,0,.03,.24); N(u,.105,.16,.03); N(u,0,.16,.03); N(u+.08,.055,.03,.1); if(t==='B'){N(u+.08,-.055,.03,.1);N(u,-.105,.16,.03);} if(t==='A')N(u+.08,-.055,.03,.13); if(t==='R')N(u+.045,-.06,.03,.14,-.55); } }
      g.add(led.mesh(ledMat(U),false,false));
      // buanderie et mécanique
      for(const [x,c] of [[2.45,0xdfe9f5],[3.17,0x3a4152]]){ B(x,.45,.48,.66,.9,.66,0xf6f7fa); cyl(x,.45,.82,.44,.03,0xb9bfc9,Math.PI/2); cyl(x,.45,.835,.34,.03,c,Math.PI/2); B(x,.83,.815,.5,.07,.02,0xc9ced6); } solid(2.1,3.52,0,.84);
      B(2.8,.98,.4,.44,.16,.3,0xf2c84b);
      cyl(4.1,.86,.5,.58,1.5,0xe3e6eb); cyl(4.1,.06,.5,.5,.12,0x5b6170); for(const k of [-.13,.13]) cyl(4.1+k,1.98,.5,.04,.76,0xc77b45); solid(3.8,4.4,0,.8);
      B(4.75,1.4,.15,.36,.56,.08,0x7c838f); B(4.75,1.4,.2,.3,.48,.02,0x9aa1ad);
      const fz=cx+1.88; B(fz,.42,.5,1.35,.8,.66,0xf6f7fa); B(fz,.85,.5,1.39,.07,.7,0xe3e6eb); B(fz,.8,.86,.24,.03,.03,0x7c838f); solid(fz-.7,fz+.7,0,.86);
      // établi
      const e=W-1.85; B(e,.9,.5,2.5,.07,.72,wd); B(e,.3,.5,2.3,.04,.6,0xb58a58); for(const k of [-1.15,1.15])for(const z of [.22,.78]) B(e+k,.44,z,.08,.88,.08,wd); solid(e-1.25,e+1.25,0,.88); B(e,1.33,.13,2.3,.62,.03,0xc9a36b);
      for(const [k,h,w2,c] of [[-.9,.34,.05,0xd92f27],[-.68,.26,.05,0x0b4ea2],[-.4,.12,.36,0xb9bfc9],[.05,.36,.06,0xf2c84b],[.3,.22,.12,0x3a3d47],[.62,.3,.05,0x3f7f6a],[.85,.3,.05,0xe07a3f]]) B(e+k,1.36,.17,w2,h,.04,c); B(e+.75,1.02,.5,.46,.18,.26,0xd92f27); B(e+.75,1.14,.5,.2,.05,.04,0x3a3d47);
      // tablettes de rangement
      const T=W-.36,z0=2,z1=4.3; for(const y of [.15,.8,1.45]) B(T,y,(z0+z1)/2,.46,.04,z1-z0,0xb58a58); for(const z of [z0,z1])for(const k of [-.2,.2]) B(T+k,.95,z,.05,1.9,.05,0x7c838f); solid(T-.25,T+.25,z0,z1);
      for(const y of [.17,.82,1.47]) for(let z=z0+.34;z<z1-.2;z+=.56){ const h=.26+R()*.2,c=[0xc9a36b,0xb98553,0x3f7f6a,0x0b4ea2,0xd92f27,0xe3e6eb][R()*6|0]; B(T,y+h/2,z,.36,h,.44,c); B(T-.185,y+h*.55,z,.01,h*.35,.24,0xf6f4f0); }
      // salle familiale: boiseries, tapis, divan, télé
      const f=D-2.7, pan=0xa9743f; B(.125,1.13,(cz+D)/2,.03,2.0,D-cz-.1,pan); B(.135,2.15,(cz+D)/2,.05,.06,D-cz-.1,0x7a4f28); for(let z=cz+.3;z<D-.1;z+=.3) B(.143,1.13,z,.008,2.0,.018,0x7a4f28);
      B(cx,.88,D-.125,W-.26,1.5,.03,pan); B(cx,1.65,D-.135,W-.26,.06,.05,0x7a4f28); for(let x=.4;x<W-.2;x+=.3) B(x,.88,D-.143,.018,1.5,.008,0x7a4f28);
      B(2.75,.012,f,4.9,.02,3.9,0xb5563c); B(2.75,.017,f,4.5,.02,3.5,0xd8a24a); B(2.75,.022,f,4.1,.02,3.1,0x8a3f35);
      B(.72,.24,f,.98,.3,2.3,0x6f7f4c); B(.31,.55,f,.26,.75,2.3,0x6f7f4c); for(const k of [-1,1]){ B(.72,.42,f+k*1.07,.98,.46,.2,0x6f7f4c); B(.82,.45,f+k*.48,.78,.16,.92,0x84955c); B(.52,.68,f+k*.68,.16,.4,.42,k>0?0xf1ede4:0xe07a3f); } solid(0,1.22,f-1.2,f+1.2);
      B(2.2,.38,f,.6,.05,1.1,wd); for(const a of [-.23,.23])for(const c of [-.45,.45]) B(2.2+a,.18,f+c,.05,.36,.05,wd); B(2.2,.43,f-.2,.2,.05,.3,0x0b4ea2); solid(1.9,2.5,f-.55,f+.55);
      B(4.4,.26,f,.5,.5,1.7,0x6d4726); B(4.45,.86,f,.46,.7,.96,0x2b2d34); B(4.21,.88,f-.08,.02,.52,.66,0x4b6785); for(const y of [.98,.82]) cyl(4.21,y,f+.37,.07,.03,0xb9bfc9); solid(4.15,4.68,f-.86,f+.86);
      // table de tennis
      const px=W-2.35; B(px,.76,f,1.52,.05,2.74,0x1f6f78); B(px,.787,f,.03,.005,2.74,0xffffff); for(const k of [-.745,.745]) B(px+k,.787,f,.03,.005,2.74,0xffffff); for(const k of [-1.355,1.355]) B(px,.787,f+k,1.52,.005,.03,0xffffff); B(px,.86,f,1.7,.14,.02,0xf1ede4); for(const a of [-.6,.6])for(const c of [-1.1,1.1]) B(px+a,.37,f+c,.06,.74,.06,0x3a3d47); cyl(px+.35,.8,f+.9,.17,.02,0xd92f27); B(px+.35,.8,f+1.03,.03,.02,.12,wd); b.add(G.ball,px-.2,.81,f+.7,.05,.05,.05,0xffffff); solid(px-.78,px+.78,f-1.4,f+1.4);
      // skis appuyés au mur
      for(const [z,c] of [[5.35,0x0b4ea2],[5.5,0x0b4ea2],[5.75,0xd92f27],[5.9,0xd92f27]]) B(W-.24,.92,z,.03,1.8,.09,c); solid(W-.36,W,5.25,6);
      hang('Sous-sol',.15,false,f,3,1.62,1.05,+L.id.slice(3)+99);
    }

    function storey(){
    const mid=r=>(r.x0+r.x1)/2, hallOp=r=>{ const w=r.x1-r.x0; if(r.t==='entree'||r.t==='escalier')return{c:mid(r),w:w-.5,h:2.35}; if(r.t==='salon')return{c:mid(r)+.4,w:2.4,h:2.3}; if(r.t==='cuisine'||r.t==='sam')return{c:mid(r),w:1.7,h:2.3}; return{c:mid(r),w:.95,h:2.1}; };
    const winOp=r=>r.t==='entree'?{c:mid(r),w:1.05,h:2.15,door:1}:r.t==='salon'?{c:mid(r),w:3,h:1.65,sill:.7}:r.t==='sdb'?{c:mid(r),w:.9,h:.7,sill:1.45}:r.t==='escalier'?{c:mid(r),w:.9,h:.9,sill:1.5}:r.t==='cuisine'?{c:mid(r)-.2,w:1.5,h:1,sill:1.15}:{c:mid(r),w:1.8,h:1.4,sill:.85};
    const F=l.rooms.filter(r=>r.s>0),K=l.rooms.filter(r=>r.s<0);
    wall(0,0,0,l.W,K.map(winOp),.22); wall(0,l.D,0,l.W,F.map(winOp),.22);
    const hallW={c:l.Db+HALL/2,w:.9,h:1.3,sill:.9}; wall(1,0,0,l.D,[hallW],.22); wall(1,l.W,0,l.D,[hallW],.22);
    wall(0,l.Db,0,l.W,K.map(hallOp),.12); wall(0,l.Db+HALL,0,l.W,F.map(hallOp),.12);
    for(const row of [F,K]) row.forEach((r,i)=>{ if(!i)return; const o=row[i-1].t==='cuisine'&&r.t==='sam'?[{c:r.z1-1.35,w:1.9,h:2.3}]:[]; wall(1,r.x0,r.z0,r.z1,o,.12); });
    // planchers et plafond
    floor(0,l.W,l.Db,l.Db+HALL,floorW,.55); for(const r of l.rooms) if(r.t!=='escalier') floor(r.x0,r.x1,r.z0,r.z1,/sdb|entree|cuisine/.test(r.t)?floorT:floorW,/sdb|entree|cuisine/.test(r.t)?.9:.55);
    b.box(l.W/2,H+.06,l.D/2,l.W+.3,.12,l.D+.3,0xffffff);

    for(const r of l.rooms){
      const w=r.x1-r.x0,d=r.z1-r.z0,s=r.s; // u: de gauche à droite, v: depuis le mur extérieur vers le couloir
      const X=u=>r.x0+u,Z=v=>s>0?r.z1-v:r.z0+v;
      const bx=(u,y,v,su,sy,sv,c,hit)=>{ b.box(X(u),y,Z(v),su,sy,sv,c); if(hit)solid(X(u-su/2),X(u+su/2),Z(v-sv/2),Z(v+sv/2)); };
      const cy=(u,y,v,q,h,c,B=b)=>B.add(G.cyl,X(u),y,Z(v),q,h,q,c), ba=(u,y,v,a,h,c,B=b)=>B.add(G.ball,X(u),y,Z(v),a,h,a,c);
      const lamp=(u,v)=>{cy(u,.02,v,.34,.04,0x3a3d47);cy(u,.8,v,.04,1.55,0x3a3d47);cy(u,1.62,v,.42,.34,0xffe6bd,glow);};
      const plant=(u,v)=>{cy(u,.2,v,.36,.4,0xf1ede4);for(let i=0;i<9;i++){const a=i*2.4;b.add(G.cone4,X(u)+Math.sin(a)*.17,.72+i%3*.16,Z(v)+Math.cos(a)*.17,.17,.75,.05,i%2?0x3f7f5a:0x2f6a4c,a,.42);}};
      const cham=c=>glow.add(G.cyl,X(w/2),H-.05,Z(d/2),.5,.08,.5,0xfff0d4);
      if(r.t!=='escalier') cham();
      const right=r.t==='sam'||r.t==='entree', tx=right?r.x1-(r.x1>l.W-.01?.125:.075):r.x0+(r.x0<.01?.125:.075); // mur d'accent = mur des photos
      if(r.t!=='escalier') b.box(tx,H/2+.065,(r.z0+r.z1)/2,.02,H-.14,d-.14,/salon|chambre|sam/.test(r.t)?L.accent:0xefe9df);
      if(r.t==='salon'){ const m=d/2;
        bx(w/2,.012,m,2.8,.02,2.5,0xe9e2d6); bx(w/2,.02,m,2.5,.02,2.2,L.accent);
        bx(.68,.24,m,.98,.3,2.3,0x59657d,1); bx(.27,.55,m,.26,.75,2.3,0x59657d); for(const k of [-1,1]){bx(.68,.42,m+k*1.07,.98,.46,.2,0x59657d);bx(.78,.45,m+k*.48,.78,.16,.92,0x6c7891);bx(.46,.68,m+k*.7,.16,.42,.44,k>0?0xd9a23f:0xf1ede4);}
        bx(w/2-.05,.4,m,.7,.06,1.2,0x9b6a3c,1); for(const a of [-.28,.28])for(const c of [-.5,.5])bx(w/2-.05+a,.19,m+c,.05,.38,.05,0x3a3d47); bx(w/2,.45,m+.2,.24,.04,.32,0xd92f27); cy(w/2,.5,m-.25,.12,.16,0xffffff);
        if(L.style==='canadienne'||L.style==='chalet'){ bx(w-.62,.02,m,1.1,.05,1.3,0x5b5a60); bx(w-.6,.62,m,.6,.72,.7,0x2b2d34,1); glow.box(X(w-.91),.62,Z(m),.03,.34,.44,0xff9a3d); for(const c of [-.25,.25])bx(w-.6,.14,m+c,.45,.26,.06,0x2b2d34); cy(w-.55,1.85,m,.16,1.75,0x2b2d34); }
        else { bx(w-.33,.28,m,.42,.42,1.9,0x9b6a3c,1); bx(w-.24,1.12,m,.07,.86,1.5,0x15171d); bx(w-.34,.52,m,.3,.05,.6,0x15171d); }
        lamp(.45,d/2-1.6); plant(w-.5,.55); }
      if(r.t==='cuisine'){ const c=L.accent,top=0xf6f4f0;
        bx(w/2-.35,.45,.42,w-1.0,.86,.62,c,1); bx(w/2-.35,.9,.43,w-.96,.05,.68,top); for(let u=.55;u<w-1;u+=.6){bx(u-.02,.47,.745,.54,.7,.02,c);bx(u+.17,.72,.765,.14,.02,.02,0xd9b45b);}
        bx(w/2-.2,.93,.42,.7,.03,.42,0x9aa1ad); bx(w/2-.2,1.08,.24,.04,.3,.04,0xb9bfc9); bx(w/2-.2,1.22,.34,.04,.04,.22,0xb9bfc9);
        bx(w-.47,.95,.46,.72,1.86,.68,0xc9ced6,1); bx(w-.47,1.25,.81,.7,.02,.02,0x7c838f); bx(w-.75,1.5,.83,.03,.4,.03,0x7c838f);
        const sx=.95; bx(sx,.47,.46,.62,.88,.66,0xe3e6eb); bx(sx,.93,.44,.6,.02,.5,0x22242b); bx(sx,.45,.8,.46,.34,.02,0x22242b); bx(sx,1.75,.38,.62,.12,.5,0x9aa1ad); bx(sx,2.2,.28,.28,.8,.28,0x9aa1ad);
        if(w/2+.95<w-.9) bx((w/2+.95+w-.86)/2,1.95,.3,w-.86-(w/2+.95),.8,.36,top);
        if(w>4.2){ bx(w/2,.45,2.15,1.7,.86,.7,0xf6f4f0,1); bx(w/2,.9,2.15,1.9,.06,.86,0x9b6a3c); for(const k of [-.45,.45]){cy(w/2+k,.62,2.78,.34,.06,0x9b6a3c);cy(w/2+k,.3,2.78,.06,.6,0x3a3d47);cy(w/2+k,H-.45,2.15,.02,.9,0x3a3d47);b.add(G.cone,X(w/2+k),H-.88,Z(2.15),.3,.2,.3,L.accent);ba(w/2+k,H-.99,2.15,.12,.12,0xffe6bd,glow);} ba(w/2+.1,.98,2.1,.34,.14,0xf1ede4); ba(w/2+.05,1.04,2.1,.1,.1,0xd92f27); ba(w/2+.15,1.04,2.13,.1,.1,0xe8a02f); } }
      if(r.t==='sam'){ const u=w/2+.15,v=d/2-.15; bx(u,.01,v,2.4,.02,2.6,0xe2dacb); bx(u,.74,v,1,.06,1.8,0x9b6a3c,1); for(const a of [-.4,.4])for(const c of [-.78,.78])bx(u+a,.36,v+c,.07,.72,.07,0x9b6a3c);
        for(const k of [-1,1])for(const c of [-.45,.45]){bx(u+k*.68,.46,v+c,.42,.05,.42,0xf6f4f0,1);bx(u+k*.87,.75,v+c,.04,.56,.4,0xf6f4f0);for(const a of [-.17,.17])for(const e of [-.17,.17])bx(u+k*.68+a,.22,v+c+e,.035,.44,.035,0x3a3d47);}
        cy(u,2.25,v,.02,.9,0x3a3d47); b.add(G.cone,X(u),1.86,Z(v),.62,.28,.62,L.roof); ba(u,1.74,v,.2,.14,0xffe6bd,glow); cy(u,.87,v,.14,.22,0x7c96b5); for(let i=0;i<5;i++)ba(u+Math.sin(i*1.3)*.09,1.05+i%2*.06,v+Math.cos(i*1.3)*.09,.1,.1,i%2?0xf2c84b:0xe8705a); }
      if(r.t==='chambre'){ const m=d/2,q=[0x5f86a8,0xb7553f,0x7f956c,0x8c7bab][(r.n||1)%4]; bx(1.5,.011,m,2.6,.02,2.6,0xeae4d8);
        bx(1.2,.22,m,2.05,.26,1.6,0x9b6a3c,1); bx(1.2,.45,m,2,.24,1.54,0xffffff); bx(1.48,.5,m,1.46,.2,1.62,q); bx(.16,.62,m,.09,1.05,1.7,0x9b6a3c); for(const k of [-.4,.4])bx(.5,.63,m+k,.36,.16,.6,0xffffff);
        for(const k of [-1.12,1.12]){bx(.36,.26,m+k,.42,.5,.42,0xf6f4f0,1);cy(.36,.62,m+k,.05,.24,0xd9b45b);cy(.36,.82,m+k,.25,.2,0xffe6bd,glow);}
        bx(w-.34,.45,m,.46,.88,1.4,0xf6f4f0,1); for(const y of [.22,.48,.74])for(const k of [-.35,.35]){bx(w-.575,y,m+k,.02,.22,.64,0xe6dfd2);bx(w-.6,y,m+k,.03,.03,.12,0xd9b45b);} bx(w-.12,1.55,m,.04,.9,.7,0xdfe9f5); if(w>3.8)plant(w-.5,.5); }
      if(r.t==='sdb'){ const c=0xffffff; bx(w-.5,.28,1.1,.76,.56,1.65,c,1); bx(w-.5,.565,1.1,.58,.02,1.45,0xd2e6f2); cy(w-.5,.72,.36,.05,.3,0xb9bfc9);
        bx(.42,.4,1.35,.55,.8,1.0,L.accent,1); bx(.42,.83,1.35,.6,.06,1.06,c); bx(.45,.87,1.35,.36,.02,.5,0xe4ebf2); cy(.2,.96,1.35,.04,.2,0xb9bfc9);
        bx(.45,.2,2.55,.55,.4,.36,c,1); bx(.2,.6,2.55,.2,.5,.44,c); bx(.48,.42,2.55,.5,.05,.4,0xf2f4f7); bx(w/2+.1,.012,2.2,.8,.02,.6,L.accent); }
      if(r.t==='bureau'){ bx(w/2,.74,.7,1.7,.05,.7,0x9b6a3c,1); for(const k of [-.78,.78])bx(w/2+k,.36,.7,.05,.72,.6,0x3a3d47); bx(w/2,1.05,.5,.72,.42,.04,0x15171d); bx(w/2,.82,.5,.08,.14,.06,0x15171d); bx(w/2,.775,.85,.5,.02,.16,0xe3e6eb); cy(w/2,.48,1.45,.5,.08,0x59657d); cy(w/2,.24,1.45,.06,.46,0x3a3d47); cy(w/2,.03,1.45,.55,.05,0x3a3d47); bx(w/2,.82,1.68,.46,.5,.06,0x59657d);
        bx(w-.28,1.05,d/2+.2,.34,2.1,1.5,0x9b6a3c,1); for(let y=0;y<5;y++){bx(w-.4,.25+y*.41,d/2+.2,.14,.36,1.4,0x6d4726);let v=-.62;while(v<.55){const q=.05+R()*.06,h=.2+R()*.1;bx(w-.44,.1+y*.41+h/2,d/2+.2+v,.16,h,q*.9,[0xd92f27,0x0b4ea2,0xf2c84b,0x3f7f6a,0xf1ede4,0xe07a3f][R()*6|0]);v+=q;}} }
      if(r.t==='entree'){ bx(w/2,.012,.75,1.1,.02,.7,0x5b6170); bx(.36,.24,2.1,.4,.46,1.1,0x9b6a3c,1); bx(.13,1.75,2.1,.05,.14,1.2,0x9b6a3c); [0xd92f27,0x0b4ea2,0xf2c84b].forEach((c,i)=>bx(.24,1.3,1.7+i*.4,.16,.85,.32,c)); for(const k of [0,.24])bx(.34,.55,1.9+k,.26,.18,.1,0x3a3d47); }
      if(r.t==='escalier'){ if(l.up) stairs(r.x0,r.x1,d,-1,0); else if(hasUp){ stairs(r.x0,r.x0+w/2,d,1,1); stairs(r.x0+w/2,r.x1,d,-1,iBase); } else stairs(r.x0,r.x1,d,-1,iBase); }
      if(r.t==='entree') acts.push({x:mid(r),z:r.z1-.5,r:1.6,dz:1,type:'exit',text:'Sortir de la maison'});
      // photos au mur
      if(r.t!=='escalier') hang(r.label,tx,right,(r.z0+r.z1)/2,d-.7,r.t==='chambre'?1.87:1.76,1.42,+L.id.slice(3)+Math.round(r.x0*7)+li);
    }
    }
  });
  // dehors: neige et épinettes
  const ex=new Builder(),R2=rng(31); for(let i=0;i<70;i++){const a=R2()*6.28,q=17+R2()*45,x=W0/2+Math.sin(a)*q,z=D/2+Math.cos(a)*q,s=1.3+R2()*1.6; ex.add(G.cyl,x,.4,z,.3,1.6,.3,0x5b4336); for(let k=0;k<4;k++){const w=s*(2.4-k*.55);ex.add(G.cone,x,s*(1+k*.85),z,w,s*1.5,w,0x2f5b50,k);ex.add(G.cone,x,s*(1.42+k*.85),z,w*.62,s*.85,w*.62,0xf5f7ff,k);}}
  const lam=new THREE.MeshLambertMaterial({vertexColors:true}); const outG=new THREE.Group(); for(const [x,z,w,d] of [[W0/2,-125,500,250],[W0/2,D+125,500,250],[-125,D/2,250,D],[W0+125,D/2,250,D]]) ex.box(x,-.5,z,w,.2,d,0xeef1fc); outG.add(ex.mesh(lam,false,false)); scene.add(outG);
  let lvl=0,want=0,k=0; const show=i=>{lvl=i;out.forEach((o,k)=>o.group.visible=k===i);const u=levels[i].base; outG.position.y=u?2.05:levels[i].up?-3:0; hemi.intensity=u?1.35:2.35; for(const [f,q] of fills)f.intensity=u?q*.5:q; for(const p of bulbs)p.intensity=u?9:0; sun.intensity=3.2; for(const p of spots)p.intensity=0;}; show(0);
  const disco=on=>{want=on?1:0;};
  const tick=(dt,beat,calm)=>{ k+=(want-k)*Math.min(1,dt*5); if(k<.002&&!want)k=0; const u=levels[lvl].base; U.uOn.value=u?k:0; if(!u||!ball)return;
    const pulse=calm?0:Math.exp(-(beat%1)*3.2), sp=(calm?.25:1)*k; U.uT.value+=dt*sp; U.uBeat.value=pulse*k; ball.ball.rotation.y-=dt*.75*sp; ball.ball.material.uniforms.uA.value=ball.ball.rotation.y; ball.beams.rotation.y-=dt*.2*sp; ball.beams.visible=k>.01; for(const c of ball.beams.children)c.material.opacity=k*.075;
    hemi.intensity=1.35-1.0*k; for(const [f,q] of fills)f.intensity=q*(.5-.4*k); sun.intensity=3.2*(1-.8*k); for(const p of bulbs)p.intensity=9*(1-.93*k);
    const T=U.uT.value; spots.forEach((p,i)=>{const a=T*.35+i*2.094;p.position.set(U.uPole.value.x+Math.sin(a)*3,1.7,U.uPole.value.z+Math.cos(a)*2.6);p.color.setHSL((i/3+T*.045)%1,1,.5);p.intensity=k*(6.5+2*pulse);}); };
  const ent=levels[0].rooms.find(r=>r.t==='entree'), esc=(k,from)=>{const a=out[k].acts.find(a=>a.to===from);return {x:a.x,z:levels[k].Db+HALL/2};}, height=(k,x,z)=>(out[k]?.zones||[]).reduce((m,q)=>Math.max(m,q.r?(Math.hypot(x-q.x,z-q.z)<q.r?q.h:0):x>q[0]&&x<q[1]&&z>q[2]&&z<=q[3]?q[4]:0),0),
    // h: hauteur actuelle des pieds; on monte une marche, pas le côté de la piste
    free=(k,x,z,R=.24,h=height(k,x,z))=>!!out[k]&&height(k,x,z)-h<.25&&x>0&&z>0&&x<levels[k].W&&z<levels[k].D&&!out[k].col.some(c=>(c[4]===undefined||h>c[4])&&x>c[0]-R&&x<c[1]+R&&z>c[2]-R&&z<c[3]+R);
  return {scene,levels:out,show,free,height,disco,tick,base:iBase,start:{x:(ent.x0+ent.x1)/2,z:ent.z1-.75},esc,rooms:levels.flatMap((l,i)=>l.rooms.filter(r=>r.t!=='escalier').map(r=>({...r,level:i}))),
    dispose(){scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){m.map?.dispose();m.dispose();}});sun.shadow.map?.dispose();}};
}
