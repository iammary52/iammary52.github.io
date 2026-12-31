/* =====================================================================
   world.js — 하늘 · 바다 · 땅 · 조명 · 마무리 효과. 여행지 하나를 통째로 세운다
   ===================================================================== */
import * as T from 'three';
import {B,U,clamp,lerp,sstep,noise,fbm,rng,TAU} from './build.js';
import {person,quad as quadAnimal,cat as mkCat} from './people.js';
import {CAST} from './cast.js';

const C=(h)=>new T.Color(h);
/* 시각별 색: [시, 하늘 위, 지평선, 해 색, 해 세기, 하늘빛, 땅빛, 주변광, 밤 정도] */
const DAY=[
 [6.2,0x5a6cc0,0xffc3a0,0xffb080,1.5,0xb8b4e0,0xd8a090,1.5,.35],
 [8.5,0x3f96e8,0xd2efff,0xfff0d4,2.9,0xcfe6ff,0xf2dcc0,1.9,0],
 [13,0x2a84e4,0xbfe8ff,0xfffaf0,3.2,0xd4eaff,0xf0dcc4,2.0,0],
 [16.6,0x3a86dc,0xffe6c0,0xffe2b0,3.0,0xd0dcf6,0xf4d2ac,1.8,0],
 [18.2,0x4a62b8,0xff9f68,0xff9a58,2.6,0xc0a8d8,0xf0a888,1.55,.25],
 [19.2,0x2e3a8a,0xf0789a,0xf0708a,1.1,0x9088d0,0xb07898,1.3,.7],
 [20.4,0x122060,0x3c4a98,0xa8c0ff,1.15,0x8494e0,0x6a6498,1.75,1],
 [24,0x0e1a50,0x2e3a80,0xa8c0ff,1.1,0x7c8cd8,0x625c90,1.65,1]];
export function dayAt(t){let i=0;while(i<DAY.length-2&&t>DAY[i+1][0])i++;const a=DAY[i],b=DAY[i+1],k=clamp((t-a[0])/(b[0]-a[0]),0,1),m=j=>C(a[j]).lerp(C(b[j]),k);return{top:m(1),hor:m(2),sun:m(3),si:lerp(a[4],b[4],k),sky:m(5),gnd:m(6),hi:lerp(a[7],b[7],k),night:lerp(a[8],b[8],k)};}

const SKYF=`varying vec3 vP;uniform vec3 uTop,uHor,uSunC,uSun;uniform float uNight,uTime,uCloud;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
void main(){vec3 d=normalize(vP);float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.75,y),.62));
  float sd=max(dot(d,uSun),0.);c+=uSunC*(pow(sd,900.)*2.2+pow(sd,28.)*.28+pow(sd,5.)*.12)*(1.-uNight*.55);
  // 뭉게구름: 지평선 쪽에 크게, 그림처럼 세 단계 명암
  float az=atan(d.x,-d.z);vec2 q=vec2(az*3.4+uTime*.004,y*7.5);float base=fb(q+3.)+.36*fb(q*2.7+uTime*.006);float th=mix(.60,1.02,smoothstep(.02,.52,y))-uCloud*.12-.05+smoothstep(2.55,3.05,abs(az))*.7;
  float cl=smoothstep(th,th+.05,base);float up=fb(q+vec2(.05,.34)+3.)+.36*fb(q*2.7+vec2(.1,.8));float lit=smoothstep(-.09,.12,base-up+.03);
  vec3 cs=mix(uTop,uHor,.62)*.94,cw=mix(vec3(1.),uHor*1.05+uSunC*.12,.28);vec3 cc=mix(cs,cw,floor(lit*3.+.5)/3.);cc=mix(cc,uHor,smoothstep(.12,.0,y)*.5);
  c=mix(c,cc*mix(1.,.34,uNight),cl*.96*smoothstep(-.01,.03,d.y));
  float w=smoothstep(.62,.9,fb(vec2(d.x/(y+.18)*1.2+uTime*.01,d.z/(y+.18)*3.2)))*smoothstep(.18,.5,y);c=mix(c,mix(cw,c,.4),w*.4*(1.-uNight*.7));
  vec3 g=floor(d*150.);float s=fract(sin(dot(g,vec3(12.98,78.23,37.7)))*43758.5);c+=step(.9972,s)*smoothstep(.5,.1,length(fract(d*150.)-.5))*uNight*(1.-cl)*(.6+.4*sin(uTime*2.+s*90.))*1.5;
  if(uNight>.4){vec3 md=normalize(vec3(-.45,.5,-.74));float m=dot(d,md);c+=vec3(1.,.96,.82)*(smoothstep(.9988,.9991,m)*1.3+pow(max(m,0.),220.)*.22)*(uNight-.4)*1.6;}
  gl_FragColor=vec4(c,1.);}`;
