/* =====================================================================
   people.js — 애니메이션풍 인물(3D 셀 셰이딩) · 동물 · 음식 모형
   ===================================================================== */
import * as T from 'three';
import {B,TAU,lerp,clamp} from './build.js';
import {paintFace} from './anime.js';
export const part=(mats,fn,seed)=>{const b=new B(seed||3);fn(b);return b.mesh({main:mats.toon,win:mats.win,glow:mats.glow});};
const S={smooth:1,j:0};
/* 얼굴: 턱이 갸름한 공. 앞면에는 눈·입 그림을 붙인다 */
const headShape=(v)=>{const y=v.y;if(y<.05){const t=Math.min(1,(.05-y)/1.0);const k=1-Math.pow(t,2.3)*.56;v.x*=k;v.z*=1-Math.pow(t,1.9)*.42;v.z+=t*t*.17;v.y=y*(1+.1*t);}v.x*=.97;return v;};
let HG=null,FG=null;
function headGeo(){if(HG)return;const v=new T.Vector3();const mk=(f)=>{let g=new T.SphereGeometry(f,36,28);const p=g.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).divideScalar(f);headShape(v).multiplyScalar(f);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;};HG=mk(1);
  FG=mk(1.012);const p=FG.attributes.position,uv=FG.attributes.uv,ix=[],id=FG.index.array;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/1.9+.5,(p.getY(i)+.12)/1.9+.5);for(let i=0;i<id.length;i+=3){if(p.getZ(id[i])>.28&&p.getZ(id[i+1])>.28&&p.getZ(id[i+2])>.28)ix.push(id[i],id[i+1],id[i+2]);}FG.setIndex(ix);}
/* 머리카락 한 가닥: 굵게 시작해 뾰족하게 끝나는 휜 관 */
function lock(b,a,m,e,w,c,fl=.55){const P=[],N=9,K=8,up=new T.Vector3(),t=new T.Vector3(),n=new T.Vector3(),bi=new T.Vector3(),A=new T.Vector3(...a),M=new T.Vector3(...m),E=new T.Vector3(...e),pt=u=>new T.Vector3().addScaledVector(A,(1-u)*(1-u)).addScaledVector(M,2*u*(1-u)).addScaledVector(E,u*u);
  const rows=[];for(let i=0;i<=N;i++){const u=i/N,p=pt(u);t.copy(pt(Math.min(1,u+.02))).sub(pt(Math.max(0,u-.02))).normalize();n.copy(p).setY(p.y*.4).normalize();n.addScaledVector(t,-n.dot(t)).normalize();bi.crossVectors(t,n);const r=w*(.62+.5*Math.sin(Math.min(1,u*1.7)*Math.PI*.62))*Math.pow(1-u,.62)+.001;const row=[];for(let k=0;k<K;k++){const an=k/K*TAU,cx=Math.cos(an),sy=Math.sin(an);row.push([p.clone().addScaledVector(bi,cx*r).addScaledVector(n,sy*r*fl),bi.clone().multiplyScalar(cx).addScaledVector(n,sy/fl*.6).normalize()]);}rows.push(row);}
  const p=[],q=[];const V=x=>{p.push(x[0].x,x[0].y,x[0].z);q.push(x[1].x,x[1].y,x[1].z);};for(let i=0;i<N;i++)for(let k=0;k<K;k++){const a0=rows[i][k],b0=rows[i][(k+1)%K],a1=rows[i+1][k],b1=rows[i+1][(k+1)%K];V(a0);V(b1);V(b0);V(a0);V(a1);V(b1);}
  let y0=1e9,y1=-1e9;for(let i=1;i<p.length;i+=3){y0=Math.min(y0,p[i]);y1=Math.max(y1,p[i]);}b.geo({p,n:q,y0,y1},new T.Matrix4(),c,{j:0,g:[.86,1.05]});}
