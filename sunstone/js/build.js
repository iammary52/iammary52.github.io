/* =====================================================================
   build.js — 3D 모양 만들기 도구.
   상자·원기둥·공 같은 기본 도형을 하나의 큰 덩어리로 합쳐서 빠르게 그린다.
   층(layer): main=보통 물체, win=밤에 켜지는 창문, glow=스스로 빛나는 것
   ===================================================================== */
import * as T from 'three';

export const TAU=Math.PI*2;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const h2=(x,y)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
export function noise(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),a=h2(xi,yi),b=h2(xi+1,yi),c=h2(xi,yi+1),d=h2(xi+1,yi+1);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;}
export const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1+7,y*2.1+3)*.3+noise(x*4.3+1,y*4.3+9)*.15;

const P={};
function prim(key,make,flat){const k=key+(flat?'f':'s');if(P[k])return P[k];let g=make();if(g.index)g=g.toNonIndexed();if(flat)g.computeVertexNormals();g.computeBoundingBox();
  return P[k]={p:g.attributes.position.array,n:g.attributes.normal.array,y0:g.boundingBox.min.y,y1:g.boundingBox.max.y};}
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3(),_n=new T.Vector3(),_nm=new T.Matrix3(),_c=new T.Color(),_t=new T.Matrix4(),_up=new T.Vector3(0,1,0),_d=new T.Vector3();
const UNI=new T.Vector3(1,1,1);

