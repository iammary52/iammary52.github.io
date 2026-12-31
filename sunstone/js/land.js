'use strict';
/* =====================================================================
   land.js — 비행기 옆모습 그리기 + 착륙 미니게임
   ===================================================================== */
const TAU=Math.PI*2;
/* 비행기 옆모습. 코가 오른쪽. s = 기준 길이(픽셀) */
function drawPlane(c,T,o){
  const s=o.s,Lp=T.L*s,r=T.R*s*(T.deck?1.0:1),col=o.col||'#1f6fe0',col2=o.col2||'#9ad0ff',dark=o.dark,t=o.t||0;
  c.save();c.translate(o.x,o.y);c.rotate(o.rot||0);c.lineJoin=c.lineCap='round';
  const body=()=>{c.beginPath();c.moveTo(Lp/2,r*.18);c.bezierCurveTo(Lp/2-r*.2,-r*.5,Lp/2-r*1.2,-r,Lp/2-r*2.6,-r);
    if(T.hump){c.lineTo(Lp*.5-r*2.2,-r);c.bezierCurveTo(Lp*.5-r*3.4,-r*1.75,Lp*.5-r*4.6,-r*1.7,Lp*.16,-r*1.62);c.bezierCurveTo(Lp*.08,-r*1.55,Lp*.04,-r*1.05,-Lp*.02,-r);}
    c.lineTo(-Lp/2+r*3.2,-r);c.quadraticCurveTo(-Lp/2+r*.8,-r*.95,-Lp/2,-r*.6);c.lineTo(-Lp/2,-r*.25);c.quadraticCurveTo(-Lp/2+r*2,r*.6,-Lp/2+r*5,r);
    c.lineTo(Lp/2-r*2.2,r);c.bezierCurveTo(Lp/2-r*.9,r,Lp/2-r*.1,r*.7,Lp/2,r*.18);c.closePath();};
  const fin=()=>{c.beginPath();if(T.ttail){c.moveTo(-Lp/2+r*3.6,-r*.9);c.lineTo(-Lp/2+r*.9,-r*3.5);c.lineTo(-Lp/2-r*.3,-r*3.5);c.lineTo(-Lp/2+r*.5,-r*.7);}
    else{c.moveTo(-Lp/2+r*4.6,-r*.95);c.lineTo(-Lp/2+r*1.3,-r*(T.wide?3.6:3.9));c.lineTo(-Lp/2-r*.1,-r*(T.wide?3.6:3.9));c.lineTo(-Lp/2+r*.7,-r*.7);}c.closePath();};
  if(dark){c.fillStyle=dark;}
  // 꼬리날개
  fin();if(!dark){const q=c.createLinearGradient(0,-r*4,0,-r);q.addColorStop(0,col2);q.addColorStop(1,col);c.fillStyle=q;}c.fill();
  // 먼 쪽 엔진(4발기)
  const eng=(ex,ey,k)=>{const el=r*2.1*k*(T.big?1.3:1),eh=r*.56*k*(T.big?1.35:1);c.beginPath();c.moveTo(ex+el*.5,ey-eh);c.lineTo(ex-el*.4,ey-eh*.8);c.quadraticCurveTo(ex-el*.6,ey,ex-el*.4,ey+eh*.8);c.lineTo(ex+el*.5,ey+eh);c.quadraticCurveTo(ex+el*.62,ey,ex+el*.5,ey-eh);c.closePath();
    if(!dark){const q=c.createLinearGradient(0,ey-eh,0,ey+eh);q.addColorStop(0,'#f4f6fa');q.addColorStop(1,'#9aa3b4');c.fillStyle=q;}c.fill();
    if(!dark){c.fillStyle=col;c.fillRect(ex+el*.34,ey-eh,el*.1,eh*2);c.fillStyle='#2a3040';c.beginPath();c.ellipse(ex+el*.53,ey,el*.05,eh*.82,0,0,TAU);c.fill();}};
  // 동체
  body();
  if(!dark){const q=c.createLinearGradient(0,-r,0,r);q.addColorStop(0,'#ffffff');q.addColorStop(.55,'#eef1f6');q.addColorStop(1,'#a8b0c0');c.fillStyle=q;}c.fill();
  if(!dark){c.save();body();c.clip();
    if(o.livery){const lv=o.livery;
      if(lv==='rainbow'){['#ff4a5a','#ff9a3a','#ffe14d','#5fd86a','#3aa8ff','#8a6aff'].forEach((k,i)=>{c.fillStyle=k;c.beginPath();c.moveTo(-Lp*.5+i*Lp*.13,r*1.2);c.lineTo(-Lp*.38+i*Lp*.13,r*1.2);c.lineTo(-Lp*.2+i*Lp*.13,-r*2);c.lineTo(-Lp*.32+i*Lp*.13,-r*2);c.fill();});}
      else if(lv==='night'){const q=c.createLinearGradient(-Lp/2,0,Lp/2,0);q.addColorStop(0,'#0a1040');q.addColorStop(1,'#3a2a8a');c.fillStyle=q;c.fillRect(-Lp/2,-r*2,Lp,r*4);c.fillStyle='#fff';for(let i=0;i<26;i++)c.fillRect(-Lp*.45+((i*97)%100)/100*Lp*.9,-r*.9+((i*53)%100)/100*r*1.7,r*.07,r*.07);}
      else if(lv==='gold'){const q=c.createLinearGradient(0,-r,0,r);q.addColorStop(0,'#fff3b0');q.addColorStop(.5,'#ffc83a');q.addColorStop(1,'#a8721a');c.fillStyle=q;c.fillRect(-Lp/2,-r*2,Lp,r*4);}
      else if(lv==='flower'){c.fillStyle='#ffe6ef';c.fillRect(-Lp/2,-r*2,Lp,r*4);for(let i=0;i<9;i++){const fx=-Lp*.4+i*Lp*.1,fy=(i%2?-.3:.35)*r;c.fillStyle=['#ff6a9a','#ffb03a','#8a6aff'][i%3];for(let k=0;k<5;k++){c.beginPath();c.arc(fx+Math.cos(k*1.256)*r*.2,fy+Math.sin(k*1.256)*r*.2,r*.15,0,TAU);c.fill();}c.fillStyle='#ffe14d';c.beginPath();c.arc(fx,fy,r*.11,0,TAU);c.fill();}}
      else{c.fillStyle='#f6ead0';c.fillRect(-Lp/2,-r*2,Lp,r*4);c.fillStyle=col;c.fillRect(-Lp/2,-r*.2,Lp,r*.34);c.fillStyle=col2;c.fillRect(-Lp/2,r*.2,Lp,r*.14);}
    }else{c.fillStyle=col;c.beginPath();c.moveTo(-Lp/2,-r*1.2);c.lineTo(-Lp/2+r*5.5,-r*1.2);c.lineTo(-Lp/2+r*3,r*1.2);c.lineTo(-Lp/2,r*1.2);c.fill();
      c.fillStyle=col2;c.beginPath();c.moveTo(-Lp/2+r*5.5,-r*1.2);c.lineTo(-Lp/2+r*6.3,-r*1.2);c.lineTo(-Lp/2+r*3.8,r*1.2);c.lineTo(-Lp/2+r*3,r*1.2);c.fill();
      c.fillStyle=col;c.globalAlpha=.9;c.fillRect(-Lp/2,r*.42,Lp,r*.1);c.globalAlpha=1;}
    c.fillStyle='rgba(60,70,95,.28)';c.fillRect(-Lp/2,r*.62,Lp,r*.5);c.restore();
    // 창문
    c.fillStyle='#1c2a48';const wy=-r*.28,wn=Math.round(Lp/(r*.42)*.62);for(let i=0;i<wn;i++){const wx=-Lp*.33+i*(Lp*.66/wn);c.fillRect(wx,wy,r*.14,r*.2);}
    if(T.deck){for(let i=0;i<wn;i++){const wx=-Lp*.33+i*(Lp*.66/wn);c.fillRect(wx,wy-r*.56,r*.14,r*.17);}}
    if(T.hump){for(let i=0;i<Math.round(wn*.3);i++)c.fillRect(Lp*.12+i*(Lp*.66/wn),-r*1.3,r*.13,r*.16);}
    c.beginPath();const cy0=T.hump?-r*1.28:-r*.42,cx0=T.hump?Lp/2-r*3.1:Lp/2-r*1.05;c.moveTo(cx0,cy0);c.lineTo(cx0+r*.62,cy0+r*.12);c.lineTo(cx0+r*.5,cy0+r*.4);c.lineTo(cx0-r*.2,cy0+r*.36);c.closePath();c.fill();
    c.strokeStyle='rgba(40,50,80,.35)';c.lineWidth=Math.max(.6,r*.04);for(const dx of[Lp*.36,-Lp*.3]){c.strokeRect(dx,-r*.45,r*.3,r*.9);}
    body();c.strokeStyle='rgba(20,28,50,.55)';c.lineWidth=Math.max(.8,r*.05);c.stroke();
  }
  // 수평 꼬리날개
  c.fillStyle=dark||'#c9d0dc';c.beginPath();const hy=T.ttail?-r*3.4:-r*.45;c.moveTo(-Lp/2+r*2.6,hy);c.lineTo(-Lp/2-r*.5,hy-r*.12);c.lineTo(-Lp/2-r*.5,hy+r*.1);c.lineTo(-Lp/2+r*2,hy+r*.2);c.closePath();c.fill();
  if(T.eng===2)eng(-Lp*.11,r*.98,.9);
  // 날개
  if(T.high){c.fillStyle=dark||'#d8dde6';c.beginPath();c.moveTo(Lp*.14,-r*1.08);c.lineTo(-Lp*.1,-r*1.08);c.lineTo(-Lp*.12,-r*.86);c.lineTo(Lp*.12,-r*.86);c.closePath();c.fill();
    const ex=Lp*.07,ey=-r*.62;c.fillStyle=dark||'#eef1f6';c.beginPath();c.ellipse(ex,ey,r*1.25,r*.36,0,0,TAU);c.fill();
    if(!dark){c.strokeStyle='rgba(30,40,70,.55)';c.lineWidth=Math.max(1,r*.1);const pr=r*1.25;c.beginPath();c.moveTo(ex+r*1.3,ey-pr);c.lineTo(ex+r*1.3,ey+pr);c.stroke();c.fillStyle='rgba(200,210,230,.18)';c.beginPath();c.ellipse(ex+r*1.3,ey,r*.2,pr,0,0,TAU);c.fill();
      c.strokeStyle='rgba(30,40,70,.85)';const a=t*40;c.beginPath();c.moveTo(ex+r*1.3,ey-Math.cos(a)*pr);c.lineTo(ex+r*1.3,ey+Math.cos(a)*pr);c.stroke();}
  }else{
    c.fillStyle=dark||'#b9c2d0';c.beginPath();c.moveTo(Lp*.1,r*.5);c.lineTo(-Lp*.19,r*.18);c.lineTo(-Lp*.24,r*.2);c.lineTo(-Lp*.12,r*.78);c.closePath();c.fill();
    if(!dark){c.strokeStyle='rgba(30,40,70,.4)';c.lineWidth=Math.max(.6,r*.04);c.stroke();}
    const tx=-Lp*.215,ty=r*.19;c.fillStyle=dark||col;
    if(T.wl==='shark'||T.wl==='blend'){c.beginPath();c.moveTo(tx+r*.5,ty);c.lineTo(tx-r*.5,ty-r*1.2);c.lineTo(tx-r*.8,ty-r*1.2);c.lineTo(tx-r*.3,ty+r*.05);c.fill();}
    else if(T.wl==='split'){c.beginPath();c.moveTo(tx+r*.5,ty);c.lineTo(tx-r*.4,ty-r*1.1);c.lineTo(tx-r*.7,ty-r*1.1);c.lineTo(tx-r*.3,ty);c.lineTo(tx-r*.8,ty+r*.7);c.lineTo(tx-r*.5,ty+r*.7);c.fill();}
    else if(T.wl==='curve'){c.beginPath();c.moveTo(tx+r*.6,ty);c.quadraticCurveTo(tx-r*.6,ty-r*.1,tx-r*1.3,ty-r*1.3);c.lineTo(tx-r*1.6,ty-r*1.25);c.quadraticCurveTo(tx-r*.9,ty+r*.1,tx-r*.3,ty+r*.1);c.fill();}
    else if(T.wl==='rake'){c.beginPath();c.moveTo(tx+r*.5,ty);c.lineTo(tx-r*1.8,ty-r*.35);c.lineTo(tx-r*.4,ty+r*.08);c.fill();}
    else if(T.wl==='fence'){c.beginPath();c.moveTo(tx+r*.3,ty-r*.5);c.lineTo(tx-r*.5,ty-r*.6);c.lineTo(tx-r*.2,ty+r*.5);c.lineTo(tx+r*.2,ty+r*.5);c.fill();}
    eng(Lp*.07,r*1.28,1);
  }
  // 바퀴
  if(o.gear||T.fix){c.strokeStyle=dark||'#555e70';c.lineWidth=Math.max(1,r*.12);c.fillStyle=dark||'#22262e';const gl=T.high?r*1.15:r*1.25,wr=r*.3;
    for(const[gx,n]of[[Lp*.37,1],[-Lp*.05,T.wide?3:2]]){c.beginPath();c.moveTo(gx,r*.8);c.lineTo(gx,r+gl-wr);c.stroke();for(let i=0;i<n;i++){c.beginPath();c.arc(gx+(i-(n-1)/2)*wr*1.9,r+gl-wr,wr,0,TAU);c.fill();}}}
  if(o.lights&&!dark){c.fillStyle='rgba(255,60,60,.95)';c.beginPath();c.arc(0,r*1.02,r*.12,0,TAU);c.fill();const b=(t*1.2)%1<.12;if(b){c.fillStyle='#fff';c.beginPath();c.arc(-Lp*.2,r*.2,r*.22,0,TAU);c.fill();}
    const q=c.createRadialGradient(Lp*.38,r*1.3,0,Lp*.38,r*1.3,r*7);q.addColorStop(0,'rgba(255,250,220,.75)');q.addColorStop(1,'rgba(255,250,220,0)');c.fillStyle=q;c.beginPath();c.moveTo(Lp*.38,r*1.2);c.lineTo(Lp*.38+r*9,r*.2);c.lineTo(Lp*.38+r*9,r*3.6);c.closePath();c.fill();}
  c.restore();
}
/* 바퀴가 땅에 닿는 높이(동체 중심에서 아래로) */
const gearDrop=(T,s)=>T.R*s*(1+(T.high?1.15:1.25));