function hair(b,st,c){
  b.sph(0,.13,-.1,1.045,c,{...S,s:[1.0,.98,.98],d:1,g:[.84,1.06]});
  const F=(x,ex,ey,w)=>lock(b,[x*.4,1.05,.18],[x*1.05,.92,.95],[ex,ey,.99-Math.abs(ex)*.42],w,c);
  const bangs={bob:[[-.82,-.9,-.16,.2],[-.6,-.7,.1,.2],[-.42,-.44,.02,.19],[-.2,-.26,.16,.19],[0,.04,-.04,.2],[.2,.22,.17,.19],[.4,.42,.04,.19],[.6,.68,.12,.2],[.82,.9,-.14,.2]],messy:[[-.85,-.98,-.06,.2],[-.6,-.74,.14,.2],[-.4,-.36,-.02,.2],[-.15,-.1,.16,.2],[.08,.2,-.04,.21],[.34,.4,.14,.19],[.58,.7,-.02,.2],[.84,1.0,-.04,.2]],side:[[-.82,-.96,-.18,.21],[-.6,-.84,.02,.21],[-.38,-.62,.12,.22],[-.12,-.34,.28,.22],[.3,.5,.26,.22],[.5,.72,.1,.21],[.76,.94,-.1,.21]]}[st.bangs||'bob'];
  bangs.forEach(q=>F(...q));
  const L=st.len===undefined?.9:st.len;
  if(L>0){for(let i=0;i<13;i++){const a=Math.PI*(.02+i/12*.96)+Math.PI*0,x=Math.cos(a),z=-Math.sin(a);const k=1.02,end=-.35-L*.75-(i%2)*.13;lock(b,[x*.62*k,.72,z*.62-.08],[x*1.24,.05,z*1.2-.1],[x*(.92+(i%3)*.05),end,z*.88-.12],.33,c,.6);}
    for(const s of[-1,1]){lock(b,[s*.7,.7,.42],[s*1.16,.1,.55],[s*.86,-.55-L*.35,.46],.2,c);}}
  else{for(let i=0;i<11;i++){const a=Math.PI*(i/10),x=Math.cos(a),z=-Math.sin(a);lock(b,[x*.6,.55,z*.6-.06],[x*1.22,.2,z*1.2-.1],[x*1.02+((i%2)-.5)*.1,-.42-(i%2)*.14,z*1.0-.16],.31,c,.6);}for(const s of[-1,1])lock(b,[s*.72,.66,.4],[s*1.14,.16,.5],[s*.94,-.28,.5],.17,c);
    if(!st.noTop)for(const[x,z,h]of[[-.2,-.1,.42],[.25,-.25,.38],[.05,.2,.3]])lock(b,[x,1,z],[x*1.6,1.25+h*.4,z-.1],[x*2.6,1.1+h*.5,z*2-.25],.2,c);}
  if(st.pony){b.torus(0,.35,-1.12,.16,.06,st.pony,{});for(let i=0;i<6;i++){const a=i-2.5;lock(b,[a*.05,.4,-1.12],[a*.17,.45,-1.75],[a*.13,-1.0-(i%2)*.2,-1.5],.24,c);}}
  if(st.twin)for(const s of[-1,1]){b.torus(s*1.0,.3,-.3,.12,.06,st.twin,{ry:Math.PI/2});for(let i=0;i<5;i++)lock(b,[s*1.02,.3,-.3],[s*(1.6+i*.04),.2,-.25-i*.1],[s*(1.3+i*.07),-1.3+(i%2)*.2,-.3-i*.09],.22,c);}
  if(st.bun){b.sph(0,1.1,-.62,.42,c,S);b.torus(0,.92,-.52,.32,.07,st.bun,{rx:Math.PI/2-.7});for(let i=0;i<3;i++)b.beam([-.1+i*.05,1.2,-.6],[-.75+i*.2,1.75-i*.12,-.5],.045,0xf2bf3d);}
}
export const HATS={
  none(){},
  beret(b){b.sph(.14,1.08,-.12,1.08,0xd8433c,{...S,s:[1.03,.34,1.0],rz:-.18,rx:-.12});b.cyl(.22,1.38,-.1,.05,.06,.2,0xd8433c,{n:8,j:0});},
  fox(b){b.push(.86,.62,.36,.95,.62);b.sph(0,0,0,.62,0xfffaf2,{...S,s:[.95,1.05,.4]});for(const s of[-1,1]){b.cone(s*.34,.38,0,.24,.62,0xfffaf2,{n:4,j:0});b.cone(s*.34,.4,.08,.13,.4,0xe0453a,{n:4,j:0});b.sph(s*.24,.05,.22,.12,0xe0453a,{...S,s:[1.4,.35,.5]});}b.sph(0,-.22,.27,.11,0x2f2622,S);b.pop();},
  sun(b){b.cyl(0,.86,-.08,1.85,1.8,.07,0xfff4d8,{n:28,rx:-.1,j:0});b.dome(0,.86,-.06,1.08,0xfff4d8,{h:.72,rx:-.1,j:0});b.cyl(0,.9,-.06,1.09,1.12,.24,0x2f7fd6,{n:28,rx:-.1,j:0,smooth:1});},
  scarf(b){b.push(0,.02,-.03,0,1.13);b.sph(0,.22,-.1,1.14,0xf2ead8,{...S,s:[1.02,.98,1]});b.torus(0,.62,-.02,1.02,.09,0x2b62b8,{rx:Math.PI/2+.12});for(let i=0;i<5;i++)lock(b,[-.7+i*.35,.3,-.9],[-.9+i*.45,-.5,-1.35],[-.8+i*.4,-1.5,-1.1],.4,0xf2ead8);b.pop();},
  cap(b){b.push(0,.03,-.03,0,1.13);b.dome(0,.34,-.08,1.12,0x27406e,{h:.98,rx:-.06,j:0});b.sph(0,.42,.95,.62,0x27406e,{...S,s:[1.15,.12,.9],rx:.12});b.sph(0,1.3,-.1,.08,0xffffff,S);b.pop();},
  fisher(b){b.cyl(0,.6,-.06,1.1,1.14,.34,0x24364e,{n:26,smooth:1,j:0});b.sph(0,.98,-.1,1.2,0x24364e,{...S,s:[1.02,.36,1.02]});b.sph(0,.6,.98,.6,0x18263a,{...S,s:[1.15,.1,.7],rx:.15});b.cyl(0,.66,-.06,1.13,1.15,.09,0xd8b04a,{n:26,smooth:1,j:0});}
};
/* o:{skin,hair,st:{...머리모양},eye,top,bottom,kind:'skirt'|'pants'|'robe', jacket, pack, scarf, beard, old} */
export function person(mats,o={}){
  headGeo();const g=new T.Group(),sk=o.skin||0xffe2cf,hc=o.hair||0x4a3030,tp=o.top||0xffffff,bt=o.bottom||0x34466e,rb=o.kind==='robe';
  const HR=o.kid?.236:.222,LEG=o.kid?.46:.66,TOR=o.kid?.32:.4;
  const hips=new T.Group();hips.position.y=LEG+.03;g.add(hips);
  const body=part(mats,b=>{
    b.cyl(0,.02,0,.135,.115,TOR*.62,tp,{n:18,smooth:1,j:0});b.sph(0,TOR*.68,0,.145,tp,{...S,s:[1.06,.72,.8]});b.cyl(0,TOR*.86,0,.05,.055,.13,sk,{n:12,smooth:1,j:0});
    if(rb){b.cyl(0,-LEG*.92,0,.13,.2,LEG*.95+.05,tp,{n:20,smooth:1,j:0});b.cyl(0,.0,0,.135,.135,.15,o.sash||0xd8433c,{n:20,smooth:1,j:0});if(o.obi)b.box(0,.0,-.16,.24,.2,.1,o.sash,{j:0});b.beam([-.09,TOR*.9,.07],[.03,.13,.125],.05,0xffffff);b.beam([.09,TOR*.9,.07],[-.02,.15,.128],.05,o.sash||0xffffff);}
    else if(o.kind==='skirt'){const n=16;for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU,r0=.12,r1=i%2?.27:.235,r2=i%2?.235:.27;b.quad([Math.cos(a0)*r0,.07,Math.sin(a0)*r0],[Math.cos(a1)*r0,.07,Math.sin(a1)*r0],[Math.cos(a1)*r1,-.25,Math.sin(a1)*r1],[Math.cos(a0)*r2,-.25,Math.sin(a0)*r2],bt,{j:0,g:[.84,1.04]});}}
    else{b.sph(0,-.005,0,.135,bt,{...S,s:[1,.72,.86]});b.cyl(0,.05,0,.118,.12,.035,0x6b4a34,{n:18,smooth:1,j:0});}
    if(o.jacket){b.cyl(0,-.03,-.006,.158,.165,TOR*.78,o.jacket,{n:20,smooth:1,j:0});b.sph(0,TOR*.7,-.006,.16,o.jacket,{...S,s:[1.08,.66,.84]});b.box(0,.0,.135,.1,TOR*.8,.05,tp,{j:0});b.torus(0,TOR*.88,-.03,.095,.034,o.jacket,{rx:Math.PI/2+.25});}
    if(o.tie)b.box(0,TOR*.42,.155,.04,.2,.02,o.tie,{j:0});if(o.sailor){for(const s of[-1,1]){b.beam([s*.075,TOR*.9,.06],[s*.012,TOR*.46,.17],.05,o.sailor);b.beam([s*.1,TOR*.88,.05],[s*.03,TOR*.46,.165],.012,0xffffff);}b.box(0,TOR*.74,-.14,.24,.15,.02,o.sailor,{j:0});}if(o.ribbon){for(const s of[-1,1])b.sph(s*.05,TOR*.74,.115,.045,o.ribbon,{...S,s:[1.3,.8,.5],rz:s*.3});b.sph(0,TOR*.74,.125,.022,o.ribbon,S);}
    if(o.apron){b.box(0,-.14,.128,.2,.42,.02,0xfffaf0,{j:0,rx:-.12});b.box(0,TOR*.5,.13,.14,.12,.02,0xfffaf0,{j:0});}
    if(o.neck){b.torus(0,TOR*.86,0,.085,.042,o.neck,{rx:Math.PI/2});b.box(.05,TOR*.5,.13,.07,.18,.035,o.neck,{j:0,rz:.1});}
    if(o.pack){b.sph(0,TOR*.42,-.2,.17,o.pack,{...S,s:[.95,1.12,.62]});b.sph(0,TOR*.24,-.28,.1,o.pack,{...S,s:[1.1,.8,.5],g:[.75,.9]});for(const s of[-1,1])b.beam([s*.09,TOR*.92,.06],[s*.1,.06,.125],.035,o.pack,{g:[.75,.9]});}
    if(o.camera){b.box(0,TOR*.34,.165,.12,.08,.05,0x3a3f4a,{j:0});b.cyl(0,TOR*.34+.04,.205,.03,.03,.04,0x20242c,{n:12,rx:Math.PI/2,mid:1});b.beam([-.055,TOR*.5,.15],[-.06,TOR*.9,.05],.012,0x7a5236);b.beam([.055,TOR*.5,.15],[.06,TOR*.9,.05],.012,0x7a5236);}
  });hips.add(body);
  const head=new T.Group();head.position.y=TOR+.07+HR*.86;hips.add(head);const hs=new T.Group();hs.scale.setScalar(HR);head.add(hs);
  hs.add(part(mats,b=>{const gg=HG.toNonIndexed();b.geo({p:gg.attributes.position.array,n:gg.attributes.normal.array,y0:-1,y1:1},new T.Matrix4(),sk,{j:0,g:[.94,1.02]});for(const s of[-1,1])b.sph(s*.96,-.12,-.02,.17,sk,{...S,s:[.5,1.1,.8]});
    if(!o.bald)hair(b,{...(o.st||{}),noTop:o.hat},hc);else{for(let i=0;i<9;i++){const a=Math.PI*(i/8);lock(b,[Math.cos(a)*.8,.25,-Math.sin(a)*.8],[Math.cos(a)*1.2,0,-Math.sin(a)*1.15],[Math.cos(a)*.98,-.5,-Math.sin(a)*.95],.3,hc);}}
    if(o.beard){for(let i=0;i<9;i++){const a=(i-4)/4;lock(b,[a*.72,-.35,.62-Math.abs(a)*.3],[a*.85,-.85,.85-Math.abs(a)*.4],[a*.5,-1.45+Math.abs(a)*.4,.6],.3,o.beard);}for(const s of[-1,1])lock(b,[0,-.36,.98],[s*.3,-.3,1.02],[s*.62,-.55,.78],.13,o.beard);}
    (HATS[o.hat]||HATS.none)(b);}));
  // 얼굴 그림(표정별)
  const FX={};const tex=ex=>{if(FX[ex])return FX[ex];const c=document.createElement('canvas');c.width=c.height=256;paintFace(c.getContext('2d'),256,o,ex);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return FX[ex]=t;};
  const fm=new T.MeshBasicMaterial({map:tex('open'),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});const face=new T.Mesh(FG,fm);face.renderOrder=1;hs.add(face);
  const slv=o.jacket||tp;
  const arm=s=>{const a=new T.Group();a.position.set(s*.155,TOR*.76,0);a.add(part(mats,b=>{if(rb){b.cap(0,-.13,0,.055,.2,tp,{j:0});b.box(0,-.33,-.03,.09,.2,.17,tp,{j:0});}else{b.cap(0,-.1,0,.046,.16,slv,{j:0});b.cap(0,-.24,0,.036,.12,o.short?sk:slv,{j:0});}b.sph(0,-.365,0,.043,sk,{...S,s:[.85,1.2,1]});}));hips.add(a);return a;};
  const leg=s=>{const a=new T.Group();a.position.set(s*.066,0,0);if(rb)a.add(part(mats,b=>b.sph(0,-LEG+.02,.03,.055,0xfffaf0,{...S,s:[1,.6,1.6]})));else a.add(part(mats,b=>{const c=o.kind==='skirt'?(o.sock||sk):bt;b.cap(0,-LEG*.26,0,.062,LEG*.32,o.kind==='skirt'?sk:bt,{j:0});b.cap(0,-LEG*.66,0,.048,LEG*.36,c,{j:0});b.sph(0,-LEG+.035,.03,.058,o.shoe||0x7a4a32,{...S,s:[.95,.75,1.7]});b.cyl(0,-LEG+.04,0,.056,.058,.07,o.shoe||0x7a4a32,{n:12,smooth:1,j:0});}));hips.add(a);return a;};
  const L={g,hips,body,head,aL:arm(-1),aR:arm(1),lL:leg(-1),lR:leg(1),t:Math.random()*9,bl:2+Math.random()*3,st:'idle',ph:0,o,H:LEG+TOR+HR*2,LEG,mood:'open',tex,fm};
  L.hold=new T.Group();L.hold.position.set(0,-.39,.06);L.aR.add(L.hold);
  // 외곽선: 같은 모양을 살짝 부풀려 뒷면만 검게
  const add=[];g.traverse(m=>{if(m.isMesh&&m!==face){m.castShadow=true;m.receiveShadow=false;add.push(m);}});for(const m of add){const k=new T.Mesh(m.geometry,m.parent===hs||m.parent.parent===hs?mats.inkH:mats.ink);m.parent.add(k);}
  L.anim=(dt,sp=0)=>anim(L,dt,sp);return L;
}
const ap=(o,k,v,f)=>{o[k]+=(v-o[k])*f;};
function anim(L,dt,sp){
  L.t+=dt;const f=Math.min(1,dt*12),st=L.st,t=L.t,H0=L.LEG+.03;let aLx=0,aRx=0,aLz=-.13,aRz=.13,lL=0,lR=0,hy=H0,hx=0,hz=0,bx=0,bz=0,ex=L.mood;
  if(st==='sit'){lL=lR=-1.5;hy=.13+Math.sin(t*2)*.004;aLx=aRx=-.5;hx=Math.sin(t*.7)*.04;}
  else if(st==='air'){lL=.5;lR=-.75;aLz=-1.2;aRz=1.2;}
  else if(sp>.2){L.ph+=dt*(5+sp*1.15);const s=Math.sin(L.ph),k=Math.min(1,sp/3.6);lL=s*.85*k;lR=-s*.85*k;aLx=-s*.85*k;aRx=s*.85*k;hy=H0-.012+Math.abs(Math.cos(L.ph))*.04*k;bz=s*.035;bx=.07*k;}
  else{hy=H0+Math.sin(t*2.1)*.004;hx=Math.sin(t*.6)*.04;hz=Math.sin(t*.43)*.04;aLz=-.13-Math.sin(t*2.1)*.015;aRz=-aLz;}
  if(st==='wave'){aRz=2.55+Math.sin(t*11)*.3;hz=.1;ex='happy';}
  if(st==='peace'){aRz=.75;aRx=-2.3;aLz=-.3;hz=.16;bz=.05;ex='happy';}
  if(st==='yay'){aLz=-2.75;aRz=2.75;hy+=Math.abs(Math.sin(t*6))*.1;ex='happy';}
  if(st==='heart'){aLz=-2.5;aRz=2.5;aLx=aRx=.2;hz=Math.sin(t*2)*.05;ex='happy';}
  if(st==='shy'){aLx=aRx=-2.2;aLz=.5;aRz=-.5;hx=.1;ex='shy';}
  if(st==='think'){aRx=-2.1;aRz=-.35;hz=-.14;}
  if(st==='hold'){aRx=-1.3;aRz=-.2;aLx=-1.15;aLz=.2;hx=.1;}
  if(st==='eat'){aRx=-2.0;aRz=-.42;aLx=-1.2;aLz=.25;ex=Math.sin(t*14)>0?'talk':'happy';}
  if(st==='talk'){ex=Math.sin(t*13)>.1?'talk':'open';aRx=-.6-Math.sin(t*4)*.2;aRz=.3;}
  if(st==='pet'){hy=H0*.6;lL=-1.5;lR=.7;bx=.35;aRx=-1.2+Math.sin(t*8)*.25;hx=.1;ex='happy';}
  if(st==='bow'){bx=.6;hx=.2;ex='happy';}
  ap(L.aL.rotation,'x',aLx,f);ap(L.aR.rotation,'x',aRx,f);ap(L.aL.rotation,'z',aLz,f);ap(L.aR.rotation,'z',aRz,f);ap(L.lL.rotation,'x',lL,f);ap(L.lR.rotation,'x',lR,f);ap(L.hips.position,'y',hy,f);ap(L.hips.rotation,'x',bx,f);ap(L.hips.rotation,'z',bz,f);ap(L.head.rotation,'x',hx,f);ap(L.head.rotation,'z',hz,f);ap(L.head.rotation,'y',L.look||0,f*.5);
  L.bl-=dt;if(L.bl<0)L.bl=2+Math.random()*3.5;if(L.bl<.12&&ex==='open')ex='blink';const m=L.tex(ex);if(L.fm.map!==m)L.fm.map=m;
}

