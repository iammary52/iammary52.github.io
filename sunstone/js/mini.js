'use strict';
/* =====================================================================
   mini.js — 미니게임 모음. 공통 틀(안내 → 플레이 → 별점) 위에 게임 7종
   각 게임: {name, how, step(dt), draw(c,W,H), down(x,y), up(), key(k), over, result()}
   ===================================================================== */
const MINI=(()=>{
let cv,c,W=1,H=1,dpr=1,g=null,cb=null,raf=0,last=0,t=0,phase='',res=null,o=null,running=false;
const R=Math.random,cl=(v,a,b)=>v<a?a:v>b?b:v;
const F=(s,w=700)=>`${w} ${s}px 'Noto Sans KR',sans-serif`,FB=(s)=>`700 ${s}px 'B612',sans-serif`;
function rr(x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function sky(top,bot,h){const q=c.createLinearGradient(0,0,0,h||H);q.addColorStop(0,top);q.addColorStop(1,bot);c.fillStyle=q;c.fillRect(0,0,W,H);}
function cloud(x,y,s,col){c.fillStyle=col;for(let j=0;j<5;j++){c.beginPath();c.ellipse(x+j*22*s-44*s,y+(j%2?-6:3)*s,26*s,13*s,0,0,TAU);c.fill();}}
function txt(s,x,y,f,col,al='center'){c.font=f;c.textAlign=al;c.textBaseline='middle';c.lineJoin='round';c.lineWidth=5;c.strokeStyle='rgba(4,8,24,.75)';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y);}
const u=()=>Math.min(1.25,Math.max(.8,Math.min(W,H*1.3)/460));
const sfx=n=>o&&o.sfx&&o.sfx(n);

/* ---------- 1. 이륙: 속도계가 초록 구간(Vr)에 올 때 당긴다 ---------- */
function takeoff(){
  const s={v:0,x:0,rot:-1,alt:0,pit:0,call:{},msg:'',mt:0,stars:0,why:''};
  return{name:'이륙',how:'속도가 초록 구간에 들어오면 눌러서 기수를 든다',
    step(dt){if(s.mt>0)s.mt-=dt;
      if(s.rot<0){s.v+=27*dt;for(const[a,w]of[[80,'80 KNOTS'],[128,'V1'],[143,'ROTATE']])if(s.v>=a&&!s.call[a]){s.call[a]=1;s.msg=w;s.mt=.8;sfx('call');}
        if(s.v>176){s.rot=0;s.stars=0;s.why='활주로 끝에서 아슬아슬하게 떴다';sfx('thud');}}
      else{s.rot+=dt;s.pit=Math.min(.24,s.pit+dt*.5);s.alt+=dt*(20+s.rot*70);s.v+=6*dt;if(s.rot>1.7)this.over=true;}
      s.x+=s.v*dt*5;},
    down(){if(s.rot>=0)return;const d=s.v-150;s.rot=0;sfx('whoosh');
      if(Math.abs(d)<=3.5){s.stars=3;s.why='완벽한 로테이트!';}else if(Math.abs(d)<=8){s.stars=2;s.why='좋은 이륙';}else if(d<0){s.stars=d<-30?0:1;s.why=d<-30?'너무 일찍 당겼다 — 꼬리가 긁혔다':'조금 일렀다';if(d<-30)sfx('thud');}else{s.stars=1;s.why='조금 늦었다';}},
    draw(){const k=u(),gy=H*.72,night=o.night;sky(night?'#050a24':'#2a8ae0',night?'#1a2a5a':'#bfe6ff',gy);
      for(let i=0;i<7;i++)cloud(((i*260-s.x*.12)%(W+400)+W+400)%(W+400)-200,gy*(.14+((i*37)%40)/100),.7+((i*13)%8)/10,night?'rgba(120,140,200,.16)':'rgba(255,255,255,.75)');
      for(let i=0;i<40;i++){const bx=((i*83-s.x*.3)%(W+200)+W+200)%(W+200)-100,bh=24+((i*47)%70);c.fillStyle=night?'#0c1430':'#6e93c4';c.fillRect(bx,gy-bh,14+((i*29)%20),bh);}
      c.fillStyle=night?'#16301e':'#4a9a4a';c.fillRect(0,gy,W,H-gy);c.fillStyle='#2b2e36';c.fillRect(0,gy-2,W,12);c.fillStyle='#eee';for(let i=0;i<30;i++){const lx=((i*90-s.x)%(W+180)+W+180)%(W+180)-90;c.fillRect(lx,gy+3,40,2);}
      for(let i=0;i<20;i++){const lx=((i*130-s.x)%(W+260)+W+260)%(W+260)-130;c.fillStyle='#ffe9a8';c.beginPath();c.arc(lx,gy-3,2.2,0,TAU);c.fill();}
      const S=Math.min(440,W*.62)*k,T=o.type,drop=gearDrop(T,S);drawPlane(c,T,{x:W*.34,y:gy-2-drop-s.alt*k,s:S,rot:-s.pit,col:o.col,col2:o.col2,livery:o.livery,gear:1,lights:night,t:s.x*.01});
      // 속도계
      const bw=Math.min(W*.84,460),bx=(W-bw)/2,by=H*.86,X=v=>bx+cl(v,60,180)/1*0+((cl(v,60,180)-60)/120)*bw;
      rr(bx-10,by-34,bw+20,64,14);c.fillStyle='rgba(8,12,30,.78)';c.fill();c.fillStyle='rgba(255,255,255,.14)';c.fillRect(bx,by,bw,10);
      c.fillStyle='#ffd23a';c.fillRect(X(142),by,X(158)-X(142),10);c.fillStyle='#3ddc84';c.fillRect(X(146.5),by,X(153.5)-X(146.5),10);
      c.fillStyle='#fff';c.fillRect(X(s.v)-2,by-8,4,26);txt(Math.round(s.v)+' kt',W/2,by-18,FB(18*k),'#fff');txt('Vr',X(150),by+22,FB(11*k),'#3ddc84');
      if(s.mt>0)txt(s.msg,W/2,H*.3,FB(40*k),'#ffe14d');},
    result(){return{stars:s.stars,why:s.why};}};
}
/* ---------- 2. 기내식: 승객이 원하는 메뉴를 빨리 내어 준다 ---------- */
function meal(){
  const IT=[['🍗','치킨'],['🥩','비프'],['🥗','채식']],FC=['🧑','👩','👨','👵','👴','🧒','👱','🧔','👩‍🦰','👨‍🦱'];
  const s={n:0,tm:15,want:(R()*3)|0,face:FC[(R()*FC.length)|0],pop:0,sh:0,bt:[],flash:-1,ft:0};
  const next=()=>{let w;do{w=(R()*3)|0;}while(w===s.want&&R()<.5);s.want=w;s.face=FC[(R()*FC.length)|0];s.pop=0;};
  const pick=i=>{if(i===s.want){s.n++;sfx('ok');s.flash=i;s.ft=.15;next();}else{s.tm-=1.3;s.sh=.3;sfx('no');}};
  return{name:'기내식 서비스',how:'승객이 원하는 메뉴 버튼을 누른다 (키보드 1 · 2 · 3)',
    step(dt){s.tm-=dt;s.pop=Math.min(1,s.pop+dt*7);if(s.sh>0)s.sh-=dt;if(s.ft>0)s.ft-=dt;if(s.tm<=0)this.over=true;},
    down(x,y){s.bt.forEach((b,i)=>{if(x>b[0]&&x<b[0]+b[2]&&y>b[1]&&y<b[1]+b[3])pick(i);});},
    key(k){const i={Digit1:0,Digit2:1,Digit3:2,ArrowLeft:0,ArrowDown:1,ArrowUp:1,ArrowRight:2}[k];if(i!==undefined)pick(i);},
    draw(){const k=u();sky('#1b2440','#2e3a5e');c.fillStyle='#232c4a';c.fillRect(0,H*.2,W,H*.5);
      for(let i=0;i<6;i++){const wx=W*(.08+i*.17);rr(wx,H*.24,W*.1,H*.13,W*.03);c.fillStyle='#8fd0ff';c.fill();c.fillStyle='rgba(255,255,255,.5)';c.fillRect(wx+W*.01,H*.25,W*.03,H*.11);}
      for(let i=0;i<5;i++){const sx=W*(.02+i*.2);rr(sx,H*.48,W*.16,H*.26,12);c.fillStyle=i%2?'#3a4a7a':'#34436e';c.fill();rr(sx+W*.03,H*.44,W*.1,H*.07,8);c.fillStyle='#46588c';c.fill();}
      const ox=s.sh>0?(R()-.5)*14:0,cy=H*.42,sc=.6+s.pop*.4;
      c.font=`${96*k*sc}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(s.face,W/2+ox-50*k,cy+10*k);
      rr(W/2+ox+4*k,cy-78*k*sc,150*k*sc,96*k*sc,20*k);c.fillStyle='#fff';c.fill();c.beginPath();c.moveTo(W/2+ox+16*k,cy+4*k);c.lineTo(W/2+ox-8*k,cy+22*k);c.lineTo(W/2+ox+34*k,cy+14*k);c.fill();
      c.font=`${46*k*sc}px sans-serif`;c.fillText(IT[s.want][0],W/2+ox+48*k*sc,cy-32*k*sc);c.fillStyle='#1c2238';c.font=F(17*k*sc);c.fillText(IT[s.want][1]+'!',W/2+ox+108*k*sc,cy-30*k*sc);
      const bw=Math.min(W*.3,150),bh=86*k,gap=(W-bw*3)/4,by=H-bh-(o.touch?40:26);s.bt=[];
      IT.forEach((it,i)=>{const bx=gap+i*(bw+gap);s.bt.push([bx,by,bw,bh]);rr(bx,by,bw,bh,18);c.fillStyle=s.flash===i&&s.ft>0?'#3ddc84':'#f4efe2';c.fill();c.font=`${40*k}px sans-serif`;c.textAlign='center';c.fillText(it[0],bx+bw/2,by+bh*.4);c.fillStyle='#1c2238';c.font=F(14*k);c.fillText(it[1],bx+bw/2,by+bh*.8);});
      c.fillStyle='rgba(255,255,255,.15)';c.fillRect(W*.1,H*.1,W*.8,8);c.fillStyle=s.tm<4?'#ff7a8a':'#5fe0ff';c.fillRect(W*.1,H*.1,W*.8*cl(s.tm/15,0,1),8);txt('서빙 '+s.n+'명',W/2,H*.1+26*k,F(17*k),'#fff');},
    result(){return{stars:s.n>=13?3:s.n>=9?2:s.n>=5?1:0,why:s.n+'명에게 서빙 완료'};}};
}
/* ---------- 3. 폭풍 구름: 누르면 상승, 떼면 하강. 먹구름을 피하고 순풍 고리를 통과 ---------- */
function storm(){
  const s={y:.5,vy:0,hold:false,t:0,cl:[],rg:[],hit:0,ring:0,sp:.4,fl:0,sh:0};
  return{name:'난기류 돌파',how:'누르고 있으면 상승 · 떼면 하강. 먹구름을 피하고 순풍 고리를 통과한다',
    step(dt){s.t+=dt;s.vy+=(s.hold?-1.5:1.15)*dt;s.vy*=1-1.6*dt;s.y=cl(s.y+s.vy*dt,.08,.9);if(s.y<=.08||s.y>=.9)s.vy=0;if(s.fl>0)s.fl-=dt;if(s.sh>0)s.sh-=dt;
      s.sp-=dt;if(s.sp<=0&&s.t<12){s.sp=.62+R()*.35;if(R()<.3)s.rg.push({x:1.15,y:.15+R()*.68,ok:0});else s.cl.push({x:1.2,y:.1+R()*.8,r:.07+R()*.05,hit:0,b:R()*9});}
      const px=.26,asp=W/H;
      for(const q of s.cl){q.x-=dt*.5;const dx=(q.x-px)*asp,dy=q.y-s.y;if(!q.hit&&dx*dx+dy*dy<(q.r*.82+.03)**2){q.hit=1;s.hit++;s.fl=.25;s.sh=.4;sfx('thud');}}
      for(const q of s.rg){q.x-=dt*.5;if(!q.ok&&Math.abs(q.x-px)<.02&&Math.abs(q.y-s.y)<.085){q.ok=1;s.ring++;sfx('ok');}}
      s.cl=s.cl.filter(q=>q.x>-.3);s.rg=s.rg.filter(q=>q.x>-.2);if(s.t>13.5)this.over=true;},
    down(){s.hold=true;},up(){s.hold=false;},
    draw(){const k=u(),ox=s.sh>0?(R()-.5)*12:0,oy=s.sh>0?(R()-.5)*12:0;c.save();c.translate(ox,oy);sky('#0a2a6a','#8fd0ff');
      for(let i=0;i<9;i++)cloud(((i*230-s.t*90)%(W+400)+W+400)%(W+400)-200,H*(.9+((i*17)%8)/100),1.5,'rgba(255,255,255,.9)');
      for(const q of s.rg){const x=q.x*W,y=q.y*H;c.strokeStyle=q.ok?'rgba(109,255,168,.9)':'rgba(120,240,255,.95)';c.lineWidth=5*k;c.beginPath();c.ellipse(x,y,12*k,H*.075,0,0,TAU);c.stroke();c.font=`${20*k}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('💨',x,y);}
      for(const q of s.cl){const x=q.x*W,y=q.y*H,r=q.r*H;for(let j=0;j<6;j++){const a=j*1.05+q.b;c.fillStyle=j%2?'#39415c':'#2a3048';c.beginPath();c.arc(x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.38,r*.62,0,TAU);c.fill();}
        if(Math.sin(s.t*9+q.b)>.75){c.strokeStyle='#ffe14d';c.lineWidth=3*k;c.beginPath();c.moveTo(x,y-r*.2);c.lineTo(x-r*.2,y+r*.3);c.lineTo(x+r*.1,y+r*.3);c.lineTo(x-r*.15,y+r*.9);c.stroke();}}
      drawPlane(c,o.type,{x:W*.26,y:s.y*H,s:Math.min(300,W*.42)*k,rot:cl(s.vy*.5,-.25,.25),col:o.col,col2:o.col2,livery:o.livery,t:s.t});
      if(s.fl>0){c.fillStyle=`rgba(255,255,255,${s.fl*2})`;c.fillRect(0,0,W,H);}c.restore();
      c.fillStyle='rgba(255,255,255,.15)';c.fillRect(W*.1,H*.08,W*.8,8);c.fillStyle='#5fe0ff';c.fillRect(W*.1,H*.08,W*.8*cl(s.t/13.5,0,1),8);txt('충돌 '+s.hit+' · 순풍 '+s.ring,W/2,H*.08+26*k,F(16*k),s.hit?'#ffb0b8':'#fff');},
    result(){return{stars:s.hit===0?3:s.hit===1?2:s.hit===2?1:0,why:s.hit?'먹구름에 '+s.hit+'번 부딪혔다':'구름 한 점 스치지 않았다',bonus:s.ring};}};
}
/* ---------- 4. 입국 도장: 흔들리는 도장을 네모 칸 한가운데에 찍는다 ---------- */
function stamp(){
  const s={t:0,done:-1,sx:0,sy:0,d:1,sp:2.3+R()*1.2,ph:R()*6};
  const pos=()=>[W/2+Math.sin(s.t*s.sp+s.ph)*Math.min(W*.34,230),H*.46+Math.sin(s.t*s.sp*1.63)*H*.07];
  return{name:'입국 심사',how:'도장이 점선 칸 한가운데에 왔을 때 눌러서 찍는다',
    step(dt){s.t+=dt;if(s.done>=0){s.done+=dt;if(s.done>1)this.over=true;}else if(s.t>7)this.down();},
    down(){if(s.done>=0)return;[s.sx,s.sy]=pos();s.d=Math.hypot(s.sx-W/2,s.sy-H*.46)/(Math.min(W,H)*.2);s.done=0;sfx('stamp');},
    draw(){const k=u(),pw=Math.min(W*.9,520),ph=Math.min(H*.56,360),px=(W-pw)/2,py=H*.46-ph/2,R0=Math.min(W,H)*.2;sky('#101836','#1c2a55');
      rr(px,py,pw,ph,16);c.fillStyle='#f3ecd8';c.fill();c.strokeStyle='#c9bf9e';c.lineWidth=2;c.stroke();c.fillStyle='rgba(120,100,60,.12)';for(let i=0;i<6;i++)c.fillRect(px+20,py+30+i*ph/7,pw-40,1.5);
      c.font=FB(13*k);c.textAlign='left';c.fillStyle='#8a7f60';c.fillText('VISAS · 사증',px+18,py+18);c.textAlign='right';c.fillText((o.ap?o.ap.country:'')+' IMMIGRATION',px+pw-18,py+18);
      c.setLineDash([8,7]);c.strokeStyle='#b5a888';c.lineWidth=2.5;c.beginPath();c.arc(W/2,H*.46,R0*.62,0,TAU);c.stroke();c.setLineDash([]);c.fillStyle='#b5a888';c.fillRect(W/2-7,H*.46-1,14,2);c.fillRect(W/2-1,H*.46-7,2,14);
      const im=o.stampImg,sz=R0*1.5;if(s.done>=0){const q=Math.min(1,s.done*8);c.globalAlpha=.95;c.drawImage(im,s.sx-sz/2,s.sy-sz/2,sz,sz);c.globalAlpha=1;if(q<1){c.fillStyle=`rgba(255,255,255,${1-q})`;c.fillRect(0,0,W,H);}}
      else{const[x,y]=pos();c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(x,y+sz*.1,sz*.36,sz*.14,0,0,TAU);c.fill();c.globalAlpha=.55;c.drawImage(im,x-sz/2,y-sz/2-18*k,sz,sz);c.globalAlpha=1;}},
    result(){return{stars:s.d<.2?3:s.d<.5?2:s.d<.95?1:0,why:s.d<.2?'한가운데에 또렷하게!':s.d<.5?'깔끔하게 찍혔다':s.d<.95?'조금 삐뚤게 찍혔다':'칸 밖에 찍혔다…'};}};
}
/* ---------- 5. 수하물 찾기: 돌아가는 벨트에서 내 가방을 찾아 누른다 ---------- */
function bags(){
  const COL=['#e0464e','#2f7de0','#27a567','#f0a020','#8a55d8','#20a8b8','#e06aa8','#6a6f80'],ST=[0,1,2],N=12,L=[],seen={};
  while(L.length<N){const b={c:(R()*COL.length)|0,s:ST[(R()*3)|0],g:(R()*3)|0};const key=b.c+'-'+b.s+'-'+b.g;if(seen[key])continue;seen[key]=1;L.push(b);}
  const s={t:0,tg:(R()*N)|0,found:-1,pen:0,ph:R()*6,fl:0,pts:[]};
  const bag=(x,y,sz,b,mark)=>{rr(x-sz*.5,y-sz*.36,sz,sz*.72,sz*.14);c.fillStyle=COL[b.c];c.fill();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2;c.stroke();
    c.fillStyle='rgba(255,255,255,.75)';if(b.s===1){c.fillRect(x-sz*.5,y-sz*.06,sz,sz*.12);}else if(b.s===2){c.fillRect(x-sz*.06,y-sz*.36,sz*.12,sz*.72);}
    c.strokeStyle='#333';c.lineWidth=sz*.07;c.beginPath();c.moveTo(x-sz*.16,y-sz*.36);c.lineTo(x-sz*.16,y-sz*.52);c.lineTo(x+sz*.16,y-sz*.52);c.lineTo(x+sz*.16,y-sz*.36);c.stroke();
    c.fillStyle=['#fff','#ffe14d','#ff5a8a'][b.g];c.beginPath();c.arc(x+sz*.32,y-sz*.2,sz*.09,0,TAU);c.fill();c.strokeStyle='#222';c.lineWidth=1.5;c.stroke();
    if(mark){c.strokeStyle='#6dffa8';c.lineWidth=4;rr(x-sz*.6,y-sz*.62,sz*1.2,sz*1.1,10);c.stroke();}};
  return{name:'수하물 찾기',how:'위에 보이는 내 가방과 똑같은 가방(색 · 줄무늬 · 꼬리표)을 벨트에서 찾아 누른다',
    step(dt){s.t+=dt;if(s.fl>0)s.fl-=dt;if(s.found>=0){s.found+=dt;if(s.found>.8)this.over=true;}else if(s.t+s.pen>14)this.over=true;},
    down(x,y){if(s.found>=0)return;let b=-1,bd=1e9;s.pts.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;b=i;}});if(b<0||bd>s.sz*.75)return;
      if(b===s.tg){s.found=0;s.el=s.t+s.pen;sfx('ok');}else{s.pen+=2;s.fl=.3;sfx('no');}},
    draw(){const k=u(),cx=W/2,cy=H*.58,rx=Math.min(W*.42,330),ry=Math.min(H*.2,150);s.sz=Math.min(64,W*.13)*k;sky('#20263c','#2e3654');
      c.strokeStyle='#454c68';c.lineWidth=s.sz*1.25;c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,TAU);c.stroke();c.strokeStyle='#22273a';c.lineWidth=3;for(let i=0;i<40;i++){const a=i/40*TAU+s.t*.5;c.beginPath();c.moveTo(cx+Math.cos(a)*(rx-s.sz*.6),cy+Math.sin(a)*(ry-s.sz*.6));c.lineTo(cx+Math.cos(a)*(rx+s.sz*.6),cy+Math.sin(a)*(ry+s.sz*.6));c.stroke();}
      s.pts=[];const ord=L.map((b,i)=>{const a=i/N*TAU+s.t*.5+s.ph;return{i,x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry};}).sort((p,q)=>p.y-q.y);
      for(const p of ord){s.pts[p.i]=[p.x,p.y];bag(p.x,p.y,s.sz,L[p.i],s.found>=0&&p.i===s.tg);}
      rr(W/2-120*k,H*.1,240*k,96*k,16);c.fillStyle='rgba(8,12,30,.8)';c.fill();txt('내 가방',W/2-58*k,H*.1+48*k,F(17*k),'#ffe14d');bag(W/2+48*k,H*.1+52*k,74*k,L[s.tg]);
      const rem=cl(1-(s.t+s.pen)/14,0,1);c.fillStyle='rgba(255,255,255,.15)';c.fillRect(W*.1,H*.06,W*.8,8);c.fillStyle=rem<.3?'#ff7a8a':'#5fe0ff';c.fillRect(W*.1,H*.06,W*.8*rem,8);
      if(s.fl>0){c.fillStyle=`rgba(255,60,80,${s.fl})`;c.fillRect(0,0,W,H);txt('내 가방이 아니다! −2초',W/2,H*.3,F(18*k),'#fff');}},
    result(){const e=s.el;return{stars:s.found<0?0:e<4?3:e<8?2:1,why:s.found<0?'가방을 찾지 못했다':e.toFixed(1)+'초 만에 찾았다'};}};
}
/* ---------- 6. 보안 검색: 벨트를 지나가는 반입 금지 물품만 누른다 ---------- */
function xray(){
  const BAD=['🔪','✂️','🧨','💣','🪓','🔫','🔥','⛏️'],OK=['📷','💻','📚','🧦','🧸','👕','🎧','👟','🕶️','🍫','📱','🧢','🪥','🎁'];
  const s={t:0,it:[],sp:.2,hit:0,wrong:0,miss:0,tot:0,fx:[]};
  return{name:'보안 검색',how:'반입 금지 물품(칼 · 가위 · 폭죽 등)만 골라 누른다. 평범한 짐은 그냥 통과!',
    step(dt){s.t+=dt;s.sp-=dt;if(s.sp<=0&&s.t<14.5){s.sp=.5+R()*.25;const bad=R()<.38;if(bad)s.tot++;s.it.push({x:1.12,row:(R()*2)|0,e:bad?BAD[(R()*BAD.length)|0]:OK[(R()*OK.length)|0],bad,st:0});}
      for(const q of s.it){q.x-=dt*.36;if(q.x<-.1&&q.bad&&!q.st){q.st=2;s.miss++;}}s.it=s.it.filter(q=>q.x>-.15);for(const f of s.fx)f.l-=dt;s.fx=s.fx.filter(f=>f.l>0);if(s.t>17)this.over=true;},
    down(x,y){let b=null,bd=1e9;for(const q of s.it){if(q.st)continue;const d=Math.hypot(q.x*W-x,q.py-y);if(d<bd){bd=d;b=q;}}if(!b||bd>s.sz*.8)return;b.st=1;
      if(b.bad){s.hit++;sfx('ok');s.fx.push({x:b.x*W,y:b.py,s:'압수!',c:'#6dffa8',l:.6});}else{s.wrong++;sfx('no');s.fx.push({x:b.x*W,y:b.py,s:'멀쩡한 짐!',c:'#ff8a98',l:.6});}},
    draw(){const k=u();s.sz=Math.min(70,W*.15)*k;sky('#141c30','#22304e');const y0=H*.36,bh=H*.36;
      c.fillStyle='#39425e';c.fillRect(0,y0,W,bh);c.fillStyle='#2a3148';for(let i=0;i<30;i++){const lx=((i*60-s.t*W*.36)%(W+120)+W+120)%(W+120)-60;c.fillRect(lx,y0,4,bh);}
      c.fillStyle='rgba(60,220,200,.16)';c.fillRect(W*.3,y0-20,W*.4,bh+40);c.strokeStyle='#5fe0d0';c.lineWidth=3;c.strokeRect(W*.3,y0-20,W*.4,bh+40);txt('X-RAY',W*.5,y0-34,FB(13*k),'#5fe0d0');
      c.textAlign='center';c.textBaseline='middle';
      for(const q of s.it){q.py=y0+bh*(q.row?.72:.28);const x=q.x*W;if(q.st===1){c.globalAlpha=.25;}c.font=`${s.sz*.8}px sans-serif`;c.fillText(q.e,x,q.py);c.globalAlpha=1;}
      for(const f of s.fx)txt(f.s,f.x,f.y-(.6-f.l)*60,F(16*k),f.c);
      c.fillStyle='rgba(255,255,255,.15)';c.fillRect(W*.1,H*.1,W*.8,8);c.fillStyle='#5fe0ff';c.fillRect(W*.1,H*.1,W*.8*cl(s.t/16,0,1),8);txt('적발 '+s.hit+' · 오인 '+s.wrong+' · 놓침 '+s.miss,W/2,H*.1+26*k,F(16*k),'#fff');},
    result(){const r=s.tot?s.hit/s.tot:1;return{stars:r>=.9&&s.wrong<=1?3:r>=.65&&s.wrong<=3?2:r>=.4?1:0,why:'금지 물품 '+s.tot+'개 중 '+s.hit+'개 적발'};}};
}
/* ---------- 7. 비행기 사진: 비행기가 뷰파인더 한가운데 올 때 셔터를 누른다 ---------- */
function photo(){
  const TS=TYPES.filter(t=>!t.prop);const s={n:0,sc:[],p:null,fl:0,fz:0,t:0,cl:Array.from({length:6},(_,i)=>[R(),.1+R()*.4,.6+R()])};
  const spawn=()=>{const dir=R()<.5?1:-1,T=TS[(R()*TS.length)|0],A=AIRLINES[(R()*AIRLINES.length)|0];s.p={x:dir>0?-.3:1.3,y:.3+R()*.3,v:(.55+R()*.6+s.n*.12)*dir,T,A,liv:R()<.2?LIVERIES[(R()*LIVERIES.length)|0].id:null,rot:(R()-.5)*.12};};
  spawn();
  return{name:'비행기 사진',how:'비행기가 네모 뷰파인더 한가운데에 왔을 때 눌러서 찍는다 (3장)',
    step(dt){s.t+=dt;if(s.fl>0)s.fl-=dt;if(s.fz>0){s.fz-=dt;if(s.fz<=0){s.n++;if(s.n>=3)this.over=true;else spawn();}return;}
      s.p.x+=s.p.v*dt;if(s.p.x<-.4||s.p.x>1.4){s.sc.push(0);s.last='놓쳤다…';s.fz=.7;}},
    down(){if(s.fz>0)return;const d=Math.abs(s.p.x-.5)/(s.vw/W/2);const k=d<.16?3:d<.48?2:d<1.05?1:0;s.sc.push(k);s.last=['프레임 밖…','끝에 걸렸다','잘 찍혔다','완벽한 구도!'][k];s.fl=.25;s.fz=.9;sfx('tear');},
    draw(){const k=u();sky('#3a90e8','#cfeaff');for(const q of s.cl)cloud(((q[0]*W+s.t*10*q[2])%(W+300))-150,H*q[1],q[2],'rgba(255,255,255,.8)');
      c.fillStyle='#4a8a4a';c.fillRect(0,H*.8,W,H*.2);c.strokeStyle='#6a6f80';c.lineWidth=2;for(let i=0;i<W;i+=22){c.beginPath();c.moveTo(i,H*.74);c.lineTo(i,H*.82);c.stroke();}c.beginPath();c.moveTo(0,H*.75);c.lineTo(W,H*.75);c.stroke();
      const p=s.p,S=Math.min(400,W*.58)*k;c.save();c.translate(p.x*W,p.y*H);if(p.v<0)c.scale(-1,1);drawPlane(c,p.T,{x:0,y:0,s:S,rot:p.rot-.03,col:p.A.col,col2:p.A.col2,livery:p.liv,gear:1,t:s.t});c.restore();
      s.vw=Math.min(W*.62,380);const vh=s.vw*.62,vx=(W-s.vw)/2,vy=H*.45-vh/2;c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,0,W,vy);c.fillRect(0,vy+vh,W,H-vy-vh);c.fillRect(0,vy,vx,vh);c.fillRect(vx+s.vw,vy,vx,vh);
      c.strokeStyle='#fff';c.lineWidth=3;const L=26;for(const[ax,ay,dx,dy]of[[vx,vy,1,1],[vx+s.vw,vy,-1,1],[vx,vy+vh,1,-1],[vx+s.vw,vy+vh,-1,-1]]){c.beginPath();c.moveTo(ax+dx*L,ay);c.lineTo(ax,ay);c.lineTo(ax,ay+dy*L);c.stroke();}
      c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1.5;c.beginPath();c.moveTo(W/2-10,H*.45);c.lineTo(W/2+10,H*.45);c.moveTo(W/2,H*.45-10);c.lineTo(W/2,H*.45+10);c.stroke();
      if(s.fl>0){c.fillStyle=`rgba(255,255,255,${s.fl*3.5})`;c.fillRect(0,0,W,H);}if(s.fz>0&&s.last)txt(s.last,W/2,vy+vh+28*k,F(20*k),'#ffe14d');
      txt('📷 '+Math.min(3,s.n+1)+' / 3',W/2,H*.08,F(17*k),'#fff');},
    result(){const a=s.sc.reduce((x,y)=>x+y,0)/3;return{stars:Math.round(a),why:'세 장 평점 '+a.toFixed(1)};}};
}
const GAMES={takeoff,meal,storm,stamp,bags,xray,photo};
const NAMES={takeoff:'이륙',meal:'기내식 서비스',storm:'난기류 돌파',stamp:'입국 심사',bags:'수하물 찾기',xray:'보안 검색',photo:'비행기 사진'};

