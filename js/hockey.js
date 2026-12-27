/* Une partie de hockey: la logique seulement, sans affichage. x dans la longueur de la glace, z dans la largeur, en mètres.
   L'équipe 0 attaque vers +x. Quand quelqu'un embarque sur la glace, il remplace un joueur de l'équipe 0 (u). */
const cl=(v,m)=>v<-m?-m:v>m?m:v, hyp=Math.hypot, turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const MATCH=180;
export function makeMatch({hw,hd,cr,goal},rnd=Math.random){
  const P=[]; for(const t of [0,1]) for(const [hx,hz,gl] of [[-1.7,0],[-5,3.8],[-5,-3.8],[-(goal-.75),0,1]]){ const s=t?-1:1; P.push({t,s,gl:!!gl,hx:hx*s,hz:hz*s,x:hx*s,z:hz*s,vx:0,vz:0,a:s*Math.PI/2,i:P.length,cool:0,think:.5,weave:rnd()*6,swing:0}); }
  const U={user:true,t:0,s:1,x:0,z:0,vx:0,vz:0,fx:1,fz:0,cool:0,swing:0}, k={x:0,z:0,vx:0,vz:0}, st={score:[0,0],period:1,clock:300,shots:[0,0],goals:0}, G={P,U,st,puck:k,owner:null,on:null,flash:0,side:0,active:false};
  let pause=0, last=null, T=0; const say=(e,v)=>G.on?.(e,v), tip=p=>p.user?[p.x+p.fx*1.3-p.fz*.55,p.z+p.fz*1.3+p.fx*.55]:[p.x+Math.sin(p.a)*1.25+Math.cos(p.a)*.2,p.z+Math.cos(p.a)*1.25-Math.sin(p.a)*.2];
  const mates=p=>[...P.filter(o=>!o.gl&&!o.out&&o.t===p.t&&o!==p),...(G.active&&p.t===0&&!p.user?[U]:[])];
  const take=p=>{ G.owner=p; last=p; k.vx=k.vz=0; p.think=p.gl?.9:.35+rnd()*.5; };
  const fire=(p,dx,dz,v)=>{ const d=hyp(dx,dz)||1,[x,z]=tip(p); k.x=cl(x,hw-.3); k.z=cl(z,hd-.3); k.vx=dx/d*v+p.vx*.25; k.vz=dz/d*v+p.vz*.25; G.owner=null; last=p; p.cool=.45; p.swing=.28; };
  const passTo=(p,o)=>{ const [x,z]=tip(p),d=hyp(o.x-x,o.z-z),t=d/13; fire(p,o.x+o.vx*t*.8-x,o.z+o.vz*t*.8-z,11+d*.35); G.to=o; };
  const shotAt=(p,err)=>{ const [x,z]=tip(p),side=rnd()<.5?-1:1; st.shots[p.t]++; fire(p,p.s*(goal+.1)-x,side*(.45+rnd()*.42)+(rnd()-.5)*err-z,16+rnd()*4); };
  const faceoff=()=>{ G.owner=null; G.to=null; k.x=k.z=k.vx=k.vz=0; for(const p of P)p.cool=.2+rnd()*.3; U.cool=0; };
  G.join=()=>{ G.active=true; P[1].out=true; st.score=[0,0]; st.shots=[0,0]; st.period=1; st.clock=MATCH; pause=.6; faceoff(); };
  G.leave=()=>{ if(!G.active)return; G.active=false; const p=P[1]; Object.assign(p,{out:false,x:p.hx,z:p.hz,vx:0,vz:0}); if(G.owner===U)G.owner=null; st.clock=300; };
  // gestes de la personne: lancer (force de 0 à 1), passer ou demander la passe
  G.shoot=(f=0)=>{ if(!G.active||pause>0)return false; U.swing=.28; if(G.owner!==U){ const [x,z]=tip(U); if(hyp(k.x-x,k.z-z)<1.15&&G.owner&&G.owner.t){G.owner.cool=.7;take(U);say('steal');return true;} if(G.owner||hyp(k.x-x,k.z-z)>1.3)return false; }
    let dx=U.fx,dz=U.fz; const [x,z]=tip(U); if(dx>.15){ const at=z+dz/dx*(goal-x); if(Math.abs(at)<1.9&&goal-x<16){const c=cl(at,.78);dx=goal-x;dz=c-z;} } st.shots[0]++; fire(U,dx,dz,17+13*f); return true; };
  G.pass=()=>{ if(!G.active||pause>0)return false; const o=G.owner; if(o&&!o.user&&o.t===0){passTo(o,U);return true;} if(o!==U)return false; const m=mates(U).map(p=>{const dx=p.x-U.x,dz=p.z-U.z,d=hyp(dx,dz)||1;return [p,(dx*U.fx+dz*U.fz)/d-d*.015];}).sort((a,b)=>b[1]-a[1])[0]; if(!m)return false; U.swing=.2; passTo(U,m[0]); return true; };

  // la rondelle rebondit sur la bande (coins ronds), les poteaux, les filets et les gardiens
  function slide(dt){ const n=Math.max(1,Math.ceil(hyp(k.vx,k.vz)*dt/.12)),h=dt/n; for(let q=0;q<n;q++){ const x0=k.x; k.x+=k.vx*h; k.z+=k.vz*h; const f=Math.exp(-h*.42); k.vx*=f; k.vz*=f;
      const bounce=(nx,nz,d,e)=>{k.x+=nx*d;k.z+=nz*d;const v=k.vx*nx+k.vz*nz;if(v<0){k.vx-=v*(1+e)*nx;k.vz-=v*(1+e)*nz;}};
      for(const s of [-1,1]){ const g=s*goal; if((g-x0)*s>0&&(k.x-g)*s>=0&&Math.abs(k.z)<.9){score(s>0?0:1);return;}
        for(const z of [-.95,.95]){const dx=k.x-g,dz=k.z-z,d=hyp(dx,dz);if(d<.17&&d>0)bounce(dx/d,dz/d,.17-d,.6);}
        const u=(k.x-g)*s; if(u>0&&u<1.08&&Math.abs(k.z)<1.08){ const a=1.08-Math.abs(k.z),b=1.08-u; if(a<b)bounce(0,Math.sign(k.z)||1,a,.4); else bounce(s,0,b,.4); } }
      const ax=Math.abs(k.x)-hw+cr,az=Math.abs(k.z)-hd+cr,m=cr-.2,sx=Math.sign(k.x),sz=Math.sign(k.z); if(ax>0&&az>0){const d=hyp(ax,az);if(d>m)bounce(-sx*ax/d,-sz*az/d,d-m,.62);} else {if(ax>m)bounce(-sx,0,ax-m,.62);if(az>m)bounce(0,-sz,az-m,.62);}
      for(const p of P)if(p.gl&&p.cool<=0){ const dx=k.x-p.x,dz=k.z-p.z,d=hyp(dx,dz); if(d<.52&&d>0){ const v=hyp(k.vx,k.vz); if(v>9&&k.vx*p.s<0)say('save',{by:last,gl:p}); if(v<9||rnd()<.45){take(p);return;} bounce(dx/d,dz/d,.52-d,.35); k.vz+=(rnd()-.5)*5; } } } }
  function score(t){ st.score[t]++; st.goals++; G.flash=2.6; G.side=t?0:1; pause=2.6; G.owner=null; k.vx*=.05; k.vz*=.05; k.x=Math.sign(k.x)*(goal+.45); say('goal',{t,by:last}); }

  G.tick=(dt,u)=>{ if(!(dt>0))return; T+=dt; G.flash=Math.max(0,G.flash-dt);
    if(u&&!G.active)G.join(); else if(!u&&G.active)G.leave(); if(u)Object.assign(U,{x:u.x,z:u.z,vx:u.vx,vz:u.vz,fx:u.fx,fz:u.fz}); U.cool-=dt; U.swing-=dt; for(const p of P){p.cool-=dt;p.swing-=dt;}
    if(pause>0){ pause-=dt; if(pause<=0&&G.flash>0||pause<=0)faceoff(); }
    else { st.clock-=dt; if(st.clock<=0){ if(G.active){say('end',{score:[...st.score],shots:[...st.shots]});st.score=[0,0];st.shots=[0,0];st.clock=MATCH;pause=3;faceoff();} else {st.clock=300;if(++st.period>3){st.period=1;st.score=[0,0];}} } }
    const o=G.owner, near=[0,1].map(t=>P.filter(p=>p.t===t&&!p.gl&&!p.out).map(p=>[p,hyp(p.x-k.x,p.z-k.z)]).sort((a,b)=>a[1]-b[1])[0]), du=G.active?hyp(U.x-k.x,U.z-k.z):99;
    for(const p of P){ if(p.out)continue; let tx,tz,mx=5.9; const attack=o&&o.t===p.t;
      if(p.gl){ mx=3.1; tx=p.hx; const danger=Math.abs(k.x-p.hx)<9; tz=cl(k.z*(danger?.62:.3),.72); if(danger&&k.vx*p.s<-6){const t=(p.hx-k.x)/k.vx;tz=cl(k.z+k.vz*t,.74);mx=2.5;} if(!o&&hyp(k.x-p.x,k.z-p.z)<1.7&&hyp(k.vx,k.vz)<5){tx=k.x;tz=k.z;} }
      else if(pause>0){ tx=p.hx;tz=p.hz; }
      else if(p===o){ mx=5.3; tx=p.s*(goal-2.6); tz=Math.sin(T*.9+p.weave)*hd*.55*(Math.abs(tx-p.x)>6?1:.45); for(const q of P)if(q.t!==p.t&&!q.gl&&!q.out){const dx=q.x-p.x,dz=q.z-p.z,d=hyp(dx,dz);if(d<3.2&&dx*p.s>-.5)tz-=(Math.sign(dz)||1)*(3.2-d)*1.6;} }
      else if(attack){ const lane=p.hz||3.4*(o.z>0?-1:1); tx=cl(k.x+p.s*(2.8+Math.sin(T*.5+p.i)*2),goal-2.4); tz=cl(lane*1.05+Math.cos(T*.43+p.i*1.7)*1.4,hd-1.4); }
      else if(near[p.t][0]===p&&!(p.t===0&&du<near[0][1]-.6)){ mx=6.3; tx=k.x+k.vx*.3; tz=k.z+k.vz*.3; if(o){tx-=p.s*.5;} }
      else { tx=cl(k.x*.55+p.hx*.75,goal-2); tz=cl(p.hz*.7+k.z*.4+Math.cos(T*.4+p.i)*1.2,hd-1.4); }
      const q=Math.min(1,dt*(p.gl?9:2.6)); p.vx+=(cl((tx-p.x)*(p.gl?6:2.2),mx)-p.vx)*q; p.vz+=(cl((tz-p.z)*(p.gl?6:2.2),mx)-p.vz)*q;
      const off=(o,r,f)=>{const dx=p.x-o.x,dz=p.z-o.z,d=hyp(dx,dz)||1;if(d<r){p.vx+=dx/d*(r-d)*f*dt;p.vz+=dz/d*(r-d)*f*dt;}}; for(const b of P)if(b!==p&&!b.out&&!p.gl)off(b,1.35,20); if(G.active&&!p.gl)off(U,1.3,26);
      const v=hyp(p.vx,p.vz); if(v>mx){p.vx*=mx/v;p.vz*=mx/v;} p.x+=p.vx*dt; p.z+=p.vz*dt; const ax=Math.abs(p.x)-hw+cr,az=Math.abs(p.z)-hd+cr,m=cr-.5; if(ax>0&&az>0){const d=hyp(ax,az);if(d>m){p.x-=Math.sign(p.x)*ax/d*(d-m);p.z-=Math.sign(p.z)*az/d*(d-m);}} else {p.x=cl(p.x,hw-.5);p.z=cl(p.z,hd-.5);}
      if(!p.gl)for(const s of [-1,1]){const u=(p.x-s*goal)*s;if(u>-.35&&u<1.35&&Math.abs(p.z)<1.35){if(1.35-Math.abs(p.z)<u+.35)p.z=(Math.sign(p.z)||1)*1.35;else p.x=s*(goal-.35);}}
      const want=p.gl||v<.7?Math.atan2(k.x-p.x,k.z-p.z):Math.atan2(p.vx,p.vz); p.a+=turn(p.a,want)*Math.min(1,dt*(p===o?6:8)); p.v=v; }
    if(o){ const [x,z]=tip(o),f=Math.min(1,dt*(o.user?16:11)),w=o.user||o.gl?0:Math.sin(T*7)*.12; k.x+=(cl(x,hw-.25)-k.x)*f; k.z+=(cl(z+w,hd-.25)-k.z)*f; k.vx=o.vx; k.vz=o.vz; if(pause>0)return;
      // on se fait voler la rondelle quand un adversaire la touche
      const thieves=o.gl?[]:[...P.filter(p=>p.t!==o.t&&!p.gl&&!p.out&&p.cool<=0),...(G.active&&o.t===1&&U.cool<=0?[U]:[])]; for(const p of thieves){ const [a,b]=tip(p),d=Math.min(hyp(a-k.x,b-k.z),hyp(p.x-k.x,p.z-k.z)); if(d<.95&&rnd()<dt*(p.user?4.5:o.user?1.15:1.3)){ o.cool=.8; if(p.user||rnd()<.5){take(p);if(p.user)say('steal');} else {G.owner=null;k.vx=(rnd()-.5)*9;k.vz=(rnd()-.5)*9;last=p;} if(o.user)say('lost'); return; } }
      if(!o.user&&(o.think-=dt)<0){ o.think=.25+rnd()*.35; const m=mates(o); if(o.gl){const f=m.sort((a,b)=>hyp(b.x-k.x,b.z-k.z)-hyp(a.x-k.x,a.z-k.z));if(f.length)passTo(o,f[Math.floor(rnd()*Math.min(2,f.length))]);return;}
        const dg=hyp(o.s*goal-o.x,o.z), press=P.some(p=>p.t!==o.t&&!p.gl&&!p.out&&hyp(p.x-o.x,p.z-o.z)<2)||G.active&&o.t===1&&hyp(U.x-o.x,U.z-o.z)<2; if(dg<9.5&&(goal-o.x*o.s)>1.5&&rnd()<(dg<5?.75:.34))shotAt(o,dg*.11); else if(rnd()<(press?.42:.13)){const f=m.filter(p=>(p.x-o.x)*o.s>-4);const w=f.find(p=>p.user);if(w&&rnd()<.6)passTo(o,w);else if(f.length)passTo(o,f[Math.floor(rnd()*f.length)]);} } }
    else if(pause<=0){ slide(dt); if(G.owner||pause>0)return; const sp=hyp(k.vx,k.vz), c=[...P.filter(p=>!p.gl&&!p.out&&p.cool<=0),...(G.active&&U.cool<=0?[U]:[])].map(p=>{const [a,b]=tip(p);return [p,Math.min(hyp(a-k.x,b-k.z),hyp(p.x-k.x,p.z-k.z)*1.1)];}).filter(([p,d])=>d<(p.user?1.05:p===G.to?.9:.75)).sort((a,b)=>a[1]-b[1])[0]; if(c&&(sp<9||c[0]===G.to||c[0].user||rnd()<dt*(sp<15?6:2.5))){G.to=null;take(c[0]);if(c[0].user)say('got');} } };
  return G; }