/* ---------------- 네발 동물 ---------------- */
const AN={
  pony:{c:0xa8693c,m:0x4a2f22,s:1.05,neck:.75,leg:.62,len:.95,r:.34,mane:1,tail:1,sad:0xd8433c},
  camel:{c:0xd9ac6c,m:0xb88a50,s:1.3,neck:.9,leg:.9,len:.95,r:.36,hump:1,tail:.5,sad:0xc8433c},
  cow:{c:0xf4efe8,m:0x5a4438,s:1.15,neck:.22,leg:.5,len:1.05,r:.42,spot:0x7a4f36,horn:1,bell:1,tail:.7},
  donkey:{c:0x9a938c,m:0x5a524c,s:.82,neck:.5,leg:.55,len:.8,r:.32,ear:1.7,mane:1,tail:.6,sad:0x3f7fc8},
  deer:{c:0xc48a54,m:0x8a5a34,s:.8,neck:.6,leg:.68,len:.72,r:.25,dots:1,antler:1},
  horse:{c:0x6b4632,m:0x2f211c,s:1.15,neck:.8,leg:.75,len:1,r:.34,mane:1,tail:1}
};
export function quad(mats,type){
  const a=AN[type],g=new T.Group(),in_=new T.Group();g.add(in_);in_.scale.setScalar(a.s);const by=a.leg+a.r*.75;
  in_.add(part(mats,b=>{b.cap(0,by,0,a.r,a.len*1.0,a.c,{rx:Math.PI/2,j:0});b.sph(0,by+.03,-a.len*.52,a.r*1.05,a.c,S);b.sph(0,by+.03,a.len*.5,a.r*1.0,a.c,S);
    if(a.hump){b.sph(0,by+a.r*1.05,-.02,.27,a.c,{...S,s:[.9,1.15,1.1]});}
    if(a.spot)for(const[x,y,z,r]of[[.3,.12,.3,.22],[-.33,.05,-.2,.24],[.28,.1,-.5,.2],[-.26,.2,.45,.17],[.05,.36,0,.2]])b.sph(x,by+y,z,r,a.spot,{...S,s:[.7,.8,1.1]});
    if(a.dots)for(let i=0;i<14;i++){const an=i*2.4;b.sph(Math.cos(an)*a.r*.9,by+.1+((i*7)%5)*.03,-.45+(i%7)*.15,.035,0xfff2dc,S);}
    if(a.sad){b.box(0,by+a.r*(a.hump?1.75:.98),-.05,.44,.07,.62,a.sad,{j:0});b.box(0,by-.05,-.05,a.r*2.12,.42,.5,a.sad,{j:0,g:[.8,1]});b.box(0,by-.05,-.05,a.r*2.14,.06,.52,0xffd66b,{j:0});}
    if(a.tail){b.cap(0,by-.08,-a.len*.86,.06*a.tail+.02,.36,a.m,{rx:.35,j:0});}}));
  const head=new T.Group();head.position.set(0,by+a.r*.45,a.len*.62);in_.add(head);
  head.add(part(mats,b=>{const nz=a.neck*.42,ny=a.neck*.85;b.beam([0,-.12,-.08],[0,ny,nz],.26,a.c,{t2:.3});b.sph(0,ny+.04,nz+.05,.21,a.c,S);b.cap(0,ny-.03,nz+.3,.14,.2,a.c,{rx:Math.PI/2-.35,j:0});b.sph(0,ny-.12,nz+.46,.135,a.spot?0xf0b8a8:a.m,{...S,s:[1,.85,.8]});
    for(const s of[-1,1]){b.sph(s*.17,ny+.09,nz+.17,.045,0x241a18,S);b.sph(s*.18,ny+.11,nz+.2,.015,0xffffff,S);b.cone(s*.15,ny+.18,nz-.02,.065,.18*(a.ear||1),a.c,{n:6,rz:-s*.35,j:0});if(a.horn)b.beam([s*.14,ny+.2,nz],[s*.3,ny+.36,nz+.02],.06,0xf0e4c8);
      if(a.antler){b.beam([s*.08,ny+.2,nz],[s*.24,ny+.55,nz-.08],.045,0x8a6844);b.beam([s*.17,ny+.4,nz-.05],[s*.36,ny+.48,nz+.06],.04,0x8a6844);}}
    if(a.mane)for(let i=0;i<6;i++)b.sph(0,lerp(.05,ny+.2,i/5),lerp(-.2,nz-.14,i/5),.1,a.m,S);if(a.bell){b.torus(0,ny*.5,nz*.6,.21,.03,0xd8433c,{rx:Math.PI/2-.5});b.cyl(0,ny*.5-.36,nz*.6+.12,.05,.1,.16,0xf2bf3d,{n:10,smooth:1});}}));
  const legs=[];for(const[x,z]of[[-1,1],[1,1],[-1,-1],[1,-1]]){const l=new T.Group();l.position.set(x*a.r*.6,by-a.r*.4,z*a.len*.42);l.add(part(mats,b=>{const h=by-a.r*.4;b.cyl(0,-h,0,.095,.07,h,a.c,{n:8,smooth:1,j:0});b.cyl(0,-h,0,.085,.095,.12,a.m,{n:8,j:0});}));in_.add(l);legs.push(l);}
  g.traverse(m=>{if(m.isMesh)m.castShadow=true;});
  const o={g,head,legs,t:Math.random()*9,ph:0,top:(by+a.r*(a.hump?1.75:.98))*a.s,anim(dt,sp=0){o.t+=dt;if(sp>.1){o.ph+=dt*(3+sp*1.6);const s=Math.sin(o.ph);[s,-s,-s,s].forEach((v,i)=>legs[i].rotation.x=v*.5);in_.position.y=Math.abs(Math.cos(o.ph))*.06;head.rotation.x=Math.sin(o.ph*2)*.05;}else{legs.forEach(l=>l.rotation.x*=.9);in_.position.y*=.9;const q=Math.sin(o.t*.35+.6);head.rotation.x=(q>.35?Math.min(1,(q-.35)*4):0)*(a.neck>.4?1.15:.7)+Math.sin(o.t*6)*(q>.6?.05:0);head.rotation.y=Math.sin(o.t*.5)*.25;}}};
  return o;
}
export function cat(mats,c=0xf2a65a,c2=0xfff2e2){
  const g=new T.Group();g.add(part(mats,b=>{b.sph(0,.2,-.02,.2,c,{...S,s:[.9,1.05,1]});b.sph(0,.2,.09,.13,c2,{...S,s:[.8,1.1,.7]});for(const s of[-1,1]){b.sph(s*.07,.035,.15,.05,c2,{...S,s:[1,.7,1.4]});b.sph(s*.14,.09,-.03,.1,c,S);}}));
  const head=new T.Group();head.position.set(0,.45,.06);head.add(part(mats,b=>{b.sph(0,0,0,.18,c,{...S,s:[1.12,.92,.95]});for(const s of[-1,1]){b.cone(s*.12,.09,0,.07,.16,c,{n:4,ry:.78,rz:-s*.2,j:0});b.cone(s*.12,.1,.02,.04,.1,0xffb0a8,{n:4,ry:.78,rz:-s*.2,j:0});b.sph(s*.075,.01,.155,.026,0x2a2420,{...S,s:[1,1.25,.6]});b.sph(s*.035,-.055,.155,.04,c2,S);for(const k of[-1,1])b.beam([s*.08,-.05+k*.008,.15],[s*.22,-.05+k*.03,.13],.007,0xffffff);}b.sph(0,-.025,.18,.018,0xff8f86,S);}));g.add(head);
  const tail=new T.Group();tail.position.set(0,.1,-.2);tail.add(part(mats,b=>{b.cap(0,.2,-.03,.042,.34,c,{rx:-.25,j:0});b.sph(0,.42,-.09,.05,c2,S);}));g.add(tail);
  g.traverse(m=>{if(m.isMesh)m.castShadow=true;});g.scale.setScalar(1.15);
  const o={g,head,t:Math.random()*9,happy:0,anim(dt){o.t+=dt;tail.rotation.z=Math.sin(o.t*(o.happy>0?7:1.8))*.45;head.rotation.z=o.happy>0?Math.sin(o.t*5)*.16:Math.sin(o.t*.7)*.09;head.rotation.y=Math.sin(o.t*.5)*.3;if(o.happy>0)o.happy-=dt;}};return o;
}

