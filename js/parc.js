import * as THREE from 'three';
import { G, canvasTex } from './build.js';
import { MAT } from './matter.js';
/* Le parc à neige du mont Saint-Flocon: tremplins sculptés, caisses et rails. d = distance depuis le sommet, z = largeur; a = angle du module dans la pente. */
const X0=775, PI=Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), sm=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
// tracé du parc, entre la piste verte et la bleue
const PTS=[[-20,-10],[26,-11],[52,-16],[80,-15],[110,-17],[150,-25],[180,-31],[202,-32],[228,-25.5],[262,-12],[285,-6],[330,-4],[380,-4]];
const line=d=>{ let i=1; while(i<PTS.length-2&&d>PTS[i+1][0])i++; const p=PTS[i],q=PTS[i+1],w=q[0]-p[0],t=clamp((d-p[0])/w,0,1),g=(a,b)=>(b[1]-a[1])/(b[0]-a[0]),m0=g(PTS[i-1],q)*w,m1=g(p,PTS[Math.min(PTS.length-1,i+2)])*w; return (2*t**3-3*t*t+1)*p[1]+(t**3-2*t*t+t)*m0+(3*t*t-2*t**3)*q[1]+(t**3-t*t)*m1; };
export const PARK={name:'Parc à neige',kind:'à tricks',park:true,color:'#e07a1f',w:8.5,c:line};
const BLUE=0x1f6fd0, RED=0xd92f27, ORA=0xf07a2c, YEL=0xf2c84b, DARK=0x23262f;

// L: longueur, W: demi-largeur, H: hauteur du bout
const tilt=(c,d)=>Math.atan((c(d+2)-c(d-2))/4), on=(r,d,o)=>({d,z:r.c(d),a:tilt(r.c,d),...o});
export function modules(RUNS){ const K=[on(PARK,64,{L:8,W:3.0,H:1.5,name:'Petit'}),on(PARK,120,{L:10,W:3.3,H:2.6,name:'Moyen'}),on(PARK,203,{L:12,W:3.7,H:3.9,name:'Géant'}),on(RUNS[0],205,{L:8.5,W:3,H:1.8}),on(RUNS[2],184,{L:8.5,W:3,H:1.9}),on(RUNS[2],238,{L:9,W:3,H:2.2})], R=[];
  const rail=(d,o,q)=>{ const b=on(PARK,d,{}),ca=Math.cos(b.a),sa=Math.sin(b.a),r={arch:0,...q,a:b.a,ca,sa,d:b.d-sa*o,z:b.z+ca*o}; R.push(r); const k={d:r.d-ca*3.2,z:r.z-sa*3.2,a:b.a,L:3.2,W:q.box?.95:.8,H:q.h,rail:r}; K.push(k); };
  rail(94,-3.3,{len:9,h:.42,box:1,hw:1.15,name:'box',col:BLUE}); rail(94,3.3,{len:10,h:.50,hw:.95,name:'rail',col:YEL}); rail(171,-3.6,{len:14,h:.46,box:1,hw:1.15,name:'box',col:ORA}); rail(171,3.2,{len:12,h:.50,arch:1.15,hw:.95,name:'rail arc-en-ciel',col:RED});
  for(const k of K){k.ca=Math.cos(k.a);k.sa=Math.sin(k.a);} return {K,R}; }
export const local=(f,d,z)=>[(d-f.d)*f.ca+(z-f.z)*f.sa,(z-f.z)*f.ca-(d-f.d)*f.sa];
// profil: courbe qui monte jusqu'au bout; devant un rail, elle finit à plat
export const rise=(k,u)=>k.rail?k.H*u*u*(3-2*u):k.H*u*u;

