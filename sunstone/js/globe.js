'use strict';
/* =====================================================================
   globe.js — 지구본. 화면의 모든 점에서 광선을 쏘아 구와 만나는 곳을 칠하는 방식(셰이더)
   땅 모양은 실제 해안선 자료, 색·구름·도시 불빛은 수식으로 만든다.
   ===================================================================== */
const GLOBE=(()=>{
const D2R=Math.PI/180,RE=6371;
const ll2v=(lat,lon)=>{const a=lat*D2R,o=lon*D2R,c=Math.cos(a);return[c*Math.sin(o),Math.sin(a),c*Math.cos(o)];};
const v2ll=v=>[Math.asin(Math.max(-1,Math.min(1,v[1])))/D2R,Math.atan2(v[0],v[2])/D2R];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function slerp(a,b,t){const d=Math.max(-1,Math.min(1,dot(a,b))),w=Math.acos(d);if(w<1e-5)return a;const s=Math.sin(w),p=Math.sin((1-t)*w)/s,q=Math.sin(t*w)/s;return[a[0]*p+b[0]*q,a[1]*p+b[1]*q,a[2]*p+b[2]*q];}
const km=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(ll2v(a.lat,a.lon),ll2v(b.lat,b.lon)))))*RE;

let gl,cv,ov,ox,prog,U={},W=1,H=1,dpr=1,rs=1,ok=false;
const cam={lat:30,lon:127,dist:3.1,tl:30,to:127,td:3.1,offY:0,tOffY:0,offX:0,tOffX:0},FOV=.42;
let R=[1,0,0,0,1,0,0,0,1],ro=[0,0,3];
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;
uniform vec2 uRes,uOff;uniform mat3 uRot;uniform float uDist,uTime,uFov;uniform vec3 uSun;uniform sampler2D uMap;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.02+7.1;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*noise(p);p=p*2.02+7.1;a*=.5;}return s;}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes-uOff)/uRes.y*2.;
  vec3 ro=uRot*vec3(0.,0.,uDist),rd=normalize(uRot*vec3(p*uFov,-1.));
  float b=dot(ro,rd),c=dot(ro,ro)-1.,h=b*b-c;
  vec3 sq=rd*190.,g=floor(sq);float st=hash(g);
  vec3 col=vec3(step(.9965,st))*smoothstep(.42,.05,length(fract(sq)-.5))*(.5+.5*sin(uTime*1.7+st*90.))*vec3(.9,.95,1.)*1.4;
  col+=vec3(.05,.035,.11)*pow(fbm3(rd*2.2+4.),2.)*1.6+vec3(.012,.016,.04);
  float dC=sqrt(max(dot(ro,ro)-b*b,0.));
  if(h>0.&&b<0.){
    vec3 n=ro+rd*(-b-sqrt(h));
    vec2 uv=vec2(atan(n.x,n.z)/6.2831853+.5,.5-asin(clamp(n.y,-1.,1.))/3.14159265);
    vec4 m=texture2D(uMap,uv);float land=smoothstep(.3,.62,m.r),al=abs(n.y);
    float nz=fbm(n*5.5+3.),nz2=fbm3(n*24.+1.);
    vec3 lc=mix(vec3(.055,.23,.09),vec3(.24,.4,.12),smoothstep(.3,.7,nz2+(nz-.5)*.6));
    float dry=smoothstep(.2,.33,al)*(1.-smoothstep(.47,.6,al))*smoothstep(.36,.58,nz+.08);
    lc=mix(lc,vec3(.78,.63,.4)*(.85+.3*nz2),dry);
    lc=mix(lc,vec3(.36,.38,.28),smoothstep(.76,.87,al));
    lc=mix(lc,vec3(.93,.96,1.),smoothstep(.875,.93,al+(nz-.5)*.1));
    lc*=.78+.44*nz2;
    vec3 oc=mix(vec3(.012,.05,.17),vec3(.04,.27,.42),smoothstep(.03,.5,m.a));
    oc=mix(oc,vec3(.8,.9,1.),smoothstep(.955,.985,al+(nz-.5)*.03));
    vec3 base=mix(oc,lc,land);base+=vec3(.22)*m.g*.45*land;
    float ndl=dot(n,uSun),day=smoothstep(-.12,.24,ndl);
    vec3 cl3=n*3.1+vec3(uTime*.008,0.,uTime*.005);
    float cl=smoothstep(.5,.74,fbm(cl3)+.12*nz2);
    float sp=pow(max(dot(reflect(rd,n),uSun),0.),150.)*(1.-land)*(1.-cl);
    vec3 lit=base*(.035+.98*day*(.55+.45*max(ndl,0.)))+vec3(1.,.9,.72)*sp*.5*day;
    lit=mix(lit,vec3(1.)*(.05+.95*day),cl*.78);
    lit+=vec3(1.,.72,.36)*m.b*(1.-day)*1.5*(1.-cl*.6);
    float tw=smoothstep(-.14,.02,ndl)*(1.-smoothstep(.02,.26,ndl));lit+=vec3(.55,.22,.08)*tw*.22;
    float fr=pow(1.-max(dot(n,-rd),0.),2.6);lit+=vec3(.25,.52,1.)*fr*(.22+.78*day);
    col=mix(col+vec3(.28,.55,1.)*.6,lit,smoothstep(0.,.012,h));
  }else if(b<0.){
    vec3 q=normalize(ro+rd*(-b));float sun=.3+.7*smoothstep(-.45,.35,dot(q,uSun));
    col+=vec3(.28,.55,1.)*exp(-(dC-1.)*15.)*.75*sun+vec3(.1,.25,.6)*exp(-(dC-1.)*4.)*.18*sun;
  }
  gl_FragColor=vec4(pow(col,vec3(.9)),1.);
}`;
function buildMap(){
  const TW=2048,TH=1024,mk=()=>{const c=document.createElement('canvas');c.width=TW;c.height=TH;return c;};
  const X=lon=>(lon+180)/360*TW,Y=lat=>(90-lat)/180*TH;
  const c1=mk(),x1=c1.getContext('2d');x1.fillStyle='#000';x1.fillRect(0,0,TW,TH);x1.fillStyle='#fff';
  const c3=mk(),x3=c3.getContext('2d');x3.fillStyle='#000';x3.fillRect(0,0,TW,TH);x3.strokeStyle='#fff';x3.lineWidth=1.1;
  for(const r of WORLD){x1.beginPath();x3.beginPath();for(let i=0;i<r.length;i+=2){const px=X(r[i]),py=Y(r[i+1]);if(i){x1.lineTo(px,py);x3.lineTo(px,py);}else{x1.moveTo(px,py);x3.moveTo(px,py);}}x1.closePath();x1.fill();x3.closePath();x3.stroke();}
  const small=document.createElement('canvas');small.width=256;small.height=128;const xs=small.getContext('2d');xs.drawImage(c1,0,0,256,128);
  const c2=mk(),x2=c2.getContext('2d');x2.imageSmoothingEnabled=true;x2.drawImage(small,0,0,TW,TH);
  const L=x1.getImageData(0,0,TW,TH).data,isLand=(px,py)=>{px=((px|0)%TW+TW)%TW;py=Math.max(0,Math.min(TH-1,py|0));return L[(py*TW+px)*4]>128;};
  const c4=mk(),x4=c4.getContext('2d');x4.fillStyle='#000';x4.fillRect(0,0,TW,TH);
  let s=12345;const rnd=()=>{s=(s*1664525+1013904223)|0;return((s>>>8)&0xffff)/65536;},gs=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.2;
  x4.fillStyle='rgba(255,255,255,.5)';
  for(let i=0;i<9000;i++){const a=AIRPORTS[(rnd()*AIRPORTS.length)|0],px=X(a.lon+gs()*4.5),py=Y(a.lat+gs()*3.2);if(isLand(px,py))x4.fillRect(px,py,1.4,1.4);}
  x4.fillStyle='rgba(255,255,255,.28)';
  for(let i=0;i<5000;i++){const px=rnd()*TW,py=Y(-45+rnd()*110);if(isLand(px,py))x4.fillRect(px,py,1.2,1.2);}
  for(const a of AIRPORTS){const px=X(a.lon),py=Y(a.lat),q=x4.createRadialGradient(px,py,0,px,py,9);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(.3,'rgba(255,255,255,.4)');q.addColorStop(1,'rgba(255,255,255,0)');x4.fillStyle=q;x4.fillRect(px-9,py-9,18,18);}
  const A=x2.getImageData(0,0,TW,TH).data,B=x3.getImageData(0,0,TW,TH).data,C=x4.getImageData(0,0,TW,TH).data,out=new Uint8Array(TW*TH*4);
  for(let i=0;i<TW*TH*4;i+=4){out[i]=L[i];out[i+1]=B[i];out[i+2]=C[i];out[i+3]=A[i];}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,TW,TH,0,gl.RGBA,gl.UNSIGNED_BYTE,out);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
}
function init(glCanvas,overlay){
  cv=glCanvas;ov=overlay;ox=ov.getContext('2d');
  gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'})||cv.getContext('experimental-webgl');
  if(!gl)return false;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o;};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(prog));return false;}
  gl.useProgram(prog);for(const n of['uRes','uOff','uRot','uDist','uTime','uFov','uSun','uMap'])U[n]=gl.getUniformLocation(prog,n);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const l=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  buildMap();ok=true;resize();return true;
}
let quality=1;
function resize(){
  dpr=Math.min(window.devicePixelRatio||1,2);rs=Math.min(dpr,1.5)*quality;W=innerWidth;H=innerHeight;
  if(cv){cv.width=Math.max(2,W*rs|0);cv.height=Math.max(2,H*rs|0);}ov.width=W*dpr|0;ov.height=H*dpr|0;
}
function lower(){if(quality>.55){quality-=.15;resize();}}
function camUpdate(dt){
  const k=Math.min(1,dt*4.5);let dl=cam.to-cam.lon;while(dl>180)dl-=360;while(dl<-180)dl+=360;cam.lon+=dl*k;cam.lat+=(cam.tl-cam.lat)*k;cam.dist+=(cam.td-cam.dist)*k;
  cam.offY+=(cam.tOffY-cam.offY)*k;cam.offX+=(cam.tOffX-cam.offX)*k;
  const z=ll2v(cam.lat,cam.lon),x=norm(cross([0,1,0],z)),y=cross(z,x);R=[x[0],x[1],x[2],y[0],y[1],y[2],z[0],z[1],z[2]];ro=[z[0]*cam.dist,z[1]*cam.dist,z[2]*cam.dist];
}
/* 지구 위 한 점(단위 벡터 × 고도)을 화면 좌표로 */
function proj(v,alt=0){
  const s=1+alt,p=[v[0]*s,v[1]*s,v[2]*s],cx=p[0]*R[0]+p[1]*R[1]+p[2]*R[2],cy=p[0]*R[3]+p[1]*R[4]+p[2]*R[5],cz=p[0]*R[6]+p[1]*R[7]+p[2]*R[8];
  const d=cam.dist-cz,f=H/2/FOV;const vis=dot(p,ro)>1-(alt>0?alt*cam.dist*1.2:0);
  return{x:W/2+cam.offX+cx/d*f,y:H/2-cam.offY-cy/d*f,vis,d};
}
const radius=()=>{const f=H/2/FOV;return f/Math.sqrt(cam.dist*cam.dist-1);};
function draw(time,sun){
  if(!ok)return;
  gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(U.uRes,cv.width,cv.height);gl.uniform2f(U.uOff,cam.offX*rs,cam.offY*rs);gl.uniformMatrix3fv(U.uRot,false,new Float32Array(R));
  gl.uniform1f(U.uDist,cam.dist);gl.uniform1f(U.uTime,time);gl.uniform1f(U.uFov,FOV);gl.uniform3f(U.uSun,sun[0],sun[1],sun[2]);gl.uniform1i(U.uMap,0);gl.drawArrays(gl.TRIANGLES,0,3);
}
/* 대권 항로를 선으로. from→to 벡터, t0~t1 구간, 높이 솟는 호 */
function arc(a,b,t0,t1,alt,col,w,glow){
  const n=Math.max(8,Math.ceil(Math.acos(Math.max(-1,Math.min(1,dot(a,b))))*26));let pen=false;ox.beginPath();
  for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n,v=slerp(a,b,t),p=proj(v,Math.sin(t*Math.PI)*alt);if(!p.vis){pen=false;continue;}if(pen)ox.lineTo(p.x*dpr,p.y*dpr);else{ox.moveTo(p.x*dpr,p.y*dpr);pen=true;}}
  ox.lineWidth=w*dpr;ox.strokeStyle=col;if(glow){ox.shadowColor=glow;ox.shadowBlur=8*dpr;}ox.stroke();ox.shadowBlur=0;
}
function clear(){ox.setTransform(1,0,0,1,0,0);ox.clearRect(0,0,ov.width,ov.height);}
function sunAt(utcH){const lon=-(utcH-12)*15;return ll2v(12,lon);}
return{init,resize,lower,camUpdate,draw,proj,arc,clear,cam,ll2v,v2ll,slerp,km,radius,sunAt,get ctx(){return ox;},get dpr(){return dpr;},get ok(){return ok;}};
})();