function resize(){if(!cv)return;dpr=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;}
function run(name,opt,done){cv=document.getElementById('land');c=cv.getContext('2d');o=opt||{};cb=done;resize();g=GAMES[name]();g.over=false;t=0;phase='intro';res=null;running=true;cv.classList.remove('hide');last=performance.now();raf=requestAnimationFrame(loop);}
function finish(){running=false;cancelAnimationFrame(raf);cv.classList.add('hide');const r=res||{stars:1,skip:1};g=null;const f=cb;cb=null;if(f)f(r);}
function skipRect(){return[W-104,(o.touch?12:12),92,36];}
function frame(dt){
  t+=dt;c.setTransform(dpr,0,0,dpr,0,0);
  if(phase==='play'){g.step(dt);if(g.over){res=g.result();phase='out';t=0;sfx(res.stars>=2?'fan':res.stars?'coin':'no');}}
  g.draw();const k=u();
  if(phase!=='out'){const b=skipRect();rr(b[0],b[1],b[2],b[3],18);c.fillStyle='rgba(8,12,30,.6)';c.fill();c.font=F(13);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#cfe0ff';c.fillText('건너뛰기 ▸',b[0]+b[2]/2,b[1]+b[3]/2);}
  if(phase==='intro'){c.fillStyle='rgba(6,8,26,.62)';c.fillRect(0,0,W,H);txt(g.name,W/2,H*.4,F(34*k,900),'#ffe14d');
    const words=g.how.split(' ');let line='',y=H*.4+48*k;c.font=F(15*k,500);for(const w of words){if(c.measureText(line+w).width>W*.84){txt(line,W/2,y,F(15*k,500),'#fff');y+=24*k;line='';}line+=w+' ';}txt(line,W/2,y,F(15*k,500),'#fff');
    const n=Math.ceil(2.1-t);txt(t>1.5?'시작!':''+Math.max(1,n),W/2,y+52*k,FB(30*k),'#5fe0ff');if(t>2.05){phase='play';t=0;}}
  if(phase==='out'){c.fillStyle='rgba(6,8,26,.72)';c.fillRect(0,0,W,H);txt(g.name,W/2,H*.3,F(20*k),'#cfe0ff');
    for(let i=0;i<3;i++){const on=i<res.stars,q=cl((t-.15-i*.18)*5,0,1);c.font=`${58*k*(on?.6+q*.4:1)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.globalAlpha=on?q:.25;c.fillStyle=on?'#ffe14d':'#fff';c.fillText('★',W/2+(i-1)*70*k,H*.42);c.globalAlpha=1;}
    txt(res.why||'',W/2,H*.42+62*k,F(17*k),'#fff');if(t>.7&&Math.floor(t*2)%2)txt(o.touch?'화면을 누르면 계속':'클릭 또는 SPACE 로 계속',W/2,H*.42+110*k,F(14*k,500),'#cfe0ff');}
}
function loop(tm){if(!running)return;raf=requestAnimationFrame(loop);const dt=Math.min(.033,(tm-last)/1000);last=tm;if(dt>0)frame(dt);}
function down(x,y){if(!running)return;if(phase==='out'){if(t>.7)finish();return;}const b=skipRect();if(x>b[0]&&x<b[0]+b[2]&&y>b[1]&&y<b[1]+b[3]){res={stars:1,skip:1,why:''};finish();return;}if(phase==='play'&&g.down)g.down(x,y);}
function up(){if(running&&g&&g.up)g.up();}
function bind(){const el=document.getElementById('land');el.addEventListener('pointerdown',e=>{if(!running)return;e.preventDefault();down(e.clientX,e.clientY);});addEventListener('pointerup',up);addEventListener('pointercancel',up);
  addEventListener('keydown',e=>{if(!running)return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)down(W/2,H/2);}else if(phase==='play'&&g.key&&!e.repeat){g.key(e.code);}});
  addEventListener('keyup',e=>{if(running&&e.code==='Space')up();});addEventListener('resize',resize);}
return{run,bind,finish,NAMES,get running(){return running;},
  // 시험용: 화면 없이 한 판을 돌려 본다
  _test(name,opt,ctl){cv=document.getElementById('land');c=cv.getContext('2d');o=opt||{};resize();g=GAMES[name]();g.over=false;for(let i=0;i<4000&&!g.over;i++){ctl&&ctl(g,i);g.step(1/60);if(i%30===0)g.draw();}return g.result();}};
})();