export class B{
  constructor(seed=7){this.L={main:{p:[],n:[],c:[],s:[]},win:{p:[],n:[],c:[],s:[]},glow:{p:[],n:[],c:[],s:[]}};this.m=new T.Matrix4();this.st=[];this.solids=[];this.plats=[];this.lamps=[];this.bulbs=[];this.r=rng(seed);this.ry=0;this.rs=[];}
  push(x,y,z,ry=0,s=1){this.st.push(this.m.clone());this.rs.push([this.ry,this.sc||1]);_t.compose(_v.set(x,y,z),_q.setFromEuler(_e.set(0,ry,0)),_s.set(s,s,s));this.m.multiply(_t);this.ry+=ry;this.sc=(this.sc||1)*s;return this;}
  pop(){this.m=this.st.pop();[this.ry,this.sc]=this.rs.pop();return this;}
  at(x,y,z){return new T.Vector3(x,y,z).applyMatrix4(this.m);}
  /* o: l=층, g=[아래 밝기, 위 밝기], j=색 흔들림, sway=바람에 흔들리는 정도 */
  geo(P0,m,color,o={}){
    const L=this.L[o.l||'main'],M=_t.multiplyMatrices(this.m,m);_nm.getNormalMatrix(M);_c.set(color);const j=o.j===undefined?.035:o.j;if(j){const k=1+(this.r()-.5)*2*j;_c.multiplyScalar(k);}
    const g=o.g||[.8,1.04],p=P0.p,n=P0.n,dy=P0.y1-P0.y0||1;
    for(let i=0;i<p.length;i+=3){_v.set(p[i],p[i+1],p[i+2]);const f=(p[i+1]-P0.y0)/dy,k=o.l==='win'?1:g[0]+(g[1]-g[0])*f;_v.applyMatrix4(M);_n.set(n[i],n[i+1],n[i+2]).applyMatrix3(_nm).normalize();
      L.p.push(_v.x,_v.y,_v.z);L.n.push(_n.x,_n.y,_n.z);L.c.push(_c.r*k,_c.g*k,_c.b*k);L.s.push(o.sway?o.sway*f:-(this.em||0));}
    return this;}
  mat(x,y,z,sx,sy,sz,o={}){return _m.compose(_v.set(x,y,z),_q.setFromEuler(_e.set(o.rx||0,o.ry||0,o.rz||0,'YXZ')),_s.set(sx,sy,sz)).clone();}
  box(x,y,z,w,h,d,c,o={}){return this.geo(prim('box',()=>new T.BoxGeometry(1,1,1),1),this.mat(x,y+(o.mid?0:h/2),z,w,h,d,o),c,o);}
  cyl(x,y,z,rt,rb,h,c,o={}){const n=o.n||10,k=Math.round(rt/Math.max(rb,1e-4)*50)/50;const r=rb||rt;return this.geo(prim('cyl'+n+'_'+(rb?k:'i'),()=>new T.CylinderGeometry(rb?k:1,rb?1:0,1,n,1),!o.smooth),this.mat(x,y+(o.mid?0:h/2),z,r,h,r,o),c,o);}
  cone(x,y,z,r,h,c,o={}){const n=o.n||8;return this.geo(prim('cone'+n,()=>new T.ConeGeometry(1,1,n,1),!o.smooth),this.mat(x,y+(o.mid?0:h/2),z,r,h,r,o),c,o);}
  /* 우둘투둘한 공(나뭇잎·바위). smooth면 매끈한 공 */
  sph(x,y,z,r,c,o={}){const s=o.s||[1,1,1];return this.geo(o.smooth?prim('sph'+(o.d||0),()=>new T.SphereGeometry(1,o.d?24:14,o.d?16:10)):prim('ico'+(o.d===undefined?1:o.d),()=>new T.IcosahedronGeometry(1,o.d===undefined?1:o.d),1),this.mat(x,y,z,r*s[0],r*s[1],r*s[2],o),c,Object.assign({g:[.72,1.1]},o));}
  dome(x,y,z,r,c,o={}){return this.geo(prim('dome',()=>new T.SphereGeometry(1,20,8,0,TAU,0,Math.PI/2)),this.mat(x,y,z,r,(o.h||r),r,o),c,Object.assign({g:[.9,1.06]},o));}
  cap(x,y,z,r,h,c,o={}){const k=Math.round(h/r*10)/10;return this.geo(prim('cap'+k,()=>new T.CapsuleGeometry(1,k,5,12)),this.mat(x,y,z,r,r,r,o),c,Object.assign({g:[.9,1.04]},o));}
  torus(x,y,z,R,r,c,o={}){const k=Math.round(r/R*100)/100,a=o.arc||TAU;return this.geo(prim('tor'+k+'_'+a.toFixed(2),()=>new T.TorusGeometry(1,k,8,o.seg||22,a)),this.mat(x,y,z,R,R,R,o),c,Object.assign({g:[.9,1.05]},o));}
  /* 두 점을 잇는 막대 */
  beam(a,b,t,c,o={}){_d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const L=_d.length();_q.setFromUnitVectors(_up,_d.normalize());const m=new T.Matrix4().compose(_v.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),_q,_s.set(t,L,o.t2||t));return this.geo(prim('box',()=>new T.BoxGeometry(1,1,1),1),m,c,Object.assign({g:[.95,1.02]},o));}
  /* 네 점 면 */
  quad(a,b,c,d,col,o={}){const p=[...a,...b,...c,...a,...c,...d];return this.tris(p,col,o);}
  tris(p,col,o={}){const n=[];let y0=1e9,y1=-1e9;for(let i=0;i<p.length;i+=9){_v.set(p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]);_n.set(p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]);_v.cross(_n).normalize();for(let k=0;k<3;k++)n.push(_v.x,_v.y,_v.z);}
    for(let i=1;i<p.length;i+=3){y0=Math.min(y0,p[i]);y1=Math.max(y1,p[i]);}return this.geo({p,n,y0,y1},new T.Matrix4(),col,Object.assign({g:[.92,1.05]},o));}
  /* 박공지붕(세모 지붕). 용마루는 x 방향 */
  gable(x,y,z,w,h,d,c,o={}){const W=w/2,D=d/2,t=o.t||.18,e=o.wall;const f=(zz,s)=>{};this.push(x,y,z,o.ry||0);
    for(const s of[1,-1]){this.quad([-W,0,s*D],[W,0,s*D],[W,h,0],[-W,h,0],c,{g:[.86,1.06]});this.quad([-W,-t,s*D],[W,-t,s*D],[W,0,s*D],[-W,0,s*D],c,{g:[.7,.8]});this.quad([-W,-t,s*D],[W,-t,s*D],[W,h-t,0],[-W,h-t,0],c,{g:[.5,.6]});}
    if(e!==undefined)for(const s of[1,-1]){const X=s*(W-(o.over||.4));this.tris([X,-.02,D*.92,X,-.02,-D*.92,X,h*.92,0],e);}
    this.box(0,h-.06,0,w+.05,.14,.22,c,{g:[.8,.9]});return this.pop();}
  /* 끝이 들린 동양식 지붕 */
  eave(x,y,z,w,d,h,tw,td,lift,c,o={}){this.push(x,y,z,o.ry||0);const N=6,M=3,pt=(side,i,j)=>{const u=i/N*2-1,v=j/M,cv=v*v*.35+v*.65,hw=lerp(w/2,tw/2,v),hd=lerp(d/2,td/2,v),Y=h*cv*1+Math.pow(Math.abs(u),2.6)*lift*(1-v)*(1-v);
      return side===0?[u*hw,Y,hd]:side===1?[hw,Y,-u*hd]:side===2?[-u*hw,Y,-hd]:[-hw,Y,u*hd];};
    for(let s=0;s<4;s++)for(let i=0;i<N;i++)for(let j=0;j<M;j++)this.quad(pt(s,i,j),pt(s,i+1,j),pt(s,i+1,j+1),pt(s,i,j+1),c,{j:.02,g:[.9,1.05]});
    for(let s=0;s<4;s++)for(let i=0;i<N;i++){const a=pt(s,i,0),b=pt(s,i+1,0);this.quad([a[0],a[1]-.16,a[2]],[b[0],b[1]-.16,b[2]],b,a,o.trim||0x5a3a2a,{j:0,g:[.8,.9]});this.quad([a[0],a[1]-.16,a[2]],[b[0],b[1]-.16,b[2]],[b[0]*.55,-.1,b[2]*.55],[a[0]*.55,-.1,a[2]*.55],o.under||0x6b4632,{j:0,g:[.6,.6]});}
    return this.pop();}

  /* 뭉게뭉게한 나뭇잎: 작은 잎 조각들을 공 모양으로 뿌리고 빛은 공처럼 받게 한다 */
  leaves(cx,cy,cz,R,n,size,cols,o={}){const L=this.L.main,sq=o.sq||.85,ok=this.sc||1;for(let i=0;i<n;i++){const u=this.r()*2-1,a=this.r()*TAU,q=Math.sqrt(1-u*u),k=.72+this.r()*.34,nx=q*Math.cos(a),ny=u,nz=q*Math.sin(a),x=cx+nx*R*k,y=cy+ny*R*k*sq,z=cz+nz*R*k;
      const a2=this.r()*TAU,ux=Math.cos(a2),uy=(this.r()-.5)*1.4,uz=Math.sin(a2),s=size*(.65+this.r()*.7);let vx=uy*nz-uz*ny,vy=uz*nx-ux*nz,vz=ux*ny-uy*nx;const vl=Math.hypot(vx,vy,vz)||1;vx/=vl;vy/=vl;vz/=vl;const ul=Math.hypot(ux,uy,uz);
      _c.set(cols[(this.r()*cols.length)|0]);const f=.74+.34*(ny*.5+.5)*(k>.9?1.05:.86);_v.set(nx,ny*.9+.25,nz).applyMatrix3(_nm.getNormalMatrix(this.m)).normalize();const N0=_v.x,N1=_v.y,N2=_v.z;const P4=[[ux/ul*s,uy/ul*s,uz/ul*s],[vx*s*.62,vy*s*.62,vz*s*.62],[-ux/ul*s,-uy/ul*s,-uz/ul*s],[-vx*s*.62,-vy*s*.62,-vz*s*.62]];
      for(const j of[0,1,2,0,2,3]){_n.set(x+P4[j][0],y+P4[j][1],z+P4[j][2]).applyMatrix4(this.m);L.p.push(_n.x,_n.y,_n.z);L.n.push(N0,N1,N2);L.c.push(_c.r*f,_c.g*f,_c.b*f);L.s.push(.05);}}
    this.sph(cx,cy,cz,R*.74,cols[0],{g:[.6,.8],j:0,s:[1,sq,1],smooth:1});return this;}

  /* ---- 부딪힘 · 발판 ---- */
  solid(x,z,w,d,y0,y1,ry=0){const c=this.at(x,0,z);const k=this.sc||1;this.solids.push({x:c.x,z:c.z,hw:w/2*k,hd:d/2*k,y0:c.y+y0*k,y1:c.y+y1*k,cs:Math.cos(this.ry+ry),sn:Math.sin(this.ry+ry)});return this;}
  disc(x,z,r,y1=3,y0=-1){const c=this.at(x,0,z),k=this.sc||1;this.solids.push({x:c.x,z:c.z,r:r*k,y0:c.y+y0*k,y1:c.y+y1*k});return this;}
  /* 올라설 수 있는 판. yb=뒤쪽(-z) 높이, yf=앞쪽(+z) 높이 */
  plat(x,z,w,d,yb,yf=yb,solid=true){const c=this.at(x,0,z);this.plats.push({x:c.x,z:c.z,hw:w/2,hd:d/2,yb:c.y+yb,yf:c.y+yf,cs:Math.cos(this.ry),sn:Math.sin(this.ry),solid});return this;}
  /* 계단: 앞(+z)에서 뒤(-z)로 올라간다 */
  stairs(x,y,z,w,len,rise,c,o={}){const n=Math.max(3,Math.round(rise/.28));for(let i=0;i<n;i++){const h=rise*(i+1)/n,zz=z+len/2-(i+.5)*len/n;this.box(x,y,zz,w,h,len/n+.01,c,{g:[.86,1.03],j:.02});}
    this.plat(x,z,w,len,y+rise,y+.05);if(o.rail)for(const s of[-1,1]){this.quad([x+s*w/2,y,z+len/2],[x+s*w/2,y,z-len/2],[x+s*w/2,y+rise+.7,z-len/2],[x+s*w/2,y+.7,z+len/2],o.rail);this.beam([x+s*w/2,y+.7,z+len/2],[x+s*w/2,y+rise+.7,z-len/2],.22,o.rail);}return this;}
  lampAt(x,y,z,c=0xffc37a,r=11){const p=this.at(x,y,z);this.lamps.push({x:p.x,y:p.y,z:p.z,c,r});return this;}
  bulb(x,y,z,c=0xffd98a,s=1){const p=this.at(x,y,z);_c.set(c);this.bulbs.push(p.x,p.y,p.z,_c.r,_c.g,_c.b,s);return this;}

  mesh(mats){const g=new T.Group();for(const k in this.L){const L=this.L[k];if(!L.p.length)continue;const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(L.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(L.n,3));b.setAttribute('color',new T.Float32BufferAttribute(L.c,3));b.setAttribute('sway',new T.Float32BufferAttribute(L.s,1));
      const m=new T.Mesh(b,mats[k]);m.castShadow=k==='main';m.receiveShadow=k==='main';g.add(m);}return g;}
}