/* ---------------- 음식 (손에 드는 크기) ---------------- */
const bowl=(b,c=0xf4efe6,r=.2)=>{b.cyl(0,-.06,0,r,r*.55,.15,c,{n:18,smooth:1,j:0});b.cyl(0,-.09,0,r*.5,r*.5,.04,c,{n:14,j:0});};
export const FOOD={
  hotdog(b){b.cap(0,.05,.03,.085,.3,0xe8b46a,{rz:Math.PI/2,j:0});b.cap(0,.05,-.06,.085,.3,0xe8b46a,{rz:Math.PI/2,j:0});b.cap(0,.1,-.01,.062,.38,0xb84a30,{rz:Math.PI/2,j:0});for(let i=0;i<8;i++)b.beam([-.2+i*.05,.165,i%2?-.045:.03],[-.15+i*.05,.165,i%2?.03:-.045],.02,0xffd23a);},
  pizza(b){b.tris([-.2,.3,0,.2,.3,0,0,-.28,0],0xffcf6a,{j:0});b.tris([-.2,.3,-.03,.2,.3,-.03,0,-.28,-.03],0xe0a858,{j:0});b.cap(0,.31,-.01,.045,.36,0xd89a50,{rz:Math.PI/2,j:0});for(const[x,y]of[[-.07,.18],[.09,.2],[0,.03],[.02,-.12]])b.cyl(x,y,.012,.05,.05,.015,0xd8433c,{n:12,rx:Math.PI/2,mid:1,j:0});},
  skewer(b){b.beam([0,-.25,0],[0,.42,0],.022,0xd8b080);for(let i=0;i<4;i++){b.box(0,-.02+i*.11,0,.14,.09,.12,i%2?0xf3cdb4:0xb8623a,{j:.05,ry:i*.3});}},
  tangerine(b){b.sph(0,.06,0,.17,0xff9a2e,{...S,s:[1,.84,1]});b.cyl(0,.18,0,.012,.018,.05,0x6b8c3a,{n:6});b.sph(.07,.21,0,.06,0x5f9c48,{...S,s:[1.3,.3,.7]});},
  ramen(b){bowl(b,0xd8433c,.24);b.cyl(0,.07,0,.225,.225,.02,0xe8b05a,{n:18,j:0});for(let i=0;i<5;i++)b.torus(-.04+i*.02,.1,.02-i*.015,.08+i*.014,.012,0xf8dfa0,{rx:Math.PI/2});b.sph(.1,.11,.07,.055,0xffffff,{...S,s:[1,.6,1.2]});b.sph(.1,.135,.07,.028,0xffa53a,{...S,s:[1,.5,1]});b.cyl(-.1,.1,.08,.07,.07,.018,0xf0a890,{n:12,j:0});b.box(-.06,.08,-.13,.14,.16,.012,0x2f4a38,{rx:-.2,j:0});for(let i=0;i<7;i++)b.sph(Math.cos(i)*.07,.125,Math.sin(i*2)*.08,.013,0x74b054,S);b.beam([.05,.1,-.05],[.33,.34,-.16],.016,0x7a4a2c);b.beam([.08,.1,-.03],[.36,.32,-.12],.016,0x7a4a2c);},
  dango(b){b.beam([0,-.25,0],[0,.42,0],.02,0xd8b080);[0x9cc46a,0xfffaf0,0xf5a8b8].forEach((c,i)=>b.sph(0,.02+i*.15,0,.085,c,S));},
  croissant(b){for(let i=0;i<7;i++){const a=(i-3)*.32;b.sph(Math.sin(a)*.24,.06+Math.cos(a)*.1-.06,0,.095-Math.abs(i-3)*.017,i%2?0xd9914a:0xe8a95c,{...S,s:[.75,1.1,1.05],rz:-a});}},
  crepe(b){b.cone(0,-.22,0,.15,.42,0xe8bf7a,{n:12,rx:Math.PI,smooth:1,j:0,mid:0});b.sph(0,.2,0,.13,0xfffaf0,{...S,s:[1,.7,1]});for(let i=0;i<4;i++)b.sph(Math.cos(i*1.6)*.08,.26,Math.sin(i*1.6)*.08,.05,0xe0453a,S);b.beam([.02,.2,0],[.1,.38,-.03],.02,0x7a4a2c);},
  souvlaki(b){b.beam([0,-.25,0],[0,.45,0],.02,0xd8b080);[0xb8703a,0xe0453a,0xb8703a,0x86b84e,0xb8703a].forEach((c,i)=>b.box(0,-.05+i*.095,0,.13,.08,.12,c,{ry:i*.5}));},
  yogurt(b){b.cyl(0,-.12,0,.15,.11,.22,0xffffff,{n:16,smooth:1,j:0});b.cyl(0,-.05,0,.145,.135,.05,0x2f7fd6,{n:16,j:0});b.sph(0,.13,0,.14,0xfffaf0,{...S,s:[1,.55,1]});b.sph(0,.2,0,.09,0xfffaf0,{...S,s:[1,.8,1]});b.sph(.05,.22,.04,.035,0xf2a93a,S);b.sph(-.05,.2,.05,.035,0xa8703f,S);b.sph(0,.19,-.07,.035,0x7a5ab8,S);},
  koshari(b){bowl(b,0x3f7fc8,.22);b.sph(0,.05,0,.2,0xd9a45c,{...S,s:[1,.5,1]});for(let i=0;i<14;i++){const a=i*2.4,q=.03+i*.011;b.cap(Math.cos(a)*q,.13-i*.003,Math.sin(a)*q,.018,.04,i%3?0xf4dfa8:0x7a4a2c,{rz:a,rx:1.2,j:0});}b.sph(0,.15,0,.06,0xd8433c,{...S,s:[1.2,.5,1.2]});},
  tea(b){b.cyl(0,-.1,0,.1,.075,.24,0xc8803a,{n:14,smooth:1,j:0,g:[.9,1.2]});b.torus(0,.14,0,.1,.013,0xf2bf3d,{rx:Math.PI/2});b.torus(0,-.02,0,.09,.01,0xf2bf3d,{rx:Math.PI/2});for(let i=0;i<5;i++)b.sph(Math.cos(i*1.3)*.05,.17+i*.015,Math.sin(i*1.3)*.05,.045,0x5fae54,{...S,s:[1.2,.35,.8],ry:i,rz:.4});},
  fondue(b){b.cyl(0,-.1,0,.2,.17,.2,0xd8433c,{n:18,smooth:1,j:0});b.cyl(0,.09,0,.185,.185,.02,0xffd75e,{n:18,j:0});b.beam([.18,.02,0],[.42,.06,0],.04,0x7a4a2c);b.beam([.02,.1,0],[-.16,.42,-.05],.014,0xb8bcc4);b.box(.02,.09,0,.08,.08,.08,0xe8b56a);b.sph(.02,.12,0,.05,0xffd75e,S);},
  choco(b){for(let i=0;i<3;i++)for(let k=0;k<4;k++)b.box(-.1+i*.1,-.14+k*.1,0,.088,.088,.045,0x7a4428,{j:.03});b.box(0,-.2,0,.33,.2,.06,0xd8433c,{j:0});b.box(0,-.13,.032,.2,.06,.005,0xffffff,{j:0});}
};
export function foodMesh(mats,id,s=1.25){const g=part(mats,b=>FOOD[id](b));g.scale.setScalar(s);return g;}