const WATF=`varying vec3 vW;uniform sampler2D uH;uniform vec3 uDeep,uShal,uHor,uSunC,uSun,uCam;uniform float uTime,uNight,uLvl,uFogN,uFogF;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vW.xz;vec2 u=p/130.+.5;float inn=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);float gh=texture2D(uH,clamp(u,.002,.998)).r*16.-8.;float dep=mix(6.,uLvl-gh,inn);
  float a=n(p*.55+vec2(uTime*.32,uTime*.2)),b=n(p*.9-vec2(uTime*.26,-uTime*.14)+7.);float rip=a*.6+b*.4;
  vec3 c=mix(uShal,uDeep,smoothstep(.1,2.6,dep+rip*.5));vec3 V=normalize(uCam-vW);vec3 N=normalize(vec3((a-.5)*.42,1.,(b-.5)*.42));float fr=pow(1.-max(dot(V,N),0.),3.);c=mix(c,uHor,fr*.55);
  float line=smoothstep(.735,.755,rip)*smoothstep(.95,.8,rip);c=mix(c,mix(c,vec3(1.),.5),line*.5*(1.-uNight*.7));
  float sp=pow(max(dot(reflect(-V,N),uSun),0.),90.);c+=uSunC*step(.35,sp)*.75;
  float f=dep-.12-.22*sin(uTime*1.1+n(p*.35)*7.);float foam=(1.-smoothstep(.0,.16,abs(f-.16)-.02+(n(p*2.4+uTime*.2)-.5)*.2))+(1.-smoothstep(0.,.22,dep));c=mix(c,vec3(1.)*mix(1.,.42,uNight),clamp(foam,0.,1.)*.85*inn);
  float d=length(uCam-vW);c=mix(c,uHor,smoothstep(uFogN,uFogF,d));gl_FragColor=vec4(c,.94);}`;
const QV='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

