import * as THREE from 'three';
import { warm } from './matter.js';
/* Sauter et grimper. Les surfaces sont lues dans les maillages eux-mêmes: on garde les triangles autour du joueur, rangés par cases,
   puis on demande « quel est le plancher ici ? » ou « est-ce que le corps passe ? ». Tout ce qui se voit peut donc servir d'appui. */
const CELL=.8, N=28, R=CELL*N/2, FLAT=.64; // FLAT: au-delà de 50 degrés, on glisse
export function makeSurface(){
  const cells=Array.from({length:N*N},()=>[]); let T=[], ox=0, oz=0, at=null, still=[];
  const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),M=new THREE.Matrix4(),S=new THREE.Sphere();
  const lim=v=>v<0?0:v>=N?N-1:v;
  const tri=(ax,ay,az,bx,by,bz,cx,cy,cz)=>{ const x0=Math.min(ax,bx,cx),x1=Math.max(ax,bx,cx),z0=Math.min(az,bz,cz),z1=Math.max(az,bz,cz); if(x1<ox||z1<oz||x0>ox+2*R||z0>oz+2*R)return;
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,ny=uz*vx-ux*vz; if(Math.abs(ny)<1e-5)return; const nx=uy*vz-uz*vy,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz); if(Math.abs(ny)/l<.02)return;
    const k=T.length; T.push(ax,az,bx,bz,cx,cz,-nx/ny,-nz/ny,ay+(nx*ax+nz*az)/ny,ny/l); // y = a·x + b·z + c
    for(let j=lim(Math.floor((z0-oz)/CELL)),j1=lim(Math.floor((z1-oz)/CELL));j<=j1;j++)for(let i=lim(Math.floor((x0-ox)/CELL)),i1=lim(Math.floor((x1-ox)/CELL));i<=i1;i++)cells[j*N+i].push(k); };
  const mesh=(g,mat)=>{ const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count; if(!p.isInterleavedBufferAttribute&&p.array.constructor===Float32Array){ // chemin rapide: triangles déjà en coordonnées du monde ou presque
      const s=warm()&&g.attributes.aMat?.array,a=p.array,e=mat.elements,id=e[0]===1&&e[10]===1&&!e[12]&&!e[13]&&!e[14]&&!e[2]&&e[5]===1; const I=ix&&ix.array; for(let t=0;t<n;t+=3){ const i=(I?I[t]:t)*3,j=(I?I[t+1]:t+1)*3,k=(I?I[t+2]:t+2)*3; if(s){const q=s[i/3*4];if(q===11||q>31&&q<64)continue;} if(id){const x=a[i],z=a[i+2];if(x<ox-60||x>ox+2*R+60||z<oz-60||z>oz+2*R+60)continue;tri(a[i],a[i+1],a[i+2],a[j],a[j+1],a[j+2],a[k],a[k+1],a[k+2]);} else {A.fromArray(a,i).applyMatrix4(mat);B.fromArray(a,j).applyMatrix4(mat);C.fromArray(a,k).applyMatrix4(mat);tri(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z);} } return; }
    for(let i=0;i<n;i+=3){ const q=j=>ix?ix.getX(j):j; A.fromBufferAttribute(p,q(i)).applyMatrix4(mat);B.fromBufferAttribute(p,q(i+1)).applyMatrix4(mat);C.fromBufferAttribute(p,q(i+2)).applyMatrix4(mat);tri(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z); } };
  const close=(g,mat)=>{ if(!g.boundingSphere)g.computeBoundingSphere(); S.copy(g.boundingSphere).applyMatrix4(mat); return Math.abs(S.center.x-ox-R)<S.radius+R&&Math.abs(S.center.z-oz-R)<S.radius+R; };
  const shows=o=>{ for(;o;o=o.parent)if(!o.visible)return false; return true; };
  const list=root=>{ const out=[]; const go=o=>{ if(o.userData.soft)return; if(o.isMesh&&(!o.isInstancedMesh||o.userData.step))out.push(o); o.children.forEach(go); }; go(root); return out; };
  // parcourt les triangles au-dessus et au-dessous d'un point
  const each=(x,z,f)=>{ const i=Math.floor((x-ox)/CELL),j=Math.floor((z-oz)/CELL); if(i<0||j<0||i>=N||j>=N)return; for(const k of cells[j*N+i]){ const ax=T[k],az=T[k+1],bx=T[k+2],bz=T[k+3],cx=T[k+4],cz=T[k+5],p=(bx-ax)*(z-az)-(bz-az)*(x-ax),q=(cx-bx)*(z-bz)-(cz-bz)*(x-bx),r=(ax-cx)*(z-cz)-(az-cz)*(x-cx); if((p<-1e-6||q<-1e-6||r<-1e-6)&&(p>1e-6||q>1e-6||r>1e-6))continue; f(T[k+6]*x+T[k+7]*z+T[k+8],T[k+9],k); } };
  const ring=(r,n,o=0)=>Array.from({length:n},(_,i)=>[Math.sin(i/n*6.2832+o)*r,Math.cos(i/n*6.2832+o)*r]), FEET=[[0,0],...ring(.16,4,.4)], BODY=[[0,0],...ring(.12,4),...ring(.25,8,.2)], SLIM=[[0,0],...ring(.12,5)];
  const api={ stale:true, get size(){return T.length/10;},
    fix(root){ still=list(root); }, more(l){ still.push(...l); api.stale=true; }, // ce qui ne bouge pas
    sync(x,z,extra=[],visibleOnly=true){ if(!api.stale&&at&&Math.hypot(x-at[0],z-at[1])<4.5)return false; api.stale=false; at=[x,z]; ox=x-R; oz=z-R; T=[]; for(const c of cells)c.length=0;
      for(const o of [...still,...extra.flatMap(list)]){ if(visibleOnly&&!shows(o))continue; if(o.isInstancedMesh){ for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);M.premultiply(o.matrixWorld);if(close(o.geometry,M))mesh(o.geometry,M);} continue; } if(o.parent&&o.matrixAutoUpdate)o.updateWorldMatrix(true,false); if(close(o.geometry,o.matrixWorld))mesh(o.geometry,o.matrixWorld); } return true; },
    covers:(x,z)=>x>ox+.5&&z>oz+.5&&x<ox+2*R-.5&&z<oz+2*R-.5,
    // plancher le plus haut sous `max`; une pente raide compte seulement sous `steep`, et on en glisse
    floor(x,z,max,steep=max){ let y=-1e9,s=null; FEET.forEach(([u,v],i)=>each(x+u,z+v,(h,n,k)=>{ if(n>=FLAT?h<=max&&h>y:!i&&n>.2&&h<=steep&&h>y){y=h;s=n>=FLAT?null:k;} })); return y<-1e8?null:s===null?{y}:{y,sx:-T[s+6],sz:-T[s+7]}; },
    ceil(x,z,y){ let m=1e9; each(x,z,(h,n)=>{if(n<0&&h>y&&h<m)m=h;}); return m; },
    // le corps touche-t-il quelque chose entre la marche et la tête, ou se trouve-t-il dans un volume plein ?
    blocked(x,z,feet,step=.35,head=1.6,slim=false){ for(const [u,v] of slim?SLIM:BODY){ let m=1e9,up=false,hit=false; each(x+u,z+v,(h,n)=>{ if(h>feet+step){ if(h<feet+head)hit=true; if(h<m){m=h;up=n>0;} } }); if(hit||up)return true; } return false; },
    // à quel point le corps est pris dans quelque chose: 0 = libre; le centre compte plus que le tour
    hits(x,z,feet,step=.35,head=1.6){ let t=0; BODY.forEach(([u,v],i)=>{ let m=1e9,up=false,hit=false; each(x+u,z+v,(h,n)=>{ if(h>feet+step){ if(h<feet+head)hit=true; if(h<m){m=h;up=n>0;} } }); if(hit||up)t+=i?1:9; }); return t; },
    inside(x,z,y){ let m=1e9,up=false; each(x,z,(h,n)=>{if(h>y&&h<m){m=h;up=n>0;}}); return up; },
    // rebord à attraper devant soi: assez plat, dégagé, entre les genoux et le bout des bras
    ledge(x,z,dx,dz,feet,reach,step,head,ok){ for(const d of [.3,.5,.7,.9,1.15]){ const px=x+dx*d,pz=z+dz*d; let y=-1e9; each(px,pz,(h,n)=>{if(n>=FLAT&&h>feet+step&&h<=feet+reach&&h>y)y=h;}); if(y>-1e8&&(!ok||ok(px,pz,y))&&!api.blocked(px,pz,y,step,head,true))return {x:px,z:pz,y}; } return null; } };
  return api; }