/* ---------------- 재질 ---------------- */
export const U={time:{value:0},night:{value:0},wind:{value:1}};
const ramp=v=>{const t=new T.DataTexture(new Uint8Array(v.flatMap(x=>[x,x,x,255])),v.length,1,T.RGBAFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t;};
export function materials(){
  const sway=m=>{m.onBeforeCompile=s=>{s.uniforms.uTime=U.time;s.uniforms.uNight=U.night;s.fragmentShader='varying float vE;uniform float uNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.62)*vE*uNight;');s.vertexShader='attribute float sway;uniform float uTime;varying float vE;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvE=max(-sway,0.);if(sway>0.){vec4 wp=modelMatrix*vec4(position,1.);float w=sin(uTime*1.6+wp.x*.35+wp.z*.28)+.5*sin(uTime*3.1+wp.x*.9);transformed.x+=w*sway;transformed.z+=w*sway*.6;}');};return m;};
  const main=sway(new T.MeshToonMaterial({vertexColors:true,side:T.DoubleSide,gradientMap:ramp([70,150,205,235,255,255])}));
  const toon=new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp([120,120,150,255,255,255])});
  const nightMix=(day,gain)=>m=>{m.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <color_fragment>',day?`#include <color_fragment>\nfloat lit=max(vColor.r,vColor.g);diffuseColor.rgb=mix(vec3(.16,.3,.44),lit>.12?vColor.rgb*${gain}:vec3(.03,.045,.09),uNight);`:`#include <color_fragment>\ndiffuseColor.rgb*=mix(.95,${gain},uNight);`);};m.customProgramCacheKey=()=>'nm'+day+gain;return m;};
  const win=nightMix(true,'2.0')(new T.MeshBasicMaterial({vertexColors:true}));
  const glow=nightMix(false,'2.4')(new T.MeshBasicMaterial({vertexColors:true}));
  const ink=w=>{const m=new T.MeshBasicMaterial({color:0x3a2430,side:T.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position+normalize(normal)*${w};`);};m.customProgramCacheKey=()=>'ink'+w;return m;};
  return{main,win,glow,toon,ink:ink('.0085'),inkH:ink('.036')};
}

/* ---------------- 소품 ---------------- */
const pick=(b,a)=>a[(b.r()*a.length)|0];
export const K={
  tree(b,x,y,z,s=1,cols=[0x6fae4a,0x5c9c43,0x84bf55],o={}){b.push(x,y,z,b.r()*6,s*(.88+b.r()*.26));b.cyl(0,0,0,.13,.24,1.7,o.bark||0x7a5236,{n:7});b.beam([0,1.2,0],[.55,2,.2],.12,o.bark||0x7a5236);
    for(const[a,h,c,r]of[[0,3.05,0,1.2],[.85,2.55,.3,.82],[-.8,2.6,.25,.85],[.1,2.5,-.85,.85],[.1,3.9,.05,.8]])b.leaves(a,h,c,r*(.93+b.r()*.16),o.n||95,.225,cols);
    if(o.fruit)for(let i=0;i<11;i++){const a=b.r()*TAU,h=1.9+b.r()*1.7,q=1.12-Math.abs(h-2.7)*.3;b.sph(Math.cos(a)*q,h,Math.sin(a)*q,.13,o.fruit,{smooth:1,g:[.9,1.15]});}
    b.disc(0,0,.35,3);b.pop();},
  pine(b,x,y,z,s=1,c=0x3f7a4c,snow=0){b.push(x,y,z,b.r()*6,s*(.85+b.r()*.35));b.cyl(0,0,0,.12,.2,.9,0x6d4a32,{n:6});for(let i=0;i<4;i++){const r=1.25-i*.28,h=.6+i*.82;b.cone(0,h,0,r,1.35,c,{n:7,ry:i*.5,j:.06,g:[.68,1.1],sway:.03});if(snow)b.cone(0,h+.62,0,r*.56,.76,0xf4f9ff,{n:7,ry:i*.5,sway:.03});}b.disc(0,0,.35,4);b.pop();},
  cypress(b,x,y,z,s=1){b.push(x,y,z,0,s);b.cyl(0,0,0,.1,.14,.5,0x6d4a32,{n:6});b.leaves(0,2.3,0,.62,150,.2,[0x3c7a4c,0x4c8a54],{sq:3.1});b.disc(0,0,.35,4);b.pop();},
  palm(b,x,y,z,s=1){b.push(x,y,z,b.r()*6,s*(.9+b.r()*.3));let px=0,py=0;for(let i=0;i<7;i++){const nx=Math.pow((i+1)/7,2)*.9,ny=(i+1)*.62;b.beam([px,py,0],[nx,ny,0],.24-i*.012,i%2?0x9a7650:0x8a6844);px=nx;py=ny;}
    for(let i=0;i<9;i++){const a=i/9*TAU,L=1.9+b.r()*.4,cx=Math.cos(a),cz=Math.sin(a);let p0=[px,py,0];for(let k=1;k<=4;k++){const t=k/4,q=[px+cx*L*t,py+.35*Math.sin(t*2.4)-t*t*1.05,cz*L*t],w=.34*(1-t*.75),ox=-cz*w,oz=cx*w,w0=.34*(1-(t-.25)*.75),o0=-cz*w0,o1=cx*w0;
        b.quad([p0[0]-o0,p0[1]-.06,p0[2]-o1],[p0[0]+o0,p0[1]-.06,p0[2]+o1],[q[0]+ox,q[1]-.06,q[2]+oz],[q[0]-ox,q[1]-.06,q[2]-oz],i%2?0x5f9c48:0x74b054,{sway:.07,g:[.9,1.08]});p0=q;}}
    for(let i=0;i<4;i++)b.sph(px+Math.cos(i*1.6)*.2,py-.16,Math.sin(i*1.6)*.2,.13,0x9c5a2a,{smooth:1});b.disc(0,0,.3,4);b.pop();},
  bush(b,x,y,z,s=1,c=0x5f9c48,fl){b.push(x,y,z,b.r()*6,s);for(const[a,h,q,r]of[[0,.38,0,.52],[.45,.3,.1,.36],[-.42,.3,.12,.38]])b.leaves(a,h,q,r,48,.13,[c,c]);if(fl)for(let i=0;i<9;i++){const t=b.r()*TAU,u=.3+b.r()*.45;b.sph(Math.cos(t)*u,.42+b.r()*.35,Math.sin(t)*u*.8,.1,fl,{d:0});}b.pop();},
  rock(b,x,y,z,s=1,c=0x8f8f94){b.sph(x,y+s*.25,z,s,c,{d:1,s:[1,.62,.85],ry:b.r()*6,j:.06});if(s>.7)b.disc(x,z,s*.8,y+s*.7);},
  bench(b,x,y,z,ry=0,c=0xb07a48){b.push(x,y,z,ry);for(let i=0;i<3;i++)b.box(0,.42,-.16+i*.17,1.7,.06,.14,c);for(let i=0;i<2;i++)b.box(0,.66+i*.2,-.28,1.7,.13,.05,c,{rx:-.12});for(const s of[-.7,.7]){b.box(s,0,-.1,.08,.44,.44,0x3d3f46);b.box(s,.42,-.28,.07,.5,.06,0x3d3f46,{rx:-.12});}b.solid(0,-.05,1.7,.6,0,.7);b.pop();},
  lamp(b,x,y,z,style=0){b.push(x,y,z);const c=style===1?0x4a3226:0x2f3438;b.cyl(0,0,0,.14,.2,.3,c,{n:8});b.cyl(0,.3,0,.055,.075,2.5,c,{n:7});
    if(style===1){b.box(0,2.8,0,.42,.5,.42,0xffe0a8,{l:'glow',j:0,g:[1,1]});b.box(0,3.3,0,.6,.09,.6,c);b.box(0,2.74,0,.5,.07,.5,c);for(const[i,k]of[[1,1],[1,-1],[-1,1],[-1,-1]])b.box(i*.21,2.78,k*.21,.05,.54,.05,c);}
    else{b.cyl(0,2.8,0,.2,.13,.42,0xffe3b0,{l:'glow',j:0,g:[1,1],n:8});b.cone(0,3.22,0,.27,.22,c,{n:8});b.sph(0,3.5,0,.05,c,{smooth:1});b.torus(0,2.72,0,.15,.03,c,{rx:Math.PI/2});}
    b.lampAt(0,2.9,.0);b.disc(0,0,.18,3);b.pop();},
  table(b,x,y,z,par,c=0xf4efe6){b.push(x,y,z,b.r()*3);b.cyl(0,.68,0,.46,.46,.05,c,{n:16});b.cyl(0,0,0,.04,.04,.7,0x3a3a40,{n:6});b.cyl(0,0,0,.26,.28,.04,0x3a3a40,{n:10});for(let i=0;i<3;i++){const a=i*2.1+.4;b.push(Math.cos(a)*.86,0,Math.sin(a)*.86,-a-Math.PI/2);b.box(0,.42,0,.4,.05,.4,0xc58a52);b.box(0,.45,-.19,.4,.46,.04,0xc58a52);for(const[i2,k]of[[1,1],[1,-1],[-1,1],[-1,-1]])b.box(i2*.17,0,k*.17,.035,.44,.035,0x3a3a40);b.pop();}
    b.cyl(.12,.73,.08,.06,.045,.08,0xffffff,{n:8});if(par){b.cyl(0,.7,0,.03,.03,1.75,0xe8e2d6,{n:6});for(let i=0;i<8;i++){const a0=i/8*TAU,a1=(i+1)/8*TAU,R=1.35;b.tris([0,2.6,0,Math.cos(a0)*R,2.12,Math.sin(a0)*R,Math.cos(a1)*R,2.12,Math.sin(a1)*R],i%2?par:0xfffaf0,{sway:.01});}}
    b.disc(0,0,.62,1);b.pop();},
  /* 차양 달린 노점 */
  stall(b,x,y,z,ry,cols=[0xe8604c,0xfff6e6],goods=[0xf2a33c,0x86b84e,0xd9534f],o={}){b.push(x,y,z,ry);const w=o.w||2.8;b.box(0,0,.25,w,.92,.9,o.wood||0xb98452);b.box(0,.92,.25,w+.12,.07,1.02,0xe2c190);for(const s of[-1,1]){b.box(s*(w/2-.06),0,-.65,.09,2.6,.09,0x8a5f3c);b.box(s*(w/2-.06),0,.7,.08,2.15,.08,0x8a5f3c);}
    const n=Math.round(w/.4);for(let i=0;i<n;i++){const a=-w/2-.15+i*(w+.3)/n,e=a+(w+.3)/n;b.quad([a,2.12,1.15],[e,2.12,1.15],[e,2.66,-.8],[a,2.66,-.8],cols[i%2],{j:0});b.quad([a,1.9,1.16],[e,1.9,1.16],[e,2.12,1.15],[a,2.12,1.15],cols[i%2],{j:0,g:[.85,.95]});}
    for(let i=0;i<7;i++)for(let k=0;k<3;k++)if(b.r()>.12)b.sph(-w/2+.3+i*(w-.6)/6,1.05,-.02+k*.27,.12,goods[(i>>1)%goods.length],{smooth:1,j:.1});
    b.box(0,2.05,.95,.3,.3,.3,0xffd78a,{l:'glow',j:0,g:[1,1]});b.lampAt(0,2,1.2,0xffb765,8);b.solid(0,.1,w+.1,1.7,0,2);b.pop();},
  fence(b,x0,y0,z0,x1,y1,z1,c=0xc9a577,h=.75){const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/1.5));for(let i=0;i<=n;i++){const t=i/n;b.box(lerp(x0,x1,t),lerp(y0,y1,t),lerp(z0,z1,t),.12,h+.1,.12,c);}for(const k of[.45,.85])b.beam([x0,y0+h*k,z0],[x1,y1+h*k,z1],.08,c);b.push((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.atan2(-(z1-z0),x1-x0));b.solid(0,0,L,.2,-.5,h);b.pop();},
  /* 줄에 매단 전구·등 */
  string(b,a,c,sag=.8,cols=[0xffd98a],o={}){const n=o.n||Math.round(Math.hypot(c[0]-a[0],c[2]-a[2])/.9);let p=a;for(let i=1;i<=n;i++){const t=i/n,q=[lerp(a[0],c[0],t),lerp(a[1],c[1],t)-Math.sin(t*Math.PI)*sag,lerp(a[2],c[2],t)];b.beam(p,q,.025,0x4a4038);if(i<n){const k=cols[i%cols.length];if(o.lan){b.sph(q[0],q[1]-.3,q[2],.24,k,{l:'glow',smooth:1,s:[1,1.2,1],j:0,g:[.85,1.1]});b.cyl(q[0],q[1]-.05,q[2],.1,.1,.06,0x3a2a22,{n:8});}else if(o.flag)b.tris([q[0]-.2,q[1],q[2],q[0]+.2,q[1],q[2],q[0],q[1]-.42,q[2]],k,{j:0,sway:.03});else b.sph(q[0],q[1]-.08,q[2],.08,k,{l:'glow',smooth:1,j:0,g:[1,1]});if(!o.flag)b.bulb(q[0],q[1]-.12,q[2],k,o.lan?1.6:.8);}p=q;}},
  boat(b,x,y,z,ry,c=0x3a86c8,c2=0xffffff,s=1){b.push(x,y,z,ry,s);const N=8,sec=i=>{const t=i/N,w=Math.sin(Math.pow(t,.75)*Math.PI)*.72+.05,zz=1.9-t*3.8,sh=.5+Math.pow(Math.abs(t-.5)*2,2)*.35;return[w,zz,sh];};for(let i=0;i<N;i++){const[a,z0,h0]=sec(i),[e,z1,h1]=sec(i+1);for(const s2 of[1,-1]){b.quad([s2*a*.55,-.15,z0],[s2*e*.55,-.15,z1],[s2*e,h1,z1],[s2*a,h0,z0],i%1?c2:c,{g:[.75,1.05]});b.beam([s2*a,h0,z0],[s2*e,h1,z1],.09,c2);}b.quad([-a*.6,.12,z0],[a*.6,.12,z0],[e*.6,.12,z1],[-e*.6,.12,z1],0xc79a68);}
    for(const q of[-.6,.4])b.box(0,.36,q,1.2,.06,.3,0xd8b080);b.pop();},
  crate(b,x,y,z,s=.6,c=0xb98452){b.push(x,y,z,b.r());b.box(0,0,0,s,s,s,c);for(const k of[-1,1])for(const q of[-1,1])b.box(k*s*.47,0,q*s*.47,s*.12,s*1.02,s*.12,0x94643c);b.solid(0,0,s,s,0,s);b.pop();},
  barrel(b,x,y,z,c=0xa8703f){b.cyl(x,y,z,.3,.26,.35,c,{n:10});b.cyl(x,y+.35,z,.26,.3,.35,c,{n:10});for(const h of[.12,.52])b.torus(x,y+h,z,.29,.02,0x55504a,{rx:Math.PI/2});b.disc(x,z,.32,y+.7);},
  pot(b,x,y,z,s=1,c=0xc4683c,fl=0xe6507a){b.cyl(x,y,z,.24*s,.17*s,.36*s,c,{n:10});b.sph(x,y+.52*s,z,.3*s,0x5f9c48,{sway:.01});for(let i=0;i<7;i++){const a=i*.9;b.sph(x+Math.cos(a)*.2*s,y+(.55+((i*7)%5)*.06)*s,z+Math.sin(a)*.2*s,.075*s,fl,{d:0});}},
  sign(b,x,y,z,ry,c=0xb98452){b.push(x,y,z,ry);b.box(0,0,0,.1,1.5,.1,0x7a5236);b.box(0,1.1,.07,1.1,.5,.07,c);for(const h of[1.22,1.38])b.box(0,h,.12,.8,.05,.02,0xfff6e6);b.disc(0,0,.2,1.5);b.pop();},
  flowers(b,x,y,z,n,R,cols){for(let i=0;i<n;i++){const a=b.r()*TAU,q=Math.sqrt(b.r())*R,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;b.box(X,y,Z,.03,.22,.03,0x5f9c48,{sway:.02});b.sph(X,y+.27,Z,.085,pick(b,cols),{d:0,sway:.02,g:[.9,1.15]});}},
  suitcase(b,x,y,z,ry,c=0xffb347){b.push(x,y,z,ry);b.box(0,.06,0,.5,.7,.26,c,{j:0});for(const i of[-.15,0,.15])b.box(i,.08,0,.035,.66,.275,0xffffff,{j:0,g:[.7,.8]});b.box(0,.9,0,.22,.03,.03,0x55504a);for(const s of[-.1,.1])b.box(s,.74,0,.025,.18,.025,0x55504a);for(const s of[-.18,.18])b.sph(s,.05,0,.055,0x333333,{smooth:1});b.pop();}
};