export class World{
  constructor(canvas,mats,mobile){
    this.mats=mats;this.mobile=mobile;const r=this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping;
    this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(46,1,.08,900);this.time=9;this.q=1;
    this.sun=new T.DirectionalLight(0xffffff,3);this.sun.castShadow=true;const sm=this.sun.shadow;sm.mapSize.set(mobile?1536:2048,mobile?1536:2048);const s=30;Object.assign(sm.camera,{left:-s,right:s,top:s,bottom:-s,near:1,far:170});sm.bias=-.0006;sm.normalBias=.05;this.scene.add(this.sun,this.sun.target);
    this.hemi=new T.HemisphereLight(0xffffff,0xffffff,1.8);this.scene.add(this.hemi);this.scene.fog=new T.Fog(0xffffff,50,240);
    this.sky=new T.Mesh(new T.SphereGeometry(700,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uTop:{value:C(0)},uHor:{value:C(0)},uSunC:{value:C(0)},uSun:{value:new T.Vector3(0,1,0)},uNight:U.night,uTime:U.time,uCloud:{value:0}},vertexShader:'varying vec3 vP;void main(){vP=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:SKYF}));this.sky.frustumCulled=false;this.scene.add(this.sky);
    this.pl=[];for(let i=0;i<4;i++){const l=new T.PointLight(0xffc37a,0,13,1.6);this.pl.push(l);this.scene.add(l);}
    // 마무리: 밝은 곳 번짐 + 색감 + 비네트
    const rt=(n)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:n||0,depthBuffer:!!n});this.rt=rt(4);this.b1=rt();this.b2=rt();this.qs=new T.Scene();this.qc=new T.OrthographicCamera(-1,1,1,-1,0,1);this.qm=new T.Mesh(new T.PlaneGeometry(2,2));this.qs.add(this.qm);
    const M=(f,u)=>new T.ShaderMaterial({vertexShader:QV,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    this.mB=M('varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)/11.);vec3 s=min(texture2D(t,v+d*float(i)).rgb,vec3(6.));if(th>0.){float m=max(s.r,max(s.g,s.b));s*=smoothstep(th,th+.7,m);}c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}',{t:{value:null},d:{value:new T.Vector2()},th:{value:0}});
    this.mC=M(`varying vec2 v;uniform sampler2D t,b;uniform float bk,vg,filt,uTime;
vec3 tm(vec3 c){const float s=.8-.04,ds=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float d=1.-s;float np=1.-d*d/(p+d-s);c*=np/p;float g=1.-1./(ds*(p-np)+1.);return mix(c,vec3(np),g);}
void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*bk;c=tm(c);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,c));float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.14);c=mix(c,c*c*(3.-2.*c),.06);
  if(filt>.5&&filt<1.5){c=mix(vec3(l),c,.62)*vec3(1.08,1.,.84)+vec3(.05,.03,.0);}else if(filt>1.5&&filt<2.5){c=vec3(l)*vec3(1.05,.98,.88);}else if(filt>2.5){c=mix(vec3(l),c,1.25);c=pow(c,vec3(.94,1.,1.04));}
  vec2 q=v-.5;c*=1.-dot(q,q)*vg;gl_FragColor=vec4(c,1.);}`,{t:{value:null},b:{value:null},bk:{value:.5},vg:{value:.3},filt:{value:0},uTime:U.time});
    this.W=0;this.resize();
  }
  resize(){const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio||1,this.mobile?1.5:1.75)*this.q;this.r.setPixelRatio(p);this.r.setSize(w,h,false);const W=Math.max(2,w*p|0),H=Math.max(2,h*p|0);this.rt.setSize(W,H);this.b1.setSize(W>>2,H>>2);this.b2.setSize(W>>2,H>>2);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();}
  /* ---------- 여행지 세우기 ---------- */
  load(P){
    if(this.root){this.scene.remove(this.root);this.root.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
    const root=this.root=new T.Group();this.scene.add(root);this.P=P;this.anims=[];this.npcs={};this.walkers=[];this.cats=[];this.acts=[];this.spots={};this.shrine=null;this.bm=null;this.b=new B(P.seed||11);this.ex=[];
    const b=this.b,HN=130,h=P.h;this.time=P.start.t||9;
    // 바탕 그림
    const N=this.mobile?1536:2048,cv=document.createElement('canvas');cv.width=cv.height=N;const c=cv.getContext('2d');const n2=384,sm=document.createElement('canvas');sm.width=sm.height=n2;const sx=sm.getContext('2d'),im=sx.createImageData(n2,n2),tc=C(0);
    for(let j=0;j<n2;j++)for(let i=0;i<n2;i++){const x=(i+.5)/n2*HN-HN/2,z=(j+.5)/n2*HN-HN/2;tc.set(P.col(x,z,h(x,z)));const k=.93+fbm(x*.16+5,z*.16)*.14;const q=(j*n2+i)*4;const g=tc.getRGB({},T.SRGBColorSpace);im.data[q]=g.r*255*k;im.data[q+1]=g.g*255*k;im.data[q+2]=g.b*255*k;im.data[q+3]=255;}
    sx.putImageData(im,0,0);c.imageSmoothingQuality='high';c.drawImage(sm,0,0,N,N);c.save();c.scale(N/HN,N/HN);c.translate(HN/2,HN/2);c.lineCap=c.lineJoin='round';P.paint&&P.paint(c);c.restore();
    const r0=rng(5);for(let i=0;i<16000;i++){const v=r0();c.fillStyle=v<.5?`rgba(60,40,70,${.03+r0()*.05})`:`rgba(255,255,240,${.03+r0()*.06})`;const s=1+r0()*4;c.fillRect(r0()*N,r0()*N,s,s*.7);}
    this.gpix=c.getImageData(0,0,N,N).data;this.gN=N;
    const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
    const seg=this.mobile?150:180,g=new T.PlaneGeometry(HN,HN,seg,seg);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,h(p.getX(i),p.getZ(i)));g.computeVertexNormals();
    const gm=new T.Mesh(g,new T.MeshLambertMaterial({map:tx}));gm.receiveShadow=true;root.add(gm);
    const og=new T.PlaneGeometry(520,520,104,104);og.rotateX(-Math.PI/2);const op=og.attributes.position,oc=new Float32Array(op.count*3);for(let i=0;i<op.count;i++){const x=op.getX(i),z=op.getZ(i),y=(P.ho||h)(x,z),inn=Math.abs(x)<62&&Math.abs(z)<62;op.setY(i,inn?y-3:y-.03);tc.set(P.col(x,z,y));const k=.93+fbm(x*.16+5,z*.16)*.14;oc[i*3]=tc.r*k;oc[i*3+1]=tc.g*k;oc[i*3+2]=tc.b*k;}og.setAttribute('color',new T.BufferAttribute(oc,3));og.computeVertexNormals();const om=new T.Mesh(og,new T.MeshLambertMaterial({vertexColors:true}));root.add(om);
    // 물
    this.wat=null;if(P.water!==undefined){const m=256,d=new Uint8Array(m*m*4);for(let j=0;j<m;j++)for(let i=0;i<m;i++){const v=clamp((h((i+.5)/m*HN-HN/2,(j+.5)/m*HN-HN/2)+8)/16,0,1)*255;const q=(j*m+i)*4;d[q]=v;d[q+3]=255;}const ht=new T.DataTexture(d,m,m);ht.magFilter=ht.minFilter=T.LinearFilter;ht.needsUpdate=true;
      const wg=new T.PlaneGeometry(P.pond?130:1100,P.pond?130:1100);wg.rotateX(-Math.PI/2);this.wat=new T.Mesh(wg,new T.ShaderMaterial({transparent:true,uniforms:{uH:{value:ht},uDeep:{value:C(P.deep||0x1f6fc0)},uShal:{value:C(P.shal||0x5fd0d8)},uHor:this.sky.material.uniforms.uHor,uSunC:this.sky.material.uniforms.uSunC,uSun:this.sky.material.uniforms.uSun,uCam:{value:this.cam.position},uTime:U.time,uNight:U.night,uLvl:{value:P.water},uFogN:{value:60},uFogF:{value:420}},vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:WATF}));this.wat.position.y=P.water;root.add(this.wat);this.wd=C(P.deep||0x1f6fc0);this.ws=C(P.shal||0x5fd0d8);}
    P.build(b,this);root.add(b.mesh(this.mats));
    // 반짝이는 전구들
    if(b.bulbs.length){const n=b.bulbs.length/7,pa=new Float32Array(n*3),ca=new Float32Array(n*3),sa=new Float32Array(n);for(let i=0;i<n;i++){for(let k=0;k<3;k++){pa[i*3+k]=b.bulbs[i*7+k];ca[i*3+k]=b.bulbs[i*7+3+k];}sa[i]=b.bulbs[i*7+6];}const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(pa,3));bg.setAttribute('color',new T.BufferAttribute(ca,3));bg.setAttribute('sz',new T.BufferAttribute(sa,1));
      const bm=new T.Points(bg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uNight:U.night,uTime:U.time,uTw:{value:P.twinkle||0},uPx:{value:1}},vertexShader:'attribute vec3 color;attribute float sz;varying vec3 vC;uniform float uTime,uTw,uPx;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float tw=fract(sin(dot(position,vec3(12.9,78.2,37.7)))*43758.5);vC=color*mix(1.,.25+1.5*step(.55,fract(tw*7.+uTime*(.6+tw))),uTw);gl_PointSize=min(90.,sz*uPx*420./-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 vC;uniform float uNight;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.2);gl_FragColor=vec4(vC*a*(uNight*1.25),a);}'}));bm.frustumCulled=false;root.add(bm);this.bm=bm;}
    if(P.grass)this.grass(P);if(P.petal)this.petals(P);
    this.solids=b.solids;this.plats=b.plats;this.lamps=b.lamps;
  }
  isGrass(x,z){const N=this.gN,i=((x+65)/130*N)|0,j=((z+65)/130*N)|0;if(i<0||j<0||i>=N||j>=N)return false;const q=(j*N+i)*4,d=this.gpix;return d[q+1]>d[q]*1.1&&d[q+1]>d[q+2]*1.35;}
  grass(P){const n=this.mobile?5200:9500,r=rng(3),g=new T.BufferGeometry(),pv=[],nv=[],sv=[];for(let k=0;k<3;k++){const a=k*2.1,x=Math.cos(a)*.05,z=Math.sin(a)*.05,ox=Math.cos(a*1.7)*.09,oz=Math.sin(a*1.7)*.09;pv.push(ox-x,0,oz-z,ox+x,0,oz+z,ox*2.1,.3+k*.05,oz*2.1);nv.push(0,1,0,0,1,0,0,1,0);sv.push(0,0,.09);}
    g.setAttribute('position',new T.Float32BufferAttribute(pv,3));g.setAttribute('normal',new T.Float32BufferAttribute(nv,3));g.setAttribute('sway',new T.Float32BufferAttribute(sv,1));g.setAttribute('color',new T.Float32BufferAttribute([0,1,2].flatMap(()=>[.72,.72,.72,.72,.72,.72,1.3,1.3,1.15]),3));
    const m=new T.InstancedMesh(g,this.mats.main,n),M=new T.Matrix4(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),c=C(0);let k=0;const cols=P.grass;for(let i=0;i<n*4&&k<n;i++){const x=(r()-.5)*112,z=(r()-.5)*112;if(!this.isGrass(x,z)||noise(x*.22+3,z*.22)<.36)continue;Q.setFromAxisAngle(Y,r()*TAU);const s=.7+r()*.8;M.compose(new T.Vector3(x,this.P.h(x,z)-.02,z),Q,new T.Vector3(s,s*(.7+r()*.6),s));m.setMatrixAt(k,M);c.set(cols[(r()*cols.length)|0]);m.setColorAt(k,c);k++;}m.count=k;m.receiveShadow=true;m.frustumCulled=false;this.root.add(m);}
  petals(P){const n=this.mobile?220:420,g=new T.PlaneGeometry(.13,.1),m=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:P.petal,side:T.DoubleSide}),n),d=[];for(let i=0;i<n;i++)d.push([Math.random()*40-20,Math.random()*9,Math.random()*40-20,Math.random()*9,.5+Math.random()*.6]);m.frustumCulled=false;this.root.add(m);const M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),V=new T.Vector3(),O=new T.Vector3(1,1,1),pc=C(P.petal);
    this.anims.push((dt,t)=>{const o=this.focus||V.set(0,0,0),ox=o.x,oz=o.z,oy=o.y;m.material.color.copy(pc).multiplyScalar(1-U.night.value*.45);for(let i=0;i<n;i++){const q=d[i];q[1]-=dt*q[4];q[0]+=dt*(.7+Math.sin(t+q[3])*.5);q[2]+=dt*Math.cos(t*.8+q[3])*.4;if(q[1]<-.5){q[1]=9;}q[0]=((q[0]+20)%40+40)%40-20;q[2]=((q[2]+20)%40+40)%40-20;E.set(t*2+q[3],t*1.3+q[3],q[3]);V.set(ox+q[0],oy+q[1],oz+q[2]);O.setScalar(V.distanceToSquared(this.cam.position)<7?.001:1);M.compose(V,Q.setFromEuler(E),O);m.setMatrixAt(i,M);}m.instanceMatrix.needsUpdate=true;});}
  /* ---------- 사람·동물·간판 ---------- */
  y(x,z){return this.P.h(x,z);}
  npc(id,x,z,ry,o={}){const p=person(this.mats,CAST[id]);const y=o.y===undefined?this.y(x,z):o.y;p.g.position.set(x,y,z);p.g.rotation.y=ry;p.ry=ry;p.id=id;p.name=CAST[id].name;p.x=x;p.z=z;this.root.add(p.g);this.npcs[id]=p;this.b.disc(x,z,.32,y+1.6,y-.2);return p;}
  vendor(look,x,z,ry,y){const p=person(this.mats,look);const yy=y===undefined?this.y(x,z):y;p.g.position.set(x,yy,z);p.g.rotation.y=ry;p.ry=ry;this.root.add(p.g);this.ex.push(p);return p;}
  walk(pts,look,sp=1.3){const p=person(this.mats,look);this.root.add(p.g);const w={p,pts,i:0,sp,wait:0,x:pts[0][0],z:pts[0][1],y:pts[0][2]};this.walkers.push(w);return w;}
  animal(type,x,z,ry=0,s=1){const a=quadAnimal(this.mats,type);a.g.position.set(x,this.y(x,z),z);a.g.rotation.y=ry;a.g.scale.setScalar(s);this.root.add(a.g);this.anims.push(dt=>a.anim(dt,0));this.b.disc(x,z,.7*s,this.y(x,z)+1.6);return a;}
  kitty(x,z,c,c2,y){const a=mkCat(this.mats,c,c2);const yy=y===undefined?this.y(x,z):y;a.g.position.set(x,yy,z);a.g.rotation.y=Math.random()*6;this.root.add(a.g);a.x=x;a.z=z;a.y=yy;a.i=this.cats.length;this.cats.push(a);return a;}
  spot(id,name,x,y,z,r){this.spots[id]={id,name,x,y,z,r};}
  sign(text,x,y,z,w,h,ry=0,o={}){const c=document.createElement('canvas'),k=o.k||110;c.width=Math.min(1024,w*k|0);c.height=Math.min(1024,h*k|0);const g=c.getContext('2d'),W=c.width,H=c.height;if(o.draw)o.draw(g,W,H);else{g.fillStyle=o.bg||'#2f4a3a';g.fillRect(0,0,W,H);if(o.bd){g.strokeStyle=o.bd;g.lineWidth=H*.06;g.strokeRect(H*.07,H*.07,W-H*.14,H-H*.14);}g.fillStyle=o.fg||'#fff4d8';g.textAlign='center';g.textBaseline='middle';const L=o.v?[...text]:text.split('\n');let fs=o.v?Math.min(W*.74,H/L.length*.86):H/L.length*.66;const F=()=>g.font=`${o.wt||900} ${fs}px ${o.font||'"Noto Sans KR","Hiragino Sans","Noto Sans JP",sans-serif'}`;F();if(!o.v){const mw=Math.max(...L.map(l=>g.measureText(l).width));if(mw>W*.88){fs*=W*.88/mw;F();}}L.forEach((l,i)=>g.fillText(l,W/2,H*(i+.5)/L.length+(o.v?0:fs*.04)));}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:o.two?T.DoubleSide:T.FrontSide,transparent:!!o.tr}));m.position.set(x,y,z);m.rotation.y=ry;this.root.add(m);const dayK=o.lit?1:.96,nK=o.lit?1.55:.5;this.anims.push(()=>m.material.color.setScalar(lerp(dayK,nK,U.night.value)));return m;}
  add(fn,x,y,z,ry=0){const b=new B(9);fn(b);const g=b.mesh(this.mats);g.position.set(x,y,z);g.rotation.y=ry;this.root.add(g);return g;}

  /* ---------- 땅 높이·충돌 ---------- */
  ground(x,z,y){let g=this.P.h(x,z),bl=false;for(const p of this.plats){const dx=x-p.x,dz=z-p.z,lx=dx*p.cs-dz*p.sn,lz=dx*p.sn+dz*p.cs;if(Math.abs(lx)>p.hw||Math.abs(lz)>p.hd)continue;const t=lerp(p.yb,p.yf,(lz+p.hd)/(2*p.hd));if(t<=y+.62){if(t>g)g=t;}else if(p.solid)bl=true;}return{g,bl};}
  hit(x,z,y,r=.28,ht=1.4){for(const s of this.solids){if(y+.12>s.y1||y+ht<s.y0)continue;const dx=x-s.x,dz=z-s.z;if(s.r){const q=s.r+r;if(dx*dx+dz*dz<q*q)return s;}else{const lx=dx*s.cs-dz*s.sn,lz=dx*s.sn+dz*s.cs;if(Math.abs(lx)<s.hw+r&&Math.abs(lz)<s.hd+r)return s;}}return null;}
  inside(x,y,z){for(const s of this.solids){if(y>s.y1||y<s.y0||s.y1-s.y0<1.5)continue;const dx=x-s.x,dz=z-s.z;if(s.r){if(s.r>.5&&dx*dx+dz*dz<s.r*s.r)return true;}else{const lx=dx*s.cs-dz*s.sn,lz=dx*s.sn+dz*s.cs;if(Math.abs(lx)<s.hw+.15&&Math.abs(lz)<s.hd+.15)return true;}}if(this.P.h(x,z)>y-.12)return true;for(const p of this.plats){if(!p.solid)continue;const dx=x-p.x,dz=z-p.z,lx=dx*p.cs-dz*p.sn,lz=dx*p.sn+dz*p.cs;if(Math.abs(lx)<p.hw&&Math.abs(lz)<p.hd&&y<lerp(p.yb,p.yf,(lz+p.hd)/(2*p.hd))+.1&&y>this.P.h(x,z)-1)return true;}return false;}
  /* ---------- 매 순간 ---------- */
  update(dt,focus){
    this.focus=focus;U.time.value+=dt;const t=U.time.value,D=dayAt(this.time),u=this.sky.material.uniforms;U.night.value=D.night;
    const day=clamp((this.time-6)/(19.3-6),0,1),az=lerp(-1.9,1.25,day)+(this.P.sunAz||0),el=Math.max(.06,Math.sin(day*Math.PI)*.98);const sd=D.night>.85?new T.Vector3(-.45,.5,-.74).normalize():new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();
    u.uTop.value.copy(D.top);u.uHor.value.copy(D.hor);u.uSunC.value.copy(D.sun);u.uSun.value.copy(sd);u.uCloud.value=this.P.cloud||0;
    this.sun.color.copy(D.sun);this.sun.intensity=D.si;const f=focus||{x:0,y:0,z:0},st=60/this.sun.shadow.mapSize.x,fx=Math.round(f.x/st/8)*st*8,fz=Math.round(f.z/st/8)*st*8;const sl=sd.clone();sl.y=Math.max(sl.y,.3);sl.normalize();this.sun.target.position.set(fx,f.y,fz);this.sun.position.set(fx+sl.x*80,f.y+sl.y*80,fz+sl.z*80);
    if(this.mobile){this.fr=(this.fr||0)+1;this.sun.shadow.autoUpdate=false;this.sun.shadow.needsUpdate=this.fr%3===1;}
    this.hemi.color.copy(D.sky);this.hemi.groundColor.copy(D.gnd);this.hemi.intensity=D.hi*1.28*(1+D.night*(this.P.id==='newyork'?1.1:0));this.scene.fog.color.copy(D.hor).lerp(D.top,.12);this.scene.fog.near=this.P.fog?this.P.fog[0]:60;this.scene.fog.far=this.P.fog?this.P.fog[1]:330;
    if(this.wat){const w=this.wat.material.uniforms,k=1-D.night*.78;w.uDeep.value.copy(this.wd).multiplyScalar(k);w.uShal.value.copy(this.ws).multiplyScalar(k);}
    // 가까운 가로등 4개만 진짜 빛으로
    if(D.night>.05&&this.lamps.length){const c=this.cam.position;const L=this.lamps.map(l=>[(l.x-f.x)**2+(l.z-f.z)**2,l]).sort((a,b)=>a[0]-b[0]);this.pl.forEach((p,i)=>{const l=L[i]&&L[i][1];if(!l){p.intensity=0;return;}p.position.set(l.x,l.y,l.z);p.color.set(l.c);p.distance=l.r+4;p.intensity=34*D.night*clamp(1.6-Math.sqrt(L[i][0])/22,0,1);});}else this.pl.forEach(p=>p.intensity=0);
    for(const a of this.anims)a(dt,t);
    const vis=(g)=>{const dx=g.position.x-this.cam.position.x,dz=g.position.z-this.cam.position.z;const q=dx*dx+dz*dz;return g.visible=q<(this.mobile?1300:2500)&&q>2.2;};
    for(const k in this.npcs){const p=this.npcs[k];if(!vis(p.g))continue;const dx=f.x-p.x,dz=f.z-p.z,d=Math.hypot(dx,dz);let want=0;if(d<5&&!p.lock){let a=Math.atan2(dx,dz)-p.g.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));want=clamp(a,-1,1);if(d<4&&!p.met){p.met=1;p.st='wave';p.wt=1.6;}}if(p.wt>0){p.wt-=dt;if(p.wt<=0&&p.st==='wave')p.st=p.base||'idle';}p.look=want;p.anim(dt,0);}
    for(const p of this.ex)if(vis(p.g))p.anim(dt,0);for(const c of this.cats)if(vis(c.g))c.anim(dt);
    for(const w of this.walkers){const q=w.pts[(w.i+1)%w.pts.length],dx=q[0]-w.x,dz=q[1]-w.z,d=Math.hypot(dx,dz);const near=Math.hypot(f.x-w.x,f.z-w.z)<.9;let sp=0;if(w.wait>0)w.wait-=dt;else if(!near){sp=w.sp;if(d<.15){w.i=(w.i+1)%w.pts.length;if(Math.random()<.25)w.wait=1+Math.random()*3;}else{w.x+=dx/d*sp*dt;w.z+=dz/d*sp*dt;const a=Math.atan2(dx,dz);let e=a-w.p.g.rotation.y;e=Math.atan2(Math.sin(e),Math.cos(e));w.p.g.rotation.y+=e*Math.min(1,dt*7);}}
      const G=this.ground(w.x,w.z,w.y===undefined?this.y(w.x,w.z)+.5:w.y+.2);w.y=G.g;w.p.g.position.set(w.x,w.y,w.z);if(vis(w.p.g))w.p.anim(dt,sp*1.4);}
  }
  render(filt=0){const r=this.r;if(this.bm)this.bm.material.uniforms.uPx.value=this.rt.height/900*46/this.cam.fov;r.setRenderTarget(this.rt);r.render(this.scene,this.cam);const Q=(m,t)=>{this.qm.material=m;r.setRenderTarget(t);r.render(this.qs,this.qc);};
    const u=this.mB.uniforms,W=this.b1.width,H=this.b1.height;u.t.value=this.rt.texture;u.d.value.set(1.3/W,0);u.th.value=.92;Q(this.mB,this.b1);u.th.value=0;u.t.value=this.b1.texture;u.d.value.set(0,1.3/H);Q(this.mB,this.b2);u.t.value=this.b2.texture;u.d.value.set(2.6/W,0);Q(this.mB,this.b1);u.t.value=this.b1.texture;u.d.value.set(0,2.6/H);Q(this.mB,this.b2);
    this.mC.uniforms.t.value=this.rt.texture;this.mC.uniforms.b.value=this.b2.texture;this.mC.uniforms.bk.value=lerp(.3,.75,U.night.value);this.mC.uniforms.filt.value=filt;Q(this.mC,null);}
}