/* Un pas de marche, de saut ou d'escalade. o: {x,z,y,vy,ux,uz,air,climb}; (mx,mz): déplacement voulu; E: règles du lieu {jump,reach,step,head,floor(o),can(o,x,z),surf}. Rend 'jump', 'land' ou 'grab' quand il se passe quelque chose. */
export const GRAV=14;
export function walkStep(o,mx,mz,dt,E,ask){ let ev=null;
  if(o.y==null){ o.y=.6; const f=E.floor(o); o.y=f.y; o.vy=o.ux=o.uz=o.air=0; o.climb=null; o.cy=o.y; } if(dt<=0)return ev;
  if(o.climb){ const c=o.climb; c.t=Math.min(1,c.t+dt/c.d); const k=c.t*c.t*(3-2*c.t); o.y=c.y0+(c.y1-c.y0)*(1-(1-c.t)**2); o.x=c.x0+(c.x1-c.x0)*k*k; o.z=c.z0+(c.z1-c.z0)*k*k; if(c.t>=1){o.climb=null;o.air=o.vy=0;o.y=c.y1;} return ev; }
  const wx=mx/dt,wz=mz/dt,k=o.air?1-Math.exp(-dt*(wx||wz?3.2:.7)):1; // en l'air on garde son élan
  o.ux+=(wx-o.ux)*k; o.uz+=(wz-o.uz)*k;
  if(ask&&(!o.air||o.air<.12&&o.vy<=0)){ o.vy=E.jump; o.air=.001; o.low=o.y; ev='jump'; }
  const bx=o.x,bz=o.z,n=Math.max(1,Math.ceil(Math.hypot(o.ux,o.uz)*dt/.12)),h=dt/n; for(let i=0;i<n;i++){ if(E.can(o,o.x+o.ux*h,o.z))o.x+=o.ux*h;else if(o.air)o.ux*=.2; if(E.can(o,o.x,o.z+o.uz*h))o.z+=o.uz*h;else if(o.air)o.uz*=.2; }
  // pris entre deux tablettes ou dans un décor après une escalade: si plus rien ne bouge, on s'en dégage dans la direction voulue (jamais à travers un mur)
  { const want=Math.hypot(wx,wz); o.slip=Math.max(0,(o.slip||0)-dt); o.held=want>.5&&Math.hypot(o.x-bx,o.z-bz)<want*dt*.1&&E.surf.hits(o.x,o.z,o.y,E.step,E.head)?(o.held||0)+dt:0; if(o.held>.25){o.slip=.6;o.held=0;} }
  if(o.air){ o.air+=dt; o.vy=Math.max(-24,o.vy-GRAV*dt); let y=o.y+o.vy*dt; if(o.vy>0){ const c=E.surf.ceil(o.x,o.z,o.y+1.2)-1.75; if(y>c&&c>o.y-.6){y=Math.max(Math.min(o.y,c),o.y-.05);o.vy=0;ev='bump';} }
    const f=E.floor(o); if(o.vy<=0&&y<=f.y){ o.hit=-o.vy; o.y=f.y; o.vy=0; o.air=0; ev='land'; } else { o.y=y; const w=Math.hypot(mx,mz); if(o.air>.12&&w>1e-5&&o.vy<4){ const g=E.surf.ledge(o.x,o.z,mx/w,mz/w,o.y,E.reach,E.step,E.head,E.hold); if(g){ o.climb={t:0,d:.2+(g.y-o.y)*.13,x0:o.x,z0:o.z,y0:o.y,x1:g.x,z1:g.z,y1:g.y}; o.ux=o.uz=0; o.vy=0; ev='grab'; } } } }
  else { const f=E.floor(o); if(f.y<o.y-.36){ o.air=.001; o.vy=0; o.low=f.y; } else o.y=f.y; if(f.sx!==undefined){ const l=Math.hypot(f.sx,f.sz)||1; for(const [a,b] of [[f.sx/l*3.6*dt,f.sz/l*3.6*dt]])if(E.can(o,o.x+a,o.z+b)){o.x+=a;o.z+=b;} } }
  return ev; }