export function buildParc({m,g,ground,sign,cold,solids,K,R}){ const gx=d=>X0-d, at=(f,al,ac)=>{const d=f.d+f.ca*al-f.sa*ac,z=f.z+f.sa*al+f.ca*ac;return [gx(d),z];}, gy=(f,al,ac)=>{const [x,z]=at(f,al,ac);return ground(x,z);}; m.when(32);
  for(const r of R){ const y0=gy(r,0,0)+r.h,y1=gy(r,r.len,0)+r.h; r.y=t=>y0+(y1-y0)*t+r.arch*Math.sin(PI*t); r.dy=t=>((y1-y0)+r.arch*PI*Math.cos(PI*t))/r.len; }
  const pt=(f,al,ac,y)=>{const [x,z]=at(f,al,ac);return [x,y,z];};
  for(const k of K){ const sk=u=>.25+rise(k,u)*.85, mini=!!k.rail, N=mini?8:16;
    // dessus et flancs d'un seul tenant, puis le mur du bout
    m.as(0); m.grid(N,14,(p,v)=>{ const u=(p+1)/2,a=Math.abs(v),s=Math.sign(v),h=rise(k,u); let w,y; if(a<=.72){w=a/.72*k.W;y=h;} else {const q=(a-.72)/.28;w=k.W+q*sk(u);y=h*(1-q*q*(3-2*q))-.10*q;} return pt(k,u*k.L,s*w,gy(k,u*k.L,s*w)+y+.02); },0xf5f7ff,true);
    m.grid(10,5,(v,p)=>{ const q=(p+1)/2,w=v*(k.W+q*.25*k.H+(Math.abs(v)>.99?q*.1:0)); const al=k.L+q*(.16+k.H*.22); return pt(k,al,w,gy(k,al,w)+k.H*(1-q)-.08*q+.02); },0xf5f7ff);
    for(const e of [-1,1]) m.grid(6,4,(p,q)=>{ const a=(p+1)/2,b=(q+1)/2,w=e*(k.W+a*sk(1)*(1-b*.6)),al=k.L+b*(.16+k.H*.22)*(1-a*.5),h=k.H*(1-a*a*(3-2*a))*(1-b)-.08*b; return pt(k,al,w,gy(k,al,w)+h+.015); },0xf5f7ff,e<0);
    if(mini)continue;
    // lignes de colorant bleu: le bout, les bords et deux repères d'élan
    const strip=(u0,u1,w0,w1,c)=>{ m.grid(4,10,(p,v)=>{const u=u0+(u1-u0)*(p+1)/2,w=w0+(w1-w0)*(v+1)/2;return pt(k,u*k.L,w,gy(k,u*k.L,w)+rise(k,u)+.045);},c,true); };
    strip(1-.34/k.L,1,-k.W,k.W,BLUE); for(const u of [.45,.72])strip(u,u+.16/k.L,-k.W,k.W,0x6fa8e8); for(const e of [-1,1])strip(.12,1,e*k.W-(e>0?.16:0),e*k.W+(e>0?0:.16),0x6fa8e8);
    // fanions souples au bout, et le nom du tremplin
    for(const e of [-1,1]){ const [x,z]=at(k,k.L-.3,e*(k.W+.45)),y=ground(x,z)+k.H*.7; m.as(0); m.add(G.cyl,x,y+.8,z,.05,1.9,.05,DARK); m.box(x,y+1.42,z-e*.26,.03,.52,.5,e>0?RED:ORA); }
    if(k.name){ const [x,z]=at(k,-1.5,-(k.W+2.0)),y=ground(x,z),s=sign(k.name,x+.06,y+1.75,z,PI/2,1.9,.62,{Petit:'#1f9d55',Moyen:'#0b4ea2','Géant':'#14161c'}[k.name]); g.add(s); cold.push(s); m.box(x-.02,y+.8,z,.08,1.7,.08,DARK); solids.push({x,z,r:.12,cold:true}); } }
  for(const r of R){ const col=r.col, Y=al=>r.y(al/r.len), n=r.arch?18:Math.round(r.len), ry=Math.atan2(r.sa,r.ca), seg=(a,b,o,dy,w,h,c,mat)=>{ const p=pt(r,a,o,Y(a)+dy),q=pt(r,b,o,Y(b)+dy),l=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]); m.as(mat); m.box((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,l+.02,h,w,c,-Math.atan2(q[2]-p[2],q[0]-p[0]),0,Math.asin((q[1]-p[1])/l)); };
    for(let i=0;i<n;i++){ const a=r.len*i/n,b=r.len*(i+1)/n; if(r.box){ seg(a,b,0,-.03,1.0,.06,0xeef2f8,MAT.vinyl); for(const e of [-1,1]){seg(a,b,e*.52,-.03,.06,.08,col,MAT.metal);seg(a,b,e*.47,-.27,.04,.42,i%2?col:DARK,0);} } else { seg(a,b,0,-.045,.10,.09,col,MAT.metal); } }
    if(r.box){ for(const al of [.02,r.len-.02])for(let q=0;q<1;q++){ const p=pt(r,al,0,Y(al)-.27); m.as(0).box(p[0],p[1],p[2],.05,.44,.98,col,ry); } }
    else for(let al=.8;al<r.len;al+=(r.len-1.6)/(r.arch?4:3)){ const p=pt(r,al,0,0),y=ground(p[0],p[2]),t=Y(al)-.08; m.as(MAT.metal); m.box(p[0],(y+t)/2-.1,p[2],.09,t-y+.2,.09,DARK); m.box(p[0],y+.10,p[2],.10,.07,.9,DARK,ry); } }
  // porche du parc
  { const d=41,z=PARK.c(d),x=gx(d),y=ground(x,z),hw=6; m.as(0); for(const e of [-1,1]){ const pz=z+e*hw,py=ground(x,pz); m.box(x,(py+y+5.2)/2-.2,pz,.5,y+5.8-py,.5,DARK); for(let i=0;i<5;i++)m.box(x,py+.7+i*1.0,pz,.53,.34,.53,[ORA,YEL,BLUE][i%3]); solids.push({x,z:pz,r:.42,cold:true}); } m.box(x,y+5.0,z,.44,.34,hw*2+.5,DARK);
    const t=canvasTex(1536,300,(q,W,h)=>{ q.fillStyle='#14161c';q.fillRect(0,0,W,h); const c=['#e07a1f','#f2c84b','#1f6fd0']; c.forEach((v,i)=>{q.fillStyle=v;q.beginPath();q.moveTo(0+i*58,h);q.lineTo(120+i*58,0);q.lineTo(170+i*58,0);q.lineTo(50+i*58,h);q.fill();q.beginPath();q.moveTo(W-i*58,0);q.lineTo(W-120-i*58,h);q.lineTo(W-170-i*58,h);q.lineTo(W-50-i*58,0);q.fill();}); q.fillStyle='#fff';q.textAlign='center';q.font='900 128px Overpass,Arial';q.fillText('Parc à neige',W/2,150,900);q.font='700 62px Overpass,Arial';q.fillStyle='#f2c84b';q.fillText('Tremplins, rails et tricks',W/2,238,900); }), o=new THREE.Mesh(new THREE.BoxGeometry(9.2,1.8,.16),new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.3})); o.position.set(x,y+6.05,z); o.rotation.y=PI/2; o.castShadow=true; g.add(o); cold.push(o); }
  m.as(0).when(0); }