/* ---------------- 착륙 미니게임 ---------------- */
const LAND=(()=>{
let cv,c,W,H,dpr,run=false,o,cb,st,raf,last=0,hold=false,keyH=false;
const GS=.105; // 활공각(기울기)
function start(opt,done){
  cv=document.getElementById('land');c=cv.getContext('2d');o=opt;cb=done;cv.classList.remove('hide');resize();
  const d=o.diff||0;
  st={x:-1500,alt:1500*GS+ (Math.random()*30-10),vs:-150*GS,vx:150,t:0,phase:'app',gust:[8,15,24][d],rw:[760,620,430][d],zone:[320,280,220][d],smoke:[],call:{},msg:'',msgT:0,roll:0,res:null,shake:0,grace:1.1,dev:0,devN:0,
    clouds:Array.from({length:9},(_,i)=>({x:Math.random()*2400-1600,y:.08+Math.random()*.42,s:.6+Math.random()*1.2,v:.15+Math.random()*.3})),seed:Math.random()*100};
  run=true;last=performance.now();hold=false;keyH=false;raf=requestAnimationFrame(loop);
}
function resize(){if(!cv)return;dpr=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;}
function say(s){if(!o.voice)return;try{const u=new SpeechSynthesisUtterance(s);u.lang='en-US';u.rate=1.25;u.volume=.8;speechSynthesis.speak(u);}catch(e){}}
function finish(){run=false;cancelAnimationFrame(raf);cv.classList.add('hide');const r=st.res;st=null;cb(r);}
function step(dt){
  const s=st;s.t+=dt;if(s.msgT>0)s.msgT-=dt;if(s.shake>0)s.shake=Math.max(0,s.shake-dt*30);
  for(const p of s.smoke){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*14;}s.smoke=s.smoke.filter(p=>p.l>0);
  if(s.phase==='app'){
    const h=hold||keyH;if(s.grace>0)s.grace-=dt;
    const g=(Math.sin(s.t*2.3+s.seed)+Math.sin(s.t*5.1+s.seed*2)*.6+Math.sin(s.t*.9+1)*.8)*s.gust*(s.alt<14?.35:1);
    const ay=(s.grace>0?(-s.vs-150*GS)*2:(h?56:-40))+g;s.vs+=ay*dt;s.vs*=1-.9*dt;s.vs=Math.max(-70,Math.min(45,s.vs));
    s.x+=s.vx*dt;s.alt+=s.vs*dt;
    const ideal=Math.max(0,(140-s.x)*GS);s.dev+=Math.abs(s.alt-ideal);s.devN++;
    for(const[a,w]of[[100,'one hundred'],[50,'fifty'],[30,'thirty'],[20,'twenty'],[10,'ten']]){if(s.alt<a*.33&&!s.call[a]){s.call[a]=1;s.msg=''+a;s.msgT=.7;say(w);if(o.sfx)o.sfx('call');
        if(a===20&&o.airbus){setTimeout(()=>{if(st&&st.phase==='app'){st.msg='RETARD';st.msgT=.8;say('retard, retard');}},350);}}}
    if(s.alt<=0){s.alt=0;const sink=-s.vs,fpm=Math.round(sink*13),inZone=s.x>=20&&s.x<=s.zone,onRw=s.x>=-25&&s.x<=s.rw-90;
      let r=sink<7?0:sink<14?1:sink<25?2:3;if(!inZone&&r<2)r++;
      if(!onRw){s.res={fail:1,why:s.x<0?'활주로에 못 미쳤다':'활주로를 지나쳤다',fpm};s.phase='fail';s.msg=s.res.why;s.msgT=9;s.shake=14;if(o.sfx)o.sfx('thud');}
      else{s.res={rating:r,fpm,zone:inZone,x:s.x};s.phase='roll';s.shake=[2,5,10,18][r];if(o.sfx)o.sfx(r<2?'touch':'thud');for(let i=0;i<10+r*6;i++)s.smoke.push({x:s.x-20+Math.random()*10,y:0,vx:-30-Math.random()*50,vy:-8-Math.random()*20,r:3+Math.random()*4,l:.7+Math.random()*.6});
        setTimeout(()=>{if(o.sfx)o.sfx('rev');},350);}
    }else if(s.x>s.rw-80){s.res={fail:1,why:'활주로를 지나쳤다 — 복행!',fpm:0};s.phase='fail';s.msg=s.res.why;s.msgT=9;}
  }else if(s.phase==='roll'){s.vx=Math.max(0,s.vx-78*dt);s.x+=s.vx*dt;s.roll+=dt;if(s.roll>1.3&&Math.random()<dt*12&&s.vx>20)s.smoke.push({x:s.x-40,y:-4,vx:-60,vy:-10,r:4,l:.5});if(s.roll>2.4)s.phase='done';}
  else if(s.phase==='fail'){s.x+=s.vx*dt*.9;if(s.alt>0||s.res.why.includes('복행'))s.alt+=40*dt;s.roll+=dt;if(s.roll>1.5)s.phase='done';}
}
function draw(){
  const s=st,T=o.type,night=o.night,dusk=o.dusk,k=W/Math.min(640,Math.max(390,W*.62)),gy=H*.76,px=W*.3;
  const X=x=>px+(x-s.x)*k,sx=s.shake?(Math.random()-.5)*s.shake:0,sy=s.shake?(Math.random()-.5)*s.shake:0;
  c.setTransform(dpr,0,0,dpr,sx*dpr,sy*dpr);
  const q=c.createLinearGradient(0,0,0,gy);
  if(night){q.addColorStop(0,'#050a24');q.addColorStop(1,'#1a2a5a');}else if(dusk){q.addColorStop(0,'#2a2a6a');q.addColorStop(.6,'#e0607a');q.addColorStop(1,'#ffc46b');}
  else if(o.wx==='rain'){q.addColorStop(0,'#5a6678');q.addColorStop(1,'#aab4c0');}else{q.addColorStop(0,'#2a8ae0');q.addColorStop(1,'#bfe6ff');}
  c.fillStyle=q;c.fillRect(-20,-20,W+40,H+40);
  if(night){c.fillStyle='#fff';for(let i=0;i<70;i++){const hx=(i*193.7)%W,hy=(i*97.3)%(gy*.8);c.globalAlpha=.3+((i*37)%10)/14;c.fillRect(hx,hy,1.4,1.4);}c.globalAlpha=1;c.fillStyle='#f4f2e0';c.beginPath();c.arc(W*.78,H*.16,22,0,TAU);c.fill();}
  else{const sxp=W*.78,syp=dusk?gy-40:H*.15,qs=c.createRadialGradient(sxp,syp,0,sxp,syp,150);qs.addColorStop(0,dusk?'rgba(255,220,140,.95)':'rgba(255,255,230,.9)');qs.addColorStop(1,'rgba(255,255,230,0)');c.fillStyle=qs;c.fillRect(sxp-150,syp-150,300,300);c.fillStyle=dusk?'#ffe0a0':'#fffbe8';c.beginPath();c.arc(sxp,syp,dusk?30:22,0,TAU);c.fill();}
  // 먼 풍경
  const far=(f,fn)=>{const off=-(s.x*f*k)%1;fn(off);};
  const env=o.env;c.fillStyle=night?'#0c1430':dusk?'#4a3066':o.wx==='rain'?'#77808e':'#7fa6d8';
  if(env==='m'||env==='n'){c.beginPath();c.moveTo(0,gy);for(let i=0;i<=40;i++){const wx=i/40*W,u=(wx+s.x*.12*k)/170;c.lineTo(wx,gy-70-Math.abs(Math.sin(u)*90+Math.sin(u*2.3+1)*46)-(env==='m'?40:0));}c.lineTo(W,gy);c.fill();
    c.fillStyle=night?'#c8d0f0':'#fff';c.globalAlpha=.75;c.beginPath();for(let i=0;i<=40;i++){const wx=i/40*W,u=(wx+s.x*.12*k)/170,hh=70+Math.abs(Math.sin(u)*90+Math.sin(u*2.3+1)*46)+(env==='m'?40:0);if(hh>150){c.rect(wx-W/80,gy-hh,W/40+1,(hh-150)*.7);}}c.fill();c.globalAlpha=1;}
  else if(env==='c'){for(let i=0;i<46;i++){const bx=((i*83+ -s.x*.14*k)%(W+200)+W+200)%(W+200)-100,bh=30+((i*47)%90),bw=16+((i*29)%22);c.fillStyle=night?'#0c1430':dusk?'#4a3066':'#6e93c4';c.fillRect(bx,gy-bh,bw,bh);
      if(night||dusk){c.fillStyle='rgba(255,220,130,.8)';for(let wy2=gy-bh+5;wy2<gy-6;wy2+=7)for(let wx2=bx+3;wx2<bx+bw-3;wx2+=5)if(((wx2*7+wy2*13+i)|0)%3===0)c.fillRect(wx2,wy2,2,3);}}}
  else if(env==='d'){c.fillStyle=night?'#2a2440':dusk?'#8a4a5a':'#d8b888';c.beginPath();c.moveTo(0,gy);for(let i=0;i<=40;i++){const wx=i/40*W,u=(wx+s.x*.1*k)/260;c.lineTo(wx,gy-26-Math.sin(u)*18-Math.sin(u*2.7)*9);}c.lineTo(W,gy);c.fill();}
  // 구름
  for(const cl of s.clouds){const cx=((cl.x-s.x*cl.v)*k%(W+400)+W+400)%(W+400)-200,cy=gy*cl.y;c.fillStyle=night?'rgba(120,140,200,.16)':o.wx==='rain'?'rgba(70,80,96,.5)':'rgba(255,255,255,.75)';for(let j=0;j<5;j++){c.beginPath();c.ellipse(cx+j*22*cl.s-44*cl.s,cy+(j%2?-6:3)*cl.s,26*cl.s,13*cl.s,0,0,TAU);c.fill();}}
  // 땅
  const sea=env==='s';
  c.fillStyle=sea?(night?'#0a1a3a':dusk?'#5a4a7a':'#1f6ab8'):env==='d'?(night?'#3a3244':'#d9bb85'):env==='n'?(night?'#8a94b8':'#eef4fb'):(night?'#16301e':dusk?'#5a6a3a':'#4a9a4a');c.fillRect(-20,gy,W+40,H-gy+20);
  if(sea){c.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<50;i++){const wx=((i*131-s.x*k*(.5+(i%5)*.12))%(W+60)+W+60)%(W+60)-30;if(X(-60)>wx)c.fillRect(wx,gy+8+(i*29)%(H-gy-10),10+(i%4)*5,1.5);}
    const lx0=X(-70);c.fillStyle=env==='d'?'#d9bb85':night?'#16301e':'#3f8f44';c.fillRect(lx0,gy,W-lx0+30,H-gy+20);c.fillStyle=night?'#c8b890':'#f0e2b0';c.fillRect(lx0-14,gy,16,H-gy+20);}
  // 활주로 · 등화
  const r0=X(0),r1=X(s.rw);c.fillStyle='#2b2e36';c.fillRect(r0,gy-2,r1-r0,9);c.fillStyle='#e8e8e8';for(let m=40;m<s.rw-40;m+=60)c.fillRect(X(m),gy+1,22*k,1.6);
  c.fillStyle='#fff';for(let i=0;i<6;i++)c.fillRect(r0+4+i*5*k,gy-2,2.4*k,3);c.fillRect(X(140),gy-2,26*k,3);
  c.fillStyle='rgba(120,255,160,.5)';c.fillRect(X(20),gy+7,(s.zone-20)*k,2.5);
  for(let m=0;m<=s.rw;m+=50){c.fillStyle=m<1?'#4dff7a':m>s.rw-60?'#ff4a4a':'#ffe9a8';c.beginPath();c.arc(X(m),gy-3,2.2,0,TAU);c.fill();if(night){c.globalAlpha=.25;c.beginPath();c.arc(X(m),gy-3,7,0,TAU);c.fill();c.globalAlpha=1;}}
  const fl=Math.floor(s.t*9)%8;for(let i=1;i<=7;i++){const ax=X(-i*42);c.strokeStyle='#666';c.lineWidth=1.5;c.beginPath();c.moveTo(ax,gy);c.lineTo(ax,gy-8-i*1.5);c.stroke();c.fillStyle=(7-i)===fl?'#fff':'#ffcf80';c.beginPath();c.arc(ax,gy-9-i*1.5,(7-i)===fl?3.4:2,0,TAU);c.fill();}
  // 터미널 · 관제탑
  const tx=X(s.rw*.55);c.fillStyle=night?'#1a2038':'#cfd6e2';c.fillRect(tx,gy-30,150*k,30);c.fillStyle=night?'rgba(255,220,130,.85)':'#5a7aa8';for(let i=0;i<12;i++)c.fillRect(tx+6+i*12*k,gy-22,7*k,8);
  c.fillStyle=night?'#1a2038':'#b9c2d0';c.fillRect(tx+170*k,gy-74,8,74);c.fillStyle=night?'#2a3458':'#8fa0b8';c.fillRect(tx+170*k-9,gy-88,26,16);c.fillStyle='rgba(160,230,255,.9)';c.fillRect(tx+170*k-6,gy-85,20,7);
  // 활공 안내선
  if(s.phase==='app'){c.setLineDash([6,8]);c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=1.5;c.beginPath();c.moveTo(X(140),gy);c.lineTo(X(140-1700),gy-1700*GS*k);c.stroke();c.setLineDash([]);}
  // 비행기
  const S=Math.min(400,W*.52)*k/ (k>1.2?1.15:1),drop=gearDrop(T,S),py=gy-2-s.alt*k-drop;
  c.fillStyle='rgba(0,0,10,.28)';c.beginPath();c.ellipse(X(s.x),gy+2,T.L*S*.42*Math.max(.35,1-s.alt/170),4*Math.max(.4,1-s.alt/170),0,0,TAU);c.fill();
  const pitch=s.phase==='app'?-Math.max(-.02,Math.min(.14,(s.vs+16)*.006+.05)):-Math.max(0,.05-s.roll*.06);
  drawPlane(c,T,{x:X(s.x),y:py,s:S,rot:pitch,col:o.col,col2:o.col2,livery:o.livery,gear:1,lights:night||dusk,t:s.t});
  for(const p of s.smoke){c.fillStyle=`rgba(230,230,235,${Math.min(.6,p.l)})`;c.beginPath();c.arc(X(p.x),gy-2+p.y,p.r,0,TAU);c.fill();}
  if(o.wx==='rain'){c.strokeStyle='rgba(220,235,255,.45)';c.lineWidth=1;c.beginPath();for(let i=0;i<120;i++){const rx=((i*71+s.t*-900)%(W+100)+W+100)%(W+100)-50,ry=((i*113+s.t*700)%H+H)%H;c.moveTo(rx,ry);c.lineTo(rx-7,ry+16);}c.stroke();}
  // 계기
  c.setTransform(dpr,0,0,dpr,0,0);
  const ang=Math.atan2(s.alt,Math.max(1,140-s.x)),d=(ang-Math.atan(GS))/Math.atan(GS),whites=s.x>120?2:d>.35?4:d>.12?3:d>-.12?2:d>-.35?1:0,u=Math.min(1,W/420);
  const bx=W/2-74*u,by=Math.max(54,H*.1);c.fillStyle='rgba(8,12,30,.72)';rr(c,bx-14*u,by-22*u,176*u,62*u,12*u);c.fill();
  for(let i=0;i<4;i++){const wht=i>=4-whites;c.fillStyle=wht?'#fff':'#ff3b3b';c.shadowColor=c.fillStyle;c.shadowBlur=14;c.beginPath();c.arc(bx+12*u+i*41*u,by,13*u,0,TAU);c.fill();}c.shadowBlur=0;
  c.font=`700 ${12*u}px 'B612',sans-serif`;c.textAlign='center';c.fillStyle='#cfe0ff';c.fillText(whites===2?'ON GLIDE PATH':whites>2?'TOO HIGH':'TOO LOW',W/2,by+31*u);
  c.textAlign='left';c.font=`700 ${15*u}px 'B612 Mono',monospace`;c.fillStyle='#fff';c.shadowColor='#000';c.shadowBlur=6;
  c.fillText('ALT '+String(Math.max(0,Math.round(s.alt*3.3))).padStart(4,' ')+' ft',14,H-(o.touch?132:54));c.fillStyle=-s.vs*13>330?'#ff8a8a':-s.vs*13<110?'#8affb0':'#fff';c.fillText('V/S '+String(Math.round(s.vs*13)).padStart(5,' ')+' fpm',14,H-(o.touch?110:32));c.shadowBlur=0;
  if(s.msgT>0){c.globalAlpha=Math.min(1,s.msgT*3);c.textAlign='center';c.font=`700 ${(s.msg.length>8?26:54)*u}px 'B612',sans-serif`;c.fillStyle='#ffe14d';c.shadowColor='#000';c.shadowBlur=12;c.fillText(s.msg,W/2,H*.36);c.shadowBlur=0;c.globalAlpha=1;}
  if(s.t<3.2&&s.phase==='app'){c.textAlign='center';c.font=`700 ${17*u}px 'Noto Sans KR',sans-serif`;c.fillStyle='#fff';c.shadowColor='#000';c.shadowBlur=10;c.fillText(o.touch?'화면을 누르고 있으면 상승 · 떼면 하강':'SPACE(또는 마우스)를 누르고 있으면 상승 · 떼면 하강',W/2,by+70*u);c.font=`500 ${14*u}px 'Noto Sans KR',sans-serif`;c.fillText('흰 불 둘 · 빨간 불 둘을 유지하고, 닿기 직전에 살짝 당겨 사뿐히!',W/2,by+96*u);c.shadowBlur=0;}
  if(s.phase==='done'){const r=s.res;c.fillStyle='rgba(6,8,26,.7)';c.fillRect(0,0,W,H);c.textAlign='center';
    const names=['BUTTER 🧈','좋은 착륙','조금 쿵','하드 랜딩'],cols=['#ffe14d','#8affb0','#ffd0a0','#ff8a8a'];
    c.font=`700 ${44*u}px 'B612',sans-serif`;c.fillStyle=r.fail?'#ff8a8a':cols[r.rating];c.shadowColor=c.fillStyle;c.shadowBlur=24;c.fillText(r.fail?'GO AROUND':names[r.rating],W/2,H*.4);c.shadowBlur=0;
    c.font=`700 ${20*u}px 'B612 Mono',monospace`;c.fillStyle='#fff';c.fillText(r.fail?r.why:`터치다운 −${r.fpm} fpm`+(r.zone?' · 터치다운 존 안착':' · 존을 벗어남'),W/2,H*.4+44*u);
    c.font=`500 ${15*u}px 'Noto Sans KR',sans-serif`;c.fillStyle='#cfe0ff';c.fillText(r.fail?'오토랜드로 다시 내립니다':['승객들이 착륙한 줄도 몰랐습니다','교과서 같은 착륙입니다','커피가 조금 쏟아졌습니다','머리 위 짐칸이 열렸습니다…'][r.rating],W/2,H*.4+76*u);
    if(Math.floor(s.t*2)%2)c.fillText(o.touch?'화면을 누르면 계속':'클릭 또는 SPACE 로 계속',W/2,H*.4+120*u);}
}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function loop(t){if(!run)return;raf=requestAnimationFrame(loop);const dt=Math.min(.033,(t-last)/1000);last=t;if(dt<=0)return;step(dt);draw();}
function down(){if(!run)return;if(st.phase==='done'){finish();return;}hold=true;}
function up(){hold=false;}
addEventListener('keydown',e=>{if(run&&e.code==='Space'){e.preventDefault();if(!e.repeat){if(st.phase==='done')finish();else keyH=true;}}});
addEventListener('keyup',e=>{if(e.code==='Space')keyH=false;});
addEventListener('resize',resize);
function bind(){const el=document.getElementById('land');el.addEventListener('pointerdown',e=>{e.preventDefault();down();});addEventListener('pointerup',up);addEventListener('pointercancel',up);}
return{start,bind,get running(){return run;},get st(){return st;},step,setHold:v=>{hold=v;},finish};
})();
